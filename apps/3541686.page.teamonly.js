  // https://mench.com/@3541686 Messages
  /* ---------- what is for teammates alone, in a guest's conversation (teamOnly, apps/3541686.messaging.js) ----------
     A press in the row under the answer puts another box in the place of the one that answers the guest, in another color. What is written there stands between the messages for whoever reads the conversation, and is sent
     to nobody. Only one of the two boxes is there at a time, each keeps its own words, and the one for the guest is back once something was kept: so nothing written for teammates goes to a guest by a press on the wrong
     button. An @ in it offers the teammates of the conversation, and the name that is taken stands after it. The first of them it names is given the conversation, which waits again. */
  const tmo = { open: new Set(), text: new Map() };             // which conversations show this box, and what was begun in each
  const tmoSays = () => Tx('SayNotForTheGuest', "Not for the {guest}");
  const tmoBtn = r => (r.kind !== 'Conversations' ? '' : '<button type="button" class="btn small line" data-tmopen="' + esc(r.tag) + '" title="' + esc(tmoSays()) + '">' + pic('TeamUsers', 'user-group') + '<span>' + esc(tmoSays()) + '</span></button>');
  const tmoForm = r => (r.kind !== 'Conversations' ? '' : '<form class="insend inteam" data-inteam="' + esc(r.tag) + '"' + (tmo.open.has(r.tag) ? '' : ' hidden') + '>'
    + '<textarea class="field" name="text" rows="2" data-own data-names="staff" maxlength="' + longest('CharactersInAMessage') + '" placeholder="' + Hx('SayWriteWhatTheGuestNeverGets', "Write what the {guest} never gets") + '" aria-label="' + esc(tmoSays()) + '" required>' + esc(tmo.text.get(r.tag) || '') + '</textarea>'
    + '<ul class="sug chatsug" role="listbox" data-namelist data-own hidden></ul>'
    + '<div class="insendrow"><span class="dim">' + icon('lock') + ' ' + Hx('SayReadByWhoeverReadsThisConversationAndSentToN1o8o', "Read by whoever reads this {conversation}, and sent to nobody.") + ((r.staff || []).length ? ' ' + Hx('SayWhoeverYouNameWithAnIsGivenIt4yho', "Whoever you name with an @ is given it.") : '') + '</span>'
    + '<button type="button" class="btn small line" data-tmshut="' + esc(r.tag) + '">' + Hx('SayCancel', "Cancel") + '</button>'
    + '<button type="submit" class="btn small">' + pic('TeamUsers', 'user-group') + '<span>' + Hx('SayKeep', "Keep") + '</span></button></div></form>');
  // where some words name one of these: an @ and then their whole name, with no letter before the @ or after the name; where two names begin alike the longer is meant. [{ x, i, n }], in the order they stand.
  // (The server says the same: namedIn, apps/3541686.messaging.js)
  function tmoHits(staff, text) {
    const low = String(text || '').toLowerCase(), all = [], letter = /[\p{L}\p{N}]/u;
    for (const x of staff || []) { const n = String((x && x.name) || '').trim().toLowerCase(); if (n) for (let i = low.indexOf('@' + n); i >= 0; i = low.indexOf('@' + n, i + 1)) if (!/[\p{L}\p{N}_.@]/u.test(low[i - 1] || '') && !letter.test(low[i + 1 + n.length] || '')) all.push({ x, i, n: n.length }); }
    return all.filter(h => !all.some(o => o.i === h.i && o.n > h.n)).sort((a, b) => a.i - b.i);
  }
  const tmoNamed = (staff, text) => [...new Set(tmoHits(staff, text).map(h => h.x))];
  // the words of what one of them wrote, with whoever it names leading to them
  function tmoText(m) {
    const text = String(m.text || ''); let out = '', from = 0;
    for (const { x, i, n } of tmoHits(m.to, text)) { if (i < from) continue; const end = i + 1 + n; out += esc(text.slice(from, i)) + '<a class="at" href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + esc(text.slice(i, end)) + '</a>'; from = end; }
    return out + esc(text.slice(from));
  }
  // one of the two boxes of a conversation shows: this one, or the one it stands in the place of
  function tmoShow(tag, on) {
    if (on) tmo.open.add(tag); else tmo.open.delete(tag); const at = q => document.querySelector(q + '="' + CSS.escape(tag) + '"]'), own = at('form[data-inteam'), guest = at('form[data-insend'), said = at('[data-inreply'); if (!own) return;
    own.hidden = !on; for (const other of [guest, said]) if (other) other.hidden = on; if (on && own.text.value !== (tmo.text.get(tag) || '')) own.text.value = tmo.text.get(tag) || '';
    const box = on ? own.text : guest && guest.text; if (box && (on || matchMedia('(pointer: fine)').matches)) box.focus(); if (!on) namesShut();      // (whoever pressed for it writes in it next, on a phone too)
  }
  /** What was written for teammates in a conversation is kept. It stands there at once, as what it is, and the box for the guest is back. The conversation stays as it stood, but for the first of them the words name: it is
      given to them and waits again. What the server does not take comes back into this box, and never into the one for the guest */
  function tmoKeep(tag, text) {
    const r = talk.now && talk.now.r.tag === tag ? talk.now.r : null, to = tmoNamed(r && r.staff, text), given = to.length ? { assigned: { handle: to[0].handle, name: to[0].name }, read: false, done: false, snoozed: undefined } : {};
    tmo.text.delete(tag); tmoShow(tag, false);
    wrote(tag, { way: 'note', text, via: tmoSays(), who: ME.name || ME.handle, by: { handle: ME.handle, name: ME.name || ME.handle }, to: to.map(t => ({ handle: t.handle, name: t.name })) },
      res => { tmo.text.set(tag, [text, tmo.text.get(tag) || ''].filter(x => x.trim()).join('\n\n')); tmoShow(tag, true); toast((res && res.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return true; },
      { makes: { row: { ...given, last: { way: 'note', mine: true, who: '', text: text.replace(/\s+/g, ' ').slice(0, 300) } }, talk: given }, again: false, to: '/api/msg/team', body: { thread: tag, text } });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tmopen], [data-tmshut]'); if (b) { e.preventDefault(); tmoShow(b.dataset.tmopen || b.dataset.tmshut, !!b.dataset.tmopen); } });
  document.addEventListener('input', e => {
    const box = e.target; if (!box || !box.matches) return; if (box.matches('form[data-inteam] textarea')) tmo.text.set(box.form.dataset.inteam, box.value);
    else if (box.matches('form[data-insend] textarea') && box.form.hidden) tmoShow(box.form.dataset.insend, false);      // (words put into the answer to the guest from elsewhere, such as what Genie proposes: that box is shown)
  });
  document.addEventListener('keydown', e => { const box = e.target; if (e.defaultPrevented || !box || !box.matches || !box.matches('form[data-inteam] textarea')) return; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); box.form.requestSubmit(); } else if (e.key === 'Escape') tmoShow(box.form.dataset.inteam, false); });      // (a key the names offered there took is theirs: apps/3541686.page.names.js)
  document.addEventListener('submit', e => { const f = e.target; if (!f.matches || !f.matches('form[data-inteam]')) return; e.preventDefault(); const text = f.text.value.trim(); if (!text) return; f.text.value = ''; tmoKeep(f.dataset.inteam, text); });
