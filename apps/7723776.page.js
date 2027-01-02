  /* Context (apps/7723776.js): what an AI model is told when an intent references an entity, or leads to an intent, in the very words it is told, and
     what that is made of. Drawn at its own address (/context/@Handle, /context/Hashtag) and as a tab of every intent.

       an entity   the intents that reference it, those told first, each with every entity it references; which of them a question would bring; a line to
                   add to it; and what else can be added
       an intent     what it brings with it; what a question in it brings of the entities it references; of an answer, what that one was told

     Told for an answer everyone reads, and for one the member alone reads, where that is more. Nothing here asks a model but Optimize Context,
     which asks the member's own to rewrite the intents they wrote, one question an intent, at their press; each new version is read beside the old,
     changed if they want, and kept only when ticked and saved, as a new version of its intent. The lines of an intent that begin with a reference are
     never sent and never changed. */
  const CTX = () => ({ data: null, of: '', asked: '', all: false, open: false, opting: false, pick: new Set(), opt: 0, say: '', to: '', run: null, made: [], keep: new Set(), stop: false, said: '', reads: 'me' }), ctx = CTX();      // reads: whose reading is shown, everyone's or theirs alone
  const ctxChip = (u, extra) => '<a class="ctxu" href="' + ctxAt('@' + u.handle) + '" title="@' + esc(u.handle) + '">' + coverIcon(u.cover, 'user') + '<span>' + esc(u.name || u.handle) + '</span>' + (extra || '') + '</a>';
  const ctxDay = iso => { const d = new Date(iso || NaN); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }); };
  function ctxFind(d) {
    const s = d.entity || d.intent ? [] : d.suggest || [];                  // (one is open: the way to another is the field)
    return '<form class="ctxfind" data-ctxfind novalidate role="search"><label class="vh" for="ctxentity">' + Hx('SayAnEntitysHandleOrAnIntentsHashtag99uk', "{An entity}'s {handle} or {an intent}'s {hashtag}") + '</label>'
      + '<input class="field" id="ctxentity" name="of" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="61" placeholder="' + Hx('SayHandleOrHashtag17wa', "@{Handle} or #{Hashtag}") + '" value="' + esc(d.entity ? '@' + d.entity.handle : d.intent ? '#' + d.intent.intent : ctx.of) + '">'
      + '<button class="btn">' + Hx('SayOpen', "Open") + '</button></form>'
      + (s.length ? '<div class="ctxsug" role="group" aria-label="' + Hx('SaySuggested', "Suggested") + '">' + s.map(u => ctxChip(u, u.you ? ' <small class="dim">' + Hx('SayYou8pmq', "you") + '</small>' : '')).join('') + '</div>' : '');
  }
  // One intent of it: its words, the entities it references (why it stands here; each leads to its own context), who wrote it and when, who reads it and how many answers it was told to
  function ctxRow(r, pickable) {
    const here = String(((ctx.data || {}).entity || {}).handle || '').toLowerCase(), of = u => u.handle.toLowerCase() === here, say = u => esc(u.code && u.name ? u.name : '@' + u.handle);
    const refs = [...(r.refs || [])].sort((a, b) => of(b) - of(a)).map(u => of(u) ? '<b>' + say(u) + '</b>' : '<a class="u" href="' + ctxAt('@' + u.handle) + '" title="' + esc(u.name || u.handle) + '">' + say(u) + '</a>').join(' ');
    const reads = r.reads === 'everyone' ? '' : ' · <span title="' + esc((menuEntry('ContextReaders', r.reads) || {}).about || '') + '">' + icon('lock') + ' ' + esc((menuEntry('ContextReaders', r.reads) || {}).name || '') + '</span>';
    const pick = pickable && r.mine && !r.against ? '<input type="checkbox" class="ctxpk" data-ctxpick="' + esc(r.intent) + '"' + (ctx.pick.has(r.intent) ? ' checked' : '') + ' aria-label="' + Hx('SayRewriteWithOptimizeContext3k9l', "Rewrite {} with {Optimize Context}", esc(r.title)) + '">' : '';
    return '<li class="ctxr' + (r.against ? ' ctxagainst' : '') + '">' + pick + '<span class="ctxt"><a href="/' + encodeURIComponent(r.intent) + '">' + esc(r.text) + '</a>'
      + (refs ? '<small class="ctxrefs">' + Hx('SayReferences1xcs', "References {}", refs) + '</small>' : '')
      + '<small class="dim">' + Hx('SayBy0l3o', "by {}", '@' + esc(r.by)) + (r.when ? ' · ' + esc(ctxDay(r.when)) : '') + reads + (r.used ? ' · ' + (r.used === 1 ? Hx('SayToldOnce5sdk', "told once") : Hx('SayToldTimes8mgz', "told {} times", n(r.used))) : '') + (r.pinned ? ' · ' + icon('thumbtack') + ' ' + Hx('SayToldFirst4wij', "told first") : '')
        + (r.of ? ' · ' + Hx('SayPartOf9xm5', "part of {}", '<a class="u" href="/' + encodeURIComponent(r.of) + '">#' + esc(r.of) + '</a>') : '') + (r.against ? ' · ' + Hx('SaySaysIsNotRight2xrc', "says {} is not right", '<a class="u" href="/' + encodeURIComponent(r.against) + '">#' + esc(r.against) + '</a>') : '') 
        + (ME && !r.against ? ' · <button type="button" class="ctxno" data-ctxno="' + esc(r.intent) + '" title="' + Hx('SaySayWhatIsRightItIsToldInPlaceOfThis571k', "Say what is right: it is told in place of this") + '">' + Hx('SayThatsNotRight55o4', "That's not right") + '</button>' : '') + '</small></span></li>';
  }
  const ctxMine = d => (d.intents || []).concat((d.every || {}).intents || []).filter((r, i, all) => r.mine && !r.against && all.findIndex(x => x.intent === r.intent) === i);      // the intents of it its member wrote: those Optimize Context rewrites
  function ctxOptimize(d) {
    const c = d.can, o = d.optimize; if (!c || !o || !ctx.opting) return '';
    const mine = ctxMine(d), picked = mine.filter(m => ctx.pick.has(m.intent)), toks = picked.reduce((t, m) => t + m.tokens, 0);
    const running = ctx.run && !ctx.run.done;
    return '<section class="ctxopt" id="optimizecontext"><h2 class="sec"><span data-glance="@' + esc(o.handle) + '">' + coverIcon(o.cover, 'wand-magic-sparkles') + ' ' + esc(o.name) + '</span><b>' + n(mine.length) + '</b></h2>'
      + (o.about ? '<p class="hint">' + esc(o.about) + '</p>' : '')
      + (!mine.length ? '<p class="hint">' + Hx('SayNoneOfTheIntentsInThisContextAreYoursOnlyThe0lo7', "None of the {intents} in this {context} are yours: only the {intents} you wrote are rewritten.") + '</p>'
        : '<div class="aeopts" role="group" aria-label="' + Hx('SayWhatToDoWithTheIntents', "What to do with the {intents}") + '">' + c.options.map(x => '<button type="button" class="aeopt' + (ctx.opt === x.id ? ' on' : '') + '" data-ctxopt="' + x.id + '" aria-pressed="' + (ctx.opt === x.id) + '" title="' + esc(x.about) + '"' + (running ? ' disabled' : '') + '>' + coverIcon(x.cover, 'wand-magic-sparkles') + ' ' + esc(x.name) + '</button>').join('') + '</div>'
          + '<label class="vh" for="ctxsay">' + Hx('SayWhatToDoInYourOwnWords296v', "What to do, in your own words") + '</label><textarea class="field" id="ctxsay" rows="2" maxlength="' + d.most.say + '" placeholder="' + Hx('SayOrSayWhatToDoWithEachIntentInYourOwnWords7lyz', "Or say what to do with each {intent}, in your own words") + '"' + (running ? ' disabled' : '') + '>' + esc(ctx.say) + '</textarea>'
          + (c.connected ? fl('ctxto', Tx('SayWrittenBy', "Written by"), agModel(ctx.to, c.choices, 'id="ctxto" aria-label="' + Hx('SayTheModelThatWrites', "The {model} that writes") + '"' + (running ? ' disabled' : '')), Hx('SayOneQuestionAnIntentPaidWithYourOwnKeyAtMostA2dqo', "One question {an intent}, paid with your own key, at most {} an hour. What each takes is written on its {draft}, which is kept to you.", n(d.most.hour)))
            : '<p class="hint">' + Hx('SayItWritesOnceYouHaveConnectedAnAIModelWithYou0wn9', "It writes once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
          + '<div class="ctxgo"><button type="button" class="btn line small" data-ctxall' + (running ? ' disabled' : '') + '>' + (picked.length === mine.length ? Hx('SayTickNone', "Tick none") : Hx('SayTickAllOfMine3vbx', "Tick all {} of mine", n(mine.length))) + '</button>'
            + '<span class="dim">' + Hx('SayTickedAboutTokensToRead9qn2', "{} ticked, about {} tokens to read", n(picked.length), ctxTokens(toks)) + '</span>'
            + (running ? '<span class="ksbusy" role="status">' + icon('spinner') + ' ' + Hx('SayWritingOf4hl1', "Writing {} of {}…", n(ctx.run.at + 1), n(ctx.run.list.length)) + '</span><button type="button" class="btn line small" data-ctxstop>' + Hx('SayStop', "Stop") + '</button>'
              : '<button type="button" class="btn" data-ctxgo' + (!picked.length || !c.connected ? ' disabled' : '') + '>' + Hx('SayWriteNewVersions', "Write new {versions}") + '</button>') + '</div>')
      + '<p class="err" role="alert">' + esc(ctx.said) + '</p>'
      + ctxReview() + '</section>';
  }
  function ctxReview() {
    if (!ctx.made.length) return '';
    const rows = ctx.made.map((m, i) => m.error
      ? '<li class="ctxrv"><b><a class="u" href="/' + encodeURIComponent(m.intent) + '">#' + esc(m.intent) + '</a></b><p class="err">' + esc(m.error) + '</p></li>'
      : '<li class="ctxrv' + (m.saved ? ' done' : '') + '"><label class="ctxkeep"><input type="checkbox" data-ctxkeep="' + i + '"' + (ctx.keep.has(i) ? ' checked' : '') + (m.saved ? ' disabled' : '') + '> <b><a class="u" href="/' + encodeURIComponent(m.intent) + '">#' + esc(m.intent) + '</a></b>'
          + ' <small class="dim">' + Hx('SayCharactersTo62o1', "{} characters to {}", n(m.chars.before), n(m.chars.after)) + (m.by ? ' · ' + esc(m.by.name) : '') + (m.saved ? ' · ' + icon('check') + ' ' + Hx('SaySaved', "Saved") : '') + '</small></label>'
        + '<div class="ctxab"><div><span class="dim small">' + Hx('SayNow', "Now") + '</span><div class="ctxold">' + esc(m.before) + '</div></div>'
        + '<div><label class="dim small" for="ctxnew' + i + '">' + Hx('SayNewVersion', "New {version}") + '</label><textarea class="field" id="ctxnew' + i + '" data-ctxtext2="' + i + '" rows="6" maxlength="' + longest('CharactersInARewrittenIntent') + '"' + (m.saved ? ' disabled' : '') + '>' + esc(m.after) + '</textarea></div></div>'
        + (m.dropped && m.dropped.length ? '<p class="small err">' + Hx('SayItNoLongerSaysWriteThemBackInToKeepTheirLink0enh', "It no longer says {}: write them back in to keep their {links}.", esc(m.dropped.join(', '))) + '</p>' : '')
        + (m.kept && m.kept.length ? '<p class="small dim">' + Hx('SayKeptAsTheyAre9cc5', "Kept as they are: {}", esc(m.kept.join('  '))) + '</p>' : '') + '</li>').join('');
    const left = ctx.made.filter((m, i) => !m.error && !m.saved && ctx.keep.has(i)).length;
    return '<h3 class="sec">' + Hx('SayReadEachNewVersion', "Read each new {version}") + '</h3><p class="hint">' + Hx('SayChangeWhatYouWantTickTheOnesToKeepAndSaveEac63sf', "Change what you want, tick the ones to keep, and save: each becomes a new {version} of its {intent}, and the one before stays on {Mench}. Its {draft} stays kept to you.") + '</p>'
      + '<ol class="ctxrvs">' + rows + '</ol><div class="ctxgo"><button type="button" class="btn line" data-ctxdrop>' + Hx('SayPutThemAside', "Put them aside") + '</button><button type="button" class="btn" data-ctxsave' + (left ? '' : ' disabled') + '>' + Hx('SaySaveTicked6mg1', "Save {} ticked", n(left)) + '</button></div>';
  }
  /* What an AI is told: how much, the words as they are sent, and what to do with them. Two readings where they differ: an answer everyone
     reads is told less than one the member alone reads */
  function ctxTold(d, title, more = '') {
    const t = d.told, both = !!(t.open && t.mine), reads = t.mine && (!t.open || ctx.reads === 'me') ? 'me' : 'all', now = reads === 'me' ? t.mine : t.open;
    if (t.machine) return '<p class="hint">' + Hx('SayItIsAPartOfTheSiteItselfSoItsContextIsNotTol7b17', "It is a part of the site itself, so its {context} is not told.") + '</p>';
    if (!now) return '<p class="hint">' + (d.signedIn ? Hx('SayNothingIsKnownOfItYetWhatYouAddBelowIsTheFir5b3l', "Nothing is known of it yet. What you add below is the first of it.") : Hx('SayNothingOfItIsOpenToYou4zyo', "Nothing of it is open to you.")) + '</p>';
    return '<section class="ctxtold"><div class="ctxsum"><b>' + title + '</b> <span class="dim">' + Hx('SayAboutTokens8r9c', "about {} tokens", ctxTokens(now.tokens)) + more + '</span>'
      + (both ? '<span class="ctxwho" role="group" aria-label="' + Hx('SayWhoReadsTheAnswer', "Who reads the answer") + '">' + menuChoices('ContextReaders').filter(e => e.key !== 'some').map(e => '<button type="button" class="pfchip" data-ctxreads="' + e.key + '" aria-pressed="' + (reads === e.key) + '" title="' + esc(e.about || '') + '">' + esc(e.name) + '</button>').join('') + '</span>' : '')
      + '<span class="ctxdo"><button type="button" class="btn line small" data-ctxtext aria-expanded="' + ctx.open + '">' + (ctx.open ? Hx('SayHideTheWords', "Hide the words") : Hx('SayShowTheWords', "Show the words")) + '</button>'
        + (d.at ? '<a class="btn line small" href="' + esc(d.at) + '" target="_blank" rel="noopener" title="' + Hx('SayAllOfItThatEveryoneMayReadAtAnAddressAnyAIMo6fnb', "All of it that everyone may read, at an address any {AI model} can open") + '">' + icon('link') + ' ' + Hx('SayAsText', "As text") + '</a>' : '') + '</span></div>'
      + (ctx.open ? '<pre class="ctxcard" tabindex="0">' + esc(now.text) + '</pre><p class="ctxdo"><button type="button" class="btn line small" data-ctxcopy>' + icon('copy') + ' ' + Hx('SayCopy', "Copy") + '</button></p>' : '') + '</section>';
  }
  // a line to add: an intent that references the entity, kept to whom its writer chooses
  function ctxAdd(d) {
    const u = d.entity; if (!d.signedIn || d.told.machine) return '';
    const space = u.space ? '<option value=";@' + esc(u.handle) + '">' + esc(u.name) + '</option>' : '';
    return '<form class="ctxadd" data-ctxremember novalidate><label for="ctxrem">' + Hx('SayRememberThat', "Remember that") + '</label><input class="field" id="ctxrem" name="text" maxlength="' + longest('CharactersInALineAnAppAdds') + '" autocomplete="off" placeholder="' + (u.you ? Hx('SayIWantShortAnswersInPlainWords3xkv', "I want short answers, in plain words") : Hx('SayWhatAnAIModelShouldKnowOf86em', "What {an AI model} should know of {}", esc(u.name))) + '">'
      + '<select class="field" name="who" aria-label="' + esc(W('WhoCanReadIt')) + '">' + space + '<option value=";@' + esc(ME.handle) + '">' + esc(menuSay('WhoCanReadIt', '1')) + '</option><option value="">' + esc(menuSay('WhoCanReadIt', '0')) + '</option></select>' + holdsPick('ctxholds')
      + '<button class="btn">' + Hx('SayRemember', "Remember") + '</button></form>';
  }
  const ctxMore = d => { const u = d.entity; if (!d.signedIn || d.told.machine) return '';
    const go = (view, ic, words, own) => '<a class="ctxgo2" href="' + appOn(view, own ? '' : '@' + u.handle) + '">' + icon(ic) + '<span>' + words + '</span></a>';
    return '<section class="ctxmore"><h2 class="sec"><span>' + Hx('SayAddMoreToIt', "Add more to it") + '</span></h2><div class="ctxgos">' + go('knowledgesources', 'file-lines', Hx('SayAFileOrAWebPage', "A file or a web page")) + go('distill', 'comments', Hx('SayAConversation', "{A conversation}")) + (u.you ? go('mydata', 'clock-rotate-left', Hx('SayMyHistoryFromClaudeOrChatGPT9lho', "My history from Claude or {ChatGPT}"), true) + go('contextserver', 'globe', Hx('SayWhatMyAppsOutsideMenchAreGiven4gqn', "What my apps outside {Mench} are given"), true) : '')
      + (ctxMine(d).length && d.can && d.optimize ? '<button type="button" class="ctxgo2" data-ctxopting aria-expanded="' + ctx.opting + '">' + coverIcon(d.optimize.cover, 'wand-magic-sparkles') + '<span>' + esc(d.optimize.name) + '</span></button>' : '') + '</div></section>'; };
  // the intents of an entity, and the question that says which of them it would bring
  function ctxIntents(d) {
    const rows = d.intents || [], u = d.entity; if (!d.count && !d.asked) return '';
    return '<section><div class="ctxhd"><h2 class="sec"><span>' + (d.asked ? Hx('SayToldForThatQuestion', "Told for that question") : Hx('SayIntentsThatReferenceIt', "{Intents} that reference it")) + '</span><b>' + (d.here < d.count ? Hx('SayOf0d97', "{} of {}", n(d.here), n(d.count)) : n(d.count)) + '</b></h2>'
      + '<form class="ctxtry" data-ctxtry novalidate role="search"><label class="vh" for="ctxask">' + Hx('SayAQuestionToSeeWhatOfItWouldBeTold5508', "A question, to see what of it would be told") + '</label><input class="field" id="ctxask" name="asked" maxlength="' + longest('CharactersInAQuestionToContext') + '" autocomplete="off" value="' + esc(d.asked || '') + '" placeholder="' + Hx('SayTryAQuestion', "Try a question") + '"><button class="btn line small">' + Hx('SayTry', "Try") + '</button></form></div>'
      + '<p class="hint">' + (d.within ? Hx('SayAnIntentIsHereBecauseItReferencesOrASpaceUnd2i2v', "{An intent} is here because it references {} or {a space} under it, never because of who wrote it. Those of the {spaces} under it are told to readers who open them.", '<b>@' + esc(u.handle) + '</b>') : Hx('SayAnIntentIsHereBecauseItReferencesNeverBecaus2ome', "{An intent} is here because it references {}, never because of who wrote it.", '<b>@' + esc(u.handle) + '</b>')) + '</p>'
      + (rows.length ? '<ul class="ctxl">' + rows.map(r => ctxRow(r, ctx.opting)).join('') + '</ul>' : '<p class="hint">' + Hx('SayNoneOfItsIntentsWouldBeTold6m93', "None of its {intents} would be told.") + '</p>')
      + (d.here < d.count && !ctx.all ? '<p class="hint">' + Hx('SayWhereThereIsNotRoomForAllOfThemThoseThatShar7j9u', "Where there is not room for all of them, those that share words with the question are told first, then the newest.") + ' <button type="button" class="linkish" data-ctxall2>' + Hx('SayShowAll3ddl', "Show all {}", n(d.count)) + '</button></p>' : '') + '</section>';
  }
  // those of it that say themselves that they hold no more (apps/7723776.until.js): told to no AI model, and named here so that nobody wonders where they are
  const ctxPast = d => !(d.past || []).length ? '' : '<details class="ctxpast"><summary>' + (d.past.length === 1 ? Hx('Say1HoldsNoMoreAndNoAIModelIsToldIt90n2', "1 holds no more, and no {AI model} is told it") : Hx('SayHoldNoMoreAndNoAIModelIsToldThem49mb', "{} hold no more, and no {AI model} is told them", n(d.past.length))) + '</summary><ul class="ctxl">' + d.past.map(r => '<li class="ctxr"><span class="ctxt"><a href="/' + encodeURIComponent(r.intent) + '">' + esc(r.title) + '</a><small class="dim">'
    + (r.asked ? Hx('SayToBeCheckedSince0itz', "to be checked since {}", esc(prDay(r.day))) : Hx('SayHeldUntil4xu1', "held until {}", esc(prDay(r.day)))) + '</small></span></li>').join('') + '</ul></details>';
  // what goes with every question of the member's own
  const ctxEvery = d => !d.every ? '' : '<section class="ctxevery"><h2 class="sec"><span>' + Hx('SayGoesWithEveryQuestionOfYours', "Goes with every question of yours") + '</span><b>' + Hx('SayAboutTokens8r9c', "about {} tokens", ctxTokens(d.every.tokens || 0)) + '</b></h2>'
    + (d.every.intents.length ? '<ul class="ctxl">' + d.every.intents.map(r => ctxRow(r, ctx.opting)).join('') + '</ul>' : '<p class="hint">' + Hx('SayYourNameAndWhatYourProfileSaysOfYouAnIntentO0pcm', "Your name and what your {profile} says of you. {An intent} of yours with your {handle} on a line of its own goes with it: add the first above.") + '</p>') + '</section>';
  function ctxEntity(d) {
    const u = d.entity, seen = new Set(((d.every || {}).intents || []).map(r => r.intent)), rest = d.every ? { ...d, intents: d.intents.filter(r => !seen.has(r.intent)), count: Math.max(0, d.count - seen.size), here: Math.max(0, d.here - d.intents.filter(r => seen.has(r.intent)).length) } : d;
    const guides = !d.guides ? '' : '<section class="ctxgu"><h2 class="sec"><span>' + Hx('SayWhatGuidesAIHere0ke6', "What guides AI here") + '</span></h2><p class="hint">' + Hx('SayEveryAIModelAndEveryAgentGoesByTheseWhereIsC0x92', "Every {AI model} and every {agent} goes by these where {} is concerned.", '<b>' + esc(u.name) + '</b>') + '</p>' + guTree(d.guides, { of: { handle: u.handle, name: u.name, space: u.space || undefined }, names: d.suggest.filter(x => x.space).map(x => [x.handle, x.name]) }) + '</section>';
    return ctxAdd(d) + guides + ctxEvery(d) + ctxTold(d, u.you ? Hx('SayToldWhenAnIntentReferencesYou', "Told when {an intent} references you") : Hx('SayToldWhenAnIntentReferences3jpj', "Told when {an intent} references {}", esc(u.name))) + ctxIntents(rest) + ctxPast(d) + ctxMore(d) + ctxOptimize(d);
  }
  // of an answer: what its model read through the connections of whoever asked, each kept as an intent only they read
  const ctxRead = (w, tag) => !(w.read || []).length ? '' : '<h3 class="ctxsh">' + icon('plug') + ' ' + Hx('SayReadInYourAppsAndKeptToYou008o', "Read in your apps, and kept to you") + '</h3><ul class="ctxl">' + w.read.map(r => '<li class="ctxr"><span class="ctxt"><a href="/' + encodeURIComponent(r.intent) + '">' + esc(r.title) + '</a><small class="dim">'
    + Hx('SayThrough22xe', "through {}", '<a class="u" href="/@' + esc(r.by) + '">' + esc(r.name) + '</a>') + ' · ' + Hx('SayAboutTokens8r9c', "about {} tokens", ctxTokens(r.tokens)) + '</small></span></li>').join('') + '</ul><p class="hint"><button type="button" class="linkish" data-ctxdropread="' + esc(tag) + '">' + Hx('SayRemoveWhatItRead', "Remove what it read") + '</button></p>';
  // of an answer: the entities it was told of, each with its intents, how much of each and what that cost
  function ctxWas(w, tag) {
    const intents = w.entities.reduce((t, x) => t + x.intents.length, 0) + w.more;
    return '<p class="dim">' + Hx('SayWasToldIntentsOfEntitiesAboutTokens177o', "{} was told {} {intents} of {} {entities}, about {} tokens{}.", '<a class="u" href="/' + esc(tag) + '">#' + esc(tag) + '</a>', n(intents), n(w.entities.length), cxTokens(w.tokens), w.cost ? ', ' + cxCost(w.cost) : '') + (w.line ? ' ' + Hx('SayAndOfYourConnectionsALineEach7xb9', "And {} of your {connections}, a line each.", n(w.line)) : '') + '</p>'
      + (w.by ? '<p class="dim">' + Hx('SayItWentByWhatThesePeopleWrote4j91', "It went by what these people wrote: {}.", w.by.map(x => '<a class="u" href="/@' + esc(x.handle) + '">' + esc(x.mine ? Tx('SayYou8pmq', "you") : x.name) + '</a> (' + n(x.n) + ')').join(', ')) + '</p>' : '')
      + w.entities.map(s => '<h3 class="ctxsh">' + (s.handle ? '<a href="' + ctxAt('@' + s.handle) + '">' + coverIcon(s.cover, 'user') + ' ' + esc(s.name || s.handle) + '</a>' : '') + '</h3>' + (s.intents.length ? '<ul class="ctxl">' + s.intents.map(r => ctxRow({ ...r, text: r.title }, false)).join('') + '</ul>' : '<p class="hint">' + Hx('SayWhatItIsAndNoIntentOfIt2fgk', "What it is, and no {intent} of it.") + '</p>')).join('')
      + ctxRead(w, tag) + (w.more ? '<p class="hint">' + Hx('SayMoreWereRemovedSinceOrAreNoLongerYoursToRead5mag', "{} more were removed since, or are no longer yours to read.", n(w.more)) + '</p>' : '');
  }
  function ctxIntent(d) {
    const h = d.holds, b = d.brings;
    return (d.was ? '<section><h2 class="sec"><span>' + Hx('SayWhatThisAnswerWasTold', "What this answer was told") + '</span></h2>' + ctxWas(d.was, d.intent.intent) + '</section>' : '')
      + (b ? '<section><h2 class="sec"><span>' + Hx('SayWhatAnAnswerToItIsTold', "What an answer to it is told") + '</span><b>' + Hx('SayAboutTokens8r9c', "about {} tokens", ctxTokens(b.tokens)) + '</b></h2><ul class="ctxl">' + b.entities.map(x => '<li class="ctxr"><span class="ctxt"><a href="' + ctxAt('@' + x.handle) + '">' + esc(x.name) + '</a><small class="dim">' + (x.asks ? Hx('SayWhoAsks742a', "who asks") + ' · ' : '') + (x.via ? Hx('SayByWayOf8d4g', "by way of {}", esc(x.via)) + ' · ' : '')
          + ctxNs(x.intents, x.of) + ' · ' + Hx('SayAboutTokens8r9c', "about {} tokens", ctxTokens(x.tokens)) + '</small></span></li>').join('') + '</ul></section>' : '')
      + ctxTold(d, Hx('SayToldWhenAnIntentLeadsToIt', "Told when {an intent} leads to it"), ' · ' + ctxNs(h.intents) + (h.files ? ' · ' + ctxPics(h.files) : '')) + '<p class="hint">' + Hx('SayItsWordsAndEveryIntentItLeadsToToTheLastOneT4gst', "Its words, and every {intent} it leads to, to the last. One that not everybody who reads the answer may read is left out.") + '</p>'
      + (h.entities.length ? '<section><h2 class="sec"><span>' + Hx('SayTheEntitiesItReferences', "The {entities} it references") + '</span><b>' + n(h.entities.length) + '</b></h2><div class="ctxg">' + h.entities.map(x => ctxChip(x)).join('') + '</div></section>' : '');
  }
  const ctxInner = d => d.entity ? ctxEntity(d) : d.intent ? ctxIntent(d) : '';
  function ctxHtml(d) {
    const u = d.entity, p = d.intent, about = d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '';
    const top = u ? '<div class="ctxhead">' + coverIcon(u.cover, 'user') + '<div><b><a class="u" href="/@' + encodeURIComponent(u.handle) + '">' + esc(u.name) + '</a></b> <span class="dim">@' + esc(u.handle) + '</span>' + (u.about ? '<p class="dim">' + esc(u.about) + '</p>' : '') + '</div></div>'
      : p ? '<div class="ctxhead">' + coverIcon('', 'intent') + '<div><b><a class="u" href="/' + encodeURIComponent(p.intent) + '">' + esc(p.title) + '</a></b> <span class="dim">#' + esc(p.intent) + ' · @' + esc(p.by.handle) + '</span></div></div>'
      : about + (d.missing ? empty(Tx('SayThereIsNoOrItIsNotOpenToYou1fwl', "There is no {}, or it is not open to you", d.missing), Tx('SayTypeTheHandleOfAnEntityOrTheHashtagOfAnInten3iq7', "Type the {handle} of {an entity}, or the {hashtag} of {an intent}.")) : '');
    return appHead('Context') + '<div class="ctxpage">' + ctxFind(d) + top + '<div class="ctxp">' + ctxInner(d) + '</div></div>';
  }
  const ctxDraw = () => { const box = document.querySelector('.ctxp'); if (!box || !ctx.data) return; ctxKeepInputs(); const y = window.scrollY; box.innerHTML = ctxInner(ctx.data); box.removeAttribute('aria-busy'); window.scrollTo(0, y); };
  function ctxKeepInputs() { const s = $('ctxsay'), t = $('ctxto'), r = $('ctxrem'); if (s) ctx.say = s.value; if (t) ctx.to = t.value; if (r) ctx.rem = r.value; document.querySelectorAll('[data-ctxtext2]').forEach(a => { const m = ctx.made[Number(a.dataset.ctxtext2)]; if (m) m.after = a.value; }); }
  const ctxAsk = () => get('/api/context?of=' + plainly(ctx.of) + (ctx.asked ? '&asked=' + encodeURIComponent(ctx.asked) : '') + (ctx.all ? '&all=1' : '')).catch(e => ({ ok: false, error: e.message }));
  async function ctxAgain() { const of = ctx.of, r = await ctxAsk(); if (ctx.of !== of) return; if (r && r.ok) ctx.data = r; else ctx.said = (r && r.error) || ''; ctxDraw(); }
  const ctxOpen = of => { if (of.toLowerCase() !== ctx.of.toLowerCase()) Object.assign(ctx, CTX(), { of }); };
  views.context = async arg => {
    const { entity, intent } = onOf(String(arg || '').replace(/^#/, '')); ctxOpen(entity ? '@' + entity : intent && '#' + intent);
    document.title = W('Context') + ' | ' + SITE.name;
    let r = await ctxAsk(); if (r && r.missing && intent) { ctxOpen('@' + intent); const u = await ctxAsk(); if (u && u.entity) r = u; else ctxOpen('#' + intent); }      // (no intent by that name, and an entity: a link from before an entity stood there with its @)
    if (!r || !r.ok) return appHead('Context') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    const now = r.entity ? '@' + r.entity.handle : r.intent ? r.intent.intent : ''; if (now && route()[0] === 'context' && arg !== now) history.replaceState(null, '', ctxAt(now) + location.search);      // the address says it as it is called today
    ctx.data = r; if (r.entity || r.intent) document.title = W('Context') + ': ' + (r.entity ? r.entity.name : r.intent.title) + ' | ' + SITE.name;
    return ctxHtml(r);
  };
  // the same as a tab of an entity or of an intent: the box is drawn with the page, and what is in it is read after
  const ctxTab = of => { ctxOpen(of); return '<div class="ctxp" data-ctxof="' + esc(of) + '" aria-busy="true"><p class="hint">' + Hx('SayReadingWhatIsToldOfIt2r33', "Reading what is told of it…") + '</p></div>'; };
  // what was said on the way through its form on Mench, as the words that are remembered (apps/6016312.trees.js): of whoever fills it in, or of a space of theirs, and read by whom they said
  const ctxWalked = b => { const of = b.of || ME.handle, own = low(of) === low(ME.handle), who = b.who === '0' ? '' : b.who === '1' || own ? ';@' + ME.handle : ';@' + of; return { text: b.words + '\n' + [own || who !== ';@' + of ? '@' + of : '', who].filter(Boolean).join('\n') }; };
  const ctxFill = () => { const box = document.querySelector('.ctxp[data-ctxof]'); if (box) ctxAgain(); };
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-ctxfind], [data-ctxtry], [data-ctxremember]'); if (!f) return;
    e.preventDefault();
    if (f.matches('[data-ctxfind]')) { const v = String(f.elements.of.value || '').trim(); return go(ctxAt(!v || /^[@#]/.test(v) ? v : '@' + v)); }
    if (f.matches('[data-ctxtry]')) { ctx.asked = String(f.elements.asked.value || '').trim(); ctx.all = false; return ctxAgain(); }
    // remembered: one intent, as if it were typed in the writing window, so that its readers and its references are what they are anywhere
    const words = String(f.elements.text.value || '').trim(), who = f.elements.who.value, u = (ctx.data || {}).entity, b = f.querySelector('button'); if (!u || !words || b.disabled) return f.elements.text.focus();
    b.disabled = true;
    const ends = holdsLine(new FormData(f)); if (f.elements.holds.value && !ends) { b.disabled = false; return f.elements.holdsday.focus(); }
    const r = await post('/api/intents', { text: words + '\n' + [who === ';@' + u.handle && u.space ? '' : '@' + u.handle, ends, who].filter(Boolean).join('\n') }).catch(e2 => ({ ok: false, error: e2.message })); b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    ctx.rem = ''; f.elements.text.value = ''; toast(Tx('SayRemembered', "Remembered"), '/' + r.hashtag, '#' + r.hashtag); return ctxAgain();
  });
  document.addEventListener('change', e => {
    const pk = e.target.closest('[data-ctxpick]'), kp = e.target.closest('[data-ctxkeep]');
    if (pk && ctx.data) { if (pk.checked) ctx.pick.add(pk.dataset.ctxpick); else ctx.pick.delete(pk.dataset.ctxpick); return ctxDraw(); }
    if (kp && ctx.data) { const i = Number(kp.dataset.ctxkeep); if (kp.checked) ctx.keep.add(i); else ctx.keep.delete(i); return ctxDraw(); }
  });
  // That's not right: a community note, which is told in place of the intent it is about where its writer has the last word (apps/7723776.context.js)
  document.addEventListener('click', e => { const no = e.target.closest('[data-ctxno]'); if (!no) return; e.preventDefault(); const d = no.closest('dialog'); if (d) d.close(); composer({ reply: no.dataset.ctxno, as: 'CommunityNotes' }); });
  // one intent after another, each its own question: the page asks, so Stop stops before the next one, and a slow model holds up no request
  async function ctxRun() {
    const d = ctx.data, o = d.can.options.find(x => x.id === ctx.opt), list = ctxMine(d).filter(m => ctx.pick.has(m.intent)).map(m => m.intent);
    if (!o && ctx.say.trim().length < 3) { ctx.said = Tx('SayChooseWhatToDoOrSayItInYourOwnWords8u32', "Choose what to do, or say it in your own words"); return ctxDraw(); }
    Object.assign(ctx, { run: { list, at: 0, done: false }, stop: false, said: '' }); ctxDraw();
    let misses = 0;                                                  // three refusals in a row (a budget spent, the hour's questions used): the rest would be refused too
    for (let i = 0; i < list.length && !ctx.stop && misses < 3; i++) {
      ctx.run.at = i; ctxDraw();
      const r = await post('/api/context', { do: 'make', intent: list[i], entity: d.entity.handle, option: o ? o.id : 0, say: ctx.say.trim(), to: ctx.to }).catch(e => ({ ok: false, error: e.message }));
      if (ctx.data !== d) return;                                    // another entity was opened meanwhile
      if (r && r.ok) { misses = 0; ctx.made.push(r); ctx.keep.add(ctx.made.length - 1); } else { misses++; ctx.made.push({ intent: list[i], error: (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }); }
    }
    ctx.run.done = true; ctxDraw();
  }
  async function ctxSave() {
    ctxKeepInputs();
    const todo = ctx.made.map((m, i) => [m, i]).filter(([m, i]) => !m.error && !m.saved && ctx.keep.has(i));
    if (!todo.length) return;
    // what a new version no longer references, from what its intent said: those links go when it is saved, so it is said before
    const refsIn = t => new Set((String(t || '').match(/(?<![A-Za-z0-9_@#\u2060])[@#][A-Za-z0-9_]+/g) || []).map(r => r.toLowerCase()));
    const gone = todo.flatMap(([m]) => { const now = refsIn(m.after); return [...refsIn(m.before)].filter(r => !now.has(r)).map(r => r + ' (#' + m.intent + ')'); });
    if (!await sure(Tx('SaySaveNewVersionsOfYourIntents7f6z', "Save {} new {versions} of your {intents}?", todo.length), Tx('SaySave', "Save"),
      Tx('SayTheWordsBeforeStayOnMenchAsEarlierVersions4g83', "The words before stay on {Mench} as earlier {versions}.") + (gone.length ? ' ' + Tx('SayTheseReferencesGoWithTheWordsThatHeldThem2fka', "These references go with the words that held them: {}", gone.slice(0, 12).join(', ') + (gone.length > 12 ? ' …' : '')) : ''))) return;
    let saved = 0, failed = 0;
    for (const [m] of todo) {
      const r = await post('/api/context', { do: 'save', intent: m.intent, text: m.after, version: m.version }).catch(e => ({ ok: false, error: e.message }));
      if (r && r.ok) { m.saved = true; saved++; } else { m.error = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); failed++; }
    }
    toast(failed ? Tx('SaySavedNotSaved4wa8', "{} saved, {} not saved", saved, failed) : Tx('SayNewVersionsSaved3joy', "{} new {versions} saved", saved));
    await ctxAgain();
  }
  document.addEventListener('click', async e => {
    if (!ctx.data || !e.target.closest('.ctxp')) return; const t = a => e.target.closest('[data-' + a + ']');
    const opt = t('ctxopt'), reads = t('ctxreads');
    if (opt) { ctxKeepInputs(); const id = Number(opt.dataset.ctxopt); ctx.opt = ctx.opt === id ? 0 : id; ctx.said = ''; return ctxDraw(); }
    if (reads) { ctx.reads = reads.dataset.ctxreads; return ctxDraw(); }
    if (t('ctxtext')) { ctx.open = !ctx.open; return ctxDraw(); }
    if (t('ctxopting')) { ctx.opting = !ctx.opting; ctxDraw(); const s = $('optimizecontext'); return s && s.scrollIntoView({ block: 'nearest' }); }
    if (t('ctxall2')) { ctx.all = true; return ctxAgain(); }
    if (t('ctxcopy')) { const box = document.querySelector('.ctxcard'); return box ? copyText(box.textContent) : undefined; }
    if (t('ctxall')) { const mine = ctxMine(ctx.data); if (mine.every(m => ctx.pick.has(m.intent))) ctx.pick.clear(); else mine.forEach(m => ctx.pick.add(m.intent)); return ctxDraw(); }
    if (t('ctxgo')) { ctxKeepInputs(); return ctxRun(); }
    if (t('ctxstop')) { ctx.stop = true; return; }
    if (t('ctxsave')) return ctxSave();
    if (t('ctxdrop')) { if (!ctx.made.some(m => !m.saved && !m.error) || await sure(Tx('SayPutTheseNewVersionsAsideTheirDraftsStayKeptT6341', "Put these new {versions} aside? Their drafts stay, kept to you."), Tx('SayPutThemAside', "Put them aside"))) { ctx.made = []; ctx.keep.clear(); ctxDraw(); } }
  });
  // What a model read in the apps of whoever asked, taken off: on the page of the answer's context and in the window of its dropdown
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ctxdropread]'); if (!b) return; const answer = b.dataset.ctxdropread, inside = !!b.closest('dialog');
    const send = more => post('/api/context', { do: 'dropread', answer, ...more }).catch(x => ({ ok: false, error: x.message })), first = await send({});
    if (!first.ask) return toast(first.error); if (!(await sure(first.ask, Tx('SayRemoveIt', "Remove it")))) return;
    const r = await send({ confirmed: true }); toast(r.ok ? Tx('SayRemoved', "Removed") : r.error); return inside ? aiEntitiesOpen(answer) : ctxAgain();
  });
  /* What an answer was told, from its dropdown: the entities and the intents, with how much of each. Only the member who asked is shown it */
  async function aiEntitiesOpen(tag, entry) {
    const title = (entry && entry.name) || W('AISources'), pict = coverIcon(entry && entry.cover, 'list-ul'), d = dialog(title, pict, '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd(''), {});
    d.addEventListener('close', () => d.classList.remove('wide'), { once: true });      // the next window opens at its own width
    const r = await get('/api/context?answer=' + encodeURIComponent(tag)).catch(e => ({ ok: false, error: e.message })); if (!d.open || !d.querySelector('.say')) return;
    if (!r || !r.ok) { d.querySelector('.say').textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    dialog(title, pict, (r.entities.length || r.read.length || r.more ? ctxWas(r, r.intent) : '<p class="say dim">' + Hx('SayWasToldNothingBesideTheIntentItAnswers1heg', "{} was told nothing beside the {intent} it answers.", '<a class="u" href="/' + esc(tag) + '">#' + esc(tag) + '</a>') + '</p>') + dlgEnd(''), {}).classList.add('wide');
  }
  /* Any intent added to one's own context: an intent of the member's that leads to it and names them, so it goes with their questions, all it leads to with it */
  const addContextOpen = tag => composer({ text: '\n#' + tag + '\n@' + ME.handle + '\n;@' + ME.handle, atStart: true });
