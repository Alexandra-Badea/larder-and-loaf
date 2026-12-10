// The pages that take orders, bookings and payments, and the owner area. Each page is { title, draw, bind }:
// draw gives its HTML, bind wires it up once it's on the page. The server (worker/larder.js) checks
// everything again and works out every price itself.

import { CAFE, SERVICE, MENU, SECTIONS, MILKS, ORDER, TABLES, WORKSHOPS, CAKES, BOXES, CATERING, CAKE_MESSAGE_MAX, GIFT, TAGS, itemById, workshopById, sectionById } from './data.js'
import { now, hoursOn, fmtTime, fmtRange, money, addDays, dayOf, minsUntil, fmtDay, relDay, DAYS } from './time.js'
import { $, $$, esc, photo } from './ui.js'
import { live, priceOf, soldOut, api, errorText, load } from './live.js'

const NAME = CAFE.name
const params = () => new URLSearchParams(location.search)
const head = (crumb, title, lede = '') => `<div class="page-head"><div class="wrap"><p class="crumbs"><a href="/">Home</a> / ${esc(crumb)}</p><h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div></div>`
const field = (id, label, attrs = '', hint = '') => `<label class="field" for="${id}"><span>${label}</span><input id="${id}" name="${id}" ${attrs}>${hint ? `<small>${hint}</small>` : ''}</label>`
const status = (id = 'form-status') => `<p class="form-status" id="${id}" role="status" aria-live="polite"></p>`
function say(el, text, good = false) { el.textContent = text; el.className = `form-status ${text ? (good ? 'good' : 'bad') : ''}` }
// Disables the button while a request runs, and puts it back after
async function busy(button, text, fn) {
  const was = button.innerHTML
  button.disabled = true
  button.textContent = text
  try { return await fn() } finally { button.disabled = false; button.innerHTML = was }
}
const value = (id) => $(`#${id}`)?.value.trim() || ''
// Remember the visitor's details for the next form (in this browser only)
const ME = 'larder:me'
const me = () => { try { return JSON.parse(localStorage.getItem(ME) || '{}') } catch { return {} } }
const remember = (d) => { try { localStorage.setItem(ME, JSON.stringify({ ...me(), ...d })) } catch {} }
const you = (phone = false, phoneRequired = false) => {
  const m = me()
  return `<div class="fields two">${field('f-name', 'Your name', `autocomplete="name" required value="${esc(m.name || '')}"`)}${field('f-email', 'Email', `type="email" autocomplete="email" inputmode="email" required value="${esc(m.email || '')}"`, 'For your confirmation')}${phone ? field('f-phone', `Phone${phoneRequired ? '' : ' (optional)'}`, `type="tel" autocomplete="tel" inputmode="tel" ${phoneRequired ? 'required' : ''} value="${esc(m.phone || '')}"`, 'Only if we need to reach you about it') : ''}</div>`
}
const keep = () => remember({ name: value('f-name'), email: value('f-email'), ...($('#f-phone') ? { phone: value('f-phone') } : {}) })

// The days the café is open from today, as keys
function openDays(from, count, max = 90) {
  const out = []
  for (let i = 0; out.length < count && i < max; i++) {
    const key = addDays(now().key, from + i)
    if (hoursOn(key, dayOf(key))) out.push(key)
  }
  return out
}
const dayChips = (name, days, picked) => `<div class="chips" role="radiogroup" aria-label="Day">${days.map((d) => `<button type="button" class="chip day-chip" role="radio" aria-checked="${d === picked}" data-${name}="${d}"><b>${relDay(d, true).split(' ')[0]}</b><span>${relDay(d) === 'Today' || relDay(d) === 'Tomorrow' ? fmtDay(d, true).slice(4) : fmtDay(d, true).slice(4)}</span></button>`).join('')}</div>`
function pickChip(group, attr, cb) {
  $$(`[data-${attr}]`, group).forEach((b) => b.addEventListener('click', () => {
    $$(`[data-${attr}]`, group).forEach((x) => x.setAttribute('aria-checked', String(x === b)))
    cb(b.dataset[attr.replace(/-./g, (m) => m[1].toUpperCase())])
  }))
}

// ================================================================ Order ahead
const BASKET = 'larder:basket'
const basket = { load() { try { return JSON.parse(localStorage.getItem(BASKET) || '[]') } catch { return [] } }, save(b) { try { localStorage.setItem(BASKET, JSON.stringify(b)) } catch {} } }
const ORDER_SECTIONS = ['bakes', 'drinks', 'breakfast', 'lunch']
const hasMilk = (m) => m.section === 'drinks' && m.allergens.includes('milk')
// The pickup times on a day that suit everything in the basket
function pickupTimes(key, items) {
  const h = hoursOn(key, dayOf(key))
  if (!h) return []
  const out = []
  for (let m = h[0]; m <= h[1] - 15; m += ORDER.slot) {
    if (minsUntil(key, m) < ORDER.leadMins) continue
    const ok = items.every(({ id }) => { const s = SERVICE[itemById(id).section]; return !s.days || (s.days.includes(dayOf(key)) && m >= s.from && m < s.to) })
    out.push({ m, ok })
  }
  return out
}

