// Larder & Loaf (larder.pagesbyalexa.com): the café's server. Orders ahead, celebration cakes and sharing
// boxes, table bookings, workshop seats, gift cards, the private hire form and the owner area.
//
// Everything is saved in Cloudflare D1 (binding LARDER_DB, see wrangler.jsonc); the tables are made on the
// first request. Prices, sold-out items and hours come from previews/larder/data.js, changed by the owner
// area (saved in the settings table), and are always worked out here, never taken from the page.
//
// Payments: Stripe Checkout in TEST MODE only. LARDER_STRIPE_KEY (or, without it, SALON_STRIPE_KEY): a
// sandbox key (sk_test_… or rk_test_…) with Checkout Sessions set to Write. A live key is ignored, so it can
// never take real money. Without a key, orders are paid at the counter and gift cards can't be bought.
// When the visitor comes back from Stripe, the page asks /api/larder/confirm, which checks with Stripe that
// the checkout was paid before the order counts.
//
// Owner area: LARDER_ADMIN_PASSWORD (a Secret). Logging in sets an HttpOnly cookie signed with the password,
// so changing the password logs everyone out. Ten wrong tries from one address lock it for 15 minutes.
// Optional LARDER_INBOX: where cake orders and private hire enquiries are emailed (hello@pagesbyalexa.com
// until the café has its own).

import { CAFE, SERVICE, MENU, MILKS, ORDER, TABLES, WORKSHOPS, CAKES, BOXES, CATERING, CAKE_MESSAGE_MAX, GIFT, itemById, workshopById, cakeById, boxById } from '../previews/larder/data.js'
import { now, hoursOn, fmtTime, money, DAYS, MONTHS } from '../previews/larder/time.js'
import { INBOX, canSend, send, escape } from './mail.js'

const SITE = 'https://larder.pagesbyalexa.com'
const FROM = { email: 'larder@pagesbyalexa.com', name: 'Larder & Loaf' }
const STRIPE_VERSION = '2026-11-18.endive'
const INTEGRATION = 'larder_checkout'
const HOLD_MINS = 35 // an unpaid checkout keeps its workshop seats this long (Stripe's shortest expiry is 30)
const pad = (n) => String(n).padStart(2, '0')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max)

// ---------------------------------------------------------------- Responses and checks
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } })
}
const sameSite = (request) => { const o = request.headers.get('origin'); return !o || o === SITE }
const ip = (request) => request.headers.get('cf-connecting-ip') || 'unknown'
async function body(request) { try { return await request.json() } catch { return null } }

function makeRef(prefix = 'LL', groups = 1) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(4 * groups))
  const parts = []
  for (let g = 0; g < groups; g++) parts.push([...bytes.slice(g * 4, g * 4 + 4)].map((b) => chars[b % chars.length]).join(''))
  return `${prefix}-${parts.join('-')}`
}
const token = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('')

