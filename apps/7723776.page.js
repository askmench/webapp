  /* Context (apps/7723776.js; Shervin, 18 December 2026, 4:04 am): "Create a new app called Context where I can go and see
     the context per project ... the input could be any user. If I have projects, it would also suggest those ... allows
     anyone to see the context that gets passed to an AI ... Optimize Context ... on an entire context of a user."
     Any user, by its handle: its card, what an AI is told when a post names it (with the member's switch), the posts of
     context that name it, the users linked to it, and every open post that references it, a page at a time. Optimize
     Context asks the member's model to rewrite the posts of it they wrote, one question a post, at their press; each new
     version is read beside the old, changed if they want, and kept only when ticked and saved, as a new version of its
     post. The lines of a post that begin with a reference are never sent and never changed. */
  const ctx = { data: null, user: '', more: false, pick: new Set(), opt: 0, say: '', to: '', run: null, made: [], keep: new Set(), stop: false, said: '' };
  const ctxTokens = v => n(Math.round(v || 0));
  const ctxChip = (u, extra) => '<a class="ctxu" href="' + urlOf('context') + '/' + encodeURIComponent(u.handle) + '" title="@' + esc(u.handle) + '">' + coverIcon(u.cover, 'user') + '<span>' + esc(u.name || u.handle) + '</span>' + (extra || '') + '</a>';
  function ctxFind(d) {
    const s = d.suggest || [];
    return '<form class="ctxfind" data-ctxfind novalidate role="search"><label class="vh" for="ctxuser">' + Hx('SayASourcesHandle11iv', "A source's handle") + '</label>'
      + '<input class="field" id="ctxuser" name="user" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="61" placeholder="' + Hx('SayHandleOfAnySource1of8', "@Handle of any source") + '" value="' + esc(d.user ? '@' + d.user.handle : ctx.user ? '@' + ctx.user : '') + '">'
      + '<button class="btn">' + Hx('SayOpen', "Open") + '</button></form>'
      + (s.length ? '<div class="ctxsug" role="group" aria-label="' + Hx('SaySuggested', "Suggested") + '">' + s.map(u => ctxChip(u, u.you ? ' <small class="dim">' + Hx('SayYou8pmq', "you") + '</small>' : u.project ? ' <small class="dim">' + Hx('SayTeam211d', "team") + '</small>' : '')).join('') + '</div>' : '');
  }
  function ctxRow(r, kind) {
    const pick = r.mine && ctx.data && ctx.data.can ? '<input type="checkbox" class="ctxpk" data-ctxpick="' + esc(r.post) + '"' + (ctx.pick.has(r.post) ? ' checked' : '') + ' aria-label="' + Hx('SayRewriteWithOptimizeContext3k9l', "Rewrite {} with Optimize Context", esc(r.title)) + '">' : '<span class="ctxpk"></span>';
    return '<li class="ctxr">' + pick
      + (kind ? '<span class="ctxk" title="' + esc(kind.name) + '">' + coverIcon(kind.cover, 'book-open') + '</span>' : '')
      + '<span class="ctxt"><a class="u" href="/' + encodeURIComponent(r.post) + '">' + esc(r.title) + '</a>'
      + '<small class="dim">' + (kind ? esc(kind.name) + ' · ' : '') + (r.mine ? Hx('SayYours1xm1', "yours") : '@' + esc(r.by.handle)) + ' · ' + Hx('SayTokens9dz0', "~{} tokens", ctxTokens(r.tokens))
        + (r.reads === 'me' ? ' · <span>' + icon('lock') + ' ' + Hx('SayOnlyYouReadIt1ctm', "only you read it") + '</span>' : r.reads === 'some' ? ' · <span>' + icon('lock') + ' ' + Hx('SayLimitedToSomeReaders0ixx', "limited to some readers") + '</span>' : r.fact ? ' · <span>' + Hx('SayAFactAnyoneMayRead701a', "a fact anyone may read") + '</span>' : '')
        + (r.source && r.source.url ? ' · <span>' + Hx('SayFrom9tdq', "from") + ' <a class="u" href="' + esc(r.source.url) + '" target="_blank" rel="noopener nofollow">' + esc(String(r.source.url).replace(/^https:\/\//, '').split('/')[0]) + '</a></span>' : r.source && r.source.post ? ' · <span>' + Hx('SayFrom9tdq', "from") + ' <a class="u" href="/' + encodeURIComponent(r.source.post) + '">#' + esc(r.source.post) + '</a></span>' : '')
        + (r.forMembers ? ' · <span title="' + Hx('SayWrittenByOneOfThoseWhoRunItItIsToldToEveryMe922f', "Written by one of those who run it: it is told to every member's AI for a note that names it") + '">' + icon('users') + ' ' + Hx('SayToldToItsMembers6jf3', "told to its members") + '</span>' : '') + '</small>'
      + '<span class="ctxx">' + esc(r.text) + '</span></span></li>';
  }
  function ctxOptimize(d) {
    const c = d.can, o = d.optimize; if (!c || !o) return '';
    const mine = d.mine || [], picked = mine.filter(m => ctx.pick.has(m.post)), toks = picked.reduce((t, m) => t + m.tokens, 0);
    const running = ctx.run && !ctx.run.done;
    return '<section class="ctxopt" id="optimizecontext"><h2 class="sec"><span data-glance="@' + esc(o.handle) + '">' + coverIcon(o.cover, 'wand-magic-sparkles') + ' ' + esc(o.name) + '</span><b>' + n(mine.length) + '</b></h2>'
      + (o.about ? '<p class="hint">' + esc(o.about) + '</p>' : '')
      + (!mine.length ? '<p class="hint">' + Hx('SayNoneOfTheNotesInThisContextAreYoursOnlyTheNo874z', "None of the notes in this context are yours: only the notes you wrote are rewritten.") + '</p>'
        : '<div class="aeopts" role="group" aria-label="' + Hx('SayWhatToDoWithTheNotes', "What to do with the notes") + '">' + c.options.map(x => '<button type="button" class="aeopt' + (ctx.opt === x.id ? ' on' : '') + '" data-ctxopt="' + x.id + '" aria-pressed="' + (ctx.opt === x.id) + '" title="' + esc(x.about) + '"' + (running ? ' disabled' : '') + '>' + coverIcon(x.cover, 'wand-magic-sparkles') + ' ' + esc(x.name) + '</button>').join('') + '</div>'
          + '<label class="vh" for="ctxsay">' + Hx('SayWhatToDoInYourOwnWords296v', "What to do, in your own words") + '</label><textarea class="field" id="ctxsay" rows="2" maxlength="' + d.most.say + '" placeholder="' + Hx('SayOrSayWhatToDoWithEachNoteInYourOwnWords9j23', "Or say what to do with each note, in your own words") + '"' + (running ? ' disabled' : '') + '>' + esc(ctx.say) + '</textarea>'
          + (c.connected ? fl('ctxto', Tx('SayWrittenBy', "Written by"), agModel(ctx.to, c.choices, 'id="ctxto" aria-label="' + Hx('SayTheModelThatWrites', "The model that writes") + '"' + (running ? ' disabled' : '')), Hx('SayOneQuestionANotePaidWithYourOwnKeyAtMostAnHo1nuy', "One question a note, paid with your own key, at most {} an hour. What each takes is written on its draft, which only you read.", n(d.most.hour)))
            : '<p class="hint">' + Hx('SayItWritesOnceYouHaveConnectedAnAIModelWithYou0wn9', "It writes once you have connected an AI model with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
          + '<div class="ctxgo"><button type="button" class="btn line small" data-ctxall' + (running ? ' disabled' : '') + '>' + (picked.length === mine.length ? Hx('SayTickNone', "Tick none") : Hx('SayTickAllOfMine3vbx', "Tick all {} of mine", n(mine.length))) + '</button>'
            + '<span class="dim">' + Hx('SayTickedAboutTokensToRead9qn2', "{} ticked, about {} tokens to read", n(picked.length), ctxTokens(toks)) + '</span>'
            + (running ? '<span class="ksbusy" role="status">' + icon('spinner') + ' ' + Hx('SayWritingOf4hl1', "Writing {} of {}…", n(ctx.run.at + 1), n(ctx.run.list.length)) + '</span><button type="button" class="btn line small" data-ctxstop>' + Hx('SayStop', "Stop") + '</button>'
              : '<button type="button" class="btn" data-ctxgo' + (!picked.length || !c.connected ? ' disabled' : '') + '>' + Hx('SayWriteNewVersions', "Write new versions") + '</button>') + '</div>')
      + '<p class="err" role="alert">' + esc(ctx.said) + '</p>'
      + ctxReview() + '</section>';
  }
  function ctxReview() {
    if (!ctx.made.length) return '';
    const rows = ctx.made.map((m, i) => m.error
      ? '<li class="ctxrv"><b><a class="u" href="/' + encodeURIComponent(m.post) + '">#' + esc(m.post) + '</a></b><p class="err">' + esc(m.error) + '</p></li>'
      : '<li class="ctxrv' + (m.saved ? ' done' : '') + '"><label class="ctxkeep"><input type="checkbox" data-ctxkeep="' + i + '"' + (ctx.keep.has(i) ? ' checked' : '') + (m.saved ? ' disabled' : '') + '> <b><a class="u" href="/' + encodeURIComponent(m.post) + '">#' + esc(m.post) + '</a></b>'
          + ' <small class="dim">' + Hx('SayCharactersTo62o1', "{} characters to {}", n(m.chars.before), n(m.chars.after)) + (m.by ? ' · ' + esc(m.by.name) : '') + (m.saved ? ' · ' + icon('check') + ' ' + Hx('SaySaved', "Saved") : '') + '</small></label>'
        + '<div class="ctxab"><div><span class="dim small">' + Hx('SayNow', "Now") + '</span><div class="ctxold">' + esc(m.before) + '</div></div>'
        + '<div><label class="dim small" for="ctxnew' + i + '">' + Hx('SayNewVersion', "New version") + '</label><textarea class="field" id="ctxnew' + i + '" data-ctxtext="' + i + '" rows="6" maxlength="14000"' + (m.saved ? ' disabled' : '') + '>' + esc(m.after) + '</textarea></div></div>'
        + (m.dropped && m.dropped.length ? '<p class="small err">' + Hx('SayItNoLongerSaysWriteThemBackInToKeepTheirLink0enh', "It no longer says {}: write them back in to keep their links.", esc(m.dropped.join(', '))) + '</p>' : '')
        + (m.kept && m.kept.length ? '<p class="small dim">' + Hx('SayKeptAsTheyAre9cc5', "Kept as they are: {}", esc(m.kept.join('  '))) + '</p>' : '') + '</li>').join('');
    const left = ctx.made.filter((m, i) => !m.error && !m.saved && ctx.keep.has(i)).length;
    return '<h3 class="sec">' + Hx('SayReadEachNewVersion', "Read each new version") + '</h3><p class="hint">' + Hx('SayChangeWhatYouWantTickTheOnesToKeepAndSaveEac8hfk', "Change what you want, tick the ones to keep, and save: each becomes a new version of its note, and the one before stays on the ledger. Its draft is kept for you alone.") + '</p>'
      + '<ol class="ctxrvs">' + rows + '</ol><div class="ctxgo"><button type="button" class="btn line" data-ctxdrop>' + Hx('SayPutThemAside', "Put them aside") + '</button><button type="button" class="btn" data-ctxsave' + (left ? '' : ' disabled') + '>' + Hx('SaySaveTicked6mg1', "Save {} ticked", n(left)) + '</button></div>';
  }
  function ctxHtml(d) {
    const head = appHead('Context');
    if (!d.user) return head + '<div class="ctxp">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '') + ctxFind(d)
      + (d.missing ? empty(Tx('SayThereIsNoSource1jft', "There is no source @{}", d.missing), Tx('SayTypeTheHandleOfASourceThatExists4wnx', "Type the handle of a source that exists.")) : '') + '</div>';
    const u = d.user, s = d.size, t = d.told, L = d.users;
    const tile = (big, label, tip) => '<div class="cxtile"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><b>' + big + '</b><span>' + esc(label) + '</span></div>';
    const told = '<section class="ctxtold"><h2 class="sec"><span>' + Hx('SayWhatAnAIIsToldWhenANoteNamesIt92uu', "What an AI is told when a note names it") + '</span></h2>'
      + (t.machine ? '<p class="hint">' + Hx('SayItIsAPartOfTheSiteItselfSoItsContextIsNotTol7b17', "It is a part of the site itself, so its context is not told.") + '</p>'
        : '<pre class="ctxcard">' + esc(t.card) + '</pre><p class="hint">' + Hx('SayFirstTheFactsAboutItThatTheReadersOfThatNote7w30', "First the facts about it that the readers of that note may read, up to {}. Then up to {} of its open notes below that share words with that note, each cut to {} characters. A note limited to some readers is told only to a note the same people read.", (esc(n(d.most.told.facts))), (esc(n(d.most.told.posts))), (esc(n(d.most.told.each)))) + '</p>'
          + (t.on === null ? '' : '<p class="ctxsw"><button type="button" class="lmesw" role="switch" aria-checked="' + t.on + '" data-ctxtell aria-label="' + Hx('SayTellMyAIs3kk9', "Tell my AIs: {}", '@' + esc(u.handle)) + '"><i></i></button> ' + (t.on ? Hx('SayYourAIsAreToldItWhenANoteOfYoursNamesIt6rx1', "Your AIs are told it when a note of yours names it.") : Hx('SayYourAIsAreNotToldIt24gy', "Your AIs are not told it.")) + '</p>'))
      + '</section>';
    // Shared entity pages (Shervin, 18 December 2026): a fact is added by writing a post that names the user and the kind
    // of a memory. The press opens the writing window with those two lines; nothing is written until its writer publishes
    const factBar = d.fact ? '<div class="ctxfact"><button type="button" class="btn small" data-ctxfact>' + icon('plus') + ' <span>' + Hx('SayAddAFact', "Add a fact") + '</span></button>'
      + '<p class="hint">' + Hx('SayAFactIsANoteThatNamesAndWhoeverMayReadItHasI4ykn', "A fact is a note that names {} and {}. Whoever may read it has it told to their AI when a note of theirs names {}, up to {} facts an answer. Say where it is from on a line of its own: a web address, or the note it came from. Who reads it is yours to choose in the writing window, before you publish.", '<b>' + esc(d.fact.names) + '</b>', '<b>' + esc(d.fact.kindName) + '</b>', esc(d.fact.names), (esc(n(d.fact.most)))) + '</p></div>' : '';
    const kinds = d.context.length || factBar ? '<section><h2 class="sec"><span>' + Hx('SayContextThatNamesIt', "Context that names it") + '</span><b>' + n(d.context.length) + '</b></h2>' + factBar + (d.context.length ? '<ul class="ctxl">' + d.context.map(r => ctxRow(r, r.kind)).join('') + '</ul>' : '') + '</section>' : '';
    const group = (label, list, more) => list.length ? '<div class="ctxg"><span class="dim">' + esc(label) + '</span>' + list.join('') + (more > 0 ? '<span class="dim">' + Hx('SayMore7un8', "+{} more", n(more)) + '</span>' : '') + '</div>' : '';
    const linked = (L.above.length || L.below.length || L.co.length) ? '<section><h2 class="sec"><span>' + esc(W('ContextLinked')) + '</span></h2>'
      + menuChoices('ContextLinked').map(e => e.key === 'above' ? group(e.name, L.above.map(x => ctxChip(x)), 0) : e.key === 'below' ? group(e.name, L.below.map(x => ctxChip(x)), L.belowCount - L.below.length)
        : group(e.name, L.co.map(x => ctxChip(x, ' <small class="dim">' + n(x.posts) + '</small>')), 0)).join('') + '</section>' : '';
    const posts = '<section><h2 class="sec"><span>' + Hx('SayOpenNotesThatReferenceIt', "Open notes that reference it") + '</span><b>' + n(s.posts) + (s.more ? '+' : '') + '</b></h2>'
      + (d.posts.length ? '<ul class="ctxl" data-ctxposts>' + d.posts.map(r => ctxRow(r)).join('') + '</ul>' + (ctx.more ? '<button type="button" class="btn line small" data-ctxmore>' + Hx('SayLoadMore', "Load more") + '</button>' : '<p class="xend dim">' + Hx('SayAllShown5c9o', "All {} shown", n(d.posts.length)) + '</p>')
        : '<p class="hint">' + Hx('SayNoOpenNoteReferencesItYet53fj', "No open note references it yet.") + '</p>') + '</section>';
    return head + '<div class="ctxp">' + ctxFind(d)
      + '<div class="ctxhead">' + coverIcon(u.cover, 'user') + '<div><b><a class="u" href="/@' + encodeURIComponent(u.handle) + '">' + esc(u.name) + '</a></b> <span class="dim">@' + esc(u.handle) + (u.project ? ' · ' + Hx('SayATeamYouBelongTo618g', "a team you belong to") : '') + '</span>' + (u.about ? '<p class="dim">' + esc(u.about) + '</p>' : '') + '</div></div>'
      + '<div class="cxtiles">' + (big => menuChoices('ContextOfASource').filter(e => big[e.key] !== null).map(e => tile(big[e.key], e.name, e.key === 'tokens' ? Tx('SayTheirCharactersDividedByFour', "Their characters divided by four") : '')).join(''))({ posts: n(s.posts) + (s.more ? '+' : ''), tokens: '~' + ctxTokens(s.tokens), context: n(d.context.length), yours: d.signedIn ? n((d.mine || []).length) : null }) + '</div>'
      + told + ctxOptimize(d) + kinds + linked + posts + '</div>';
  }
  const ctxDraw = () => { const box = document.querySelector('.ctxp'); if (!box || !ctx.data) return; ctxKeepInputs(); const y = window.scrollY, tmp = document.createElement('div'); tmp.innerHTML = ctxHtml(ctx.data); const next = tmp.querySelector('.ctx'); if (next) box.replaceWith(next); window.scrollTo(0, y); };
  function ctxKeepInputs() { const s = $('ctxsay'), t = $('ctxto'); if (s) ctx.say = s.value; if (t) ctx.to = t.value; document.querySelectorAll('[data-ctxtext]').forEach(a => { const m = ctx.made[Number(a.dataset.ctxtext)]; if (m) m.after = a.value; }); }
  views.context = async arg => {
    const want = String(arg || '').replace(/^@/, '');
    document.title = W('Context') + ' | ' + SITE.name;
    if (want.toLowerCase() !== String(ctx.user).toLowerCase()) Object.assign(ctx, { pick: new Set(), made: [], keep: new Set(), run: null, said: '' });
    ctx.user = want;
    const r = await get('/api/context' + (want ? '?user=' + encodeURIComponent(want) : '')).catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('Context') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ctx.data = r; ctx.more = !!r.next;
    if (r.user) document.title = W('Context') + ': ' + r.user.name + ' | ' + SITE.name;
    return ctxHtml(r);
  };
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-ctxfind]'); if (!f) return;
    e.preventDefault(); const v = String(f.user.value || '').trim().replace(/^@/, '');
    go(urlOf('context') + (v ? '/' + encodeURIComponent(v) : ''));
  });
  document.addEventListener('change', e => {
    const pk = e.target.closest('[data-ctxpick]'), kp = e.target.closest('[data-ctxkeep]');
    if (pk && ctx.data) { if (pk.checked) ctx.pick.add(pk.dataset.ctxpick); else ctx.pick.delete(pk.dataset.ctxpick); return ctxDraw(); }
    if (kp && ctx.data) { const i = Number(kp.dataset.ctxkeep); if (kp.checked) ctx.keep.add(i); else ctx.keep.delete(i); return ctxDraw(); }
  });
  // one post after another, each its own question: the page asks, so Stop stops before the next one, and a slow model holds up no request
  async function ctxRun() {
    const d = ctx.data, o = d.can.options.find(x => x.id === ctx.opt), list = (d.mine || []).filter(m => ctx.pick.has(m.post)).map(m => m.post);
    if (!o && ctx.say.trim().length < 3) { ctx.said = Tx('SayChooseWhatToDoOrSayItInYourOwnWords8u32', "Choose what to do, or say it in your own words"); return ctxDraw(); }
    Object.assign(ctx, { run: { list, at: 0, done: false }, stop: false, said: '' }); ctxDraw();
    let misses = 0;                                                  // three refusals in a row (a budget spent, the hour's questions used): the rest would be refused too
    for (let i = 0; i < list.length && !ctx.stop && misses < 3; i++) {
      ctx.run.at = i; ctxDraw();
      const r = await post('/api/context', { do: 'make', post: list[i], user: d.user.handle, option: o ? o.id : 0, say: ctx.say.trim(), to: ctx.to }).catch(e => ({ ok: false, error: e.message }));
      if (ctx.data !== d) return;                                    // another user was opened meanwhile
      if (r && r.ok) { misses = 0; ctx.made.push(r); ctx.keep.add(ctx.made.length - 1); } else { misses++; ctx.made.push({ post: list[i], error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }); }
    }
    ctx.run.done = true; ctxDraw();
  }
  async function ctxSave() {
    ctxKeepInputs();
    const todo = ctx.made.map((m, i) => [m, i]).filter(([m, i]) => !m.error && !m.saved && ctx.keep.has(i));
    if (!todo.length) return;
    // what a new version no longer references, from what its post said: those links go when it is saved, so it is said before
    const refsIn = t => new Set((String(t || '').match(/(?<![A-Za-z0-9_@#\u2060])[@#][A-Za-z0-9_]+/g) || []).map(r => r.toLowerCase()));
    const gone = todo.flatMap(([m]) => { const now = refsIn(m.after); return [...refsIn(m.before)].filter(r => !now.has(r)).map(r => r + ' (#' + m.post + ')'); });
    if (!await sure(Tx('SaySaveNewVersionsOfYourNotes76v8', "Save {} new versions of your notes?", todo.length), Tx('SaySave', "Save"),
      Tx('SayTheWordsBeforeStayOnTheLedgerAsEarlierVersio5m93', "The words before stay on the ledger as earlier versions.") + (gone.length ? ' ' + Tx('SayTheseReferencesGoWithTheWordsThatHeldThem2fka', "These references go with the words that held them: {}", gone.slice(0, 12).join(', ') + (gone.length > 12 ? ' …' : '')) : ''))) return;
    let saved = 0, failed = 0;
    for (const [m] of todo) {
      const r = await post('/api/context', { do: 'save', post: m.post, text: m.after, version: m.version }).catch(e => ({ ok: false, error: e.message }));
      if (r && r.ok) { m.saved = true; saved++; } else { m.error = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); failed++; }
    }
    toast(failed ? Tx('SaySavedNotSaved4wa8', "{} saved, {} not saved", saved, failed) : Tx('SayNewVersionsSaved3joy', "{} new versions saved", saved));
    const fresh = await get('/api/context?user=' + encodeURIComponent(ctx.data.user.handle)).catch(() => null); if (fresh && fresh.ok) { ctx.data = fresh; ctx.more = !!fresh.next; }
    ctxDraw();
  }
  document.addEventListener('click', async e => {
    if (!ctx.data || !e.target.closest('.ctxp')) return;
    const opt = e.target.closest('[data-ctxopt]');
    if (opt) { ctxKeepInputs(); const id = Number(opt.dataset.ctxopt); ctx.opt = ctx.opt === id ? 0 : id; ctx.said = ''; return ctxDraw(); }
    if (e.target.closest('[data-ctxall]')) { const mine = ctx.data.mine || []; if (mine.every(m => ctx.pick.has(m.post))) ctx.pick.clear(); else mine.forEach(m => ctx.pick.add(m.post)); return ctxDraw(); }
    if (e.target.closest('[data-ctxgo]')) { ctxKeepInputs(); return ctxRun(); }
    if (e.target.closest('[data-ctxstop]')) { ctx.stop = true; return; }
    if (e.target.closest('[data-ctxsave]')) return ctxSave();
    if (e.target.closest('[data-ctxfact]') && ctx.data.fact) return composer({ text: '\n' + ctx.data.fact.names + '\n' + ctx.data.fact.kind, atStart: true });
    if (e.target.closest('[data-ctxdrop]')) { if (!ctx.made.some(m => !m.saved && !m.error) || await sure(Tx('SayPutTheseNewVersionsAsideTheirDraftsStayForYo7wv2', "Put these new versions aside? Their drafts stay, for you alone."), Tx('SayPutThemAside', "Put them aside"))) { ctx.made = []; ctx.keep.clear(); ctxDraw(); } return; }
    if (e.target.closest('[data-ctxtell]')) {
      const d = ctx.data, on = !d.told.on, b = e.target.closest('[data-ctxtell]'); b.disabled = true;
      const r = await post('/api/context', { do: 'tell', user: d.user.handle, on }).catch(e2 => ({ ok: false, error: e2.message }));
      if (r && r.ok) d.told.on = r.on; else toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return ctxDraw();
    }
    if (e.target.closest('[data-ctxmore]')) {
      const d = ctx.data, b = e.target.closest('[data-ctxmore]'); if (!d.next) return; b.disabled = true;
      const r = await get('/api/context?user=' + encodeURIComponent(d.user.handle) + '&before=' + d.next).catch(() => null);
      if (r && r.ok && ctx.data === d) { d.posts = d.posts.concat(r.posts || []); d.next = r.next; ctx.more = !!r.next; }
      return ctxDraw();
    }
  });
