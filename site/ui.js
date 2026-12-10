// Small shared helpers: picking elements, escaping text, and the photos (or their placeholders).

import { ART } from './art.js'

export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ---------------------------------------------------------------- Photos
// Each photo the site needs, with what it should show. Until a file is given, a labelled placeholder
// stands in its place. Files go in previews/larder/ as <name>.webp.
export const PHOTOS = {
  hero: { file: 'hero', art: 'loaf', note: 'The counter full of bread and pastries, room for text on one side' },
  front: { file: 'front', art: 'shop', note: 'The shop front and sign from the street' },
  'room-1': { file: 'seating', art: 'cup', note: 'Inside: tables by the window' },
  'room-2': { file: 'counter', art: 'bun', note: 'Inside: the room from the counter' },
  'bread-1': { file: 'bread', art: 'loaf', note: 'Sourdough loaves, whole' },
  'bread-2': { file: 'bread', art: 'loaf', note: 'A loaf cut open, showing the crumb' },
  'pastry-1': { file: 'pastry', art: 'croissant', note: 'Croissants and buns from above' },
  'pastry-2': { file: 'pastry', art: 'bun', note: 'Pastries from the side' },
  'brunch-1': { file: 'brunch-1', art: 'plate', note: 'A weekend brunch plate from above' },
  'brunch-2': { file: 'brunch-2', art: 'plate', note: 'Another brunch plate from above' },
  lunch: { file: 'lunch', art: 'plate', note: 'A toastie, or soup with bread' },
  'coffee-1': { file: 'coffee', art: 'cup', note: 'A flat white with latte art' },
  'coffee-2': { file: null, art: 'cup', note: 'An espresso pouring' },
  cake: { file: 'cakes', art: 'cake', note: 'A whole celebration cake' },
  box: { file: 'cakes', art: 'box', note: 'A sharing box of pastries from above' },
  workshop: { file: 'workshop', art: 'pin', note: 'Hands shaping dough on a floured table' },
  baker: { file: 'barista', art: 'pin', note: 'The baker at work, from the side or behind' },
  'detail-1': { file: null, art: 'wheat', note: 'Flour sacks or a stamped paper bag' },
  'detail-2': { file: null, art: 'wheat', note: 'Jars and the menu board' },
}
export const IMG = '/preview/larder/'
// Attribute names kept out of the text, so the build doesn't rewrite these addresses a second time
const SRC = 'src', SRCSET = 'srcset'
export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>'
// A photo at two widths (files <name>-800.webp and <name>-1600.webp). Until one is given, its place is a
// calm panel in the café's colours with what the photo will show, so the page never looks broken.
const TONES = ['olive', 'lime', 'oak', 'stone', 'sage']
const toneOf = (key) => TONES[[...key].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]
export function photo(key, cls = '', alt = '', tone, sizes = '(max-width: 900px) 100vw, 50vw', eager = false) {
  const p = PHOTOS[key]
  if (p?.file) return `<div class="photo ${cls}"><img ${SRC}="${IMG}${p.file}-800.webp" ${SRCSET}="${IMG}${p.file}-800.webp 800w, ${IMG}${p.file}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt || p.note)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`
  return `<div class="photo ph tone-${tone || toneOf(key)} ${cls}" role="img" aria-label="${esc(alt || p?.note || '')}"><span class="ph-mark">L&amp;L</span><span class="ph-tag">${esc(p?.note || key)}</span></div>`
}