export const order = {
  title: `Order ahead · ${NAME}`,
  draw() {
    const t = now()
    const lines = (sec) => MENU.filter((m) => m.section === sec && m.order).map((m) => `<li class="pick ${soldOut(m) ? 'out' : ''}">
      <div><span class="name">${esc(m.name)}</span>${m.desc ? `<span class="desc">${esc(m.desc)}</span>` : ''}${m.tags.length ? `<span class="meta">${m.tags.map((x) => `<span class="tag" title="${TAGS[x]}">${x.toUpperCase()}</span>`).join('')}</span>` : ''}</div>
      <div class="pick-right"><span class="price">${money(priceOf(m))}</span>${soldOut(m) ? '<span class="tag out">Sold out</span>' : `${hasMilk(m) ? `<select class="milk" aria-label="Milk for the ${esc(m.name)}" data-milk="${m.id}">${MILKS.filter((x) => x !== 'No milk').map((x) => `<option>${x}</option>`).join('')}</select>` : ''}<button class="add" type="button" data-add="${m.id}" aria-label="Add a ${esc(m.name)}">Add</button>`}</div></li>`).join('')
    return `${head('Order ahead', 'Order ahead, <em>skip the queue.</em>', `Pick what you’d like and when you’ll come by. It’ll be ready at the end of the counter with your name on it. ${live.pay ? 'Pay now by card.' : 'Pay when you collect.'}`)}
    ${params().get('cancelled') ? '<div class="wrap"><p class="notice">The payment was cancelled, so nothing was charged. Your basket is still here.</p></div>' : ''}
    ${live.paused ? `<div class="wrap"><p class="notice">We’ve paused orders for a little while. You can still come in, or call ${CAFE.phone}.</p></div>` : ''}
    <div class="wrap order-layout">
      <div>
        <div class="tabs order-tabs" role="navigation" aria-label="Sections">${ORDER_SECTIONS.map((s) => `<a class="chip" href="#o-${s}">${sectionById(s).name}</a>`).join('')}</div>
        ${ORDER_SECTIONS.map((s) => `<section class="menu-sec" id="o-${s}"><header><h2 style="font-size:clamp(1.6rem,3vw,2.1rem)">${sectionById(s).name}</h2><span class="muted small">${SERVICE[s].days ? `Pickup ${SERVICE[s].label.split(', ')[1]}` : SERVICE[s].label}</span></header><ul class="items">${lines(s)}</ul></section>`).join('')}
        <p class="muted small" style="margin-top:24px">Weekend brunch is for eating in: <a class="link" href="/book/">book a table</a>. For whole cakes and sharing boxes, see <a class="link" href="/cakes/">cakes &amp; catering</a>.</p>
      </div>
      <aside class="basket" id="basket" aria-labelledby="basket-title">
        <h2 id="basket-title" style="font-size:1.6rem">Your order</h2>
        <ul class="basket-list" id="basket-list"></ul>
        <div id="basket-rest">
          <h3 class="step">When will you come by?</h3>
          <div id="o-days">${dayChips('oday', openDays(0, ORDER.days + 1, ORDER.days + 2).filter((d) => pickupTimes(d, []).length), null)}</div>
          <label class="field"><span>Time</span><select id="o-time"><option value="">Pick a day first</option></select></label>
          <p class="muted small" id="o-time-note"></p>
          <h3 class="step">Your details</h3>
          ${you()}
          <details class="gift-in"><summary>Got a gift card?</summary>${field('o-gift', 'Gift card code', 'autocomplete="off" placeholder="LLGC-XXXX-XXXX" style="text-transform:uppercase"')}</details>
          <button class="btn btn-red wide" type="button" id="o-go"${live.paused ? ' disabled' : ''}>${live.pay ? 'Pay' : 'Place order'}</button>
          ${status()}
          <p class="muted small">${live.pay ? 'Secure payment by Stripe on the next page: card, Apple Pay or Google Pay.' : 'Pay at the counter when you collect.'} Allergies? Tell us when you collect.</p>
        </div>
      </aside>
    </div>
    <a class="basket-bar" href="#basket" id="basket-bar" hidden><span id="bar-count"></span><b id="bar-total"></b></a>`
  },
  bind() {
    document.body.classList.add('ordering')
    let items = basket.load().filter((i) => itemById(i.id)?.order && !soldOut(itemById(i.id)))
    let day = null
    const list = $('#basket-list'), timeSel = $('#o-time'), note = $('#o-time-note'), st = $('#form-status')
    const totalOf = () => items.reduce((s, i) => s + priceOf(itemById(i.id)) * i.qty, 0)
    const lineName = (i) => `${itemById(i.id).name}${i.milk ? `, ${i.milk.toLowerCase()}` : ''}`
    function times() {
      if (!day) return
      const all = pickupTimes(day, items)
      const ok = all.filter((x) => x.ok)
      const was = timeSel.value
      timeSel.innerHTML = ok.length ? ok.map((x) => `<option value="${x.m}">${fmtTime(x.m)}</option>`).join('') : '<option value="">No times that day for this order</option>'
      if (ok.some((x) => String(x.m) === was)) timeSel.value = was
      const sections = [...new Set(items.map((i) => itemById(i.id).section))].filter((s) => SERVICE[s].days)
      note.textContent = sections.length ? `${sections.map((s) => sectionById(s).name).join(' and ')}: ${sections.map((s) => SERVICE[s].label).join('; ')}.` : ''
    }
    function render() {
      basket.save(items)
      const n = items.reduce((s, i) => s + i.qty, 0)
      list.innerHTML = items.length ? items.map((i, k) => `<li><span>${esc(lineName(i))}</span><span class="qty"><button type="button" data-less="${k}" aria-label="One fewer">−</button><b>${i.qty}</b><button type="button" data-more="${k}" aria-label="One more">+</button></span><span class="price">${money(priceOf(itemById(i.id)) * i.qty)}</span></li>`).join('') + `<li class="total"><span>Total</span><span></span><span class="price">${money(totalOf())}</span></li>` : '<li class="empty">Nothing yet. Add something from the list.</li>'
      $('#basket-rest').hidden = !items.length
      $('#o-go').innerHTML = live.pay ? `Pay ${money(totalOf())}` : `Place order · ${money(totalOf())}`
      $('#basket-bar').hidden = !items.length
      $('#bar-count').textContent = `${n} ${n === 1 ? 'item' : 'items'}`
      $('#bar-total').textContent = `View order · ${money(totalOf())}`
      $$('[data-less]', list).forEach((b) => b.addEventListener('click', () => { const i = items[b.dataset.less]; i.qty--; if (!i.qty) items.splice(b.dataset.less, 1); render(); times() }))
      $$('[data-more]', list).forEach((b) => b.addEventListener('click', () => { if (items.reduce((s, i) => s + i.qty, 0) < 30) items[b.dataset.more].qty++; render() }))
    }
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.add, milk = $(`[data-milk="${id}"]`)?.value || null
      const found = items.find((i) => i.id === id && (i.milk || null) === milk)
      if (items.reduce((s, i) => s + i.qty, 0) >= 30) return say(st, 'That’s a big order. Call us and we’ll sort it out together.')
      found ? found.qty++ : items.push({ id, qty: 1, ...(milk ? { milk } : {}) })
      b.textContent = 'Added'
      setTimeout(() => (b.textContent = 'Add'), 900)
      render(); times()
    }))
    pickChip($('#o-days'), 'oday', (d) => { day = d; times() })
    const first = $('[data-oday]')
    if (first) first.click()
    $('#o-go').addEventListener('click', (e) => busy(e.currentTarget, 'One moment…', async () => {
      say(st, '')
      if (!day || !timeSel.value) return say(st, 'Pick a day and a time.')
      keep()
      const res = await api('/order', { kind: 'order', items, date: day, mins: Number(timeSel.value), name: value('f-name'), email: value('f-email'), gift: value('o-gift') || undefined })
      if (!res.ok) return say(st, errorText(res))
      basket.save([])
      if (res.data.url) location.href = res.data.url
      else go(res.data.done)
    }))
    render()
  },
}