// ---------------------------------------------------------------- Database
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (ref TEXT PRIMARY KEY, kind TEXT NOT NULL, status TEXT NOT NULL, name TEXT, email TEXT, phone TEXT,
    items TEXT NOT NULL, pickup_date TEXT NOT NULL, pickup_mins INTEGER NOT NULL, total INTEGER NOT NULL, gift_code TEXT, gift_used INTEGER DEFAULT 0,
    to_pay INTEGER NOT NULL, pay TEXT NOT NULL, session TEXT, note TEXT, emailed INTEGER DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS orders_day ON orders (pickup_date, pickup_mins)`,
  `CREATE TABLE IF NOT EXISTS bookings (ref TEXT PRIMARY KEY, date TEXT NOT NULL, start INTEGER NOT NULL, party INTEGER NOT NULL, tbl INTEGER NOT NULL,
    name TEXT, email TEXT, phone TEXT, note TEXT, status TEXT NOT NULL, token TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bookings_day ON bookings (date, status)`,
  `CREATE TABLE IF NOT EXISTS seats (ref TEXT PRIMARY KEY, workshop TEXT NOT NULL, date TEXT NOT NULL, count INTEGER NOT NULL, name TEXT, email TEXT,
    phone TEXT, total INTEGER NOT NULL, status TEXT NOT NULL, session TEXT, emailed INTEGER DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS seats_class ON seats (workshop, date, status)`,
  `CREATE TABLE IF NOT EXISTS gifts (code TEXT PRIMARY KEY, ref TEXT NOT NULL UNIQUE, amount INTEGER NOT NULL, balance INTEGER NOT NULL,
    buyer_name TEXT, buyer_email TEXT, to_name TEXT, to_email TEXT, message TEXT, status TEXT NOT NULL, session TEXT, emailed INTEGER DEFAULT 0,
    expires TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (ip TEXT NOT NULL, action TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_ip ON hits (ip, action, at)`,
]
let ready = null
function db(env) {
  if (!env.LARDER_DB) return null
  ready ||= env.LARDER_DB.batch(SCHEMA.map((sql) => env.LARDER_DB.prepare(sql))).catch((e) => { ready = null; throw e })
  return ready.then(() => env.LARDER_DB)
}

// At most `max` of one action from one address in `mins` minutes
async function limited(D, request, action, max, mins = 60) {
  const since = Date.now() - mins * 60000
  const n = await D.prepare('SELECT COUNT(*) AS n FROM hits WHERE ip = ? AND action = ? AND at > ?').bind(ip(request), action, since).first('n')
  if (n >= max) return true
  await D.batch([
    D.prepare('INSERT INTO hits (ip, action, at) VALUES (?, ?, ?)').bind(ip(request), action, Date.now()),
    D.prepare('DELETE FROM hits WHERE at < ?').bind(Date.now() - 864e5),
  ])
  return false
}

// ---------------------------------------------------------------- The owner's changes
// { prices: { id: pence }, soldout: [ids], hours: { day: [open, close] | null }, closed: { 'YYYY-MM-DD': reason }, paused: bool }
async function settings(D) {
  const row = D && (await D.prepare("SELECT value FROM settings WHERE key = 'cafe'").first('value'))
  const s = row ? JSON.parse(row) : {}
  return { prices: s.prices || {}, soldout: s.soldout || [], hours: { ...CAFE.hours, ...(s.hours || {}) }, closed: s.closed || {}, paused: Boolean(s.paused) }
}
const priceOf = (S, item) => (Number.isInteger(S.prices[item.id]) ? S.prices[item.id] : item.price)
// The café's hours on a day, with the owner's extra closed days
function openOn(S, key) {
  if (S.closed[key]) return null
  return hoursOn(key, dayOf(key), S.hours)
}
const dayOf = (key) => new Date(`${key}T12:00:00Z`).getUTCDay()
const addDays = (key, n) => new Date(Date.parse(`${key}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const validKey = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(`${key}T12:00:00Z`))
// Minutes from now to a time on a day, in Bristol time
function minsUntil(key, mins) {
  const t = now()
  const days = Math.round((Date.parse(`${key}T12:00:00Z`) - Date.parse(`${t.key}T12:00:00Z`)) / 864e5)
  return days * 1440 + mins - t.mins
}
const longDay = (key) => { const d = new Date(`${key}T12:00:00Z`); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }

// ---------------------------------------------------------------- Stripe (test mode only)
const stripeKey = (env) => [env.LARDER_STRIPE_KEY, env.SALON_STRIPE_KEY].find((k) => /^(sk|rk)_test_[A-Za-z0-9]+$/.test(k || '')) || null
async function checkout(env, { ref, kind, email, lines, done, back }) {
  const form = new URLSearchParams({
    mode: 'payment', locale: 'en-GB',
    success_url: `${SITE}${done}${done.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE}${back}`,
    client_reference_id: ref, 'metadata[ref]': ref, 'metadata[kind]': kind,
    expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60),
    integration_identifier: INTEGRATION,
  })
  if (EMAIL.test(email || '')) form.set('customer_email', email)
  lines.forEach((l, i) => {
    form.set(`line_items[${i}][quantity]`, String(l.qty))
    form.set(`line_items[${i}][price_data][currency]`, 'gbp')
    form.set(`line_items[${i}][price_data][unit_amount]`, String(l.amount))
    form.set(`line_items[${i}][price_data][product_data][name]`, l.name.slice(0, 250))
    if (l.description) form.set(`line_items[${i}][price_data][product_data][description]`, l.description.slice(0, 500))
  })
  const payload = form.toString()
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ref)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { authorization: `Bearer ${stripeKey(env)}`, 'stripe-version': STRIPE_VERSION, 'content-type': 'application/x-www-form-urlencoded', 'idempotency-key': `larder-${hash}` },
    body: payload,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.url) { console.log('larder checkout: Stripe said', res.status, data?.error?.message); return null }
  return { url: data.url, id: data.id }
}
// Whether a checkout for this ref was paid, and how much
async function paidSession(env, id, ref) {
  if (!/^cs_test_[A-Za-z0-9]+$/.test(id || '') || !stripeKey(env)) return null
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { authorization: `Bearer ${stripeKey(env)}`, 'stripe-version': STRIPE_VERSION } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || (data.metadata?.ref || data.client_reference_id) !== ref) return null
  return data.payment_status === 'paid' ? { amount: data.amount_total } : { unpaid: true }
}

// ---------------------------------------------------------------- Emails
const from = (env) => ({ sender: FROM, replyTo: { email: env.LARDER_INBOX || INBOX.email, name: CAFE.name } })
const shell = (title, inner) => `<div style="font-family:Georgia,'Times New Roman',serif;color:#2b1d14;max-width:560px;margin:0 auto">
  <p style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#b8402a;margin:0 0 6px;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">Larder &amp; Loaf</p>
  <h1 style="font-size:28px;font-weight:500;margin:0 0 18px">${escape(title)}</h1>
  <div style="font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6">${inner}
  <p style="margin:28px 0 0;color:#5c4636;font-size:14px">${CAFE.name}, ${CAFE.street}, ${CAFE.area}, ${CAFE.town} · ${CAFE.phone}</p></div></div>`
