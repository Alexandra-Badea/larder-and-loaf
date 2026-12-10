// Larder & Loaf: the whole site in one script. Pages are drawn from the address (/menu/, /visit/...),
// so links work without reloading. The café's facts and menu are in data.js.

import { CAFE, SERVICE, BAKE_OF_THE_DAY, ALLERGENS, TAGS, MENU, SECTIONS, WORKSHOPS, CAKES, BOXES, PEOPLE, SUPPLIERS, REVIEWS, RATING, HYGIENE, sectionById } from './data.js'
import { ART, ICON, MAP, SPARK, sticker } from './art.js'
// The café's badge, the same file as on the sign and the bags
const LOGO = '<img class="badge" src="badge.webp" alt="" width="56" height="56" decoding="async">'
import { $, $$, esc, photo, STAR } from './ui.js'
import { load, priceOf, soldOut } from './live.js'
import * as P from './pages.js'
import { startMotion } from './motion.js'
import { now, isOpen, openLine, fmtTime, fmtRange, DAYS, money } from './time.js'

const app = document.getElementById('app')

// ---------------------------------------------------------------- Shared parts
const NAV = [
  ['/menu/', 'Menu'],
  ['/order/', 'Order ahead'],
  ['/book/', 'Book a table'],
  ['/workshops/', 'Workshops'],
  ['/cakes/', 'Cakes'],
  ['/private-hire/', 'Private hire'],
  ['/gift-cards/', 'Gift cards'],
  ['/visit/', 'Visit'],
]
const tags = (item) => item.tags.map((t) => `<span class="tag" title="${TAGS[t]}">${t.toUpperCase()}</span>`).join('')

function strip() {
  const o = isOpen()
  return `<div class="strip"><div class="wrap">
    <span class="open-now"><span class="dot ${o.open ? 'open' : 'closed'}"></span>${esc(openLine())}</span>
    <span class="small where"><a href="${CAFE.maps}" target="_blank" rel="noopener">${CAFE.street}, ${CAFE.area}</a> · <a href="tel:${CAFE.tel}">${CAFE.phone}</a></span>
  </div></div>`
}

function header(path) {
  return `<header class="top"><div class="wrap">
    <a class="logo" href="/" aria-label="${CAFE.name}, home">${LOGO}<span><b>Larder &amp; Loaf</b><small>Bakery &amp; coffee · Bristol</small></span></a>
    <nav class="main" aria-label="Main">${NAV.filter(([href]) => href !== '/order/').map(([href, label]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <a class="btn btn-red" href="/order/">Order ahead</a>
    <button class="burger" type="button" aria-label="Open the menu" aria-expanded="false">${ICON.burger}</button>
  </div></header>`
}

function footer() {
  return `<footer class="site"><div class="wrap">
    <div class="cols">
      <div style="display:grid;gap:16px;align-content:start">
        <a class="logo" href="/">${LOGO}<span><b>Larder &amp; Loaf</b><small>Bakery &amp; coffee · Bristol</small></span></a>
        <p style="color:#d7c9b6;max-width:30ch">Sourdough, pastries and coffee on ${CAFE.street}, ${CAFE.area}. Baked here every morning.</p>
      </div>
      <div><h3>Open</h3><p class="foot-hours">${footHours()}</p><p class="hygiene" aria-label="Food hygiene rating ${HYGIENE.rating} out of 5, ${HYGIENE.label}"><span>${HYGIENE.rating}</span>Food hygiene rating<br><b>${HYGIENE.label}</b></p></div>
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
      <span><a href="/privacy/">Privacy</a> · <a href="/visit/#access">Accessibility</a> · <a href="/admin/">Staff</a></span>
    </div>
  </div></footer>
  <nav class="phone-bar" aria-label="Quick links"><a href="tel:${CAFE.tel}">Call</a><a href="/menu/">Menu</a><a class="go" href="/order/">Order ahead</a></nav>`
}

// The week in a few lines: days with the same hours run together ("Tue to Fri 7:30am to 4pm")
function footHours() {
  const order = [1, 2, 3, 4, 5, 6, 0], runs = []
  for (const d of order) {
    const h = CAFE.hours[d], text = h ? fmtRange(h[0], h[1]) : 'Closed'
    const last = runs[runs.length - 1]
    if (last && last.text === text) last.to = d
    else runs.push({ from: d, to: d, text })
  }
  const day = (d) => DAYS[d].slice(0, 3)
  return runs.map((r) => `${r.from === r.to ? DAYS[r.from] : `${day(r.from)} to ${day(r.to)}`} ${r.text === 'Closed' ? 'closed' : r.text}`).join('<br>')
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
  '/': { title: `${CAFE.name} · Bakery and coffee on Gloucester Road, Bristol`, draw: home },
  '/menu/': { title: `Menu · ${CAFE.name}`, draw: menuPage },
  '/visit/': { title: `Visit · ${CAFE.name}`, draw: visitPage },
  '/story/': { title: `Our story · ${CAFE.name}`, draw: storyPage },
  '/order/': P.order,
  '/order/done/': P.orderDone,
  '/book/': P.book,
  '/book/manage/': P.manage,
  '/workshops/': P.workshops,
  '/workshops/done/': P.workshopsDone,
  '/cakes/': P.cakes,
  '/cakes/done/': P.cakesDone,
  '/private-hire/': P.hire,
  '/gift-cards/': P.gifts,
  '/gift-cards/done/': P.giftDone,
  '/privacy/': P.privacy,
  '/admin/': P.owner,
}

