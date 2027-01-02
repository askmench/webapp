  /* writing: typing, the list of names, the keyboard, and publishing */
  document.addEventListener('input', e => {
    if (e.target.id === 'ta') { draft.text = e.target.value; grow(e.target); suggestSoon(e.target); planSoon(); }
    if (e.target.id === 'tag') { const clean = e.target.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== e.target.value) e.target.value = clean; draft.hashtag = clean; tagCheck(); }
    // the intent changed after it was named: the name was for the intent as it stood, so it is asked for again at the next press
    if (e.target.id === 'ta' && e.target.form && e.target.form.dataset.named === '1') { const f = e.target.form, box = $('tag'); f.dataset.named = ''; $('naming').hidden = true; if (box.value === f.dataset.auto) { box.value = ''; draft.hashtag = ''; } const b = $('pub'); b.textContent = pubWord(); b.disabled = false; }
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'ta') return;
    if (sg.open && sg.items.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      sg.at = (sg.at + (e.key === 'ArrowDown' ? 1 : sg.items.length - 1)) % sg.items.length;
      document.querySelectorAll('#sug [role=option]').forEach((li, k) => { if (k === sg.at) { li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-selected'); });
      e.target.setAttribute('aria-activedescendant', 'sug' + sg.at);
    } else if (sg.open && sg.items.length && (e.key === 'Enter' || e.key === 'Tab') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(sg.at); }
    else if (sg.open && e.key === 'Escape') { e.preventDefault(); closeSug(); }
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('keyup', e => { if (e.target.id === 'ta' && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) suggestSoon(e.target); });
  document.addEventListener('mousedown', e => { const li = e.target.closest('#sug [role=option]'); if (li) { e.preventDefault(); pick(Number(li.dataset.k)); } });
  document.addEventListener('click', e => {
    if (e.target.id === 'ta') return suggestSoon(e.target);
    const whole = e.target.closest('[data-insline]');
    if (whole) { if (sg.open) closeSug();      // (a reply is a form, on the left of the Reply menu, or an AI app or one of its versions, on the right)
      if (whole.closest('#wdrop') && $('wdrop').dataset.kind === 'reply' && whole.dataset.wany === undefined) { if (whole.dataset.wform) formPick(whole); else aiPick(whole); } else insLine(whole.dataset.insline); return; }      // (data-wany: an entry of a list Mench added to Reply, referenced like any entity)
    const ins = e.target.closest('[data-ins]');
    if (ins) insert(ins.dataset.ins); else if (sg.open && !e.target.closest('#sug')) closeSug();
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-write]')) return;
    e.preventDefault();
    const msg = f.querySelector('[data-msg]'), btn = $('pub');
    if (btn.disabled) return;
    msg.textContent = ''; closeSug(); refShut();      // (a menu of the bar left open closes: what follows is shown under the bar)
    // a reply to a limited intent whose limits were taken out of its words by hand: public only once its writer says so (composer.js, replyOpen)
    if (draft.reply && draft.keep && !draft.pub && !lockSync(f.text.value) && !(await replyOpen())) { draft.kept = false; whoDue(); return lockSync(f.text.value); }
    if (!draft.edit && f.dataset.named !== '1') return nameIt(f);      // the first press names the intent; the second publishes it
    // an edit whose words changed is read for the entities it names, as a new intent is; where the reading finds something, it is
    // shown and the next press saves
    if (draft.edit && f.dataset.named !== '1' && String(f.text.value).trim() !== String(draft.was || '').trim() && await readEdit(f)) return;
    // so many models that their writer sees the price first (apps/3467924.js, wakeApps)
    const all = draft.edit || !spv.data ? [] : (spv.data.asks || []).filter(x => !x.stop), many = all.length > (spv.data && spv.data.most || Infinity);
    if (many) { const cost = all.reduce((t, x) => t + (Number(x.cost) || 0), 0);
      if (!(await sure(Tx('SayAskAIModels3ziq', "Ask {} {AI models}?", n(all.length)), Tx('SayAskThemAll', "Ask them all"), cost ? Tx('SayThisAsksAIModelsAboutInAllWithYourOwnKeys3ard', "This asks {} {AI models}, about {} in all with your own keys.", n(all.length), cxCost(cost)) : Tx('SayThisAsksAIModelsWithYourOwnKeys86rr', "This asks {} {AI models} with your own keys.", n(all.length)), true))) return; }
    btn.disabled = true;
    try {
      // the answers typed under a choice, if any (a choice may also name its answers in its own words, as #hashtags)
      const typed = !draft.edit && draft.poll ? draft.poll.options.map(o => o.trim()).filter(Boolean) : [], options = typed.length ? typed : null;
      // what the writer ticked of the reading of their intent is referenced in it, each on a line of its own (readIt)
      const add = draft.reply ? { lines: [] } : await readLines();
      if (add.error) { msg.textContent = add.error; btn.disabled = false; return; }
      add.lines.push(...meantLines($('ta')).filter(l => !add.lines.some(x => low(x) === low(l.split(' ')[0]))));      // and the names in the words that have no @, as they are ticked (page/meant.js)
      const kept = await sealFiles(add.lines.length ? String(f.text.value).replace(/\s+$/, '') + '\n' + add.lines.join('\n') : f.text.value), words = kept.text;
      if (kept.error) { msg.textContent = kept.error; btn.disabled = false; return; }
      const change = { text: fullText(words), hashtag: f.hashtag.value.trim(), edit: draft.edit, ...(options ? { options, multi: !!draft.poll.multi } : {}), ...(draft.reply && draft.pub ? { public: true } : {}), ...(many ? { sure: true } : {}), goes: spvSaid() }, send = more => post('/api/intents', { ...change, ...(draft.edit && draft.from ? { from: draft.from, was: draft.was, tag: draft.tag } : {}), ...more }); let r = await send();      // goes: what an AI model is told nothing of (apps/7724804.page.js); public: a reply its writer made public (readers.js); sure: they have seen the price of asking so many
      while (r.newer) { const says = await newerAsk(r.newer); if (!says) { btn.disabled = false; return; } r = await send(says); }      // somebody else changed the same lines meanwhile: which stands, they say
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatWasNotPublished', "That was not published"); btn.disabled = false; return; }
      sentOpen.clear(); kpDone();
      const saved = !!draft.edit, replied = draft.reply, was = draft.tag || '', win = $('wr'), opens = saved || replied ? '' : draft.open || ''; draft = BLANK();
      // an agent the intent names that was not sent it (apps/5707369.a2aout.js), and why: its connection may only be read, say
      const notAsked = x => (x.held || []).slice(0, 3).map(h => Tx('SayWasNotAsked712c', ". @{} was not asked: {}", String(h.handle || ''), String(h.why || ''))).join('');
      if (win && win.open) { win.close();
        if (saved && was && decodeURIComponent(location.pathname.slice(1)).toLowerCase() === was.toLowerCase() && was.toLowerCase() !== r.hashtag.toLowerCase()) history.replaceState(null, '', '/' + r.hashtag + location.search);      // the page underneath is this intent, under the hashtag it had
        // a reply an AI answers, written on the page of an intent: its own page opens, with the conversation above it and the answer
        // coming in under it
        if (opens) go(opens + r.hashtag); else if (replied && (r.asks || []).length && route()[0] === 'intent') go('/' + r.hashtag); else render(); toast((saved ? Tx('SaySaved', "Saved") : (replied ? replyWord(r.limited) : Tx('SayPublished', "Published")) + (r.kept ? Tx('SayForOnly89fh', ", for {} only", r.kept.join(', ')) : '')) + (() => { const later = r.batched || [], now = (r.asks || []).filter(a => !later.includes(a));      // an answer through a maker's batch service comes when the batch does (@Batch)
          return (now.length ? Tx('SayAnswering7aht', ". {} answering", '' + listed(now.map(a => '@' + a)) + (now.length > 1 ? ' ' + Tx('SayAre90sa', "are") : ' ' + Tx('SayIs3rzp', "is"))) : '')
            + (r.stopped ? Tx('SayNotSentToAnAIModelItHolds6l5o', ". Not sent to {an AI model}: it holds “{}” ({})", r.stopped.word, r.stopped.field) : '')
            + (later.length ? Tx('SayWhenItsBatchComesBackWithinADay5uld', ". {} when its {batch} comes back, within a day", listed(later.map(a => '@' + a)) + ' ' + (later.length > 1 ? Tx('SayAnswer3mty', "answer") : Tx('SayAnswers40m8', "answers"))) : '') + notAsked(r); })(), '/' + r.hashtag, '#' + r.hashtag); }      // written over a page: the page stays, with the way to the intent
      else { go((opens || '/') + r.hashtag); toast((saved ? Tx('SaySaved', "Saved") : Tx('SayPublished', "Published")) + (r.toJob ? Tx('SayItIsToldToTheNextStepOfTheJob90h7', ". It is told to the next {step} of the job") : '') + (r.stopped ? Tx('SayNotSentToAnAIModelItHolds6l5o', ". Not sent to {an AI model}: it holds “{}” ({})", r.stopped.word, r.stopped.field) : '') + notAsked(r), '/' + r.hashtag, '#' + r.hashtag); }
    } catch (err) { msg.textContent = Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment."); btn.disabled = false; }
  });
