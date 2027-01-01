  // https://mench.com/@3541686 Messages
  /* ---------- names, offered as they are typed in the box of a conversation ----------
     An @ finds whoever and whatever has a name on Mench, a person, a home, a project, and a # finds an intent, as in the window New. What a message names is told to the AI model or the agent that reads it
     (apps/7723776.context.js), and leads there for anybody else. The arrows go through them, Enter or Tab takes the one that is lit, Escape leaves them.

     A box says that it takes names (data-names), and the list for them stands in the same form (data-namelist). */
  const cnm = { box: null, items: [], at: 0, from: 0, seq: 0, timer: 0 }, namesAt = box => box && box.form && box.form.querySelector('[data-namelist]');
  const namesShut = () => { clearTimeout(cnm.timer); const list = namesAt(cnm.box); Object.assign(cnm, { box: null, items: [] }); cnm.seq++; if (list && !list.hidden) { list.hidden = true; list.innerHTML = ''; } };
  async function namesAsk(box) {
    const t = trigger(box), mine = ++cnm.seq; if (!t || !t.q) return namesShut();
    const items = await ask('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&q=' + encodeURIComponent(t.q)).catch(() => null), list = box.isConnected && namesAt(box), now = list && trigger(box); if (mine !== cnm.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // (a newer letter has taken over)
    if (!Array.isArray(items) || !items.length) return namesShut(); Object.assign(cnm, { box, items, at: 0, from: now.from });
    list.innerHTML = items.map((i, k) => '<li role="option" data-cname="' + k + '"' + (k ? '' : ' aria-selected="true"') + '>' + (i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>')
      + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : i.title || '#' + i.name) + '</b><span>' + esc((i.sign === '@' ? '@' : '#') + i.name) + '</span></div></li>').join(''); list.hidden = false; list.scrollTop = 0;
  }
  const namesSoon = box => { clearTimeout(cnm.timer); cnm.timer = setTimeout(() => namesAsk(box), 110); };
  // (what follows from words that were typed follows from a name that was taken too)
  function nameTaken(k) { const { box, from } = cnm, i = cnm.items[k]; if (!box || !i) return; box.setRangeText(i.name + ' ', from, box.selectionStart, 'end'); namesShut(); box.focus(); box.dispatchEvent(new Event('input', { bubbles: true })); }
  /** A key pressed in a box while names are offered for it: whether it was theirs @param {KeyboardEvent} e */
  function namesKey(e) {
    if (!cnm.items.length || cnm.box !== e.target || e.isComposing) return false; const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (by) { e.preventDefault(); cnm.at = (cnm.at + by + cnm.items.length) % cnm.items.length; namesAt(cnm.box).querySelectorAll('[data-cname]').forEach((li, k) => { if (k === cnm.at) { li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-selected'); }); return true; }
    if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') { e.preventDefault(); nameTaken(cnm.at); return true; } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); namesShut(); return true; } return false;
  }
  const takesNames = e => e.target.dataset && e.target.dataset.names !== undefined;
  document.addEventListener('input', e => { if (takesNames(e)) namesSoon(e.target); });
  document.addEventListener('keydown', e => { if (takesNames(e) && e.target.id !== 'chatbox') namesKey(e); });      // (in the box of a conversation an Enter sends, where it took no name: 3541686.page.conversation.js)
  document.addEventListener('mousedown', e => { const li = e.target.closest && e.target.closest('[data-cname]'); if (li) { e.preventDefault(); nameTaken(Number(li.dataset.cname)); } });
  document.addEventListener('click', e => { if (takesNames(e)) namesSoon(e.target); else if (cnm.items.length && !(e.target.closest && e.target.closest('[data-namelist]'))) namesShut(); });
