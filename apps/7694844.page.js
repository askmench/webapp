  /* Share Results (apps/7694844.js; Shervin chose it on 15 December 2026 and greenlit it on 16 December): a chat, an answer
     or a whole run shared as a copy of the member's own, with only them, a project, named people or everyone, with or
     without the context behind it. What would be in the copy, what is left out and who will read it are shown before
     anything is written; widening who can read something is asked once more; taking a share back removes the copy.
     Everything the page shows is drawn from `sr`, since the page is drawn again each time the ledger moves. */
  const sr = { data: null, pre: null, busy: false, said: '', form: { from: '', scope: 'chat', to: 'me', project: '', people: '', context: false } };
  const srTo = x => x.to === 'me' ? Tx('SayOnlyYou', "Only you") : x.to === 'everyone' ? Tx('SayEveryone', "Everyone") : (x.names || []).join(', ') || (x.to === 'project' ? Tx('SayAProject', "A project") : Tx('SayNamedPeople', "Named people"));
  function srPre(p) {
    return '<div class="agnew kspre srpre"><h2 class="sec"><span>' + Hx('SayToBeShared', "To be shared") + '</span></h2>'
      + '<p class="ksn"><b>' + esc(p.title || '#' + p.from) + '</b></p>'
      + '<p class="ksn">' + Hx('SayACopyOfYourOwnReadableBy47lu', "A copy of your own, readable by {}.", '<b>' + esc(p.to.said) + '</b>') + ' <span class="dim">' + (p.posts === 1 ? Hx('Say1Post8i4v', "1 post") : Hx('SayPosts47n1', "{} posts", n(p.posts))) + ', ' + Hx('SayCharacters3bxa', "{} characters", n(p.chars)) + '</span></p>'
      + (p.closed ? '<p class="hint">' + icon('lock') + ' ' + (p.closed === 1 ? Hx('Say1PostWasWrittenForAFewBySomebodyElseItIsNotY7jm4', "1 post was written for a few by somebody else. It is not yours to open, and is left out.") : Hx('SayPostsWereWrittenForAFewBySomebodyElseTheyAre2twd', "{} posts were written for a few by somebody else. They are not yours to open, and are left out.", n(p.closed))) + '</p>' : '')
      + (p.over ? '<p class="err">' + Hx('SayItIsLongerThanOneCopyHoldsMorePostsAreLeftOu4h2l', "It is longer than one copy holds: {} more posts are left out. Share from a later post to carry them.", n(p.over)) + '</p>' : '')
      + (p.context ? '<p class="hint">' + icon('layer-group') + ' ' + Hx('SayTheCopyLeadsToTheOpenContextPostsTheAnswersW098m', "The copy leads to the {} open context posts the answers were told.", n(p.open)) + (p.held ? ' ' + Hx('SayMoreAreNotOpenToEveryoneTheyAreNeverShared2wg7', "{} more are not open to everyone: they are never shared.", n(p.held)) : '') + '</p>' : '')
      + (p.wider ? '<p class="err">' + icon('triangle-exclamation') + ' ' + Hx('SaySomeOfThisCanBeReadOnlyByYouOrByAFewTodaySha3axf', "Some of this can be read only by you or by a few today. Sharing makes the copy readable by {}.", esc(p.to.said)) + '</p>' : '')
      + '<blockquote class="kssample">' + esc(p.sample) + (p.chars > p.sample.length ? ' …' : '') + '</blockquote>'
      + '<p class="err" data-msg role="alert">' + esc(sr.said) + '</p><div class="dlgbtns"><button type="button" class="btn line" data-srcancel>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn" data-srgo' + (sr.busy ? ' disabled' : '') + '>' + Hx('SayShareTheCopy', "Share the copy") + '</button></div></div>';
  }
  function srHtml(d) {
    const f = sr.form, opt = (v, cur, text) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + text + '</option>';
    return appHead('ShareResults') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (sr.pre ? srPre(sr.pre) : '<form class="agnew srnew" data-srread novalidate><h2 class="sec"><span>' + Hx('SayShareSomething', "Share something") + '</span></h2>'
        + fl('srfrom', Tx('SayWhatToShare', "What to share"), '<input class="field" id="srfrom" name="from" maxlength="62" autocomplete="off" placeholder="#" value="' + esc(f.from) + '">', Hx('SayTheHashtagOfAPostAnAnswerOrAnyPostOfAChatOrA8bkg', "The #hashtag of a post: an answer, or any post of a chat or a run."))
        + fl('srscope', Tx('SayHowMuchOfIt', "How much of it"), '<select class="field" id="srscope" name="scope">' + opt('chat', f.scope, Hx('SayTheWholeConversationItIsIn', "The whole conversation it is in")) + opt('run', f.scope, Hx('SayThisPostAndEverythingUnderIt', "This post and everything under it")) + opt('post', f.scope, Hx('SayThisPostOnly', "This post only")) + '</select>')
        + fl('srto', Tx('SayWhoCanReadTheCopy', "Who can read the copy"), '<select class="field" id="srto" name="to">' + opt('me', f.to, Hx('SayOnlyYou', "Only you")) + (d.projects.length ? opt('project', f.to, Hx('SayAProject', "A project")) : '') + opt('people', f.to, Hx('SayNamedPeople', "Named people")) + opt('everyone', f.to, Hx('SayEveryone', "Everyone")) + '</select>')
        + '<div data-srproject' + (f.to === 'project' ? '' : ' hidden') + '>' + fl('srproject', Tx('SayWhichProject', "Which project"), '<select class="field" id="srproject" name="project">' + d.projects.map(p => opt(p.handle, f.project, esc(p.name))).join('') + '</select>', Hx('SayItsMembersCanReadTheCopy68yg', "Its members can read the copy.")) + '</div>'
        + '<div data-srpeople' + (f.to === 'people' ? '' : ' hidden') + '>' + fl('srpeople', Tx('SayTheirHandles6v4w', "Their @handles"), '<input class="field" id="srpeople" name="people" autocomplete="off" placeholder="@" value="' + esc(f.people) + '">', Hx('SayUpToWithASpaceBetweenThem81tt', "Up to {}, with a space between them.", n(d.most.people))) + '</div>'
        + '<label class="srck"><input type="checkbox" name="context"' + (f.context ? ' checked' : '') + '> <span>' + Hx('SayWithTheContextBehindIt', "With the context behind it") + '</span></label>'
        + '<p class="hint">' + Hx('SayTheCopyThenLeadsToTheContextPostsTheAnswersW38or', "The copy then leads to the context posts the answers were told, where those are open to everyone. Context with a limit on it is never shared.") + '</p>'
        + '<p class="err" data-msg role="alert">' + esc(sr.said) + '</p><div class="dlgbtns"><button class="btn line"' + (sr.busy ? ' disabled' : '') + '>' + Hx('SaySeeWhatWillBeShared', "See what will be shared") + '</button></div></form>')
      + '<h2 class="sec"><span>' + Hx('SayWhatYouShared', "What you shared") + '</span></h2>'
      + (d.list.length ? d.list.map(x => '<article class="agc ksd" data-srdoc="' + esc(x.post) + '"><div class="agh"><span class="agi">' + icon(x.to === 'me' ? 'lock' : x.to === 'everyone' ? 'globe' : 'user-group') + '</span><div class="agn"><a class="u" href="/' + esc(x.post) + '"><b>' + esc(x.title || '#' + x.post) + '</b></a>'
          + '<p class="dim ksfrom">' + icon('share-from-square') + ' <span>' + esc(srTo(x)) + (x.context ? ' · ' + Hx('SayWithItsOpenContext2t1w', "with its open context") : '') + '</span></p></div></div>'
          + '<div class="agr aga"><span class="dim">' + (x.origin ? Hx('SayACopyMadeFrom2uz4', "A copy made from {}", '<a class="u" href="/' + esc(x.origin) + '">#' + esc(x.origin) + '</a>') : Hx('SayWhatItWasMadeFromIsGone', "What it was made from is gone")) + '</span><span><button type="button" class="btn small line" data-srremove="' + esc(x.post) + '">' + icon('rotate-left') + ' ' + Hx('SayTakeBack', "Take back") + '</button></span></div></article>').join('')
        : empty(Tx('SayYouHaveSharedNothingYet', "You have shared nothing yet"), Tx('SayPointItAtAPostAboveYouSeeWhatWillBeInTheCopy579s', "Point it at a post above. You see what will be in the copy, and who will read it, before anything is shared.")))
      + '<p class="hint">' + Hx('SayNoModelIsAskedAnythingHereNotBuiltYetSharing1nw5', "No model is asked anything here. Not built yet: sharing by a link with somebody who has no account, and a copy as a document or a PDF.") + '</p></div>';
  }
  views.shareresults = async () => {
    if (!ME) return signInFirst();
    document.title = W('ShareResults') + ' | ' + SITE.name;
    const r = await get('/api/shareresults').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('ShareResults') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    sr.data = r; if (!sr.form.project && r.projects[0]) sr.form.project = r.projects[0].handle;
    return srHtml(r);
  };
  const srAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  const srSend = async body => { const r = await post('/api/shareresults', body).catch(() => null); if (!r || (!r.ok && !r.ask)) return { ok: false, error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; return r; };
  const srBody = () => { const f = sr.form; return { from: f.from, scope: f.scope, context: f.context, to: { kind: f.to, project: f.project, people: f.people } }; };
  document.addEventListener('change', e => { const f = e.target.id === 'srto' ? e.target.closest('form[data-srread]') : null; if (!f) return;      // the audience chosen shows what it needs: a project, or names
    f.querySelector('[data-srproject]').hidden = e.target.value !== 'project'; f.querySelector('[data-srpeople]').hidden = e.target.value !== 'people'; });
  document.addEventListener('click', async e => {
    const cancel = e.target.closest('[data-srcancel]'), go = e.target.closest('[data-srgo]'), rm = e.target.closest('[data-srremove]');
    if (!sr.data || !(cancel || go || rm)) return;
    e.preventDefault(); if (sr.busy) return;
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
    const first = await srSend({ do: 'remove', post: rm.dataset.srremove });
    if (!first.ok && !first.ask) { toast(first.error); return srAgain(); }
    if (first.ask && !(await sure(first.ask, Tx('SayTakeItBack', "Take it back")))) { rm.disabled = false; return; }
    const r = first.ask ? await srSend({ do: 'remove', post: rm.dataset.srremove, confirmed: true }) : first;
    toast(r.ok ? Tx('SayTakenBackTheCopyIsRemoved97xz', "Taken back: the copy is removed") : r.error); return srAgain();
  });
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-srread]') ? e.target : null; if (!f) return;
    e.preventDefault(); if (!sr.data || sr.busy) return;
    sr.form = { from: f.elements.from.value.trim(), scope: f.elements.scope.value, to: f.elements.to.value, project: f.elements.project ? f.elements.project.value : '', people: f.elements.people.value.trim(), context: f.elements.context.checked };
    if (!sr.form.from) return f.elements.from.focus();
    sr.busy = true; const r = await srSend({ do: 'read', ...srBody() }); sr.busy = false;
    if (!r.ok) sr.said = r.error; else { sr.said = ''; sr.pre = r; }
    return srAgain();
  });
