// Everything drawn: the logo, stickers, the big bakery drawings that stand in for photos until they arrive,
// the map and small icons. All in code, so they stay sharp and weigh almost nothing.
// Drawn like the stamp on our paper bags: flat colour, thick ink outline.

const INK = '#24170f'
const o = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`
const svg = (body, label = '') => `<svg viewBox="0 0 200 200" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`

// A sourdough boule with its ear and scores, dusted with flour
const LOAF = `<ellipse cx="100" cy="150" rx="78" ry="12" fill="${INK}" opacity=".18"/>
  <path d="M24 128c0-46 34-76 76-76s76 30 76 76c0 12-10 20-22 20H46c-12 0-22-8-22-20z" fill="#c97a36" ${o}/>
  <path d="M40 118c4-30 28-50 60-50s56 20 60 50" fill="none" stroke="#e8a75c" stroke-width="10" stroke-linecap="round"/>
  <path d="M62 82c10 18 12 34 8 52M100 70c6 20 6 42 0 64M138 82c-10 18-12 34-8 52" fill="none" stroke="#f7e2b8" stroke-width="7" stroke-linecap="round"/>
  <g fill="#fbf3e6"><circle cx="80" cy="66" r="2.6"/><circle cx="122" cy="62" r="2.2"/><circle cx="150" cy="96" r="2.6"/><circle cx="48" cy="100" r="2.2"/><circle cx="112" cy="94" r="2"/></g>`
const CROISSANT = `<ellipse cx="100" cy="150" rx="80" ry="11" fill="${INK}" opacity=".18"/>
  <path d="M18 120c6-30 24-38 40-36 8-24 26-36 42-36s34 12 42 36c16-2 34 6 40 36-14 12-30 10-40 2-8 20-24 30-42 30s-34-10-42-30c-10 8-26 10-40-2z" fill="#e39b3f" ${o}/>
  <path d="M58 84c6 22 8 44 6 64M100 48v100M142 84c-6 22-8 44-6 64" fill="none" stroke="#a85a1f" stroke-width="5" stroke-linecap="round"/>
  <path d="M74 66c8-6 18-8 26-8" fill="none" stroke="#f6cf8a" stroke-width="6" stroke-linecap="round"/>`
// A knotted cardamom bun, sugar on top
const BUN = `<ellipse cx="100" cy="156" rx="68" ry="10" fill="${INK}" opacity=".18"/>
  <circle cx="100" cy="104" r="58" fill="#d58a3e" ${o}/>
  <path d="M100 104c-30-6-34-36-12-44 20-6 38 10 30 30-8 18-34 22-44 8M100 104c26 12 26 42 2 46-22 4-36-16-24-34" fill="none" stroke="#9c5420" stroke-width="7" stroke-linecap="round"/>
  <g fill="#fff7ea"><circle cx="70" cy="80" r="3"/><circle cx="128" cy="86" r="3"/><circle cx="84" cy="130" r="3"/><circle cx="132" cy="122" r="2.6"/><circle cx="104" cy="70" r="2.6"/><circle cx="60" cy="112" r="2.6"/></g>`
// A flat white seen from above, with a heart in the milk
const CUP = `<circle cx="100" cy="104" r="80" fill="#fbf3e6" ${o}/>
  <path d="M176 96c16 0 18 22 2 24" fill="none" ${o}/>
  <circle cx="100" cy="104" r="56" fill="#fff" ${o}/>
  <circle cx="100" cy="104" r="46" fill="#8a4b22"/>
  <path d="M100 136c-30-16-38-34-26-46 9-9 21-5 26 4 5-9 17-13 26-4 12 12 4 30-26 46z" fill="#f6e3c8"/>
  <path d="M100 98v34" stroke="#d7b18a" stroke-width="3"/>`
const CAKE = `<ellipse cx="100" cy="164" rx="80" ry="10" fill="${INK}" opacity=".18"/>
  <path d="M28 96h144v58H28z" fill="#f2b134" ${o}/>
  <path d="M28 124h144" stroke="#d9432b" stroke-width="10"/>
  <path d="M28 96c12 18 22-8 36 6s24-10 36 4 24-12 36 2 24-8 36 4V88H28z" fill="#fff4e4" ${o}/>
  <path d="M100 86V54" ${o}/><path d="M100 36c-7 8-7 14 0 18 7-4 7-10 0-18z" fill="#d9432b" ${o}/>
  <g fill="#d9432b"><circle cx="54" cy="84" r="7" stroke="${INK}" stroke-width="4"/><circle cx="146" cy="84" r="7" stroke="${INK}" stroke-width="4"/></g>`
// Two fried eggs and toast on a plate
const PLATE = `<circle cx="100" cy="104" r="80" fill="#fff" ${o}/><circle cx="100" cy="104" r="60" fill="none" stroke="#e8dccb" stroke-width="4"/>
  <path d="M46 92c0-20 18-26 32-14 16-10 34 2 28 22-4 14-24 20-38 14-16 4-22-10-22-22z" fill="#fff" ${o}/><circle cx="74" cy="96" r="13" fill="#f2b134" ${o}/>
  <path d="M104 116c2-18 22-22 32-10 16-4 26 12 18 26-8 12-26 14-36 6-12 0-16-12-14-22z" fill="#fff" ${o}/><circle cx="130" cy="122" r="12" fill="#f2b134" ${o}/>
  <path d="M96 50l40 8-6 28-40-8z" fill="#d58a3e" ${o}/>`
const BOX = `<ellipse cx="100" cy="166" rx="80" ry="10" fill="${INK}" opacity=".18"/>
  <path d="M26 92h148l-10 66H36z" fill="#fbf3e6" ${o}/>
  <path d="M26 92l20-40h108l20 40" fill="#d9432b" ${o}/>
  <circle cx="68" cy="112" r="16" fill="#d58a3e" ${o}/><path d="M60 106c10 2 14 10 8 18" fill="none" stroke="#9c5420" stroke-width="4"/>
  <path d="M96 126c2-14 10-22 22-22s20 8 22 22z" fill="#e39b3f" ${o}/>
  <circle cx="148" cy="120" r="12" fill="#6b3a1c" ${o}/>`
// Dough rolled out on a floured board, with the rolling pin
const PIN = `<ellipse cx="100" cy="162" rx="82" ry="10" fill="${INK}" opacity=".18"/>
  <rect x="22" y="112" width="156" height="44" rx="14" fill="#c97a36" ${o}/>
  <ellipse cx="100" cy="124" rx="62" ry="20" fill="#fbf3e6" ${o}/>
  <g fill="#e8dccb"><circle cx="76" cy="122" r="3"/><circle cx="112" cy="128" r="3"/><circle cx="130" cy="118" r="2.4"/></g>
  <rect x="44" y="66" width="112" height="30" rx="15" fill="#e8a75c" ${o}/>
  <rect x="14" y="74" width="34" height="14" rx="7" fill="#9c5420" ${o}/><rect x="152" y="74" width="34" height="14" rx="7" fill="#9c5420" ${o}/>
  <path d="M66 74h60" stroke="#f6cf8a" stroke-width="5" stroke-linecap="round"/>`
const WHEAT = `<path d="M100 186V40" ${o}/>${[54, 82, 110, 138].map((y, i) => `<path d="M100 ${y}c-24-4-30-22-30-32 18 0 30 14 30 32zM100 ${y}c24-4 30-22 30-32-18 0-30 14-30 32z" fill="${i % 2 ? '#f2b134' : '#e39b3f'}" ${o}/>`).join('')}<path d="M100 40c-6-12-2-22 0-26 2 4 6 14 0 26z" fill="#f2b134" ${o}/>`
const SHOP = `<path d="M24 82h152v94H24z" fill="#fbf3e6" ${o}/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${16 + i * 28} 82c0 16 28 16 28 0V50h-28z" fill="${i % 2 ? '#fbf3e6' : '#d9432b'}" ${o}/>`).join('')}
  <path d="M16 50h168l-10-28H26z" fill="#1f4d36" ${o}/>
  <rect x="40" y="108" width="40" height="68" fill="#f2b134" ${o}/><rect x="98" y="108" width="62" height="42" fill="#bfe0d0" ${o}/>`

export const ART = { loaf: svg(LOAF), croissant: svg(CROISSANT), bun: svg(BUN), cup: svg(CUP), cake: svg(CAKE), plate: svg(PLATE), box: svg(BOX), pin: svg(PIN), wheat: svg(WHEAT), shop: svg(SHOP), loafRaw: LOAF }

// The logo: a red badge with a loaf, like the stamp on our bags
export const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#d9432b" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="32" r="21" fill="#fbf3e6" stroke="${INK}" stroke-width="2.6"/><path d="M19 38c0-9 6-15 13-15s13 6 13 15c0 2-1.5 3-3.5 3h-19c-2 0-3.5-1-3.5-3z" fill="#f2b134" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 30c1.8 2.8 2 5.6 1.4 8.4M32 27.5c1 3.6 1 7.4 0 11M38 30c-1.8 2.8-2 5.6-1.4 8.4" fill="none" stroke="#fbf3e6" stroke-width="2" stroke-linecap="round"/><path d="M25 45h14" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></svg>`

