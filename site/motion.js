// Movement, kept quiet: headings that rise in word by word, photos that open like a curtain, a little
// parallax, the logo as a 3D coin that turns as you scroll, cards that tilt under the pointer, numbers that
// count up, and a header that steps aside while you read. Nothing moves for visitors who ask their device
// for less motion, and nothing here is needed to use the site.

const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches

let cleanup = []
const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanup.push(() => target.removeEventListener(type, fn, opts)) }

// Wraps every word of an element in <span class="w"><span>word</span></span>, keeping <em> and links
function splitWords(el) {
  if (el.dataset.split) return
  el.dataset.split = '1'
  let n = 0
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/)
        const frag = document.createDocumentFragment()
        for (const part of parts) {
          if (!part) continue
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); continue }
          const outer = document.createElement('span')
          outer.className = 'w'
          const inner = document.createElement('span')
          inner.textContent = part
          inner.style.transitionDelay = `${Math.min(n++ * 35, 280)}ms`
          outer.append(inner)
          frag.append(outer)
        }
        child.replaceWith(frag)
      } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child)
    }
  }
  walk(el)
}

function countUp(el) {
  const target = Number(el.textContent)
  if (!Number.isFinite(target) || target === 0) return
  const start = performance.now(), dur = 1400
  const tick = (t) => {
    const k = Math.min(1, (t - start) / dur)
    el.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))))
    if (k < 1) requestAnimationFrame(tick)
  }
  el.textContent = '0'
  requestAnimationFrame(tick)
}

// Cards lean towards the pointer, with a soft light where it is
function tilt(el, max = 6) {
  const move = (e) => {
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`)
  }
  const leave = () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') }
  on(el, 'pointermove', move)
  on(el, 'pointerleave', leave)
  el.classList.add('tilt')
}

export function startMotion() {
  cleanup.forEach((fn) => fn())
  cleanup = []
  document.documentElement.classList.remove('head-away')
  const main = document.getElementById('main')
  if (!main) return
  main.classList.remove('page-in'); void main.offsetWidth; main.classList.add('page-in')
  if (still() || !('IntersectionObserver' in window)) { document.documentElement.classList.add('still'); return }
  document.documentElement.classList.remove('still')

  // Headings rise in word by word; the opening one straight away
  const heads = $$('main h1, main h2:not(.no-split), main .statement')
  heads.forEach(splitWords)
  const hero = main.querySelector('.hero h1, .page-head h1')
  if (hero) requestAnimationFrame(() => hero.classList.add('words-in'))

  // Photos open like a curtain when they come into view
  const photos = $$('main .photo:not(.hero-photo)')
  photos.forEach((p) => p.classList.add('curtain'))

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const t = e.target
      if (t.matches('h1, h2, .statement')) t.classList.add('words-in')
      if (t.classList.contains('curtain')) t.classList.add('open')
      if (t.matches('.stats dt, [data-count]')) countUp(t)
      io.unobserve(t)
    }
  }, { rootMargin: '0px 0px 15% 0px', threshold: 0 })
  heads.forEach((h) => h !== hero && io.observe(h))
  requestAnimationFrame(() => { for (const el of [...heads, ...photos]) if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('words-in'); el.classList.add('open') } })
  photos.forEach((p) => io.observe(p))
  $$('main .stats dt').forEach((d) => io.observe(d))
  cleanup.push(() => io.disconnect())

  // Parallax, the 3D coin and the header, all from one scroll handler
  const header = document.querySelector('header.top')
  const heroPhoto = main.querySelector('.hero-photo img')
  const drift = $$('main .photo.drift img')
  const coins = $$('main .coin')
  let lastY = scrollY, ticking = false
  const frame = () => {
    ticking = false
    const y = scrollY, vh = innerHeight
    if (heroPhoto) heroPhoto.style.transform = `translate3d(0, ${(y * 0.28).toFixed(1)}px, 0) scale(1.08)`
    for (const img of drift) {
      const r = img.parentElement.getBoundingClientRect()
      if (r.bottom < 0 || r.top > vh) continue
      const k = (r.top + r.height / 2 - vh / 2) / vh
      img.style.transform = `translate3d(0, ${(k * -40).toFixed(1)}px, 0) scale(1.12)`
    }
    for (const c of coins) {
      const r = c.getBoundingClientRect()
      const k = (vh - r.top) / (vh + r.height)
      c.style.setProperty('--turn', `${((Math.max(0, Math.min(1, k)) - 0.5) * 220).toFixed(1)}deg`)
    }
    if (header) {
      const down = y > lastY + 4, up = y < lastY - 4
      if (y < 140 || up) header.classList.remove('away')
      else if (down && !document.querySelector('.drawer')) header.classList.add('away')
      document.documentElement.classList.toggle('head-away', header.classList.contains('away'))
    }
    lastY = y
  }
  on(window, 'scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame) } }, { passive: true })
  frame()

  // Tilt: plan-ahead cards, the gift card and the coin
  if (finePointer()) {
    $$('main .tile, main .giftcard').forEach((el) => tilt(el, el.classList.contains('giftcard') ? 12 : 5))
    $$('main .coin').forEach((el) => tilt(el, 18))
  }
}
