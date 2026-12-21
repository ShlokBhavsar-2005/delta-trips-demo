/* The map engine shared by both pages: draws India on a canvas and handles zooming, dragging and pinching. */
window.DTMapView = (() => {
  const M = DT_MAP, G = DT_GEO, P = s => new Path2D(s);
  const land = P(M.land), far = P(M.far), lakes = P(G.lakes);
  /* Long outlines are cut into short pieces, so a close-up never strokes the whole country: stroking all of it at high zoom could stall a laptop's graphics card. */
  const cut = s => { const out = [], T = s.match(/[A-Za-z]|-?\d*\.?\d+/g), step = { M: 2, L: 2, Q: 4, C: 6, H: 1, V: 1 }; let i = 0, c = 'M', x = 0, y = 0, sx = 0, sy = 0, q = null, n = 0, rel = false;
    const open = () => { q = { p: new Path2D(), b: [x, y, x, y] }; q.p.moveTo(x, y); out.push(q); n = 0; }, grow = (a, b) => { const o = q.b; if (a < o[0]) o[0] = a; if (b < o[1]) o[1] = b; if (a > o[2]) o[2] = a; if (b > o[3]) o[3] = b; };
    while (i < T.length) { if (/[A-Za-z]/.test(T[i])) { rel = T[i] > 'Z'; c = T[i++].toUpperCase(); } if (c === 'Z') { if (q) { q.p.lineTo(sx, sy); grow(sx, sy); } x = sx; y = sy; q = null; c = 'L'; continue; }
      const a = []; for (let k = 0; k < step[c]; k++) a.push(+T[i++] + (rel ? c === 'V' || (c !== 'H' && k % 2) ? y : x : 0)); if (c === 'M') { x = sx = a[0]; y = sy = a[1]; open(); c = 'L'; continue; } if (!q || n++ > 60) open();
      if (c === 'H') a.push(y); else if (c === 'V') a.unshift(x); if (a.length === 2) q.p.lineTo(a[0], a[1]); else if (a.length === 4) q.p.quadraticCurveTo(...a); else q.p.bezierCurveTo(...a); for (let k = 0; k < a.length; k += 2) grow(a[k], a[k + 1]); x = a[a.length - 2]; y = a[a.length - 1]; }
    return out; };
  const landBits = cut(M.land), innerBits = cut(M.inner), riverBits = cut(G.rivers);
  const C = {}, tint = () => Object.assign(C, document.documentElement.dataset.theme === 'dark'
    ? { ink: '#EADFEA', land: '#221733', hi: '#4A2140', river: '#33566B', lake: '#274659', inner: '#5B4A6E', town: '#A698B3', halo: '#150D20', line: '#F2417E' }
    : { ink: '#211630', land: '#fff', hi: '#FFEADF', river: '#BBD9E4', lake: '#D6E9F0', inner: '#A99BB4', town: '#8D8199', halo: '#fff', line: '#D9145A' });
  tint();
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { x = clamp(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };
  // same projection the outlines were drawn with
  const R = Math.PI / 180, project = (lon, lat) => [(lon * 111319.49079 - 7513980) / 3395330 * 2644 - 24, (4521389 - Math.log(Math.tan((90 + lat) * R / 2)) * 6378137) / 3852248 * 3000 - 27];

  /* Zoomed in, a far more detailed outline takes over: whole states as shapes, borders in short pieces, and only what is on screen gets drawn. */
  let fine = null, asked = false; const waiting = [];
  function wantFine() {
    if (asked) return; asked = true; const s = document.createElement('script'); s.src = 'js/map-fine.js';
    s.onload = () => {
      const F = DT_FINE, A = F.a.map(a => { const o = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { o[i] = (x += a[i]) / 20; o[i + 1] = (y += a[i + 1]) / 20; } return o; });
      const inside = new Set(F.in), bits = { edge: [], inner: [] }, box = () => [1e9, 1e9, -1e9, -1e9], grow = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
      A.forEach((a, i) => { for (let j = 0; j < a.length - 2; j += 240) { const p = new Path2D(), b = box(), e = Math.min(a.length, j + 242); for (let q = j; q < e; q += 2) { q === j ? p.moveTo(a[q], a[q + 1]) : p.lineTo(a[q], a[q + 1]); grow(b, a[q], a[q + 1]); } bits[inside.has(i) ? 'inner' : 'edge'].push({ p, b }); } });
      const states = F.s.map(ps => { const p = new Path2D(), b = box(); for (const poly of ps) for (const r of poly) { let on = false; for (const i of r) { const a = A[i < 0 ? ~i : i], l = a.length; for (let q = 0; q < l; q += 2) { const z = i < 0 ? l - 2 - q : q; on ? p.lineTo(a[z], a[z + 1]) : p.moveTo(a[z], a[z + 1]); on = true; grow(b, a[z], a[z + 1]); } } p.closePath(); } return { p, b }; });
      fine = { ...bits, states, hi: F.hi }; waiting.forEach(f => f());
    };
    document.head.append(s);
  }

  // small line drawings that sit beside a stop
  const art = {
    city: ['M-30 0V-26H-14V0ZM4 0V-32H20V0ZM20 0V-18H32V0ZM-14 0V-46H4V0Z', 'M-25-20h6M-25-13h6M-9-39h8M-9-31h8M-9-23h8M-9-15h8M9-26h6M9-18h6M-40 0H42'],
    fort: ['M-12-18V-38H12V-18ZM-18 0V-20H18V0ZM-38 0V-31H-18V0ZM18 0V-31H38V0Z', 'M-38-31v-4h4v4M-30-31v-4h4v4M-22-31v-4h4v4M18-31v-4h4v4M26-31v-4h4v4M34-31v-4h4v4M-12-38Q0-55 12-38M0-46v-9M-5 0V-8A5 5 0 0 1 5-8V0M-30-20v7M30-20v7M-6-32v7M6-32v7M-46 0H46'],
    temple: ['M14 0V-11H32V0ZM-12-14C-12-34-6-46 0-54 6-46 12-34 12-14ZM-14 0V-14H14V0Z', 'M0-54v-10M0-64l9 3-9 3M-11-24H11M-8-35H8M-4-45H4M-5 0V-9H5V0M15-11l8-11 8 11M-24 0H40'],
    gompa: ['M-14-34L-12-47H12L14-34ZM-22-18L-19-34H19L22-18ZM-30 0L-26-18H26L30 0Z', 'M-16-47H16M-18-12v6M-9-12v6M0-12v6M9-12v6M18-12v6M-12-29v6M-4-29v6M4-29v6M12-29v6M0-47v-8M-40 0H40'],
    peak: ['M8 0L24-34 46 0ZM-44 0L-12-50 22 0Z', 'M-22-34l6 6 5-7 6 7 5-6M-6-22L6-4M-12-26L-2-10M17-20l6 5 6-6M-52 0H52'],
    pine: ['M-20 0L-9 0-14.500 0Z', 'M-15 0V-44M-15-42l-5 8M-15-42l5 8M-15-34l-9 11M-15-34l9 11M-15-24l-12 13M-15-24l12 13M13 0V-34M13-32l-4 6M13-32l4 6M13-25l-7 9M13-25l7 9M13-16l-9 10M13-16l9 10M-30 0H30'],
    tea: ['M-44 0Q-20-32 2-14 22-36 46 0Z', 'M-36-3q16-22 36-8M-26-2q12-14 26-6M6-13q16-18 32 11M12-7q12-12 20 5M-54 0H54'],
    dune: ['M-48 0Q-22-28-4-20 12-36 48 0Z', 'M-4-20Q-2-8-16 0M14-24Q18-10 6 0M-58 0H58'],
    boat: ['M-16-2V-8Q-14-22 0-22T16-8V-2Z', 'M-32-10Q-22 0 0 0T34-14Q30 9 14 9H-14Q-28 9-32-10ZM-9-3v-15M0-3v-19M9-3v-15M-44 15q7-4 14 0t14 0 14 0 14 0 14 0 14 0'],
    palm: ['M0 0Z', 'M-4 0C-3-20 0-36 6-48M0 0C2-20 5-36 9-48M7-48Q-6-60-18-44M7-48Q2-65-13-62M7-48Q14-66 27-58M7-48Q25-56 29-40M7-48Q-4-50-8-36M7-48Q16-48 18-34M-22 0H26'],
  };
  for (const k in art) art[k] = art[k].map(P);

  return cv => {
    const c = cv.getContext('2d', { alpha: true, willReadFrequently: !!window.chrome && matchMedia('(hover:hover)').matches });
    const cam = { x: M.w / 2, y: M.h / 2, k: .28 }, eye = { x: 0, y: 0 }; // map point cam.x,cam.y sits at screen point eye
    const v = { cam, eye, W: 0, H: 0, project, land: { w: M.w, h: M.h }, hi: null, hiA: 0, min: .2, max: 14, layers: [], block: [], onMove: null };
    waiting.push(() => { dirty = true; }); addEventListener('load', () => setTimeout(wantFine, 1200));
    let dpr = 1, dirty = true, tw = null, zoom = null, vel = null;
    const wide = new Map();

    v.size = (W, H) => { v.W = W; v.H = H; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); cv.style.height = H + 'px'; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } dirty = true; };
    v.toScreen = (x, y) => ({ x: eye.x + (x - cam.x) * cam.k, y: eye.y + (y - cam.y) * cam.k });
    v.toMap = (sx, sy) => ({ x: cam.x + (sx - eye.x) / cam.k, y: cam.y + (sy - eye.y) / cam.k });
    v.fit = (pts, w, h, maxK) => { let a = 1e9, b = 1e9, C = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); C = Math.max(C, x); d = Math.max(d, y); } return { x: (a + C) / 2, y: (b + d) / 2, k: Math.min(maxK, w / Math.max(1, C - a), h / Math.max(1, d - b)) }; };
    v.set = o => { Object.assign(cam, o); dirty = true; };
    v.redraw = () => { dirty = true; };
    v.stop = () => { tw && tw.kill(); tw = zoom = vel = null; };
    v.fly = (to, dur, o = {}) => { v.stop(); const a = { ...cam }, q = { t: 0 }; tw = gsap.to(q, { t: 1, duration: dur, ease: o.ease || 'power2.inOut', onUpdate() { const t = q.t; v.set({ x: a.x + (to.x - a.x) * t, y: a.y + (to.y - a.y) * t, k: a.k * Math.pow(to.k / a.k, t) * (1 - (o.dip || 0) * Math.sin(Math.PI * t)) }); o.step && o.step(t); }, onComplete: () => { tw = null; o.done && o.done(); } }); return tw; };
    Object.defineProperty(v, 'busy', { get: () => !!tw });

    v.icon = (name, x, y, s, a = 1) => { const p = art[name]; if (!p || a <= 0) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); c.lineWidth = 1.1 / s; c.strokeStyle = C.ink; c.fillStyle = C.land; c.fill(p[0]); c.stroke(p[0]); c.lineWidth = .8 / s; c.stroke(p[1]); c.restore(); };
    v.label = (text, x, y, o = {}) => { c.font = o.font || '500 12px Figtree, sans-serif'; c.textAlign = o.align || 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.globalAlpha = o.a === undefined ? 1 : o.a; c.strokeStyle = C.halo; c.lineWidth = 4; c.strokeText(text, x, y); c.fillStyle = o.color || C.ink; c.fillText(text, x, y); c.globalAlpha = 1; };
    v.curve = (d, color, w, a = 1, dash) => { c.save(); world(); c.strokeStyle = color; c.lineWidth = w / cam.k; c.globalAlpha = a; c.lineJoin = c.lineCap = 'round'; if (dash) c.setLineDash(dash.map(n => n / cam.k)); c.stroke(d); c.restore(); };
    // a route in screen space, trimmed to the view; t draws only the first part of it
    v.route = (g, color, w, a = 1, dash, t = 1) => {
      const m = 30, end = g.len * t; c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.beginPath(); let px = null, py = null;
      for (let i = 1; i < g.pts.length && g.at[i - 1] < end; i++) {
        const A = g.pts[i - 1], B = g.pts[i], f = Math.min(1, (end - g.at[i - 1]) / (g.at[i] - g.at[i - 1] || 1)), x0 = eye.x + (A[0] - cam.x) * cam.k, y0 = eye.y + (A[1] - cam.y) * cam.k, dx = (B[0] - A[0]) * f * cam.k, dy = (B[1] - A[1]) * f * cam.k; let u = 0, z = 1, on = true;
        for (const [p, q] of [[-dx, x0 + m], [dx, v.W + m - x0], [-dy, y0 + m], [dy, v.H + m - y0]]) { if (!p) { if (q < 0) on = false; } else { const r = q / p; if (p < 0) u = Math.max(u, r); else z = Math.min(z, r); } }
        if (!on || u > z) { px = null; continue; } const ax = x0 + dx * u, ay = y0 + dy * u; if (px === null || Math.hypot(ax - px, ay - py) > .5) c.moveTo(ax, ay); c.lineTo(px = x0 + dx * z, py = y0 + dy * z);
      }
      c.strokeStyle = color; c.lineWidth = w; c.globalAlpha = a; c.lineJoin = c.lineCap = 'round'; if (dash) c.setLineDash(dash); c.stroke(); c.restore();
    };
    v.onLand = (x, y) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const q = c.isPointInPath(land, x, y); c.restore(); return q; };
    v.ctx = c; v.C = C; addEventListener('dt-theme', () => { tint(); dirty = true; });
    function world() { const k = cam.k * dpr; c.setTransform(k, 0, 0, k, (eye.x - cam.x * cam.k) * dpr, (eye.y - cam.y * cam.k) * dpr); }

    function paint() {
      const k = cam.k;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); world();
      const near = k > 1.6 && fine, L = cam.x - eye.x / k - 4, T = cam.y - eye.y / k - 4, R = L + v.W / k + 8, B = T + v.H / k + 8, seen = q => q.b[0] < R && q.b[2] > L && q.b[1] < B && q.b[3] > T;
      if (k > 1.6) wantFine();
      c.lineJoin = c.lineCap = 'round'; c.fillStyle = C.land; if (near) { for (const q of fine.states) if (seen(q)) c.fill(q.p); } else c.fill(k < .5 ? far : land);
      if (v.hi && v.hiA > 0) { c.globalAlpha = v.hiA; c.fillStyle = C.hi; if (near && v.hiId) { for (const i of fine.hi[v.hiId]) if (seen(fine.states[i])) c.fill(fine.states[i].p); } else c.fill(v.hi); c.globalAlpha = 1; }
      const w = ss(.34, .7, k);
      if (w > 0) { c.globalAlpha = w; c.strokeStyle = C.river; c.lineWidth = (1 + ss(1, 6, k)) / k; for (const q of riverBits) if (seen(q)) c.stroke(q.p); c.fillStyle = C.lake; c.fill(lakes); c.globalAlpha = 1; }
      c.strokeStyle = C.inner; c.lineWidth = .9 / k; if (near) { for (const q of fine.inner) if (seen(q)) c.stroke(q.p); } else for (const q of innerBits) if (seen(q)) c.stroke(q.p);
      c.strokeStyle = C.ink; c.lineWidth = 1.3 / k; if (near) { for (const q of fine.edge) if (seen(q)) c.stroke(q.p); } else if (k < .5) c.stroke(far); else for (const q of landBits) if (seen(q)) c.stroke(q.p);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); v.block = [];
      for (const f of v.layers) { c.setTransform(dpr, 0, 0, dpr, 0, 0); f(c, v); }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); towns();
    }
    // more town names appear the closer you get
    function towns() {
      const k = cam.k, top = k < .55 ? -1 : k < .9 ? 2 : k < 1.5 ? 4 : k < 2.4 ? 6 : k < 3.6 ? 7 : 9; if (top < 0) return;
      c.font = '400 12px Figtree, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; const used = v.block;
      for (const [n, x, y, r] of G.towns) {
        if (r > top) break; if (v.skip && v.skip.has(n)) continue; const s = v.toScreen(x, y); if (s.x < -80 || s.y < 60 || s.x > v.W + 20 || s.y > v.H + 10) continue;
        let w = wide.get(n); if (!w) wide.set(n, w = c.measureText(n).width);
        const b = [s.x - 5, s.y - 9, s.x + w + 10, s.y + 9]; if (used.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; used.push(b);
        c.fillStyle = C.town; c.beginPath(); c.arc(s.x, s.y, 2, 0, 7); c.fill(); c.strokeStyle = C.halo; c.lineWidth = 3; c.strokeText(n, s.x + 7, s.y); c.fillText(n, s.x + 7, s.y);
      }
    }

    const hold = () => { const mx = v.W / 2 / cam.k * .6, my = v.H / 2 / cam.k * .6; cam.x = clamp(Math.min(mx, M.w / 2), Math.max(M.w - mx, M.w / 2), cam.x); cam.y = clamp(Math.min(my, M.h / 2), Math.max(M.h - my, M.h / 2), cam.y); };
    const about = (nk, sx, sy) => { const m = v.toMap(sx, sy); cam.k = nk; cam.x = m.x - (sx - eye.x) / nk; cam.y = m.y - (sy - eye.y) / nk; };
    gsap.ticker.add((t, dtms) => {
      const dt = Math.min(.05, dtms / 1000);
      if (zoom) { const q = 1 - Math.exp(-dt * 13); about(cam.k * Math.pow(zoom.k / cam.k, q), zoom.x, zoom.y); if (v.home && zoom.k <= v.min * 1.02) { cam.x += (v.home().x - cam.x) * q; cam.y += (v.home().y - cam.y) * q; } else hold(); dirty = true; if (Math.abs(Math.log(zoom.k / cam.k)) < .002) zoom = null; v.onMove && v.onMove(); }
      if (vel) { cam.x -= vel.x * dt / cam.k; cam.y -= vel.y * dt / cam.k; vel.x *= Math.exp(-dt * 5); vel.y *= Math.exp(-dt * 5); hold(); dirty = true; if (Math.hypot(vel.x, vel.y) < 12) vel = null; v.onMove && v.onMove(); }
      if (dirty && v.shown !== false) { dirty = false; paint(); v.onPaint && v.onPaint(); }
    });

    v.zoomBy = (f, sx = eye.x, sy = eye.y) => { tw && tw.kill(); tw = vel = null; zoom = { k: clamp(v.min, v.max, (zoom ? zoom.k : cam.k) * f), x: sx, y: sy }; };
    v.atRest = () => (zoom ? zoom.k : cam.k) <= v.min * 1.015;

    /* Wheel, drag and pinch, without ever fighting the page scroll:
       the wheel zooms only once the pointer has moved on the map since the page last scrolled,
       and at full zoom-out it hands the wheel back to the page. On touch, one finger scrolls the page
       until you have zoomed in; two fingers always pinch. */
    v.gestures = el => {
      const own = '.map-all,.map-filters,input'; let moved = false, armed = false, lastY = scrollY, last = null, drag = null, touch = null;
      const pos = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      addEventListener('scroll', () => { if (Math.abs(scrollY - lastY) > 1) { armed = false; lastY = scrollY; last = null; } }, { passive: true });
      el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) > 4) armed = true; if (!last) last = { x: e.clientX, y: e.clientY }; });
      el.addEventListener('wheel', e => {
        if (!armed && !e.ctrlKey) return; if (e.deltaY > 0 && v.atRest() && !e.ctrlKey) return;
        e.preventDefault(); e.stopPropagation(); const p = pos(e), d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY; v.zoomBy(Math.exp(-clamp(-240, 240, d) * (e.ctrlKey ? .012 : .0024)), p.x, p.y); v.onUser && v.onUser();
      }, { passive: false });
      { // Safari on a Mac reports trackpad pinches as its own gesture events
        let s = 1; const g = e => e.preventDefault(); el.addEventListener('gesturestart', e => { g(e); s = 1; }); el.addEventListener('gestureend', g);
        el.addEventListener('gesturechange', e => { g(e); if (touch) return; const p = pos(e); v.zoomBy(e.scale / s, p.x, p.y); s = e.scale; v.onUser && v.onUser(); }); }
      el.addEventListener('dblclick', e => { if (e.target.closest('a,button')) return; const p = pos(e); v.zoomBy(2, p.x, p.y); v.onUser && v.onUser(); });
      el.addEventListener('mousedown', e => { if (e.button || e.target.closest(own)) return; e.preventDefault(); armed = true; moved = false; v.stop(); drag = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; });
      addEventListener('mousemove', e => { if (!drag) return; if (!moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return; moved = true; el.classList.add('grab'); } move(drag, e.clientX, e.clientY); });
      el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // a drag that began on a card is not a click
      addEventListener('mouseup', () => { if (drag) { let go = drag; drag = null; el.classList.remove('grab'); fling(go); } });
      function move(d, x, y) { const n = performance.now(), dx = x - d.x, dy = y - d.y, q = Math.max(8, n - d.t); cam.x -= dx / cam.k; cam.y -= dy / cam.k; hold(); d.vx = d.vx * .6 + dx / q * 400; d.vy = d.vy * .6 + dy / q * 400; d.x = x; d.y = y; d.t = n; dirty = true; v.onUser && v.onUser(); v.onMove && v.onMove(); }
      const fling = d => { if (performance.now() - d.t < 60 && Math.hypot(d.vx, d.vy) > 60) vel = { x: d.vx, y: d.vy }; };
      const two = e => { const r = el.getBoundingClientRect(), [a, b] = e.touches; return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; };
      el.addEventListener('touchstart', e => {
        if (e.touches.length === 2) { v.stop(); drag = null; touch = two(e); e.preventDefault(); }
        else if (e.touches.length === 1 && !v.atRest() && !e.target.closest(own)) { v.stop(); drag = null; touch = { one: { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), vx: 0, vy: 0, wait: 1 } }; }
      }, { passive: false });
      el.addEventListener('touchmove', e => {
        if (!touch) return; if (touch.one && touch.one.wait) { if (e.touches.length < 2 && Math.hypot(e.touches[0].clientX - touch.one.x, e.touches[0].clientY - touch.one.y) < 6) return; touch.one.wait = 0; } if (e.cancelable) e.preventDefault();
        if (e.touches.length === 2) { const n = two(e); if (!touch.d) { touch = n; return; } cam.x -= (n.x - touch.x) / cam.k; cam.y -= (n.y - touch.y) / cam.k; about(clamp(v.min, v.max, cam.k * n.d / touch.d), n.x, n.y); hold(); touch = n; dirty = true; v.onUser && v.onUser(); v.onMove && v.onMove(); }
        else if (touch.one) move(touch.one, e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      const end = e => { if (!touch) return; if (e.touches.length) { touch = { one: { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), vx: 0, vy: 0 } }; return; } if (touch.one) fling(touch.one); touch = null; if (v.cam.k < v.min * 1.06) v.zoomBy(.5); };
      el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    };
    return v;
  };
})();