const rows = (list) => `<table style="width:100%;border-collapse:collapse;margin:8px 0 18px">${list.map(([a, b]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e2d6c4">${escape(a)}</td><td style="padding:8px 0;border-bottom:1px solid #e2d6c4;text-align:right;white-space:nowrap">${escape(b)}</td></tr>`).join('')}</table>`
async function mail(env, to, subject, title, inner, text) {
  if (!canSend(env) || !EMAIL.test(to?.email || '')) return { ok: false }
  const r = await send(env, { ...from(env), to: [to], subject, htmlContent: shell(title, inner), textContent: text })
  if (!r.ok) console.log('larder email failed', r.status, r.error)
  return r
}
const toCafe = (env) => ({ email: env.LARDER_INBOX || INBOX.email, name: CAFE.name })

// ---------------------------------------------------------------- Public: what the site shows
export async function larderApi(request, env, url) {
  const path = url.pathname.replace('/api/larder', '')
  const D = await db(env).catch((e) => { console.log('larder db', e); return null })
  if (request.method !== 'GET' && !sameSite(request)) return json({ error: 'forbidden' }, 403)
  if (path.startsWith('/admin')) return admin(request, env, D, path, url)
  if (path === '/settings' && request.method === 'GET') {
    const S = await settings(D)
    return json({ prices: S.prices, soldout: S.soldout, hours: S.hours, closed: S.closed, paused: S.paused, pay: Boolean(stripeKey(env)), saved: Boolean(D) })
  }
  if (!D) return json({ error: 'not_ready' }, 503)
  try {
    if (path === '/order' && request.method === 'POST') return await placeOrder(request, env, D)
    if (path === '/slots' && request.method === 'GET') return await slots(D, url)
    if (path === '/book' && request.method === 'POST') return await book(request, env, D)
    if (path === '/booking' && request.method === 'GET') return await booking(D, url)
    if (path === '/booking/cancel' && request.method === 'POST') return await cancelBooking(request, env, D)
    if (path === '/workshops' && request.method === 'GET') return await workshopDates(D)
    if (path === '/workshop' && request.method === 'POST') return await bookWorkshop(request, env, D)
    if (path === '/gift' && request.method === 'POST') return await buyGift(request, env, D)
    if (path === '/gift/balance' && request.method === 'GET') return await giftBalance(D, url)
    if (path === '/enquiry' && request.method === 'POST') return await enquiry(request, env, D)
    if (path === '/confirm' && request.method === 'GET') return await confirm(env, D, url)
  } catch (e) {
    console.log('larder error', path, e?.stack || e)
    return json({ error: 'server' }, 500)
  }
  return json({ error: 'not_found' }, 404)
}

// ---------------------------------------------------------------- Order ahead, cakes and sharing boxes
// { kind: 'order' | 'catering', items: [{ id, qty, milk?, size?, message? }], date, mins, name, email, phone, note, gift }
async function placeOrder(request, env, D) {
  const b = await body(request)
  if (!b) return json({ error: 'invalid_request' }, 400)
  if (await limited(D, request, 'order', 12)) return json({ error: 'too_many' }, 429)
  const S = await settings(D)
  if (S.paused) return json({ error: 'paused' }, 409)
  const kind = b.kind === 'catering' ? 'catering' : 'order'
  const name = clean(b.name, 80), email = clean(b.email, 200), phone = clean(b.phone, 30), note = clean(b.note, 300)
  if (!name) return json({ error: 'name' }, 422)
  if (!EMAIL.test(email)) return json({ error: 'email' }, 422)
  if (kind === 'catering' && phone.replace(/\D/g, '').length < 10) return json({ error: 'phone' }, 422)

  // What's in it, priced here
  const items = []
  for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, ORDER.maxItems)) {
    const qty = Number(it?.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) continue
    if (kind === 'order') {
      const m = itemById(it.id)
      if (!m || !m.order || S.soldout.includes(m.id)) return json({ error: 'unavailable', id: it.id }, 409)
      const milk = m.allergens.includes('milk') && m.section === 'drinks' && MILKS.includes(it.milk) ? it.milk : null
      items.push({ id: m.id, name: m.name + (milk ? `, ${milk.toLowerCase()}` : ''), qty, price: priceOf(S, m) })
    } else {
      const cake = cakeById(it.id), box = boxById(it.id)
      if (cake) {
        const size = cake.sizes[Number(it.size)]
        if (!size || qty > 3) return json({ error: 'invalid_item' }, 422)
        const message = clean(it.message, CAKE_MESSAGE_MAX)
        items.push({ id: cake.id, name: `${cake.name}, ${size[0]}`, qty, price: size[1], message })
      } else if (box) items.push({ id: box.id, name: `${box.name} (serves ${box.serves})`, qty: Math.min(qty, 10), price: box.price })
    }
  }
  if (!items.length) return json({ error: 'empty' }, 422)
  if (items.reduce((n, i) => n + i.qty, 0) > (kind === 'order' ? 30 : 12)) return json({ error: 'too_big' }, 422)
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0)

  // When: on an open day, inside the hours, on a 15-minute slot, far enough ahead
  const date = String(b.date || ''), mins = Number(b.mins)
  if (!validKey(date) || !Number.isInteger(mins) || mins % ORDER.slot) return json({ error: 'time' }, 422)
  const h = openOn(S, date)
  if (!h || mins < h[0] || mins > h[1] - 15) return json({ error: 'closed' }, 422)
  const ahead = minsUntil(date, mins)
  const lead = kind === 'order' ? ORDER.leadMins : CATERING.leadHours * 60
  const maxDays = kind === 'order' ? ORDER.days : 60
  if (ahead < lead || ahead > maxDays * 1440 + 1440) return json({ error: 'time' }, 422)
  // Breakfast and lunch dishes only when they're being served
  if (kind === 'order') for (const i of items) {
    const sec = SERVICE[itemById(i.id).section]
    if (sec?.days && !(sec.days.includes(dayOf(date)) && mins >= sec.from && mins < sec.to)) return json({ error: 'service', id: i.id, section: itemById(i.id).section }, 422)
  }

  // A gift card pays some or all of it (taken off its balance once the order is confirmed)
  let gift = null
  if (b.gift) {
    gift = await D.prepare("SELECT code, balance, expires FROM gifts WHERE code = ? AND status = 'paid'").bind(clean(b.gift, 20).toUpperCase()).first()
    if (!gift || gift.balance <= 0 || gift.expires < now().key) return json({ error: 'gift' }, 422)
  }
  const giftUsed = gift ? Math.min(gift.balance, total) : 0
  const toPay = total - giftUsed
  const online = toPay > 0 && stripeKey(env)
  const ref = makeRef('LL')
  const pay = toPay === 0 ? 'gift' : online ? 'card' : 'counter'
  const status = pay === 'card' ? 'pending' : 'new'
  await D.prepare(`INSERT INTO orders (ref, kind, status, name, email, phone, items, pickup_date, pickup_mins, total, gift_code, gift_used, to_pay, pay, note, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(ref, kind, status, name, email, phone, JSON.stringify(items), date, mins, total, gift?.code || null, giftUsed, toPay, pay, note, Date.now()).run()

  if (pay === 'card') {
    const lines = items.map((i) => ({ name: i.name, qty: i.qty, amount: i.price, description: i.message ? `Written on top: ${i.message}` : '' }))
    // A gift card's part comes off as a single line, so Stripe charges only the rest
    if (giftUsed) { lines.length = 0; lines.push({ name: `${kind === 'order' ? 'Order' : 'Cake and catering order'} ${ref}`, qty: 1, amount: toPay, description: `${money(total)}, less ${money(giftUsed)} from gift card ${gift.code}` }) }
    const done = `/${kind === 'order' ? 'order' : 'cakes'}/done/?ref=${ref}`
    const s = await checkout(env, { ref, kind, email, lines, done, back: `/${kind === 'order' ? 'order' : 'cakes'}/?cancelled=${ref}` })
    if (!s) { await D.prepare("UPDATE orders SET status = 'failed' WHERE ref = ?").bind(ref).run(); return json({ error: 'stripe' }, 502) }
    await D.prepare('UPDATE orders SET session = ? WHERE ref = ?').bind(s.id, ref).run()
    return json({ ref, url: s.url })
  }
  await finishOrder(env, D, ref)
  return json({ ref, done: `/${kind === 'order' ? 'order' : 'cakes'}/done/?ref=${ref}` })
}