// A round sticker with its words set round a circle
export const sticker = (text, fill = '#f2b134', ink = INK) => `<svg viewBox="0 0 160 160" aria-hidden="true">
  <defs><path id="ring-${fill.slice(1)}" d="M80 80m-50 0a50 50 0 1 1 100 0a50 50 0 1 1-100 0"/></defs>
  <path d="M80 4l9 9 12-5 6 12 13-1 2 13 12 4-3 13 10 8-7 11 7 11-10 8 3 13-12 4-2 13-13-1-6 12-12-5-9 9-9-9-12 5-6-12-13 1-2-13-12-4 3-13-10-8 7-11-7-11 10-8-3-13 12-4 2-13 13 1 6-12 12 5z" fill="${fill}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
  <text font-family="'Figtree Variable', sans-serif" font-size="12.5" font-weight="800" letter-spacing="1.6" fill="${ink}"><textPath href="#ring-${fill.slice(1)}">${text}</textPath></text>
  <g transform="translate(50 48) scale(.3)">${LOAF}</g></svg>`

const icon = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
export const SPARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z" fill="currentColor"/></svg>`
export const ICON = {
  burger: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  arrow: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  bus: icon('<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>'),
  car: icon('<path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16"/><rect x="3" y="14" width="18" height="5" rx="2"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>'),
  bike: icon('<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l2 8h-6M14 5h3"/>'),
  step: icon('<circle cx="10" cy="4.5" r="1.8"/><path d="M10 7v6h6l2 6"/><path d="M15 15a5 5 0 1 1-6.5-4.8"/>'),
  dog: icon('<path d="M10 5L7 3 5 7l2 3v7a2 2 0 0 0 2 2h7a3 3 0 0 0 3-3v-4l2-2-2-3h-3l-2-2z"/><circle cx="15" cy="8" r=".6" fill="currentColor"/>'),
  laptop: icon('<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>'),
  wifi: icon('<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9 9 0 0 1 13 0M8.5 16a4 4 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>'),
}