// ================================================================ Done pages (back from Stripe, or straight after ordering)
function donePage(crumb, back) {
  return {
    title: `${crumb} · ${NAME}`,
    draw: () => `${head(crumb, 'One moment…')}<section class="tight"><div class="wrap"><div class="done" id="done"><p class="lede">Checking your payment…</p></div></div></section>`,
    async bind() {
      const p = params()
      const box = $('#done')
      let res
      for (let i = 0; i < 4; i++) {
        res = await api(`/confirm?ref=${encodeURIComponent(p.get('ref') || '')}${p.get('session_id') ? `&session_id=${encodeURIComponent(p.get('session_id'))}` : ''}`)
        if (!res.ok || res.data.status !== 'unpaid') break
        await new Promise((r) => setTimeout(r, 1500))
      }
      const h1 = $('.page-head h1')
      if (!res.ok) { h1.textContent = 'We couldn’t find that'; box.innerHTML = `<p class="lede">If you’ve paid, your confirmation email has everything. Or call us on <a class="link" href="tel:${CAFE.tel}">${CAFE.phone}</a>.</p>`; return }
      if (res.data.status === 'unpaid') { h1.textContent = 'The payment didn’t go through'; box.innerHTML = `<p class="lede">Nothing was charged. You can try again.</p><a class="btn btn-red" href="${back}">Try again</a>`; return }
      const d = res.data
      if (d.kind === 'order' || d.kind === 'catering') {
        h1.innerHTML = d.kind === 'order' ? `Thanks, ${esc(d.name.split(' ')[0])}. <em>It’s in.</em>` : `Thanks, ${esc(d.name.split(' ')[0])}. <em>Your order is booked in.</em>`
        box.innerHTML = `<div class="ticket"><p class="eyebrow">Order ${esc(d.ref)}</p><p class="big">${esc(relDay(d.date))} at ${fmtTime(d.mins)}</p>
          <ul class="basket-list">${d.items.map((i) => `<li><span>${i.qty} × ${esc(i.name)}${i.message ? ` <i class="muted">“${esc(i.message)}”</i>` : ''}</span><span></span><span class="price">${money(i.price * i.qty)}</span></li>`).join('')}<li class="total"><span>Total</span><span></span><span class="price">${money(d.total)}</span></li></ul>
          <p>${d.pay === 'card' ? `Paid${d.giftUsed ? `, with ${money(d.giftUsed)} from your gift card` : ''}.` : d.pay === 'gift' ? 'Paid with your gift card.' : 'Pay when you collect.'} We’ve emailed you a copy.</p>
          <p class="muted">${d.kind === 'order' ? 'Come to the end of the counter and give your name or the order number.' : `Collect from the counter. To change anything, call ${CAFE.phone} at least 24 hours before.`}</p></div>
          <div class="row"><a class="btn btn-line" href="${CAFE.maps}" target="_blank" rel="noopener">Directions</a><a class="link" href="/">Back to the home page</a></div>`
      } else if (d.kind === 'workshop') {
        const w = workshopById(d.workshop)
        h1.innerHTML = `You’re booked in, <em>${esc(d.name.split(' ')[0])}.</em>`
        box.innerHTML = `<div class="ticket"><p class="eyebrow">Booking ${esc(d.ref)}</p><p class="big">${esc(w.name)}</p><p>${esc(fmtDay(d.date))}, ${fmtRange(w.start, w.start + w.mins)} · ${d.count} ${d.count === 1 ? 'place' : 'places'} · ${money(d.total)} paid</p><p class="muted">Come to the café door 5 minutes before; we lock up after closing. We’ve emailed you the details.</p></div>`
      } else if (d.kind === 'gift') {
        h1.innerHTML = `Your gift card for <em>${esc(d.toName)}.</em>`
        box.innerHTML = `<div class="giftcard"><span>Gift card</span><b>${money(d.amount)}</b><code>${esc(d.code)}</code><small>Good until ${esc(fmtDay(d.expires))}</small></div>
          <p class="lede" style="margin-top:20px">${d.toEmail ? `We’ve emailed it to ${esc(d.toName)}, and sent you a copy.` : 'We’ve emailed it to you, ready to pass on or print.'}</p>`
      }
    },
  }
}
export const orderDone = donePage('Order ahead', '/order/')
export const cakesDone = donePage('Cakes', '/cakes/')
export const workshopsDone = donePage('Workshops', '/workshops/')
export const giftDone = donePage('Gift cards', '/gift-cards/')

// ================================================================ Book a table
export const book = {
  title: `Book a table · ${NAME}`,
  draw() {
    const days = openDays(0, 14, TABLES.days)
    return `${head('Book a table', 'Book a table', `For breakfast, lunch or weekend brunch, up to ${TABLES.maxParty} people. We keep half the room for walk-ins, so if it’s full here, just come by.`)}
    <section class="tight"><div class="wrap book-layout">
      <div class="steps-form">
        <h3 class="step">How many of you?</h3>
        <div class="chips" id="b-party" role="radiogroup" aria-label="People">${Array.from({ length: TABLES.maxParty }, (_, i) => `<button type="button" class="chip" role="radio" aria-checked="${i === 1}" data-party="${i + 1}">${i + 1}</button>`).join('')}</div>
        <p class="muted small">More than ${TABLES.maxParty}? <a class="link" href="/private-hire/">Ask about private hire</a>.</p>
        <h3 class="step">Which day?</h3>
        <div id="b-days">${dayChips('bday', days, days[0])}</div>
        <h3 class="step">What time?</h3>
        <div class="times" id="b-times" aria-live="polite"><p class="muted">Loading free times…</p></div>
        <div id="b-form" hidden>
          <h3 class="step">Your details</h3>
          ${you(true, true)}
          <label class="field"><span>Anything we should know? (optional)</span><textarea id="b-note" rows="3" maxlength="300" placeholder="A buggy, a wheelchair, a dog, a birthday…"></textarea></label>
          <button class="btn btn-red wide" type="button" id="b-go">Book the table</button>
          ${status()}
        </div>
      </div>
      <aside class="note">
        <h3>Good to know</h3>
        <p class="muted">We keep your table for 90 minutes, and for 15 minutes if you’re running late. Booking is free; you pay for what you eat.</p>
        <p class="muted">Every booking gets an email with a link to change or cancel.</p>
        <p class="muted">${SERVICE.brunch.label.split(', ')[0]}: brunch ${SERVICE.brunch.label.split(', ')[1]}.</p>
      </aside>
    </div></section>`
  },
  bind() {
    let party = 2, day = $('[data-bday]')?.dataset.bday, start = null, run = 0
    const timesBox = $('#b-times'), st = $('#form-status')
    async function load() {
      start = null
      $('#b-form').hidden = true
      if (!day) { timesBox.innerHTML = '<p class="muted">No days to book right now. Please call us.</p>'; return }
      const mine = ++run
      timesBox.innerHTML = '<p class="muted">Loading free times…</p>'
      const res = await api(`/slots?date=${day}&party=${party}`)
      if (mine !== run) return
      if (!res.ok) { timesBox.innerHTML = `<p class="form-status bad">${esc(errorText(res))}</p>`; return }
      const free = res.data.times.filter((x) => x.free)
      timesBox.innerHTML = res.data.times.length ? `<div class="chips">${res.data.times.map((x) => `<button type="button" class="chip" role="radio" aria-checked="false" data-start="${x.mins}" ${x.free ? '' : 'disabled aria-disabled="true"'}>${fmtTime(x.mins)}</button>`).join('')}</div>${free.length ? '' : `<p class="muted">We’re fully booked for ${party} on ${esc(fmtDay(day))}. Try another day, or come by: we keep tables for walk-ins.</p>`}` : '<p class="muted">No times left that day.</p>'
      pickChip(timesBox, 'start', (m) => { start = Number(m); $('#b-form').hidden = false; $('#b-go').textContent = `Book for ${party} at ${fmtTime(start)}, ${relDay(day)}` })
    }
    pickChip($('#b-party'), 'party', (n) => { party = Number(n); load() })
    pickChip($('#b-days'), 'bday', (d) => { day = d; load() })
    $('#b-go').addEventListener('click', (e) => busy(e.currentTarget, 'Booking…', async () => {
      say(st, '')
      keep()
      const res = await api('/book', { date: day, mins: start, party, name: value('f-name'), email: value('f-email'), phone: value('f-phone'), note: value('b-note') })
      if (!res.ok) { say(st, errorText(res)); if (res.data.error === 'full') load(); return }
      go(`/book/manage/?ref=${res.data.ref}&t=${res.data.t}&new=1`)
    }))
    load()
  },
}

