/* Trip page: departure dates, the journey told on the map as you scroll, and the same plan in writing. */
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
  $('dList').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; pick = groups[group].l[+b.dataset.d]; dates(); $$('#dList button')[+b.dataset.d].focus({ preventScroll: true }); written(); shown = ''; last = -1; syncForm(); ScrollTrigger.refresh(); setTimeout(() => DTC.scrollTo($('journey')), still ? 0 : 420); };

  /* ---------- the written plan ---------- */
  const moveText = g => `${how[g.m][0]} ${g.A.name} to ${g.B.name}`, facts = g => `${span(g.min)}, ${num(g.km)} km`;
  function written() {
    $('wWhen').textContent = pick ? `${day(pick.from)} to ${day(pick.to)}` : `${N} days, starting and ending in ${home}.`; $('wPrice').innerHTML = `<b>${DT.inr(pick ? pick.price : p.price)}</b> per person, twin sharing`;
    $('wDays').innerHTML = plan.days.map((d, i) => `<li><div class="w-n"><b>Day ${i + 1}</b>${pick ? `<span>${day(plus(pick.from, i))}</span>` : ''}<a href="#journey" data-day="${i}">See on map</a></div><div class="w-b"><h3>${d.title}</h3>${d.legs.map(g => `<p class="w-go"><time>${clock(g.dep)}</time><span>${moveText(g)}<small>${facts(g)}</small></span></p>`).join('')}<ul>${d.todo.map(t => `<li>${t}</li>`).join('')}</ul>${d.stay ? `<p class="w-stay">Night: ${d.stay}</p>` : ''}</div>${d.photo ? `<img src="${DT.img(p.place, d.photo, 1)}" alt="${place.caps[d.photo - 1]}" loading="lazy">` : ''}</li>`).join('');
  }
  $('wInc').innerHTML = p.inc.map(t => `<li>${t}</li>`).join('');
  const like = k => (k.place === p.place ? 2 : 0) + (k.type === p.type ? 1 : 0);
  $('also').innerHTML = DT.packages.filter(k => k !== p).sort((a, b) => like(b) - like(a)).slice(0, 3).map(DTC.card).join('');

  /* ---------- the scroll: every move and every stay gets a stretch of the page ---------- */
  const segs = [{ type: 'over', len: .6 }];
  plan.days.forEach((d, i) => { d.legs.forEach(g => segs.push({ type: 'move', g, day: i, len: .56 + Math.min(.24, g.km / 4000) })); segs.push({ type: 'stay', day: i, at: d.at, len: d.stay ? .62 : .4 }); });
  segs.push({ type: 'end', len: .5 });
  let U = 0; segs.forEach(s => { s.u = U; U += s.len; });
  const dayU = plan.days.map((d, i) => segs.find(s => s.day === i).u), lastU = segs[segs.length - 1].u;
  let last = -1, shown = '', cur = null, box = { t: 0, h: 2, s: 1 }, whole, nodes; const user = { k: 1 }, face = { f: 1 }, me = { x: 0, y: 0, r: 0, shape: 'pin', f: 1 };

  // how close the camera sits at each stop and along each move
  function frame() {
    const W = $('jStage').clientWidth, H = $('jStage').clientHeight, m = small(), nav = m ? 68 : 84, left = m ? 0 : Math.min(480, W * .36) + 60; v.size(W, H);
    v.eye.x = (left + W - (m ? 0 : 90)) / 2; v.eye.y = m ? nav + 50 + (H * .54 - nav - 60) / 2 : nav + (H - nav) / 2 + 20;
    const w = m ? W * .7 : (W - left - 90) * .66, h = m ? H * .26 : H * .56; legs.forEach(g => { g.fit = v.fit(g.pts, w, h, 26); }); whole = v.fit(legs.flatMap(g => g.pts), w * 1.12, h * 1.12, 6);
    const near = {}; for (const g of legs) for (const s of [g.a, g.b]) near[s] = Math.max(near[s] || 0, g.fit.k); const stay = s => clamp(3, 9, near[s] * .8); scatter(stay);
    nodes = segs.map((s, i) => { const a = segs[i - 1]; if (!a) return whole.k; if (s.type === 'move' && a.type === 'move') return Math.min(stay(s.g.a), 2 * Math.max(s.g.fit.k, a.g.fit.k)); return stay(s.type === 'move' ? s.g.a : s.type === 'stay' ? s.at : plan.from); });
    nodes.push(whole.k); last = -1;
  }
  const mix = (a, b, t) => a * Math.pow(b / a, t), ease = t => t * t * (3 - 2 * t);
  function put(a, shape, r = 0, f = 1) { me.x = a.x; me.y = a.y; me.shape = shape; me.r = r; if (f !== me.f) { me.f = f; gsap.to(face, { f, duration: still ? 0 : .3, overwrite: true }); } }
  function show(u) {
    let i = segs.length - 1; while (i && segs[i].u > u) i--; const s = segs[i], t = clamp(0, 1, (u - s.u) / s.len), o = spot[plan.from]; let c; cur = s;
    if (s.type === 'over') { const e = ease(clamp(0, 1, (t - .3) / .7)); c = { x: whole.x + (o.x - whole.x) * e, y: whole.y + (o.y - whole.y) * e, k: mix(whole.k, nodes[1], e) }; put(o, 'pin'); }
    else if (s.type === 'end') { const e = ease(clamp(0, 1, t / .7)); c = { x: o.x + (whole.x - o.x) * e, y: o.y + (whole.y - o.y) * e, k: mix(nodes[i], whole.k, e) }; put(o, 'pin'); }
    else if (s.type === 'stay') { const a = spot[s.at]; c = { x: a.x, y: a.y, k: mix(nodes[i], nodes[i + 1], ease(t)) }; put(a, 'pin'); }
    else {
      const g = s.g, e = ease(clamp(0, 1, (t - .05) / .9)), P = along(g, e), k = Math.sqrt(Math.sin(Math.PI * t)); g.t = e;
      c = { x: P.x + (g.fit.x - P.x) * k * .55, y: P.y + (g.fit.y - P.y) * k * .55, k: mix(mix(nodes[i], nodes[i + 1], t), g.fit.k, k) };
      const b = along(g, e - .06), f = along(g, e + .06), dx = f.x - b.x, dy = f.y - b.y, side = dx < 0 ? -1 : 1;
      if (g.m === 'fly') put(P, 'plane', Math.atan2(dy, dx) * 57.3); else if (g.m === 'walk') put(P, 'pin'); else put(P, how[g.m][1], clamp(-16, 16, Math.atan2(dy, Math.abs(dx)) * 57.3) * side, side);
      $('jTag').innerHTML = `<b>${clock(g.dep + g.min * e)}</b>${num(Math.round(g.km * e))} of ${num(g.km)} km`;
    }
    v.set({ x: c.x, y: c.y, k: clamp(.15, 40, c.k * user.k) }); $('jTag').classList.toggle('on', s.type === 'move'); panel(s, t);
    $('jRail').style.setProperty('--p', clamp(0, 1, (u - dayU[0]) / (lastU - dayU[0])).toFixed(3));
  }

  /* ---------- text beside the map ---------- */
  function panel(s, t) {
    const key = s.day === undefined ? s.type : 'd' + s.day, el = $('jPanel'), d = plan.days[s.day];
    if (key !== shown) {
      shown = key; el.classList.toggle('brief', !d);
      el.innerHTML = `<div>${s.type === 'over' ? `<h2>The whole trip, <em>on one map</em></h2><p>${N} days and ${num(total)} km, starting in ${home}. Keep scrolling to travel it.</p>`
        : s.type === 'end' ? `<h2>And you are <em>home</em></h2><p>${N} days, ${num(total)} km. ${pick ? `You leave on ${day(pick.from)}.` : 'Pick a date to see it on every day of the plan.'}</p><a class="btn" href="${pick ? '#plan' : '#dates'}">${pick ? 'Enquire' : 'Choose a date'}</a>`
        : `<p class="j-day"><b>Day ${s.day + 1}</b>${pick ? day(plus(pick.from, s.day)) : `of ${N}`}</p><h3>${d.title}</h3><ol>${d.legs.map(g => `<li><time>${clock(g.dep)}</time><span>${moveText(g)}<small>${facts(g)}</small></span></li>`).join('')}${d.todo.map(x => `<li><i></i><span>${x}</span></li>`).join('')}</ol>${d.stay ? `<p class="j-stay">Night: ${d.stay}</p>` : ''}`}</div>`;
      el.scrollTop = 0; if (!still) gsap.from(el.firstChild.children, { y: 18, opacity: 0, duration: .55, stagger: .05, ease: 'power3.out' });
      const rail = $('jRail'), bs = $$('button', rail); bs.forEach((b, i) => { b.classList.toggle('now', i === s.day); b.classList.toggle('past', s.type === 'end' || i < s.day); if (i === s.day) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (small()) rail.scrollTo({ left: bs[s.day || 0].offsetLeft - rail.clientWidth / 2 + 20, behavior: still ? 'auto' : 'smooth' });
      if (d && d.photo) { const im = $('jPhoto').firstElementChild; im.src = DT.img(p.place, d.photo, 1); im.alt = place.caps[d.photo - 1]; }
    }
    if (d) { const n = s.type === 'move' ? d.legs.indexOf(s.g) : d.legs.length + Math.min(d.todo.length - 1, Math.floor(t * d.todo.length)); const li = $$('li', el); if (small()) el.scrollTop = n > 1 ? li[n].offsetTop - el.clientHeight * .6 : 0; li.forEach((l, i) => { l.classList.toggle('now', i === n); l.classList.toggle('was', i < n); }); }
    $('jPhoto').classList.toggle('on', s.type === 'stay' && !!d.photo && (still || (t > .04 && t < .97)));
  }

  // the country around each stop: a scatter of the same small drawings, peaks around a pass, palms around a beach
  let wild = []; const kinds = { peak: ['peak', 'peak'], gompa: ['peak', 'peak'], pine: ['pine', 'peak'], boat: ['pine', 'pine'], tea: ['tea', 'pine'], palm: ['palm', 'palm'], dune: ['dune', 'dune'], temple: ['pine', 'temple'], fort: ['dune', 'dune'] };
  function scatter(near) {
    wild = []; stops.forEach((id, n) => { const a = spot[id], K = kinds[a.icon], k = near(id); if (!K) return;
      for (let i = 0; i < 9; i++) { const g = i * 2.4 + n * 1.7, r = (120 + i * 34) / k, x = a.x + Math.cos(g) * r, y = a.y + Math.sin(g) * r * .8;
        if (v.onLand(x, y) && !legs.some(l => l.m !== 'fly' && l.pts.some(q => Math.hypot(q[0] - x, q[1] - y) < 34 / k))) wild.push({ x, y, k, icon: K[i % 3 ? 0 : 1], s: .34 + (i * 7 % 5) * .05 }); } });
  }

  /* ---------- drawn on the map ---------- */
  v.layers.push(c => {
    if (!cur) return; const d = $('jCanvas').width / v.W, n = cur.type === 'move' ? legs.indexOf(cur.g) : cur.type === 'end' ? legs.length : cur.type === 'stay' ? legs.filter(g => g.day <= cur.day).length : 0;
    c.setTransform(d, 0, 0, d, 0, 0);
    for (const t of wild) { const a = clamp(0, 1, (v.cam.k / t.k - .45) * 2.4) * .5, s = v.toScreen(t.x, t.y); if (a > 0 && s.x > -40 && s.x < v.W + 40 && s.y > -10 && s.y < v.H + 40) v.icon(t.icon, s.x, s.y, t.s * Math.min(1.5, v.cam.k / t.k), a); }
    legs.forEach((g, i) => { if (i >= n) v.curve(g.path, '#8D8199', 1.2, .8, [2, 6]); });
    legs.forEach((g, i) => { if (i < n) v.curve(g.path, '#D9145A', 1.4, .4); });
    if (cur.type === 'move' && cur.g.t > .002) v.curve(cur.g.path, '#D9145A', 2.4, 1, [cur.g.len * cur.g.t * v.cam.k, 1e6]);
    c.setTransform(d, 0, 0, d, 0, 0); const hot = cur.type === 'stay' ? [cur.at] : cur.type === 'move' ? [cur.g.b, cur.g.a] : [plan.from], used = [];
    for (const id of new Set([...hot, ...stops])) {
      const a = spot[id], s = v.toScreen(a.x, a.y); if (s.x < -60 || s.y < -20 || s.x > v.W + 60 || s.y > v.H + 60) continue;
      c.fillStyle = '#fff'; c.strokeStyle = '#D9145A'; c.lineWidth = 1.6; c.beginPath(); c.arc(s.x, s.y, 4, 0, 7); c.fill(); c.stroke();
      const b = [s.x - 58, s.y - 12, s.x + 66, s.y + 34]; if (used.some(k => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1])) continue; used.push(b); v.block.push(b);
      if (v.cam.k > .9) v.icon(a.icon, s.x + 46, s.y - 4, .62); v.label(a.name, s.x, s.y + 22, { align: 'center', font: 'italic 600 20px Cormorant, serif' });
    }
  });
  v.onPaint = () => { const s = v.toScreen(me.x, me.y), m = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; $('jPhoto').style.transform = m; $('jTag').style.transform = m + ' translateX(-50%)'; };

  /* ---------- moving through it ---------- */
  const uNow = () => clamp(0, U, (scrollY - box.t) / Math.max(1, box.h - box.s) * U), yOf = u => box.t + u / U * (box.h - box.s) + 2;
  gsap.ticker.add(() => { if (!nodes || v.shown === false) return; const u = uNow(); if (Math.abs(u - last) > 1e-4) { last = u; show(u); } }, false, true); // runs before the map paints
  $('jRail').innerHTML = plan.days.map((d, i) => `<button type="button" data-day="${i}" aria-label="Day ${i + 1}: ${d.title}">${i + 1}</button>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; e.preventDefault(); e.stopPropagation(); stop(); DTC.scrollTo(yOf(dayU[+b.dataset.day] + .02), { duration: 1.4 }); }, true);
  let play = null; const btn = $('jPlay');
  function stop() { if (play) { play.kill(); play = null; btn.textContent = 'Play the trip'; } }
  btn.onclick = () => {
    if (play) return stop(); const o = { y: uNow() > U - .1 ? yOf(0) : Math.max(scrollY, yOf(0)) }, end = yOf(U) - 4; btn.textContent = 'Pause';
    play = gsap.to(o, { y: end, duration: (end - o.y) / (box.h - box.s) * U * 3.4, ease: 'none', onUpdate: () => lenis ? lenis.scrollTo(o.y, { immediate: true }) : window.scrollTo(0, o.y), onComplete: stop });
  };
  ['wheel', 'touchstart', 'keydown'].forEach(n => addEventListener(n, e => { if (play && !(e.target.closest && e.target.closest('#jPlay'))) stop(); }, { passive: true }));
  const zoom = f => gsap.to(user, { k: clamp(.35, 4, f ? user.k * f : 1), duration: still ? 0 : .45, ease: 'power2.out', overwrite: true, onUpdate: () => { last = -1; } });
  $('zIn').onclick = () => zoom(1.6); $('zOut').onclick = () => zoom(1 / 1.6); $('zAll').onclick = () => zoom(0);
  new IntersectionObserver(es => { v.shown = es[es.length - 1].isIntersecting; last = -1; v.redraw(); }).observe($('jStage'));

  /* ---------- enquiry ---------- */
  const flat = groups.flatMap(g => g.l); DTC.dawn();
  DTC.form([{ id: 'fTrip', label: 'Trip', options: DT.packages.map(k => [k.id, k.name]) }, { id: 'fDate', label: 'Leaving', options: [['', 'Flexible'], ...flat.map((d, i) => [i, day(d.from)])] }]);
  const syncForm = () => { $('fTrip').value = p.id; $('fTrip').dtSync(); $('fDate').value = pick ? flat.indexOf(pick) : ''; $('fDate').dtSync(); }; syncForm();

  /* ---------- where the traveller goes ---------- */
  const secs = {}; let vh = innerHeight;
  const measure = () => { vh = innerHeight; for (const id of ['journey', 'plan']) { const r = $(id).getBoundingClientRect(); secs[id] = { t: r.top + scrollY, b: r.bottom + scrollY }; } box = { t: secs.journey.t, h: $('journey').offsetHeight, s: $('jStage').offsetHeight }; last = -1; };
  const target = top => { const s = v.toScreen(me.x, me.y), z = small() ? .62 : .82; return me.shape === 'pin' ? { x: s.x, y: s.y + top - 33 * z, s: z, r: 0, f: 1, shape: 'pin' } : { x: s.x, y: s.y + top - (me.shape === 'plane' ? 0 : 16 * z), s: z, r: me.r, f: face.f || .01, shape: me.shape }; };
  function scenes() {
    const y = scrollY, S = secs; let s;
    if (y < vh * .5) { const a = at($('heroStop')); s = { name: 'hero', x: a.x, y: a.y, r: 0, s: a.w / 28, shape: 'drop', glide: 1 }; }
    else if (y > S.journey.t - vh * .45 && y < S.journey.b - vh * .6) s = { name: 'journey', ...target(y < S.journey.t ? S.journey.t - y : Math.min(0, S.journey.b - box.s - y)), glide: .9 };
    else if (y < S.plan.t - vh * .5) s = DTC.dock(); else s = DTC.sun();
    return DTC.settle(s);
  }
  dates(); written(); $('journey').style.height = `calc(${(U * 100).toFixed(0)}vh + 100svh)`;
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(() => {
    let mem = 0; try { mem = +(sessionStorage['dt-' + p.id] || 0); } catch {} const kind = (performance.getEntriesByType('navigation')[0] || {}).type;
    frame(); measure(); DTC.navTheme(); DTC.reveals();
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
