(() => {
  const header = document.querySelector('.site-header')
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 8)
  addEventListener('scroll', onScroll, { passive: true }); onScroll()

  const menu = document.querySelector('.menu-btn'), nav = document.querySelector('.nav')
  if (menu) menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', open) })

  // Tabs
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')]
    const select = (t) => {
      tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).classList.toggle('active', on) })
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t))
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; select(n); n.focus() }
      })
    })
  })

  // Pricing toggle
  const sw = document.querySelector('.switch')
  if (sw) sw.addEventListener('click', () => {
    const annual = sw.getAttribute('aria-checked') !== 'true'
    sw.setAttribute('aria-checked', annual)
    document.querySelectorAll('[data-monthly]').forEach((el) => { el.textContent = annual ? el.dataset.annual : el.dataset.monthly })
  })

  // Price estimator
  const est = document.getElementById('estimator')
  if (est) {
    const n = est.querySelector('input[type=range]'), plan = est.querySelector('select'), out = est.querySelector('[data-out]'), cnt = est.querySelector('[data-count]')
    const calc = () => {
      const people = +n.value, rate = +plan.value
      cnt.textContent = people.toLocaleString('en-AU')
      const monthly = Math.max(people * rate, 199)
      out.textContent = '$' + Math.round(monthly).toLocaleString('en-AU')
    }
    n.addEventListener('input', calc); plan.addEventListener('change', calc); calc()
  }

  // Demo form (concept site: nothing is sent)
  const form = document.getElementById('demo-form')
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (!form.reportValidity()) return
    const name = form.querySelector('[name=first]').value.trim()
    form.hidden = true
    const ok = document.getElementById('demo-success')
    ok.style.display = 'block'
    ok.querySelector('[data-name]').textContent = name || 'there'
    ok.focus()
  })

  // Reveal on scroll
  const els = document.querySelectorAll('.reveal')
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target) } }), { rootMargin: '0px 0px -60px' })
    els.forEach((el) => io.observe(el))
  } else els.forEach((el) => el.classList.add('in'))

  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear()
})()
;(() => {
  const btns = document.querySelectorAll('[data-set-theme]')
  const cur = () => document.documentElement.dataset.theme || 'harbour'
  const sync = () => btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.setTheme === cur()))
  btns.forEach((b) => b.addEventListener('click', () => {
    document.documentElement.dataset.theme = b.dataset.setTheme
    try { localStorage.setItem('grove-site-theme', b.dataset.setTheme) } catch (e) {}
    sync()
  }))
  sync()
})()