export const manage = {
  title: `Your booking · ${NAME}`,
  draw: () => `${head('Your booking', 'Your booking')}<section class="tight"><div class="wrap"><div class="done" id="done"><p class="lede">Loading…</p></div></div></section>`,
  async bind() {
    const p = params(), ref = p.get('ref') || '', t = p.get('t') || ''
    const box = $('#done'), h1 = $('.page-head h1')
    const res = await api(`/booking?ref=${encodeURIComponent(ref)}&t=${encodeURIComponent(t)}`)
    if (!res.ok) { h1.textContent = 'We couldn’t find that booking'; box.innerHTML = `<p class="lede">Use the link in your confirmation email, or call ${CAFE.phone}.</p>`; return }
    const d = res.data
    const past = minsUntil(d.date, d.mins) < 0
    const draw = () => {
      if (d.status === 'cancelled') { h1.textContent = 'Booking cancelled'; box.innerHTML = `<p class="lede">Your table for ${d.party} on ${esc(fmtDay(d.date))} is cancelled. We’ve emailed you to say so.</p><a class="btn btn-red" href="/book/">Book another time</a>`; return }
      h1.innerHTML = p.get('new') ? `See you then, <em>${esc(d.name.split(' ')[0])}.</em>` : 'Your booking'
      box.innerHTML = `<div class="ticket"><p class="eyebrow">Booking ${esc(d.ref)}</p><p class="big">${esc(relDay(d.date))} at ${fmtTime(d.mins)}</p><p>A table for ${d.party}. ${p.get('new') ? 'We’ve emailed you the details.' : ''}</p></div>
        <div class="row"><a class="btn btn-line" href="/api/larder/booking?ref=${encodeURIComponent(ref)}&t=${encodeURIComponent(t)}&ics=1">Add to calendar</a>${past ? '' : '<button class="btn btn-line" type="button" id="m-cancel">Cancel the booking</button>'}<a class="link" href="${CAFE.maps}" target="_blank" rel="noopener">Directions</a></div>${status()}
        <p class="muted small" style="margin-top:16px">To change the time, cancel and book again, or call ${CAFE.phone}.</p>`
      $('#m-cancel')?.addEventListener('click', (e) => {
        if (!confirm(`Cancel your table for ${d.party} on ${fmtDay(d.date)} at ${fmtTime(d.mins)}?`)) return
        busy(e.currentTarget, 'Cancelling…', async () => {
          const r = await api('/booking/cancel', { ref, t })
          if (!r.ok) return say($('#form-status'), errorText(r))
          d.status = 'cancelled'; draw()
        })
      })
    }
    draw()
  },
}

