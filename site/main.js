// Larder & Loaf: the whole site in one script. Pages are drawn from the address (/menu/, /visit/...),
// so links work without reloading. The café's facts and menu are in data.js.

import { CAFE, SERVICE, BAKE_OF_THE_DAY, ALLERGENS, TAGS, MENU, SECTIONS, WORKSHOPS, CAKES, BOXES, PEOPLE, SUPPLIERS, REVIEWS, sectionById } from './data.js'
import { ART, ICON, LOGO, STAMP } from './art.js'
import { now, isOpen, openLine, fmtTime, fmtRange, DAYS, money } from './time.js'

const app = document.getElementById('app')
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ---------------------------------------------------------------- Photos
// Each photo the site needs, with what it should show. Until a file is given, a labelled placeholder
// stands in its place. Files go in previews/larder/ as <name>.webp.
const PHOTOS = {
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
const IMG = '/preview/larder/'
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>'
function photo(key, cls = '', alt = '') {
  const p = PHOTOS[key]
  if (p?.file) return `<div class="photo ${cls}"><img src="${IMG}${p.file}" alt="${esc(alt)}" loading="lazy" decoding="async"></div>`
  return `<div class="photo ${cls}" role="img" aria-label="${esc(alt || p?.note || '')}"><div class="ph">${ART[p?.art || 'loaf']}<span>Photo: ${esc(key)}</span><small>${esc(p?.note || '')}</small></div></div>`
}

// ---------------------------------------------------------------- Shared parts
const NAV = [
  ['/menu/', 'Menu'],
  ['/order/', 'Order ahead'],
  ['/book/', 'Book a table'],
  ['/workshops/', 'Workshops'],
  ['/cakes/', 'Cakes & catering'],
  ['/gift-cards/', 'Gift cards'],
  ['/visit/', 'Visit'],
]
const tags = (item) => item.tags.map((t) => `<span class="tag" title="${TAGS[t]}">${t.toUpperCase()}</span>`).join('')

function strip() {
  const o = isOpen()
  return `<div class="strip"><div class="wrap">
    <span><span class="dot ${o.open ? 'open' : 'closed'}"></span>${esc(openLine())}</span>
    <span class="small where"><a href="${CAFE.maps}" target="_blank" rel="noopener">${CAFE.street}, ${CAFE.area}</a> · <a href="tel:${CAFE.tel}">${CAFE.phone}</a></span>
  </div></div>`
}

function header(path) {
  return `<header class="top"><div class="wrap">
    <a class="logo" href="/" aria-label="${CAFE.name}, home">${LOGO}<span><b>Larder &amp; Loaf</b><small>Bakery &amp; coffee · Leeds</small></span></a>
    <nav class="main" aria-label="Main">${NAV.filter(([href]) => href !== '/order/').map(([href, label]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <a class="btn btn-red" href="/order/">Order ahead</a>
    <button class="burger" type="button" aria-label="Open the menu" aria-expanded="false">${ICON.burger}</button>
  </div></header>`
}

function footer() {
  return `<footer class="site"><div class="wrap">
    <div class="cols">
      <div style="display:grid;gap:16px;align-content:start">
        <a class="logo" href="/">${LOGO}<span><b>Larder &amp; Loaf</b><small>Bakery &amp; coffee · Leeds</small></span></a>
        <p style="color:#d7c9b6;max-width:30ch">Sourdough, pastries and coffee on ${CAFE.street}, ${CAFE.area}. Baked here every morning.</p>
      </div>
      <div><h3>Open</h3><ul class="hours">${hoursList(true)}</ul></div>
      <div><h3>Find us</h3><ul>
        <li>${CAFE.street}<br>${CAFE.area}, ${CAFE.town}</li>
        <li><a href="tel:${CAFE.tel}">${CAFE.phone}</a></li>
        <li><a href="${CAFE.maps}" target="_blank" rel="noopener">Directions</a></li>
        <li><a href="https://instagram.com/${CAFE.instagram}" target="_blank" rel="noopener">Instagram @${CAFE.instagram}</a></li>
      </ul></div>
      <div><h3>The café</h3><ul>
        ${NAV.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}
        <li><a href="/story/">Our story</a></li>
        <li><a href="/menu/#allergens">Allergens</a></li>
      </ul></div>
    </div>
    <div class="base">
      <span>© ${new Date().getFullYear()} Larder &amp; Loaf · Website by <a href="https://pagesbyalexa.com" style="color:#fff">Pages by Alexa</a></span>
      <span><a href="/privacy/">Privacy</a> · <a href="/visit/#access">Accessibility</a></span>
    </div>
  </div></footer>
  <nav class="phone-bar" aria-label="Quick links"><a href="tel:${CAFE.tel}">Call</a><a href="/menu/">Menu</a><a class="go" href="/order/">Order ahead</a></nav>`
}

function hoursList(compact = false) {
  const today = now().day
  // Monday first, as people read a week
  return [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const h = CAFE.hours[d]
    const name = compact ? DAYS[d].slice(0, 3) : DAYS[d]
    return `<li class="${d === today ? 'today' : ''}"><span>${name}</span><span>${h ? fmtRange(h[0], h[1]) : 'Closed'}</span></li>`
  }).join('')
}

