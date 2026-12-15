// Progressive enhancement only: the page works without this file.
(() => {
  const D = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------- open now (America/New_York) ---------- */
  const fmt = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`; };
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function nowNY() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
  }
  const DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function nextOpen(d) {
    for (let k = 1; k <= 7; k++) { const h = D.hours[(d + k) % 7]; if (!h.closed) return `opens ${k === 1 ? 'tomorrow' : DN[(d + k) % 7]} at ${fmt(toMin(h.open))}`; }
    return '';
  }
  function status() {
    const { d, m } = nowNY();
    const h = D.hours[d];
    if (h.closed) return ['closed', 'Closed today', nextOpen(d)];
    const open = toMin(h.open), close = toMin(h.close);
    if (m >= open && m < close - 30) return ['open', 'Open now', `until ${fmt(close)}`];
    if (m >= close - 30 && m < close) return ['closing', 'Closing soon', `at ${fmt(close)}`];
    if (m < open) return ['soon', 'Opens today', `at ${fmt(open)}`];
    return ['closed', 'Closed now', nextOpen(d)];
  }
  function paint() {
    const [state, main, sub] = status();
    $$('[data-status]').forEach((el) => { el.dataset.state = state; $('.s-main', el).textContent = main; $('.s-sub', el).textContent = sub; });
    const d = nowNY().d;
    $$('.hours tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.day === d));
  }
  paint(); setInterval(paint, 60000);

  /* ---------- header: shadow once scrolled; on phones it slides away inside the menu, returns on scroll up ---------- */
  let lastY = scrollY, ticking = false;
  const sc = () => {
    const y = scrollY, d = y - lastY;
    root.classList.toggle('scrolled', y > 8);
    const heroEnd = (document.querySelector('.hero')?.offsetHeight || 600);
    if (y < heroEnd || d < -6) root.classList.remove('head-hidden');
    else if (d > 6 && !document.activeElement?.matches('#menu-q')) root.classList.add('head-hidden');
    if (Math.abs(d) > 6) lastY = y;
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(sc); } }, { passive: true }); sc();
  const menuSec = $('#menu');
  if (menuSec) new IntersectionObserver(([e]) => root.classList.toggle('in-menu', e.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(menuSec);

  /* ---------- pitch notes (?notes=1) ---------- */
  if (root.classList.contains('notes-on')) {
    let pop;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.pn');
      if (!b) { pop?.remove(); pop = null; return; }
      e.preventDefault(); e.stopPropagation();
      if (pop && pop.dataset.for === b.dataset.note) { pop.remove(); pop = null; return; }
      const n = D.notes[b.dataset.note];
      pop?.remove();
      pop = document.createElement('div'); pop.className = 'note-pop'; pop.setAttribute('role', 'status'); pop.dataset.for = b.dataset.note;
      pop.innerHTML = '<b></b><span></span>'; pop.firstChild.textContent = `${n.n}. ${n.title}`; pop.lastChild.textContent = n.text;
      document.body.append(pop);
    }, true);
    $('.notes-off')?.addEventListener('click', () => { root.classList.remove('notes-on'); pop?.remove(); });
  }

  /* ---------- menu: search + chips ---------- */
  const menu = $('#menu-body');
  if (menu) {
    const q = $('#menu-q'), rows = $$('.mi', menu), cats = $$('.mcat', menu), out = $('#menu-result'), empty = $('#menu-empty');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9$. ]/g, ' ');
    const run = () => {
      const terms = norm(q.value).split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r) => { const ok = terms.every((w) => r.dataset.s.includes(w)); r.hidden = !ok; if (ok) n++; });
      cats.forEach((c) => { c.hidden = !$$('.mi', c).some((r) => !r.hidden); });
      out.textContent = terms.length ? `${n} of ${rows.length} items match “${q.value.trim()}”` : '';
      empty.classList.toggle('show', n === 0);
      menu.classList.toggle('filtering', terms.length > 0);
    };
    rows.forEach((r) => { const c = r.closest('.mcat'); r.dataset.s = norm(`${r.textContent} ${$('.mcat-h', c).textContent}`); });
    let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    q.addEventListener('focus', () => {
      if (innerWidth >= 960) return;
      const y = $('#menu .tool').getBoundingClientRect().top + scrollY - 64;
      if (Math.abs(y - scrollY) > 40) scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
    });
    const tog = $('.s-toggle'), tool = $('#menu .tool');
    tog?.addEventListener('click', () => {
      const open = !tool.classList.contains('searching');
      tool.classList.toggle('searching', open); tog.setAttribute('aria-expanded', open);
      if (open) q.focus(); else if (q.value) { q.value = ''; run(); }
    });
    q.closest('form').addEventListener('submit', (e) => { e.preventDefault(); run(); q.blur(); });
    $('#menu-reset')?.addEventListener('click', () => { q.value = ''; run(); q.focus(); });
    $$('.mcat-more', menu).forEach((b) => b.addEventListener('click', () => {
      const c = b.closest('.mcat'); c.classList.add('open'); b.setAttribute('aria-expanded', 'true');
      const first = $('.mi-more', c); if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
    }));
    const chips = $$('.chip'), rail = $('.chips');
    chips.forEach((a) => a.addEventListener('click', () => { if (q.value) { q.value = ''; run(); } }));
    const mark = (id) => chips.forEach((c) => {
      const hit = c.hash === '#' + id;
      c.classList.toggle('on', hit);
      if (hit) { c.setAttribute('aria-current', 'true'); rail.scrollTo({ left: c.offsetLeft - rail.clientWidth / 2 + c.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } else c.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-35% 0px -55% 0px' });
    cats.forEach((c) => io.observe(c));
  }

  /* ---------- click-to-load map ---------- */
  $('[data-map-load]')?.addEventListener('click', (e) => {
    e.preventDefault();
    const card = $('[data-map]');
    if (card.classList.contains('loaded')) return;
    const f = document.createElement('iframe');
    f.src = D.mapEmbed; f.title = D.mapTitle; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    card.classList.add('loaded'); card.prepend(f);
  });
})();