// ================================================================ Workshops
export const workshops = {
  title: `Baking workshops · ${NAME}`,
  draw() {
    const photoFor = { sourdough: 'workshop', pastry: 'pastry-1', kids: 'pastry-2' }
    return `${head('Workshops', 'Bake with us, <em>in the bakery.</em>', 'Small classes in the evenings and at weekends, after we close. Everything is provided, and you take home what you make.')}
    ${params().get('cancelled') ? '<div class="wrap"><p class="notice">The payment was cancelled, so nothing was charged and your places weren’t kept.</p></div>' : ''}
    <section class="tight"><div class="wrap ws-list">${WORKSHOPS.map((w) => `<article class="ws" id="w-${w.id}">
      ${photo(photoFor[w.id], '', w.name)}
      <div class="ws-body">
        <p class="eyebrow">${DAYS[w.day]}s · ${fmtRange(w.start, w.start + w.mins)}</p>
        <h2 style="font-size:clamp(1.7rem,3vw,2.3rem)">${esc(w.name)}</h2>
        <p class="lede" style="font-size:1.0625rem">${esc(w.about)}</p>
        <ul class="ticks">${w.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <p><b style="font-size:1.4rem">${money(w.price)}</b> <span class="muted">a place · up to ${w.seats} people</span></p>
        <button class="btn btn-red" type="button" data-ws="${w.id}">Pick a date</button>
        <div class="ws-form" id="wf-${w.id}" hidden>
          <label class="field"><span>Date</span><select data-wdate="${w.id}"><option>Loading dates…</option></select></label>
          <label class="field"><span>Places</span><select data-wcount="${w.id}">${[1, 2, 3, 4].map((n) => `<option value="${n}">${n}</option>`).join('')}</select></label>
          <div data-wyou="${w.id}"></div>
          <button class="btn btn-red wide" type="button" data-wgo="${w.id}">Pay</button>
          <p class="form-status" data-wst="${w.id}" role="status" aria-live="polite"></p>
        </div>
      </div></article>`).join('')}
    </div></section>
    <section class="paper tight"><div class="wrap"><div class="note" style="max-width:44rem"><h3>Can’t make it?</h3><p class="muted">Tell us 72 hours before and we’ll move you to another date. Gift cards work for workshops too: show the code when you arrive.</p></div></div></section>`
  },
  async bind() {
    const res = await api('/workshops')
    const dates = res.ok ? Object.fromEntries(res.data.workshops.map((w) => [w.id, w.dates])) : {}
    for (const w of WORKSHOPS) {
      const sel = $(`[data-wdate="${w.id}"]`), count = $(`[data-wcount="${w.id}"]`), go = $(`[data-wgo="${w.id}"]`), st = $(`[data-wst="${w.id}"]`)
      const list = dates[w.id] || []
      sel.innerHTML = list.length ? list.map((d) => `<option value="${d.date}" ${d.left ? '' : 'disabled'}>${fmtDay(d.date)}${d.left ? ` · ${d.left} ${d.left === 1 ? 'place' : 'places'} left` : ' · full'}</option>`).join('') : '<option value="">No dates yet</option>'
      const first = list.find((d) => d.left); if (first) sel.value = first.date
      const price = () => { go.textContent = `Pay ${money(w.price * Number(count.value))}` }
      const limit = () => { const left = list.find((d) => d.date === sel.value)?.left || 0; [...count.options].forEach((o) => (o.disabled = Number(o.value) > left)); if (Number(count.value) > left) count.value = String(Math.max(1, left)); price() }
      sel.addEventListener('change', limit); count.addEventListener('change', price); limit()
      $(`[data-ws="${w.id}"]`).addEventListener('click', (e) => {
        $$('.ws-form').forEach((f) => { if (f.id !== `wf-${w.id}`) { f.hidden = true; $('[data-wyou]', f).innerHTML = '' } })
        $$('[data-ws]').forEach((b) => (b.hidden = false))
        $(`[data-wyou="${w.id}"]`).innerHTML = you(true)
        $(`#wf-${w.id}`).hidden = false
        e.currentTarget.hidden = true
      })
      go.addEventListener('click', (e) => busy(e.currentTarget, 'One moment…', async () => {
        say(st, '')
        if (!sel.value) return say(st, 'Pick a date.')
        keep()
        const r = await api('/workshop', { workshop: w.id, date: sel.value, count: Number(count.value), name: value('f-name'), email: value('f-email'), phone: value('f-phone') })
        if (!r.ok) return say(st, errorText(r))
        location.href = r.data.url
      }))
    }
  },
}

// ================================================================ Cakes, sharing boxes and private hire
// Pickup times for a cake on a day: from half an hour after opening, at least 48 hours from now
function cakeTimes(key) {
  const h = hoursOn(key, dayOf(key))
  if (!h) return []
  const out = []
  for (let m = h[0] + 30; m <= h[1] - 15; m += 15) if (minsUntil(key, m) >= CATERING.leadHours * 60) out.push(m)
  return out
}
export const cakes = {
  title: `Cakes & sharing boxes · ${NAME}`,
  draw() {
    const days = openDays(Math.floor(CATERING.leadHours / 24), 31, 70).filter((d) => cakeTimes(d).length)
    const cakeCard = (c, i) => `<article class="product">
      <div class="product-body"><h3>${esc(c.name)}</h3><p class="muted">${esc(c.about)}</p>
        <span class="meta">${c.tags.map((x) => `<span class="tag" title="${TAGS[x]}">${x.toUpperCase()}</span>`).join('')}</span>
        <label class="field"><span>Size</span><select data-size="${c.id}">${c.sizes.map(([label, p], i) => `<option value="${i}">${esc(label)} · ${money(p)}</option>`).join('')}</select></label>
        <label class="field"><span>Written on top (optional)</span><input data-msg="${c.id}" maxlength="${CAKE_MESSAGE_MAX}" placeholder="Happy birthday, Mo"></label>
        <button class="btn btn-line" type="button" data-cake="${c.id}">Add to order</button></div></article>`
    const boxCard = (b, i) => `<article class="product">
      <div class="product-body"><h3>${esc(b.name)}</h3><p class="muted">${esc(b.about)}</p><p><b>${money(b.price)}</b> <span class="muted">· serves ${esc(b.serves)}</span></p>
        <button class="btn btn-line" type="button" data-box="${b.id}">Add to order</button></div></article>`
    return `${head('Cakes', 'Whole cakes and <em>sharing boxes.</em>', `Order at least ${CATERING.leadHours} hours ahead and collect from the counter.`)}
    ${params().get('cancelled') ? '<div class="wrap"><p class="notice">The payment was cancelled, so nothing was charged.</p></div>' : ''}
    <section class="tight"><div class="wrap">
      ${photo('cake', 'cakes-photo', 'A celebration cake with raspberries, and a sharing box of brownies, blondies, cupcakes and tarts', null, '100vw')}
      <div class="sec-head"><div><span class="eyebrow">Celebration cakes</span><h2>Baked to order.</h2></div></div>
      <div class="products">${CAKES.map(cakeCard).join('')}</div>
      <div class="sec-head" id="boxes" style="margin-top:64px"><div><span class="eyebrow">Sharing boxes</span><h2>For the office, or a party.</h2></div></div>
      <div class="products">${BOXES.map(boxCard).join('')}</div>
    </div></section>
    <section class="paper tight" id="cake-order"><div class="wrap book-layout">
      <div class="steps-form">
        <h2 style="font-size:2rem">Your order</h2>
        <ul class="basket-list" id="c-list"><li class="empty">Add a cake or a box above.</li></ul>
        <div id="c-rest" hidden>
          <h3 class="step">Collect on</h3>
          <div id="c-days">${dayChips('cday', days.slice(0, 10), days[0])}</div>
          <label class="field"><span>Or a later date</span><select id="c-later"><option value="">Pick a date</option>${days.slice(10).map((d) => `<option value="${d}">${fmtDay(d)}</option>`).join('')}</select></label>
          <label class="field"><span>Time</span><select id="c-time"></select></label>
          <h3 class="step">Your details</h3>
          ${you(true, true)}
          <label class="field"><span>Anything else? (optional)</span><textarea id="c-note" rows="3" maxlength="300" placeholder="Allergies, candles, a box for a nut-free office…"></textarea></label>
          <button class="btn btn-red wide" type="button" id="c-go">Pay</button>
          ${status()}
        </div>
      </div>
      <aside class="note"><h3>Good to know</h3><p class="muted">Cakes need ${CATERING.leadHours} hours. We bake them the day before and write the message in dark chocolate.</p><p class="muted">Allergies: we bake with wheat, nuts, sesame, milk and eggs in one kitchen. Ask before you order.</p><p class="muted">To change an order, call ${CAFE.phone} at least 24 hours before.</p></aside>
    </div></section>
    <section class="tight"><div class="wrap"><a class="more-link" href="/private-hire/"><span><b>Planning something bigger?</b> Hire the whole café after hours, for up to 30 people seated.</span><span class="link">Private hire →</span></a></div></section>`
  },
  bind() {
    const items = []
    let day = $('[data-cday]')?.dataset.cday
    const list = $('#c-list'), st = $('#form-status'), timeSel = $('#c-time')
    const lineOf = (i) => { const c = CAKES.find((x) => x.id === i.id), b = BOXES.find((x) => x.id === i.id); return c ? { name: `${c.name}, ${c.sizes[i.size][0]}`, price: c.sizes[i.size][1] } : { name: `${b.name} (serves ${b.serves})`, price: b.price } }
    const total = () => items.reduce((s, i) => s + lineOf(i).price * i.qty, 0)
    function times() {
      const was = timeSel.value
      timeSel.innerHTML = day ? cakeTimes(day).map((m) => `<option value="${m}">${fmtTime(m)}</option>`).join('') : ''
      if ([...timeSel.options].some((o) => o.value === was)) timeSel.value = was
    }
    function render() {
      list.innerHTML = items.length ? items.map((i, k) => `<li><span>${esc(lineOf(i).name)}${i.message ? ` <i class="muted">“${esc(i.message)}”</i>` : ''}</span><span class="qty"><button type="button" data-less="${k}" aria-label="One fewer">−</button><b>${i.qty}</b><button type="button" data-more="${k}" aria-label="One more">+</button></span><span class="price">${money(lineOf(i).price * i.qty)}</span></li>`).join('') + `<li class="total"><span>Total</span><span></span><span class="price">${money(total())}</span></li>` : '<li class="empty">Add a cake or a box above.</li>'
      $('#c-rest').hidden = !items.length
      $('#c-go').textContent = live.pay ? `Pay ${money(total())}` : `Place order · ${money(total())}`
      $$('[data-less]', list).forEach((b) => b.addEventListener('click', () => { const i = items[b.dataset.less]; if (!--i.qty) items.splice(b.dataset.less, 1); render() }))
      $$('[data-more]', list).forEach((b) => b.addEventListener('click', () => { if (items[b.dataset.more].qty < 3) items[b.dataset.more].qty++; render() }))
    }
    const added = (b) => { b.textContent = 'Added'; setTimeout(() => (b.textContent = 'Add to order'), 1000); render(); if (innerWidth < 900) $('#cake-order').scrollIntoView({ behavior: 'smooth' }) }
    $$('[data-cake]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.cake, size = Number($(`[data-size="${id}"]`).value), message = $(`[data-msg="${id}"]`).value.trim().slice(0, CAKE_MESSAGE_MAX)
      const found = items.find((i) => i.id === id && i.size === size && i.message === message)
      found ? found.qty = Math.min(3, found.qty + 1) : items.push({ id, size, message, qty: 1 })
      added(b)
    }))
    $$('[data-box]').forEach((b) => b.addEventListener('click', () => {
      const found = items.find((i) => i.id === b.dataset.box)
      found ? found.qty = Math.min(10, found.qty + 1) : items.push({ id: b.dataset.box, qty: 1 })
      added(b)
    }))
    pickChip($('#c-days'), 'cday', (d) => { day = d; $('#c-later').value = ''; times() })
    $('#c-later').addEventListener('change', (e) => { if (!e.target.value) return; day = e.target.value; $$('[data-cday]').forEach((x) => x.setAttribute('aria-checked', 'false')); times() })
    times()
    $('#c-go').addEventListener('click', (e) => busy(e.currentTarget, 'One moment…', async () => {
      say(st, '')
      keep()
      const res = await api('/order', { kind: 'catering', items, date: day, mins: Number(timeSel.value), name: value('f-name'), email: value('f-email'), phone: value('f-phone'), note: value('c-note') })
      if (!res.ok) return say(st, errorText(res))
      if (res.data.url) location.href = res.data.url
      else go(res.data.done)
    }))
    render()
  },
}