// ---------------------------------------------------------------- Pages
const PAGES = {
  '/': { title: `${CAFE.name} · Bakery and coffee in Chapel Allerton, Leeds`, draw: home },
  '/menu/': { title: `Menu · ${CAFE.name}`, draw: menuPage },
  '/visit/': { title: `Visit · ${CAFE.name}`, draw: visitPage },
  '/story/': { title: `Our story · ${CAFE.name}`, draw: storyPage },
  '/order/': { title: `Order ahead · ${CAFE.name}`, draw: () => soon('Order ahead', 'Pick your coffee and pastries, choose a time, pay, and skip the queue.') },
  '/book/': { title: `Book a table · ${CAFE.name}`, draw: () => soon('Book a table', 'Live free times for breakfast, lunch and weekend brunch, with a confirmation email and a link to change or cancel.') },
  '/workshops/': { title: `Workshops · ${CAFE.name}`, draw: () => soon('Baking workshops', 'Sourdough, croissants and kids’ bun baking, with seats left and online booking.') },
  '/cakes/': { title: `Cakes & catering · ${CAFE.name}`, draw: () => soon('Cakes & catering', 'Celebration cakes and sharing boxes, ordered 48 hours ahead, and private hire.') },
  '/gift-cards/': { title: `Gift cards · ${CAFE.name}`, draw: () => soon('Gift cards', 'Buy a gift card online. It arrives by email with a code to spend in the café or when ordering ahead.') },
  '/privacy/': { title: `Privacy · ${CAFE.name}`, draw: () => soon('Privacy', 'What we keep when you order or book, and for how long.') },
}

