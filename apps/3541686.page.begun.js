  /* ---------- a message that was begun and is not sent yet ----------
     It waits in its conversation: on this page, whichever conversation is opened meanwhile, and on Mench, for every device of whoever writes it, once they stopped for a moment or left it
     (apps/3541686.marks.js, begun). Nobody else is told what it says. Whoever may answer the same guest sees that somebody is writing (`writing`, below), so that no two of them answer one: so an answer to a guest is kept as soon as it is
     begun, and every other minute while they go on writing. `said`: of each conversation that is kept so, what Mench held of it when it was asked or told last, and `at` when it was told. */
  const chatDraft = new Map(), chatBegun = { said: new Map(), at: new Map(), soon: 0, due: 0, get rest() { return decides('SecondsAMessageBegunRestsBeforeItIsKept') * 1000; }, first: 700, again: 120000 }, ofGuest = key => /^in:/i.test(key);
  // A conversation was opened, or read again: what was begun in it elsewhere stands in its box, but where something else was written here since
  function begunTake(key, r) {
    if (!r.keeps) return; const had = chatBegun.said.get(key), here = chatDraft.get(key) || '', now = standsOff(r.begun); if (chatBegun.sent === key && now === had) return;
    if (here === (had || '') && here !== now && document.activeElement !== chatBox()) { if (now) chatDraft.set(key, now); else chatDraft.delete(key); }
    chatBegun.said.set(key, now); chatBegun.sent = '';
  }
  const chatBox = () => document.querySelector('#chatbox, form[data-insend] textarea[name="text"]');
  // what is written in the box of the open conversation, as it is typed
  function begunSay(key, text) {
    if (text) chatDraft.set(key, text); else chatDraft.delete(key); const now = Date.now(), had = chatBegun.said.get(key), some = !!text.trim(), turns = ofGuest(key) && had !== undefined && some !== !!had;      // (turns: they begin to write to a guest, or let go of it)
    const due = Math.min(now + (turns ? chatBegun.first : chatBegun.rest), ofGuest(key) && some ? Math.max(now, (chatBegun.at.get(key) || now) + chatBegun.again) : Infinity); if (turns && chatBegun.due > now && chatBegun.due <= due) return;      // (the first word is waited for from the first letter on)
    clearTimeout(chatBegun.soon); chatBegun.due = due; chatBegun.soon = setTimeout(() => begunKeep(key), due - now);
  }
  // Mench is told what stands there now, where that is something else than it holds. `how`: as the page is left
  function begunKeep(key, how) {
    clearTimeout(chatBegun.soon); chatBegun.due = 0; const text = (chatDraft.get(key) || '').trim() ? chatDraft.get(key) : '', had = chatBegun.said.get(key); if (had === undefined || had === text) return;
    chatBegun.said.set(key, text); chatBegun.at.set(key, Date.now()); post('/api/inbox/begun', { thread: /^in:/i.test(key) ? key.slice(3) : key.split('+').map(h => '@' + h).join('+'), text: /^in:/i.test(key) ? text : standsFor(text) }, how).then(r => { if (!r || !r.ok) chatBegun.said.set(key, had); }, () => { chatBegun.said.set(key, had); });
  }
  // it was sent: nothing waits there any more
  function begunSent(key) { chatDraft.delete(key); chatBegun.sent = key; begunKeep(key); }
  addEventListener('pagehide', () => { if (chatState.key) begunKeep(chatState.key, { keepalive: true }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && chatState.key) begunKeep(chatState.key, { keepalive: true }); });
  /* Who else is writing to the same guest: [{ name, until }], as the server says it of a row of the list and of an open conversation. Each stands there until they sent it, let go of it, or wrote nothing more for some minutes
     (@MinutesSomebodyIsWriting): that moment is known, and what stands there is drawn again as it comes (msgSoon). A list or a conversation is made anew where others write in it than before (`who`) */
  const writesNow = x => ((x && x.writing) || []).filter(w => Date.parse(w.until) > Date.now()), writesWho = x => writesNow(x).map(w => w.handle).join();
  const writesSays = all => (all.length === 1 ? Hx('SayIsWriting5eun', "{} is writing", esc(all[0].name)) : Hx('SayAreWriting99xj', "{} are writing", esc(all.map(w => w.name).join(', '))));
  const inWriting = r => { const all = writesNow(r); return all.length ? '<p class="inwriting" role="status">' + all.map(w => avatar(w)).join('') + '<span>' + writesSays(all) + '</span><i class="indots" aria-hidden="true"></i></p>' : ''; };
  function writesOver() {      // the next moment one of them is no longer writing
    const ends = [...msgSide.rows.values(), talk.t && talk.t.r].flatMap(writesNow).map(w => Date.parse(w.until)); clearTimeout(writesOver.soon); if (ends.length) writesOver.soon = setTimeout(() => { if (route()[0] === 'messages') msgSoon(); }, Math.min(...ends) - Date.now() + 500);
  }
