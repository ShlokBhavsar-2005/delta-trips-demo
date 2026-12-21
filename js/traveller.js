/* The one element that stays with you: a drop that becomes a plane, a pin, a train, a bus, a car, a boat and a button. */
window.DTTraveller = (() => {
  gsap.registerPlugin(MorphSVGPlugin);
  const el = document.getElementById('traveller'), body = document.getElementById('tv-body');
  const shapes = {
    drop: 'M0-14C7.7-14 14-7.7 14 0 14 7.7 7.7 14 0 14-7.7 14-14 7.7-14 0-14-7.7-7.7-14 0-14Z',
    plane: 'M56 0C56-3.2 48-5.6 38-5.6H14L-14-46H-23L-10-5.6H-34L-46-18H-53L-47-3.5C-49-2-49 2-47 3.5L-53 18H-46L-34 5.6H-10L-23 46H-14L14 5.6H38C48 5.6 56 3.2 56 0Z',
    jet: 'M61 4C57-6 47-11 34-11H-40L-55-37H-66L-58-9C-60-5-58-2-52 1L-38 7C-20 10 30 11 46 10 56 9.500 62 8 61 4Z',
    train: 'M-54-38H-16V-33H-20V-16H0V-20C0-26 10-26 10-20V-16H26V-27L23-34H37L34-27V-16C42-15 46-9 46-2V10L57 23H-50V-33H-54Z',
    bus: 'M-57-26C-57-31-54-33-49-33H44C50-33 53-29 54-24L58 0V16C58 19 56 21 53 21H-53C-56 21-57 19-57 16Z',
    car: 'M-51 2C-51-5-47-8-39-9L-32-10-18-26C-16-28-14-29-11-29H15C19-29 21-28 24-25L36-10C48-9 54-6 55 2V12C55 15 53 17 50 17H-47C-50 17-51 15-51 12Z',
    boat: 'M-60-12C-54 2-46 8-36 8L-34 8C-34-14-22-25 0-25 22-25 32-14 32 8 44 8 54 0 60-16 58 10 46 22 30 22H-32C-48 22-60 10-60-12Z',
    pin: 'M0 33C-5 20-21 8-21-9A21 21 0 0 1 21-9C21 8 5 20 0 33Z',
    ask: 'M0-31C18-31 32-19 32-3 32 13 18 25 0 25-4 25-8 24.500-11 23.500L-25 31-22 17C-28 12-32 5-32-3-32-19-18-31 0-31Z',
  };
  const parts = { plane: ['tv-plane'], jet: ['tv-jet', 'tv-trail'], train: ['tv-train', 'tv-coaches'], bus: ['tv-bus'], car: ['tv-car'], boat: ['tv-boat'], pin: ['tv-pin'], ask: ['tv-ask'], drop: [] };
  const all = [...el.querySelectorAll('.tv-part')];
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  let shape = 'drop', scene = '', scenes = () => null, live = false, last = '';
  const pos = { x: 0, y: 0, r: 0, s: 1, f: 1 };           // what is on screen
  const off = { x: 0, y: 0, r: 0, s: 0, f: 0, t: 1 };     // offset left over from the previous scene, decays to 0
  let squash = 1, movingUntil = 0, moving = false;

  function morph(to) {
    if (to === shape) return; shape = to;
    const on = parts[to]; el.classList.toggle('line', /plane|jet|train|bus|car|boat/.test(to));
    all.forEach(p => p.classList.toggle('on', on.includes(p.id)));
    gsap.to(body, { morphSVG: { shape: shapes[to], map: 'complexity' }, duration: reduce ? 0 : .62, ease: 'power2.inOut', overwrite: true });
    if (!reduce) gsap.fromTo({ v: 1 }, { v: 1 }, { v: 0, duration: .62, ease: 'none', onUpdate() { const q = this.targets()[0].v; squash = 1 - .2 * Math.sin(Math.PI * q); } });
  }
  function tick(time, dt) {
    if (!live) return;
    const t = scenes(); if (!t) return;
    if (t.name !== scene) {                                // new scene: glide from wherever we are
      if (scene) { off.x = pos.x - t.x; off.y = pos.y - t.y; off.r = ((pos.r - t.r + 540) % 360) - 180; off.s = pos.s - t.s; off.f = pos.f - (t.f || 1);
        gsap.killTweensOf(off); off.t = 1; gsap.to(off, { t: 0, duration: reduce ? 0 : (t.glide || 1), ease: 'power3.inOut' }); }
      else off.t = 0;
      scene = t.name;
    }
    morph(t.shape);
    const o = off.t, nx = t.x + off.x * o, ny = t.y + off.y * o - Math.sin(Math.PI * o) * Math.min(90, Math.abs(off.x) * .16);
    const speed = Math.abs(nx - pos.x) + Math.abs(ny - pos.y) + (t.speed || 0);
    pos.x = nx; pos.y = ny; pos.r = t.r + off.r * o; pos.s = t.s + off.s * o; pos.f = (t.f || 1) + off.f * o;
    if (speed > .6) movingUntil = time + .25;
    const m = time < movingUntil;
    if (m !== moving) { moving = m; el.classList.toggle('moving', m); }
    // a drop stretches with speed, vehicles don't
    const st = t.shape === 'drop' ? Math.min(.35, speed * .012) : 0;
    const css = `translate(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px) rotate(${pos.r.toFixed(1)}deg) scale(${(pos.s * pos.f * squash * (1 - st * .5)).toFixed(3)},${(pos.s * squash * (1 + st)).toFixed(3)})`;
    if (css !== last) el.style.transform = last = css;
  }
  gsap.ticker.add(tick);
  return {
    pos, start(fn, from) { scenes = fn; if (from) { Object.assign(pos, from); scene = 'from'; } live = true; el.style.visibility = 'visible'; },
    get scene() { return scene; }, get shape() { return shape; },
  };
})();
