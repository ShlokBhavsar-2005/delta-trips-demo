/* Trip page: departure dates, the journey told on the map step by step, and the same plan in writing. */
(() => {
  const { $, $$, still, lenis, at } = DTC, T = DTTraveller, J = DTJ, clamp = gsap.utils.clamp, q = new URLSearchParams(location.search);
  const p = DT.packages.find(k => k.id === q.get('p')) || DT.packages[0], place = DT.place(p.place), plan = J.trips[p.id], N = plan.days.length, home = J.places[plan.from][2];
  DT.link = k => `trip.html?p=${k.id}`;
  const small = () => innerWidth <= 860, num = n => n.toLocaleString('en-IN');
  const how = { fly: ['Fly', 'plane'], train: ['Train', 'train'], bus: ['Bus', 'bus'], car: ['Drive', 'car'], jeep: ['4x4', 'car'], boat: ['Boat', 'boat'], walk: ['Walk', 'pin'] };
  const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`, span = m => [m >= 60 && Math.floor(m / 60) + ' h', m % 60 && m % 60 + ' min'].filter(Boolean).join(' ');
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), day = d => `${names[d.getDay()]} ${d.getDate()} ${DT.months[d.getMonth()]}`;

  /* ---------- moves, with their real paths ---------- */
  const v = DTMapView($('jCanvas')), spot = {};
  for (const k in J.places) { const [lon, lat, name, icon] = J.places[k], [x, y] = v.project(lon, lat); spot[k] = { x, y, lon, lat, name, icon }; }
  const legs = [];
  plan.days.forEach((d, i) => { d.legs = d.go.map(g => {
    const [m, a, b, dep, min] = g.split(' '), A = spot[a], B = spot[b], [h, mm] = dep.split(':').map(Number); let pts, km;
    if (m === 'fly') {
      const dx = B.x - A.x, dy = B.y - A.y, s = dx < 0 ? 1 : -1, cx = (A.x + B.x) / 2 - dy * .17 * s, cy = (A.y + B.y) / 2 + dx * .17 * s, r = Math.PI / 180; pts = [];
      for (let n = 0; n <= 48; n++) { const t = n / 48, u = 1 - t; pts.push([u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.y + 2 * u * t * cy + t * t * B.y]); }
      km = Math.round(6371 * Math.acos(Math.sin(A.lat * r) * Math.sin(B.lat * r) + Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.cos((B.lon - A.lon) * r)));
    } else { const R = DT_GEO.routes[`${{ train: 'train', boat: 'boat', walk: 'walk' }[m] || 'road'} ${a} ${b}`]; km = R[0]; pts = R[1].split(' ').map(s => s.split(',').map(Number)); }
    const at = [0]; for (let n = 1; n < pts.length; n++) at.push(at[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
    const path = new Path2D(); pts.forEach((s, n) => n ? path.lineTo(s[0], s[1]) : path.moveTo(s[0], s[1]));
    const leg = { m, a, b, A, B, dep: h * 60 + mm, min: +min, km: Math.max(1, km), pts, at, len: at[at.length - 1] || 1, path, day: i, t: 0 }; legs.push(leg); return leg;
  }); });
  v.skip = new Set(legs.flatMap(g => [g.A.name, g.B.name])); v.skip.add('New Delhi');
  const along = (g, t) => { const d = clamp(0, 1, t) * g.len; let a = 0, b = g.at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (g.at[m] <= d) a = m; else b = m; } const f = (d - g.at[a]) / (g.at[b] - g.at[a] || 1); return { x: g.pts[a][0] + (g.pts[b][0] - g.pts[a][0]) * f, y: g.pts[a][1] + (g.pts[b][1] - g.pts[a][1]) * f }; };
  const total = legs.reduce((s, g) => s + g.km, 0), stops = [...new Set([plan.from, ...legs.map(g => g.b)])];

  /* ---------- top of the page ---------- */
  document.title = `${p.name} | Delta Trips`;
  $('tPhoto').src = DT.img(p.place, p.cover); $('tPhoto').alt = place.caps[p.cover - 1]; $('tBack').lastElementChild.textContent = 'Back to the map';
  const w = p.name.split(' '), cut = Math.ceil(w.length / 2);
  $('tName').innerHTML = `${w.slice(0, cut).join(' ')} <em>${w.slice(cut).join(' ')}</em><i id="heroStop"></i>`; $('tLine').textContent = p.line + '.';
  $('tFacts').innerHTML = [['Length', `${p.nights} nights`], ['Starts and ends', home], ['Best', DT.range(place.best)], ['Per person', DT.inr(p.price)]].map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');

  /* ---------- departures: sample dates, always in the future ---------- */
  const now = new Date(), seed = [...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7), groups = [];
  for (let i = 0; i < 12; i++) {
    const y = now.getFullYear(), m = now.getMonth() + i, first = new Date(y, m, 1), mo = first.getMonth(), l = []; if (!place.best.includes(mo + 1)) continue;
    for (let n = 0; n < 3; n++) {
      const s = seed % 997 + mo * 7 + n * 13; let d = new Date(y, m, 2 + n * 9 + s % 4); while (![5, 6, 0].includes(d.getDay())) d = plus(d, 1);
      if (d.getMonth() !== mo || d < plus(now, 6) || (l.length && l[l.length - 1].from >= d)) continue;
      l.push({ from: d, to: plus(d, N - 1), seats: 2 + s % 11, price: Math.round(p.price * ([11, 0, 4].includes(mo) ? 1.08 : 1) * (1 + (s % 3) * .015) / 100) * 100 });
    }
    if (l.length) groups.push({ mo, y: first.getFullYear(), l });
  }
  let group = Math.max(0, groups.findIndex(g => g.mo + 1 === +q.get('m'))), pick = null;
  function dates() {
    $('dMonths').innerHTML = groups.map((g, i) => `<button type="button" data-g="${i}" aria-pressed="${i === group}">${DT.months[g.mo]}<small>${g.y}</small></button>`).join('');
    $('dList').innerHTML = groups[group].l.map((d, i) => `<button type="button" data-d="${i}" aria-pressed="${d === pick}"><i></i><b>${day(d.from)} <em>to</em> ${day(d.to)}</b><span class="${d.seats < 5 ? 'few' : ''}">${d.seats} seats left</span><strong>${DT.inr(d.price)}</strong><u>${d === pick ? 'Chosen' : 'Choose'}</u></button>`).join('');
  }
  $('dMonths').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const x = $('dMonths').scrollLeft; group = +b.dataset.g; dates(); $('dMonths').scrollLeft = x; $$('#dMonths button')[group].focus({ preventScroll: true }); if (!still) gsap.from('#dList>button', { y: 18, opacity: 0, duration: .6, stagger: .06, ease: 'power3.out', clearProps: 'transform,opacity' }); };
  $('dList').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; pick = groups[group].l[+b.dataset.d]; dates(); $$('#dList button')[+b.dataset.d].focus({ preventScroll: true }); written(); shown = ''; panel(cur); syncForm(); ScrollTrigger.refresh(); setTimeout(() => DTC.scrollTo($('journey')), still ? 0 : 420); };

  /* ---------- the written plan ---------- */
  const moveText = g => `${how[g.m][0]} ${g.A.name} to ${g.B.name}`, facts = g => `${span(g.min)}, ${num(g.km)} km`;
  // one photo per day from that day's activities, never the same one twice
  const used = new Set(), dayPics = plan.days.map((d, i) => { const n = DT_PHOTOS.trips[p.id][i].findIndex(([tag, t]) => tag !== 'Home' && DT_PHOTOS.n[t] && !used.has(t)); if (n < 0) return ''; const t = DT_PHOTOS.trips[p.id][i][n][1]; used.add(t); return `<img src="assets/shots/${t}-1.webp" alt="${d.todo[n]}" loading="lazy">`; });
  const dayPic = i => dayPics[i];
  function written() {
    $('wWhen').textContent = pick ? `${day(pick.from)} to ${day(pick.to)}` : `${N} days, starting and ending in ${home}.`; $('wPrice').innerHTML = `<b>${DT.inr(pick ? pick.price : p.price)}</b> per person, twin sharing`;
    $('wDays').innerHTML = plan.days.map((d, i) => `<li><div class="w-n"><b>Day ${i + 1}</b>${pick ? `<span>${day(plus(pick.from, i))}</span>` : ''}<a href="#journey" data-day="${i}">See on map</a></div><div class="w-b"><h3>${d.title}</h3>${d.legs.map(g => `<p class="w-go"><time>${clock(g.dep)}</time><span>${moveText(g)}<small>${facts(g)}</small></span></p>`).join('')}<ul>${d.todo.map(t => `<li>${t}</li>`).join('')}</ul>${d.stay ? `<p class="w-stay">Night: ${d.stay}</p>` : ''}</div>${dayPic(i)}</li>`).join('');
  }
  $('wInc').innerHTML = p.inc.map(t => `<li>${t}</li>`).join('');
  const like = k => (k.place === p.place ? 2 : 0) + (k.type === p.type ? 1 : 0);
  $('also').innerHTML = DT.packages.filter(k => k !== p).sort((a, b) => like(b) - like(a)).slice(0, 3).map(DTC.card).join('');

  /* ---------- the journey: one step at a time, playing slowly by itself, with Next always in reach ---------- */
  const F = DT_PHOTOS, shot = (t, n) => `assets/shots/${t}-${n}.webp`;
  const region = { ladakh: 'roadladakh', kashmir: 'roadkashmir', rajasthan: 'rajroad', kerala: 'roadkerala', darjeeling: 'roadsikkim', meghalaya: 'roadmegh', goa: 'roadgoa', hampi: 'roadhampi', varanasi: 'roadup', andaman: 'cycle' }[p.place], water = { kerala: 'houseboat', goa: 'kayakgoa', hampi: 'coracle', andaman: 'ferry' }[p.place];
  const ride = g => g.m === 'fly' ? (/leh|sxr/.test(g.a + g.b) ? 'himalayawindow' : 'wing') : g.m === 'train' ? (p.id === 'toytrain' ? 'toytrain' : /ghats|ganga/.test(p.id) ? 'vandebharat' : 'indiantrain') : g.m === 'boat' ? water : g.m === 'walk' ? 'nongriatsteps' : region;
  const pics = t => Array.from({ length: F.n[t] || 0 }, (_, i) => shot(t, i + 1));
  const steps = [{ type: 'over', secs: 6 }]; let where = plan.from;
  plan.days.forEach((d, i) => {
    let m = 0, t = 0; d.steps = [];
    for (const c of (F.seq[p.id] || {})[i + 1] || 'm'.repeat(d.legs.length) + 't'.repeat(d.todo.length)) {
      let s; if (c === 'm') { const g = d.legs[m++]; where = g.b; s = { type: 'move', g, day: i, pics: pics(ride(g)).slice(0, 1), go: 3.4 + Math.min(2.4, g.km / 420) }; s.secs = s.go + 1.6; }
      else { const [tag, topic] = F.trips[p.id][i][t]; s = { type: 'do', day: i, at: where, text: d.todo[t++], tag, pics: pics(topic) }; s.secs = Math.max(1, s.pics.length) * 4; }
      s.i = steps.length; steps.push(s); d.steps.push(s);
    }
  });
  steps.push({ type: 'end', secs: 1e9 }); steps.forEach((s, i) => { s.i = i; });

  const clockwork = { anim: 0, wait: 0 }, user = { k: 1 }, face = { f: 1 }, me = { x: 0, y: 0, r: 0, shape: 'pin', f: 1 };
  let cur = null, shown = '', whole, stay, spotAt = { x: 0, y: 0 }, from = null, auto = !still, seen = false, dirty = true, pic = 0;
  const mix = (a, b, t) => a * Math.pow(b / a, t), ease = t => t * t * (3 - 2 * t);

  function frame() {
    const W = $('jStage').clientWidth, H = $('jStage').clientHeight, m = small(), nav = m ? 68 : 84, L = m ? 0 : Math.min(480, W * .36) + 60, R = m ? W : W - 90, low = m ? 236 : 0; v.size(W, H);
    v.eye.x = (L + R) / 2; v.eye.y = m ? nav + 60 + (H - nav - 60 - low) / 2 : nav + (H - nav) / 2 + 20;
    const w = m ? W * .7 : (R - L) * .66, h = m ? (H - nav - low) * .56 : H * .56; legs.forEach(g => { g.fit = v.fit(g.pts, w, h, 26); }); whole = v.fit(legs.flatMap(g => g.pts), w * 1.12, h * 1.12, 6);
    const near = {}; for (const g of legs) for (const s of [g.a, g.b]) near[s] = Math.max(near[s] || 0, g.fit.k); stay = s => clamp(3, 9, near[s] * .8); scatter(stay);
    // photos stand beside the marker
    const pw = m ? Math.min(W * .62, 270, (H - nav - low - 150) / 1.2) : Math.min(430, (R - L) * .44, H * .5), ph = pw * 1.2, x = m ? W * .24 : L + (R - L) * .3, y = m ? nav + 58 : nav + (H - nav - ph) / 2 - 6;
    spotAt = m ? { x: W * .15, y: H - low - 48 } : { x: L + (R - L) * .12, y: Math.min(H - 90, y + ph * .82) }; const st = $('jShots').style; st.setProperty('--w', pw + 'px'); st.setProperty('--x', x + 'px'); st.setProperty('--y', y + 'px'); $('jGo').style.left = (m ? W / 2 : (L + R) / 2) + 'px'; v.photo = { x, y: y + ph * .62 }; dirty = true;
  }
  function put(a, shape, r = 0, f = 1) { me.x = a.x; me.y = a.y; me.shape = shape; me.r = r; if (f !== me.f) { me.f = f; gsap.to(face, { f, duration: still ? 0 : .3, overwrite: true }); } }
  function show() {
    const s = cur, T0 = clockwork.anim, o = spot[plan.from]; let c;
    if (s.type === 'over' || s.type === 'end') { c = whole; put(o, 'pin'); }
    else if (s.type === 'do') { const a = spot[s.at], k = stay(s.at) * .8; c = { x: a.x + (v.eye.x - spotAt.x) / k, y: a.y + (v.eye.y - spotAt.y) / k, k }; put(a, 'pin'); }
    else {
      const g = s.g, t = still ? 1 : clamp(0, 1, (T0 - .7) / s.go), e = ease(t), P = along(g, e), k = Math.sqrt(Math.sin(Math.PI * t)), a = Math.min(stay(g.a), g.fit.k * 4), b = Math.min(stay(g.b), g.fit.k * 4); g.t = e;
      c = { x: P.x + (g.fit.x - P.x) * k * .55, y: P.y + (g.fit.y - P.y) * k * .55, k: mix(mix(a, b, t), g.fit.k, k) };
      const q = along(g, e - .06), f = along(g, e + .06), dx = f.x - q.x, dy = f.y - q.y, side = dx < 0 ? -1 : 1;
      if (g.m === 'fly') put(P, 'plane', Math.atan2(dy, dx) * 57.3); else if (g.m === 'walk') put(P, 'pin'); else put(P, how[g.m][1], clamp(-16, 16, Math.atan2(dy, Math.abs(dx)) * 57.3) * side, side);
      $('jTag').innerHTML = `<b>${clock(g.dep + g.min * e)}</b>${num(Math.round(g.km * e))} of ${num(g.km)} km`;
    }
    const e = still || !from ? 1 : ease(clamp(0, 1, T0 / 1.5)); c = { x: c.x, y: c.y, k: c.k * user.k };
    if (e < 1) c = { x: from.x + (c.x - from.x) * e, y: from.y + (c.y - from.y) * e, k: mix(from.k, c.k, e) };
    v.set({ x: c.x, y: c.y, k: clamp(.15, 40, c.k) });
  }

  /* ---------- moving between steps ---------- */
  function go(i, quiet) {
    i = clamp(0, steps.length - 1, i); from = cur ? { x: v.cam.x, y: v.cam.y, k: v.cam.k } : null; cur = steps[i]; clockwork.anim = clockwork.wait = 0; dirty = true;
    $('jTag').classList.toggle('on', cur.type === 'move'); panel(cur); photos(cur);
    $('jPrev').disabled = !i; $('jNext').textContent = cur.type === 'end' ? 'Watch again' : i ? 'Next' : 'Start'; $('jRail').style.setProperty('--p', clamp(0, 1, ((cur.day === undefined ? (i ? N - 1 : 0) : cur.day)) / (N - 1)).toFixed(3));
    for (const s of steps.slice(i + 1, i + 3)) (s.pics || []).forEach(u => { new Image().src = u; });
  }
  function photos(s) {
    const el = $('jShots'); [...el.children].forEach(old => { if (!old.classList.contains('bye')) { old.classList.add('bye'); setTimeout(() => old.remove(), 500); } }); pic = 0; if (!s.pics || !s.pics.length) return;
    const b = document.createElement('div'); b.className = 'deck' + (s.type === 'move' ? ' mini' : '');
    b.innerHTML = s.pics.map((u, n) => `<figure><img src="${u}" alt="${s.text || moveText(s.g)}" draggable="false"></figure>`).join('') + (s.type === 'do' ? `<div class="cap"><small>${s.tag}</small><b>${s.text}</b></div>` : '') + (s.pics.length > 1 ? `<div class="dots">${s.pics.map(() => '<i></i>').join('')}</div>` : '');
    el.append(b); turn(0); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('in')));
  }
  function turn(n) { // bring photo n to the front of the stack
    const b = $('jShots').lastElementChild; if (!b) return; const f = $$('figure', b), l = f.length; pic = (n + l) % l;
    f.forEach((x, j) => { x.dataset.p = Math.min(3, (j - pic + l) % l); }); $$('.dots i', b).forEach((x, j) => x.classList.toggle('on', j === pic));
  }
  const setAuto = a => { auto = a; const b = $('jPlay'); b.setAttribute('aria-label', a ? 'Pause' : 'Play'); b.classList.toggle('paused', !a); if (!a) $('jNext').style.setProperty('--t', 0); };
  $('jNext').onclick = () => go(cur.type === 'end' ? 0 : cur.i + 1); $('jPrev').onclick = () => go(cur.i - 1); $('jPlay').onclick = () => setAuto(!auto);
  { // tap or swipe the photos to flick through them; up and down still scrolls the page
    const el = $('jShots'); let x = null; el.addEventListener('pointerdown', e => { x = e.clientX; });
    el.addEventListener('pointerup', e => { if (x === null || !cur.pics) return; const d = e.clientX - x; x = null; const n = pic + (d > 30 ? -1 : 1); turn(n); clockwork.wait = pic * 4; }); el.addEventListener('pointercancel', () => { x = null; });
  }
  gsap.ticker.add((t, ms) => { // runs before the map paints
    if (!cur || !v.shown) return; const dt = Math.min(.1, ms / 1000), s = cur, end = s.type === 'move' ? s.go + .8 : 1.6; if (dirty || clockwork.anim < end) { clockwork.anim += dt; dirty = false; show(); }
    if (!auto || !seen || document.hidden) return; clockwork.wait += dt; $('jNext').style.setProperty('--t', s.type === 'end' ? 0 : Math.min(1, clockwork.wait / s.secs).toFixed(3));
    if (s.type === 'do' && s.pics.length > 1) { const n = Math.min(s.pics.length - 1, Math.floor(clockwork.wait / 4)); if (n !== pic) turn(n); }
    if (clockwork.wait >= s.secs) go(s.i + 1);
  }, false, true);

  /* ---------- text beside the map ---------- */
  function panel(s) {
    const key = s.day === undefined ? s.type : 'd' + s.day, el = $('jPanel'), d = plan.days[s.day];
    if (key !== shown) {
      shown = key;
      el.innerHTML = `<div>${s.type === 'over' ? `<h2>The whole trip, <em>on one map</em></h2><p>${N} days and ${num(total)} km, starting in ${home}. Sit back and watch, or press Next.</p>`
        : s.type === 'end' ? `<h2>And you are <em>home</em></h2><p>${N} days, ${num(total)} km. ${pick ? `You leave on ${day(pick.from)}.` : 'Pick a date to see it on every day of the plan.'}</p><a class="link" href="${pick ? '#plan' : '#dates'}">${pick ? 'Enquire about this trip' : 'Choose a date'}</a>`
        : `<p class="j-day"><b>Day ${s.day + 1}</b>${pick ? day(plus(pick.from, s.day)) : `of ${N}`}</p><h3>${d.title}</h3><ol>${d.steps.map(x => `<li><button type="button" data-step="${x.i}">${x.g ? `<time>${clock(x.g.dep)}</time><span>${moveText(x.g)}<small>${facts(x.g)}</small></span>` : `<i></i><span>${x.text}</span>`}</button></li>`).join('')}</ol>${d.stay ? `<p class="j-stay">Night: ${d.stay}</p>` : ''}`}</div>`;
      if (!still) gsap.from(el.firstChild.children, { y: 18, opacity: 0, duration: .55, stagger: .05, ease: 'power3.out' });
      const rail = $('jRail'), bs = $$('button', rail); bs.forEach((b, i) => { b.classList.toggle('now', i === s.day); b.classList.toggle('past', s.type === 'end' || i < s.day); if (i === s.day) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (small()) rail.scrollTo({ left: bs[s.day || 0].offsetLeft - rail.clientWidth / 2 + 20, behavior: still ? 'auto' : 'smooth' });
    }
    if (d) $$('li', el).forEach((l, i) => { const n = d.steps.indexOf(s); l.classList.toggle('now', i === n); l.classList.toggle('was', i < n); });
  }
  $('jPanel').onclick = e => { const b = e.target.closest('[data-step]'); if (b) go(+b.dataset.step); };

  // the country around each stop: a scatter of the same small drawings, peaks around a pass, palms around a beach
  let wild = []; const kinds = { peak: ['peak', 'peak'], gompa: ['peak', 'peak'], pine: ['pine', 'peak'], boat: ['pine', 'pine'], tea: ['tea', 'pine'], palm: ['palm', 'palm'], dune: ['dune', 'dune'], temple: ['pine', 'temple'], fort: ['dune', 'dune'] };
  function scatter(near) {
    wild = []; stops.forEach((id, n) => { const a = spot[id], K = kinds[a.icon], k = near(id); if (!K) return;
      for (let i = 0; i < 9; i++) { const g = i * 2.4 + n * 1.7, r = (120 + i * 34) / k, x = a.x + Math.cos(g) * r, y = a.y + Math.sin(g) * r * .8;
        if (v.onLand(x, y) && !legs.some(l => l.m !== 'fly' && l.pts.some(q => Math.hypot(q[0] - x, q[1] - y) < 34 / k))) wild.push({ x, y, k, icon: K[i % 3 ? 0 : 1], s: .34 + (i * 7 % 5) * .05 }); } });
  }

  /* ---------- drawn on the map ---------- */
  v.layers.push(c => {
    if (!cur) return; const d = $('jCanvas').width / v.W, n = steps.slice(0, cur.i).filter(s => s.g).length, Q = v.C;
    c.setTransform(d, 0, 0, d, 0, 0);
    for (const t of wild) { const a = clamp(0, 1, (v.cam.k / t.k - .45) * 2.4) * .5, s = v.toScreen(t.x, t.y); if (a > 0 && s.x > -40 && s.x < v.W + 40 && s.y > -10 && s.y < v.H + 40) v.icon(t.icon, s.x, s.y, t.s * Math.min(1.5, v.cam.k / t.k), a); }
    legs.forEach((g, i) => { if (i >= n) v.curve(g.path, Q.town, 1.2, .8, [2, 6]); });
    legs.forEach((g, i) => { if (i < n) v.curve(g.path, Q.line, 1.4, .4); });
    if (cur.type === 'move' && cur.g.t > .002) v.curve(cur.g.path, Q.line, 2.4, 1, [cur.g.len * cur.g.t * v.cam.k, 1e6]);
    c.setTransform(d, 0, 0, d, 0, 0);
    if (cur.type === 'do' && cur.pics.length) { const a = v.toScreen(me.x, me.y), b = v.photo; c.strokeStyle = Q.line; c.lineWidth = 1.2; c.setLineDash([2, 5]); c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y - 26); c.quadraticCurveTo(a.x, b.y, b.x, b.y); c.stroke(); c.setLineDash([]); } // ties the photo to its place
    const hot = cur.type === 'do' ? [cur.at] : cur.type === 'move' ? [cur.g.b, cur.g.a] : [plan.from], used = [];
    for (const id of new Set([...hot, ...stops])) {
      const a = spot[id], s = v.toScreen(a.x, a.y); if (s.x < -60 || s.y < -20 || s.x > v.W + 60 || s.y > v.H + 60) continue;
      c.fillStyle = Q.land; c.strokeStyle = Q.line; c.lineWidth = 1.6; c.beginPath(); c.arc(s.x, s.y, 4, 0, 7); c.fill(); c.stroke();
      const b = [s.x - 58, s.y - 12, s.x + 66, s.y + 34]; if (used.some(k => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1])) continue; used.push(b); v.block.push(b);
      if (v.cam.k > .9) v.icon(a.icon, s.x + 46, s.y - 4, .62); v.label(a.name, s.x, s.y + 22, { align: 'center', font: 'italic 600 20px Cormorant, serif' });
    }
  });
  v.onPaint = () => { const s = v.toScreen(me.x, me.y), m = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; $('jTag').style.transform = m + ' translateX(-50%)'; };

  /* ---------- jumping to a day, zooming ---------- */
  $('jRail').innerHTML = plan.days.map((d, i) => `<button type="button" data-day="${i}" aria-label="Day ${i + 1}: ${d.title}">${i + 1}</button>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; e.preventDefault(); e.stopPropagation(); go(plan.days[+b.dataset.day].steps[0].i); if (!b.closest('#jRail')) DTC.scrollTo($('journey')); }, true);
  const zoom = f => gsap.to(user, { k: clamp(.35, 4, f ? user.k * f : 1), duration: still ? 0 : .45, ease: 'power2.out', overwrite: true, onUpdate: () => { dirty = true; } });
  $('zIn').onclick = () => zoom(1.6); $('zOut').onclick = () => zoom(1 / 1.6); $('zAll').onclick = () => zoom(0);
  new IntersectionObserver(es => { const e = es[es.length - 1]; v.shown = e.isIntersecting; seen = e.intersectionRatio > .5; dirty = true; v.redraw(); }, { threshold: [0, .5, .55] }).observe($('jStage'));

  /* ---------- back to wherever you came from ---------- */
  $('goBack').onclick = () => { let been = 0; try { been = sessionStorage.dt; } catch {} if (been && history.length > 1) history.back(); else location.href = 'index.html#map'; };

  /* ---------- enquiry ---------- */
  const flat = groups.flatMap(g => g.l); DTC.dawn();
  DTC.form([{ id: 'fTrip', label: 'Trip', options: DT.packages.map(k => [k.id, k.name]) }, { id: 'fDate', label: 'Leaving', options: [['', 'Flexible'], ...flat.map((d, i) => [i, day(d.from)])] }]);
  const syncForm = () => { $('fTrip').value = p.id; $('fTrip').dtSync(); $('fDate').value = pick ? flat.indexOf(pick) : ''; $('fDate').dtSync(); }; syncForm();

  /* ---------- where the traveller goes ---------- */
  const secs = {}; let vh = innerHeight;
  const measure = () => { vh = innerHeight; for (const id of ['journey', 'plan']) { const r = $(id).getBoundingClientRect(); secs[id] = { t: r.top + scrollY, b: r.bottom + scrollY }; } };
  const target = top => { const s = v.toScreen(me.x, me.y), z = small() ? .62 : .82; return me.shape === 'pin' ? { x: s.x, y: s.y + top - 33 * z, s: z, r: 0, f: 1, shape: 'pin' } : { x: s.x, y: s.y + top - (me.shape === 'plane' ? 0 : 16 * z), s: z, r: me.r, f: face.f || .01, shape: me.shape }; };
  function scenes() {
    const y = scrollY, S = secs; let s;
    if (y < vh * .5) { const a = at($('heroStop')); s = { name: 'hero', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1 }; }
    else if (y > S.journey.t - vh * .45 && y < S.journey.b - vh * .6) s = { name: 'journey', ...target(S.journey.t - y), glide: .9 };
    else if (y < S.plan.t - vh * .5) s = DTC.dock(); else s = DTC.sun();
    return DTC.settle(s);
  }
  dates(); written();
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(() => {
    let mem = 0; try { mem = +(sessionStorage['dt-' + p.id] || 0); } catch {} const kind = (performance.getEntriesByType('navigation')[0] || {}).type;
    frame(); setAuto(auto); go(0); measure(); DTC.navTheme(); DTC.reveals();
    if (!still) {
      const s = SplitText.create('#tName', { type: 'words' }); gsap.from(s.words, { y: '.6em', opacity: 0, rotation: 4, duration: 1, ease: 'back.out(1.6)', stagger: .07, clearProps: 'transform,opacity' });
      gsap.from('.t-foot,.back', { opacity: 0, y: 18, duration: .9, delay: .35, ease: 'power3.out', clearProps: 'transform,opacity' }); gsap.to('#tPhoto', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    ScrollTrigger.addEventListener('refresh', measure); ScrollTrigger.refresh(); T.start(scenes);
    let rw = innerWidth, rh = innerHeight, rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth === rw && small() && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; frame(); ScrollTrigger.refresh(); }, 160); });
    const h = location.hash && location.hash !== '#top' && document.querySelector(location.hash), y = h || ((kind === 'back_forward' || kind === 'reload') && mem);
    if (y) requestAnimationFrame(() => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : typeof y === 'number' ? window.scrollTo(0, y) : y.scrollIntoView());
  });
  addEventListener('pagehide', () => { try { sessionStorage['dt-' + p.id] = Math.round(scrollY); } catch {} });
})();
