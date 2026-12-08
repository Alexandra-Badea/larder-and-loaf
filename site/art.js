// Everything drawn: the logo, the round stamp, line drawings for the photo placeholders, the map and icons.
// All in code, so they stay sharp and weigh almost nothing.

const line = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
const svg = (body, box = '0 0 120 120') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`

const loafPath = `<g ${line}><path d="M16 78c0-24 20-40 44-40s44 16 44 40v8a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z"/><path d="M38 56l8 16M58 50l2 20M78 54l-6 16"/></g>`

export const ART = {
  loafPath,
  loaf: svg(loafPath),
  croissant: svg(`<g ${line}><path d="M14 76c6-24 26-38 46-38s40 14 46 38c-8 4-16 2-22-4-4 8-14 12-24 12s-20-4-24-12c-6 6-14 8-22 4z"/><path d="M42 52l6 20M60 46v26M78 52l-6 20"/></g>`),
  cup: svg(`<g ${line}><path d="M24 48h60v18a30 30 0 0 1-60 0z"/><path d="M84 54h6a10 10 0 0 1 0 20h-8"/><path d="M18 100h76"/><path d="M44 24c-4 6 4 10 0 16M58 20c-4 6 4 10 0 16M72 24c-4 6 4 10 0 16"/></g>`),
  plate: svg(`<g ${line}><circle cx="60" cy="62" r="40"/><circle cx="60" cy="62" r="26"/><circle cx="52" cy="58" r="8"/><path d="M64 70c4-2 10-2 12 4"/><path d="M14 24v24M8 24v14a6 6 0 0 0 12 0V24M106 24v52M106 24c-8 4-10 16-10 26h10"/></g>`),
  cake: svg(`<g ${line}><path d="M20 62h80v34H20z"/><path d="M20 62c10 8 20-8 30 0s20-8 30 0 20 8 20 0"/><path d="M28 62V48h64v14"/><path d="M60 48V30"/><path d="M60 22c-3 3-3 6 0 8 3-2 3-5 0-8z"/><path d="M12 100h96"/></g>`),
  box: svg(`<g ${line}><path d="M16 46l44-16 44 16v40l-44 16-44-16z"/><path d="M16 46l44 16 44-16M60 62v40"/><path d="M38 38l44 16"/></g>`),
  whisk: svg(`<g ${line}><path d="M60 14v30"/><path d="M60 44c-18 8-22 30-14 46 4 8 24 8 28 0 8-16 4-38-14-46z"/><path d="M60 44c-6 12-6 34 0 50M60 44c6 12 6 34 0 50"/><path d="M14 104h92"/></g>`),
  wheat: svg(`<g ${line}><path d="M60 108V20"/><path d="M60 36c-10-2-14-10-14-16 8 0 14 6 14 16zM60 36c10-2 14-10 14-16-8 0-14 6-14 16zM60 56c-10-2-14-10-14-16 8 0 14 6 14 16zM60 56c10-2 14-10 14-16-8 0-14 6-14 16zM60 76c-10-2-14-10-14-16 8 0 14 6 14 16zM60 76c10-2 14-10 14-16-8 0-14 6-14 16z"/></g>`),
  shop: svg(`<g ${line}><path d="M18 50h84v52H18z"/><path d="M12 50l10-24h76l10 24"/><path d="M12 50c0 8 12 8 16 0 4 8 14 8 18 0 4 8 14 8 18 0 4 8 14 8 18 0 4 8 16 8 16 0"/><path d="M30 102V72h20v30M64 72h26v18H64z"/></g>`),
  // Harrogate Road and the streets around it, drawn (not to scale)
  map: `<svg viewBox="0 0 400 300" role="img" aria-label="A drawn map: the café on Harrogate Road in Chapel Allerton, with the park to the east">
    <rect width="400" height="300" fill="#ebe2d2"/>
    <path d="M300 0h100v130c-40 10-70 0-100-20z" fill="#d9e0c8"/>
    <text x="330" y="60" font-family="Figtree Variable, sans-serif" font-size="12" fill="#5f6f4e">Park</text>
    <g fill="none" stroke="#fffaf2" stroke-linecap="round">
      <path d="M170 -10 C180 80 200 160 190 310" stroke-width="22"/>
      <path d="M-10 120 C80 130 150 140 400 170" stroke-width="12"/>
      <path d="M-10 230 C100 220 180 215 400 240" stroke-width="10"/>
      <path d="M60 -10 C70 80 80 200 70 310" stroke-width="8"/>
      <path d="M290 -10 C300 100 300 200 320 310" stroke-width="8"/>
    </g>
    <text x="203" y="70" font-family="Figtree Variable, sans-serif" font-size="13" font-weight="600" fill="#5c4636" transform="rotate(80 203 70)">Harrogate Road</text>
    <text x="16" y="114" font-family="Figtree Variable, sans-serif" font-size="11" fill="#5c4636">Stainbeck Lane</text>
    <circle cx="186" cy="148" r="26" fill="#b8402a" opacity=".16"/>
    <circle cx="186" cy="148" r="11" fill="#b8402a" stroke="#fff" stroke-width="4"/>
    <rect x="206" y="128" width="134" height="40" rx="10" fill="#2b1d14"/>
    <text x="218" y="153" font-family="Lora Variable, serif" font-size="15" fill="#fbf7f0">Larder &amp; Loaf</text>
    <rect x="120" y="226" width="28" height="18" rx="4" fill="#2b1d14"/>
    <text x="126" y="239" font-family="Figtree Variable, sans-serif" font-size="10" font-weight="700" fill="#fbf7f0">BUS</text>
  </svg>`,
}

// The logo: a round red badge with a loaf, like the stamp on our paper bags
export const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#b8402a"/><circle cx="32" cy="32" r="26" fill="none" stroke="#f5eee2" stroke-width="1.5" stroke-dasharray="2 3"/><path d="M14 40c0-10 8-17 18-17s18 7 18 17v3a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z" fill="#f5eee2"/><path d="M24 30l3 8M32 28v9M40 30l-3 8" stroke="#b8402a" stroke-width="2.6" stroke-linecap="round"/></svg>`

