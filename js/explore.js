/* Home map: every place the company runs trips to. Zoom, drag or tap; package cards gather around the place you are looking at. */
window.DTExplore = (() => {
  const $ = id => document.getElementById(id), sec = $('map'), pinsEl = $('pins'), box = $('mcards');
  const v = DTMapView($('mapCanvas')), small = () => innerWidth <= 860, clamp = gsap.utils.clamp;
  const xy = id => ({ x: DT_MAP.pts[id][0] * DT_MAP.w, y: DT_MAP.pts[id][1] * DT_MAP.h });
  const [dx, dy] = v.project(77.21, 28.61), me = { x: dx, y: dy, r: 0, f: 1, shape: 'pin' };
  const look = { q: null, t: 0, a: 0 };
  let active = null, shown = new Set(DT.places.map(p => p.id)), trips = () => [], cards = [], still = DT.still;

  const pins = DT.places.map(p => {
    const b = document.createElement('button'); b.className = 'pin'; b.dataset.side = p.id === 'rajasthan' && small() ? 't' : p.side; b.setAttribute('aria-label', 'Zoom to ' + p.name);
    b.innerHTML = `<i></i><span>${p.short || p.name}</span>`; b.onclick = () => select(p.id); pinsEl.append(b); return { p, b, ...xy(p.id) };
  });
  const closeK = () => small() ? .86 : 1.08;

  function home() {
    const nav = small() ? 68 : 84;
    if (small()) { const k = Math.min(v.W * .97 / DT_MAP.w, (v.H - nav - 190) / DT_MAP.h); return { x: DT_MAP.w / 2, y: DT_MAP.h / 2 - 42 / k, k }; }
    const k = Math.min((v.H - nav - 34) / DT_MAP.h, v.W * .62 / DT_MAP.w); return { x: DT_MAP.w / 2 - v.W * .15 / k, y: DT_MAP.h / 2, k };
  }
  v.home = home;
  function resize() {
    const nav = small() ? 68 : 84; v.size(sec.clientWidth, sec.clientHeight); v.eye.x = v.W / 2; v.eye.y = nav + (v.H - nav) / 2; v.min = home().k;
    if (v.busy) return; v.set(active ? { ...xy(active), k: Math.max(v.cam.k, closeK()) } : home()); active && show(active);
  }

  /* ---------- drawing on top of the map ---------- */
  v.layers.push((c) => {
    if (look.q && look.a > 0) { // the line behind the vehicle
      const [x0, y0, x1, y1, x2, y2] = look.q, t = look.t, ax = x0 + (x1 - x0) * t, ay = y0 + (y1 - y0) * t, bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t, p = new Path2D();
      p.moveTo(x0, y0); p.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t); v.curve(p, v.C.line, 1.6, look.a);
    }
    if (active) { // threads from the marker to its cards
      const s = v.toScreen(xy(active).x, xy(active).y); c.strokeStyle = v.C.ink; c.lineWidth = 1;
      for (const k of cards) { c.globalAlpha = k.o.a * .7; c.beginPath(); c.moveTo(s.x, s.y); c.quadraticCurveTo(s.x + k.tx * .55, s.y + k.ty * .1, s.x + k.tx * k.o.a, s.y + k.ty * k.o.a); c.stroke(); }
      c.globalAlpha = 1; v.block.push([s.x - 70, s.y - 110, s.x + 70, s.y + 14]);
    }
    for (const q of pins) { const s = v.toScreen(q.x, q.y); v.block.push([s.x - 60, s.y - 14, s.x + 60, s.y + 14]); }
  });
  v.onPaint = () => {
    for (const q of pins) { const s = v.toScreen(q.x, q.y); q.b.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; }
    if (active) { const s = v.toScreen(xy(active).x, xy(active).y); box.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; }
    sec.classList.toggle('zoomed', v.cam.k > v.min * 1.3); sec.classList.toggle('free', v.cam.k > v.min * 1.03);
  };

  /* ---------- small package cards around the marker ---------- */
  function show(id) {
    const p = DT.place(id), list = trips(id), m = small(), cw = m ? (v.W - 34) / 2 : 262, n = list.length;
    box.innerHTML = `<div class="mtitle"><span class="nat">${p.native}</span><b>${p.short || p.name}</b></div>` + list.map(k => `<a class="mcard" href="${DT.link(k)}" data-trip="${k.id}"><img src="${DT.img(k.place, k.cover, 1)}" alt=""><span><b>${k.name}</b><small>${k.nights} nights</small><em>${DT.inr(k.price)}</em></span></a>`).join('');
    cards = [...box.querySelectorAll('.mcard')].map((el, i) => {
      const h = el.offsetHeight, left = i % 2, row = Math.floor(i / 2);
      const x = m ? (n === 1 ? -cw / 2 : left ? 5 : -cw - 5) : left ? -76 - cw : 76, y = m ? 40 + row * (h + 10) : (left ? 6 : -h + 26) + row * (h + 14) * (left ? 1 : -1);
      el.style.width = cw + 'px'; el.style.left = x + 'px'; el.style.top = y + 'px';
      const o = { a: still ? 1 : 0 }; if (!still) { gsap.fromTo(el, { scale: .4, opacity: 0, x: -x * .7 - cw * .35, y: -y * .7 }, { scale: 1, opacity: 1, x: 0, y: 0, duration: .75, delay: .05 + i * .08, ease: 'back.out(1.5)' }); gsap.to(o, { a: 1, duration: .45, delay: .05 + i * .08, ease: 'power2.out', onUpdate: v.redraw }); }
      return { el, o, tx: m ? x + cw / 2 : left ? x + cw : x, ty: m ? y : y + h / 2 };
    });
    box.hidden = false; v.redraw();
  }
  function setActive(id) {
    if (active === id) return; active = id; cards = []; pins.forEach(q => q.b.classList.toggle('here', q.p.id === id)); sec.classList.toggle('picked', !!id);
    gsap.killTweensOf(v, 'hiA');
    if (id) { v.hi = new Path2D(DT_MAP.st[id]); v.hiId = id; v.hiA = 0; gsap.to(v, { hiA: 1, duration: .5, onUpdate: v.redraw }); } else { box.hidden = true; box.innerHTML = ''; gsap.to(v, { hiA: 0, duration: .3, onUpdate: v.redraw }); }
  }

  /* ---------- pick a place: the marker becomes a vehicle and travels there ---------- */
  function select(id, quick) {
    const p = DT.place(id), to = xy(id), from = { x: me.x, y: me.y };
    if (active === id && v.cam.k >= closeK() * .9) return;
    setActive(null); pins.forEach(q => q.b.classList.toggle('here', q.p.id === id)); sec.classList.add('picked');
    const vx = to.x - from.x, vy = to.y - from.y, d = Math.hypot(vx, vy);
    if (d < 4 || quick || still) { me.x = to.x; me.y = to.y; me.shape = 'pin'; v.fly({ ...to, k: closeK() }, still ? .01 : .9, { done: () => { setActive(id); show(id); } }); return; }
    const bend = Math.min(260, d * .22), cx = (from.x + to.x) / 2 + vy / d * bend * Math.sign(vx || 1), cy = (from.y + to.y) / 2 - Math.abs(vx) / d * bend;
    look.q = [from.x, from.y, cx, cy, to.x, to.y]; look.t = 0; look.a = 1; me.shape = p.by === 'bus' ? 'car' : p.by; gsap.killTweensOf(look);
    v.fly({ ...to, k: closeK() }, 1.25 + Math.min(.7, d / 2600), {
      dip: v.cam.k > v.min * 1.6 ? Math.min(.6, d / DT_MAP.h * 1.2) : 0,
      step(t) {
        const u = 1 - t; me.x = u * u * from.x + 2 * u * t * cx + t * t * to.x; me.y = u * u * from.y + 2 * u * t * cy + t * t * to.y; look.t = t;
        const ax = u * (cx - from.x) + t * (to.x - cx), ay = u * (cy - from.y) + t * (to.y - cy);
        if (p.by === 'plane') { me.r = Math.atan2(ay, ax) * 57.3; me.f = 1; } else { me.f = ax < 0 ? -1 : 1; me.r = clamp(-20, 20, Math.atan2(ay, Math.abs(ax)) * 57.3) * me.f; }
        if (t > .93) { me.shape = 'pin'; me.r = 0; me.f = 1; }
      },
      done() { me.x = to.x; me.y = to.y; me.shape = 'pin'; me.r = 0; me.f = 1; setActive(id); show(id); gsap.to(look, { a: 0, duration: .5, onUpdate: v.redraw }); },
    });
  }
  function clear() { setActive(null); sec.classList.remove('picked'); look.a = 0; me.shape = 'pin'; me.r = 0; me.f = 1; }
  function whole() { clear(); v.fly(home(), still ? .01 : 1.1, { ease: 'power3.inOut' }); }

  // looking around by hand: zoom out to let go of a place, zoom in on one to open it
  v.onUser = () => { if (me.shape !== 'pin') { me.shape = 'pin'; me.r = 0; me.f = 1; look.a = 0; } hint(); };
  v.onMove = () => {
    const k = v.cam.k, need = closeK() * .62;
    if (k < need) { if (active || sec.classList.contains('picked')) clear(); return; }
    let best = null, bd = Math.min(v.W, v.H) * .36;
    for (const q of pins) { if (!shown.has(q.p.id)) continue; const s = v.toScreen(q.x, q.y), d = Math.hypot(s.x - v.eye.x, s.y - v.eye.y) * (q.p.id === active ? .55 : 1); if (d < bd) { bd = d; best = q; } }
    if (best && best.p.id !== active) { me.x = best.x; me.y = best.y; setActive(best.p.id); show(best.p.id); }
    else if (!best && active) { const s = v.toScreen(xy(active).x, xy(active).y); if (s.x < -60 || s.y < 0 || s.x > v.W + 60 || s.y > v.H + 60) clear(); }
  };
  let hinted = false; function hint() { if (!hinted) { hinted = true; $('mapHint').classList.add('off'); } }
  $('zIn').onclick = () => { v.zoomBy(1.8); hint(); }; $('zOut').onclick = () => { v.zoomBy(1 / 1.8); hint(); }; $('zAll').onclick = whole;
  addEventListener('keydown', e => { if (e.key === 'Escape' && active && !document.querySelector('.sel.open,.find.open')) whole(); });
  v.gestures(sec);

  // show only the places that match a search, and frame them
  function filter(ids, tripsFor, move) {
    shown = new Set(ids); trips = tripsFor; pins.forEach(q => q.b.classList.toggle('off', !shown.has(q.p.id)));
    if (!move) { if (active) { shown.has(active) ? show(active) : whole(); } return; }
    if (ids.length === 1) select(ids[0]);
    else { clear(); const all = ids.length === pins.length || !ids.length, h = home(); if (all) v.fly(h, still ? .01 : 1);
      else { const f = v.fit(ids.map(i => [xy(i).x, xy(i).y]), v.W * (small() ? .62 : .5), v.H * .5, closeK() * .55); if (!small()) f.x -= v.W * .1 / f.k; f.k = Math.max(f.k, v.min); v.fly(f, still ? .01 : 1.1); } }
  }
  new IntersectionObserver(es => { v.shown = es[0].isIntersecting; if (v.shown) v.redraw(); }).observe(sec);

  return { v, sec, select, whole, resize, filter, get active() { return active; },
    target(top) { const s = v.toScreen(me.x, me.y), q = small() ? .8 : 1; return me.shape === 'pin' ? { x: s.x, y: s.y + top - 33 * q, s: q, r: 0, f: 1, shape: 'pin' } : { x: s.x, y: s.y + top - 8, s: .95 * q, r: me.r, f: me.f, shape: me.shape }; } };
})();
