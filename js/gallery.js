/* Swipe gallery. The next photo arrives behind a delta-shaped edge that follows your finger. */
window.DTGallery = function (root, slides) {
  let cur = 0, inc = -1, dir = 1, busy = false, tween = null;
  const n = slides.length, mod = i => (i + n) % n;
  root.innerHTML = slides.map((s, i) => `<figure data-i="${i}"><figcaption>${s.cap}</figcaption></figure>`).join('') +
    `<div class="edge"></div><div class="ctl"><button class="round" type="button" aria-label="Previous photo"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="round" type="button" aria-label="Next photo"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
  const figs = [...root.querySelectorAll('figure')], edge = root.querySelector('.edge');
  const [bPrev, bNext] = root.querySelectorAll('.ctl button');

  function load(i) {
    const f = figs[i], s = slides[i];
    if (f.dataset.on) return; f.dataset.on = 1;
    let m;
    if (s.video) { m = document.createElement('video'); m.muted = m.loop = m.playsInline = true; m.poster = s.poster; m.preload = 'auto'; m.src = s.video; }
    else { m = new Image(); m.decoding = 'async'; m.src = s.src; m.alt = s.cap; }
    m.draggable = false; f.prepend(m);
  }
  const media = i => figs[i].firstElementChild;
  function settle() {
    figs.forEach((f, i) => { f.className = i === cur ? 'cur' : ''; f.style.clipPath = ''; const m = f.querySelector('img,video'); if (m) m.style.transform = '';
      if (m && m.pause) i === cur && !root.dataset.idle ? m.play().catch(() => {}) : m.pause(); });
    edge.style.visibility = 'hidden'; inc = -1; busy = false;
    load(mod(cur + 1)); load(mod(cur - 1));
  }
  // p: 0 = not started, 1 = fully arrived. Tip leads, shoulders follow.
  function shape(e, d) {
    const k = 26, t = 100 + k - e * (100 + 2 * k); // tip x
    return d > 0 ? `polygon(${t + k}% 0,140% 0,140% 100%,${t + k}% 100%,${t}% 50%)`
                 : `polygon(${100 - t - k}% 0,-40% 0,-40% 100%,${100 - t - k}% 100%,${100 - t}% 50%)`;
  }
  function draw(p) {
    const f = figs[inc];
    f.style.clipPath = shape(p, dir);
    edge.style.clipPath = shape(Math.min(1, p + .07 * Math.sin(Math.PI * Math.min(1, p * 1.02)) + .015), dir);
    media(inc).style.transform = `translateX(${(1 - p) * 14 * dir}%) scale(${1.12 - .12 * p})`;
    media(cur).style.transform = `translateX(${-p * 9 * dir}%) scale(${1 + .05 * p})`;
  }
  function begin(d) {
    dir = d; inc = mod(cur + d); load(inc);
    figs[inc].classList.add('inc'); edge.style.visibility = 'visible'; busy = true; draw(0);
  }
  function finish(from, ok) {
    const o = { p: from };
    tween = gsap.to(o, { p: ok ? 1 : 0, duration: ok ? .35 + .6 * (1 - from) : .4, ease: ok && from === 0 ? 'power3.inOut' : 'power3.out',
      onUpdate: () => draw(o.p), onComplete: () => { if (ok) cur = inc; settle(); } });
  }
  const go = d => { if (busy || n < 2) return; begin(d); finish(0, true); };
  bNext.onclick = () => go(1); bPrev.onclick = () => go(-1);

  let sx = 0, down = false, p = 0;
  root.onpointerdown = e => { if (busy || e.target.closest('button')) return; down = true; sx = e.clientX; p = 0; };
  root.onpointermove = e => {
    if (!down) return; const dx = e.clientX - sx;
    if (inc < 0) { if (Math.abs(dx) < 6) return; root.setPointerCapture(e.pointerId); begin(dx < 0 ? 1 : -1); }
    p = gsap.utils.clamp(0, 1, -dx * dir / (root.clientWidth * .85)); draw(p);
  };
  const up = () => { if (!down) return; down = false; if (inc >= 0) finish(p, p > .16); };
  root.onpointerup = root.onpointercancel = up;

  load(0); settle();
  return { go, stop() { tween && tween.kill(); root.dataset.idle = 1; figs.forEach(f => { const v = f.querySelector('video'); v && v.pause(); }); },
           play() { delete root.dataset.idle; const m = figs[cur].querySelector('video'); m && m.play().catch(() => {}); } };
};