// The order counts: take the gift card's part, email the customer (once), and the café for cakes
async function finishOrder(env, D, ref) {
  const o = await D.prepare('SELECT * FROM orders WHERE ref = ?').bind(ref).first()
  if (!o) return null
  if (o.status === 'pending') await D.prepare("UPDATE orders SET status = 'new' WHERE ref = ? AND status = 'pending'").bind(ref).run()
  if (o.gift_code && o.gift_used && !o.emailed) {
    const r = await D.prepare('UPDATE gifts SET balance = balance - ? WHERE code = ? AND balance >= ?').bind(o.gift_used, o.gift_code, o.gift_used).run()
    if (!r.meta?.changes) await D.prepare("UPDATE orders SET note = trim(coalesce(note, '') || ' [Gift card balance was too low when confirmed: check at the till]') WHERE ref = ?").bind(ref).run()
  }
  const claim = await D.prepare('UPDATE orders SET emailed = 1 WHERE ref = ? AND emailed = 0').bind(ref).run()
  if (claim.meta?.changes) {
    const items = JSON.parse(o.items)
    const when = `${o.pickup_date === now().key ? 'Today' : longDay(o.pickup_date)} at ${fmtTime(o.pickup_mins)}`
    const paid = o.pay === 'card' ? `Paid by card${o.gift_used ? ` and ${money(o.gift_used)} from your gift card` : ''}` : o.pay === 'gift' ? 'Paid with your gift card' : 'Pay when you collect'
    const list = items.map((i) => [`${i.qty} × ${i.name}${i.message ? ` (“${i.message}”)` : ''}`, money(i.price * i.qty)])
    const cake = o.kind === 'catering'
    const title = cake ? 'Your order is booked in' : 'Your order is in'
    const inner = `<p>Thanks, ${escape(o.name)}. ${cake ? `We’ll have it ready for you on <b>${escape(when)}</b>.` : `It’ll be ready at the end of the counter <b>${escape(when.toLowerCase().startsWith('today') ? when.toLowerCase() : when)}</b>. Give your name or the order number.`}</p>
      <p style="font-size:22px;margin:16px 0">Order <b>${o.ref}</b></p>${rows([...list, ['Total', money(o.total)]])}<p>${escape(paid)}.</p>
      <p>Need to change something? Call us on <a href="tel:${CAFE.tel}" style="color:#b8402a">${CAFE.phone}</a>${cake ? ' at least 24 hours before' : ''}.</p>`
    await mail(env, { email: o.email, name: o.name }, `${cake ? 'Cake order' : 'Order'} ${o.ref}: ${when}`, title, inner, `${title}. Order ${o.ref}, ${when}. ${items.map((i) => `${i.qty} x ${i.name}`).join(', ')}. Total ${money(o.total)}. ${paid}.`)
    if (cake) await mail(env, toCafe(env), `New cake order ${o.ref} for ${when}`, `Cake order for ${when}`, `<p>${escape(o.name)} · <a href="mailto:${escape(o.email)}">${escape(o.email)}</a> · ${escape(o.phone)}</p>${rows([...list, ['Total', money(o.total)]])}<p>${escape(paid)}.${o.note ? `<br>Note: ${escape(o.note)}` : ''}</p>`, `Cake order ${o.ref} for ${when} from ${o.name}, ${o.phone}.`)
  }
  return o
}