function home() {
  const t = now()
  const bake = BAKE_OF_THE_DAY[t.day]
  const h = CAFE.hours[t.day]
  const weekend = t.day === 0 || t.day === 6
  const taster = ['bakes', 'brunch', 'drinks'].map((s) => {
    const items = MENU.filter((m) => m.section === s).slice(0, 4)
    return `<div><h3>${sectionById(s).name}</h3><ul class="items">${items.map(menuItem).join('')}</ul></div>`
  }).join('')
  return `
  <section class="hero"><div class="wrap">
    <div class="hero-text">
      <span class="eyebrow">Sourdough bakery &amp; coffee · ${CAFE.area}</span>
      <h1>Bread out of the oven by 7:30. <em>Coffee until it’s gone.</em></h1>
      <p class="lede">We bake sourdough and pastries every morning on ${CAFE.street}, make coffee from beans roasted a mile away, and do brunch at the weekend. Sit in, or order ahead and walk straight past the queue.</p>
      <div class="row"><a class="btn btn-red" href="/order/">Order ahead</a><a class="btn btn-line" href="/book/">Book a table</a><a class="link" href="/menu/">See the menu</a></div>
      <dl class="facts">
        <div><dt>Today</dt><dd>${h ? fmtRange(h[0], h[1]) : 'Closed today'}</dd></div>
        <div><dt>Loaf of the day</dt><dd>${bake ? esc(bake.name) : 'Back on Tuesday'}</dd></div>
        <div><dt>Find us</dt><dd><a href="${CAFE.maps}" target="_blank" rel="noopener">${CAFE.street}, LS7</a></dd></div>
      </dl>
    </div>
    <div class="photo-wrap">${photo('hero', '', 'The Larder & Loaf counter, full of bread and pastries')}<div class="stamp" aria-hidden="true">${STAMP}</div></div>
  </div></section>

  <section class="paper tight"><div class="wrap board">
    <div class="card">
      <span class="eyebrow">From the oven ${t.day === 1 ? 'tomorrow' : 'today'}</span>
      <h3>${esc((BAKE_OF_THE_DAY[t.day] || BAKE_OF_THE_DAY[2]).name)}</h3>
      <p style="color:#d7c9b6">${esc((BAKE_OF_THE_DAY[t.day] || BAKE_OF_THE_DAY[2]).note)} On top of our everyday country sourdough, croissants and cardamom buns.</p>
      <div class="row"><a class="btn btn-red" href="/order/">Keep one for me</a></div>
      <svg class="bg" viewBox="0 0 120 120" aria-hidden="true">${ART.loafPath}</svg>
    </div>
    <div>
      <span class="eyebrow">The week’s loaves</span>
      <ul class="week" style="margin-top:14px">${[2, 3, 4, 5, 6, 0].map((d) => `<li class="${d === t.day ? 'today' : ''}"><b>${DAYS[d]}</b><span>${esc(BAKE_OF_THE_DAY[d].name)}</span></li>`).join('')}<li><b>Monday</b><span class="muted">Closed. We’re at the market buying vegetables.</span></li></ul>
    </div>
  </div></section>

  <section><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">What we serve</span><h2>Breakfast, lunch and a <em>long</em> weekend brunch.</h2></div><a class="btn btn-line" href="/menu/">The whole menu</a></div>
    <div class="taster">${taster}</div>
    <p class="muted small" style="margin-top:24px">${weekend ? `Brunch today: ${SERVICE.brunch.label.split(', ')[1]}.` : `Breakfast ${SERVICE.breakfast.label.split(', ')[1]}, lunch ${SERVICE.lunch.label.split(', ')[1]}.`} Oat milk at no extra cost. Allergens are listed on the menu.</p>
  </div></section>

  <section class="paper"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Plan ahead</span><h2>Skip the queue, keep a table, <em>bake with us.</em></h2></div></div>
    <div class="tiles">
      ${tile('/order/', 'coffee-1', 'Order ahead', 'Coffee and pastries ready at the time you pick. Pay online, collect from the end of the counter.', 'Order now')}
      ${tile('/book/', 'brunch-1', 'Book a table', 'For breakfast, lunch or weekend brunch, up to 8 people. We keep half the room for walk-ins.', 'See free times')}
      ${tile('/workshops/', 'workshop', 'Baking workshops', `${WORKSHOPS.map((w) => w.name.split(' (')[0]).join(', ')}. Evenings in the bakery after closing.`, 'See dates')}
      ${tile('/cakes/', 'cake', 'Cakes for celebrations', `${CAKES.length} cakes to order whole, written on in chocolate, ready 48 hours after you order.`, 'Order a cake')}
      ${tile('/cakes/#boxes', 'box', 'Sharing boxes', `Pastries, sandwiches or cookies for the office or a party, from ${money(Math.min(...BOXES.map((b) => b.price)))}.`, 'See boxes')}
      ${tile('/gift-cards/', 'detail-1', 'Gift cards', 'From £5 to £150, sent by email in a minute. Good in the café and online.', 'Buy one')}
    </div>
  </div></section>

  <section><div class="wrap split">
    ${photo('baker', '', 'Hana shaping loaves in the bakery')}
    <div style="display:grid;gap:20px">
      <span class="eyebrow">Our story</span>
      <h2>Forty-eight hours from <em>flour to loaf.</em></h2>
      <p class="lede">Hana mixes the dough the day before, it rests overnight in the cold, and goes in the oven at 5. What doesn’t sell by closing goes to a food bank on Chapeltown Road the same evening.</p>
      <div class="row"><a class="btn btn-line" href="/story/">How we bake</a></div>
    </div>
  </div></section>

  <section class="paper"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">What regulars say</span><h2>Our neighbours, <em>mostly.</em></h2></div></div>
    <div class="quotes">${REVIEWS.map((r) => `<figure class="quote"><span class="stars" role="img" aria-label="5 out of 5">${STAR.repeat(5)}</span><p>“${esc(r.text)}”</p><figcaption class="muted small">${esc(r.name)}</figcaption></figure>`).join('')}</div>
  </div></section>

  ${visitBlock()}`
}

function tile(href, img, title, text, go) {
  return `<a class="tile" href="${href}">${photo(img)}<div class="body"><h3>${title}</h3><p class="muted">${text}</p><span class="go">${go} →</span></div></a>`
}