function home() {
  const t = now()
  const bake = BAKE_OF_THE_DAY[t.day] || BAKE_OF_THE_DAY[2]
  const h = CAFE.hours[t.day]
  const weekend = t.day === 0 || t.day === 6
  const taster = ['bakes', 'brunch', 'drinks'].map((s) => {
    const items = MENU.filter((m) => m.section === s).slice(0, 5)
    return `<div class="board-col"><h3>${sectionById(s).name}</h3><ul class="items">${items.map(menuItem).join('')}</ul></div>`
  }).join('')
  return `
  <section class="hero">
    ${photo('baker', 'hero-photo', 'Pouring a flat white at the Larder & Loaf counter, croissants and pastries in the case beside her', null, '100vw', true)}
    <div class="wrap hero-text">
      <p class="eyebrow">Bakery &amp; coffee · Gloucester Road, Bristol</p>
      <h1>Bread from the oven, <em>coffee all day.</em></h1>
      <p class="lede">Sourdough and pastries baked here every morning, coffee from a Bristol roaster, and a slow brunch at the weekend.</p>
      <div class="row"><a class="btn btn-light" href="/order/">Order ahead</a><a class="btn btn-ghost" href="/book/">Book a table</a></div>
    </div>
  </section>

  <section class="intro"><div class="wrap">
    <p class="statement">A neighbourhood bakery on Gloucester Road. We mix the dough the day before, bake at five, and open the doors at <em>half past seven.</em></p>
    <dl class="facts">
      <div><dt>${isOpen().open ? 'Open now' : 'Today'}</dt><dd>${h ? fmtRange(h[0], h[1]) : 'Closed today'}</dd></div>
      <div><dt>Call us</dt><dd><a href="tel:${CAFE.tel}">${CAFE.phone}</a></dd></div>
      <div><dt>Find us</dt><dd><a href="${CAFE.maps}" target="_blank" rel="noopener">${CAFE.street}, ${CAFE.town.split(' ').pop()}</a></dd></div>
    </dl>
  </div></section>


  <section class="loaf-day"><div class="wrap">
    ${photo('bread-1', 'loaf-photo drift', 'Sourdough loaves on the bakery table, one cut open')}
    <div class="loaf-day-text">
      <p class="eyebrow">From the oven ${t.day === 1 ? 'tomorrow' : 'today'}</p>
      <h2>${esc(bake.name)}</h2>
      <p class="lede">${esc(bake.note)} On the counter with our country sourdough, croissants and cardamom buns.</p>
      <p class="week-line"><span>The rest of the week</span>${[2, 3, 4, 5, 6, 0].filter((d) => d !== t.day).map((d) => `<b>${DAYS[d].slice(0, 3)}</b> ${esc(BAKE_OF_THE_DAY[d].name.toLowerCase())}`).join(' · ')}</p>
      <a class="link" href="/order/">Keep one for me ${ICON.arrow}</a>
    </div>
  </div></section>

  <section class="board"><div class="wrap">
    <div class="sec-head"><div><p class="eyebrow">The menu</p><h2>Breakfast, lunch and a <em>long weekend brunch.</em></h2></div><a class="btn btn-light" href="/menu/">See the whole menu</a></div>
    <div class="taster">${taster}</div>
    <p class="board-note">${weekend ? `Brunch today, ${SERVICE.brunch.label.split(', ')[1]}.` : `Breakfast ${SERVICE.breakfast.label.split(', ')[1]} · lunch ${SERVICE.lunch.label.split(', ')[1]}.`} Oat milk at no extra cost. Allergens on the menu.</p>
  </div></section>

  <section><div class="wrap">
    <div class="sec-head"><div><p class="eyebrow">Plan ahead</p><h2>Skip the queue, keep a table, <em>bake with us.</em></h2></div></div>
    <div class="tiles">
      ${tile('/order/', 'pastry-1', 'Order ahead', 'Coffee and bakes ready at the time you pick, with your name on.', 'Order now')}
      ${tile('/book/', 'room-1', 'Book a table', 'Breakfast, lunch or weekend brunch, up to 6 people.', 'See free times')}
      ${tile('/workshops/', 'workshop', 'Workshops', 'Sourdough, croissants and kids’ buns, in the bakery after closing.', 'See dates')}
    </div>
    <ul class="more">
      <li><a href="/cakes/"><span>Celebration cakes</span><small>${CAKES.length} cakes to order whole, 48 hours ahead</small>${ICON.arrow}</a></li>
      <li><a href="/cakes/#boxes"><span>Sharing boxes</span><small>For the office or a party, from ${money(Math.min(...BOXES.map((b) => b.price)))}</small>${ICON.arrow}</a></li>
      <li><a href="/gift-cards/"><span>Gift cards</span><small>From £5 to £150, sent by email</small>${ICON.arrow}</a></li>
      <li><a href="/private-hire/"><span>Private hire</span><small>The whole café, after hours</small>${ICON.arrow}</a></li>
    </ul>
  </div></section>

  <section class="story-band"><div class="wrap split">
    <div class="story-art">${photo('hero', 'drift', 'Inside Larder & Loaf: the olive counter, brass lamps and oak tables')}${coin()}</div>
    <div class="story-text">
      <p class="eyebrow">How we bake</p>
      <h2>Forty-eight hours from flour <em>to loaf.</em></h2>
      <p class="lede">Hana mixes the dough the day before, it rests overnight in the cold and goes in the oven at five. Whatever’s left at closing goes to a food bank in Bristol that evening.</p>
      <dl class="stats"><div><dt>48</dt><dd>hours from mixing to baking</dd></div><div><dt>5am</dt><dd>the oven goes on</dd></div><div><dt>0</dt><dd>loaves thrown away</dd></div></dl>
      <a class="link" href="/story/">Our story ${ICON.arrow}</a>
    </div>
  </div></section>

  <section class="reviews"><div class="wrap">
    <div class="rating">
      <p class="eyebrow">What people say</p>
      <p class="rating-score"><b>${RATING.score.toFixed(1)}</b><span class="stars" role="img" aria-label="${RATING.score} out of 5">${STAR.repeat(5)}</span></p>
      <p class="muted small">${RATING.count} reviews on ${RATING.source}</p>
    </div>
    <div class="quotes">${REVIEWS.map((r) => `<figure class="quote"><div class="quote-head"><span class="avatar" aria-hidden="true">${esc(r.name[0])}</span><span><b>${esc(r.name)}</b><small>${esc(r.when)} · ${RATING.source}</small></span></div><span class="stars" role="img" aria-label="${r.stars} out of 5">${STAR.repeat(r.stars)}${'<i></i>'.repeat(5 - r.stars)}</span><blockquote>${esc(r.text)}</blockquote></figure>`).join('')}</div>
  </div></section>

  ${visitBlock()}`
}