// ================================================================ Private hire
export const hire = {
  title: `Private hire · ${NAME}`,
  draw: () => `${head('Private hire', 'The whole café, <em>after hours.</em>', 'Birthdays, baby showers, book clubs and team breakfasts. Tell us what you have in mind and we’ll reply within two days.')}
    <section id="hire" class="tight"><div class="wrap split" style="align-items:start">
      <div style="display:grid;gap:18px">
        ${photo('room-1', '', 'The banquette and oak tables at Larder & Loaf')}
        <ul class="ticks"><li>Up to 30 people seated, or 45 standing</li><li>From 4:30pm on weekdays, after we close</li><li>We do the food, from a pastry spread to a sit-down lunch</li><li>Bring your own music; we bring the plates and the coffee</li></ul>
      </div>
      <form class="steps-form" id="hire-form" novalidate>
        ${field('h-name', 'Your name', `autocomplete="name" required value="${esc(me().name || '')}"`)}
        <div class="fields two">${field('h-email', 'Email', `type="email" autocomplete="email" required value="${esc(me().email || '')}"`)}${field('h-phone', 'Phone (optional)', `type="tel" autocomplete="tel" value="${esc(me().phone || '')}"`)}</div>
        <label class="field"><span>What for?</span><select id="h-what"><option>Private hire</option><option>Catering for an event</option><option>A big or regular office order</option><option>Something else</option></select></label>
        <div class="fields two">${field('h-date', 'Date', 'type="date"')}${field('h-people', 'People', 'type="number" min="1" max="200" inputmode="numeric"')}</div>
        <label class="field"><span>Tell us about it</span><textarea id="h-message" rows="5" maxlength="2000" required></textarea></label>
        <input type="text" id="h-company" name="company" tabindex="-1" autocomplete="off" class="vh" aria-hidden="true">
        <button class="btn btn-ink wide" type="submit">Send</button>
        <p class="form-status" id="h-status" role="status" aria-live="polite"></p>
      </form>
    </div></section>`,
  bind() {
    $('#hire-form').addEventListener('submit', (e) => {
      e.preventDefault()
      const st2 = $('#h-status')
      busy($('#hire-form button[type=submit]'), 'Sending…', async () => {
        say(st2, '')
        remember({ name: value('h-name'), email: value('h-email'), phone: value('h-phone') })
        const r = await api('/enquiry', { name: value('h-name'), email: value('h-email'), phone: value('h-phone'), what: value('h-what'), date: value('h-date'), people: value('h-people'), message: value('h-message'), company: value('h-company') })
        if (!r.ok) return say(st2, errorText(r))
        $('#hire-form').innerHTML = `<div class="ticket"><p class="big">Thanks, ${esc(value('h-name').split(' ')[0] || 'we’ve got it')}.</p><p>We’ll reply within two days, usually sooner. We’ve emailed you a copy.</p></div>`
      })
    })
  },
}

// ================================================================ Gift cards
export const gifts = {
  title: `Gift cards · ${NAME}`,
  draw() {
    return `${head('Gift cards', 'A gift card, <em>sent in a minute.</em>', `From £${GIFT.min} to £${GIFT.max}, emailed straight to them or to you. Good for ${GIFT.months / 12} years, in the café, for ordering ahead, cakes and workshops. Anything left stays on the card.`)}
    ${params().get('cancelled') ? '<div class="wrap"><p class="notice">The payment was cancelled, so nothing was charged.</p></div>' : ''}
    <section class="tight"><div class="wrap book-layout">
      <div class="steps-form">
        <h3 class="step">How much?</h3>
        <div class="chips" id="g-amounts" role="radiogroup" aria-label="Amount">${GIFT.amounts.map((a, i) => `<button type="button" class="chip" role="radio" aria-checked="${i === 1}" data-amount="${a}">£${a}</button>`).join('')}<button type="button" class="chip" role="radio" aria-checked="false" data-amount="other">Other</button></div>
        <label class="field" id="g-other-wrap" hidden><span>Amount in pounds (£${GIFT.min} to £${GIFT.max})</span><input id="g-other" type="number" min="${GIFT.min}" max="${GIFT.max}" step="1" inputmode="numeric"></label>
        <h3 class="step">Who is it for?</h3>
        <div class="fields two">${field('g-to-name', 'Their name', 'required')}${field('g-to-email', 'Their email (optional)', 'type="email" inputmode="email"', 'Leave it empty to get it yourself, to print or pass on')}</div>
        <label class="field"><span>A message (optional)</span><textarea id="g-message" rows="3" maxlength="240" placeholder="Happy birthday! Have a cardamom bun on me."></textarea></label>
        <h3 class="step">From you</h3>
        ${you()}
        <button class="btn btn-red wide" type="button" id="g-go"${live.pay ? '' : ' disabled'}>Pay £20</button>
        ${status()}
        ${live.pay ? '' : `<p class="muted small">Buying gift cards online isn’t available right now. You can buy one at the counter, or call ${CAFE.phone}.</p>`}
      </div>
      <div style="display:grid;gap:20px;align-content:start">
        <div class="giftcard" id="g-preview"><span>Gift card</span><b>£20</b><code>LLGC-••••-••••</code><small id="g-for">For someone nice</small></div>
        <div class="note"><h3>Check a balance</h3><div class="fields">${field('g-code', 'Gift card code', 'autocomplete="off" placeholder="LLGC-XXXX-XXXX" style="text-transform:uppercase"')}</div><button class="btn btn-line" type="button" id="g-check">Check</button><p class="form-status" id="g-balance" role="status" aria-live="polite"></p></div>
      </div>
    </div></section>`
  },
  bind() {
    let amount = 20
    const st = $('#form-status')
    const show = () => { const a = amount === 'other' ? Number(value('g-other')) || 0 : amount; $('#g-preview b').textContent = money(a * 100); $('#g-go').textContent = `Pay ${money(a * 100)}` }
    pickChip($('#g-amounts'), 'amount', (a) => { amount = a === 'other' ? 'other' : Number(a); $('#g-other-wrap').hidden = a !== 'other'; if (a === 'other') $('#g-other').focus(); show() })
    $('#g-other').addEventListener('input', show)
    $('#g-to-name').addEventListener('input', () => { $('#g-for').textContent = value('g-to-name') ? `For ${value('g-to-name')}` : 'For someone nice' })
    $('#g-go').addEventListener('click', (e) => busy(e.currentTarget, 'One moment…', async () => {
      say(st, '')
      keep()
      const a = amount === 'other' ? Number(value('g-other')) : amount
      const r = await api('/gift', { amount: a, toName: value('g-to-name'), toEmail: value('g-to-email'), message: value('g-message'), buyerName: value('f-name'), buyerEmail: value('f-email') })
      if (!r.ok) return say(st, errorText(r))
      location.href = r.data.url
    }))
    $('#g-check').addEventListener('click', (e) => busy(e.currentTarget, 'Checking…', async () => {
      const out = $('#g-balance')
      const r = await api(`/gift/balance?code=${encodeURIComponent(value('g-code'))}`)
      if (!r.ok) return say(out, 'We couldn’t find that code. Check it against the email.')
      say(out, r.data.expired ? `This card ran out on ${fmtDay(r.data.expires)}.` : `${money(r.data.balance)} left, good until ${fmtDay(r.data.expires)}.`, !r.data.expired)
    }))
    show()
  },
}