// ---------------------------------------------------------------- Tables
// Free start times on a day for a party: { times: [{ mins, free }] }
async function slots(D, url) {
  const date = url.searchParams.get('date') || '', party = Number(url.searchParams.get('party'))
  if (!validKey(date) || !Number.isInteger(party) || party < 1 || party > TABLES.maxParty) return json({ error: 'invalid' }, 422)
  const S = await settings(D)
  const h = openOn(S, date)
  const ahead = minsUntil(date, 0)
  if (!h || ahead > TABLES.days * 1440 + 1440 || ahead < -1440) return json({ times: [], closed: !h })
  const taken = (await D.prepare("SELECT start, tbl FROM bookings WHERE date = ? AND status = 'booked'").bind(date).all()).results
  const times = []
  for (let m = h[0]; m <= h[1] - TABLES.lastBefore; m += TABLES.every) {
    if (minsUntil(date, m) < 30) continue
    times.push({ mins: m, free: tableFor(taken, m, party) !== null })
  }
  return json({ times })
}
// The smallest free table that seats the party at a time, as its index in TABLES.sizes, or null
function tableFor(taken, start, party) {
  const order = TABLES.sizes.map((size, i) => ({ size, i })).filter((t) => t.size >= party).sort((a, b) => a.size - b.size)
  for (const t of order) if (!taken.some((b) => b.tbl === t.i && Math.abs(b.start - start) < TABLES.minutes)) return t.i
  return null
}
async function book(request, env, D) {
  const b = await body(request)
  if (!b) return json({ error: 'invalid_request' }, 400)
  if (await limited(D, request, 'book', 6)) return json({ error: 'too_many' }, 429)
  const S = await settings(D)
  const date = String(b.date || ''), start = Number(b.mins), party = Number(b.party)
  const name = clean(b.name, 80), email = clean(b.email, 200), phone = clean(b.phone, 30), note = clean(b.note, 300)
  if (!name) return json({ error: 'name' }, 422)
  if (!EMAIL.test(email)) return json({ error: 'email' }, 422)
  if (phone.replace(/\D/g, '').length < 10) return json({ error: 'phone' }, 422)
  if (!validKey(date) || !Number.isInteger(start) || start % TABLES.every || !Number.isInteger(party) || party < 1 || party > TABLES.maxParty) return json({ error: 'invalid' }, 422)
  const h = openOn(S, date)
  if (!h || start < h[0] || start > h[1] - TABLES.lastBefore || minsUntil(date, start) < 30 || minsUntil(date, start) > TABLES.days * 1440 + 1440) return json({ error: 'time' }, 422)
  // Pick a table and save it in one step: the insert only goes in if that table is still free
  for (let tries = 0; tries < 3; tries++) {
    const taken = (await D.prepare("SELECT start, tbl FROM bookings WHERE date = ? AND status = 'booked'").bind(date).all()).results
    const tbl = tableFor(taken, start, party)
    if (tbl === null) return json({ error: 'full' }, 409)
    const ref = makeRef('LB'), t = token()
    const r = await D.prepare(`INSERT INTO bookings (ref, date, start, party, tbl, name, email, phone, note, status, token, created)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 'booked', ?, ? WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE date = ? AND tbl = ? AND status = 'booked' AND abs(start - ?) < ?)`)
      .bind(ref, date, start, party, tbl, name, email, phone, note, t, Date.now(), date, tbl, start, TABLES.minutes).run()
    if (!r.meta?.changes) continue
    const when = `${longDay(date)} at ${fmtTime(start)}`
    const manage = `${SITE}/book/manage/?ref=${ref}&t=${t}`
    await mail(env, { email, name }, `Table booked: ${when}`, 'Your table is booked',
      `<p>Thanks, ${escape(name)}. We’ll see you then.</p>${rows([['When', when], ['People', String(party)], ['Booking', ref]])}
       <p>We keep the table for 15 minutes after the time. If you’re running late, call <a href="tel:${CAFE.tel}" style="color:#b8402a">${CAFE.phone}</a>.</p>
       <p><a href="${manage}" style="display:inline-block;background:#2b1d14;color:#fbf7f0;padding:12px 20px;border-radius:999px;text-decoration:none">Change or cancel</a></p>
       <p><a href="${SITE}/api/larder/booking?ref=${ref}&t=${t}&ics=1" style="color:#b8402a">Add it to your calendar</a></p>`,
      `Your table is booked: ${when}, ${party} people, booking ${ref}. Change or cancel: ${manage}`)
    return json({ ref, t })
  }
  return json({ error: 'full' }, 409)
}
async function booking(D, url) {
  const r = await D.prepare('SELECT ref, date, start, party, name, status, token FROM bookings WHERE ref = ?').bind(url.searchParams.get('ref') || '').first()
  if (!r || r.token !== url.searchParams.get('t')) return json({ error: 'not_found' }, 404)
  if (url.searchParams.get('ics')) {
    const [y, m, d] = r.date.split('-')
    const t = (mins) => `${y}${m}${d}T${pad(Math.floor(mins / 60))}${pad(mins % 60)}00`
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Larder & Loaf//Bookings//EN', 'BEGIN:VEVENT', `UID:${r.ref}@larder.pagesbyalexa.com`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=Europe/London:${t(r.start)}`, `DTEND;TZID=Europe/London:${t(r.start + TABLES.minutes)}`,
      `SUMMARY:Table for ${r.party} at Larder & Loaf`, `LOCATION:${CAFE.street}\\, ${CAFE.area}\\, ${CAFE.town}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="larder-${r.ref}.ics"` } })
  }
  return json({ ref: r.ref, date: r.date, mins: r.start, party: r.party, name: r.name, status: r.status })
}
async function cancelBooking(request, env, D) {
  const b = await body(request)
  const r = b && (await D.prepare('SELECT * FROM bookings WHERE ref = ?').bind(String(b.ref || '')).first())
  if (!r || r.token !== b.t) return json({ error: 'not_found' }, 404)
  if (r.status !== 'booked') return json({ ok: true, status: r.status })
  await D.prepare("UPDATE bookings SET status = 'cancelled' WHERE ref = ?").bind(r.ref).run()
  await mail(env, { email: r.email, name: r.name }, `Booking cancelled: ${longDay(r.date)}`, 'Your booking is cancelled', `<p>We’ve cancelled your table for ${r.party} on ${escape(longDay(r.date))} at ${fmtTime(r.start)} (${r.ref}). Hope to see you another time.</p>`, `Your booking ${r.ref} is cancelled.`)
  return json({ ok: true, status: 'cancelled' })
}