// The logo as a coin you can turn: the badge on the front, our address on the back, and an edge between
function coin() {
  const edge = Array.from({ length: 10 }, (_, i) => `<span style="--z:${i - 4.5}"></span>`).join('')
  return `<div class="coin" aria-hidden="true"><div class="coin-inner">${edge}
    <div class="coin-face front"><img src="badge.webp" alt="" width="300" height="300" loading="lazy"></div>
    <div class="coin-face back"><span>Baked on</span><b>Gloucester Road</b><span>Bristol · BS7</span></div>
  </div></div>`
}

function tile(href, img, title, text, go) {
  return `<a class="tile" href="${href}">${photo(img, '', '', null, '(max-width: 900px) 100vw, 33vw')}<div class="body"><h3>${title}</h3><p>${text}</p><span class="go">${go} ${ICON.arrow}</span></div></a>`
}

function visitBlock() {
  return `<section class="visit-band">
    ${photo('front', 'front-photo drift', 'The Larder & Loaf shop front on Gloucester Road', null, '100vw')}
    <div class="wrap visit">
    <div style="display:grid;gap:22px">
      <p class="eyebrow">Come in</p>
      <h2>${CAFE.street}, <em>Bishopston.</em></h2>
      <p class="lede">Ten minutes on the bus from the city centre. Step-free, with an accessible toilet. Dogs welcome inside.</p>
      <div class="row"><a class="btn btn-light" href="${CAFE.maps}" target="_blank" rel="noopener">Directions</a><a class="btn btn-ghost" href="tel:${CAFE.tel}">Call ${CAFE.phone}</a></div>
    </div>
    <ul class="hours">${hoursList()}</ul>
  </div></section>`
}

