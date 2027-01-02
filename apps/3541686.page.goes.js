  // https://mench.com/@3541686 Messages
  /* ---------- what an AI model goes by (apps/7723776.goesby.js) ----------
     Over the box of a conversation with an AI model or an agent stands what it is told of there: whoever asks, the agent, a project, a home. A press on the x of one takes it away, and it is told nothing of that from the next question on. A press on one that is
     away puts it back, and the plus adds one. It is read as the question would be answered now, and no AI model is asked for it. What is chosen goes with the question, so nothing is written for what was not asked. */
  const goesAll = new Map(), goesTurn = { n: 0, wait: 0, names: '' };      // by conversation: { off, adds: handles, or null while nothing is known yet, r: as it was read last, adding: the box of the plus is open, found: what that box offers }
  const goesOf = key => { let s = goesAll.get(key); if (!s) goesAll.set(key, s = { off: null, adds: [], r: null, adding: false, found: [] }); return s; };
  const goesBox = () => { setTimeout(() => { if (!$('chatgoes')) return; goesDraw(); if (!goesOf(chatState.key).r) goesSoon(0); }); return '<div class="chatgoes" id="chatgoes" data-own hidden></div>'; };
  const goesSaid = key => { const s = goesAll.get(key); return s && s.off ? { off: s.off, adds: s.adds } : undefined; };      // all of it as it is to stand: what goes with the question
  const goesAs = x => (x.home === undefined ? '@' + x.name : x.title);      // how one that is offered stands in that box: a home by its nickname
  const goesNames = text => (String(text || '').match(/[@#][A-Za-z0-9_]+/g) || []).join(' ').toLowerCase();
  // what of a box the line is asked for by: what its words name, with and with no @, and what of that its writer said are words. Asked again where that is something else than it was asked by last
  const goesSig = box => goesNames(saidFrom(box)) + '|' + plainIn(box).join(), goesAgain = (box, wait) => { if ($('chatgoes') && box && goesSig(box) !== goesTurn.names) goesSoon(wait); };
  function goesDraw() {
    const at = $('chatgoes'), s = goesOf(chatState.key), r = s.r; if (!at) return; at.hidden = !r || !!r.none || !(r.context || []).length && !(r.goes && r.goes.off.length); if (at.hidden) return;
    const me = ME && ME.handle, off = r.goes ? r.goes.off : [], list = [...(r.context.some(x => x.asks) || off.some(x => x.asks) ? [] : [{ handle: me, asks: true }]), ...r.context], named = x => (x.asks ? Hx('SayYou', "You") : esc(x.name));
    const one = x => '<span class="goesone"><a href="' + ctxAt('@' + x.handle) + '" target="_blank" rel="noopener"' + (x.of ? ' title="' + ctxNs(x.intents, x.of) + '"' : '') + '>' + named(x) + '</a><button type="button" data-goesoff="' + esc(x.handle) + '" aria-label="' + (x.asks ? Hx('SayAskOffTheRecordWithNothingAboutYou4ujw', "Ask off the record: with nothing about you") : Hx('SayTellItNothingOf57ri', "Tell it nothing of {}", esc(x.name))) + '" title="' + (x.asks ? Hx('SayAskOffTheRecordWithNothingAboutYou4ujw', "Ask off the record: with nothing about you") : Hx('SayTellItNothingOf57ri', "Tell it nothing of {}", esc(x.name))) + '">' + icon('times') + '</button></span>';
    const gone = x => '<button type="button" class="goesone goesaway" data-goeson="' + esc(x.handle) + '" title="' + (x.asks ? Hx('SayItIsToldNothingAboutYouAndLooksNothingUpPres0ykl', "It is told nothing about you, and looks nothing up. Press to be told about again") : Hx('SayItIsToldNothingOfPressToPutItBack2jjd', "It is told nothing of {}. Press to put it back", esc(x.name))) + '">' + (x.asks ? pic('OffTheRecord', 'eye-slash') + '<span>' + esc(W('OffTheRecord')) + '</span>' : icon('eye-slash') + '<s>' + esc(x.name) + '</s>') + '</button>';
    const html = '<span class="goessay">' + Hx('SayGoesBy', "Goes by") + '</span>' + list.map(one).join('') + off.map(gone).join('') + (s.adding ? '<input class="field" id="goesadd" list="goesaddlist" autocomplete="off" maxlength="' + longest('CharactersInANameLookedUp') + '" placeholder="' + Hx('SayTypeAName', "Type a name") + '" aria-label="' + Hx('SayAddWhatItGoesBy', "Add what it goes by") + '"><datalist id="goesaddlist"></datalist>'
      : '<button type="button" class="goesmore" data-goesadd aria-label="' + Hx('SayAddWhatItGoesBy', "Add what it goes by") + '" title="' + Hx('SayAddWhatItGoesBy', "Add what it goes by") + '">' + icon('plus') + '</button>');
    if (at.said === html) return; at.innerHTML = at.said = html; if (chatState.bottom) chatToEnd(); const box = $('goesadd'); if (box) box.focus();      // (the line takes room from the conversation: whoever is at its end stays there)
  }
  async function goesRead() {
    const box = $('chatbox'), f = box && box.closest('[data-chatsend]'), key = chatState.key; if (!f || !$('chatgoes')) return; const s = goesOf(key), turn = ++goesTurn.n, asked = JSON.stringify([s.off, s.adds]); const text = saidFrom(box), plain = plainIn(box); goesTurn.names = goesSig(box);
    const r = await post('/api/sendpreview', { to: f.dataset.chatsend.split('+'), text, reply: chatState.reply ? chatState.reply.tag : undefined, anew: chatState.anew === key || undefined, goes: goesSaid(key), ...(plain.length ? { named: plain } : {}) }).catch(() => null); if (turn !== goesTurn.n || !r || !r.ok || JSON.stringify([s.off, s.adds]) !== asked) return;
    s.r = r; if (r.goes) Object.assign(s, { off: r.goes.off.map(x => x.handle), adds: r.goes.adds }); if (chatState.key === key) goesDraw();
  }
  // Another talk begins: what was added went with the last one. And where the last one is gone on with after all, it goes by what stands there
  const goesAfresh = (key, anew) => { Object.assign(goesOf(key), { adds: [], ...(anew ? {} : { off: null }) }); goesSoon(0); };
  // is what is asked in this conversation off the record (they pressed themselves away)?
  const goesAlone = key => !!ME && ((goesAll.get(key) || {}).off || []).some(h => h.toLowerCase() === ME.handle.toLowerCase());
  const goesSoon = (wait = 500) => { clearTimeout(goesTurn.wait); goesTurn.wait = setTimeout(goesRead, wait); };
  // pressed away, put back or added: it shows at once, and is read again behind it
  function goesSet(handle, how, face) {
    const s = goesOf(chatState.key), low = String(handle).toLowerCase(), not = list => (list || []).filter(h => h.toLowerCase() !== low), r = s.r; if (!r) return;
    const was = [...r.context, ...r.goes.off].find(x => x.handle.toLowerCase() === low) || face || { handle, name: handle, asks: !!ME && ME.handle.toLowerCase() === low || undefined };
    Object.assign(s, { off: how === 'off' ? [...not(s.off), handle] : not(s.off), adds: how === 'add' ? [...not(s.adds), handle] : how === 'off' ? not(s.adds) : s.adds, adding: false });
    s.r = { ...r, none: false, context: how === 'off' ? r.context.filter(x => x !== was) : r.context.includes(was) ? r.context : [...(was.asks ? [was] : []), ...r.context, ...(was.asks ? [] : [was])], goes: { ...r.goes, off: how === 'off' ? [...r.goes.off.filter(x => x !== was), was] : r.goes.off.filter(x => x !== was) } };
    goesDraw(); if ($('chatfrom')) talkDraw(); goesSoon(0); const box = $('chatbox'); if (box && matchMedia('(pointer: fine)').matches) box.focus();
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('#chatgoes [data-goesoff], #chatgoes [data-goeson], #chatgoes [data-goesadd], [data-mreply], [data-mreoff]'); if (!t) return; const d = t.dataset;
    if (d.goesoff) goesSet(d.goesoff, 'off'); else if (d.goeson) goesSet(d.goeson, 'on'); else if (d.goesadd !== undefined) { goesOf(chatState.key).adding = true; goesDraw(); } else setTimeout(goesSoon);      // (another message is answered: another conversation may stand above it)
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'chatbox') { goesAgain(e.target, 700); return; } if (e.target.id !== 'goesadd') return;
    const s = goesOf(chatState.key), typed = e.target.value.trim(), hit = s.found.find(x => goesAs(x).toLowerCase() === typed.toLowerCase()); if (hit) return goesSet(hit.name, 'add', { handle: hit.name, name: hit.title || hit.name });
    clearTimeout(goesTurn.find); if (typed.length > 1) goesTurn.find = setTimeout(async () => { const got = await ask('/api/suggest?sign=@&own=1&q=' + encodeURIComponent(typed.replace(/^@/, ''))), list = $('goesaddlist'); if (!got || !list) return; s.found = got; list.innerHTML = got.map(x => '<option value="' + esc(goesAs(x)) + '">' + esc((x.home === undefined ? x.title : x.home) || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('form[data-chatsend] [data-mn], form[data-chatsend] [data-mnx], form[data-chatsend] [data-mnback]'); if (b) setTimeout(() => goesAgain($('chatbox'), 0)); }, true);      // (a name under the box was pressed on or off, page/meant.js: what the model goes by follows)
  document.addEventListener('keydown', e => { if (e.target.id !== 'goesadd' || (e.key !== 'Enter' && e.key !== 'Escape')) return; e.preventDefault(); e.stopPropagation(); const s = goesOf(chatState.key), first = e.key === 'Enter' && s.found[0]; if (first) return goesSet(first.name, 'add', { handle: first.name, name: first.title || first.name }); s.adding = false; goesDraw(); const box = $('chatbox'); if (box) box.focus(); });
  document.addEventListener('focusout', e => { if (e.target.id === 'goesadd' && !e.target.value.trim()) setTimeout(() => { const s = goesOf(chatState.key); if (s.adding && !($('goesadd') || {}).value) { s.adding = false; goesDraw(); } }, 200); });