// The round stamp on the opening photo, with its words set round a circle
export const STAMP = `<svg viewBox="0 0 140 140" aria-hidden="true">
  <defs><path id="ring" d="M70 70m-50 0a50 50 0 1 1 100 0a50 50 0 1 1-100 0"/></defs>
  <circle cx="70" cy="70" r="68" fill="#b8402a"/>
  <text font-family="Figtree Variable, sans-serif" font-size="12.5" font-weight="700" letter-spacing="3.2" fill="#f5eee2"><textPath href="#ring">BAKED IN LEEDS · EVERY MORNING ·</textPath></text>
  <g transform="translate(40 44) scale(.5)" fill="none" stroke="#f5eee2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 78c0-24 20-40 44-40s44 16 44 40v8a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z"/><path d="M38 56l8 16M58 50l2 20M78 54l-6 16"/></g>
</svg>`

const icon = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
export const ICON = {
  burger: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  bus: icon('<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>'),
  car: icon('<path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16"/><rect x="3" y="14" width="18" height="5" rx="2"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>'),
  bike: icon('<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l2 8h-6M14 5h3"/>'),
  step: icon('<circle cx="10" cy="4.5" r="1.8"/><path d="M10 7v6h6l2 6"/><path d="M15 15a5 5 0 1 1-6.5-4.8"/>'),
  dog: icon('<path d="M10 5L7 3 5 7l2 3v7a2 2 0 0 0 2 2h7a3 3 0 0 0 3-3v-4l2-2-2-3h-3l-2-2z"/><circle cx="15" cy="8" r=".6" fill="currentColor"/>'),
  laptop: icon('<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>'),
  wifi: icon('<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9 9 0 0 1 13 0M8.5 16a4 4 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>'),
}