// ---------------------------------------------------------------- Workshops
// The next eight dates of each class, with seats left
async function workshopDates(D) {
  const t = now()
  const S = await settings(D)
  const since = Date.now() - HOLD_MINS * 60000
  const used = (await D.prepare("SELECT workshop, date, SUM(count) AS n FROM seats WHERE status = 'paid' OR (status = 'pending' AND created > ?) GROUP BY workshop, date").bind(since).all()).results
  const out = WORKSHOPS.map((w) => {
    const dates = []
    for (let i = 1; dates.length < 8 && i < 70; i++) {
      const key = addDays(t.key, i)
      if (dayOf(key) !== w.day || S.closed[key] || CAFE.closed[key.slice(5)]) continue
      const n = used.find((u) => u.workshop === w.id && u.date === key)?.n || 0
      dates.push({ date: key, left: Math.max(0, w.seats - n) })
    }
    return { id: w.id, dates }
  })
  return json({ workshops: out, pay: true })
}
async function bookWorkshop(request, env, D) {
  const b = await body(request)
  if (!b) return json({ error: 'invalid_request' }, 400)
  if (await limited(D, request, 'workshop', 6)) return json({ error: 'too_many' }, 429)
  if (!stripeKey(env)) return json({ error: 'payments_off' }, 503)
  const w = workshopById(b.workshop)
  const date = String(b.date || ''), count = Number(b.count)
  const name = clean(b.name, 80), email = clean(b.email, 200), phone = clean(b.phone, 30)
  if (!w || !validKey(date) || dayOf(date) !== w.day || minsUntil(date, w.start) < 24 * 60 || minsUntil(date, w.start) > 70 * 1440) return json({ error: 'date' }, 422)
  if (!Number.isInteger(count) || count < 1 || count > 4) return json({ error: 'count' }, 422)
  if (!name) return json({ error: 'name' }, 422)
  if (!EMAIL.test(email)) return json({ error: 'email' }, 422)
  const ref = makeRef('LW')
  const since = Date.now() - HOLD_MINS * 60000
  // Only goes in if the seats are still there
  const r = await D.prepare(`INSERT INTO seats (ref, workshop, date, count, name, email, phone, total, status, created)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ? WHERE (SELECT coalesce(SUM(count), 0) FROM seats WHERE workshop = ? AND date = ? AND (status = 'paid' OR (status = 'pending' AND created > ?))) + ? <= ?`)
    .bind(ref, w.id, date, count, name, email, phone, w.price * count, Date.now(), w.id, date, since, count, w.seats).run()
  if (!r.meta?.changes) return json({ error: 'full' }, 409)
  const s = await checkout(env, { ref, kind: 'workshop', email, lines: [{ name: `${w.name}: ${longDay(date)}, ${fmtTime(w.start)}`, qty: count, amount: w.price, description: `At ${CAFE.name}, ${CAFE.street}. ${w.mins / 60} hours.` }], done: `/workshops/done/?ref=${ref}`, back: `/workshops/?cancelled=${ref}` })
  if (!s) { await D.prepare("UPDATE seats SET status = 'failed' WHERE ref = ?").bind(ref).run(); return json({ error: 'stripe' }, 502) }
  await D.prepare('UPDATE seats SET session = ? WHERE ref = ?').bind(s.id, ref).run()
  return json({ ref, url: s.url })
}

// ---------------------------------------------------------------- Gift cards
async function buyGift(request, env, D) {
  const b = await body(request)
  if (!b) return json({ error: 'invalid_request' }, 400)
  if (await limited(D, request, 'gift', 6)) return json({ error: 'too_many' }, 429)
  if (!stripeKey(env)) return json({ error: 'payments_off' }, 503)
  const amount = Number(b.amount)
  if (!Number.isInteger(amount) || amount < GIFT.min || amount > GIFT.max) return json({ error: 'amount' }, 422)
  const buyerName = clean(b.buyerName, 80), buyerEmail = clean(b.buyerEmail, 200)
  const toName = clean(b.toName, 80), toEmail = clean(b.toEmail, 200), message = clean(b.message, 240)
  if (!buyerName) return json({ error: 'buyerName' }, 422)
  if (!EMAIL.test(buyerEmail)) return json({ error: 'buyerEmail' }, 422)
  if (!toName) return json({ error: 'toName' }, 422)
  if (toEmail && !EMAIL.test(toEmail)) return json({ error: 'toEmail' }, 422)
  const ref = makeRef('LG'), code = makeRef('LLGC', 2)
  const expires = addDays(now().key, Math.round(GIFT.months * 30.44))
  await D.prepare(`INSERT INTO gifts (code, ref, amount, balance, buyer_name, buyer_email, to_name, to_email, message, status, expires, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`).bind(code, ref, amount * 100, amount * 100, buyerName, buyerEmail, toName, toEmail || null, message, expires, Date.now()).run()
  const s = await checkout(env, { ref, kind: 'gift', email: buyerEmail, lines: [{ name: `Larder & Loaf gift card, ${money(amount * 100)}`, qty: 1, amount: amount * 100, description: `For ${toName}. Valid for ${GIFT.months} months, in the café and online.` }], done: `/gift-cards/done/?ref=${ref}`, back: `/gift-cards/?cancelled=${ref}` })
  if (!s) { await D.prepare("UPDATE gifts SET status = 'failed' WHERE ref = ?").bind(ref).run(); return json({ error: 'stripe' }, 502) }
  await D.prepare('UPDATE gifts SET session = ? WHERE ref = ?').bind(s.id, ref).run()
  return json({ ref, url: s.url })
}
async function giftBalance(D, url) {
  const g = await D.prepare("SELECT balance, expires FROM gifts WHERE code = ? AND status = 'paid'").bind(clean(url.searchParams.get('code'), 20).toUpperCase()).first()
  if (!g) return json({ error: 'not_found' }, 404)
  return json({ balance: g.balance, expires: g.expires, expired: g.expires < now().key })
}

