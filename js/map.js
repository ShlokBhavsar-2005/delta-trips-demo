/* India map. Vector outlines drawn to a canvas: sharp borders at any zoom, and cheap to animate. */
window.DTMap = (() => {
  const M = DT_MAP, $ = id => document.getElementById(id);
  const sec = $('map'), world = $('world'), pinsEl = $('pins'), panel = $('place');
  const small = () => innerWidth <= 860;
  const px = id => ({ x: M.pts[id][0] * M.w, y: M.pts[id][1] * M.h });
  const cv = $('mapCanvas'), cx2 = cv.getContext('2d'), land = new Path2D(M.land), inner = new Path2D(M.inner), outer = new Path2D(M.outer);
  const look = { hi: 0, state: null, trail: 0, t: 0, q: null }; // highlighted state and the route line
  let dpr = 1;

  // camera: map point (fx,fy) sits at screen point (sx,sy) at zoom k
  const cam = { fx: 0, fy: 0, sx: 0, sy: 0, k: .3 };
  const delhi = { x: .345 * M.w, y: .287 * M.h };
  const me = { x: delhi.x, y: delhi.y, r: 0, f: 1, shape: 'pin', flying: false };
  let active = null, tl = null, gal = null, W = 0, H = 0;

  const pins = DT.places.map(p => {
    const b = document.createElement('button');
    b.className = 'pin'; b.dataset.side = small() && p.id === 'rajasthan' ? 'b' : p.side; b.setAttribute('aria-label', 'Zoom to ' + p.name);
    b.innerHTML = `<i></i><span>${p.short || p.name}</span>`;
    b.onclick = () => select(p.id); pinsEl.append(b);
    const li = document.createElement('li'); li.innerHTML = `<button><span>${p.name}</span></button>`; $('placeList').append(li);
    const l = li.firstChild; l.onclick = () => select(p.id);
    const hot = v => () => { b.classList.toggle('hot', v); l.classList.toggle('hot', v); };
    l.onmouseenter = b.onmouseenter = hot(true); l.onmouseleave = b.onmouseleave = hot(false);
    return { p, b, ...px(p.id) };
  });

  function overview() {
    const nav = 84;
    if (small()) { const k = Math.min(innerWidth * .97 / M.w, (H - nav - 150) / M.h); return { fx: M.w / 2, fy: M.h / 2, sx: W / 2, sy: 150 + (H - 160) / 2, k }; }
    const k = Math.min((H - nav - 24) / M.h, W * .62 / M.w); return { fx: M.w / 2, fy: M.h / 2, sx: W * .66, sy: nav + (H - nav) / 2, k };
  }
  function closeup(p) {
    const q = px(p.id), k0 = overview().k;
    if (small()) return { fx: q.x, fy: q.y, sx: W / 2, sy: 64 + (innerHeight * .46 - 64) * .56, k: Math.max(.42, p.k * .56) };
    const l = panel.querySelector('.place-l').getBoundingClientRect(), r = panel.querySelector('.place-r').getBoundingClientRect();
    return { fx: q.x, fy: q.y, sx: (l.right + r.left) / 2 || W / 2, sy: H * .53, k: gsap.utils.clamp(p.k, 1.35, k0 * 2.5) };
  }
  const toScreen = (x, y) => ({ x: cam.sx + (x - cam.fx) * cam.k, y: cam.sy + (y - cam.fy) * cam.k });
  function paint() {
    const k = cam.k * dpr, c = cx2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, (cam.sx - cam.fx * cam.k) * dpr, (cam.sy - cam.fy * cam.k) * dpr);
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = '#fff'; c.fill(land);
    if (look.state && look.hi > 0) { c.globalAlpha = look.hi; c.fillStyle = '#FFE3D6'; c.fill(look.state); c.globalAlpha = 1; }
    c.strokeStyle = '#A99BB4'; c.lineWidth = .9 / cam.k; c.stroke(inner);
    c.strokeStyle = '#211630'; c.lineWidth = 1.3 / cam.k; c.stroke(outer);
    if (look.q && look.trail > 0) {
      const [x0, y0, x1, y1, x2, y2] = look.q, t = look.t; // first t of the curve
      c.globalAlpha = look.trail; c.strokeStyle = '#D9145A'; c.lineWidth = 1.6 / cam.k; c.beginPath(); c.moveTo(x0, y0);
      const ax = x0 + (x1 - x0) * t, ay = y0 + (y1 - y0) * t, bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t;
      c.quadraticCurveTo(ax, ay, ax + (bx - ax) * t, ay + (by - ay) * t); c.stroke(); c.globalAlpha = 1;
    }
  }
  function apply() {
    paint();
    for (const q of pins) { const s = toScreen(q.x, q.y); q.b.style.transform = `translate(${s.x}px,${s.y}px)`; }
  }
  function measure() { W = sec.clientWidth; H = small() ? innerHeight : sec.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr);
    cv.style.height = H + 'px'; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function resize() { measure(); if (tl && tl.isActive()) return; Object.assign(cam, active ? closeup(DT.place(active)) : overview()); apply(); }

  function fill(p) {
    $('board').innerHTML = `<span class="nat">${p.native}</span><span class="en">${p.short || p.name}</span><small>${p.alt} above sea level</small>`;
    $('pBlurb').textContent = p.blurb;
    $('pFacts').innerHTML = `<div><dt>Getting there</dt><dd>${p.reach}</dd></div><div><dt>Best time</dt><dd>${DT.range(p.best)}</dd></div>`;
    $('pPk').innerHTML = DT.packages.filter(k => k.place === p.id).map(k => `<button class="pk" data-pack="${k.id}"><b>${k.name}</b><span>${k.nights} nights. ${k.line}</span><em>${DT.inr(k.price)}</em></button>`).join('');
    const s = p.caps.map((c, i) => ({ src: DT.img(p.id, i + 1), cap: c }));
    if (p.video) s.unshift({ video: `assets/video/${p.id}.mp4`, poster: `assets/video/${p.id}.webp`, cap: p.video });
    gal && gal.stop(); gal = DTGallery($('pGal'), s);
  }

  function select(id) {
    if (id === active) return;
    const p = DT.place(id), from = { x: me.x, y: me.y }, to = px(id), was = active; active = id;
    tl && tl.kill(); measure();
    sec.classList.add('zoomed'); panel.hidden = false; panel.classList.remove('show'); gsap.killTweensOf(look); look.hi = 0;
    pins.forEach(q => q.b.classList.toggle('here', q.p.id === id));
    if (!small()) scrollToMap();
    const a = { ...cam }, b = closeup(p);
    // curved route from here to there
    const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1, bend = Math.min(260, d * .22) * (dx > 0 ? -1 : 1);
    const cx = (from.x + to.x) / 2 - dy / d * bend * -1, cy = (from.y + to.y) / 2 + dx / d * bend * (dx > 0 ? 1 : 1) * Math.sign(bend) * (bend < 0 ? 1 : -1);
    look.q = [from.x, from.y, cx, cy, to.x, to.y]; look.t = 0; look.trail = 1;
    me.shape = p.by; me.flying = true;
    const dip = was ? Math.min(.55, d / M.h * 1.1) : 0, o = { t: 0 };
    tl = gsap.timeline({ onComplete: () => { me.flying = false; } });
    tl.to(o, { t: 1, duration: DT.still ? 0 : 1.25 + Math.min(.7, d / 2600), ease: 'power2.inOut', onUpdate() {
        const t = o.t, u = 1 - t;
        me.x = u * u * from.x + 2 * u * t * cx + t * t * to.x; me.y = u * u * from.y + 2 * u * t * cy + t * t * to.y;
        const vx = u * (cx - from.x) + t * (to.x - cx), vy = u * (cy - from.y) + t * (to.y - cy);
        if (p.by === 'plane') { me.r = Math.atan2(vy, vx) * 57.3; me.f = 1; }
        else { me.f = vx < 0 ? -1 : 1; me.r = gsap.utils.clamp(-22, 22, Math.atan2(vy, Math.abs(vx)) * 57.3) * me.f; }
        for (const k of ['fx', 'fy', 'sx', 'sy']) cam[k] = a[k] + (b[k] - a[k]) * t;
        cam.k = a.k * Math.pow(b.k / a.k, t) * (1 - dip * Math.sin(Math.PI * t));
        look.t = t; apply();
      } })
      .call(() => { look.state = new Path2D(M.st[id]); me.shape = 'pin'; me.r = 0; me.f = 1; }, null, '-=.12')
      .call(() => { fill(p); void panel.offsetWidth; panel.classList.add('show'); if (small()) ScrollTrigger.refresh(); }) // after landing, so media loading never interrupts the flight
      .to(look, { hi: 1, trail: 0, duration: .6, ease: 'none', onUpdate: paint }, '-=.1');
  }
  function back() {
    if (!active) return; active = null; tl && tl.kill();
    panel.classList.remove('show'); gsap.killTweensOf(look); look.hi = look.trail = 0; sec.classList.remove('zoomed');
    me.shape = 'pin'; me.r = 0; me.f = 1; me.flying = false; gal && gal.stop();
    const b = overview();
    tl = gsap.timeline().to(cam, { ...b, duration: DT.still ? 0 : 1.2, ease: 'power3.inOut', onUpdate: apply }).call(() => { panel.hidden = true; if (small()) ScrollTrigger.refresh(); }, null, small() ? 0 : .35);
  }
  function scrollToMap() { DT.scrollTo(sec); }
  const step = d => { const i = DT.places.findIndex(p => p.id === active); select(DT.places[(i + d + DT.places.length) % DT.places.length].id); if (small()) scrollToMap(); };
  $('mapBack').onclick = () => { back(); scrollToMap(); }; $('pPrev').onclick = () => step(-1); $('pNext').onclick = () => step(1);
  addEventListener('keydown', e => { if (e.key === 'Escape' && active && !document.querySelector('dialog[open]')) back(); });

  return {
    select, back, resize, sec, world, scrollToMap, me,
    get active() { return active; },
    get gal() { return gal; },
    // where the traveller should be, in viewport pixels
    target(top) { const s = toScreen(me.x, me.y); const s0 = small() ? .8 : 1; return me.shape === 'pin' ? { x: s.x, y: s.y + top - 33 * s0, s: s0, r: 0, f: 1 } : { x: s.x, y: s.y + top - 8, s: .95 * s0, r: me.r, f: me.f }; },
  };
})();
