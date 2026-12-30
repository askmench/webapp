  // https://mench.com/@3901966 Words
  /* ---------- the words of the page: Alt and a click on any of them opens its entity on Mench ---------- */
  document.addEventListener('click', e => {
    if (!e.altKey || e.button || !e.target || !e.target.closest) return;
    const el = e.target, flat = s => String(s || '').replace(/\s+/g, ' ').trim(), near = el.closest('button, a, label, p, li, h1, h2, h3, th, td, summary, small, b, span, div');
    // what was pressed: the words under the pointer, what its element says to a screen reader, then the element whole
    const range = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null, under = range && range.startContainer && range.startContainer.nodeType === 3 ? range.startContainer.textContent : '';
    const tries = [under, el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('placeholder'), el.textContent, near && near.textContent].map(flat).filter(Boolean);
    const said = [...SAID].flatMap(([handle, name]) => [[handle, flat(name)], [handle, flat(name.replace(/<\/?[a-z]+>/g, ''))]]);      // as it is named, and as it reads when its <b> and <i> are drawn
    let found = '';
    for (const t of tries) { const hit = said.find(([, name]) => name === t); if (hit) { found = hit[0]; break; } }
    if (!found) for (const t of tries) {
      const hit = said.find(([, name]) => name.includes('{}') && new RegExp('^' + name.split('{}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$').test(t));
      if (hit) { found = hit[0]; break; }
    }
    if (!found) return;
    e.preventDefault(); e.stopPropagation();
    go('/@' + found);
  }, true);