// ---------------------------------------------------------------- Private hire and big orders
async function enquiry(request, env, D) {
  const b = await body(request)
  if (!b) return json({ error: 'invalid_request' }, 400)
  if (clean(b.company, 100)) return json({ ok: true }) // the hidden field bots fill in
  if (await limited(D, request, 'enquiry', 4)) return json({ error: 'too_many' }, 429)
  const name = clean(b.name, 80), email = clean(b.email, 200), phone = clean(b.phone, 30)
  const what = clean(b.what, 60), date = clean(b.date, 20), people = clean(b.people, 10), message = clean(b.message, 2000)
  if (!name) return json({ error: 'name' }, 422)
  if (!EMAIL.test(email)) return json({ error: 'email' }, 422)
  if (message.length < 10) return json({ error: 'message' }, 422)
  const list = [['Name', name], ['Email', email], ['Phone', phone || '–'], ['For', what || '–'], ['Date', date || '–'], ['People', people || '–']]
  const sent = await mail(env, toCafe(env), `Private hire enquiry from ${name}${date ? ` for ${date}` : ''}`, 'Private hire enquiry', `${rows(list)}<p style="white-space:pre-wrap">${escape(message)}</p>`, `${list.map(([a, v]) => `${a}: ${v}`).join('\n')}\n\n${message}`)
  if (!sent.ok) return json({ error: 'send' }, 502)
  await mail(env, { email, name }, 'We’ve got your message', 'Thanks, we’ve got it', `<p>Hi ${escape(name)}, thanks for asking about ${escape(what ? what.toLowerCase() : 'private hire')}. We’ll reply within two days, usually sooner. Here’s what you sent:</p><p style="white-space:pre-wrap;color:#5c4636">${escape(message)}</p>`, `Thanks, we've got your message and will reply within two days.`)
  return json({ ok: true })
}

// ---------------------------------------------------------------- Coming back from Stripe
// GET /api/larder/confirm?ref=…&session_id=… (session_id only after a card payment)
async function confirm(env, D, url) {
  const ref = url.searchParams.get('ref') || '', sid = url.searchParams.get('session_id')
  if (/^LL-/.test(ref)) {
    let o = await D.prepare('SELECT * FROM orders WHERE ref = ?').bind(ref).first()
    if (!o) return json({ error: 'not_found' }, 404)
    if (o.status === 'pending') {
      const p = await paidSession(env, sid || o.session, ref)
      if (!p || p.unpaid) return json({ status: 'unpaid' })
      o = await finishOrder(env, D, ref)
    }
    return json({ status: 'ok', kind: o.kind, ref: o.ref, items: JSON.parse(o.items), date: o.pickup_date, mins: o.pickup_mins, total: o.total, giftUsed: o.gift_used, pay: o.pay, name: o.name })
  }
  if (/^LW-/.test(ref)) {
    const s = await D.prepare('SELECT * FROM seats WHERE ref = ?').bind(ref).first()
    if (!s) return json({ error: 'not_found' }, 404)
    if (s.status !== 'paid') {
      const p = await paidSession(env, sid || s.session, ref)
      if (!p || p.unpaid) return json({ status: 'unpaid' })
      await D.prepare("UPDATE seats SET status = 'paid' WHERE ref = ?").bind(ref).run()
    }
    const claim = await D.prepare('UPDATE seats SET emailed = 1 WHERE ref = ? AND emailed = 0').bind(ref).run()
    const w = workshopById(s.workshop)
    const when = `${longDay(s.date)} at ${fmtTime(w.start)}`
    if (claim.meta?.changes) await mail(env, { email: s.email, name: s.name }, `You’re booked: ${w.name}, ${longDay(s.date)}`, 'You’re booked in', `<p>Thanks, ${escape(s.name)}. See you in the bakery.</p>${rows([['Workshop', w.name], ['When', when], ['Places', String(s.count)], ['Paid', money(s.total)], ['Booking', s.ref]])}<p>Come to the café door 5 minutes before; we lock up after closing. Wear shoes you don’t mind getting floury. If you can’t come, tell us 72 hours before and we’ll move you to another date.</p>`, `You're booked: ${w.name}, ${when}, ${s.count} place(s), ${s.ref}.`)
    return json({ status: 'ok', kind: 'workshop', ref: s.ref, workshop: w.id, date: s.date, count: s.count, total: s.total, name: s.name })
  }
  if (/^LG-/.test(ref)) {
    const g = await D.prepare('SELECT * FROM gifts WHERE ref = ?').bind(ref).first()
    if (!g) return json({ error: 'not_found' }, 404)
    if (g.status !== 'paid') {
      const p = await paidSession(env, sid || g.session, ref)
      if (!p || p.unpaid) return json({ status: 'unpaid' })
      await D.prepare("UPDATE gifts SET status = 'paid' WHERE ref = ?").bind(ref).run()
    }
    const claim = await D.prepare('UPDATE gifts SET emailed = 1 WHERE ref = ? AND emailed = 0').bind(ref).run()
    const card = `<div style="background:#b8402a;color:#fbf7f0;border-radius:18px;padding:24px;margin:16px 0"><p style="margin:0;font-size:13px;letter-spacing:2px;text-transform:uppercase">Gift card</p><p style="margin:6px 0 14px;font:500 36px Georgia,serif">${money(g.amount)}</p><p style="margin:0;font-size:20px;letter-spacing:2px;font-family:monospace">${g.code}</p></div>`
    const how = `<p>Show the code at the till, or type it when you order ahead on <a href="${SITE}/order/" style="color:#b8402a">our website</a>. It’s good until ${escape(longDay(g.expires))}, and anything left stays on it.</p>`
    if (claim.meta?.changes) {
      await mail(env, { email: g.buyer_email, name: g.buyer_name }, `Your gift card for ${g.to_name}`, `Your gift card for ${g.to_name}`, `<p>Thanks, ${escape(g.buyer_name)}.${g.to_email ? ` We’ve sent it to ${escape(g.to_name)} at ${escape(g.to_email)}.` : ' Here it is to pass on: forward this email, or print it.'}</p>${card}${how}`, `Gift card ${g.code}, ${money(g.amount)}, for ${g.to_name}.`)
      if (g.to_email) await mail(env, { email: g.to_email, name: g.to_name }, `${g.buyer_name} sent you a Larder & Loaf gift card`, `A gift from ${g.buyer_name}`, `<p>Hi ${escape(g.to_name)},</p>${g.message ? `<p style="font:italic 19px Georgia,serif;border-left:3px solid #b8402a;padding-left:14px">${escape(g.message)}</p>` : ''}${card}${how}`, `${g.buyer_name} sent you a ${money(g.amount)} Larder & Loaf gift card: ${g.code}.`)
    }
    return json({ status: 'ok', kind: 'gift', ref: g.ref, code: g.code, amount: g.amount, toName: g.to_name, toEmail: g.to_email, expires: g.expires })
  }
  return json({ error: 'not_found' }, 404)
}

