  /* The page of an intent: its words, the intents inside it, where it leads next, and each kind of link it has. */
  // of an intent that is not open to somebody: what they have to read first, where that is all, or what they read that ended it (limits.js, when)
  const whenOpen = p => { const tag = h => '<a class="linkish" href="/' + esc(h) + '">#' + esc(h) + '</a>', some = (xs, or) => xs.length < 2 ? xs[0] : or ? Hx('SayOr6hra', "{} or {}", xs.slice(0, -1).join(', '), xs[xs.length - 1]) : Hx('SayAnd8uyy', "{} and {}", xs.slice(0, -1).join(', '), xs[xs.length - 1]);
    return (p.past || []).length ? Hx('SayItWasOpenToYouUntilYouRead0ort', "It was open to you until you read {}.", some(p.past.map(tag))) : (p.first || []).length ? Hx('SayReadFirstItOpensToYouThen4ng4', "Read {} first. It opens to you then.", some(p.first.map(x => some(x.map(tag), true)))) : Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people."); };
  // what it has to do with other things, a line for each list on Mench that says so, and a press beside each that is not right (apps/3904406.tied.js)
  const tiedOf = p => !p.ties ? '' : '<div class="goeswith">' + p.ties.map(t => '<p><a class="dim" href="/@' + esc(t.h) + '">' + esc(t.name) + '</a> ' + t.of.map(x => '<span class="tie">' + (x.why ? esc(x.why) + ': ' : '') + (x.tag ? '<a class="u" href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '">' + esc(x.title || '#' + x.tag) + '</a>' : '<a class="u" href="/@' + esc(x.h) + '">' + esc(x.name) + '</a>')
    + (x.id ? '<button type="button" class="tieoff" data-tieoff="' + Number(x.id) + '" title="' + Hx('SayNotRight', "Not right") + '" aria-label="' + Hx('SayNotRight', "Not right") + '">' + icon('times') + '</button>' : '') + '</span>').join('') + (t.n > t.of.length ? ' ' + Hx('SayAndMore9k2r', "and {} more", n(t.n - t.of.length)) : '') + '</p>').join('') + '</div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-tieoff]'); if (!b) return; e.preventDefault(); const tie = b.closest('.tie'), says = [tie.parentElement.querySelector('a.dim'), tie].map(x => x.textContent.trim()).join(' ');
    if (await sure(Tx('SayTakeOffThisLink84g3', "Take off this {link}: {}?", says), Tx('SayTakeOff', "Take off"), Tx('SayNothingMakesItAgainAndTheAIModelThatLooksFor8zgu', "Nothing makes it again, and the {AI model} that looks for such {links} is told that it was not right."))) goneTell(tie, { to: '/api/ties', body: { link: Number(b.dataset.tieoff) }, says: Tx('SayTakenOff', "Taken off") });
  });
  views.intent = async tag => {
    const sp = new URLSearchParams(location.search), lk = /^[A-Za-z0-9]{1,55}$/.test(sp.get('links') || '') ? sp.get('links') : '', asks = lbAsks('intent', tag, lk, typedAt());      // (the words its list is searched for, and what was added to it just now: apps/3898679.page.js)
    const p = await get('/api/intent/' + encodeURIComponent(tag) + (lk || asks ? '?links=' + lk + (/^(\d+|all)$/.test(sp.get('type') || '') ? '&type=' + sp.get('type') : '') + asks : ''));
    if (p && p.moved) { history.replaceState(null, '', '/' + p.moved + location.search + location.hash); return views.intent(p.moved); }      // an old hashtag leads to the one it has now
    if (p && p.movedApp) { history.replaceState(null, '', location.pathname.replace(/^\/[^/]*/, '/' + p.movedApp.toLowerCase()) + location.search + location.hash); render(); return ''; }      // an app's old address leads to the one it has now, with whatever it was opened on
    if (!p) return head('#' + tag, true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The {hashtag} may have been renamed or removed."));
    if (p.hashtag && p.hashtag !== tag && p.hashtag.toLowerCase() === tag.toLowerCase()) history.replaceState(null, '', '/' + p.hashtag + location.search + location.hash);      // the address is spelled as Mench spells the hashtag
    if (p.locked) return head('#' + p.hashtag, true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(p.hashtag)) + '</b>' + (ME ? whenOpen(p) : Hx('SaySignInToSeeWhetherItIsOpenToYou7t2k', "Sign in to see whether it is open to you.") + '<br><br><a class="btn" href="' + esc(loginFor()) + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
    // what other apps show of it comes before it is drawn, where it has any: its agreement, the story it tells, how it runs, its Context (page/bring.js)
    const context = p.list.shape === 'context', loops = loopOf(p), [agreed, told, story, runs, tab] = await Promise.all([p.agreement ? late('agrBar', p) : '', p.story ? late('storyWords', p) : p.sides ? late('sidesWords', p) : {}, p.story ? late('storyBar', p) : p.sides ? late('sidesBar', p) : '', loops ? late('loopAt', p) : '', context ? late('ctxTab', '#' + p.hashtag) : '']);
    // a question's intents are its answers: each has a press that chooses it, beside what it says
    const choice = !p.poll && (p.input === 'single' || p.input === 'multi'), chooses = x => '<a class="btn small line embpick" href="/' + esc(x.hashtag) + '" data-focus="' + esc(p.hashtag) + '" data-pick-first="' + esc(x.hashtag) + '">' + Hx('SayChoose', "Choose") + '</a>';
    const body = bodyOf(p.story || p.sides ? { ...p, embeds: undefined } : p, { most: Infinity, each: EMB.page, ...told, ...(choice && p.opens !== 'steps' ? { pick: chooses } : {}) });
    transFor = p;
    const next = p.nexts[0];
    document.title = (p.title || '#' + p.hashtag) + ' | ' + SITE.name;
    // a walk starts at an intent that references @start, and goes on from an intent that a walk led to; any other intent is read as it is
    // (an intent that neither references @start nor leads anywhere is not a tree, and is never walked.)
    views.nextHref = null; views.focusTag = p.agreement || p.invoice || (p.starts && (next || p.input)) || (p.previous && next) ? p.hashtag : null;      // (an intent that asks for a signature, or that an invoice starts at, always opens its walk: that is where it is signed, or bought)
    if (views.focusTag) ready = (was => () => { if (was) was(); walkSoon(p.hashtag); })(ready);
    const base = '/' + esc(p.hashtag), l = p.list, cur = p.menu.find(t => t.key === l.tab);
    // an address that says to begin (/Hashtag?start) opens the walk at once: the link for whoever is to fill it in. The page under it goes by its own address again, and is there when they leave the walk
    if (sp.has('start') && views.focusTag) ready = (was => () => { if (was) was(); history.replaceState(null, '', '/' + p.hashtag); late('focusOpen', p.hashtag); })(ready);
    const real = refsOf(p.known); if (l.shape === 'mentions') for (const r of l.rows) { const F = r.value ? fieldOf(real, r.handle) : null, says = F && valueSays(F, r.value); if (says) r.value = says.text; }      // what it says of a field, said here as in its words
    const refs = menuOf(p.menu, l.tab, l.first, key => base + (key ? '?links=' + encodeURIComponent(key) : ''), true, lbEmpties('intent', p.hashtag, l.empty))
      + noteOf(cur, p.mine ? '' : '@' + p.author.handle)
      + (context ? tab : !cur ? '' : listBar({ kind: 'intent', name: p.hashtag, tab: l.tab, list: cur.id, called: cur.name, count: cur.count, takes: l.takes, find: l.find, found: l.found, types: l.types, only: l.only, views: l.shape === 'views', rows: linkRows(l), more: l.more }));
    ready = (was => () => { if (was) was(); lbReady(); })(ready);
    if (context) ready = (was => () => { if (was) was(); late('ctxFill'); })(ready);
    if (loops) ready = (was => () => { if (was) was(); late('loopFill'); })(ready);
    const tools = (p.follow ? tagFollowBtn(p.hashtag, p.follow.on, p.follow.count) : '') + dd('intent', { intent: p.hashtag, mine: p.mine, page: true, ...(p.runs ? { runs: 1 } : {}), ...(p.answered ? { told: 1 } : {}), ...(p.edited ? { edited: 1 } : {}), ...(p.customizes ? { cm: 1 } : {}), ...(p.view === false ? { bare: 1 } : {}), ...(p.skill ? { skill: 1 } : {}), ...(views.focusTag ? { walk: 1 } : {}) });      // (its sheet, document and presentation stand under the intent: driveBar)
    views.backHref = p.previous ? '/' + p.previous : '/';
    // the conversation above it, oldest first, joined by a line down the side as on X; the page opens on the intent itself
    const up = p.above || [], upRow = x => x.locked
      ? '<div class="upc locked"><span class="uav">' + icon('lock') + '</span><div class="dim">' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some {members} only.", esc(x.hashtag)) + '</div></div>'
      : '<article class="upc" data-go="/' + esc(x.hashtag) + '"><a class="uav" href="/@' + esc(x.author.handle) + '" aria-label="' + esc(x.author.name || x.author.handle) + '">' + avatar(x.author) + '</a><div>'
        + '<div class="who"><b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + ' · ' + ago(x.time) + langOf(x) + (x.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
        + (() => { const b = cardBody(x, 600, true); return '<div class="text"><p class="t">' + isSay(x) + titleOf(x) + '</p>' + b.html + '</div>' + b.media; })()
        + actsOf(x) + '</div></article>';
    // room enough under a short reply for it to reach the top of the window, as X leaves it
    // (placed again while pictures above it load and push it down, unless the reader has scrolled since)
    // (the page that is on screen already, drawn again because something changed or was added, stays where its reader is: they are placed once, as they arrive)
    const again = drawnPage === 'intent/' + p.hashtag.toLowerCase(), y = window.scrollY;
    if (up.length) ready = (was => () => { if (was) was(); if (location.hash && !typedAt()) return;
      let mine = -1;
      const place = () => { const now = document.querySelector('#main .now'), room = $('uproom'); if (!now || (mine >= 0 && Math.abs(window.scrollY - mine) > 2)) return;
        const top = document.querySelector('.head'), at = Math.round(now.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight + (parseFloat(getComputedStyle(top).top) || 0) : 0));      // (on a phone the head stands under the site's own bar)
        if (room) room.style.height = Math.max(0, at + window.innerHeight - (document.documentElement.scrollHeight - room.offsetHeight)) + 'px';
        window.scrollTo(0, again ? y : at); mine = window.scrollY; };
      place(); if (!again) for (const t of [120, 400, 1000, 2000]) setTimeout(place, t); })(ready);
    // an intent that leads nowhere and names an app that sets out from an intent (`begins`, apps/6287.js: Domains) is begun in that
    // app, so its button says Start, and nothing says the reader is done
    const begins = p.nexts.length || p.closedNexts ? null : (p.known || []).map(k => k[0] === '@' && (LEGEND.appsOnIntent || {})[k.slice(1).split(' ')[0].toLowerCase()]).find(a => a && a.begins && opensTo(a));
    // Where a walk starts, and a photo or a video stands among its words, the button comes right under the title: nobody has to look for it below the picture
    const first = !!p.starts && !!views.focusTag && (p.files || []).some(f => f.kind === 'photo' || f.kind === 'video'), go = '<div class="go">' + (begins ? '<a class="btn" href="' + esc(begins.to.replace('{intent}', plainly(p.hashtag))) + '">' + esc(W('start')) + '</a>' : views.focusTag ? '<button type="button" class="btn" data-focus="' + esc(p.hashtag) + '">' + esc(p.agreement && ME && !p.agreement.signed ? Tx('SaySign', "Sign") : p.start || !p.previous ? Tx('SayStart', "Start") : W('NextStep')) + '</button>' : '')
      + '<span class="hint">' + (p.tree > 1 ? Hx('SayASequenceOfIntentsBy8cf2', "A sequence of {} {intents} by @{}.", p.tree, esc(p.author.handle)) + (p.starts && !p.mine ? '' : ' <a class="at" href="' + appOn('doc', p.hashtag) + '">' + Hx('SayReadItAsOneDocument1ltl', "Read it as one {document}.") + '</a>') : '') + (views.focusTag ? ' ' + Hx('SaySwipeUpOrPressToGoThroughItOneIntentAtATime9hm5', "Swipe up or press ↓ to go through it one {intent} at a time.") : '') + (p.closedNexts ? ' ' + Hx('SayFurtherLimited9oup', "{} further {} limited.", p.closedNexts, (p.closedNexts === 1 ? Hx('SayStepIs3l9l', "{step} is") : Hx('SayStepsAre41t5', "{steps} are"))) : '') + '</span></div>';
    return head('#' + p.hashtag, true, tools ? '<span class="btns">' + tools + '</span>' : '')
      + (up.length ? '<div class="thread" aria-label="' + Hx('SayTheConversationAboveThisIntent', "The {conversation} above this {intent}") + '">' + (p.aboveMore ? '<a class="upmore" href="/' + esc((up[0] || {}).hashtag || '') + '">' + icon('ellipsis') + ' ' + Hx('SayMoreOfTheConversationAbove', "More of the {conversation} above") + '</a>' : '') + up.map(upRow).join('') + '</div>' : '')
      + (p.previous && !up.some(x => x.hashtag === p.previous) ? '<div class="prog">' + icon('link') + '<span>' + Hx('SayFollows', "Follows") + ' <a class="tag" href="/' + esc(p.previous) + '">' + esc(p.previous) + '</a></span></div>' : '')
      + '<div class="now' + (up.length ? ' replied' : '') + '" data-view="' + esc(p.hashtag) + '"><div class="who" style="align-items:center;gap:10px"><a href="/@' + esc(p.author.handle) + '">' + avatar(p.author) + '</a><div><b>' + esc(p.author.name || p.author.handle) + '</b><br><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p, true) + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div></div>'
      + '<div class="text"><p class="t">' + isSay(p) + titleOf(p, true) + '</p>' + (first ? '</div>' + go + '<div class="text">' : '') + body.html
      + (p.lacks ? '<p class="fvadd"><button type="button" class="linkish" data-fvadd="' + esc(p.hashtag) + '" aria-haspopup="menu" aria-expanded="false">' + icon('plus') + '<span>' + Hx('SayAddAField', "Add a field") + '</span></button></p>' : '') + '</div>' + body.media + leaveBar(p) + tiedOf(p) + agreed + viewBar(p) + driveBar(p) + pollOf(p) + askedOf(p) + foundOf(p) + offerOf(p) + proposalOf(p.proposes) + aisOf(p) + checkBar(p) + quotesOf(p) + flowBar(p) + rankBar(p) + agreeBar(p) + story + transBar(p) + runs
      + (choice && !(p.embeds || []).length ? '<div class="opts">' + p.nexts.map(x => '<a class="opt" href="/' + esc(x.hashtag) + '" data-focus="' + esc(p.hashtag) + '" data-pick-first="' + esc(x.hashtag) + '">' + esc(x.title || x.hashtag) + '</a>').join('') + '</div>' : '')
      + (first ? '' : go)
      + actsOf(p, true) + '</div>' + replyBox(p)
      + (!p.nexts.length && !p.closedNexts && !begins ? '<div class="done"><b>' + esc(W('Youre100Done')) + '</b></div>' : '') + refs + (up.length ? '<div id="uproom" aria-hidden="true"></div>' : '');
  };