function visitBlock() {
  return `<section class="ink"><div class="wrap visit">
    <div style="display:grid;gap:22px">
      <span class="eyebrow">Come in</span>
      <h2>On ${CAFE.street}, <em>in the middle of Chapel Allerton.</em></h2>
      <p class="lede">Fifteen minutes on the bus from the city centre. Step-free, with an accessible toilet. Dogs welcome inside.</p>
      <ul class="hours">${hoursList()}</ul>
      <div class="row"><a class="btn btn-red" href="${CAFE.maps}" target="_blank" rel="noopener">Directions</a><a class="btn btn-line" style="border-color:var(--paper)" href="tel:${CAFE.tel}">Call ${CAFE.phone}</a></div>
    </div>
    ${mapArt()}
  </div></section>`
}

// A drawn map of Harrogate Road and the streets around it (not to scale)
function mapArt() {
  return `<div class="map">${ART.map}<a class="btn btn-ink" href="${CAFE.maps}" target="_blank" rel="noopener">Open in Google Maps</a></div>`
}

function menuItem(m) {
  return `<li class="item" data-tags="${m.tags.join(' ')}"><span class="name">${esc(m.name)}</span><span class="price">${money(m.price)}</span>${m.desc ? `<span class="desc">${esc(m.desc)}</span>` : ''}${m.tags.length ? `<span class="meta">${tags(m)}</span>` : ''}</li>`
}

function menuPage() {
  const t = now()
  const weekend = t.day === 0 || t.day === 6
  // Open on what's being served right now
  const first = weekend ? 'brunch' : t.mins < SERVICE.breakfast.to ? 'breakfast' : 'lunch'
  const order = [first, ...SECTIONS.map((s) => s.id).filter((s) => s !== first)]
  return `
  <div class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Menu</p>
    <h1>The menu</h1>
    <p class="lede">Everything is made here, from the bread up. Prices include VAT. Oat milk costs nothing extra, and we’ll always tell you what’s in something.</p>
  </div></div>
  <div class="menu-top"><div class="wrap">
    <div class="tabs" role="navigation" aria-label="Menu sections">${order.map((s) => `<a class="chip" href="#${s}" style="display:inline-flex;align-items:center;text-decoration:none" data-tab="${s}">${sectionById(s).name}</a>`).join('')}</div>
    <div class="filters" role="group" aria-label="Show only">${['v', 'vg', 'gf', 'df'].map((f) => `<button class="chip" type="button" aria-pressed="false" data-filter="${f}">${TAGS[f]}</button>`).join('')}</div>
  </div></div>
  <div class="wrap menu-layout">
    <div>
      ${order.map((s) => {
        const items = MENU.filter((m) => m.section === s)
        return `<section class="menu-sec" id="${s}" style="padding-bottom:8px"><header><h2 style="font-size:clamp(1.8rem,3.4vw,2.4rem)">${sectionById(s).name}</h2><span class="muted small">${SERVICE[s].label}</span></header>
          <ul class="items">${items.map((m) => menuItem(m).replace('</li>', `<span class="meta allergens" hidden>${m.allergens.length ? `<b>Contains:</b> ${m.allergens.map((a) => ALLERGENS[a]).join(', ')}` : '<b>Contains:</b> none of the 14 allergens'}</span></li>`)).join('')}</ul>
          <p class="empty" hidden>Nothing here matches. Try fewer filters.</p></section>`
      }).join('')}
    </div>
    <aside class="menu-side">
      <div class="note" id="allergens">
        <h3>Allergies</h3>
        <label class="toggle"><input type="checkbox" id="show-allergens"> Show allergens under each item</label>
        <p class="muted">We bake with wheat, nuts, sesame, milk and eggs in one small kitchen, so we can’t promise anything is free of traces. Tell us when you order and we’ll check every ingredient with you.</p>
      </div>
      <div class="note">
        <h3>Short on time?</h3>
        <p class="muted">Order ahead and collect from the end of the counter at the time you pick.</p>
        <a class="btn btn-red" href="/order/">Order ahead</a>
      </div>
      <div class="note">
        <h3>For a crowd</h3>
        <p class="muted">Whole cakes and sharing boxes, 48 hours’ notice.</p>
        <a class="link" href="/cakes/">Cakes &amp; catering →</a>
      </div>
    </aside>
  </div>`
}