// ================================================================ Privacy
export const privacy = {
  title: `Privacy · ${NAME}`,
  draw: () => `${head('Privacy', 'What we keep, <em>and why.</em>')}
  <section class="tight"><div class="wrap prose">
    <p>When you order ahead, book a table or a workshop, buy a gift card or send us a message, we keep your name, email, phone number if you give it, and what you ordered or booked. We use them only to make your order, keep your table and contact you about it.</p>
    <h2>Payments</h2><p>Card payments are taken by Stripe on its own secure page. We never see or keep your card number.</p>
    <h2>Emails</h2><p>We send your confirmation and, for bookings, a link to change or cancel. We don’t send newsletters or pass your details to anyone else. Emails are sent through Resend.</p>
    <h2>How long</h2><p>Orders and bookings are kept for 12 months, then deleted, unless the law asks us to keep a payment record for longer (6 years for accounts). Gift cards are kept until they run out.</p>
    <h2>In your browser</h2><p>This site remembers your basket and your name and email in your own browser, so you don’t type them twice. Nothing else, and no advertising cookies.</p>
    <h2>Your rights</h2><p>Ask us to see, correct or delete what we hold about you: call ${CAFE.phone}, or ask at the counter. If you’re not happy with how we handle it, you can complain to the Information Commissioner’s Office (ico.org.uk).</p>
  </div></section>`,
}

