  /* ---------- a message that was begun and is not sent yet ----------
     It waits in its conversation: on this page, whichever conversation is opened meanwhile, and on Mench, for every device of whoever writes it, once they stopped for a moment or left it
     (apps/3541686.marks.js, begun). Nobody else is told of it. `said`: of each conversation that is kept so, what Mench held of it when it was asked or told last. */
  const chatDraft = new Map(), chatBegun = { said: new Map(), soon: 0, rest: 8000 };
  // A conversation was opened, or read again: what was begun in it elsewhere stands in its box, but where something else was written here since
  function begunTake(key, r) {
    if (!r.keeps) return; const had = chatBegun.said.get(key), here = chatDraft.get(key) || '', now = standsOff(r.begun); if (chatBegun.sent === key && now === had) return;
    if (here === (had || '') && here !== now && document.activeElement !== chatBox()) { if (now) chatDraft.set(key, now); else chatDraft.delete(key); }
    chatBegun.said.set(key, now); chatBegun.sent = '';
  }
  const chatBox = () => document.querySelector('#chatbox, form[data-insend] textarea[name="text"]');
  // what is written in the box of the open conversation, as it is typed
  function begunSay(key, text) { if (text) chatDraft.set(key, text); else chatDraft.delete(key); clearTimeout(chatBegun.soon); chatBegun.soon = setTimeout(() => begunKeep(key), chatBegun.rest); }
  // Mench is told what stands there now, where that is something else than it holds. `how`: as the page is left
  function begunKeep(key, how) {
    clearTimeout(chatBegun.soon); const text = (chatDraft.get(key) || '').trim() ? chatDraft.get(key) : '', had = chatBegun.said.get(key); if (had === undefined || had === text) return;
    chatBegun.said.set(key, text); post('/api/inbox/begun', { thread: /^in:/i.test(key) ? key.slice(3) : key.split('+').map(h => '@' + h).join('+'), text: /^in:/i.test(key) ? text : standsFor(text) }, how).then(r => { if (!r || !r.ok) chatBegun.said.set(key, had); }, () => { chatBegun.said.set(key, had); });
  }
  // it was sent: nothing waits there any more
  function begunSent(key) { chatDraft.delete(key); chatBegun.sent = key; begunKeep(key); }
  addEventListener('pagehide', () => { if (chatState.key) begunKeep(chatState.key, { keepalive: true }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && chatState.key) begunKeep(chatState.key, { keepalive: true }); });
