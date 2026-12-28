  /* Share Results (apps/7694844.js): a chat, an answer or a whole run shared as a copy of the member's own, with only them,
     a space, named people, whoever has its link or everyone, with or without the context behind it. What would be in the
     copy, what is left out and who will read it are shown before anything is written; widening who can read something is
     asked once more; taking a share back removes the copy. A link opens one copy to somebody with no account until it is
     taken back, and a copy is kept as a Word file, or as a PDF by the browser's own print. Everything the page shows is
     drawn from `sr`, since the page is drawn again each time the ledger moves. */
  const sr = { data: null, pre: null, busy: false, said: '', form: { from: '', scope: 'chat', to: 'me', space: '', people: '', context: false } };
  const srUrl = token => location.origin + '/shared/' + token;
  const srFiles = args => { const at = as => '/api/shareresults/copy?' + new URLSearchParams({ ...args, as, tz: new Date().getTimezoneOffset() });      // a copy to keep: Word, or a page that opens the browser's own print window, where it is saved as a PDF
    return '<a class="btn small line" href="' + esc(at('word')) + '" download>' + icon('file-lines') + ' ' + Hx('SayWord', "Word") + '</a> <a class="btn small line" href="' + esc(at('page')) + '" target="_blank" rel="noopener">' + icon('print') + ' ' + Hx('SayPDFOrPrint9imm', "PDF or print") + '</a>'; };
  const srTo = x => x.to === 'me' ? Tx('SayYouAndAdministrators', "You and {administrators}") : x.to === 'link' ? Tx('SayAnyoneWithItsLink', "Anyone with its link") : x.to === 'everyone' ? Tx('SayEveryone', "Everyone") : (x.names || []).join(', ') || (x.to === 'space' ? Tx('SayASpace', "{A space}") : Tx('SayNamedPeople', "Named people"));
  function srPre(p) {
    return '<div class="agnew kspre srpre"><h2 class="sec"><span>' + Hx('SayToBeShared', "To be shared") + '</span></h2>'
      + '<p class="ksn"><b>' + esc(p.title || '#' + p.from) + '</b></p>'
      + '<p class="ksn">' + Hx('SayACopyOfYourOwnReadableBy47lu', "A copy of your own, readable by {}.", '<b>' + esc(p.to.said) + '</b>') + ' <span class="dim">' + (p.intents === 1 ? Hx('Say1Intent2zao', "1 {intent}") : Hx('SayIntents0htp', "{} {intents}", n(p.intents))) + ', ' + Hx('SayCharacters3bxa', "{} characters", n(p.chars)) + '</span></p>'
      + (p.closed ? '<p class="hint">' + icon('lock') + ' ' + (p.closed === 1 ? Hx('Say1IntentWasWrittenForAFewBySomebodyElseItIsNo1jxp', "1 {intent} was written for a few by somebody else. It is not yours to open, and is left out.") : Hx('SayIntentsWereWrittenForAFewBySomebodyElseTheyA0js8', "{} {intents} were written for a few by somebody else. They are not yours to open, and are left out.", n(p.closed))) + '</p>' : '')
      + (p.over ? '<p class="err">' + Hx('SayItIsLongerThanOneCopyHoldsMoreIntentsAreLeft8fr3', "It is longer than one copy holds: {} more {intents} are left out. Share from a later {intent} to carry them.", n(p.over)) + '</p>' : '')
      + (p.context ? '<p class="hint">' + icon('layer-group') + ' ' + Hx('SayTheCopyLeadsToTheOpenContextIntentsTheAnswer6vel', "The copy leads to the {} open {context} {intents} the answers were told.", n(p.open)) + (p.held ? ' ' + Hx('SayMoreAreNotOpenToEveryoneTheyAreNeverShared2wg7', "{} more are not open to everyone: they are never shared.", n(p.held)) : '') + '</p>' : '')
      + (p.wider ? '<p class="err">' + icon('triangle-exclamation') + ' ' + Hx('SaySomeOfThisCanBeReadOnlyByYouOrByAFewTodaySha3axf', "Some of this can be read only by you or by a few today. Sharing makes the copy readable by {}.", esc(p.to.said)) + '</p>' : '')
      + (p.files ? '<p class="hint">' + icon('image') + ' ' + (p.files === 1 ? Hx('SayWithThePhotoOrVideoInIt2ocw', "With the photo or video in it.") : Hx('SayWithThePhotosAndVideosInIt8j62', "With the {} photos and videos in it.", n(p.files))) + (p.unshown ? ' ' + Hx('SayMoreAreLeftOut3ekv', "{} more are left out.", n(p.unshown)) : '') + '</p>'
          + '<div class="srpics">' + p.shows.map(f => (f.kind === 'photo' ? '<img src="' + esc(f.url) + '" alt="" loading="lazy">' : '<span>' + icon(f.kind === 'video' ? 'film' : 'microphone') + '</span>')).join('') + '</div>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + '<p class="ksn srfiles"><span class="dim">' + Hx('SayOrKeepItAsAFileAndShareNothingHere4b0u', "Or keep it as a file, and share nothing here:") + '</span> ' + srFiles({ from: sr.form.from, scope: sr.form.scope }) + '</p>'
      + '<p class="err" data-msg role="alert">' + esc(sr.said) + '</p><div class="dlgbtns"><button type="button" class="btn line" data-srcancel>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-srgo' + (sr.busy ? ' disabled' : '') + '>' + Hx('SayShareTheCopy', "Share the copy") + '</button></div></div>';
  }
  function srHtml(d) {
    const f = sr.form, opt = (v, cur, text) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + text + '</option>';
    return appHead('ShareResults') + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + duo('<div class="ags">' + (sr.pre ? srPre(sr.pre) : '<form class="agnew srnew" data-srread novalidate><h2 class="sec"><span>' + Hx('SayShareSomething', "Share something") + '</span></h2>'
        + fl('srfrom', Tx('SayWhatToShare', "What to share"), '<input class="field" id="srfrom" name="from" maxlength="62" autocomplete="off" placeholder="#" value="' + esc(f.from) + '">', Hx('SayTheHashtagOfAnIntentAnAnswerOrAnyIntentOfACh6tdz', "The #{hashtag} of {an intent}: an answer, or any {intent} of a chat or a run."))
        + fl('srscope', W('ShareHowMuch'), '<select class="field" id="srscope" name="scope">' + menuOpts('ShareHowMuch', f.scope) + '</select>')
        + fl('srto', W('ShareWith'), '<select class="field" id="srto" name="to">' + menuPairs('ShareWith').filter(([k]) => k !== 'space' || d.spaces.length).map(([k, name]) => opt(k, f.to, name)).join('') + '</select>')
        + '<div data-srspace' + (f.to === 'space' ? '' : ' hidden') + '>' + fl('srspace', Tx('SayWhichSpace', "Which {space}"), '<select class="field" id="srspace" name="space">' + d.spaces.map(p => opt(p.handle, f.space, esc(p.name))).join('') + '</select>', Hx('SayItsMembersCanReadTheCopy68yg', "Its {members} can read the copy.")) + '</div>'
        + '<div data-srpeople' + (f.to === 'people' ? '' : ' hidden') + '>' + fl('srpeople', Tx('SayTheirHandles6v4w', "Their @{handles}"), '<input class="field" id="srpeople" name="people" autocomplete="off" placeholder="@" value="' + esc(f.people) + '">', Hx('SayUpToWithASpaceBetweenThem81tt', "Up to {}, with a space between them.", n(d.most.people))) + '</div>'
        + '<label class="srck"><input type="checkbox" name="context"' + (f.context ? ' checked' : '') + '> <span>' + Hx('SayWithTheContextBehindIt', "With the {context} behind it") + '</span></label>'
        + '<p class="hint">' + Hx('SayTheCopyThenLeadsToTheContextIntentsTheAnswer9tue', "The copy then leads to the {context} {intents} the answers were told, where those are open to everyone. {Context} with a limit on it is never shared.") + '</p>'
        + '<p class="err" data-msg role="alert">' + esc(sr.said) + '</p><div class="dlgbtns"><button class="btn line"' + (sr.busy ? ' disabled' : '') + '>' + Hx('SaySeeWhatWillBeShared', "See what will be shared") + '</button></div></form>') + '</div>',
      '<div class="ags"><h2 class="sec"><span>' + Hx('SayWhatYouShared', "What you shared") + '</span></h2>'
      + (d.list.length ? cards(d.list.map(x => '<article class="agc ksd" data-srdoc="' + esc(x.intent) + '"><div class="agh"><span class="agi">' + icon(x.link ? 'link' : x.to === 'everyone' ? 'globe' : x.to === 'me' || x.to === 'link' ? 'lock' : 'user-group') + '</span><div class="agn"><a class="u" href="/' + esc(x.intent) + '"><b>' + esc(x.title || '#' + x.intent) + '</b></a>'
          + '<p class="dim ksfrom">' + icon('share-from-square') + ' <span>' + esc(srTo(x)) + (x.context ? ' · ' + Hx('SayWithItsOpenContext2t1w', "with its open {context}") : '') + '</span></p></div></div>'
          + (x.link ? '<div class="agr srlink"><input class="field" readonly aria-label="' + Hx('SayItsLink', "Its link") + '" value="' + esc(srUrl(x.link)) + '"><button type="button" class="btn small" data-srcopy="' + esc(x.link) + '">' + icon('copy') + ' ' + Hx('SayCopyTheLink', "Copy the link") + '</button></div>'
              + '<p class="hint">' + Hx('SayWhoeverHasThisLinkReadsTheCopyWithNoAccountA5a1p', "Whoever has this link reads the copy, with no account, and can keep it as a file. No search engine lists it.") + '</p>' : '')
          + '<div class="agr srfiles">' + srFiles({ intent: x.intent }) + ' <button type="button" class="btn small line" data-srlink="' + esc(x.intent) + '" data-on="' + (x.link ? '' : '1') + '">' + icon(x.link ? 'xmark' : 'link') + ' ' + (x.link ? Hx('SayTakeTheLinkBack', "Take the link back") : Hx('SayMakeALink', "Make a link")) + '</button></div>'
          + '<div class="agr aga"><span class="dim">' + (x.origin ? Hx('SayACopyMadeFrom2uz4', "A copy made from {}", '<a class="u" href="/' + esc(x.origin) + '">#' + esc(x.origin) + '</a>') : Hx('SayWhatItWasMadeFromIsGone', "What it was made from is gone")) + '</span><span><button type="button" class="btn small line" data-srremove="' + esc(x.intent) + '">' + icon('rotate-left') + ' ' + Hx('SayTakeTheCopyBack', "Take the copy back") + '</button></span></div></article>').join(''))
        : empty(Tx('SayYouHaveSharedNothingYet', "You have shared nothing yet"), Tx('SayPointItAtAnIntentYouSeeWhatWillBeInTheCopyAn2i4m', "Point it at {an intent}. You see what will be in the copy, and who will read it, before anything is shared.")))
      + '<p class="hint">' + Hx('SayNoAIModelIsAskedAnythingHere9del', "No {AI model} is asked anything here.") + '</p></div>', 'form');
  }
  views.shareresults = async () => {
    if (!ME) return signInFirst();
    document.title = W('ShareResults') + ' | ' + SITE.name;
    const r = await get('/api/shareresults').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ShareResults') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    sr.data = r; if (!sr.form.space && r.spaces[0]) sr.form.space = r.spaces[0].handle;
    return srHtml(r);
  };
  // what was chosen on the way through its form on Mench: the copy is shown here before it is shared (forms.js)
  const srWalked = (body, r) => { const to = body.to || {}; Object.assign(sr, { form: { from: body.from, scope: body.scope, to: to.kind || 'me', space: to.space || '', people: to.people || '', context: false }, pre: r, said: '' }); go(urlOf('shareresults')); };
  const srAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const srSend = async body => { const r = await post('/api/shareresults', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  const srBody = () => { const f = sr.form; return { from: f.from, scope: f.scope, context: f.context, to: { kind: f.to, space: f.space, people: f.people } }; };
  document.addEventListener('change', e => { const f = e.target.id === 'srto' ? e.target.closest('form[data-srread]') : null; if (!f) return;      // the audience chosen shows what it needs: a space, or names
    f.querySelector('[data-srspace]').hidden = e.target.value !== 'space'; f.querySelector('[data-srpeople]').hidden = e.target.value !== 'people'; });
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-srcancel]'), go = e.target.closest('[data-srgo]'), rm = e.target.closest('[data-srremove]'), cp = e.target.closest('[data-srcopy]'), ln = e.target.closest('[data-srlink]');
    if (!sr.data || !(cancel || go || rm || cp || ln)) return;
    e.preventDefault(); if (sr.busy) return;
    if (cp) { const text = srUrl(cp.dataset.srcopy); try { await navigator.clipboard.writeText(text); toast(Tx('SayCopied', "Copied")); } catch (err) { toast(text); } return; }
    if (ln) {      // a link made or taken back: asked once more either way
      if (ln.disabled) return; ln.disabled = true; const ask = { do: 'link', intent: ln.dataset.srlink, on: !!ln.dataset.on };
      let r = await srSend(ask); if (r.ask) { if (!(await sure(r.ask, ask.on ? Tx('SayMakeTheLink', "Make the link") : Tx('SayTakeItBack', "Take it back")))) { ln.disabled = false; return; } r = await srSend({ ...ask, confirmed: true }); }
      toast(r.ok ? (ask.on ? Tx('SayTheLinkIsMadeCopyItAndSendIt3mmz', "The link is made: copy it and send it") : Tx('SayTakenBackTheLinkOpensNothingNow40qg', "Taken back: the link opens nothing now")) : r.error); return srAgain();
    }
    if (cancel) { sr.pre = null; sr.said = ''; return srAgain(); }
    if (go) {
      sr.busy = true; go.disabled = true;
      let r = await srSend({ do: 'share', ...srBody() });
      if (r.ask) { if (!(await sure(r.ask, Tx('SayShareIt', "Share it")))) { sr.busy = false; go.disabled = false; return; } r = await srSend({ do: 'share', ...srBody(), confirmed: true }); }      // widening who can read something is asked once more
      sr.busy = false;
      if (!r.ok) { sr.said = r.error; return srAgain(); }
      sr.pre = null; sr.said = ''; sr.form.from = ''; toast(Tx('SaySharedWith0fms', "Shared with {}", r.to.said)); return srAgain();
    }
    if (rm.disabled) return; rm.disabled = true;
    const first = await srSend({ do: 'remove', intent: rm.dataset.srremove });
    if (!first.ok && !first.ask) { toast(first.error); return srAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayTakeItBack', "Take it back")))) { rm.disabled = false; return; }
    const r = first.ask ? await srSend({ do: 'remove', intent: rm.dataset.srremove, confirmed: true }) : first;
    toast(r.ok ? Tx('SayTakenBackTheCopyIsRemoved97xz', "Taken back: the copy is removed") : r.error); return srAgain();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-srread]') ? e.target : null; if (!f) return;
    e.preventDefault(); if (!sr.data || sr.busy) return;
    sr.form = { from: f.elements.from.value.trim(), scope: f.elements.scope.value, to: f.elements.to.value, space: f.elements.space ? f.elements.space.value : '', people: f.elements.people.value.trim(), context: f.elements.context.checked };
    if (!sr.form.from) return f.elements.from.focus();
    sr.busy = true; const r = await srSend({ do: 'read', ...srBody() }); sr.busy = false;
    if (!r.ok) sr.said = r.error; else { sr.said = ''; sr.pre = r; }
    return srAgain();
  });