// ================================================================ The owner area
const SECTIONS_ADMIN = SECTIONS.map((s) => s.id)
export const owner = {
  title: `Owner area · ${NAME}`,
  draw: () => `<div class="page-head"><div class="wrap"><h1 style="font-size:clamp(2rem,4vw,3rem)">Owner area</h1></div></div><section class="tight" style="padding-top:0"><div class="wrap" id="admin"><p class="muted">Loading…</p></div></section>`,
  async bind() { await adminDay(now().key) },
}
async function adminDay(date) {
  const box = $('#admin')
  const r = await api(`/admin/day?date=${date}`)
  if (r.status === 401) return adminLogin()
  if (!r.ok) { box.innerHTML = `<p class="form-status bad">${esc(errorText(r))}</p>`; return }
  const d = r.data
  const tab = sessionStorage.getItem('larder:tab') || 'day'
  const items = (o) => o.items.map((i) => `${i.qty} × ${esc(i.name)}${i.message ? ` <i>“${esc(i.message)}”</i>` : ''}`).join('<br>')
  const pay = (o) => (o.pay === 'counter' ? `<span class="tag out">To pay ${money(o.to_pay)}</span>` : `<span class="tag">Paid</span>`)
  const btn = (ref, st, label, on) => `<button type="button" class="chip" aria-pressed="${on}" data-set="${ref}" data-to="${st}">${label}</button>`
  box.innerHTML = `
    <div class="admin-top">
      <div class="tabs" role="tablist">${[['day', 'The day'], ['menu', 'Menu & prices'], ['hours', 'Hours']].map(([k, l]) => `<button type="button" class="chip" role="tab" aria-selected="${tab === k}" aria-current="${tab === k}" data-tab="${k}">${l}</button>`).join('')}</div>
      <button type="button" class="link" id="a-out">Log out</button>
    </div>
    <div data-panel="day" ${tab === 'day' ? '' : 'hidden'}>
      <div class="admin-date"><button type="button" class="chip" data-day="${addDays(d.date, -1)}" aria-label="Day before">←</button><h2 style="font-size:1.8rem">${esc(relDay(d.date))}${relDay(d.date) === fmtDay(d.date) ? '' : `, ${esc(fmtDay(d.date))}`}</h2><button type="button" class="chip" data-day="${addDays(d.date, 1)}" aria-label="Day after">→</button>${d.date === now().key ? '' : `<button type="button" class="link" data-day="${now().key}">Today</button>`}</div>
      <label class="toggle" style="margin:6px 0 18px"><input type="checkbox" id="a-pause" ${d.settings.paused ? 'checked' : ''}> Pause online orders (the site says to come in or call)</label>
      <div class="admin-grid">
        <div class="note"><h3>Orders to collect (${d.orders.filter((o) => o.status !== 'cancelled').length})</h3>${d.orders.length ? `<ul class="admin-list">${d.orders.map((o) => `<li class="${o.status}"><div><b>${fmtTime(o.pickup_mins)} · ${esc(o.name)}</b> <span class="muted small">${o.ref}${o.kind === 'catering' ? ' · cake/catering' : ''}</span><br>${items(o)}${o.note ? `<br><span class="muted small">Note: ${esc(o.note)}</span>` : ''}<br><span class="muted small">${o.phone ? `<a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · ` : ''}<a href="mailto:${esc(o.email)}">${esc(o.email)}</a></span></div><div class="admin-actions">${pay(o)}${btn(o.ref, 'ready', 'Ready', o.status === 'ready')}${btn(o.ref, 'collected', 'Collected', o.status === 'collected')}</div></li>`).join('')}</ul>` : '<p class="muted">No orders for this day yet.</p>'}</div>
        <div class="note"><h3>Tables (${d.bookings.reduce((s, b) => s + b.party, 0)} people)</h3>${d.bookings.length ? `<ul class="admin-list">${d.bookings.map((b) => `<li class="${b.status}"><div><b>${fmtTime(b.start)} · ${esc(b.name)}, ${b.party}</b> <span class="muted small">${b.ref} · table ${b.tbl + 1}</span>${b.note ? `<br><span class="small">${esc(b.note)}</span>` : ''}<br><span class="muted small"><a href="tel:${esc(b.phone)}">${esc(b.phone)}</a></span></div><div class="admin-actions">${btn(b.ref, 'arrived', 'Arrived', b.status === 'arrived')}${btn(b.ref, 'no-show', 'No-show', b.status === 'no-show')}${btn(b.ref, 'cancelled', 'Cancel', false)}</div></li>`).join('')}</ul>` : '<p class="muted">No bookings for this day.</p>'}</div>
        <div class="note"><h3>Workshop</h3>${d.seats.length ? `<ul class="admin-list">${d.seats.map((s) => `<li><div><b>${esc(s.name)}</b>, ${s.count} ${s.count === 1 ? 'place' : 'places'} <span class="muted small">${s.ref} · ${esc(workshopById(s.workshop).name)}</span><br><span class="muted small">${s.phone ? `${esc(s.phone)} · ` : ''}${esc(s.email)}</span></div></li>`).join('')}</ul><p class="muted small">${d.seats.reduce((n, s) => n + s.count, 0)} people</p>` : '<p class="muted">No workshop this day.</p>'}
          ${d.upcoming.length ? `<h3 style="margin-top:18px">Cake orders coming up</h3><ul class="admin-list">${d.upcoming.map((u) => `<li><button type="button" class="link" data-day="${u.date}">${esc(fmtDay(u.date))}</button><span>${u.n}</span></li>`).join('')}</ul>` : ''}</div>
      </div>
    </div>
    <div data-panel="menu" ${tab === 'menu' ? '' : 'hidden'}>
      <p class="muted">Change a price or mark something sold out, then save. It changes on the website and in online orders straight away.</p>
      ${SECTIONS_ADMIN.map((s) => `<h3 style="margin:26px 0 8px">${sectionById(s).name}</h3><ul class="admin-menu">${MENU.filter((m) => m.section === s).map((m) => `<li><span>${esc(m.name)}</span><label class="price-in">£<input type="number" min="0" max="100" step="0.05" inputmode="decimal" data-price="${m.id}" value="${(Number.isInteger(d.settings.prices[m.id]) ? d.settings.prices[m.id] : m.price) / 100}" aria-label="Price of ${esc(m.name)}"></label><label class="toggle"><input type="checkbox" data-out="${m.id}" ${d.settings.soldout.includes(m.id) ? 'checked' : ''}> Sold out</label></li>`).join('')}</ul>`).join('')}
      <div class="save-bar"><button type="button" class="btn btn-red" data-save>Save changes</button><p class="form-status" data-saved role="status"></p></div>
    </div>
    <div data-panel="hours" ${tab === 'hours' ? '' : 'hidden'}>
      <ul class="admin-menu">${[1, 2, 3, 4, 5, 6, 0].map((day) => { const h = d.settings.hours[day]; const opts = (sel) => Array.from({ length: 65 }, (_, k) => 300 + k * 15).map((m) => `<option value="${m}" ${m === sel ? 'selected' : ''}>${fmtTime(m)}</option>`).join(''); return `<li><span>${DAYS[day]}</span><span class="hours-in"><select data-open="${day}" ${h ? '' : 'disabled'}>${opts(h ? h[0] : 480)}</select> to <select data-close="${day}" ${h ? '' : 'disabled'}>${opts(h ? h[1] : 960)}</select></span><label class="toggle"><input type="checkbox" data-shut="${day}" ${h ? '' : 'checked'}> Closed</label></li>` }).join('')}</ul>
      <h3 style="margin:28px 0 8px">Extra closed days</h3>
      <p class="muted small">A holiday, a staff day or a broken oven. Christmas Day, Boxing Day and New Year’s Day are closed already.</p>
      <ul class="admin-menu" id="a-closed">${Object.entries(d.settings.closed).sort().map(([k, v]) => `<li data-closed="${k}" data-why="${esc(v)}"><span>${esc(fmtDay(k))}</span><span class="muted">${esc(v)}</span><button type="button" class="link" data-unclose="${k}">Remove</button></li>`).join('') || '<li class="muted">None</li>'}</ul>
      <div class="fields two" style="margin-top:12px">${field('a-close-date', 'Date', `type="date" min="${now().key}"`)}${field('a-close-why', 'Why (shown on the site)', 'maxlength="60" placeholder="Staff training"')}</div>
      <button type="button" class="btn btn-line" id="a-add-closed">Add closed day</button>
      <div class="save-bar"><button type="button" class="btn btn-red" data-save>Save changes</button><p class="form-status" data-saved role="status"></p></div>
    </div>`
  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { sessionStorage.setItem('larder:tab', b.dataset.tab); $$('[data-tab]').forEach((x) => { x.setAttribute('aria-selected', String(x === b)); x.setAttribute('aria-current', String(x === b)) }); $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab)) }))
  $$('[data-day]').forEach((b) => b.addEventListener('click', () => adminDay(b.dataset.day)))
  $$('[data-set]').forEach((b) => b.addEventListener('click', async () => {
    const to = b.getAttribute('aria-pressed') === 'true' && b.dataset.to !== 'cancelled' ? (b.dataset.set.startsWith('LB') ? 'booked' : 'new') : b.dataset.to
    if (to === 'cancelled' && !confirm('Cancel this booking? The guest isn’t emailed; call them if you need to.')) return
    const res = await api('/admin/status', { ref: b.dataset.set, status: to })
    if (res.ok) adminDay(d.date)
  }))
  $('#a-out').addEventListener('click', async () => { await api('/admin/logout', {}); adminLogin() })
  $('#a-pause').addEventListener('change', () => saveSettings(d, true))
  $$('[data-shut]').forEach((c) => c.addEventListener('change', () => { $(`[data-open="${c.dataset.shut}"]`).disabled = c.checked; $(`[data-close="${c.dataset.shut}"]`).disabled = c.checked }))
  $$('[data-unclose]').forEach((b) => b.addEventListener('click', () => b.closest('li').remove()))
  $('#a-add-closed').addEventListener('click', () => {
    const k = value('a-close-date')
    if (!k) return
    const ul = $('#a-closed'); $('li.muted', ul)?.remove()
    ul.insertAdjacentHTML('beforeend', `<li data-closed="${k}" data-why="${esc(value('a-close-why') || 'Closed')}"><span>${esc(fmtDay(k))}</span><span class="muted">${esc(value('a-close-why') || 'Closed')}</span><button type="button" class="link" data-unclose="${k}">Remove</button></li>`)
    $(`[data-unclose="${k}"]`).addEventListener('click', (e) => e.target.closest('li').remove())
    $('#a-close-date').value = ''; $('#a-close-why').value = ''
  })
  $$('[data-save]').forEach((b) => b.addEventListener('click', () => saveSettings(d, false, b)))
}
async function saveSettings(d, quiet, button) {
  const prices = {}
  $$('[data-price]').forEach((i) => { const v = Math.round(Number(i.value) * 100); if (Number.isInteger(v) && v >= 0) prices[i.dataset.price] = v })
  const soldout = $$('[data-out]').filter((c) => c.checked).map((c) => c.dataset.out)
  const hours = {}
  for (const day of [0, 1, 2, 3, 4, 5, 6]) hours[day] = $(`[data-shut="${day}"]`).checked ? null : [Number($(`[data-open="${day}"]`).value), Number($(`[data-close="${day}"]`).value)]
  const closed = Object.fromEntries($$('[data-closed]').map((li) => [li.dataset.closed, li.dataset.why]))
  const res = await api('/admin/settings', { prices, soldout, hours, closed, paused: $('#a-pause').checked })
  const out = button?.parentElement.querySelector('[data-saved]')
  if (out) say(out, res.ok ? 'Saved. The website shows it now.' : errorText(res), res.ok)
  if (res.ok) await load()
}
function adminLogin() {
  const box = $('#admin')
  box.innerHTML = `<form class="steps-form" id="a-login" style="max-width:420px">
    <p class="muted">For the café’s team: today’s orders and tables, prices, sold-out items and opening hours.</p>
    <label class="field"><span>Password</span><input id="a-pass" type="password" autocomplete="current-password" required></label>
    <button class="btn btn-ink wide" type="submit">Log in</button>${status()}</form>`
  $('#a-pass').focus()
  $('#a-login').addEventListener('submit', (e) => {
    e.preventDefault()
    busy($('#a-login button'), 'Logging in…', async () => {
      const r = await api('/admin/login', { password: $('#a-pass').value })
      if (!r.ok) return say($('#form-status'), r.status === 401 ? 'That’s not the password.' : errorText(r))
      adminDay(now().key)
    })
  })
}

// Drawing another page without reloading (set by main.js)
let go = (path) => { location.href = path }
export function setGo(fn) { go = fn }