// ---------------------------------------------------------------- Owner area
const COOKIE = 'll_owner'
async function sign(env, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(`larder:${env.LARDER_ADMIN_PASSWORD}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('')
}
function sameText(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0)
  return diff === 0
}
async function isOwner(request, env) {
  if (!env.LARDER_ADMIN_PASSWORD) return false
  const c = (request.headers.get('cookie') || '').split(/;\s*/).find((p) => p.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || ''
  const [exp, mac] = c.split('.')
  if (!exp || !mac || Number(exp) < Date.now()) return false
  return sameText(mac, await sign(env, exp))
}
async function admin(request, env, D, path, url) {
  if (!env.LARDER_ADMIN_PASSWORD) return json({ error: 'no_password' }, 503)
  if (path === '/admin/login' && request.method === 'POST') {
    if (D && (await limited(D, request, 'login', 10, 15))) return json({ error: 'too_many' }, 429)
    const b = await body(request)
    if (!b || !sameText(String(b.password || ''), env.LARDER_ADMIN_PASSWORD)) return json({ error: 'wrong' }, 401)
    const exp = String(Date.now() + 12 * 3600e3)
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/api/larder/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200` })
  }
  if (path === '/admin/logout') return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/api/larder/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0` })
  if (!(await isOwner(request, env))) return json({ error: 'login' }, 401)
  if (!D) return json({ error: 'not_ready' }, 503)

  // The day: orders to collect, tables, workshop places
  if (path === '/admin/day' && request.method === 'GET') {
    const date = validKey(url.searchParams.get('date') || '') ? url.searchParams.get('date') : now().key
    const orders = (await D.prepare("SELECT ref, kind, status, name, email, phone, items, pickup_mins, total, gift_used, to_pay, pay, note FROM orders WHERE pickup_date = ? AND status IN ('new', 'ready', 'collected') ORDER BY pickup_mins").bind(date).all()).results.map((o) => ({ ...o, items: JSON.parse(o.items) }))
    const bookings = (await D.prepare("SELECT ref, start, party, tbl, name, email, phone, note, status FROM bookings WHERE date = ? AND status IN ('booked', 'arrived', 'no-show') ORDER BY start").bind(date).all()).results
    const seats = (await D.prepare("SELECT ref, workshop, count, name, email, phone, total FROM seats WHERE date = ? AND status = 'paid' ORDER BY created").bind(date).all()).results
    const upcoming = (await D.prepare("SELECT pickup_date AS date, COUNT(*) AS n FROM orders WHERE kind = 'catering' AND status = 'new' AND pickup_date > ? GROUP BY pickup_date ORDER BY pickup_date LIMIT 10").bind(date).all()).results
    return json({ date, orders, bookings, seats, upcoming, settings: await settings(D) })
  }
  if (path === '/admin/status' && request.method === 'POST') {
    const b = await body(request)
    const ref = String(b?.ref || ''), status = String(b?.status || '')
    if (/^LL-/.test(ref) && ['new', 'ready', 'collected', 'cancelled'].includes(status)) await D.prepare("UPDATE orders SET status = ? WHERE ref = ? AND status != 'pending'").bind(status, ref).run()
    else if (/^LB-/.test(ref) && ['booked', 'arrived', 'no-show', 'cancelled'].includes(status)) await D.prepare('UPDATE bookings SET status = ? WHERE ref = ?').bind(status, ref).run()
    else return json({ error: 'invalid' }, 422)
    return json({ ok: true })
  }
  // Prices, sold out, hours, closed days, pausing orders
  if (path === '/admin/settings' && request.method === 'POST') {
    const b = await body(request)
    if (!b) return json({ error: 'invalid_request' }, 400)
    const prices = {}
    for (const [id, v] of Object.entries(b.prices || {})) if (itemById(id) && Number.isInteger(v) && v >= 0 && v <= 10000 && v !== itemById(id).price) prices[id] = v
    const soldout = (Array.isArray(b.soldout) ? b.soldout : []).filter((id) => itemById(id)).slice(0, 100)
    const hours = {}
    for (const d of [0, 1, 2, 3, 4, 5, 6]) {
      const h = b.hours?.[d]
      if (h === null) hours[d] = null
      else if (Array.isArray(h) && h.every(Number.isInteger) && h[0] >= 300 && h[1] <= 1380 && h[1] - h[0] >= 120 && h[0] % 15 === 0 && h[1] % 15 === 0) hours[d] = [h[0], h[1]]
      else hours[d] = CAFE.hours[d]
    }
    const closed = {}
    for (const [k, v] of Object.entries(b.closed || {}).slice(0, 60)) if (validKey(k) && k >= now().key) closed[k] = clean(v, 60) || 'Closed'
    const value = JSON.stringify({ prices, soldout, hours, closed, paused: Boolean(b.paused) })
    await D.prepare("INSERT INTO settings (key, value) VALUES ('cafe', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(value).run()
    return json({ ok: true, settings: await settings(D) })
  }
  return json({ error: 'not_found' }, 404)
}
