  // https://mench.com/@3541686 Messages
  /* ---------- names, offered as they are typed in the box of a conversation ----------
     An @ finds whoever and whatever has a name on Mench, a person, a home, a project, and a # finds an intent, as in the window New. What a message names is told to the AI model or the agent that reads it
     (apps/7723776.context.js), and leads there for anybody else. The arrows go through them, Enter or Tab takes the one that is lit, Escape leaves them.

     A home is offered by its nickname, and its handle would say nothing in a sentence. So the nickname stands in the words, and a line of its own says for which of them the home stands, as of any entity that is named with no @ (page/meant.js):
     @S0123456789abcd "58KEEFER". That line is no part of what is seen in a box: it goes along as the message is sent, or kept until it is, while those words are still in it.

     A box says that it takes names (data-names), and the list for them stands in the same form (data-namelist).
       standsFor(text)    these words with the lines that belong to them
       standsOff(text)    words that were kept so, as they stand in a box */
  const cnStands = new Map();      // what was taken so, or came back with words that were kept: the words → the handle they stand for
  const standsFor = text => {
    const lines = String(text || '').split('\n'), its = []; for (const [says, h] of [...cnStands].sort((a, b) => b[0].length - a[0].length)) {      // (the longest first: LOFT 5 is not LOFT)
      let is = false; lines.forEach((l, i) => { for (let at = meantAt(l, says); at >= 0; at = meantAt(l, says)) { is = true; l = lines[i] = l.slice(0, at) + '\u0000'.repeat(says.length) + l.slice(at + says.length); } }); if (is) its.push('@' + h + ' "' + says + '"'); }
    return its.length ? [String(text).replace(/\s+$/, ''), ...its].join('\n') : String(text || '');
  };
  /* The names in the words of a box of a member's own conversation that have no @ before them are found while it is written, as in the window New (page/meant.js), and the server finds those that are sure once more as the
     message is sent: an Enter is faster than the names are (sendMessage, apps/3541686.chats.js).
       saidFrom(box, text)   the words as they are sent: with the lines of what was taken by its nickname, and of what is ticked under the box
       plainIn(box)          the words under it that their writer said are words: the server adds nothing for those */
  const saidFrom = (box, text = box.value) => { const words = standsFor(text).replace(/\s+$/, ''), had = new Set(words.split('\n').map(l => l.trim().toLowerCase())), m = box && meantBy.get(box), off = l => { const x = m && MEANT.exec(l.trim()); return !!x && m.said.get(meantKey(x[2])) === ''; };
    return [...words.split('\n').filter(l => !off(l)), ...(box ? meantLines(box) : []).filter(l => !had.has(l.toLowerCase()))].join('\n'); };
  const plainIn = box => { const m = box && meantBy.get(box); return m ? m.names.filter(x => box.value.includes(x.says) && (x.stays || m.said.get(meantKey(x.says)) === '')).map(x => x.says) : []; };
  // what is asked with them: the project the conversation is written in, or that nobody else reads it (a question to an AI model, a line to oneself): there every home its writer looks after is found by its nickname
  const keptIn = (r, key) => (!r ? {} : r.kind === 'ai' || r.kind === 'self' ? { alone: true } : { space: r.space ? r.space.handle : r.shares ? (whereOf(r, key) || {}).handle || '' : '' });
  const standsOff = text => { const lines = String(text || '').split('\n'), says = lines.map(l => MEANT.exec(l.trim())), rest = lines.filter((l, i) => !says[i]), gone = new Set(says.filter(m => m && rest.some(l => meantAt(l, m[2]) >= 0))); for (const m of gone) cnStands.set(m[2], m[1]); return gone.size ? lines.filter((l, i) => !gone.has(says[i])).join('\n') : String(text || ''); };
  const cnm = { box: null, items: [], at: 0, from: 0, seq: 0, timer: 0 }, namesAt = box => box && box.form && box.form.querySelector('[data-namelist]');
  const namesShut = () => { clearTimeout(cnm.timer); const list = namesAt(cnm.box); Object.assign(cnm, { box: null, items: [] }); cnm.seq++; if (list && !list.hidden) { list.hidden = true; list.innerHTML = ''; } };
  // a box for teammates alone (data-names="staff") offers those of its conversation, from the @ on, and nobody else: it asks nothing
  const namesOfStaff = (box, q) => (box.dataset.names === 'staff' && talk.now && talk.now.r.staff ? talk.now.r.staff : []).filter(t => [t.handle, ...String(t.name || '').split(/\s+/)].some(w => w.toLowerCase().startsWith(q.toLowerCase()))).map(t => ({ sign: '@', name: t.handle, title: t.name, says: t.name, under: t.job || '' }));      // (says: what stands after the @ once it is taken: their name, since the handle of somebody a connection brought in says nothing)
  async function namesAsk(box) {
    const t = trigger(box), mine = ++cnm.seq, staff = !!t && box.dataset.names === 'staff'; if (!t || (!t.q && !staff)) return namesShut();
    const items = staff ? (t.sign === '@' ? namesOfStaff(box, t.q) : []) : await ask('/api/suggest?sign=' + encodeURIComponent(t.sign) + '&own=1&q=' + encodeURIComponent(t.q)).catch(() => null), list = box.isConnected && namesAt(box), now = list && trigger(box); if (mine !== cnm.seq || !now || now.q !== t.q || now.sign !== t.sign) return;      // (a newer letter has taken over)
    if (!Array.isArray(items) || !items.length) return namesShut(); Object.assign(cnm, { box, items, at: 0, from: now.from });
    list.innerHTML = items.map((i, k) => '<li role="option" data-cname="' + k + '"' + (k ? '' : ' aria-selected="true"') + '>' + (i.home !== undefined ? '<span class="av s sq">' + pic('Listings', 'house') + '</span>' : i.sign === '@' ? avatar({ cover: i.cover, name: i.title || i.name }, 's') : '<span class="av s sq">#</span>')
      + '<div><b>' + esc(i.sign === '@' ? i.title || i.name : i.title || '#' + i.name) + '</b><span>' + esc(i.under !== undefined ? i.under : i.home !== undefined ? i.home || W('Listings') : (i.sign === '@' ? '@' : '#') + i.name) + '</span></div></li>').join(''); list.hidden = false; list.scrollTop = 0;
  }
  const namesSoon = box => { clearTimeout(cnm.timer); cnm.timer = setTimeout(() => namesAsk(box), 110); };
  // (what follows from words that were typed follows from a name that was taken too)
  function nameTaken(k) { const { box, from } = cnm, i = cnm.items[k]; if (!box || !i) return; const says = i.home === undefined ? '' : i.title.replace(/["[\]\s]+/g, ' ').trim().slice(0, 120); if (says) cnStands.set(says, i.name); box.setRangeText((says || i.says || i.name) + ' ', says ? from - 1 : from, box.selectionStart, 'end'); namesShut(); box.focus(); box.dispatchEvent(new Event('input', { bubbles: true })); }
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