// A drawn map of Gloucester Road and the streets around it (not to scale)
function mapArt() {
  return `<div class="map">${MAP}<a class="btn btn-ink" href="${CAFE.maps}" target="_blank" rel="noopener">Open in Google Maps</a></div>`
}

function menuItem(m) {
  const out = soldOut(m)
  return `<li class="item${out ? ' out' : ''}" data-tags="${m.tags.join(' ')}"><span class="name">${esc(m.name)}</span><span class="price">${money(priceOf(m))}</span>${m.desc ? `<span class="desc">${esc(m.desc)}</span>` : ''}${m.tags.length || out ? `<span class="meta">${out ? '<span class="tag out">Sold out today</span>' : ''}${tags(m)}</span>` : ''}</li>`
}

// A photo above each part of the menu
const SECTION_PHOTO = {
  breakfast: ['brunch-2', 'Whipped ricotta and berries on toasted sourdough'],
  lunch: ['lunch', 'A toasted sourdough sandwich with a green salad'],
  brunch: ['brunch-1', 'Poached eggs and avocado on sourdough'],
  bakes: ['pastry-1', 'Croissants and cardamom buns on the counter'],
  drinks: ['coffee-1', 'A latte and a croissant on an oak table'],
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
        return `<section class="menu-sec" id="${s}" style="padding-bottom:8px">${photo(SECTION_PHOTO[s][0], 'menu-photo', SECTION_PHOTO[s][1], null, '(max-width: 960px) 100vw, 60vw')}<header><h2 style="font-size:clamp(1.8rem,3.4vw,2.4rem)">${sectionById(s).name}</h2><span class="muted small">${SERVICE[s].label}</span></header>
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
        <li>${ICON.bus}<span><b>By bus</b><br><span class="muted">Several buses run from Bristol city centre up Gloucester Road and stop by the café. About 15 minutes.</span></span></li>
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
    ${photo('front', '', 'The Larder & Loaf shop front on Gloucester Road')}
    ${photo('room-1', '', 'Tables by the window inside Larder & Loaf')}
  </div></section>`
}

function storyPage() {
  const day = [
    ['3 pm', 'Yesterday', 'Hana mixes tomorrow’s dough with stoneground flour, water, salt and our starter, which is nine years old.'],
    ['8 pm', 'Overnight', 'The shaped loaves rest in the cold for 14 hours. That’s where the flavour comes from.'],
    ['5 am', 'Morning', 'The oven is at 250°C. Loaves first, then croissants, then the buns.'],
    ['7:30', 'Doors open', 'Tom has the coffee dialled in, and the first loaves are cool enough to cut.'],
    ['4 pm', 'Closing', 'What’s left goes in crates to a food bank in Bristol, the same evening.'],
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

// ---------------------------------------------------------------- Drawing and links
function draw(path) {
  const page = PAGES[path] || NOT_FOUND
  document.title = page.title
  document.body.classList.remove('ordering')
  app.innerHTML = `${strip()}${header(path)}<main id="main">${page.draw()}</main>${footer()}`
  if (path === '/menu/') bindMenu()
  page.bind?.()
  bindChrome()
  startMotion()
  if (location.hash) $(location.hash)?.scrollIntoView()
  else window.scrollTo(0, 0)
  $('#main h1')?.setAttribute('tabindex', '-1')
}
// Another page, by its address with any ?query and #hash
function goTo(href) {
  const url = new URL(href, location.href)
  history.pushState({}, '', url.pathname + url.search + url.hash)
  draw(url.pathname)
  $('#main h1')?.focus({ preventScroll: true })
}
P.setGo(goTo)
const NOT_FOUND = { title: `Page not found · ${CAFE.name}`, draw: () => `<div class="page-head"><div class="wrap"><h1>That page isn’t here.</h1><p class="lede">It may have moved. Try the <a class="link" href="/menu/">menu</a>, or <a class="link" href="/">the home page</a>.</p></div></div>` }

function bindChrome() {
  const head = $('header.top')
  // The phone bar waits until the page's own buttons have scrolled away, so it never covers them
  const heroCta = $('main .hero .row, main .page-head')
  const lined = () => {
    head.classList.toggle('lined', scrollY > 10)
    const past = heroCta ? heroCta.getBoundingClientRect().bottom < 0 : scrollY > 200
    document.documentElement.classList.toggle('bar-on', past)
  }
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
  if (url.pathname.startsWith('/api/')) return
  e.preventDefault()
  goTo(url.href)
})
addEventListener('popstate', () => draw(location.pathname))

// Keep the "open now" line right: redraw the strip every minute
setInterval(() => { const s = $('.strip'); if (s) s.outerHTML = strip() }, 60000)

// The owner's prices, sold-out items and hours first (a moment), then the page
load().finally(() => draw(location.pathname))