// Gloucester Road and the streets around it, drawn (not to scale)
export const MAP = `<svg viewBox="0 0 400 300" role="img" aria-label="A drawn map: Larder & Loaf on Gloucester Road in Bishopston, with the park to the east">
  <rect width="400" height="300" fill="#e9e1d3"/>
  <path d="M300 0h100v140c-40 10-70 0-100-20z" fill="#c4cbb0"/>
  <text x="330" y="60" font-family="'Figtree Variable', sans-serif" font-size="14" font-weight="600" fill="#3c4a37">Park</text>
  <g fill="none" stroke-linecap="round">
    <path d="M170 -10 C180 80 200 160 190 310" stroke="#d4c9b5" stroke-width="28"/><path d="M170 -10 C180 80 200 160 190 310" stroke="#faf7f1" stroke-width="24"/>
    <path d="M-10 120 C80 130 150 140 400 170" stroke="#d4c9b5" stroke-width="16"/><path d="M-10 120 C80 130 150 140 400 170" stroke="#faf7f1" stroke-width="12"/>
    <path d="M-10 232 C100 222 180 217 400 242" stroke="#d4c9b5" stroke-width="14"/><path d="M-10 232 C100 222 180 217 400 242" stroke="#faf7f1" stroke-width="10"/>
  </g>
  <text x="214" y="20" font-family="'Figtree Variable', sans-serif" font-size="14" font-weight="600" letter-spacing="2" fill="#5d5f55" transform="rotate(82 214 20)">GLOUCESTER RD</text>
  <path d="M186 150c-12-14-20-24-20-34a20 20 0 0 1 40 0c0 10-8 20-20 34z" fill="#3c4a37" transform="translate(0 -6)"/><circle cx="186" cy="110" r="7" fill="#fbf3e6"/>
  <rect x="214" y="176" width="148" height="44" rx="22" fill="#3c4a37"/>
  <text x="232" y="204" font-family="'Figtree Variable', sans-serif" font-size="17" font-weight="600" fill="#faf7f1">Larder &amp; Loaf</text>
</svg>`
