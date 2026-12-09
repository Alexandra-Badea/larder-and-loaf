// Time in Bristol (London time), whatever the visitor's own clock says, and the "open now" line.

import { CAFE } from './data.js'

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const parts = new Intl.DateTimeFormat('en-GB', { timeZone: CAFE.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

// { day: 0-6, mins: minutes after midnight, key: '2026-12-02' } in Bristol
export function now(date = new Date()) {
  const p = Object.fromEntries(parts.formatToParts(date).map((x) => [x.type, x.value]))
  return { day: WD[p.weekday], mins: Number(p.hour) * 60 + Number(p.minute), key: `${p.year}-${p.month}-${p.day}`, month: Number(p.month), date: Number(p.day) }
}

// Hours for a date key ('2026-12-25'): [open, close] in minutes, or null when closed
export function hoursOn(key, day, hours = CAFE.hours) {
  if (CAFE.closed[key.slice(5)] || CAFE.extraClosed?.[key]) return null
  return hours[day] || null
}

// "7:30am", "4pm", "12 noon"
export function fmtTime(mins) {
  const h = Math.floor(mins / 60), m = mins % 60
  if (h === 12 && m === 0) return '12 noon'
  const hh = h % 12 || 12
  return `${hh}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`
}
export const fmtRange = (a, b) => `${fmtTime(a)} to ${fmtTime(b)}`
export const money = (pence) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`

export function isOpen(t = now(), hours = CAFE.hours) {
  const h = hoursOn(t.key, t.day, hours)
  return { open: Boolean(h && t.mins >= h[0] && t.mins < h[1]), h }
}

// "Open now until 4pm", "Opens at 7:30am", "Closed today. Opens Tuesday at 7:30am"
export function openLine(t = now(), hours = CAFE.hours) {
  const { open, h } = isOpen(t, hours)
  if (open) return t.mins >= h[1] - 30 ? `Open now, closing at ${fmtTime(h[1])}` : `Open now until ${fmtTime(h[1])}`
  if (h && t.mins < h[0]) return `Closed now. Opens today at ${fmtTime(h[0])}`
  // the next day that's open
  const base = Date.UTC(t.key.slice(0, 4), Number(t.key.slice(5, 7)) - 1, Number(t.key.slice(8)))
  for (let i = 1; i <= 8; i++) {
    const d = new Date(base + i * 864e5)
    const key = d.toISOString().slice(0, 10)
    const nh = hoursOn(key, d.getUTCDay(), hours)
    if (nh) return `Closed now. Opens ${i === 1 ? 'tomorrow' : DAYS[d.getUTCDay()]} at ${fmtTime(nh[0])}`
  }
  return 'Closed for now'
}

// Days as keys ('2026-12-02'), counted in Bristol
export const dayOf = (key) => new Date(`${key}T12:00:00Z`).getUTCDay()
export const addDays = (key, n) => new Date(Date.parse(`${key}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
export function minsUntil(key, mins, t = now()) {
  const days = Math.round((Date.parse(`${key}T12:00:00Z`) - Date.parse(`${t.key}T12:00:00Z`)) / 864e5)
  return days * 1440 + mins - t.mins
}
// "Tuesday 8 December", or "Tue 8 Dec"
export function fmtDay(key, short = false) {
  const d = new Date(`${key}T12:00:00Z`)
  const day = DAYS[d.getUTCDay()], month = MONTHS[d.getUTCMonth()]
  return short ? `${day.slice(0, 3)} ${d.getUTCDate()} ${month.slice(0, 3)}` : `${day} ${d.getUTCDate()} ${month}`
}
export function relDay(key, short = false) {
  const t = now()
  if (key === t.key) return 'Today'
  if (key === addDays(t.key, 1)) return 'Tomorrow'
  return fmtDay(key, short)
}
