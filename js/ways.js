/* Getting there: a line-drawn India scrolls sideways while the traveller stays put and changes vehicle. */
window.DTWays = (() => {
  const sec = document.getElementById('ways'), stick = sec.querySelector('.ways-stick'), world = document.getElementById('waysWorld'), art = document.getElementById('waysArt');
  const far = document.createElement('div'); far.className = 'ways-far'; stick.insertBefore(far, world);
  const FAR = .55, S = Math.sin, INK = '#211630', ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  let W = 0, H = 0, amp = 1, prog = 0, lastP = -1, lastX = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n1 = v => v.toFixed(1);

  // height of the route line at world position x (0..4 legs), as a fraction of the screen
  const ground = x => .82 + ss(.8, 1.2, x) * (1 - ss(1.8, 2.2, x)) * .012 * amp * S(x * 13) + ss(1.8, 2.2, x) * (1 - ss(2.8, 3, x)) * .024 * amp * S(x * 11 + 1);
  const route = x => { const land = ss(.52, 1.02, x); return (.66 + .018 * S(x * 9)) * (1 - land) + ground(x) * land; };
  const along = (f, a, b, o) => { let d = ''; for (let x = a; x <= b + 1e-6; x += .012) d += (d ? 'L' : 'M') + n1(x * W) + ' ' + n1(f(x) * H + o); return d; };
  const ln = (d, w = 1, o = 1, fill = 'none', x = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-opacity="${o}" ${x}/>`;
  const put = (x, y, s, h, flip = 1) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s * flip} ${s})">${h}</g>`;

  // an engraved mountain: jagged outline, a ridge line, hatching on the shaded face
  function peak(cx, base, w, h) {
    const side = (sg, pw) => Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 9, j = i < 8 ? 1 : 0; return [cx + sg * w * t * .5 + (rnd() - .5) * w * .05 * j, base - h * (1 - t) ** pw + (rnd() - .5) * h * .05 * j]; });
    const L = side(-1, 1.12), R = side(1, 1.06), M = Array.from({ length: 8 }, (_, i) => [cx + (i % 2 ? 1 : -1) * w * .018 * i + w * .015 * i, base - h + h * .78 * i / 7]);
    const p = a => a.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L');
    let d = ''; for (let i = 0; i < 32; i++) { const t = .05 + i / 34, k = Math.min(6, Math.floor(t * 7)), u = t * 7 - k, x = M[k][0] + (M[k + 1][0] - M[k][0]) * u, y = M[k][1] + (M[k + 1][1] - M[k][1]) * u, len = w * .3 * t * (.35 + rnd() * .55); d += `M${n1(x)} ${n1(y)}l${n1(len)} ${n1(len * h / w * 1.45)}`; }
    return ln(`M${p([...L].reverse())}L${cx} ${base - h}L${p(R)}Z`, 1.1, .85, '#fff') + ln('M' + p(M), .9, .7) + ln(d, .6, .5);
  }
  // contour-lined hills: each row hides the one behind
  function hills(a, b, base, h, rows, sd, o) { let g = ''; for (let r = 0; r < rows; r++) { let d = ''; for (let x = a; x <= b + .001; x += .012) { const e = Math.min(1, (x - a) * 3.4, (b - x) * 3.4), k = 1 - r / rows; d += (d ? 'L' : 'M') + n1(x * W) + ' ' + n1(base - h * k * e * (.62 + .3 * S(x * 6.2 + sd) + .16 * S(x * 14 + sd * 2 + r * .18)) + r * 1.2); } g += `<path d="${d}V${H + 9}H${n1(a * W)}Z" fill="#fff"/>` + ln(d, r ? .7 : 1.1, r ? o * .6 : o); } return g; }
  const cloud = (x, y, s) => put(x, y, s, ln('M-66 14H58A15 15 0 0 0 54-16 24 24 0 0 0 18-27 28 28 0 0 0-34-20 17 17 0 0 0-66 14Z', 1.1 / s, .8, '#fff') + ln('M-20-14A17 17 0 0 1 6-18M30-12A14 14 0 0 1 46-8M-90 24H-30M-6 24H84M-52 33H12', .8 / s, .45));
  const pine = (x, y, s) => put(x, y, s, ln('M0 0V-62M0-60L-6-49M0-60L6-49M0-51L-10-38M0-51L10-38M0-41L-14-26M0-41L14-26M0-30L-17-13M0-30L17-13M0-19L-12-6M0-19L12-6', 1 / s, .75));
  const tree = (x, y, s) => put(x, y, s, ln('M0 0C0-14-2-20-10-30M0-14C2-22 6-26 12-32', 1.1 / s, .75) + ln('M-30-31C-40-34-35-46-25-45-22-55-8-59 1-54 10-60 24-56 27-47 38-46 38-33 28-31Z', 1 / s, .75, '#fff') + ln('M-18-40q5-5 10 0M2-46q5-5 10 0M10-37q5-4 9 0M-6-35q4-4 8 0', .7 / s, .5));
  function palm(x, y, s, l) {
    let f = '', r = '';
    for (const [dx, dy] of [[-44, -8], [-34, -30], [-10, -36], [20, -36], [42, -22], [46, 6], [-36, 14]]) { const mx = dx * .5, my = dy * .5 - 14, ey = dy + 12; f += `M16-88q${mx} ${my} ${dx} ${ey}`; for (let i = 2; i < 8; i++) { const t = i / 8, u = 1 - t; f += `M${n1(16 + 2 * u * t * mx + t * t * dx)} ${n1(-88 + 2 * u * t * my + t * t * ey)}l${n1(dx * .06)} ${n1(9 * (1 - t * .5))}`; } }
    for (let i = 1; i < 9; i++) r += `M${n1(i * 1.9 - 2)} ${n1(-i * 9.6)}l5 1`;
    return put(x, y, s, ln('M-4 0C-2-32 4-62 14-87H18C10-60 5-30 5 0Z', 1 / s, .85, '#fff') + ln(r, .6 / s, .55) + ln(f, .8 / s, .8), l);
  }
  function fort(x, y, s) {
    let walls = '', fine = '', slits = '', win = '';
    for (let i = 0; i < 7; i++) { const a = -210 + i * 60; walls += ln(`M${a + 26} 0V-56H${a + 62}V0`, 1 / s, .8, '#fff'); for (let k = 0; k < 6; k++) fine += `M${a + 28 + k * 6} -56v-5h3v5`; }
    for (let i = 0; i < 8; i++) { const a = -218 + i * 60, h = 74 + (i % 2) * 14; walls += ln(`M${a} 0L${a + 3}-${h}H${a + 31}L${a + 34} 0`, 1 / s, .9, '#fff'); fine += `M${a + 3} -${h - 9}H${a + 31}M${a + 2} -${h - 40}H${a + 32}`; for (let k = 0; k < 5; k++) fine += `M${n1(a + 4 + k * 5.6)} -${h}q1.8-7 3.6 0`; slits += `M${a + 14} -${h - 28}v-7a3 3 0 0 1 6 0v7Z`; }
    for (let i = 0; i < 9; i++) win += `M${i * 16 - 64} -94v-9a4 4 0 0 1 8 0v9Z`; for (let i = 0; i < 4; i++) win += `M${i * 11 - 14} -117v-8a3 3 0 0 1 6 0v8Z`;
    return put(x, y, s, ln('M-70-60V-134H-20V-150H30V-134H76V-60Z', 1 / s, .85, '#fff') + ln('M-62-134q8-17 16 0M-14-150q19-34 38 0M5-167v-9M46-134q9-17 18 0M-70-112H76M-20-134H30', .8 / s, .8) + ln(win, .7 / s, .7) + walls + ln(fine, .7 / s, .6) + ln(slits, .7 / s, .7));
  }

  function build() {
    W = stick.clientWidth; H = stick.clientHeight; amp = Math.min(1, Math.max(.4, W / 1100)); seed = 7;
    const top = H * .38, h = H - top, sc = Math.min(1.2, Math.max(.6, W / 1250));
    const rise = x => 1.03 - (1.03 - ground(x)) * ss(.6, 1.0, x);
    let g = ln(`${along(rise, .55, 3.0, 5)}C${3.03 * W} ${H * .85} ${3.02 * W} ${H * .93} ${3.09 * W} ${H + 6}L${.55 * W} ${H + 6}Z`, 1, .8, '#fff'), c = '', wv = '', po = '', wi = '';
    for (let r = 1; r < 7; r++) c += along(x => Math.min(1.1, rise(x) + .03 * r + .007 * S(x * 7 + r * .8)), .74 + r * .012, 2.985 + r * .012, 5);
    g += ln(c, .6, .3);
    for (let r = 0; r < 9; r++) for (let i = 0; i < 26; i++) { const x = (3.02 + r * .012 + i * .04 + (r % 2) * .02) * W, y = H * (.835 + r * .019), l = W * (.012 + .012 * rnd()); if (rnd() < .24 || x > 4 * W) continue; wv += `M${n1(x)} ${n1(y)}q${n1(l / 2)}-${n1(3 + r * .5)} ${n1(l)} 0t${n1(l)} 0`; }
    g += ln(`M${3.0 * W} ${H * .826}H${4 * W + 4}`, 1, .7) + ln(wv, .8, .55);
    // flight line, rails, road
    g += ln(along(route, 0, 1, 0), 1.2, .6, 'none', 'stroke-dasharray="1 9" stroke-linecap="round"');
    g += ln(along(ground, 1, 2, 5), 7, .75, 'none', 'stroke-dasharray="1.4 11"') + ln(along(ground, 1, 2, 0) + along(ground, 1, 2, 2.6), 1);
    g += `<path d="${along(ground, 2, 2.985, 8)}" fill="none" stroke="#fff" stroke-width="16"/>` + ln(along(ground, 2, 2.985, 0) + along(ground, 2, 2.985, 16), 1.1) + ln(along(ground, 2.02, 2.97, 8), 1, .7, 'none', 'stroke-dasharray="16 14"');
    for (let i = 0; i < 16; i++) { const x = 1.03 + i * .06 + rnd() * .02; g += pine(x * W, (ground(x) + .075 + rnd() * .085) * H, sc * (.8 + rnd() * .5)); }
    for (let i = 0; i < 7; i++) { const x = 1.04 + i * .155, y = ground(x) * H, t = y - 112 * sc, X = x * W; po += `M${X} ${y}V${t}M${X - 15} ${t + 9}h30M${X - 11} ${t + 18}h22`; if (i < 6) { const n = (x + .155) * W, y2 = ground(x + .155) * H - 112 * sc; for (const k of [-15, 15]) wi += `M${X + k} ${t + 9}Q${(X + n) / 2 + k} ${(t + y2) / 2 + 26} ${n + k} ${y2 + 9}`; } }
    g += ln(po, 1, .75) + ln(wi, .6, .5);
    for (let i = 0; i < 10; i++) { const x = 2.07 + i * .088 + rnd() * .03; g += tree(x * W, (ground(x) + .095 + rnd() * .07) * H, sc * (.65 + rnd() * .4)); }
    g += palm(3.0 * W, H * .85, sc * 1.25, -1) + palm(3.025 * W, H * .84, sc * 1.6, 1) + palm(3.965 * W, H * .85, sc * 1.65, -1);
    art.innerHTML = `<svg width="${W * 4}" height="${h}" viewBox="0 ${top} ${W * 4} ${h}">${g}</svg>`;

    // distant layer
    const fw = W * (1 + 3 * FAR), at = n => W * (.5 + n * FAR), y0 = H * .825; let f = '';
    f += peak(at(.52), H, W * .5 + 160, H * .3) + peak(at(-.5), H, W * .42 + 170, H * .27) + peak(at(.02), H + 6, W * .56 + 200, H * .42) + peak(at(-.24), H + 10, W * .3 + 120, H * .2);
    f += cloud(at(-.66), H * .78, sc * 1.15) + cloud(at(.34), H * .6, sc) + cloud(at(-.12), H * .9, sc * 1.5);
    f += hills(.98, 2.0, y0, H * .22, 9, 1.4, .75);
    f += fort(at(2.04), y0 - H * .02, sc * .92 * Math.min(1, Math.max(.7, W / 900))) + hills(1.45, 2.5, y0 + H * .012, H * .075, 5, 4, .75) + hills(2.16, 2.75, y0 + 6, H * .05, 3, 2.2, .55);
    for (let i = 0; i < 9; i++) f += palm((2.24 + i * .054) * W, y0 - 2, sc * (.5 + rnd() * .22), i % 2 ? 1 : -1);
    far.style.width = fw + 'px'; far.innerHTML = `<svg width="${fw}" height="${h}" viewBox="0 ${top} ${fw} ${h}">${f}</svg>`;
    lastP = -1;
  }

  // called every frame while the section is near the screen
  function update(scroll, top, height, vh) {
    prog = gsap.utils.clamp(0, 1, (scroll - top) / (height - vh));
    if (prog === lastP) return; lastP = prog;
    world.style.transform = `translate3d(${-prog * 3 * W}px,0,0)`; far.style.transform = `translate3d(${-prog * 3 * W * FAR}px,0,0)`;
  }
  function target(offset) {
    const x = prog * 3 + .5, shape = x < 1.02 ? 'jet' : x < 2 ? 'train' : x < 2.97 ? 'bus' : 'boat';
    const y = route(x) * H, e = .012, slope = Math.atan2((route(x + e) - route(x - e)) * H, 2 * e * W) * 57.3;
    const s = Math.min(1.8, Math.max(.92, W / 820)), lift = { jet: 0, train: 32, bus: 27, boat: 12 }[shape];
    const sp = Math.abs(x - lastX) * W; lastX = x;
    return { name: 'ways', x: W * .5, y: y - lift * s + offset, r: shape === 'boat' ? S(x * 40) * 1.5 : shape === 'jet' ? slope * .8 - 3 : slope, s, f: 1, shape, speed: sp };
  }
  return { sec, build, update, target };
})();