function bindMenu() {
  const active = new Set()
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter
    active.has(f) ? active.delete(f) : active.add(f)
    b.setAttribute('aria-pressed', String(active.has(f)))
    $$('.menu-sec').forEach((sec) => {
      let shown = 0
      $$('.item', sec).forEach((li) => {
        const has = li.dataset.tags.split(' ')
        const ok = [...active].every((x) => has.includes(x) || (x === 'v' && has.includes('vg')) || (x === 'df' && has.includes('vg')))
        li.hidden = !ok
        if (ok) shown++
      })
      $('.empty', sec).hidden = shown > 0
    })
  }))
  $('#show-allergens')?.addEventListener('change', (e) => $$('.allergens').forEach((a) => (a.hidden = !e.target.checked)))
  // The tab of the section in view lights up
  const tabs = $$('[data-tab]')
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) tabs.forEach((t) => t.setAttribute('aria-current', String(t.dataset.tab === e.target.id)))
  }, { rootMargin: '-40% 0px -55% 0px' })
  $$('.menu-sec').forEach((s) => io.observe(s))
}

function visitPage() {
  return `
  <div class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Visit</p>
    <h1>Visit us</h1>
    <p class="lede">${CAFE.street}, ${CAFE.area}, ${CAFE.town}. ${esc(openLine())}.</p>
  </div></div>
  <section class="tight"><div class="wrap visit">
    <div style="display:grid;gap:18px">
      <h2 style="font-size:2rem">Opening hours</h2>
      <ul class="hours">${hoursList()}</ul>
      <p class="muted small">Closed on ${Object.values(CAFE.closed).join(', ')}. Breakfast ${SERVICE.breakfast.label}; lunch ${SERVICE.lunch.label}; brunch ${SERVICE.brunch.label}.</p>
    </div>
    ${mapArt()}
  </div></section>
  <section class="paper"><div class="wrap visit">
    <div style="display:grid;gap:18px">
      <h2 style="font-size:2rem">Getting here</h2>
      <ul class="facts-list">
        <li>${ICON.bus}<span><b>By bus</b><br><span class="muted">Several buses run from Leeds city centre up Harrogate Road and stop by the café. About 15 minutes.</span></span></li>
        <li>${ICON.car}<span><b>By car</b><br><span class="muted">Free parking on the side streets for two hours. Please don’t block the driveways.</span></span></li>
        <li>${ICON.bike}<span><b>By bike</b><br><span class="muted">Two bike stands right outside the door.</span></span></li>
      </ul>
    </div>
    <div style="display:grid;gap:18px" id="access">
      <h2 style="font-size:2rem">Good to know</h2>
      <ul class="facts-list">
        <li>${ICON.step}<span><b>Step-free</b><br><span class="muted">A level entrance, room for wheelchairs and buggies between tables, and an accessible toilet with baby changing.</span></span></li>
        <li>${ICON.dog}<span><b>Dogs welcome</b><br><span class="muted">Water bowls by the door, and a biscuit if they’re good.</span></span></li>
        <li>${ICON.laptop}<span><b>Laptops</b><br><span class="muted">Welcome on weekdays. At weekend brunch we keep the tables for eating.</span></span></li>
        <li>${ICON.wifi}<span><b>Wi-Fi</b><br><span class="muted">Free. The password is on the board by the till.</span></span></li>
      </ul>
    </div>
  </div></section>
  <section><div class="wrap split">
    ${photo('front', '', 'The Larder & Loaf shop front on Harrogate Road')}
    ${photo('room-1', '', 'Tables by the window inside Larder & Loaf')}
  </div></section>`
}

