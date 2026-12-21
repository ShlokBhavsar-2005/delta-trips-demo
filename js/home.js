/* Home page: search, map, trip cards, enquiry and the opening logo animation. */
(() => {
  const { $, $$, still, lenis, at } = DTC, T = DTTraveller, clamp = gsap.utils.clamp, X = DTExplore;
  const kinds = [['', 'Anything'], ['Mountains', 'Mountains'], ['Coast', 'Beaches'], ['Heritage', 'Heritage'], ['Forest', 'Forests']];

  /* ---------- one filter drives the search, the map and the cards ---------- */
  const F = { place: '', type: '', month: '', sort: '' }; let all = false;
  DT.link = p => `trip.html?p=${p.id}${F.month ? '&m=' + F.month : ''}`;
  const fits = (p, skip) => (skip === 'place' || !F.place || p.place === F.place) && (!F.type || p.type === F.type) && (!F.month || DT.place(p.place).best.includes(+F.month));
  function apply(move) {
    const on = DT.packages.filter(p => fits(p)), ids = DT.places.filter(p => on.some(k => k.place === p.id)).map(p => p.id);
    $$('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === F.type)); $$('[data-place]').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === F.place));
    for (const s of ['hMonth', 'cMonth']) { $(s).value = F.month; $(s).dtSync(); }
    const bits = [F.place && [DT.place(F.place).name, 'place'], F.type && [kinds.find(k => k[0] === F.type)[1], 'type'], F.month && [DT.months[F.month - 1], 'month']].filter(Boolean);
    $('mapFilters').innerHTML = bits.map(([t, k]) => `<button data-off="${k}" aria-label="Remove ${t}">${t}<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button>`).join('');
    $('mapCount').textContent = !on.length ? 'No trips match. Remove a filter to see more.' : bits.length ? `${on.length} ${on.length === 1 ? 'trip' : 'trips'} in ${ids.length} ${ids.length === 1 ? 'place' : 'places'}` : '20 trips in 10 places. Tap one, or zoom in and look around.';
    X.filter(ids, id => on.filter(p => p.place === id), move); slide(); render(on);
  }
  function render(l) {
    if (F.sort) l = [...l].sort((a, b) => a[F.sort] - b[F.sort] || a.price - b.price);
    const total = l.length; if (!all) l = l.slice(0, innerWidth <= 860 ? 6 : 9);
    $('count').textContent = total ? `Showing ${l.length} of ${total}` : ''; $('more').hidden = l.length === total; $('more').textContent = `Show all ${total} trips`;
    $('grid').innerHTML = l.map(DTC.card).join('') || '<p class="none">Nothing runs with those filters. Try another month or place.</p>'; ScrollTrigger.refresh();
  }
  const slide = () => { const b = $('chips').querySelector('[aria-pressed=true]'), i = $('chips').firstChild; i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; };
  const chips = kinds.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${!k}">${n}</button>`).join('');
  $('kinds').innerHTML = chips; $('chips').innerHTML = '<i></i>' + chips.replace('Anything', 'All');
  $('tabs').innerHTML = `<button type="button" data-place="" aria-pressed="true"><span class="all">All</span>Everywhere</button>` + DT.places.map(p => `<button type="button" data-place="${p.id}" aria-pressed="false"><img src="${DT.img(p.id, 1, 1)}" alt="" loading="lazy">${p.short || p.name}</button>`).join('');
  const months = `<option value="">Any month</option>` + DT.months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  $('hMonth').innerHTML = months; $('cMonth').innerHTML = months;
  DTSelect($('hMonth'), 'When'); DTSelect($('cMonth'), 'Month'); DTSelect($('sort'), 'Sort trips');

  $('kinds').onclick = e => { const b = e.target.closest('[data-kind]'); if (b) { F.type = b.dataset.kind; all = false; apply(); } };
  $('chips').onclick = $('kinds').onclick;
  $('tabs').onclick = e => { const b = e.target.closest('[data-place]'); if (b) { F.place = b.dataset.place; all = false; words(); apply(); } };
  $('mapFilters').onclick = e => { const b = e.target.closest('[data-off]'); if (b) { F[b.dataset.off] = ''; words(); apply(true); } };
  $('hMonth').onchange = e => { F.month = e.target.value; apply(); }; $('cMonth').onchange = e => { F.month = e.target.value; all = false; apply(); };
  $('sort').onchange = e => { F.sort = e.target.value; apply(); }; $('more').onclick = () => { all = true; apply(); };

  /* ---------- search box: type, or open it like a dropdown ---------- */
  const box = $('find'), inp = $('q'), list = $('qList'); let hot = -1, items = [];
  const low = s => s.toLowerCase(), words = () => { inp.value = F.place ? DT.place(F.place).name : ''; };
  // every stop on every trip is searchable, so "Udaipur" finds Rajasthan
  const stops = {}; for (const p of DT.packages) for (const d of DTJ.trips[p.id].days) for (const g of [...d.go.map(g => g.split(' ')[2]), d.at]) if (g !== DTJ.trips[p.id].from && DTJ.places[g][3] !== 'city') (stops[DTJ.places[g][2]] ||= new Set()).add(p.place);
  function suggest() {
    const q = low(inp.value.trim()), chosen = F.place && q === low(DT.place(F.place).name), s = chosen ? '' : q, out = [];
    DT.places.forEach(p => { if (!s || low(p.name).includes(s) || p.native.includes(s)) out.push({ t: p.name, s: `${DT.packages.filter(k => k.place === p.id).length} trips`, img: DT.img(p.id, 1, 1), go: () => pick(p.id) }); });
    if (s) { for (const n in stops) if (low(n).includes(s) && !out.some(o => low(o.t) === low(n))) stops[n].forEach(id => out.push({ t: n, s: 'in ' + (DT.place(id).short || DT.place(id).name), img: DT.img(id, 2, 1), go: () => pick(id) }));
      DT.packages.forEach(k => { if (low(k.name + ' ' + k.line).includes(s)) out.push({ t: k.name, s: `${k.nights} nights`, img: DT.img(k.place, k.cover, 1), go: () => { location.href = DT.link(k); } }); }); }
    items = out; hot = s && out.length ? 0 : -1;
    list.innerHTML = out.map((o, i) => `<li role="option" id="q${i}" style="--i:${Math.min(i, 9)}" aria-selected="${i === hot}"><img src="${o.img}" alt=""><b>${o.t}</b><span>${o.s}</span></li>`).join('') || '<li class="empty">No place by that name yet</li>';
  }
  const open = v => { if (v && !box.classList.contains('open')) suggest(); box.classList.toggle('open', v); inp.setAttribute('aria-expanded', v); };
  function pick(id) { F.place = id; all = false; words(); open(false); inp.blur(); apply(); go(); }
  function go() { open(false); DTC.scrollTo(X.sec); apply(true); }
  const mark = i => { hot = (i + items.length) % items.length; [...list.children].forEach((l, j) => l.setAttribute('aria-selected', j === hot)); list.children[hot].scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', 'q' + hot); };
  inp.onfocus = () => { open(true); inp.select(); }; inp.oninput = () => { F.place = ''; open(true); suggest(); };
  $('qOpen').onmousedown = e => { e.preventDefault(); box.classList.contains('open') ? open(false) : (inp.focus(), open(true)); };
  list.onmousedown = e => e.preventDefault(); list.onclick = e => { const i = [...list.children].indexOf(e.target.closest('li')); items[i] && items[i].go(); };
  inp.onblur = () => setTimeout(() => open(false), 120);
  inp.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(true); items.length && mark(hot + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Escape') { e.stopPropagation(); open(false); } else if (e.key === 'Enter') { e.preventDefault(); items[hot] ? items[hot].go() : go(); } };
  $('hGo').onclick = go;

  DTC.dawn(); DTC.form([{ id: 'fPlace', label: 'Where to', options: [['', 'Not sure yet'], ...DT.places.map(p => [p.id, p.name])] }, { id: 'fMonth', label: 'Month', options: [['', 'Flexible'], ...DT.months.map(m => [m, m])] }]);

  /* ---------- where the traveller goes ---------- */
  const secs = {}, nav = $('nav'); let vh = innerHeight, vw = innerWidth;
  const measure = () => { vh = innerHeight; vw = document.documentElement.clientWidth; for (const id of ['hero', 'map', 'packages', 'plan']) { const r = $(id).getBoundingClientRect(); secs[id] = { t: r.top + scrollY, h: r.height, b: r.bottom + scrollY }; } };
  function scenes() {
    const y = scrollY, S = secs; let s;
    if (y < S.map.t - vh * .55) { const a = at($('heroStop')); s = { name: 'hero', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1 }; }
    else if (y < S.map.b - vh * .4) s = { name: 'map', ...X.target(S.map.t - y), glide: .9 };
    else if (y < S.plan.t - vh * .5) s = DTC.dock(); else s = DTC.sun();
    return DTC.settle(s);
  }
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && !still ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .05 });

  /* ---------- intro: on the first visit and on every refresh ---------- */
  function ready() { io.observe($('heroVideo')); lenis && lenis.start(); }
  function skipIntro() { document.documentElement.classList.remove('intro-on', 'intro-run'); $('intro').classList.add('done'); nav.classList.remove('pre'); $('heroClip').classList.remove('pre'); T.start(scenes); ready(); }
  function intro() {
    scrollTo(0, 0); lenis && lenis.stop();
    const box = $('intro'), lock = $('lock'), clip = $('heroClip'), mark = lock.querySelector('.lock-mark'), b = lock.querySelector('b'), i = lock.querySelector('i');
    const sb = SplitText.create(b, { type: 'chars' }), si = SplitText.create(i, { type: 'words' });
    const L = lock.getBoundingClientRect(), K = mark.getBoundingClientRect(), N = $('brand').getBoundingClientRect(), u = K.width / 100, shift = vw / 2 - (K.left + K.width / 2);
    const from = [K.left + 50 * u, K.top + 9 * u, K.left + 92 * u, K.top + 88 * u, K.left + 8 * u, K.top + 88 * u], cx = K.left + 50 * u;
    const dawn = DTLogo.build($('dawn'), 'dw', document.documentElement.dataset.theme === 'dark'), box0 = { x: cx, y: K.top + 50 * u, w: K.width }, o = { t: 0 };
    const to = [cx, -vh * 1.5, cx + vw * 1.7, vh * 1.08, cx - vw * 1.7, vh * 1.08], c = { p: 0 };
    const setClip = () => { const q = from.map((v, k) => (v + (to[k] - v) * c.p).toFixed(1)); clip.style.clipPath = `polygon(${q[0]}px ${q[1]}px,${q[2]}px ${q[3]}px,${q[4]}px ${q[5]}px)`; };
    box.style.visibility = 'visible'; box.style.background = 'var(--bg)'; document.documentElement.classList.remove('intro-on');
    const tl = gsap.timeline({ onComplete: () => { box.classList.add('done'); document.documentElement.classList.remove('intro-run'); ready(); ScrollTrigger.refresh(); } });
    const paint = () => { const x = DTLogo.draw(dawn, o.t, vw, vh, box0); lock.style.transform = `translateX(${shift * (1 - x)}px)`; }; paint();
    // colours cover the page, then pour into one triangle while the name comes out beside it
    tl.set(sb.chars, { yPercent: 115 }).set(si.words, { yPercent: 130 }).set('#heroTitle .ln>span', { yPercent: 112 }).set('#heroFoot', { opacity: 0, y: 24 })
      .to(o, { t: 3.5, duration: 3.3, ease: 'none', onUpdate: paint }, 0)
      .to(sb.chars, { yPercent: 0, duration: .8, ease: 'expo.out', stagger: .03 }, 2.4)
      .to(si.words, { yPercent: 0, duration: .8, ease: 'expo.out', stagger: .07 }, 2.75)
      .call(() => { mark.style.visibility = 'visible'; $('dawn').style.display = 'none'; gsap.set(lock, { x: 0 }); }, null, 3.32)
      .add('open', 3.95)
      .call(() => { box.style.background = 'none'; clip.classList.remove('pre'); setClip(); $('heroVideo').play().catch(() => {}); }, null, 'open')
      .to(c, { p: 1, duration: 1.35, ease: 'power3.inOut', onUpdate: setClip, onComplete: () => { clip.style.clipPath = ''; } }, 'open')
      .call(() => box.classList.add('on-dark'), null, 'open+=.52').to(box, { color: '#fff', duration: .3 }, 'open+=.52')
      .to(lock, { x: N.left - L.left, y: N.top - L.top, scale: N.width / L.width, duration: 1.2, ease: 'power3.inOut' }, 'open+=.1')
      .call(() => { const d = at(mark), el = $('traveller'); el.classList.add('sun'); T.start(scenes, { x: d.x, y: d.y - d.w * .1, s: d.w * .17 / 28, r: 0, f: 1 }); requestAnimationFrame(() => el.classList.remove('sun')); }, null, 'open+=.42')
      .call(() => nav.classList.remove('pre')).set(box, { autoAlpha: 0 })
      .to('#heroTitle .ln>span', { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: .1 }, 'open+=.75')
      .to('#heroFoot', { opacity: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' }, 'open+=1.1');
    const hurry = () => tl.timeScale(3.5); ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, hurry, { once: true, passive: true }));
  }

  /* ---------- back goes up one part of the page, home goes to the top; the top is the root, so nothing to go back to there ---------- */
  const order = ['hero', 'map', 'packages', 'plan'];
  const where = () => order.reduce((n, id, i) => scrollY > secs[id].t - vh * .4 ? i : n, 0);
  const ways = () => { if (secs.hero) { const n = where(); $('ways').classList.toggle('on', n > 0); $('goHome').hidden = !n; } };
  addEventListener('scroll', ways, { passive: true });
  $('goHome').href = '#top'; $('goBack').onclick = () => { const n = where(); if (n) DTC.scrollTo(n === 1 ? 0 : $(order[n - 1])); };

  /* ---------- go ---------- */
  let mem = {}; try { mem = JSON.parse(sessionStorage.dt || '{}'); } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.dt = JSON.stringify({ seen: 1, y: scrollY, F, all }); } catch {} });
  const nt = performance.getEntriesByType('navigation')[0], back = nt && nt.type === 'back_forward' && mem.F;
  if (back) { Object.assign(F, mem.F); all = mem.all; words(); }
  const play = document.documentElement.classList.contains('intro-on'); if (play) { nav.classList.add('pre'); $('heroClip').classList.add('pre'); }
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1800))]).then(() => {
    X.resize(); apply(); measure(); DTC.navTheme(); DTC.reveals();
    if (!still) { gsap.fromTo('.hero-copy', { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top -24%', end: 'top -52%', scrub: true } }); gsap.to('#heroVideo', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.fromTo('#heroMedia', { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: 'inset(0px 28px 0px 28px round 36px)', ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'top -55%', scrub: true } }); }
    ScrollTrigger.addEventListener('refresh', () => { measure(); ways(); }); ScrollTrigger.refresh();
    let rw = innerWidth, rh = innerHeight, rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth === rw && innerWidth <= 860 && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; X.resize(); slide(); ScrollTrigger.refresh(); }, 160); });
    const target = location.hash && location.hash !== '#top' && document.querySelector(location.hash);
    if (!play) { skipIntro(); const y = back ? mem.y : target; if (y) requestAnimationFrame(() => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : typeof y === 'number' ? scrollTo(0, y) : y.scrollIntoView()); }
    else intro();
  });
})();
