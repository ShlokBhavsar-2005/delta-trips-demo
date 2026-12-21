(() => {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = DT.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = gsap.utils.clamp, T = DTTraveller;

  /* ---------- smooth scroll ---------- */
  history.scrollRestoration = 'manual';
  const lenis = still ? null : new Lenis({ lerp: .11, wheelMultiplier: 1 });
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  DT.scrollTo = el => lenis ? lenis.scrollTo(el, { duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4) }) : el.scrollIntoView();
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = a.hash === '#top' ? document.body : document.querySelector(a.hash); if (!t) return;
    e.preventDefault(); DT.scrollTo(t); if (a.classList.contains('skip')) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  });

  /* ---------- helpers ---------- */
  DT.range = ms => { // [1,2,3,10,11,12] -> "Oct to Mar"
    const on = i => ms.includes((i + 11) % 12 + 1), out = [];
    for (let m = 1; m <= 12; m++) if (on(m) && !on(m - 1)) { let e = m; while (on(e + 1) && e < m + 11) e++; out.push(DT.months[m - 1] + (e > m ? ' to ' + DT.months[(e - 1) % 12] : '')); }
    return out.join(', ');
  };

  /* ---------- packages: clear and still ---------- */
  let type = 'All', all = false;
  const types = ['All', 'Mountains', 'Coast', 'Heritage', 'Forest'];
  $('chips').innerHTML = '<i></i>' + types.map(t => `<button type="button" aria-pressed="${t === 'All'}">${t}</button>`).join('');
  const slide = () => { const b = $('chips').querySelector('[aria-pressed=true]'), i = $('chips').firstChild; i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; };
  const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function renderPacks() {
    slide();
    let l = DT.packages.filter(p => type === 'All' || p.type === type); const s = $('sort').value;
    if (s) l = [...l].sort((a, b) => a[s] - b[s] || a.price - b.price);
    const total = l.length; if (!all) l = l.slice(0, 9);
    $('count').textContent = `Showing ${l.length} of ${total}`;
    $('more').hidden = l.length === total; $('more').textContent = `Show all ${total} packages`;
    $('grid').innerHTML = l.map(p => { const pl = DT.place(p.place);
      return `<button class="card" data-pack="${p.id}"><img src="${DT.img(p.place, p.cover, 1)}" alt="${pl.caps[p.cover - 1]}" loading="lazy" decoding="async" width="720" height="480"><span class="top">${pl.name}<span class="go" aria-hidden="true">${arrow}</span></span><span class="bot"><h3>${p.name}</h3><span class="more-i"><span><span>${p.line}. Best ${DT.range(pl.best)}.</span></span></span><span class="row"><span>${p.nights} nights</span><b>${DT.inr(p.price)}</b></span></span></button>`; }).join('');
    ScrollTrigger.refresh();
  }
  $('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; type = b.textContent; all = false; $$('button', $('chips')).forEach(x => x.setAttribute('aria-pressed', x === b)); renderPacks(); };
  $('sort').onchange = renderPacks; $('more').onclick = () => { all = true; renderPacks(); };

  const dlg = $('dlg'); let dGal = null, opener = null;
  function openPack(id) {
    const p = DT.packages.find(x => x.id === id), pl = DT.place(p.place);
    const order = [p.cover, ...[1, 2, 3, 4, 5].filter(i => i !== p.cover)];
    $('dlgIn').innerHTML = `<button class="round dlg-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="dlg-g"><div class="gal"></div></div>
      <div class="dlg-b"><h2 id="dTitle">${p.name}</h2><p class="sub">${pl.name}. ${p.line}.</p>
      <dl class="facts"><div><dt>Length</dt><dd>${p.nights} nights, ${p.nights + 1} days</dd></div><div><dt>Best time</dt><dd>${DT.range(pl.best)}</dd></div><div><dt>Getting there</dt><dd>${pl.reach}</dd></div></dl>
      <h3>Day by day</h3><ol class="days">${p.days.map((d, i) => `<li><b>Day ${i + 1}</b><span>${d}</span></li>`).join('')}</ol>
      <h3>Included</h3><ul class="inc">${p.inc.map(i => `<li>${i}</li>`).join('')}</ul>
      <div class="dlg-f"><div><b>${DT.inr(p.price)}</b><small>per person, twin sharing</small></div><button class="btn" id="dAsk">Enquire</button></div></div>`;
    dGal = DTGallery(dlg.querySelector('.gal'), order.map(i => ({ src: DT.img(p.place, i), cap: pl.caps[i - 1] })));
    dlg.showModal(); $('dlgIn').scrollTop = 0; lenis && lenis.stop();
    dlg.querySelector('.dlg-x').onclick = () => dlg.close();
    $('dAsk').onclick = () => { opener = null; dlg.close(); lenis && lenis.start(); $('fPlace').value = pl.id; $('fPlace').dtSync(); $('fNote').value = `I'm interested in "${p.name}".`; has(); DT.scrollTo($('plan')); };
  }
  dlg.addEventListener('close', () => { dGal && dGal.stop(); lenis && lenis.start(); opener && opener.focus({ preventScroll: true }); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-pack]'); if (b) { opener = b; openPack(b.dataset.pack); } });

  /* ---------- months ---------- */
  let month = new Date().getMonth();
  $('months').innerHTML = DT.months.map((m, i) => `<button type="button" aria-pressed="${i === month}">${m}</button>`).join('');
  function setMonth(i) {
    month = i; $$('button', $('months')).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    $('monthNote').textContent = DT.monthNotes[i];
    const s = $('season'), l = DT.places.filter(p => p.best.includes(i + 1));
    s.innerHTML = l.map(p => `<button type="button" data-go="${p.id}" aria-label="See ${p.name} on the map"><span class="ph"><img src="${DT.img(p.id, 1, 1)}" alt="" loading="lazy" decoding="async"></span><b>${p.short || p.name}</b></button>`).join('');
    s.scrollLeft = 0; if (!still) [...s.children].forEach((b, j) => { gsap.from(b, { opacity: 0, y: -46, duration: .5, ease: 'power3.out', delay: j * .035 }); swing(b, (j % 2 ? 1 : -1) * (7 + j % 3 * 2), j * .035); });
    glideMonth = performance.now();
  }
  // photos hang from the line and settle like something on a thread
  function swing(b, deg, delay = 0) { gsap.fromTo(b, { rotation: deg }, { rotation: 0, duration: 2.2, delay, ease: 'elastic.out(1,.28)', overwrite: 'auto' }); }
  if (!still) $('season').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && !b.contains(e.relatedTarget) && !gsap.isTweening(b)) swing(b, e.movementX < 0 ? 3.5 : -3.5); });
  let glideMonth = 0;
  $('months').onclick = e => { const b = e.target.closest('button'); if (b) setMonth($$('button', $('months')).indexOf(b)); };
  $('season').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { DTMap.scrollToMap(); gsap.delayedCall(still ? 0 : 1, () => DTMap.select(b.dataset.go)); } };

  /* ---------- enquiry (demo: nothing leaves the page) ---------- */
  $('fPlace').innerHTML = `<option value="">Not sure yet</option>` + DT.places.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  $('fMonth').innerHTML = `<option value="">Flexible</option>` + DT.months.map(m => `<option>${m}</option>`).join('');
  $('hPlace').innerHTML = `<option value="">Where to?</option>` + DT.places.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  DTSelect($('hPlace'), 'Where to'); DTSelect($('sort'), 'Sort packages'); DTSelect($('fPlace'), 'Where to'); DTSelect($('fMonth'), 'Month');
  $('hGo').onclick = () => { const v = $('hPlace').value; DTMap.scrollToMap(); if (v) gsap.delayedCall(still ? 0 : 1.1, () => DTMap.select(v)); };
  const has = () => $$('.field input,.field textarea').forEach(x => x.parentNode.classList.toggle('has', !!x.value));
  let people = 2;
  $('form').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) $('fN').textContent = people = clamp(1, 30, people + +b.dataset.n); });
  $('form').oninput = e => { has(); e.target.closest('.field').classList.remove('bad'); };
  $('form').onsubmit = e => {
    e.preventDefault(); const f = e.target, bad = ['name', 'contact'].filter(n => { const x = !f[n].value.trim(); f[n].setAttribute('aria-invalid', x); f[n].parentNode.classList.toggle('bad', x); return x; });
    if (bad.length) { $('formMsg').textContent = bad.length === 2 ? 'Add your name and a phone number or email.' : bad[0] === 'name' ? 'Add your name.' : 'Add a phone number or email so we can reply.'; f[bad[0]].focus(); return; }
    $('formMsg').textContent = `Thanks, ${f.name.value.trim()}. This is a demo, so nothing was sent.`; const n = f.name.value; f.reset(); f.name.value = n; people = 2; $('fN').textContent = 2; $('fPlace').dtSync(); $('fMonth').dtSync(); has();
  };
  $('names').innerHTML = (DT.places.map(p => `<span>${p.short || p.name}<b>${p.native}</b></span>`).join('')).repeat(2);

  // the closing scene: the logo's waves, as wide as the page
  $('planScene').innerHTML = (() => { const c = ['#ffc78f', '#ffb27a', '#f97e6b', '#e0165a', '#8d1458', '#3b1c4f', '#211630']; let d = '', l = '';
    for (let j = 0; j < 6; j++) { d += `<linearGradient id="ps${j}" x1="${j % 2}" x2="${1 - j % 2}"><stop stop-color="${c[j]}"/><stop offset="1" stop-color="${c[j + 1]}"/></linearGradient>`; let p = ''; for (let x = 0; x <= 1440; x += 20) p += `${p ? 'L' : 'M'}${x} ${(64 + j * 82 + (44 - j * 4) * Math.sin(x / 1440 * 6.28 * (.85 + .09 * j) + j * 1.3) + 9 * Math.sin(x / 1440 * 15 + j)).toFixed(1)}`; l += `<path class="lay" d="${p}V900H0Z" fill="url(#ps${j})"/>`; }
    return `<defs>${d}</defs>${l}`; })();

  /* ---------- layout metrics (measured once per resize, never during scroll) ---------- */
  const secs = {}, nav = $('nav'); let vh = innerHeight, vw = innerWidth;
  function measure() {
    vh = innerHeight; vw = document.documentElement.clientWidth; const y = scrollY;
    for (const id of ['hero', 'mean', 'map', 'ways', 'packages', 'when', 'plan']) { const r = $(id).getBoundingClientRect(); secs[id] = { t: r.top + y, h: r.height, b: r.bottom + y }; }
  }

  /* ---------- where the traveller goes ---------- */
  const at = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  const sky = [[.80, .34], [.93, .24], [.70, .13], [.36, .15], [.12, .24], [.07, .55], [.22, .86]]; // plane's route, in screen fractions
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function fly(p) {
    const n = sky.length - 1, u = clamp(0, n - .0001, p * n), i = Math.floor(u), t = u - i, g = k => sky[clamp(0, n, k)];
    return { x: cat(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0], t) * vw, y: cat(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1], t) * vh };
  }
  let mx = null, wasHome = false, homeT = 0;
  function scenes() {
    const y = scrollY, S = secs;
    if (y > S.ways.t - vh * 1.1 && y < S.ways.b + 10) DTWays.update(y, S.ways.t, S.ways.h, vh);
    const s = pick(y, S), home = s.name === 'home';
    $('ask').classList.toggle('on', s.name === 'dock');
    if (home !== wasHome) { wasHome = home; clearTimeout(homeT); const el = $('traveller'); el.classList.toggle('sun', home); el.classList.remove('gone'); $('sunSpot').classList.remove('lit');
      if (home) homeT = setTimeout(() => { el.classList.add('gone'); $('sunSpot').classList.add('lit'); }, still ? 0 : 1150); }
    return s;
  }
  function pick(y, S) {
    if (y < vh * .05) { const a = at($('heroStop')); return { name: 'hero', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1 }; }
    const m0 = S.map.t - vh * .42;
    if (y < m0) { const p = (y - vh * .05) / (m0 - vh * .05), a = fly(p), b = fly(p + .01); return { name: 'fly', ...a, r: Math.atan2(b.y - a.y, b.x - a.x) * 57.3, s: vw < 860 ? .8 : 1.15, shape: 'plane', glide: 1.1 }; }
    if (y < S.map.b - vh * .55) return { name: 'map', ...DTMap.target(S.map.t - y), shape: DTMap.me.shape, glide: .9 };
    if (y < S.ways.b - vh * .72) return { ...DTWays.target(y < S.ways.t ? S.ways.t - y : Math.min(0, S.ways.b - vh - y)), glide: .9 };
    if (y < S.when.t - vh * .5) return { name: 'dock', x: vw - (vw < 860 ? 40 : 52), y: vh - (vw < 860 ? 40 : 52), r: 0, s: vw < 860 ? .72 : .92, shape: 'ask', glide: .9 };
    if (y < S.plan.t - vh * .5) { // slides along the month line
      const a = at($('months').children[month]), top = $('months').children[month].getBoundingClientRect().bottom;
      if (mx === null) mx = a.x; mx += (a.x - mx) * .14; return { name: 'when', x: mx, y: top - 1, r: 0, s: .95, shape: 'drop', glide: 1 };
    }
    const a = at($('sunSpot')); return { name: 'home', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1.1 };
  }

  /* ---------- text and section reveals ---------- */
  function reveals() {
    if (still) { gsap.set('[data-up],[data-hop]', { opacity: 1 }); return; }
    // words spring in one by one
    $$('[data-hop]').forEach(h => { const s = SplitText.create(h, { type: 'words' }); gsap.set(h, { opacity: 1 });
      gsap.from(s.words, { y: '.7em', rotation: 5, scale: .84, opacity: 0, duration: .95, ease: 'back.out(1.9)', stagger: .055, clearProps: 'transform,opacity', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }); });
    $$('[data-up]').forEach(e => gsap.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: .15, scrollTrigger: { trigger: e, start: 'top 90%', once: true } }));
    const m = SplitText.create('#meanText', { type: 'words' });
    gsap.fromTo(m.words, { opacity: .13 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '#meanText', start: 'top 78%', end: 'bottom 48%', scrub: true } });
    gsap.from('#months button', { opacity: 0, y: 18, stagger: .035, duration: .7, ease: 'expo.out', clearProps: 'all', scrollTrigger: { trigger: '#months', start: 'top 85%', once: true } });
    // the waves rise again as the traveller comes home to be the sun
    gsap.from('#planScene .lay', { y: i => 120 + i * 40, ease: 'none', scrollTrigger: { trigger: '#plan', start: 'top 60%', end: 'bottom bottom', scrub: true } });
    gsap.fromTo('#heroMedia', { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: 'inset(0px 28px 0px 28px round 36px)', ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'top -55%', scrub: true } });
    gsap.fromTo('.hero-copy', { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top -18%', end: 'top -46%', scrub: true } });
    gsap.to('#heroVideo', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- play video only while it can be seen ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting && !still ? e.target.play().catch(() => {}) : e.target.pause(); }), { threshold: .05 });
  $$('[data-lazy]').forEach(v => io.observe(v));
  new IntersectionObserver(es => { const g = DTMap.gal; if (g && DTMap.active) es[0].isIntersecting ? g.play() : g.stop(); }).observe($('map'));

  function navTheme() {
    $$('[data-nav]').forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 36px', end: 'bottom 36px', onToggle: t => { if (t.isActive) { nav.classList.remove('clear', 'light', 'dark'); nav.classList.add(s.dataset.nav); $$('nav a', nav).forEach(x => x.classList.toggle('now', x.hash === '#' + s.id)); } } }));
  }

  /* ---------- intro ---------- */
  function ready() { io.observe($('heroVideo')); lenis && lenis.start(); }
  function skipIntro() { $('intro').classList.add('done'); nav.classList.remove('pre'); $('heroClip').classList.remove('pre'); T.start(scenes); ready(); }
  function intro() {
    scrollTo(0, 0); lenis && lenis.stop();
    const box = $('intro'), lock = $('lock'), clip = $('heroClip'), mark = lock.querySelector('.lock-mark'), b = lock.querySelector('b'), i = lock.querySelector('i');
    const sb = SplitText.create(b, { type: 'chars' }), si = SplitText.create(i, { type: 'words' });
    const L = lock.getBoundingClientRect(), K = mark.getBoundingClientRect(), N = $('brand').getBoundingClientRect(), u = K.width / 100;
    const shift = vw / 2 - (K.left + K.width / 2);
    const from = [K.left + 50 * u, K.top + 9 * u, K.left + 92 * u, K.top + 88 * u, K.left + 8 * u, K.top + 88 * u], cx = K.left + 50 * u;
    const dawn = DTLogo.build($('dawn'), 'dw'), box0 = { x: cx, y: K.top + 50 * u, w: K.width }, o = { t: 0 };
    const to = [cx, -vh * 1.5, cx + vw * 1.7, vh * 1.08, cx - vw * 1.7, vh * 1.08], c = { p: 0 };
    const setClip = () => { const q = from.map((v, k) => (v + (to[k] - v) * c.p).toFixed(1)); clip.style.clipPath = `polygon(${q[0]}px ${q[1]}px,${q[2]}px ${q[3]}px,${q[4]}px ${q[5]}px)`; };
    const stopRect = () => at($('heroStop'));
    box.style.visibility = 'visible';
    const tl = gsap.timeline({ onComplete: () => { box.classList.add('done'); ready(); } });
    const paint = () => { const x = DTLogo.draw(dawn, o.t, vw, vh, box0); lock.style.transform = `translateX(${shift * (1 - x)}px)`; };
    paint();
    // colours cover the page, then pour into one triangle while the name comes out beside it
    tl.set(sb.chars, { yPercent: 115 }).set(si.words, { yPercent: 130 }).set('#heroTitle .ln>span', { yPercent: 112 }).set('#heroFoot', { opacity: 0, y: 24 })
      .to(o, { t: 3.5, duration: 3.3, ease: 'none', onUpdate: paint }, 0)
      .to(sb.chars, { yPercent: 0, duration: .8, ease: 'expo.out', stagger: .03 }, 2.4)
      .to(si.words, { yPercent: 0, duration: .8, ease: 'expo.out', stagger: .07 }, 2.75)
      .call(() => { mark.style.visibility = 'visible'; $('dawn').style.display = 'none'; gsap.set(lock, { x: 0 }); }, null, 3.32)
      .add('open', 3.95)
      .call(() => { clip.classList.remove('pre'); setClip(); $('heroVideo').play().catch(() => {}); }, null, 'open')
      .to(c, { p: 1, duration: 1.35, ease: 'power3.inOut', onUpdate: setClip, onComplete: () => { clip.style.clipPath = ''; } }, 'open')
      .call(() => box.classList.add('on-dark'), null, 'open+=.52').to(box, { color: '#fff', duration: .3 }, 'open+=.52')
      .to(lock, { x: N.left - L.left, y: N.top - L.top, scale: N.width / L.width, duration: 1.2, ease: 'power3.inOut' }, 'open+=.1')
      .call(() => { const d = at(mark), el = $('traveller'); el.classList.add('sun'); T.start(scenes, { x: d.x, y: d.y - d.w * .1, s: d.w * .17 / 28, r: 0, f: 1 }); requestAnimationFrame(() => el.classList.remove('sun'));  }, null, 'open+=.42')
      .call(() => nav.classList.remove('pre')).set(box, { autoAlpha: 0 })
      .to('#heroTitle .ln>span', { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: .1 }, 'open+=.75')
      .to('#heroFoot', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 'open+=1.1');
    const hurry = () => tl.timeScale(3.5);
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, hurry, { once: true, passive: true }));
  }

  /* ---------- go ---------- */
  $$('[data-tagline]').forEach(e => { e.innerHTML = `<b>${DT.tagline[0]}</b> ${DT.tagline[1]}`; });
  document.title = `Delta Trips | ${DT.tagline.join(' ')}`;
  nav.classList.add('pre'); $('heroClip').classList.add('pre');
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1800))]).then(() => {
    renderPacks(); setMonth(month); DTWays.build(); DTMap.resize(); measure(); navTheme(); reveals();
    ScrollTrigger.addEventListener('refresh', measure); ScrollTrigger.refresh();
    let rw = innerWidth, rh = innerHeight;
    addEventListener('resize', gsap.utils.pipe(() => { clearTimeout(DT._r); DT._r = setTimeout(() => { if (innerWidth === rw && innerWidth <= 860 && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; DTWays.build(); DTMap.resize(); slide(); ScrollTrigger.refresh(); }, 160); }));
    const target = location.hash && location.hash !== '#top' && document.querySelector(location.hash);
    if (still || target) { skipIntro(); if (target) requestAnimationFrame(() => lenis ? lenis.scrollTo(target, { immediate: true, force: true }) : target.scrollIntoView()); }
    else intro();
  });
})();