function storyPage() {
  const day = [
    ['3 pm', 'Yesterday', 'Hana mixes tomorrow’s dough with stoneground flour, water, salt and our starter, which is nine years old.'],
    ['8 pm', 'Overnight', 'The shaped loaves rest in the cold for 14 hours. That’s where the flavour comes from.'],
    ['5 am', 'Morning', 'The oven is at 250°C. Loaves first, then croissants, then the buns.'],
    ['7:30', 'Doors open', 'Tom has the coffee dialled in, and the first loaves are cool enough to cut.'],
    ['4 pm', 'Closing', 'What’s left goes in crates to a food bank on Chapeltown Road, the same evening.'],
  ]
  return `
  <div class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / Our story</p>
    <h1>A bakery that <em>opens its doors at 7:30</em> and starts the day before.</h1>
  </div></div>
  <section class="tight"><div class="wrap split">
    ${photo('bread-2', '', 'A sourdough loaf cut open')}
    <div style="display:grid;gap:18px">
      <span class="eyebrow">A day at Larder &amp; Loaf</span>
      <ol class="day">${day.map(([time, when, text]) => `<li><time>${time}</time><span><b>${when}</b><br><span class="muted">${text}</span></span></li>`).join('')}</ol>
    </div>
  </div></section>
  <section class="paper"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Who we are</span><h2>Two of us, <em>and five more on the weekend.</em></h2></div></div>
    <div class="people">${PEOPLE.map((p) => `<div class="person">${photo('baker', '', p.name)}<div><h3>${esc(p.name)}</h3><p class="muted small" style="margin:2px 0 8px">${esc(p.role)}</p><p>${esc(p.about)}</p></div></div>`).join('')}</div>
  </div></section>
  <section><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Where it comes from</span><h2>Close to home, <em>where we can.</em></h2></div></div>
    <ul class="suppliers">${SUPPLIERS.map(([what, where]) => `<li><h3 style="font-size:1.2rem">${what}</h3><p class="muted">${where}</p></li>`).join('')}</ul>
  </div></section>`
}

function soon(title, text) {
  return `<div class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">Home</a> / ${esc(title)}</p>
    <h1>${esc(title)}</h1>
  </div></div>
  <section class="tight"><div class="wrap"><div class="soon"><span class="eyebrow">Coming soon</span><p class="lede">${esc(text)}</p><a class="link" href="/">Back to the home page</a></div></div></section>`
}

// ---------------------------------------------------------------- Drawing and links
function draw(path, push) {
  const page = PAGES[path] || PAGES['/']
  if (push) history.pushState({}, '', path)
  document.title = page.title
  app.innerHTML = `${strip()}${header(path)}<main id="main">${page.draw()}</main>${footer()}`
  if (path === '/menu/') bindMenu()
  bindChrome()
  reveal()
  if (location.hash) $(location.hash)?.scrollIntoView()
  else window.scrollTo(0, 0)
}

function bindChrome() {
  const head = $('header.top')
  const lined = () => head.classList.toggle('lined', scrollY > 10)
  addEventListener('scroll', lined, { passive: true })
  lined()
  $('.burger')?.addEventListener('click', openDrawer)
}

function openDrawer() {
  const d = document.createElement('div')
  d.className = 'drawer'
  d.setAttribute('role', 'dialog')
  d.setAttribute('aria-modal', 'true')
  d.setAttribute('aria-label', 'Menu')
  d.innerHTML = `<button class="close" type="button" aria-label="Close the menu">${ICON.close}</button>
    <a class="big" href="/">Home</a>${NAV.map(([href, label]) => `<a class="big" href="${href}">${label}</a>`).join('')}<a class="big" href="/story/">Our story</a>
    <div class="row"><a class="btn btn-red" href="/order/">Order ahead</a><a class="btn btn-line" href="tel:${CAFE.tel}">Call us</a></div>
    <p class="muted small" style="margin-top:12px">${esc(openLine())}</p>`
  document.body.append(d)
  document.body.style.overflow = 'hidden'
  const close = () => { d.remove(); document.body.style.overflow = '' }
  $('.close', d).addEventListener('click', close)
  d.addEventListener('click', (e) => { if (e.target.closest('a')) close() })
  addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); removeEventListener('keydown', esc) } })
  $('.close', d).focus()
}

function reveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
  $$('main section > .wrap').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); io.observe(el) } })
}

// Links inside the site draw the page here instead of loading a new one
document.addEventListener('click', (e) => {
  const a = e.target.closest('a')
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
  const url = new URL(a.href, location.href)
  if (url.origin !== location.origin) return
  if (url.pathname === location.pathname && url.hash) return
  if (!PAGES[url.pathname]) return
  e.preventDefault()
  history.pushState({}, '', url.pathname + url.hash)
  draw(url.pathname, false)
})
addEventListener('popstate', () => draw(location.pathname, false))

// Keep the "open now" line right: redraw the strip every minute
setInterval(() => { const s = $('.strip'); if (s) s.outerHTML = strip() }, 60000)

draw(location.pathname, false)
