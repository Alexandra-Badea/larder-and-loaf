// What the owner changed in the owner area (prices, sold out, hours, closed days, paused orders), read from
// the server once when the site opens. Until it answers, the site shows data.js as it is.

import { CAFE } from './data.js'

export const live = { prices: {}, soldout: [], closed: {}, paused: false, pay: true, saved: true, loaded: false }
const BASE_HOURS = { ...CAFE.hours }

export function apply(s) {
  Object.assign(live, { prices: s.prices || {}, soldout: s.soldout || [], closed: s.closed || {}, paused: Boolean(s.paused), pay: s.pay !== false, saved: s.saved !== false, loaded: true })
  for (const d of Object.keys(BASE_HOURS)) CAFE.hours[d] = s.hours && d in s.hours ? s.hours[d] : BASE_HOURS[d]
  CAFE.extraClosed = live.closed
}
export async function load() {
  try {
    const r = await fetch('/api/larder/settings', { headers: { accept: 'application/json' } })
    if (r.ok) apply(await r.json())
  } catch { /* offline: data.js as it is */ }
  return live
}
export const priceOf = (item) => (Number.isInteger(live.prices[item.id]) ? live.prices[item.id] : item.price)
export const soldOut = (item) => live.soldout.includes(item.id)

// Calls to the café's server: { ok, status, data }
export async function api(path, body) {
  try {
    const r = await fetch(`/api/larder${path}`, body === undefined ? { headers: { accept: 'application/json' }, credentials: 'same-origin' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }
  } catch {
    return { ok: false, status: 0, data: { error: 'offline' } }
  }
}

// What went wrong, in words
export const ERRORS = {
  name: 'Please add your name.',
  email: 'That email address doesn’t look right.',
  phone: 'Please add a phone number, in case we need to call about it.',
  time: 'That time isn’t available any more. Pick another one.',
  closed: 'We’re closed then. Pick another day or time.',
  service: 'Some of your basket isn’t served at that time. Pick another time, or take it out.',
  unavailable: 'Something in your basket has just sold out. Take it out and try again.',
  empty: 'Your basket is empty.',
  too_big: 'That’s a big order. Call us and we’ll sort it out together.',
  gift: 'That gift card code doesn’t work, or there’s nothing left on it.',
  full: 'Sorry, that’s just gone. Pick another time.',
  paused: 'We’ve paused orders for a moment. Please try again later, or call us.',
  too_many: 'Too many tries from here. Please wait a few minutes.',
  stripe: 'The payment page didn’t open. Please try again in a minute.',
  payments_off: 'Paying online isn’t working right now. Please call us.',
  not_ready: 'Our booking system is having a moment. Please call us.',
  offline: 'You seem to be offline. Check your connection and try again.',
  date: 'That date isn’t available. Pick another one.',
  count: 'Pick how many places you’d like.',
  amount: 'Pick an amount between £5 and £150.',
  buyerName: 'Please add your name.', buyerEmail: 'That email address doesn’t look right.',
  toName: 'Who is it for?', toEmail: 'Their email address doesn’t look right.',
  message: 'Tell us a little about what you have in mind.',
  send: 'It didn’t send. Please try again, or call us.',
}
export const errorText = (res) => ERRORS[res.data?.error] || 'Something went wrong. Please try again, or call us.'
