/* Shared by both pages: smooth scroll, headings, the closing scene and the enquiry form. */
window.DTC = (() => {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = DT.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  history.scrollRestoration = 'manual';
  const lenis = still ? null : new Lenis({ lerp: .11, wheelMultiplier: 1 });
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const scrollTo = (el, o = {}) => lenis ? lenis.scrollTo(el, { duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4), ...o }) : typeof el === 'number' ? window.scrollTo(0, el) : el.scrollIntoView();
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = a.hash === '#top' ? document.body : document.querySelector(a.hash); if (!t) return;
    e.preventDefault(); scrollTo(t); if (a.classList.contains('skip')) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  });

  DT.range = ms => { // [1,2,3,10,11,12] -> "Oct to Mar"
    const on = i => ms.includes((i + 11) % 12 + 1), out = [];
    for (let m = 1; m <= 12; m++) if (on(m) && !on(m - 1)) { let e = m; while (on(e + 1) && e < m + 11) e++; out.push(DT.months[m - 1] + (e > m ? ' to ' + DT.months[(e - 1) % 12] : '')); }
    return out.join(', ');
  };
  const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const card = p => { const pl = DT.place(p.place);
    return `<a class="card" href="${DT.link(p)}" data-trip="${p.id}"><img src="${DT.img(p.place, p.cover, 1)}" alt="${pl.caps[p.cover - 1]}" loading="lazy" decoding="async" width="720" height="480"><span class="top">${pl.name}<span class="go" aria-hidden="true">${arrow}</span></span><span class="bot"><h3>${p.name}</h3><span class="more-i"><span><span>${p.line}. Best ${DT.range(pl.best)}.</span></span></span><span class="row"><span>${p.nights} nights</span><b>${DT.inr(p.price)}</b></span></span></a>`; };
  // the picture you click grows into the next page, where the browser supports it
  document.addEventListener('click', e => { const a = e.target.closest('[data-trip]'); if (!a) return; $$('[style*="view-transition"]').forEach(x => x.style.viewTransitionName = ''); const i = a.querySelector('img'); if (i) i.style.viewTransitionName = 'trip'; });
  addEventListener('pageshow', e => { if (e.persisted) { lenis && lenis.start(); ScrollTrigger.refresh(); } });

  /* ---------- light and dark, remembered ---------- */
  const root = document.documentElement, dark = () => root.dataset.theme === 'dark';
  const paintTheme = () => { $('theme').setAttribute('aria-pressed', dark()); document.querySelector('meta[name=theme-color]').content = dark() ? '#150D20' : '#ffffff'; };
  $('theme').onclick = () => { if (dark()) delete root.dataset.theme; else root.dataset.theme = 'dark'; try { localStorage.dtTheme = dark() ? 'dark' : 'light'; } catch {} paintTheme(); dispatchEvent(new Event('dt-theme')); };
  paintTheme();

  /* ---------- the closing scene: the logo's waves, as wide as the page ---------- */
  function dawn() {
    const c = ['#ffc78f', '#ffb27a', '#f97e6b', '#e0165a', '#8d1458', '#3b1c4f', '#211630']; let d = '', l = '';
    for (let j = 0; j < 6; j++) { d += `<linearGradient id="ps${j}" x1="${j % 2}" x2="${1 - j % 2}"><stop stop-color="${c[j]}"/><stop offset="1" stop-color="${c[j + 1]}"/></linearGradient>`; let p = ''; for (let x = 0; x <= 1440; x += 20) p += `${p ? 'L' : 'M'}${x} ${(64 + j * 82 + (44 - j * 4) * Math.sin(x / 1440 * 6.28 * (.85 + .09 * j) + j * 1.3) + 9 * Math.sin(x / 1440 * 15 + j)).toFixed(1)}`; l += `<path class="lay" d="${p}V900H0Z" fill="url(#ps${j})"/>`; }
    $('planScene').innerHTML = `<defs>${d}</defs>${l}`;
  }

  /* ---------- enquiry form (demo: nothing leaves the page) ---------- */
  function form(selects) {
    const f = $('form'); let people = 2;
    const pick = s => `<div class="field has"><label>${s.label}</label><select id="${s.id}" name="${s.id}">${s.options.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`;
    f.innerHTML = `<div class="field"><label for="fName">Your name</label><input id="fName" name="who" autocomplete="name" required></div><div class="field"><label for="fContact">Phone or email</label><input id="fContact" name="contact" required></div>${selects.slice(0, -1).map(pick).join('')}<div class="two">${pick(selects[selects.length - 1])}<div class="field has"><label>Travellers</label><div class="step"><output id="fN">2</output><span><button type="button" data-n="-1" aria-label="One fewer traveller">&minus;</button><button type="button" data-n="1" aria-label="One more traveller">+</button></span></div></div></div><div class="field"><label for="fNote">Anything we should know</label><textarea name="note" id="fNote" rows="2"></textarea></div><button class="btn" type="submit">Send enquiry</button><p class="form-msg" id="formMsg" role="status"></p>`;
    selects.forEach(s => DTSelect($(s.id), s.label));
    const has = () => $$('.field input,.field textarea', f).forEach(x => x.parentNode.classList.toggle('has', !!x.value));
    f.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) $('fN').textContent = people = gsap.utils.clamp(1, 30, people + +b.dataset.n); });
    f.oninput = e => { has(); const x = e.target.closest('.field'); x && x.classList.remove('bad'); };
    f.onsubmit = e => {
      e.preventDefault(); const bad = ['who', 'contact'].filter(n => { const x = !f[n].value.trim(); f[n].setAttribute('aria-invalid', x); f[n].parentNode.classList.toggle('bad', x); return x; });
      if (bad.length) { $('formMsg').textContent = bad.length === 2 ? 'Add your name and a phone number or email.' : bad[0] === 'who' ? 'Add your name.' : 'Add a phone number or email so we can reply.'; f[bad[0]].focus(); return; }
      $('formMsg').textContent = `Thanks, ${f.who.value.trim()}. This is a demo, so nothing was sent.`;
    };
  }

  /* ---------- reveals: words spring in one by one ---------- */
  function reveals() {
    if (still) { gsap.set('[data-up],[data-hop]', { opacity: 1 }); return; }
    $$('[data-hop]').forEach(h => { const s = SplitText.create(h, { type: 'words' }); gsap.set(h, { opacity: 1 }); gsap.from(s.words, { y: '.7em', rotation: 5, scale: .84, opacity: 0, duration: .95, ease: 'back.out(1.9)', stagger: .055, clearProps: 'transform,opacity', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }); });
    $$('[data-up]').forEach(e => gsap.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: .15, scrollTrigger: { trigger: e, start: 'top 92%', once: true } }));
    gsap.from('#planScene .lay', { y: i => 120 + i * 40, ease: 'none', scrollTrigger: { trigger: '#plan', start: 'top 60%', end: 'bottom bottom', scrub: true } });
  }
  function navTheme() { const nav = $('nav'); $$('[data-nav]').forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 36px', end: 'bottom 36px', onToggle: t => { if (t.isActive) { nav.classList.remove('clear', 'light'); nav.classList.add(s.dataset.nav); $$('nav a', nav).forEach(x => x.classList.toggle('now', x.hash === '#' + s.id)); } } })); }

  /* ---------- the traveller docks as an "ask us" button, then goes home to be the sun ---------- */
  const at = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  let wasHome = false, timer = 0;
  const dock = () => { const m = innerWidth <= 860; return { name: 'dock', x: document.documentElement.clientWidth - (m ? 40 : 52), y: innerHeight - (m ? 40 : 52), r: 0, s: m ? .72 : .92, shape: 'ask', glide: .9 }; };
  const sun = () => { const a = at($('sunSpot')); return { name: 'home', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1.1 }; };
  function settle(s) {
    const home = s.name === 'home'; $('ask').classList.toggle('on', s.name === 'dock');
    if (home !== wasHome) { wasHome = home; clearTimeout(timer); const el = $('traveller'); el.classList.toggle('sun', home); el.classList.remove('gone'); $('sunSpot').classList.remove('lit'); if (home) timer = setTimeout(() => { el.classList.add('gone'); $('sunSpot').classList.add('lit'); }, still ? 0 : 1150); }
    return s;
  }
  $$('[data-tagline]').forEach(e => { e.innerHTML = `<b>${DT.tagline[0]}</b> ${DT.tagline[1]}`; });
  return { $, $$, still, lenis, scrollTo, card, dawn, form, reveals, navTheme, at, dock, sun, settle };
})();
