  // https://mench.com/@3541686 Messages
  /* ---------- the saved replies of a connection, over the box of a guest's conversation (apps/3541686.replies.js) ----------
     One press opens a window with the saved replies its connection brought in, each as it reads for this home and this stay, and a field that narrows them as it is typed in. A press on one puts its words into the box, where they
     are changed as any answer is. What no fact filled in stays the blank it was written as: it is named under the box, and the answer does not go while one is left. An answer that went out of a saved reply says which (svrTake). */
  const svr = { of: new Map(), tag: '', list: [] };               // of: a conversation → the saved reply its box was filled from
  const svrLeft = text => [...new Set([...String(text || '').matchAll(/\{\{\s*([^{}\n]{1,60}?)\s*\}\}/g)].map(m => m[1]))];
  const svrSays = left => (left.length ? Hx('SayStillToFillIn24ur', "Still to fill in: {}", esc(left.map(b => '{{' + b + '}}').join(', '))) : '');
  // what stands in the row under the box: the blanks that are left, and the button that opens the window
  const svrBtn = (r, text) => (r.kind !== 'Conversations' ? '' : '<span class="svleft" data-svleft role="status"' + (svrLeft(text).length ? '' : ' hidden') + '>' + svrSays(svrLeft(text)) + '</span>'
    + '<button type="button" class="btn small line" data-svopen="' + esc(r.tag) + '" aria-haspopup="dialog" title="' + esc(W('SavedReplies')) + '">' + pic('SavedReplies', 'comment-dots') + '<span>' + esc(W('SavedReplies')) + '</span></button>');
  const svrRows = list => list.map(s => '<li><button type="button" class="svrow" data-svpick="' + esc(s.tag) + '"><b>' + esc(s.name) + '</b>' + (s.folder ? '<small class="dim">' + esc(s.folder) + '</small>' : '')
    + '<span>' + esc(s.text.replace(/\s+/g, ' ').slice(0, 220)) + '</span>' + (s.blanks.length ? '<small class="svblank">' + svrSays(s.blanks) + '</small>' : '') + '</button></li>').join('');
  const svrFound = typed => { const words = low(typed).split(/\s+/).filter(Boolean); return svr.list.filter(s => { const all = low([s.name, s.folder || '', s.text].join(' ')); return words.every(w => all.includes(w)); }); };
  svrOpen = windowOnce(svrOpen);
  async function svrOpen(tag) {
    const f = await ask('/api/msg/replies?thread=' + encodeURIComponent(tag)); if (!f || !f.ok) return toast((f && f.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(svr, { tag, list: f.replies });
    const d = dialog(W('SavedReplies'), pic('SavedReplies', 'comment-dots'), (f.replies.length
      ? '<input class="field" type="search" data-svfind placeholder="' + Hx('SaySearch', "Search") + '" aria-label="' + Hx('SaySearch', "Search") + '">'
        + (f.home ? '<p class="hint">' + Hx('SayEachReadsAsItDoesForTodayWhatNoFactFillsInSt4fuf', "Each reads as it does for {} today. What no fact fills in stays in double braces, for you to fill in.", '<b>' + esc(f.home) + '</b>') + '</p>' : '')
        + '<ul class="svlist" data-svlist>' + svrRows(f.replies) + '</ul><p class="dim" data-svnone hidden>' + Hx('SayNoneSaysThat2sgb', "None says that.") + '</p>'
      : '<p class="dim">' + Hx('SayTheConnectionOfThisConversationBroughtInNoSa047u', "The {connection} of this {conversation} brought in no {saved replies}.") + '</p>') + dlgEnd(), { svr: tag });
    const find = d.querySelector('[data-svfind]');
    if (find) find.addEventListener('input', e => { e.stopPropagation(); const got = svrFound(find.value); d.querySelector('[data-svlist]').innerHTML = svrRows(got); d.querySelector('[data-svnone]').hidden = got.length > 0; });      // (a search changes nothing that a window has to ask about as it closes)
  }
  /** the saved reply the answer of this conversation was filled from, said once as it goes */
  const svrTake = tag => { const of = svr.of.get(tag); svr.of.delete(tag); return of || undefined; };
  const svrShow = box => { const at = box.form && box.form.querySelector('[data-svleft]'), left = svrLeft(box.value); if (at) { at.innerHTML = svrSays(left); at.hidden = !left.length; } return left; };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-svopen], [data-svpick]'); if (!b) return; e.preventDefault(); if (b.dataset.svopen) return svrOpen(b.dataset.svopen);
    const s = svr.list.find(x => x.tag === b.dataset.svpick), box = document.querySelector('form[data-insend="' + CSS.escape(svr.tag) + '"] textarea[name=text]'); $('dlg').close(); if (!s || !box) return;
    box.value = box.value.trim() ? box.value.replace(/\s+$/, '') + '\n\n' + s.text : s.text; svr.of.set(svr.tag, s.tag); box.focus(); box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  document.addEventListener('input', e => { const box = e.target; if (!box || !box.matches || !box.matches('form[data-insend] textarea')) return; if (!box.value.trim()) svr.of.delete(box.form.dataset.insend); svrShow(box); });
  // an answer with a blank left in it does not go: the blanks are named where they always are, and the box keeps its words
  document.addEventListener('submit', e => { const f = e.target; if (!f.matches || !f.matches('form[data-insend]') || !svrShow(f.text).length) return; e.preventDefault(); e.stopPropagation(); f.text.focus(); }, true);
