/* The "layered dawn" logo: a sun over sunset-coloured waves inside a delta.
   The small static marks live in index.html; this builds the layered version used by the intro and the closing section. */
window.DTLogo = (() => {
  const pal = ['#ffd9a0', '#ffb27a', '#f97e6b', '#e0165a', '#8d1458', '#3b1c4f', '#0c2a3a'];
  const tri = 'M46.6 8.5Q50 2.5 53.4 8.5L95.5 84Q99 91 91 91H9Q1 91 4.5 84Z';
  const wave = j => { let d = ''; for (let x = -250; x <= 350; x += 4) { const y = 44 + j * 8.6 + (5.5 - j * .35) * Math.sin(x / 100 * 2 * Math.PI * (.85 + .07 * j) + j * 1.25) - (j % 2 ? 3 : -1) * Math.sin(x / 100 * Math.PI * 3 + j); d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(2); } return d + 'V700H-250Z'; };
  // id keeps gradient names unique; dark swaps the last tone so the base shows on an ink background
  function build(svg, id, dark) {
    const c = dark ? [...pal.slice(0, 6), '#0f5f6b'] : pal;
    let defs = `<clipPath id="${id}c"><path class="tri" d="${tri}"/></clipPath><linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop stop-color="#0f5f6b"/><stop offset=".3" stop-color="#e8a08a"/><stop offset=".55" stop-color="#ffd9a0"/></linearGradient>`, l = '';
    for (let j = 0; j < 6; j++) {
      defs += `<linearGradient id="${id}${j}" gradientUnits="userSpaceOnUse" x1="${j % 2 ? 95 : 5}" x2="${j % 2 ? 5 : 95}" y1="${40 + j * 8}" y2="${62 + j * 8}"><stop stop-color="${c[j]}"/><stop offset="1" stop-color="${c[j + 1]}"/></linearGradient>`;
      l += `<path class="lay" d="${wave(j)}" fill="url(#${id}${j})"/>`;
    }
    svg.innerHTML = `<defs>${defs}</defs><g class="art"><g clip-path="url(#${id}c)"><rect x="-300" y="-600" width="700" height="1300" fill="url(#${id}s)"/><circle class="sun" cx="50" cy="40" r="8.500" fill="#fff3d6"/>${l}</g></g>`;
    return { art: svg.querySelector('.art'), tri: svg.querySelector('.tri'), sun: svg.querySelector('.sun'), layers: [...svg.querySelectorAll('.lay')] };
  }
  const cl = t => Math.min(1, Math.max(0, t)), out = t => 1 - (1 - cl(t)) ** 4, io = t => (t = cl(t)) < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, mix = (a, b, t) => a + (b - a) * t;
  // colours fill the page (0-1.3), then gather into the triangle (1.5-3.1); mark = final box of the logo mark
  function draw(p, t, W, H, mark) {
    const g = io((t - 1.5) / 1.6), x = out((t - 2.45) / 1.05), s = Math.exp(mix(Math.log(Math.max(H / 84, W / 230)), Math.log(mark.w / 100), g));
    const cx = mix(W / 2, mark.x, x), cy = mix(H / 2, mark.y, g), k = Math.exp(mix(Math.log(9), 0, g));
    p.art.setAttribute('transform', `translate(${cx - 50 * s} ${cy - 50 * s}) scale(${s})`);
    p.tri.setAttribute('transform', `translate(50 60) scale(${k}) translate(-50 -60)`);
    p.sun.setAttribute('transform', `translate(0 ${mix(45, 0, out((t - .1) / 1.5))})`);
    p.layers.forEach((l, j) => l.setAttribute('transform', `translate(${(j % 2 ? 1 : -1) * mix(38, 0, out(t / 3.1))} ${mix(75, 0, out((t - j * .09) / 1.1))})`));
    return x;
  }
  return { build, draw, out };
})();
