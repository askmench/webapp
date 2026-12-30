  // https://mench.com/@44403 New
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
      if (whole.closest('#wdrop[data-kind="reply"]') && whole.dataset.wany === undefined) { if (whole.dataset.wform) formPick(whole); else aiPick(whole); } else insLine(whole.dataset.insline); return; }      // (data-wany: an entry of a list Mench added to Reply, referenced like any entity)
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
      const kept = await sealFiles(add.lines.length ? String(f.text.value).replace(/\s+$/, '') + '\n' + add.lines.join('\n') : f.text.value), words = kept.text;
      if (kept.error) { msg.textContent = kept.error; btn.disabled = false; return; }
      const r = await post('/api/intents', { text: fullText(words), hashtag: f.hashtag.value.trim(), edit: draft.edit, ...(options ? { options, multi: !!draft.poll.multi } : {}), ...(draft.reply && draft.pub ? { public: true } : {}), ...(many ? { sure: true } : {}) });      // public: a reply its writer made public (readers.js); sure: they have seen the price of asking so many
      if (!r.ok) { msg.textContent = r.error || Tx('SayThatWasNotPublished', "That was not published"); btn.disabled = false; return; }
      sentOpen.clear();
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

  const busy = () => !!document.querySelector('dialog[open]');
  // S goes to the search box, from anywhere a letter is not being typed
  document.addEventListener('keydown', e => {
    if ((e.key !== 's' && e.key !== 'S') || e.metaKey || e.ctrlKey || e.altKey || busy()) return;
    const t = document.activeElement; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
    e.preventDefault();
    const box = $('xq'); if (box) { box.focus(); box.select(); return; }
    go(urlOf('explore')); const wait = setInterval(() => { const b = $('xq'); if (b) { clearInterval(wait); b.focus(); } }, 40); setTimeout(() => clearInterval(wait), 3000);
  });     // an editor or a question is on screen: the page under it stays where it is
  document.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && views.focusTag && route()[0] === 'intent' && !busy() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); late('focusOpen', views.focusTag); } });
  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (y0 === null || route()[0] !== 'intent' || !views.focusTag || busy()) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd && y0 - e.changedTouches[0].clientY > 80) late('focusOpen', views.focusTag);
    y0 = null;
  }, { passive: true });
  document.addEventListener('error', e => { const img = e.target; if (img.tagName === 'IMG' && img.dataset.letter) img.replaceWith(img.dataset.letter); }, true);   // a picture that is gone
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (live) beat(); sync(); });
  window.addEventListener('popstate', () => { const d = $('dlg'); if (d && d.open) d.close(); backs.forEach(f => f()); render(); });

  // The page is drawn once it knows who is reading. Drawn before, a member-only page showed the sign-in screen for a
  // moment to someone who was signed in. If the answer does not come, it is drawn for a visitor.
  /* An intent started somewhere else (Mench for Chrome's Snap): /#compose= and its words open the writing window with them,
     to read, change and publish; nothing is published by the address itself. Signed out, the words wait in this tab while
     the member signs in. The words travel after the #, which is never sent to the server. */
  function composeWaiting() {
    let text = ''; try { text = sessionStorage.getItem('menchCompose') || ''; } catch (e) { return; }
    if (!text || !ME) return; try { sessionStorage.removeItem('menchCompose'); } catch (e) { /* kept, and offered again */ }
    setTimeout(() => composer({ text: text.slice(0, 12000) }), 60);
  }
  function composeFromHash() {
    const m = /^#compose=([\s\S]*)$/.exec(location.hash); if (!m) return;
    let text = ''; try { text = decodeURIComponent(m[1]); } catch (e) { return; }
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!text.trim()) return;
    try { sessionStorage.setItem('menchCompose', text.slice(0, 12000)); } catch (e) { if (ME) composer({ text: text.slice(0, 12000) }); return; }
    if (ME) composeWaiting(); else go(loginFor());
  }
  /* Save from the browser (Mench for Chrome's Snap): /#keep= carries the page's address, its title, what was selected and what
     the page says of itself. The server writes the intent that would keep it (about its writer and limited to them, until they
     name another entity) and the writing window opens with it, to read, change and publish: nothing is saved by the address
     itself. Signed out, it waits in this tab while the member signs in. */
  function keepWaiting() {
    let raw = ''; try { raw = sessionStorage.getItem('menchKeep') || ''; } catch (e) { return; }
    if (!raw || !ME) return; try { sessionStorage.removeItem('menchKeep'); } catch (e) { /* kept, and offered again */ }
    let k = null; try { k = JSON.parse(raw); } catch (e) { return; }
    if (!k || typeof k !== 'object') return;
    setTimeout(async () => {
      const r = await post('/api/chromeextension/keep', { url: String(k.u || ''), title: String(k.t || ''), text: String(k.s || ''), description: String(k.d || '') }).catch(() => null);
      if (r && r.ok) { composer({ text: r.text }); if (r.cut) toast(Tx('SayThatSelectionIsLongerThanIsKeptAtOnceItsBegi1d26', "That selection is longer than is kept at once: its beginning is here")); }
      else toast((r && r.error) || Tx('SayThatPageCouldNotBeReadForSaving', "That page could not be read for saving"));
    }, 60);
  }
  function keepFromHash() {
    const m = /^#keep=([\s\S]*)$/.exec(location.hash); if (!m) return;
    let raw = ''; try { raw = decodeURIComponent(m[1]); } catch (e) { return; }
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!raw.trim() || raw.length > 40000) return;
    try { sessionStorage.setItem('menchKeep', raw); } catch (e) { return; }
    if (ME) keepWaiting(); else go(loginFor());
  }
  window.addEventListener('hashchange', composeFromHash);
  window.addEventListener('hashchange', keepFromHash);
  (window.MENCH_ME || get('/api/me')).then(r => { ME = (r && r.entity) || null; }, () => {}).then(() => { started = true; render(); composeFromHash(); keepFromHash(); });
