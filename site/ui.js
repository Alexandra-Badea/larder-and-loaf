// Small shared helpers: picking elements, escaping text, and the photos (or their placeholders).

import { ART } from './art.js'

export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ---------------------------------------------------------------- Photos
// Each photo the site needs, with what it should show. Until a file is given, a labelled placeholder
// stands in its place. Files go in previews/larder/ as <name>.webp.
export const PHOTOS = {
  hero: { file: null, art: 'loaf', note: 'The counter full of bread and pastries, room for text on one side' },
  front: { file: null, art: 'shop', note: 'The shop front and sign from the street' },
  'room-1': { file: null, art: 'cup', note: 'Inside: tables by the window' },
  'room-2': { file: null, art: 'cup', note: 'Inside: the room from the counter' },
  'bread-1': { file: null, art: 'loaf', note: 'Sourdough loaves, whole' },
  'bread-2': { file: null, art: 'loaf', note: 'A loaf cut open, showing the crumb' },
  'pastry-1': { file: null, art: 'croissant', note: 'Croissants and buns from above' },
  'pastry-2': { file: null, art: 'croissant', note: 'Pastries from the side' },
  'brunch-1': { file: null, art: 'plate', note: 'A weekend brunch plate from above' },
  'brunch-2': { file: null, art: 'plate', note: 'Another brunch plate from above' },
  lunch: { file: null, art: 'plate', note: 'A toastie, or soup with bread' },
  'coffee-1': { file: null, art: 'cup', note: 'A flat white with latte art' },
  'coffee-2': { file: null, art: 'cup', note: 'An espresso pouring' },
  cake: { file: null, art: 'cake', note: 'A whole celebration cake' },
  box: { file: null, art: 'box', note: 'A sharing box of pastries from above' },
  workshop: { file: null, art: 'whisk', note: 'Hands shaping dough on a floured table' },
  baker: { file: null, art: 'loaf', note: 'The baker at work, from the side or behind' },
  'detail-1': { file: null, art: 'wheat', note: 'Flour sacks or a stamped paper bag' },
  'detail-2': { file: null, art: 'wheat', note: 'Jars and the menu board' },
}
export const IMG = '/preview/larder/'
export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>'
export function photo(key, cls = '', alt = '') {
  const p = PHOTOS[key]
  if (p?.file) return `<div class="photo ${cls}"><img src="${IMG}${p.file}" alt="${esc(alt)}" loading="lazy" decoding="async"></div>`
  return `<div class="photo ${cls}" role="img" aria-label="${esc(alt || p?.note || '')}"><div class="ph">${ART[p?.art || 'loaf']}<span>Photo: ${esc(key)}</span><small>${esc(p?.note || '')}</small></div></div>`
}

