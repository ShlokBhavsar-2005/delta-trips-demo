/* Custom dropdown on top of a real <select>, so the form still works and keyboards and screen readers keep their footing. */
window.DTSelect = (sel, label) => {
  const box = document.createElement('div'); box.className = 'sel';
  const id = sel.id || 's' + Math.random().toString(36).slice(2);
  box.innerHTML = `<button type="button" class="sel-b" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-l"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg></button><div class="sel-p"><ul id="${id}-l" role="listbox" data-lenis-prevent></ul></div>`;
  sel.after(box); sel.classList.add('sel-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const b = box.querySelector('button'), out = b.firstChild, ul = box.querySelector('ul'); let hot = 0, typed = '', tt = 0;
  b.setAttribute('aria-label', label || '');
  ul.innerHTML = [...sel.options].map((o, i) => `<li role="option" id="${id}-${i}" style="--i:${i}">${o.text}</li>`).join('');
  const items = [...ul.children];
  function sync() { out.textContent = sel.options[sel.selectedIndex].text; box.classList.toggle('filled', !!sel.value); items.forEach((li, i) => li.setAttribute('aria-selected', i === sel.selectedIndex)); b.setAttribute('aria-label', `${label}: ${out.textContent}`); }
  function mark(i) { hot = (i + items.length) % items.length; items.forEach((li, j) => li.classList.toggle('hot', j === hot)); b.setAttribute('aria-activedescendant', items[hot].id);
    const li = items[hot]; if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop; else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight; }
  function open(v) {
    if (v) { const r = b.getBoundingClientRect(); box.classList.toggle('up', innerHeight - r.bottom < 300 && r.top > 300); mark(sel.selectedIndex); }
    box.classList.toggle('open', v); b.setAttribute('aria-expanded', v); if (!v) b.removeAttribute('aria-activedescendant');
  }
  function choose(i) { sel.selectedIndex = i; sync(); open(false); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  b.onclick = () => open(!box.classList.contains('open'));
  ul.onclick = e => { const i = items.indexOf(e.target.closest('li')); if (i >= 0) { choose(i); b.focus(); } };
  ul.onpointermove = e => { const i = items.indexOf(e.target.closest('li')); if (i >= 0 && i !== hot) mark(i); };
  ul.onpointerdown = e => { if (e.pointerType === 'mouse') e.preventDefault(); };
  b.onkeydown = e => {
    const on = box.classList.contains('open'), k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); on ? mark(hot + (k === 'ArrowDown' ? 1 : -1)) : open(true); }
    else if ((k === 'Enter' || k === ' ') && on) { e.preventDefault(); choose(hot); }
    else if (k === 'Escape' && on) { e.stopPropagation(); open(false); }
    else if (k === 'Home' && on) { e.preventDefault(); mark(0); } else if (k === 'End' && on) { e.preventDefault(); mark(items.length - 1); }
    else if (k.length === 1 && k !== ' ') { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => typed = '', 600); const i = items.findIndex(x => x.textContent.toLowerCase().startsWith(typed)); if (i >= 0) { if (!on) open(true); mark(i); } }
  };
  b.onblur = () => setTimeout(() => { if (!box.contains(document.activeElement)) open(false); }, 120);
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) open(false); });
  sync(); return sel.dtSync = sync;
};
