  const views = {
    async home() {
      const bg = SITE.background || '';
      const hero = '<div class="hero' + (bg ? ' lit' : '') + '"><div>' + avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h2>' + esc(SITE.name) + '</h2><p>' + esc(SITE.tagline || '') + '</p>' + heroFacts() + '</div></div>';
      // a site the ledger lists under @HomeTree opens on its own posts as a tree; with nothing to walk it opens as any other
      const [feed, forest] = await Promise.all([get('/api/feed'), SITE.homeKind === 'tree' ? get('/api/forest').catch(() => null) : null]);
      const walk = !!forest && !!forest.roots && forest.roots.length > 0;
      if (walk) ready = () => groveStart(forest, $('grove'), grove);
      return (walk ? groveHtml(forest) : hero) + '<div class="sheet" id="feed">' + (feed.posts.length ? feed.posts.map(homeCard).join('') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayPostsThatStartASequenceOnWillAppearHere1o0g', "Posts that start a sequence on {} will appear here.", SITE.name))) + '</div>'
        + (feed.more ? moreAt('/api/feed?before=' + feed.more, 'feed', true) : '');
    },
    async post(tag) {
      const sp = new URLSearchParams(location.search), lk = /^[A-Za-z0-9]{1,55}$/.test(sp.get('links') || '') ? sp.get('links') : '';
      const p = await get('/api/post/' + encodeURIComponent(tag) + (lk ? '?links=' + lk + (/^(\d+|all)$/.test(sp.get('type') || '') ? '&type=' + sp.get('type') : '') : ''));
      if (p && p.moved) { history.replaceState(null, '', '/' + p.moved + location.search + location.hash); return views.post(p.moved); }      // an old hashtag leads to the one it has now
      if (p && p.movedApp) { history.replaceState(null, '', '/' + p.movedApp.toLowerCase() + location.search); render(); return ''; }      // an app's old address leads to the one it has now
      if (!p) return head('#' + tag, true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", tag), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (p.hashtag && p.hashtag !== tag && p.hashtag.toLowerCase() === tag.toLowerCase()) history.replaceState(null, '', '/' + p.hashtag + location.search + location.hash);      // the address is spelled as the ledger spells the hashtag
      if (p.locked) return head('#' + p.hashtag, true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(p.hashtag)) + '</b>' + (ME ? Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") : Hx('SaySignInToSeeWhetherItIsOpenToYou7t2k', "Sign in to see whether it is open to you.") + '<br><br><a class="btn" href="' + urlOf('login') + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
      const body = rich(p.text, p.known, p.files, undefined, dropOf(p), embedsOf(p, EMB_PAGE), p.hashtag), choice = !p.poll && (p.input === 'single' || p.input === 'multi');
      transFor = p;
      const next = p.nexts[0];
      document.title = (p.title || '#' + p.hashtag) + ' | ' + SITE.name;
      // a walk starts at a post that references @start, and goes on from a post that a walk led to; any other post is read as it is
      // (Shervin, 9 December: a post that neither references @start nor leads anywhere is not a tree, and is never walked.)
      views.nextHref = null; views.focusTag = p.agreement || (p.starts && (next || p.input)) || (p.previous && next) ? p.hashtag : null;      // (a post that asks for a signature always opens its walk: that is where it is signed)
      const base = '/' + esc(p.hashtag), l = p.list, cur = p.menu.find(t => t.key === l.tab);
      const more = l.more ? moreAt('/api/post/' + encodeURIComponent(p.hashtag) + '?links=' + encodeURIComponent(l.tab) + (l.only ? '&type=' + l.only : '') + '&before=' + l.more) : '';
      const refs = menuOf(p.menu, l.tab, l.first, key => base + (key ? '?links=' + encodeURIComponent(key) : ''), true)
        + noteOf(cur, p.mine ? '' : '@' + p.author.handle) + (cur ? chipsOf(l.types, l.only, cur.count, base + '?links=' + encodeURIComponent(l.tab), l.shape === 'views') : '') + linkRows(l) + more;
      const tools = (p.follow ? tagFollowBtn(p.hashtag, p.follow.on, p.follow.count) : '') + dd('post', { post: p.hashtag, mine: p.mine, page: true });      // (its sheet, document and presentation stand under the post: driveBar)
      views.backHref = p.previous ? '/' + p.previous : '/';
      // the conversation above it, oldest first, joined by a line down the side as on X; the page opens on the post itself
      const up = p.above || [], upRow = x => x.locked
        ? '<div class="upc locked"><span class="uav">' + icon('lock') + '</span><div class="dim">' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some members only.", esc(x.hashtag)) + '</div></div>'
        : '<article class="upc" data-go="/' + esc(x.hashtag) + '"><a class="uav" href="/@' + esc(x.author.handle) + '" aria-label="' + esc(x.author.name || x.author.handle) + '">' + avatar(x.author) + '</a><div>'
          + '<div class="who"><b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + ' · ' + ago(x.time) + langOf(x) + (x.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
          + (() => { const b = cardBody(x, 600, true); return '<div class="text"><p class="t">' + titleOf(x) + '</p>' + b.html + '</div>' + b.media; })()
          + actsOf(x) + '</div></article>';
      // room enough under a short reply for it to reach the top of the window, as X leaves it
      // (placed again while pictures above it load and push it down, unless the reader has scrolled since)
      if (up.length) ready = (was => () => { if (was) was(); if (location.hash) return;
        let mine = -1;
        const place = () => { const now = document.querySelector('#main .now'), room = $('uproom'); if (!now || (mine >= 0 && Math.abs(window.scrollY - mine) > 2)) return;
          const top = document.querySelector('.head'), at = Math.round(now.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight : 0));
          if (room) room.style.height = Math.max(0, at + window.innerHeight - (document.documentElement.scrollHeight - room.offsetHeight)) + 'px';
          window.scrollTo(0, at); mine = window.scrollY; };
        place(); for (const t of [120, 400, 1000, 2000]) setTimeout(place, t); })(ready);
      return head('#' + p.hashtag, true, tools ? '<span class="btns">' + tools + '</span>' : '')
        + (up.length ? '<div class="thread" aria-label="' + Hx('SayTheConversationAboveThisPost', "The conversation above this post") + '">' + (p.aboveMore ? '<a class="upmore" href="/' + esc((up[0] || {}).hashtag || '') + '">' + icon('ellipsis') + ' ' + Hx('SayMoreOfTheConversationAbove', "More of the conversation above") + '</a>' : '') + up.map(upRow).join('') + '</div>' : '')
        + (p.previous ? '<div class="prog">' + icon('link') + '<span>' + Hx('SayFollows', "Follows") + ' <a class="tag" href="/' + esc(p.previous) + '">' + esc(p.previous) + '</a></span></div>' : '')
        + '<div class="now' + (up.length ? ' replied' : '') + '" data-view="' + esc(p.hashtag) + '"><div class="who" style="align-items:center;gap:10px"><a href="/@' + esc(p.author.handle) + '">' + avatar(p.author) + '</a><div><b>' + esc(p.author.name || p.author.handle) + '</b><br><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p, true) + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div></div>'
        + '<div class="text"><p class="t">' + titleOf(p) + '</p>' + body.html + '</div>' + mediaOf(p, body.media) + agrBar(p) + driveBar(p) + pollOf(p) + askedOf(p) + quotesOf(p) + packBar(p) + flowBar(p) + rankBar(p) + transBar(p)
        + (choice ? '<div class="opts">' + p.nexts.map(x => '<a class="opt" href="/' + esc(x.hashtag) + '" data-focus="' + esc(p.hashtag) + '" data-pick-first="' + esc(x.hashtag) + '">' + esc(x.title || x.hashtag) + '</a>').join('') + '</div>' : '')
        + '<div class="go">' + (views.focusTag ? '<button type="button" class="btn" data-focus="' + esc(p.hashtag) + '">' + esc(p.agreement && ME && !p.agreement.signed ? Tx('SaySign', "Sign") : p.start || !p.previous ? W('start') : W('NextStep')) + '</button>' : '')
        + '<span class="hint">' + (p.tree > 1 ? Hx('SayASequenceOfPostsBy4m3a', "A sequence of {} posts by @{}.", p.tree, esc(p.author.handle)) + ' <a class="at" href="' + urlOf('doc') + '/' + esc(p.hashtag) + '">' + Hx('SayReadItAsOneDocument1ltl', "Read it as one document.") + '</a>' : '') + (views.focusTag ? ' ' + Hx('SaySwipeUpOrPressToGoThroughItOnePostAtATime9f1f', "Swipe up or press ↓ to go through it one post at a time.") : '') + (p.closedNexts ? ' ' + Hx('SayFurtherLimited9oup', "{} further {} limited.", p.closedNexts, (p.closedNexts === 1 ? Hx('SayStepIs3l9l', "step is") : Hx('SayStepsAre41t5', "steps are"))) : '') + '</span></div>'
        + actsOf(p, true) + '</div>' + replyBox(p)
        + (!p.nexts.length && !p.closedNexts ? '<div class="done"><b>' + esc(W('Youre100Done')) + '</b></div>' : '')
        + refs + (up.length ? '<div id="uproom" aria-hidden="true"></div>' : '');
    },
    async user(handle) {
      const sp = new URLSearchParams(location.search), type = sp.get('type') || '';
      const u = await get('/api/user/' + encodeURIComponent(handle) + '?tab=' + encodeURIComponent(sp.get('tab') || '') + (/^(\d+|all)$/.test(type) ? '&type=' + type : ''));
      if (u && u.moved) { history.replaceState(null, '', '/@' + u.moved + location.search + location.hash); return views.user(u.moved); }      // an old handle leads to the one it has now
      if (!u) return head('@' + handle, true) + empty(Tx('SayDoesNotExist6qwo', "@{} does not exist", handle), Tx('SayTheHandleMayHaveChanged5ded', "The handle may have changed."));
      if (u.handle !== handle && u.handle.toLowerCase() === handle.toLowerCase()) history.replaceState(null, '', '/@' + u.handle + location.search + location.hash);      // the address is spelled as the ledger spells the handle
      document.title = (u.name || u.handle) + ' (@' + u.handle + ') | ' + SITE.name;
      const at = '/@' + esc(u.handle), who = '@' + esc(u.handle), cur = u.tabs.find(t => t.key === u.tab);
      const chips = cur ? chipsOf(u.types, u.only, cur.count, at + '?tab=' + encodeURIComponent(u.tab), u.shape === 'views') : '';
      const list = listOf(u);
      ready = () => stripHold();
      views.backHref = '/';
      const so = u.social || { followers: 0, following: 0 }, rel = so.rel || null;
      const follow = !ME ? (u.own ? '' : '<a class="btn small" href="' + urlOf('login') + '">' + esc(W('Follow')) + '</a>') : u.own || !rel || rel.blockedBy ? ''
        : '<button type="button" class="btn small' + (rel.follow ? ' line' : '') + '" data-act="follow" data-user="' + esc(u.handle) + '"' + (u.ai ? ' data-ai' : '') + ' aria-pressed="' + rel.follow + '">' + (rel.follow ? icon('check') : '') + esc(W('Follow')) + '</button>';
      // an AI app: beside the follow, whether this member's own key is connected to it, and the way to connect, change or remove it
      const ai = u.ai, aiLine = !ai ? '' : '<div class="ailine">' + (!ME ? '<span class="dim">' + icon('lock') + ' <a class="at" href="' + urlOf('login') + '">' + esc(W('login')) + '</a>' + (ai.batch ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceBesi060j', ", connect an AI app with your own key and reference @{} beside it in a post that can wait: the answer comes for less, when its maker's batch comes back.", esc(u.handle)) : ai.sandbox ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceBesi74e3', ", connect an AI app with your own key and reference @{} beside it in a post that needs computing: the model may run code in its maker's own sandbox.", esc(u.handle)) : ai.flow ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP5wvl', ", connect an AI app with your own key and reference @{} in a post that leads to its steps: they are done in order, each with the steps before it in view.", esc(u.handle)) : ai.team ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP97v2', ", connect an AI app with your own key and reference @{} in a post that leads to other posts: each is answered by the model that fits it, then the post itself with every part in view.", esc(u.handle)) : ai.auto ? Hx('SayConnectAnAIAppWithYourOwnKeyAndReferenceInAP4oyd', ", connect an AI app with your own key and reference @{} in a post: one model answers it, chosen by fixed rules.", esc(u.handle)) : Hx('SayFollowAndConnectYourOwnKeyItThenAnswersThePo45kx', ", follow @{} and connect your own {} key: it then answers the posts where you reference it.", esc(u.handle), (esc(ai.who || Tx('SayAPI9hur', "API"))))) + '</span>'
        : ai.connected ? '<span class="aiok">' + icon('check') + '<span>' + Hx('SayConnectedWithYourKey', "Connected with your key") + '<small>' + esc(ai.version ? Tx('SayAnswers0bff', "{} answers", ai.version.name) : ai.model) + '</small></span></span><button type="button" class="btn line small" data-aiopen="' + esc(u.handle) + '">' + Hx('SayEdit', "Edit") + '</button>'
        : !ai.connectable ? '<span class="dim">' + (ai.all ? Hx('SayReferenceInAPostAndEveryAIAppYouHaveConnecte7gxa', "Reference @{} in a post and every AI app you have connected answers it.", esc(u.handle)) : ai.batch ? Hx('SayReferenceBesideAnAIAppInAPostThatCanWaitAndI4qc1', "Reference @{} beside an AI app in a post that can wait, and its answer comes for less when its maker's batch comes back.", esc(u.handle)) : ai.sandbox ? Hx('SayReferenceBesideAnAIAppInAPostThatNeedsComput5yrt', "Reference @{} beside an AI app in a post that needs computing: the model that answers may run code in its maker's own sandbox, with your key.", esc(u.handle)) : ai.flow ? Hx('SayReferenceInAPostThatLeadsToItsStepsTheyAreDo8ti3', "Reference @{} in a post that leads to its steps: they are done in order, each with the steps before it in view. A reply you write to it runs it on that reply.", esc(u.handle)) : ai.team ? Hx('SayReferenceInAPostThatLeadsToOtherPostsEachIsA68lp', "Reference @{} in a post that leads to other posts: each is answered by the model that fits it, then the post itself with every part in view.", esc(u.handle)) : ai.auto ? Hx('SayReferenceInAPostAndOneModelYouHaveConnectedA82vk', "Reference @{} in a post and one model you have connected answers it, chosen by fixed rules.", esc(u.handle)) : Hx('SayCannotBeConnectedYet41w4', "@{} cannot be connected yet.", esc(u.handle))) + '</span>'
        : ai.following ? '<span class="dim">' + Hx('SayFollowingConnectYourOwnKeyAndAnswersThePosts89d8', "Following. Connect your own {} key and @{} answers the posts where you reference it.", esc(ai.who), esc(u.handle)) + '</span><button type="button" class="btn small" data-aiopen="' + esc(u.handle) + '">' + Hx('SayConnect', "Connect") + '</button>'
        : '<span class="dim">' + Hx('SayFollowToConnectItWithYourOwnKey45aa', "Follow @{} to connect it with your own {} key.", esc(u.handle), esc(ai.who)) + '</span>')
        + (ai.last && !ai.last.ok ? '<p class="warn">' + Hx('SayTheLastAnswerDidNotArrive9zjd', "The last answer did not arrive: {}.", esc(ai.last.error)) + '</p>' : '') + '</div>';
      const connected = ME ? await pmsOf(u.handle) : '';      // a PMS's own page lists the member's connections to it
      return head(u.name || u.handle, true) + connected + '<div class="prof"><div class="top">' + avatar(u, 'l') + '<span class="btns">' + dd('user', { user: u.handle, own: u.own, made: !!u.made, page: true, sortable: u.sortable || undefined, lv: u.linkValues || undefined, rel: rel ? { subscribe: rel.subscribe, mute: rel.mute, block: rel.block } : null })
        + (u.own ? '<button type="button" class="btn small line" data-editme="' + esc(u.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button>' : '') + follow + (u.own ? leave() : '') + '</span></div>'
        + '<h2>' + esc(u.name || u.handle) + '</h2><span class="dim">' + who + '</span>'
        + (u.website ? '<a class="vsite" href="https://' + esc(u.website) + '" target="_blank" rel="noopener nofollow" title="' + Hx('SayProvedThatIsTheirs17j7', "{}: @{} proved that {} is theirs", (esc((word('VerifiedWebsite') || {}).name || Tx('SayVerifiedWebsite', "Verified website"))), esc(u.handle), esc(u.website)) + '">' + pic('VerifiedWebsite', 'circle-check') + '<span>' + esc(u.website) + '</span></a>' : '') + '<span hidden></span><div class="text" style="margin-top:8px">' + rich(u.bio).html + '</div>' + (u.file ? '<div class="media filebig">' + (u.file.kind === 'video' ? '<video src="' + esc(u.file.url) + '" controls playsinline preload="metadata"></video>' : '<img src="' + esc(u.file.url) + '" alt="">') + '</div>' : '') + aiLine + '</div>'
        + menuOf(u.tabs, u.tab, u.first, key => at + (key ? '?tab=' + encodeURIComponent(key) : ''))
        + noteOf(cur, u.own ? '' : '@' + u.handle) + chips + adder(u)
        + list + moreOf(u);
    },
    async explore() {
      const text = new URLSearchParams(location.search).get('q') || '';
      ready = () => { const box = $('xq'); if (box && window.matchMedia('(pointer: fine)').matches) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } };
      document.title = W('Search') + ' | ' + SITE.name;
      // Search has nothing of its own to load, so it never waits (Shervin, 10 December, 4:18 pm): its box is there at once,
      // with the guide under it. An address that carries a search shows the box at once too, and what it finds is filled in
      // when it is read (the same search opened again shows what it found last time meanwhile).
      const idle = searchIdle(text), again = !idle && xkept.text === text;
      if (!idle) { const mine = ++xs, focus = ready; ready = () => { focus(); exploreHtml(text).then(html => { xkept = { text, html }; const box = $('xq'), res = $('xres'); if (mine === xs && box && res && box.value === text && res.innerHTML !== html) xShow(html); }).catch(err => { const box = $('xq'); if (mine === xs && box && box.value === text) xShow('', (err && err.message) || Tx('SayTypeAgainToTryAgain7s92', "Type again to try again.")); }); }; }
      return appHead('Search') + '<form class="note" data-search role="search"><input class="field" id="xq" name="q" type="search" value="' + esc(text) + '" placeholder="' + esc(W('Search')) + '" aria-label="' + esc(W('Search')) + '" autocomplete="off" autocapitalize="off" spellcheck="false">'
        + '<button type="button" class="sgbtn" data-sguide aria-expanded="false" aria-controls="xguide" aria-label="' + Hx('SayHowToSearch', "How to search") + '" title="' + Hx('SayHowToSearch', "How to search") + '">?</button></form>'
        + '<div id="xguide" hidden></div><div id="xstate" class="xstate" role="status" hidden></div><div id="xres" aria-live="polite">' + (idle ? searchGuide() : again ? xkept.html : xWaiting(text)) + '</div>';
    },
    // Name Search: Mench as a name server. One box, three ways to ask (all, users, posts), and the screen in two halves
    // that never change places: users on the left, posts on the right. Whatever is typed lands on one side, the other, or both.
    async names() {
      const at = new URLSearchParams(location.search), text = at.get('q') || '', kind = ['users', 'posts'].includes(at.get('kind')) ? at.get('kind') : 'all';
      document.title = W('NameSearch') + ' | ' + SITE.name;
      ready = () => { const box = $('nsq'); if (box && window.matchMedia('(pointer: fine)').matches) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } namesAsk(); };
      const k = (key, label, pict) => '<button type="button" data-nsk="' + key + '" aria-pressed="' + (kind === key) + '">' + pict + '<span>' + esc(label) + '</span></button>';
      return appHead('NameSearch') + '<div class="ns"><form class="nsbar" data-names role="search" onsubmit="return false">'
        + '<input class="field" id="nsq" type="search" value="' + esc(text) + '" placeholder="' + Hx('SayTypeAName', "Type a name") + '" aria-label="' + Hx('SayANameToLookUp', "A name to look up") + '" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">'
        + '<div class="nsk" role="group" aria-label="' + Hx('SayLookAmong', "Look among") + '">' + k('all', Tx('SayAll', "All"), icon('search')) + k('users', W('users'), pic('users', 'at')) + k('posts', W('posts'), pic('posts', 'hashtag')) + '</div></form>'
        + '<div class="nscols" id="nsres" aria-live="polite">' + namesHtml(nsKept.key === text + '|' + kind ? nsKept.r : {}) + '</div></div>';      // at once: what was read last for this name, or the two halves empty, filled in by namesAsk when the answer comes
    },
    async suggest() { document.title = W('WhoToFollow') + ' | ' + SITE.name; ready = () => { if (sug.all) sugDraw(); else sugLoad(); sugPageMore(true); }; return appHead('WhoToFollow') + '<p class="note dim">' + esc((word('WhoToFollow') || {}).about || '') + '</p><section class="sugg page" id="suggpage"></section>'; },
    // AI Usage: what the member's own keys spent on AI answers, read back from the ledger (@InputTokens, @OutputTokens,
    // @AICost): the totals, then each app opening onto its versions, then each month.
    async usage() {
      document.title = W('AIUsage') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // Over what time (Shervin, 9 December): the choices are the ledger's (@TimeRange), in its order, and the one it marks
      // is where the page opens. The address says which is on (?range=, or two dates for a custom one), so a range can be
      // kept, sent and come back to. A day is the member's own day: the server is told their time zone.
      const here = urlOf('usage'), at = new URLSearchParams(location.search), DAY = /^\d{4}-\d{2}-\d{2}$/, tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
      const dates = DAY.test(at.get('from') || '') && DAY.test(at.get('to') || ''), named = /^[A-Za-z0-9]{1,55}$/.test(at.get('range') || '') ? at.get('range') : '';
      const [r, ed] = await Promise.all([get('/api/ai/usage?' + new URLSearchParams({ ...(dates ? { from: at.get('from'), to: at.get('to') } : named ? { range: named } : {}), tz })),
        get('/api/manage/user/' + encodeURIComponent(ME.handle)).catch(() => null)]);      // AI Settings: the member's own profiles, as their editor reads them
      const options = (r && r.ranges) || [], on = r && r.range ? r.range : null, said = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      const first = options.find(o => o.first), open = dates || (!!r && !r.ok && !!at.get('from'));
      const picker = !options.length ? '' : '<div class="urange"><div class="chips" role="group" aria-label="' + Hx('SayOverWhatTime', "Over what time") + '">' + options.map(o => o.kind === 'custom'
            ? '<button type="button" class="uchip" data-ucustom aria-expanded="' + open + '"' + (dates ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</button>'
            : '<a data-keep href="' + here + (first && first.handle === o.handle ? '' : '?range=' + encodeURIComponent(o.handle)) + '"' + (on && !dates && on.handle === o.handle ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</a>').join('') + '</div>'
        + '<form class="udates" data-udates' + (open ? '' : ' hidden') + '><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="date" name="from" value="' + esc(dates ? at.get('from') : (on && on.since) || '') + '" required></label>'
          + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="date" name="to" value="' + esc(dates ? at.get('to') : (on && on.until) || '') + '" required></label><button class="btn small">' + Hx('SayShow', "Show") + '</button></form>'
        + (on && on.since ? '<p class="uspan dim">' + icon('calendar') + ' <span>' + esc(on.since === on.until ? said(on.since) : said(on.since) + ' – ' + said(on.until)) + '</span></p>' : '') + '</div>';
      if (!r || !r.ok) return appHead('AIUsage') + picker + empty(Tx('SayYourUsageCouldNotBeRead', "Your usage could not be read"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
      // AI Settings (Shervin, 15 December 2026, 8:54 am): "Merge the AI Settings app idea I told you before with the AI usage
      // app idea that we currently have, and call it AI Settings ... so that we get all the settings, the budget, and the
      // budget restrictions all in one place, so it can be easily controlled." So every field of the member's AI Harness and
      // AI Guardrails is answered here, on the page, as the editor answers it (dpField): in the ledger's order, under the
      // ledger's names, and Apply Changes writes only what changed (dpRead), as the editor does. Above the fields, where each
      // budget stands. The profiles are read as the member's own editor reads them; where they cannot be, the summary below
      // is shown with its Edit buttons, as before.
      // The harness (Shervin, 10 December): where the member's budgets stand over the last 24 hours and the last 30 days, and
      // what they chose for @Auto, for a fallback and for a budget that is spent. Every name here is the ledger's: the
      // profile @AIHarness, its fields and the options the member is placed under. It is changed in the editor, which opens on it.
      const B = r.budget && r.budget.ok && r.budget.profile ? r.budget : null, edits = entryOf('user', 'editUser');
      const cap = (k, h) => { const c = B.caps[k], s = B.spent[k], at = c ? Math.round(s / c * 100) : 0;
        return '<div class="ubud"><span class="ubn" data-glance="@' + esc((word(h) || {}).handle || h) + '">' + pic(h, 'gauge-high') + '<b>' + esc(W(h)) + '</b></span><span class="ubv">' + cash(s) + (c ? ' / ' + cash(c) : '') + '</span>'
          + (c ? '<span class="ubar' + (s >= c ? ' over' : s >= c * 0.8 ? ' near' : '') + '" role="img" aria-label="' + at + '%"><i style="width:' + Math.min(100, at) + '%"></i></span>' : '<small class="dim">' + Hx('SayNoLimit', "No limit") + '</small>') + '</div>'; };
      /* The limits on one app and one model (Shervin, 13 December 2026, 2:35 pm, written 15 December): every app the member
         connected and every model that answered them in the last 30 days, what each cost in those 30 days, and a box for
         the most it may. Named as the ledger names the two types of link that keep them (@AIAppBudget, @AIModelBudget).
         Apply Changes saves a box changed with the rest. Empty: no limit. */
      const L = B && B.limits ? B.limits : null;
      const limRow = (x, pict) => { const c = x.cap, at = c ? Math.round(x.spent / c * 100) : 0;
        return '<div class="ulim"><span class="ubn" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, pict) + '<b>' + esc(x.name) + '</b></span><span class="ubv">' + cash(x.spent) + (c ? ' / ' + cash(c) : '') + '</span>'
          + (c ? '<span class="ubar' + (x.spent >= c ? ' over' : x.spent >= c * 0.8 ? ' near' : '') + '" role="img" aria-label="' + at + '%"><i style="width:' + Math.min(100, at) + '%"></i></span>' : '<span></span>')
          + '<input class="field" type="number" min="0" step="any" inputmode="decimal" data-ailimit="' + esc(x.handle) + '" data-was="' + esc(c ? String(c) : '') + '" value="' + esc(c ? String(c) : '') + '" placeholder="' + Hx('SayNoLimit', "No limit") + '" aria-label="' + esc(x.name) + '"></div>'; };
      // the first eight (those with a limit first, then by what they cost), and the rest behind one line that opens them
      const limPart = (type, list, pict) => { if (!type || !list.length) return ''; const first = list.filter((x, i) => x.cap || i < 8), rest = list.filter(x => !first.includes(x));
        return '<div class="ulims"><h3 class="ulh"><span data-glance="@' + esc(type.handle) + '">' + coverIcon(type.cover, pict) + ' ' + esc(type.name) + '</span><small class="dim">' + Hx('SayTheLast30Days0qm1', "the last 30 days") + '</small></h3>' + first.map(x => limRow(x, pict)).join('')
          + (rest.length ? '<details class="ulmore"><summary>' + Hx('SayMore4ihj', "{} more", n(rest.length)) + '</summary>' + rest.map(x => limRow(x, pict)).join('') + '</details>' : '') + '</div>'; };
      const limitParts = !L ? '' : limPart(L.app, L.apps || [], 'robot') + limPart(L.model, L.models || [], 'microchip');
      const G = B && B.rules ? B.rules : null, budgetBars = !B ? '' : '<div class="aibars">' + cap('day', 'AIBudgetDaily') + (B.caps.week !== undefined ? cap('week', 'AIBudgetWeekly') : '') + cap('month', 'AIBudgetMonthly') + '</div>' + limitParts;
      const val = (field, value) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b>' + value + '</b></span>';
      const opt = (field, option) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b data-glance="@' + esc((word(option) || {}).handle || option) + '">' + pic(option, 'check') + esc(W(option)) + '</b></span>';
      const summary = !B ? '' : '<section class="uhar"><h2 class="sec"><span data-glance="@' + esc(B.profile.handle) + '">' + coverIcon(B.profile.cover, 'gauge-high') + ' ' + esc(B.profile.name) + '</span>'
          + '<button type="button" class="btn small line" data-uharness="' + esc(B.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
        + cap('day', 'AIBudgetDaily') + cap('month', 'AIBudgetMonthly')
        + '<p class="uopts">' + opt('AIRouting', B.policy === 'lowest' ? 'RouteLowestCost' : B.policy === 'best' ? 'RouteBestQuality' : B.policy === 'picks' ? 'RouteMyPicks' : 'RouteBalanced') + opt('AIFallback', B.fallback ? 'FallbackOn' : 'FallbackOff') + opt('AIBudgetSpent', B.over === 'cheapest' ? 'BudgetCheapest' : 'BudgetStop')
          + (B.answer ? val('AIBudgetAnswer', cash(B.answer)) : '') + (B.loopEvery ? val('AILoopEvery', n(B.loopEvery)) : '') + '</p>'
        // the member's guardrails (guard.js): which masks are on and how many words each list holds, by the ledger's names. The words themselves are in the editor, and nowhere else.
        + (G && G.profile ? '<h2 class="sec ugh"><span data-glance="@' + esc(G.profile.handle) + '">' + coverIcon(G.profile.cover, 'shield') + ' ' + esc(G.profile.name) + '</span>'
            + '<button type="button" class="btn small line" data-uharness="' + esc(G.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
          + '<p class="uopts">' + (G.mask ? '<span class="ubo"><span data-glance="@' + esc(G.mask.handle) + '">' + esc(G.mask.name) + '</span> ' + (G.masks.length ? G.masks.map(m => '<b data-glance="@' + esc(m.handle) + '">' + icon('check') + esc(m.name) + '</b>').join(' ') : '<small class="dim">' + Hx('SayNothing', "Nothing") + '</small>') + '</span>' : '')
            + G.lists.map(l => '<span class="ubo"><span data-glance="@' + esc(l.handle) + '">' + esc(l.name) + '</span> ' + (l.count ? '<b>' + n(l.count) + '</b>' : '<small class="dim">' + Hx('SayNone', "None") + '</small>') + '</span>').join('') + '</p>' : '')
        // what their AIs are told beyond a post (brief.js): the four kinds, how many posts of each they wrote, and the way to write one
        + ((B.told || []).length ? '<p class="utold"><span class="utn" data-glance="@' + esc((word('AIContext') || {}).handle || 'AIContext') + '">' + pic('AIContext', 'list-ul') + esc(W('AIContext')) + '</span>'
          + B.told.map(k => '<span class="utk"><a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + coverIcon(k.cover, 'list-ul') + '<span>' + esc(k.name) + '</span><b>' + n(k.count) + '</b></a>'
            + '<button type="button" class="btn small line" data-briefnew="' + esc(k.handle) + '" aria-label="' + Hx('SayWriteOne8u41', "Write one: {}", esc(k.name)) + '">' + icon('plus') + '</button></span>').join('') + '</p>' : '')
        + (B.auto ? '<p class="hint">' + Hx('SayReferenceInAPostAndTheRulesAboveChooseWhichO680m', "Reference {}@{}{} in a post and the rules above choose which of your connected models answers. Choosing spends no tokens, and the answer says which model was chosen and why.", '<a class="at" href="/@' + esc(B.auto.handle) + '" data-glance="@' + esc(B.auto.handle) + '">', esc(B.auto.handle), '</a>') + '</p>' : '') + '</section>';

      const profOf = h => ed && ed.ok !== false && ed.profile && h ? (ed.profile.profiles || []).find(x => String(x.handle).toLowerCase() === String(h).toLowerCase()) || null : null;
      const PH = B && ed && ed.user ? profOf(B.profile.handle) : null, PG = PH && G && G.profile ? profOf(G.profile.handle) : null;
      const part = (p, pict, top) => '<section class="uhar aiset"><h2 class="sec"><span data-glance="@' + esc(p.handle) + '">' + coverIcon(p.cover, pict) + ' ' + esc(p.name) + '</span></h2>'
        + (p.about ? '<p class="aisay dim">' + esc(p.about) + '</p>' : '') + (top || '') + '<div class="dps">' + p.fields.map(dpField).join('') + '</div></section>';
      const told = B && (B.told || []).length ? '<p class="utold"><span class="utn" data-glance="@' + esc((word('AIContext') || {}).handle || 'AIContext') + '">' + pic('AIContext', 'list-ul') + esc(W('AIContext')) + '</span>'
          + B.told.map(k => '<span class="utk"><a href="/@' + esc(k.handle) + '" data-glance="@' + esc(k.handle) + '">' + coverIcon(k.cover, 'list-ul') + '<span>' + esc(k.name) + '</span><b>' + n(k.count) + '</b></a>'
            + '<button type="button" class="btn small line" data-briefnew="' + esc(k.handle) + '" aria-label="' + Hx('SayWriteOne8u41', "Write one: {}", esc(k.name)) + '">' + icon('plus') + '</button></span>').join('') + '</p>' : '';
      const autoHint = B && B.auto ? '<p class="hint">' + Hx('SayReferenceInAPostAndTheRulesAboveChooseWhichO680m', "Reference {}@{}{} in a post and the rules above choose which of your connected models answers. Choosing spends no tokens, and the answer says which model was chosen and why.", '<a class="at" href="/@' + esc(B.auto.handle) + '" data-glance="@' + esc(B.auto.handle) + '">', esc(B.auto.handle), '</a>') + '</p>' : '';
      /* AI Features (apps/3895805.js; Shervin, 15 December 2026, 11:18 am: "In the AI settings, we should have a new section
         called AI Features ... a list of features that, by default, are maybe checked, and then the user gets to turn them off
         ... They get to choose which AI model they want to do that if they have multiple connected, or they can just have
         this feature disabled"). The list, each feature and what it says are the ledger's (@AIFeatures and the users under
         it). A tick is the feature on; beside it, who does it: the member's default, an AI app they connected, or one of its
         models. Apply Changes saves what was changed with the rest. With no AI app connected nothing can be ticked. */
      const F = B && B.features && B.features.list && (B.features.features || []).length ? B.features : null;
      const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
      const featBy = x => '<select class="field aifby" data-aifby="' + esc(x.handle) + '" data-was="' + esc(x.to) + '" aria-label="' + Hx('SayWhoDoesIt3wd8', "Who does it: {}", esc(x.name)) + '"' + (x.on ? '' : ' disabled') + '>'
          + '<option value=""' + (x.to ? '' : ' selected') + '>' + (x.byDefault ? Hx('SayYourDefaultAI1pzw', "Your default AI: {}", esc(x.byDefault.name)) : Hx('SayChosenForEachPost', "Chosen for each post")) + '</option>'
          + F.choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (same(x.to, c.app.handle) ? ' selected' : '') + '>' + Hx('SayWhicheverModelItAnswersWith3zvd', "{}, whichever model it answers with", esc(c.app.name)) + '</option>'
            + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (same(x.to, v.handle) ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>';
      const featRow = x => '<div class="aif"><label class="aifon"><input type="checkbox" data-aifeat="' + esc(x.handle) + '" data-was="' + (x.on ? '1' : '') + '"' + (x.on ? ' checked' : '') + (F.connected ? '' : ' disabled') + '>'
          + '<span data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'wand-magic-sparkles') + '<b>' + esc(x.name) + '</b></span></label>'
          + (F.connected ? featBy(x) : '') + (x.about ? '<p class="aifsay dim">' + esc(x.about) + '</p>' : '') + '</div>';
      // Default AI (Shervin, 13 December 2026; apps/3895805.js): who answers a post that references it and does the features given
      // to nobody else. The AI app connected first until another is chosen here, or in Connectors: the same setting
      const D = F && F.default && F.connected ? F.default : null;
      const dfltRow = !D ? '' : '<div class="aif aidf" id="defaultai"><span class="aifon"><span data-glance="@' + esc(D.handle) + '">' + coverIcon(D.cover, 'star') + '<b>' + esc(D.name) + '</b></span></span>'
          + '<select class="field aifby" data-aidflt="' + esc(D.handle) + '" data-was="' + esc(D.to) + '" aria-label="' + esc(D.name) + '">'
          + '<option value=""' + (D.to ? '' : ' selected') + '>' + (D.now && D.now.first ? Hx('SayTheAIAppYouConnectedFirst70pz', "The AI app you connected first: {}", esc(D.now.name)) : Hx('SayTheAIAppYouConnectedFirst3r9i', "The AI app you connected first")) + '</option>'
          + F.choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (same(D.to, c.app.handle) ? ' selected' : '') + '>' + Hx('SayWhicheverModelItAnswersWith3zvd', "{}, whichever model it answers with", esc(c.app.name)) + '</option>'
            + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (same(D.to, v.handle) ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>'
          + (D.about ? '<p class="aifsay dim">' + esc(D.about) + '</p>' : '') + '</div>';
      const featPart = !F ? '' : '<section class="uhar aiset aifeat" id="aifeatures"><h2 class="sec"><span data-glance="@' + esc(F.list.handle) + '">' + coverIcon(F.list.cover, 'wand-magic-sparkles') + ' ' + esc(F.list.name) + '</span></h2>'
          + (F.list.about ? '<p class="aisay dim">' + esc(F.list.about) + '</p>' : '')
          + (F.connected ? '' : '<p class="hint">' + Hx('SayNoneOfTheseIsOnYetConnectAnAIAppWithYourOwnK3yw1', "None of these is on yet: connect an AI app with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
          + '<div class="aifs">' + dfltRow + F.features.map(featRow).join('') + '</div></section>';
      if (PH) { aisetUser = ed.user; ready = aisetReady; }
      else if (featPart && ME) { aisetUser = { id: ME.id, handle: ME.handle }; ready = aisetReady; }      // where the profiles cannot be read, the AI features are still the member's to set
      const saveBar = '<div class="aisave"><span class="aisaid dim" role="status" aria-live="polite"></span><button class="btn" type="submit" disabled>' + pic('ApplyChanges', 'check') + '<span>' + esc(W('ApplyChanges')) + '</span></button></div>';
      const harness = !PH ? summary + (featPart && ME ? '<form class="aisets" data-aiset="' + esc(ME.id) + '" novalidate>' + featPart + saveBar + '</form>' : '') : '<form class="aisets" data-aiset="' + esc(ed.user.id) + '" novalidate>'
          + part(PH, 'gauge-high', budgetBars) + featPart + (PG ? part(PG, 'shield') : '')
          + saveBar + '</form>'
        + (told || autoHint ? '<section class="uhar">' + told + autoHint + '</section>' : '');
      // a cost is kept in the currency it was priced in: one line for each currency, never added together
      const t = r.total, money = x => (r.currencies.length ? r.currencies : [{ cost: '', currency: { name: '', cover: '' } }]).filter(c => !c.cost || x.cost[c.cost] !== undefined || r.currencies.length === 1)
        .map(c => '<span class="um" title="' + esc(c.currency.name) + '">' + (c.currency.cover && r.currencies.length > 1 ? esc(c.currency.cover) + ' ' : '') + cash(x.cost[c.cost] || 0) + '</span>').join('')
        + (x.answers > x.priced ? '<small title="' + Hx('SayAnswersByVersionsTheLedgerHasNoPriceFor', "Answers by versions the ledger has no price for") + '">' + Hx('SayUnpriced6ib2', "+{} unpriced", (n(x.answers - x.priced))) + '</small>' : '');
      const media = t.images > 0 || t.seconds > 0;      // the columns for pictures and video show once an answer has made one
      const cells = x => '<td>' + n(x.answers) + '</td><td>' + n(x.input) + (x.cached ? '<small title="' + esc(W('CachedInputTokens')) + '">' + Hx('SayCached1njm', "{} cached", num(x.cached)) + '</small>' : '') + '</td><td>' + n(x.output) + '</td>' + (media ? '<td>' + n(x.images || 0) + '</td><td>' + secs(x.seconds || 0) + '</td>' : '') + '<td>' + money(x) + '</td>';
      const costName = r.currencies.length === 1 ? r.currencies[0].name : Tx('SayCost', "Cost");
      const head = first => '<thead><tr><th scope="col">' + first + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + esc(W('InputTokens')) + '</th><th scope="col">' + esc(W('OutputTokens')) + '</th>'
        + (media ? '<th scope="col">' + esc(W('ImagesMade')) + '</th><th scope="col">' + esc(W('VideoSeconds')) + '</th>' : '') + '<th scope="col">' + esc(costName) + '</th></tr></thead>';
      const tile = (label, value) => '<div class="ut"><b>' + value + '</b><span>' + esc(label) + '</span></div>';
      /* Traces (Shervin, 10 December): how each model did over the stretch of time, each answer in it with what it says of
         itself, and the apps that were asked and did not answer. Every figure is read back from the ledger: a count or a
         reason on an answer's own lines, a link of the type @FailedAnswer, a link of the type @BestAnswer. The star picks an
         answer as the best its question was given: one for each question. */
      const TR = r.traces || { answers: [], failed: [] }, ST = r.standing || { picked: [], failed: [] }, SP = r.split || { billed: [], askers: [] };
      // The split (shared keys): what this member's keys paid, by who each answer says it is billed to (a workspace, a listing,
      // an owner), and, where somebody else asked with a key this member shares, by who asked. Read back from the answers' own lines.
      const splitRows = list => list.map(x => '<tr><th scope="row"><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'user') + ' ' + esc(x.name) + '</a></th><td>' + n(x.answers) + '</td><td>'
        + ((r.currencies || []).filter(c => x.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash(x.cost[c.cost] || 0) + '</span>').join('') || '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td></tr>').join('');
      const splitTable = (title, first, list) => !list.length ? '' : '<h2 class="sec"><span>' + title + '</span></h2><div class="utw"><table class="utab usplit"><thead><tr><th scope="col">' + first + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + Hx('SayCost', "Cost") + '</th></tr></thead><tbody>' + splitRows(list) + '</tbody></table></div>';
      const splits = splitTable(esc(W('AIBilledTo')), Hx('SayWhoItWasFor', "Who it was for"), SP.billed) + splitTable(Hx('SayAskedWithAKeyYouShare', "Asked with a key you share"), Hx('SayWhoAsked', "Who asked"), SP.askers);
      const when = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
      const sec1 = x => (Math.round(Number(x || 0) * 10) / 10) + ' s';
      const allVersions = r.apps.flatMap(a => a.versions.map(v => ({ ...v, app: a.name })));
      const picks = v => (ST.picked.find(x => x.version === v.handle) || {}).n || 0, fails = v => ST.failed.filter(x => x.version && x.version === v.handle).reduce((t, x) => t + x.n, 0);
      const strangers = ST.failed.filter(x => !x.version || !allVersions.some(v => v.handle === x.version));      // a model that never answered has no row of its own above
      const did = !allVersions.length && !strangers.length ? '' : '<h2 class="sec"><span>' + Hx('SayHowEachModelDid', "How each model did") + '</span></h2><div class="utw"><table class="utab udid"><thead><tr><th scope="col">' + Hx('SayModel', "Model") + '</th><th scope="col">' + Hx('SayAnswers', "Answers") + '</th><th scope="col">' + esc(W('BestAnswer')) + '</th><th scope="col">' + esc(W('AnswerSeconds')) + '</th><th scope="col">' + esc(W('FailedAnswer')) + '</th><th scope="col">' + Hx('SayCostAnAnswer', "Cost an answer") + '</th></tr></thead><tbody>'
        + allVersions.map(v => '<tr><th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + (v.app && !String(v.name || '').toLowerCase().startsWith(String(v.app).toLowerCase()) ? '<small>' + esc(v.app) + '</small>' : '') + '</th><td>' + n(v.answers) + '</td><td>' + (picks(v) ? n(picks(v)) : '<span class="dim">0</span>') + '</td><td>' + (v.timed ? sec1(v.took / v.timed) : '<span class="dim">' + Hx('SayNotTimed14h0', "not timed") + '</span>') + '</td><td>' + (fails(v) ? '<span class="ufail">' + n(fails(v)) + '</span>' : '<span class="dim">0</span>') + '</td><td>'
          + (v.priced ? (r.currencies.length ? r.currencies : []).filter(c => v.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash((v.cost[c.cost] || 0) / v.priced) + '</span>').join('') : '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td></tr>').join('')
        + strangers.map(x => '<tr><th scope="row">' + (x.version ? '<a href="/@' + esc(x.version) + '" data-glance="@' + esc(x.version) + '">' + esc(x.name) + '</a>' : esc(x.name) + (x.appName ? ' <small>' + esc(x.appName) + '</small>' : '')) + '</th><td>0</td><td><span class="dim">0</span></td><td></td><td><span class="ufail">' + n(x.n) + '</span></td><td></td></tr>').join('')
        + '</tbody></table></div>';
      const why = a => [a.auto ? [W('Auto'), a.auto] : null, a.fell ? [W('AIFallback'), a.fell] : null, a.batch ? [(word('Batch') || {}).name || 'Batch', a.batch] : null, a.team ? [W('AITeam'), a.team] : null, a.flow ? [W('AIWorkflow'), a.flow] : null, a.over ? [W('AIBudgetSpent'), a.over] : null,
        ...Object.entries(a.told || {}).map(([k, v]) => [((B && B.told || []).find(t => t.kind === k) || {}).name || k, v])].filter(Boolean);
      const each = !TR.answers.length ? '' : '<h2 class="sec"><span>' + Hx('SayEachAnswer', "Each answer") + '</span><small class="dim">' + Hx('SayTheLatest5304', "the latest {}", n(TR.answers.length)) + '</small></h2><ul class="utr">'
        + TR.answers.map(a => '<li><div class="utr1"><button type="button" class="ustar' + (a.best ? ' on' : '') + '" data-aibest="' + esc(a.post) + '" aria-pressed="' + !!a.best + '" title="' + esc(W('BestAnswer')) + '" aria-label="' + esc(W('BestAnswer')) + '">' + pic('BestAnswer', 'check') + '</button>'
            + '<a class="utq" href="/' + esc(a.post) + '">' + (a.question ? '#' + esc(a.question) : '#' + esc(a.post)) + '</a><span class="utm">' + (a.version.handle ? '<a href="/@' + esc(a.version.handle) + '" data-glance="@' + esc(a.version.handle) + '">' + esc(a.version.name) + '</a>' : '') + '</span><time class="dim">' + esc(when(a.at)) + '</time></div>'
          + '<div class="utr2">' + [a.seconds ? sec1(a.seconds) : '', (a.input || a.output) ? Hx('SayInOut2jj3', "{} in, {} out", num(a.input || 0), num(a.output || 0)) : '', a.cached ? Hx('SayCached1njm', "{} cached", num(a.cached)) : '', a.runs ? (a.runs === 1 ? Hx('Say1CodeRun0uoi', "1 code run") : Hx('SayCodeRuns2a3r', "{} code runs", n(a.runs))) : '', a.rounds ? Hx('SayRounds6clm', "{} rounds", n(a.rounds)) : '', a.searches ? Hx('SaySearches51hh', "{} searches", n(a.searches)) : '',
              ...r.currencies.filter(c => a.cost[c.cost] !== undefined).map(c => cash(a.cost[c.cost]))].filter(Boolean).map(x => '<span>' + x + '</span>').join('')
              + (a.asker ? '<span>' + Hx('SayAskedBy2dox', "asked by {}", '<a href="/@' + esc(a.asker.handle) + '" data-glance="@' + esc(a.asker.handle) + '">' + esc(a.asker.name) + '</a>') + '</span>' : '')
              + (a.billed || []).map(b => '<span>' + Hx('SayFor6xk3', "for {}", '<a href="/@' + esc(b.handle) + '" data-glance="@' + esc(b.handle) + '">' + esc(b.name) + '</a>') + '</span>').join('') + '</div>'
          + (why(a).length ? '<details class="utd"><summary>' + why(a).map(([k]) => '<span>' + esc(k) + '</span>').join('') + '</summary>' + why(a).map(([k, v]) => '<p class="utw1"><b>' + esc(k) + '</b> ' + esc(v) + '</p>').join('') + '</details>' : '') + '</li>').join('') + '</ul>';
      const TROUBLE = { credit: Hx('SayOutOfCredit7esj', "out of credit"), busy: Hx('SayTakingNoMoreRequests5yt4', "taking no more requests"), key: Hx('SayItsKeyWasRefused1bsx', "its key was refused"), empty: Hx('SayAnEmptyAnswer7rg4', "an empty answer"), batch: Hx('SayItsBatchDidNotComeBack2z0y', "its batch did not come back"), error: Hx('SayAnError2pk5', "an error"), restart: Hx('SayTheServerRestartedBeforeItAnswered4c0y', "the server restarted before it answered") };
      const RULE = { aineversend: 'AINeverSend', aibudgetanswer: 'AIBudgetAnswer', aibudgetspent: 'AIBudgetSpent', aiappbudget: 'AIAppBudget', aimodelbudget: 'AIModelBudget' };      // stopped by a rule of the member's own: named as the ledger names the rule
      const lost = !TR.failed.length ? '' : '<h2 class="sec"><span>' + esc(W('FailedAnswer')) + '</span><small class="dim">' + n(TR.failed.length) + '</small></h2><ul class="utr">'
        + TR.failed.map(x => '<li><div class="utr1"><a class="utq" href="/' + esc(x.question) + '">#' + esc(x.question) + '</a><span class="utm">' + esc(x.model) + (x.app ? (x.model ? ' · ' : '') + '<a href="/@' + esc(x.app) + '" data-glance="@' + esc(x.app) + '">' + esc(x.appName) + '</a>' : '') + '</span><time class="dim">' + esc(when(x.at)) + '</time></div><div class="utr2"><span class="ufail">' + (RULE[x.why] ? esc(W(RULE[x.why])) : TROUBLE[x.why] || TROUBLE.error) + '</span></div></li>').join('') + '</ul>';
      // a stretch of up to three months is laid out by its days, a longer one (and everything) by its months
      const whole = !on || on.kind === 'all', span = on && on.since && on.until ? Math.round((new Date(on.until + 'T12:00:00') - new Date(on.since + 'T12:00:00')) / 86400000) + 1 : 0, byDay = !whole && span > 1 && span <= 92;
      return appHead('AIUsage') + '<p class="note dim">' + esc((word('AIUsage') || {}).about || '') + '</p>' + harness + picker
        + (!t.answers ? (whole ? empty(Tx('SayNoAIAnswersYet7y9j', "No AI answers yet"), Tx('SayConnectAnAIAppWithYourOwnKeyReferenceItInAPo7hz0', "Connect an AI app with your own key, reference it in a post, and what its answer took is counted here."))
            : empty(Tx('SayNoAIAnswersInThisTime9cc7', "No AI answers in this time"), Tx('SayNothingYourKeysPaidForWasWrittenInThisStretc4ct3', "Nothing your keys paid for was written in this stretch of time. Choose a longer one above.")))
        : '<div class="utiles">' + tile(Tx('SayAnswers', "Answers"), n(t.answers)) + tile(W('InputTokens'), num(t.input)) + (t.cached ? tile(W('CachedInputTokens'), num(t.cached)) : '') + tile(W('OutputTokens'), num(t.output))
            + (t.images ? tile(W('ImagesMade'), n(t.images)) : '') + (t.seconds ? tile(W('VideoSeconds'), secs(t.seconds)) : '')
            + (r.currencies.length ? r.currencies.map(c => tile(c.name, cash(t.cost[c.cost] || 0))).join('') : tile(Tx('SayCost', "Cost"), cash(0))) + '</div>'
          + '<h2 class="sec"><span>' + Hx('SayByAppAndVersion', "By app and version") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayApp', "App")) + '<tbody>'
          + r.apps.map(a => '<tr class="uapp"><th scope="row">' + (a.handle ? '<a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'robot') + ' ' + esc(a.name) + '</a>' : esc(a.name)) + '</th>' + cells(a) + '</tr>'
            + a.versions.map(v => '<tr class="uver"><th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover) + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + '</th>' + cells(v) + '</tr>').join('')).join('')
          + '</tbody></table></div>' + did + splits
          + (byDay ? '<h2 class="sec"><span>' + Hx('SayByDay', "By day") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayDay', "Day")) + '<tbody>' + (r.days || []).map(d => '<tr><th scope="row">' + esc(new Date(d.day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })) + '</th>' + cells(d) + '</tr>').join('') + '</tbody></table></div>'
            : whole || span > 92 ? '<h2 class="sec"><span>' + Hx('SayByMonth', "By month") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayMonth', "Month")) + '<tbody>' + r.months.map(m => '<tr><th scope="row">' + esc(new Date(m.month + '-15').toLocaleDateString(undefined, { year: 'numeric', month: 'long' })) + '</th>' + cells(m) + '</tr>').join('') + '</tbody></table></div>' : '')
          + each + lost
          + '<p class="hint pad">' + Hx('SayEveryAnswerSaysOnItsOwnPostWhatItTookItRefer8rs5', "Every answer says on its own post what it took: it references {}@InputTokens{} and {}@OutputTokens{} with the counts its provider reported, {}@ImagesMade{} and {}@VideoSeconds{} for the pictures and video it made, and a cost user in the currency its models are priced in: one total for the words, pictures and video together. The cost is at list price on the day of the answer, from {}@InputPrice{}, {}@OutputPrice{}, {}@ImagePrice{} and {}@VideoPrice{}. What was read from a maker's cache, and an answer that came through a batch, are priced as the maker prices them where the ledger holds those prices. Your provider's bill is the final word: taxes, and a price the ledger does not hold, can change it.", '<a class="u" href="/@InputTokens">', '</a>', '<a class="u" href="/@OutputTokens">', '</a>', '<a class="u" href="/@ImagesMade">', '</a>', '<a class="u" href="/@VideoSeconds">', '</a>', '<a class="u" href="/@InputPrice">', '</a>', '<a class="u" href="/@OutputPrice">', '</a>', '<a class="u" href="/@ImagePrice">', '</a>', '<a class="u" href="/@VideoPrice">', '</a>') + '</p>');
    },
    // PMS Importer (Shervin, 8 December): the PMSs the ledger lists under @PMSApps, as a shelf like the apps', the member's
    // own connections, and for each what it has brought in, a preview of what it holds, and the import of what is left
    // ticked there. A connection's credentials are typed into a window and sent once, and the server keeps them as private values: nothing here
    // keeps them, and nothing the server answers holds one.
    /* All AI Agents (Shervin, 8 December; a dashboard since 10 December, 2:16 pm: "simplified to just the view-only dashboard
       that links to the Connectors app for managing those AI agents"). How many AI agents there are, which this member has
       connected and how, and the way to Connectors, where every key is added, changed and removed and agents are let in.
       Referenced in a post, @AllAIAgents still has every agent the member connected answer it (ai.js). */
    async agents() {      // off the App Store on 12 December (Shervin): the AI apps are in Connectors, so its address leads there, an agent's sign-in included
      location.replace(urlOf('pms') + location.search + '#aimodels');
      return appHead('AllAIAgents') + '<p class="hint pad">' + Hx('SayTakingYouTo3bpy', "Taking you to {}…", esc(W('PMSImporter'))) + '</p>';
    },
    /* The API (Shervin, 8 December): a member's own keys, and every endpoint the API answers at. Every word here is the name
       or the description of a user on the ledger: the endpoints, what a key may do, the use cases and the page's own
       sentences (apps/3901682.js says what each is born as). {} in a sentence is where a value goes. */
    async api() {
      document.title = W('API') + ' | ' + SITE.name;
      const [d, mine] = await Promise.all([get('/api/apidocs'), ME ? get('/api/keys') : null]);
      if (!d || !d.endpoints) return appHead('API') + empty(W('API'), '');
      const say = (k, ...f) => { let i = 0; return esc(d.words[k] || k).replace(/\{\}/g, () => f[i++] ?? ''); };
      const code = s => '<code>' + esc(s) + '</code>', named = u => '<span data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</span>';
      const sec = (u, extra = '') => '<h2 class="sec"><span>' + (u.handle ? '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>' : esc(u.name)) + '</span>' + extra + '</h2>';
      const day = t => { try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
      if (apiFresh && apiFresh.until < Date.now()) apiFresh = null;
      // the member's keys
      const scopeName = k => (d.scopes.find(s => s.key === k) || { name: k }).name;
      const keys = !ME ? '<p><a class="btn" href="' + esc(loginFor()) + '">' + say('APISaySignIn') + '</a></p>'
        : (apiFresh ? '<div class="apknew" role="status"><p class="warn">' + say('APISayOnce') + '</p><p class="apkval"><code>' + esc(apiFresh.key) + '</code>'
            + '<button type="button" class="btn small" data-keycopy data-said="' + say('APISayCopied') + '">' + say('APISayCopy') + '</button><button type="button" class="btn small line" data-keydone>' + say('APISayDone') + '</button></p></div>' : '')
          + (mine && mine.keys && mine.keys.length ? '<ul class="apkl">' + mine.keys.map(k => '<li><span><b>' + esc(k.name) + '</b><small>' + esc(scopeName(k.may)) + ' · ' + say('APISayEnds', code(k.ends)) + ' · ' + say('APISayMade', esc(day(k.time))) + '</small></span>'
              + '<button type="button" class="btn small line bad" data-keydrop="' + esc(k.id) + '" data-ask="' + say('APISayRevokeAsk', esc(k.name)) + '" data-word="' + say('APISayRevoke') + '" data-failed="' + say('APISayFailed') + '">' + say('APISayRevoke') + '</button></li>').join('') + '</ul>'
            : '<p class="dim">' + say('APISayNoKeys') + '</p>')
          + '<form class="apkf" data-keynew data-failed="' + say('APISayFailed') + '"><h3>' + say('APISayNewKey') + '</h3>'
          + '<label class="fl" for="apk_n"><span>' + say('APISayKeyName') + '</span><input class="field" id="apk_n" name="name" maxlength="60" placeholder="' + say('APISayKeyNameHint') + '" autocomplete="off" required></label>'
          + '<fieldset class="apks"><legend>' + say('APISayKeyMay') + '</legend>' + d.scopes.filter(s => s.key !== 'admin' || (mine && mine.admin)).map((s, i) => '<label><input type="radio" name="may" value="' + esc(s.key) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + named(s) + '</b><small>' + esc(s.about) + '</small></span></label>').join('') + '</fieldset>'
          + '<p class="err" role="alert" hidden></p><p class="apkgo"><button class="btn">' + say('APISayCreate') + '</button><small class="dim">' + say('APISayMost', esc((mine && mine.most) || 10)) + '</small></p></form>';
      // how it works, in the ledger's own sentences
      const first = d.endpoints.find(e => e.key === 'APILedger') || d.endpoints[0], asMe = d.endpoints.find(e => e.key === 'APIMe');
      const how = '<ul class="aph">' + [say('APISayBase', code(d.base)), say('APISaySend', code(Hx('SayAuthorizationBearer9yc2', "Authorization: Bearer") + ' <key>')), say('APISayOpen', esc(d.limits.open), esc(d.limits.key)), say('APISayAs'),
        say('APISayTwice', code('?confirm=')), say('APISayPages', code('next')), say('APISayErrors', code('error'))].map(x => '<li>' + x + '</li>').join('') + '</ul>'
        + '<pre class="apc">' + esc(first.curl) + (asMe ? '\n' + esc(asMe.curl) : '') + '</pre>';
      const where = { path: 'APISayInPath', query: 'APISayInQuery', body: 'APISayInBody' };
      const endpoint = e => '<details class="ape" id="' + esc(e.key) + '"><summary>' + e.methods.map(m => '<span class="apm ' + esc(m) + '">' + esc(m) + '</span>').join('') + code(e.path) + '<span class="apt">' + esc(e.name) + ' ' + coverIcon(e.cover, 'link') + '</span></summary>'
        + '<div class="apb"><p>' + esc(e.about) + '</p><p class="apneed"><b>' + esc(d.needs[e.needs] || '') + '</b> · <a class="at" href="/@' + esc(e.handle) + '">@' + esc(e.handle) + '</a></p>'
        + (e.params.length ? '<h4>' + say('APISayTakes') + '</h4><dl class="aparg">' + e.params.map(p => '<dt>' + code(p.name) + '<small>' + say(where[p.in]) + (p.required ? ' · ' + say('APISayRequired') : '') + '</small></dt><dd>' + esc(p.about) + '</dd>').join('') + '</dl>' : '')
        + '<h4>' + say('APISayExample') + '</h4><pre class="apc">' + esc(e.curl) + '</pre><h4>' + say('APISayAnswer') + '</h4><pre class="apc">' + esc(JSON.stringify(e.answer, null, 2)) + '</pre></div></details>';
      const group = (key, word) => '<h3>' + say(word) + '</h3>' + d.endpoints.filter(e => e.group === key).map(endpoint).join('');
      return appHead('API') + '<div class="api"><p class="lead">' + esc(d.app.about) + '</p>'
        + sec(d.lists.keys) + keys
        + sec({ name: d.words.APISayStart }) + how
        + sec(d.lists.endpoints, '<b>' + n(d.endpoints.length) + '</b>') + group('read', 'APISayReading') + group('write', 'APISayWriting')
        + sec(d.lists.cases) + '<ul class="apcs">' + d.cases.map(u => '<li><span class="apci">' + coverIcon(u.cover, 'user') + '</span><span><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '"><b>' + esc(u.name) + '</b></a><small>' + esc(u.about) + '</small></span></li>').join('') + '</ul>'
        + sec({ name: d.words.APISayMachines }) + '<p class="apmd">' + say('APISayMachinesHow', '<a href="/api.md">' + esc(d.md) + '</a>', '<a href="/openapi.json">' + esc(d.openapi) + '</a>') + '</p></div>';
    },
    async pms() {
      document.title = W('PMSImporter') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // an agent sends a member here to be let in (?connect=): the page asks that and nothing else (Shervin, 10 December:
      // agents are connected in Connectors, under AI Models, no longer in All AI Agents)
      const at = new URLSearchParams(location.search), asking = at.get('connect') || '';      // (not `word`: that reads the ledger's words here)
      const fresh = !$('cnq'), typing = !fresh && document.activeElement === $('cnq'); if (fresh) { cnQ = ''; cnG = ''; cnP = 0; }      // arriving starts on every connector; a page drawn again keeps what was chosen
      if (asking) return appHead('PMSImporter') + agentAsk(asking, await get('/api/connect?r=' + encodeURIComponent(asking)).catch(() => null));
      const [r, ag] = await Promise.all([get('/api/pms'), get('/api/agents').catch(() => null)]);
      // AI Models, the first group, for every member: what the ledger names it, and every AI app as its models
      const aiG = ((r && r.groups) || []).find(g => g.born === 'aimodels') || { handle: 'AIModels', name: Tx('SayAIModels9f7d', "AI Models"), cover: '', about: '', apps: [] };
      agSeen = ag && ag.agents ? ag : null;
      // Live Connections (Shervin, 11 December): one list of every connection, whatever its app, the latest active first.
      // Each is live, so no column says so. One with something wrong (a sign-in to finish, a key refused, a reading that
      // failed) stands in a list of its own above, Connection Errors, which is not there when nothing is wrong.
      const why = agentRefused(at.get('refused') || ''), refused = why ? '<p class="agno" role="status">' + icon('circle-xmark') + '<span>' + why + '</span></p>' : '';
      // One whose app has no connector yet is not live: it is Initiating, in a list of its own between the two, there
      // only while something waits (Shervin, 11 December, 5:55 pm: "it would show the user that it is initiating").
      // Live Connections stand group by group (Shervin, 12 December, 2:38 pm): each group of connectors that has a
      // connection, in the order of the filter above, under its name in grey. The name is not a control of the list; pressing
      // it sets the filter above to that group, so its connectors can be browsed. Within a group, the latest active first.
      const list = (mine = []) => { const rows = [...mine.map(c => ({ at: pmsAt$(c), html: pmsCard(c, r), bad: pmsBad(c), wait: !c.reads, group: cnGroupOf('p:' + (c.pms ? c.pms.handle : '')) })), ...(agSeen ? agentRows(agSeen).map(x => ({ ...x, group: aiG.handle })) : [])].sort((x, y) => (new Date(y.at || 0) - new Date(x.at || 0)));
        const wrong = rows.filter(x => x.bad), waits = rows.filter(x => !x.bad && x.wait), live = rows.filter(x => !x.bad && !x.wait);
        return (wrong.length ? '<h2 class="sec cnxbadh" id="connectionerrors"><span>' + icon('circle-xmark') + Hx('SayConnectionErrors8wyc', "Connection Errors") + '</span><b>' + n(wrong.length) + '</b></h2><div class="pmscs cnx cnxbad">' + wrong.map(x => x.html).join('') + '</div>' : '')
          // the title, its number and the clock over the times are one line (Shervin, 11 December, 3:32 pm): the list has no line of column titles
          + (waits.length ? '<h2 class="sec cnxh cnxwaith" id="initiating"><span>' + pic('ConnectorRequests', 'clock') + Hx('SayInitiating', "Initiating") + '<b>' + n(waits.length) + '</b></span></h2><div class="pmscs cnx cnxwait">' + waits.map(x => x.html).join('') + '</div>' : '')
          + '<h2 class="sec cnxh" id="connections"><span>' + pic('PMSConnections', 'link') + Hx('SayLiveConnections6h2o', "Live Connections") + '<b>' + n(live.length) + '</b></span>' + pmsCfAllBtn(mine) + (live.length ? cnxClock() : '') + '</h2>'
          + (live.length ? cnByGroup(live) : rows.length ? '' : empty(Tx('SayNoConnectionsYet', "No connections yet"), Tx('SayChooseAConnectorAboveToAddYourFirstConnectio29sx', "Choose a connector above to add your first connection.")))
          + (agSeen ? agentAddress(agSeen) : ''); };
      // a member who may not connect the other apps yet: AI Models, which every member connects, and their connections
      const aiOnly = () => { cnSet(null, agSeen, aiG); ready = cnReady(fresh); return (agSeen ? cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>' : '') + refused + list(); };
      const about = '<p class="note dim">' + esc((word('PMSImporter') || {}).about || '') + '</p>';
      // which site this is: a connection belongs to the site it is made on, and what it imports is placed under that site's user
      const here = r && r.site ? '<p class="pmssite">' + coverIcon(r.site.cover, 'home') + '<span>' + Hx('SayYouAreOnAConnectionMadeHereBelongsToThisSite4i6c', "You are on {}. A connection made here belongs to this site for good, and imports for a project you choose when you make it. The connection is placed under three users: this site ({}), that project, and you ({}). Everything it brings in is placed under the connection alone. The members of the project read it too. Your connections are listed and managed from every site you sign in on; each stays with the site it was made on.", '<b>' + esc(r.site.name) + '</b>' + (r.site.host ? ' (' + esc(r.site.host) + ')' : ''), pmsAt(r.site), pmsAt(ME)) + '</span></p>' : '';
      // what the companies this member belongs to brought in through other members' connections: read here, nothing else
      const sharedCard = c => pmsCard(c, r, true);
      const shared = r && r.shared && r.shared.length ? '<h2 class="sec cnxh"><span>' + pic('PMSCompanyOf', 'user') + Hx('SayFromYourProjects', "From your projects") + '<b>' + n(r.shared.length) + '</b></span>' + cnxClock() + '</h2><div class="pmscs cnx">' + r.shared.map(sharedCard).join('') + '</div>' : '';
      if (r && r.ready) pmsSeen = r;
      if (!r || !r.ready) return appHead('PMSImporter') + about + aiOnly() + empty(Tx('SayNotReadyYet', "Not ready yet"), Tx('SayTheLedgerDoesNotHoldThisAppsListsYetTheyAreW34zs', "The ledger does not hold this app's lists yet. They are written when the server next starts."));
      if (!r.allowed) return appHead('PMSImporter') + about + aiOnly() + (shared || empty(Tx('SayForAdministratorsForNow5hhi', "For administrators, for now"), Tx('SayPMSImporterOpensToEveryMemberOnceItsFirstImp49cw', "PMS Importer opens to every member once its first imports are checked.")))
        + (shared ? '<p class="hint pad">' + Hx('SayConnectingAndImportingAreForAdministratorsFo9hsm', "Connecting and importing are for administrators for now. What your projects brought in is yours to read.") + '</p>' : '');
      pmsSeen = r;
      for (const c of r.connections) if (!c.run) pmsKept.delete(c.handle.toLowerCase());
      // back from signing in at an app's maker: what came of it is said once, and that connection's details stand open
      if (new URLSearchParams(location.search).has('signed')) history.replaceState(null, '', location.pathname);
      if (r.came && r.came.at !== pmsCame) { pmsCame = r.came.at; if (r.came.connection) pmsWide.add(String(r.came.connection).toLowerCase()); const say = r.came.say; if (say) setTimeout(() => toast(say), 50); }
      cnSet(r, agSeen, aiG);
      const shelfReady = cnReady(fresh || typing);
      ready = () => { shelfReady(); for (const c of r.connections) if (c.run && c.run.how !== 'sync') pmsReport(c.handle); const oq = new URLSearchParams(location.search), d = $('dlg'); if (oq.has('occupancy') && !pmsOccAuto && r.connections.some(c => c.perf) && !(d && d.open)) { pmsOccAuto = true; pmsOccOpen({ tag: oq.get('occupancy') || '', syncing: oq.get('syncing') !== '0' }); }
        if (oq.get('add') && pmsAdded !== oq.get('add') && !(d && d.open)) { pmsAdded = oq.get('add'); const b = document.createElement('button'); b.dataset.pmsopen = pmsAdded; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); } };      // ?add=Stripe opens that app's window once (Genie Billing sends an administrator here)
      // Every connector on one shelf, as the apps are (Shervin, 11 December): mixed together whatever their group, a filter
      // that opens on All Connectors, a box to find one by its name, and a page at a time. Pressing one opens its window.
      const reads = r.pmss.filter(p => p.reads).map(p => p.name), waits = r.pmss.filter(p => p.connectable && !p.reads).length, later = r.pmss.filter(p => !p.connectable).length;
      return appHead('PMSImporter') + about
        + cnBar() + '<div id="cnshelf">' + cnShelf() + '</div>'
        + '<p class="hint pad">' + Hx('SayChooseAConnectorToAddAConnectionFromThenOnIt78sq', "Choose a connector to add a connection: from then on it stays in sync by itself. Add as many connections as you like, of the same connector or of another.")
          + (reads.length ? ' ' + Hx('SayReadFromToday8ndv', "Read from today: {}.", esc(reads.join(', '))) : '') + (waits ? ' ' + Hx('SayMoreCanBeRequestedTheFirstRequestForOneSends9zdn', "{} more can be requested: the first request for one sends it to an administrator to have its connector built.", n(waits)) : '')
          + (later === 1 ? ' ' + Hx('SayOneIsListedAndCannotBeConnectedYet0qui', "One is listed and cannot be connected yet.") : later ? ' ' + Hx('SayAreListedAndCannotBeConnectedYet6dfa', "{} are listed and cannot be connected yet.", n(later)) : '') + '</p>'
        + refused + list(r.connections)
        + shared
        + here
        + '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayWhatYouEnterIsKeptOnTheLedgerAsPrivateValues9mry', "What you enter is kept on the ledger as private values, after it is tried with the app where Mench can ask it. A key, a secret, a token or a password is never shown again, here or anywhere. A connection reads and changes only what you gave it, and removing it keeps what it brought in.") + '</p>';
    },
    // restored (8 December): these views were lost by mistake in 8557d94
    // The apps that read what the ledger already holds (built 7 December): one table each, read live, with the app's own
    // name and description. One is left (Shervin, 13 December 2026: Duplicate Posts, Icon Search and Tree Lister are removed):
    // the users that share a name, an email or a phone number, hidden from the App Store.
    async userdupes(arg) { return reportPage('SourceDuplicates', arg); },
    // Messages: direct and group chats. A chat is the posts limited with ;@ to the same members; a message is one of them,
    // read by its members alone. /messages lists the chats; /messages/Ana+Bo is the chat with @Ana and @Bo.
    async messages(arg) {
      document.title = W('Messages') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      // two columns, as Tasks: every conversation on the left, the open one beside it (on a phone, one or the other). Opening
      // another conversation draws only the right column again (msgOpen): the list stays as it is, where it is.
      const key = arg ? decodeURIComponent(arg) : '', at = key ? chatHref(key) : '';
      if (!String(drawnPage || '').startsWith('messages/')) { chatAfresh(); msgSide.sig = ''; }      // arriving: pending, every source, newest first
      // what the member's connections brought in is asked for too (Shervin, 9 December): one inbox for every source
      const [list, box, main] = await Promise.all([get('/api/messages'), get(inboxUrl()).catch(() => null), key ? threadOf(key) : Promise.resolve('')]);
      msgSide.at = at; msgSide.main = main || msgNone();
      ready = (was => () => { if (was) was(); msgSide.shown = msgSide.main; sideWatch(); })(ready);
      return appHead('Messages', (box && (box.sources || []).some(x => x.lines === 'twilio') ? '<button type="button" class="btn small line" data-innewtext>' + pic('PMSNewThread', 'comment') + '<span>' + esc(W('PMSNewThread')) + '</span></button>' : '') + '<button type="button" class="btn small" data-chatnew>New message</button>')
        + '<div class="mcols' + (key ? ' open' : '') + (fold2('messages') ? ' f2' : '') + '"' + sideStyle('messages') + '>' + sideGrip('messages') + '<nav class="mside" aria-label="' + Hx('SayYourConversations', "Your conversations") + '">' + fold2Btn('messages') + chatList(list, at, box) + '</nav><section class="mmain">'
        + msgSide.main + '</section></div>';
    },
    async ledger(id) { return /^\d{1,18}$/.test(id || '') ? chainPage(id) : ledgerPage(); },

    // The apps, as a shelf of them: an icon and a name each, six to a row where there is room. What an app is called by
    // (@handle) and what it does show when the pointer rests on it, as for any user. A press opens it; an app that
    // works on a post or a user asks for that first.
    async apps() {
      const r = await get('/api/apps');
      const GROUP = [['live', Tx('SayLive', "Live"), Tx('SayWorkingHereNow25wt', "Working here now.")], ['ready', Tx('SayReadyToBuild', "Ready to build"), Tx('SayTheyReadWhatTheLedgerAlreadyHolds5jv4', "They read what the ledger already holds.")], ['waiting', Tx('SayWaiting', "Waiting"), Tx('SayEachOneNamesThePieceItWaitsFor15g5', "Each one names the piece it waits for.")], ['retire', Tx('SayToRetire', "To retire"), Tx('SayReplacedByHowThisPlatformWorks9e3u', "Replaced by how this platform works.")]];
      appShelf = new Map(r.apps.map(x => [x.handle.toLowerCase(), x]));
      const tile = x => { const can = !!(x.href || x.open), tag = can ? 'a' : 'div', flags = [x.power ? 'Needs ' + x.power : '', x.scheduled ? 'Runs on a schedule' : '', x.hidden ? 'Hidden' : ''].filter(Boolean).join(' · ');
        return '<' + tag + ' class="app' + (can ? '' : ' off') + '"' + (can ? ' href="' + esc(x.href || '/@' + x.handle) + '"' : ' tabindex="0"') + ' data-glance="@' + esc(x.handle) + '" data-appq="' + esc([x.name, x.handle, x.about || x.bio || ''].join(' ').toLowerCase()) + '"' + (x.open && (x.inputs || !x.href) ? ' data-appin="' + esc(x.handle) + '"' : '')
          + (r.admin && (x.note || flags) ? ' title="' + esc([x.note, flags].filter(Boolean).join(' · ')) + '"' : '') + '><span class="appic">' + (coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name })) + '</span><b>' + esc(x.name) + '</b>' + '</' + tag + '>'; };
      document.title = W('apps') + ' | ' + SITE.name;
      // the featured apps first, in the order @FeaturedApps lists them, then the rest. Leaving is an app for a member only.
      // A hidden app is on no shelf, an administrator's included (Shervin, 13 December 2026: "make them a hidden app so they're not shown in the app store"). It is still an app: it opens at its address, and the ledger lists it under @HiddenApp.
      const usable = x => x.status === 'live' && (x.href || x.open), apps = r.apps.filter(x => !x.hidden && (ME || x.handle.toLowerCase() !== String(H('logout')).toLowerCase()));
      const top = apps.filter(x => x.featured && usable(x)).sort((a, b) => a.featured - b.featured), rest = apps.filter(x => !top.includes(x));
      const shelfOf = list => '<div class="shelf">' + list.map(tile).join('') + '</div>';
      // a search box at the top, ready to type in when the page opens: the apps below narrow as it is typed (Shervin, 8 December)
      const fresh = !$('appq'); if (fresh) appsQuery = '';      // a page drawn again as the ledger moves keeps what was typed; arriving starts empty
      ready = (was => () => { if (was) was(); const b = $('appq'); if (!b) return; b.value = appsQuery; appsFilter(); if (fresh || document.activeElement === document.body) b.focus({ preventScroll: true }); })(ready);
      if (appsOpen) { const want = appShelf.get(String(H(appsOpen)).toLowerCase()); appsOpen = '';      // its address had nothing to open on: the page is the Apps page, asking for it
        if (want && want.open) ready = (was => () => { if (was) was(); history.replaceState(null, '', urlOf('apps')); if (want.inputs) appAsk(want); else appEnter(want); })(ready); }
      return appHead('apps') + '<div class="appqbox"><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + Hx('SaySearchApps', "Search apps") + '" aria-label="' + Hx('SaySearchApps', "Search apps") + '" autocomplete="off" spellcheck="false" enterkeyhint="go"></label><p class="appnone dim" id="appnone" hidden>' + Hx('SayNoAppIsCalledThat381n', "No app is called that.") + '</p></div>'
        + (r.admin ? '<div class="sample">' + icon('lock') + ' ' + Hx('SayMembersSeeTheLiveAppsOnlyYouSeeAllThatAreNot5iob', "Members see the live apps only. You see all {} that are not hidden, and where each one stands. The {} hidden apps are listed under {}.", apps.length, r.apps.length - apps.length, '<a class=\"u\" href=\"/@' + esc(H('HiddenApp')) + '\">@' + esc(H('HiddenApp')) + '</a>') + '</div>' : '')
        + (top.length ? '<h2 class="sec"><span>' + esc(W('FeaturedApps')) + '</span><b>' + top.length + '</b></h2>' + shelfOf(top) + (r.admin || !rest.length ? '' : '<h2 class="sec"><span>' + Hx('SayMoreApps', "More apps") + '</span><b>' + rest.length + '</b></h2>') : '')
        + GROUP.map(([k, title, line]) => { const list = rest.filter(x => x.status === k); return !list.length ? '' : (r.admin ? '<h2 class="sec"><span>' + title + '</span><b>' + list.length + '</b></h2><p class="hint pad">' + line + '</p>' : '') + '<div class="shelf">' + list.map(tile).join('') + '</div>'; }).join('')
        + (r.apps.length ? '' : empty(Tx('SayNoAppsYet', "No apps yet"), Tx('SayAppsWillBeListedHereAsTheyOpen1pvy', "Apps will be listed here as they open.")));
    },
    // First steps (Shervin, 8 December): what a new member can do first, each ticked once it is done, read from the ledger
    /* Loops (Shervin, 9 December): the posts that run again and again. A member's own loops (every loop, for an
       administrator), each with when it runs, when next, who it asks, and the log of its last runs. A new loop is a post
       like any other, begun here with its @Loops line in place. */
    /* Test Cases (Shervin, 9 December): everything that has to hold for the site and its chain to work, checked as the page
       opens. The groups and the cases are users on the ledger, each shown under its own name and picture: the cases of
       Pages, The API and Sites are the ledger's own apps, endpoints and sites. Who reads the cases is the ledger's to say
       (the app sits under a superpower); everyone else is told how many pass. */
    async testcases() {
      document.title = W('TestCases') + ' | ' + SITE.name;
      const fresh = tcFresh; tcFresh = false;
      const r = await get('/api/testcases' + (fresh ? '?fresh=1' : '')).catch(() => null);
      if (!r || !r.ok) return appHead('TestCases') + empty(Tx('SayTheTestCasesCouldNotBeRun', "The test cases could not be run"), 'Try again in a moment.');
      if (r.never) return appHead('TestCases') + '<div class="tcs"><p class="hint">' + icon('lock') + ' ' + Hx('SayNotCheckedSinceTheServerStartedTheCasesAreCh9fe9', "Not checked since the server started. The cases are checked when an administrator opens this page.") + '</p></div>';
      tcKept = r;
      const whole = !r.failed, sum = '<div class="tcsum' + (whole ? ' ok' : ' bad') + '"><b>' + (whole ? '100' : esc(String(r.healthy))) + '%</b><div><span>' + (whole ? Hx('SayEveryOneOfTheTestCasesPasses8hbz', "Every one of the {} test cases passes.", n(r.total)) : r.failed === 1 ? Hx('Say1OfTestCasesDoesNotPass9tp4', "1 of {} test cases does not pass.", n(r.total)) : Hx('SayOfTestCasesDoNotPass03mo', "{} of {} test cases do not pass.", n(r.failed), n(r.total)))
        + '</span><small>' + Hx('SayCheckedNothingWasWrittenAndNothingWasSent2ucf', "Checked {}. Nothing was written, and nothing was sent.", '' + pmsAgo(r.at) + (r.took ? ' ' + Hx('SayInSeconds1vc9', "in {} seconds", (esc((r.took / 1000).toFixed(1)))) : ''))
        + (r.twice ? ' ' + (r.twice === 1 ? Hx('Say1CasePassedWhenItWasAskedASecondTimeByItself0n8w', "1 case passed when it was asked a second time, by itself: it says what it found the first time.") : Hx('SayCasesPassedWhenTheyWereAskedASecondTimeByThe2c38', "{} cases passed when they were asked a second time, by themselves: each says what it found the first time.", n(r.twice))) : '') + '</small></div></div>';
      if (r.locked) return appHead('TestCases') + '<div class="tcs">' + sum + '<div class="tcgs">' + r.groups.map(g => '<div class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.passed + g.failed) + '</b></h2></div>').join('') + '</div>'
        + '<p class="hint">' + icon('lock') + ' ' + Hx('SayTheCasesAndWhatEachOneFoundAreReadByAdminist8xuk', "The cases, and what each one found, are read by administrators.") + '</p></div>';
      const row = c => '<li class="tcc' + (c.ok ? '' : ' bad') + '"><span class="tck">' + icon(c.ok ? 'circle-check' : 'circle-xmark') + '</span><span class="tcn">' + coverIcon(c.cover, '') + '<a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '" title="' + esc(c.about || '') + '">' + esc(c.name) + '</a></span>'
        + '<span class="tcw">' + esc(c.says) + '</span></li>';
      const group = g => '<section class="tcg"><h2><span>' + coverIcon(g.cover, 'list-check') + '<a href="/@' + esc(g.handle) + '" data-glance="@' + esc(g.handle) + '">' + esc(g.name) + '</a></span><b class="' + (g.failed ? 'bad' : 'ok') + '">' + n(g.passed) + ' / ' + n(g.cases.length) + '</b></h2>'
        + (g.about ? '<p class="dim tca">' + esc(g.about) + '</p>' : '') + '<ul>' + [...g.cases.filter(c => !c.ok), ...g.cases.filter(c => c.ok)].map(row).join('') + '</ul></section>';
      return appHead('TestCases') + '<div class="tcs">' + sum
        + '<p class="tcb"><button type="button" class="btn small" data-tcagain>' + pic('TestRunAgain', 'redo') + '<span>' + esc(W('TestRunAgain')) + '</span></button>'
        + (r.failed ? '<button type="button" class="btn small line" data-tccopy>' + pic('TestCopyFailures', 'copy') + '<span>' + esc(W('TestCopyFailures')) + '</span></button>' : '') + '</p>'
        + r.groups.map(group).join('') + '</div>';
    },
    async loops() {
      document.title = W('Loops') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const r = await get('/api/loops'), h = H('Loops') || 'Loops';
      loopsNow = { app: r.app, open: {}, asked: loopsNow.asked };
      const asked = new URLSearchParams(location.search).get('loop'); if (asked) loopWide.add(asked.replace(/^#/, '').toLowerCase());      // /loops?loop=… opens that one
      const paused = r.loops.filter(l => l.paused).length;
      // One line a loop (Shervin, 11 December, 5:45 pm), as Live Connections are: what its last run came to, its name and
      // when it runs, when it runs next and when it last ran. Its line opens on its views, what it asks, and what can be done with it.
      const one = l => {
        const key = l.hashtag.toLowerCase(), open = loopWide.has(key), last = l.views[0], st = last ? last.state : 'never', tag = esc(l.hashtag);
        const lastSaid = !last ? Tx('SayItHasNotRunYet', "It has not run yet") : Tx('SayLastRun63t5', "Last run {}", agoWords(last.at)) + ' · ' + new Date(last.at).toLocaleString() + ': ' + (st === 'none' && !last.said ? Tx('SayNothingToAddOrChange3v3k', "nothing to add or change") : st === 'trouble' ? Tx('SayNotDone8zc0', "not done: {}", last.said) : st === 'open' ? Tx('SayUnderWay6dc1', "under way: {}", last.said) : last.said);
        const dotSaid = st === 'found' ? Tx('SayItsLastRunAddedOrChangedSomething', "Its last run added or changed something") : st === 'trouble' ? Tx('SayItsLastRunWasNotDone', "Its last run was not done") : st === 'open' ? Tx('SayItsLastRunIsUnderWay', "Its last run is under way") : st === 'none' ? Tx('SayItsLastRunFoundNothingToAddOrChange', "Its last run found nothing to add or change") : Tx('SayItHasNotRunYet', "It has not run yet");
        const next = !l.ok ? '<span class="lpnext bad" title="' + esc(Tx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run")) + '">' + Hx('SayNotSet', "Not set") + '</span>'
          : l.paused ? '<span class="lpnext paused" title="' + esc(Tx('SayPausedBy6sxo', "Paused {} by @{}", loopWhen(l.paused.at), l.paused.by)) + '">' + icon('pause') + '<span>' + Hx('SayPaused', "Paused") + '</span></span>'
          : l.next ? '<span class="lpnext" tabindex="0" title="' + esc(Tx('SayNextRun5qa7', "Next run {}", loopWhen(l.next))) + '">' + Hx('SayIn2tg4', "in {}", esc(loopUntil(l.next))) + '</span>' : '<span class="lpnext dim">–</span>';
        // who is asked, and how often, each in a column of its own and said shortly (Shervin, 12 December, 2:34 pm)
        const agents = l.asks || [], agentSaid = agents.map(a => a.name).join(', ');
        const agent = agents.length ? '<span class="lpag" title="' + esc(agentSaid) + '">' + coverIcon(agents[0].cover, 'robot') + '<span>' + esc(agents[0].name) + (agents.length > 1 ? ' +' + (agents.length - 1) : '') + '</span></span>' : '<span class="lpag dim" title="' + esc(Tx('SayItNamesNoAgentSoNobodyIsAsked734r', "It names no agent, so nobody is asked")) + '">–</span>';
        // Two lines (Shervin, 14 December 2026, 2:18 am): the whole title across the row; under it, in gray, the agent the loop
        // references, when it last ran (an arrow back) and when it runs next (an arrow on). How often it runs is in the opened loop.
        const lastAt = last ? ago(last.at) || Tx('SayNow3bn6', "now") : Tx('SayNotYet2nm1', "not yet");
        // its writer edits it, as any post of theirs; an administrator may too. On the gray line too, after when it runs next:
        // Edit opens the post in the writing window (Shervin, 15 December 2026, 8:08 am)
        const edit = !l.limited && (l.mine || ME.admin);
        const line = '<div class="lpl lp2"><span class="lpdot ' + st + '" role="img" title="' + esc(dotSaid) + '" aria-label="' + esc(dotSaid) + '"></span>'
            + '<a class="lpt" href="/' + tag + '">' + (l.limited ? icon('lock') + '<span>#' + tag + '</span>' : '<span>' + esc(l.title || '#' + l.hashtag) + '</span>') + '</a>'
            + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-loopwide="' + tag + '" aria-expanded="' + open + '" title="' + esc(Tx('SayDetails', "Details")) + '" aria-label="' + esc(Tx('SayDetails', "Details")) + '">' + icon('chevron-down') + '</button></span>'
            + '<span class="lpm">' + agent
              + '<span class="lpwhen" tabindex="0" title="' + esc(lastSaid) + '" aria-label="' + esc(lastSaid) + '">' + icon('arrow-left') + '<span>' + esc(lastAt) + '</span></span>'
              + next.replace('<span class="lpnext', '<span class="lpnext lpgo').replace(/^(<span[^>]*>)/, '$1' + icon('arrow-right'))
              + (edit ? '<button type="button" class="lpedit" data-loopedit="' + tag + '" title="' + esc(Tx('SayEditLoop', "Edit loop")) + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEdit', "Edit") + '</span></button>' : '')
              + (l.mine ? '' : '<span class="lps">@' + esc(l.author.handle) + '</span>') + '</span></div>';
        const details = '<div class="lpd"' + (open ? '' : ' hidden') + '>'
          + '<p class="lwhen"><code>' + esc(l.cron) + '</code>' + (l.ok ? (l.says ? '<span>' + esc(l.says) + '</span>' : '') + (l.ok ? '<span class="dim">' + esc(loopOften(l)) + '</span>' : '')
              + (l.paused ? '<span class="lpaused">' + icon('pause') + '<span>' + Hx('SayPausedByItDoesNotRunUntilItIsResumed65uz', "Paused {} by {}: it does not run until it is resumed", esc(loopWhen(l.paused.at)), '<a href="/@' + esc(l.paused.by) + '">@' + esc(l.paused.by) + '</a>') + '</span></span>'
                : l.next ? '<span class="dim">' + Hx('SayNext6klq', "Next: {}", esc(loopWhen(l.next))) + '</span>' : '<span class="dim">' + Hx('SayItHasNoNextTime', "It has no next time") + '</span>')
            : '<span class="bad">' + Hx('SayTheseAreNotFiveCronFieldsSoItDoesNotRun4z52', "These are not five cron fields, so it does not run") + '</span>')
            + (l.mine ? '' : '<a class="lby" href="/@' + esc(l.author.handle) + '">' + Hx('SayBy0l3o', "by {}", '@' + esc(l.author.handle)) + '</a>') + '</p>'
          + '<p class="lasks">' + (l.asks.length ? l.asks.map(a => '<a class="lask" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></a>').join('') : '<span class="dim">' + Hx('SayItReferencesNoAIAppSoARunAsksNobody1gv1', "It references no AI app, so a run asks nobody.") + '</span>') + '</p>'
          + '<section class="lviews" data-lviews>' + loopViewsHTML(l, '', l.views, l.more, l.count) + '</section>'
          + '<div class="lbtns">' + (edit ? '<button type="button" class="btn small" data-loopedit="' + tag + '">' + pic('IdeaEditor', 'feather') + '<span>' + Hx('SayEditLoop', "Edit loop") + '</span></button>' : '')
          + (l.ok ? '<button type="button" class="btn small line" data-looprun="' + tag + '">' + pic('RunLoopNow', 'play') + '<span>' + esc(W('RunLoopNow')) + '</span></button>' : '')
          + (l.ok ? l.paused ? '<button type="button" class="btn small line" data-loopgo="' + tag + '">' + pic('ResumeLoop', 'play') + '<span>' + esc(W('ResumeLoop')) + '</span></button>'
              : '<button type="button" class="btn small line" data-looppause="' + tag + '">' + pic('PauseLoop', 'pause') + '<span>' + esc(W('PauseLoop')) + '</span></button>' : '')
          + '<a class="btn small line" href="/' + tag + '">' + Hx('SayOpenThePostAndItsAnswers', "Open the post and its answers") + '</a></div></div>';
        return '<article class="loop' + (open ? ' open' : '') + (l.ok ? '' : ' bad') + (l.paused ? ' paused' : '') + '" data-loop="' + tag + '">' + line + details + '</article>';
      };
      return appHead('Loops') + '<div class="loops"><p class="say">' + esc((word('Loops') || {}).about || '') + '</p>'
        + '<p class="say lhow">' + Hx('SayEveryRunLeavesAViewOnItsLoopWrittenByWhoStar3poa', "Every run leaves a view on its loop, written by who started it: {} when its time came, or the member who ran it by hand. A blank view looked and found nothing to add or change. A view with words says what it added or changed.", '<b>' + esc(r.app ? r.app.name : W('Loops')) + '</b>') + '</p>'
        + '<p class="ltop"><button type="button" class="btn" data-loopnew>' + pic('NewLoop', 'plus') + '<span>' + esc(W('NewLoop')) + '</span></button></p>'
        + (r.loops.length ? '<div class="lph"><span class="lphn">' + pic('Loops', 'redo') + '<span>' + (r.loops.length === 1 ? Hx('Say1Loop61ru', "1 loop") : Hx('SayLoops0o5x', "{} loops", n(r.loops.length))) + '</span>' + (paused ? '<small class="dim">' + Hx('SayPaused3i1f', "{} paused", n(paused)) + '</small>' : '') + '</span>'
            + '</div>'
            + '<div class="lps0">' + r.loops.map(one).join('') + '</div>'
          : '<div class="empty"><b>' + Hx('SayNoLoopsYet', "No loops yet") + '</b>' + Hx('SayStartOneAPostWithALineSuchAsAndTheAIAppsToAs0u83', "Start one: a post with a line such as {} and the AI apps to ask.", '<code>@' + esc(h) + ' 0 9 * * *</code>') + '</div>') + '</div>';
    },
    /* Background View (Shervin, 12 December 2026): what the server does by itself, for administrators: every background
       job with how it stands, and the server's own state above them. See bgHTML. */
    async backgroundview() {
      document.title = W('BackgroundView') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const r = await get('/api/background').catch(() => null);
      if (!r || !r.ok) return appHead('BackgroundView') + empty(Tx('SayTheBackgroundJobsCouldNotBeRead', "The background jobs could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
      if (r.locked) return appHead('BackgroundView') + '<div class="loops bgv"><p class="say">' + esc((r.app && r.app.about) || (word('BackgroundView') || {}).about || '') + '</p><p class="hint">' + icon('lock') + ' ' + Hx('SayBackgroundJobsAreReadAndManagedByAdministrat4ll0', "Background jobs are read and managed by administrators.") + '</p></div>';
      const asked = new URLSearchParams(location.search).get('job'); if (asked) bgWide.add(asked.replace(/^@/, '').toLowerCase());      // /backgroundview?job=… opens that one
      ready = () => { live = setInterval(bgTick, 15000); };
      return appHead('BackgroundView') + '<div class="loops bgv" id="bgv">' + bgHTML(r) + '</div>';
    },
    async firststeps() {
      document.title = W('FirstSteps') + ' | ' + SITE.name;
      if (!ME) return signInFirst();
      const r = await get('/api/firststeps'), s = firstSay(r.done);
      const step = (i, body) => '<section class="fstep' + (s.all[i] ? ' ok' : '') + '" data-fstep="' + i + '"><h2>' + checkMark(s.all[i]) + '<span>' + esc(s.steps[i][0]) + '</span></h2><p class="dim fline">' + esc(s.steps[i][1]) + '</p>' + body + '</section>';
      const person = u => '<div class="frow"><a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '<span><b>' + esc(u.name || u.handle) + '</b><small>@' + esc(u.handle) + '</small></span></a>'
        + '<button type="button" class="btn small" data-act="follow" data-user="' + esc(u.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button></div>';
      const app = a => '<div class="frow"><a href="/@' + esc(a.handle) + '">' + avatar(a) + '<span><b>' + esc(a.name) + '</b><small>@' + esc(a.handle) + '</small></span></a>'
        + (a.following ? '<button type="button" class="btn small" data-aiopen="' + esc(a.handle) + '">' + Hx('SayConnect', "Connect") + '</button>' : '<button type="button" class="btn small" data-act="follow" data-ai data-user="' + esc(a.handle) + '" aria-pressed="false">' + esc(W('Follow')) + '</button>') + '</div>';
      return appHead('FirstSteps') + '<div class="fsteps"><p class="fsay">' + esc(s.say) + '</p>'
        + step(0, '<div class="fgrid">' + r.people.map(person).join('') + '</div><p><a class="at" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>')
        + step(1, r.tags.length ? '<div class="ftags">' + r.tags.map(t => '<span class="ftag"><a class="tag" href="/' + esc(t.hashtag) + '">#' + esc(t.hashtag) + '</a>' + tagFollowBtn(t.hashtag, t.on, 0) + '</span>').join('') + '</div>' : '<p class="dim">' + Hx('SayOpenAnyPostAndPressFollowAtItsTop2x7b', "Open any post and press Follow at its top.") + '</p>')
        + step(2, '<div class="fgrid">' + r.apps.map(app).join('') + '</div>')
        + step(3, '<p><button type="button" class="btn small line" data-editme="' + esc(ME.handle) + '">' + pic('EditProfile', 'feather') + '<span>' + esc(W('EditProfile')) + '</span></button></p>')
        + step(4, '<p><button type="button" class="btn small" data-compose>' + pic('NewIdea', 'feather') + '<span>' + esc(W('NewIdea')) + '</span></button></p>')
        + '<p class="fend"><a class="btn' + (s.left ? ' line' : '') + '" href="' + urlOf('feed') + '">' + (s.left ? Hx('SaySkipToTheFeed', "Skip to the feed") : Hx('SayOpenTheFeed', "Open the feed")) + '</a></p></div>';
    },
    async doc(tag) {
      const t = tag ? await get('/api/tree/' + encodeURIComponent(tag)) : null;
      if (!t) return head(W('doc'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (t.posts[0] && t.posts[0].closed) return head(W('doc'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayIsLimited6huj', "#{} is limited", esc(t.root)) + '</b>' + Hx('SayItsAuthorOpenedItOnlyToCertainPeople8ojo', "Its author opened it only to certain people.") + '</div>';
      document.title = ((t.posts[0] || {}).title || '#' + t.root) + ' | ' + SITE.name;
      return head(W('doc'), true, '<a class="btn line small" href="/' + esc(t.root) + '">#' + esc(t.root) + '</a>') + '<div class="doc">' + t.posts.map(p => {
        if (p.closed) return '<p class="hint">' + icon('lock') + ' ' + Hx('SayIsLimited05yz', "#{} is limited.", esc(p.hashtag)) + '</p>';
        const body = rich(p.text, p.known, p.files), h = 'h' + Math.min(p.depth + 2, 5);
        return '<section class="d' + Math.min(p.depth, 3) + '"><' + h + '><a href="/' + esc(p.hashtag) + '">' + esc(p.title || '#' + p.hashtag) + '</a></' + h + '><div class="text">' + body.html + '</div>' + mediaOf(p, body.media) + '</section>';
      }).join('') + '<p class="hint">' + n(t.count) + (t.count === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) + (t.more ? Hx('SayAndTheSequenceGoesOnBeyondWhatIsShownHere31ym', ", and the sequence goes on beyond what is shown here") : '') + '.</p></div>';
    },
    async sheet(tag) {
      const s = tag ? await get('/api/sheet/' + encodeURIComponent(tag)) : null;
      if (!s || s.locked) sheet.data = null;
      if (!s) return head(W('sheet'), true) + empty(Tx('SayDoesNotExist966y', "#{} does not exist", (tag || '')), Tx('SayTheHashtagMayHaveBeenRenamedOrRemoved8rf5', "The hashtag may have been renamed or removed."));
      if (s.locked) return head(W('sheet'), true) + '<div class="empty">' + icon('lock') + '<b>' + Hx('SayASheetIsForThePostsAuthor44x7', "A sheet is for the post's author") + '</b>' + (ME ? Hx('SayItListsTheMembersOfAPostWithWhatEachOfThemAn8edq', "It lists the members of a post with what each of them answered, so only its author and administrators may open it.") : Hx('SaySignInAsTheAuthorOfThisPostToOpenIt46yx', "Sign in as the author of this post to open it.") + '<br><br><a class="btn" href="' + urlOf('login') + '">' + Hx('SaySignIn', "Sign in") + '</a>') + '</div>';
      if (sheet.tag !== s.hashtag) { sheet.by = ''; sheet.down = false; sheet.full = false; }       // another post's sheet starts in the order of arrival
      sheet.data = s; sheet.tag = s.hashtag;
      if (sheet.by && sheet.by !== 'name' && !s.columns.some(c => c.key === sheet.by)) sheet.by = '';
      document.title = W('sheet') + ': ' + s.title + ' | ' + SITE.name;
      const h = s.hidden, notes = [
        s.capped ? 'Only the latest ' + n(s.count) + ' members are listed.' : '',
        h.users ? n(h.users) + (h.users === 1 ? ' column that is' : ' columns that are') + ' members\' own details ' + (h.users === 1 ? 'is' : 'are') + ' shown to administrators only.' : '',
        h.posts ? n(h.posts) + (h.posts === 1 ? ' column is a post by someone else with nothing in it that is yours to see.' : ' columns are posts by someone else with nothing in them that is yours to see.') : '',
        h.apps ? 'The ' + (h.apps === 1 ? 'column for an app is' : n(h.apps) + ' columns for apps are') + ' left out until that app is rebuilt.' : '',
        h.more ? n(h.more) + ' more columns do not fit and are left out.' : ''].filter(Boolean);
      return head(W('sheet'), true, '<a class="btn line small" href="/' + esc(s.hashtag) + '">#' + esc(s.hashtag) + '</a>')
        + '<div class="sheethead"><h2><a href="/' + esc(s.hashtag) + '">' + esc(s.title) + '</a></h2><p>' + ruleOf(s) + '</p>'
        + '<p class="dim">' + icon('lock') + ' ' + (s.admin ? Hx('SayOnlyAdministratorsCanOpenThisSheet2h01', "Only administrators{} can open this sheet.", (s.mine ? ' ' + Hx('SayAndYouAsItsAuthor8axz', "and you, as its author,") : ' ' + Hx('SayAndThePostsAuthor6u5g', "and the post's author"))) : Hx('SayOnlyYouAsItsAuthorAndAdministratorsCanOpenTh91cw', "Only you, as its author, and administrators can open this sheet."))
        + (s.pinned.length ? ' ' + Hx('SayColumnsComeFrom03vx', "Columns come from {}.", (s.pinned.map(x => '<a class="at" href="/' + esc(x) + '">' + esc(x) + '</a>').join(', '))) : s.columns.length ? ' ' + Hx('SayColumnsAreThePostsItLeadsToAndTheUsersItMent3m1o', "Columns are the posts it leads to and the users it mentions.") : '') + '</p>'
        + notes.map(x => '<p class="dim">' + esc(x) + '</p>').join('')
        + (s.columns.some(c => c.kind === 'post') || s.rows.some(r => Object.values(r.c).some(c => c !== 1 && c.t)) ? '<button type="button" class="btn line small" data-full aria-pressed="' + sheet.full + '">' + (sheet.full ? Hx('SayShortenAnswers', "Shorten answers") : Hx('SayShowWholeAnswers', "Show whole answers")) + '</button>' : '') + '</div>'
        + (s.count ? sheetTable(s) : empty(Tx('SayNobodyYet', "Nobody yet"), s.rule.length ? Tx('SayNoMemberFitsWhatThisPostAsksFor10cy', "No member fits what this post asks for.") : Tx('SayNobodyHasGoneThroughThisPostYet2uhk', "Nobody has gone through this post yet.")));
    },
    async stats() {
      const s = await get('/api/stats');
      ready = () => { live = setInterval(tick, s.every || 8000); };      // how often is the ledger's to say (@PlatformDefault lists it for @stats)
      return statsPage(s);
    },
    async about() {
      const [a, forest] = await Promise.all([get('/api/about'), get('/api/forest').catch(() => null)]);
      document.title = Tx('SayAbout6yr0', "About | {}", SITE.name);
      aboutShape = shapeOfAbout(a);
      aboutForest = forest && forest.roots && forest.roots.length ? forest : null;
      ready = () => { watchParts(); live = setInterval(aboutTick, 5000); if (aboutForest && $('abtree')) groveStart(aboutForest, $('abtree'), aboutGrove); };
      return aboutHtml(a);
    },
    async login() {
      // an invite link (Shervin, 8 December): ?invite=handle is kept through the sign-up, so whoever joins is linked to who invited them
      { const inv = new URLSearchParams(location.search).get('invite') || ''; if (/^[A-Za-z0-9]{1,55}$/.test(inv)) { try { sessionStorage.setItem('mench.invite', inv); } catch (e) { /* kept in the address only */ } } }
      // said here and nowhere else, and not on Mench's own site, which has no need to say what it runs on
      const powered = SITE.home ? '' : '<p class="powered">' + Hx('SayPoweredByMenchComOpenSource87l9', "Powered by {}mench.com{} · {}open source{}", '<a href="https://mench.com" target="_blank" rel="noopener">', '</a>', '<a href="https://github.com/askmench/webapp" target="_blank" rel="noopener">', '</a>') + '</p>';
      document.title = W('login') + ' | ' + SITE.name;
      if (ME && onward()) { const next = onward(); if (passing(next)) { location.replace(next); return appHead('login') + empty(Tx('SayOneMoment', "One moment"), Tx('SayTakingYouOn3kds', "Taking you on.")); } history.replaceState(null, '', next); render(); return ''; }      // already signed in, and on the way somewhere
      if (ME) return appHead('login') + '<div class="empty">' + avatar(ME, 'l') + '<b style="margin-top:12px">' + esc(ME.name || ME.handle) + '</b>@' + esc(ME.handle) + '<br><br><a class="btn" href="/@' + esc(ME.handle) + '">@' + esc(ME.handle) + '</a> ' + leave() + '</div>' + powered;
      // One box for members and for someone new alike: an address, a code sent to it, and no password. A member is signed in;
      // someone new is asked for the rest of their profile, and the account is made from that. The fields are named as the ledger names them.
      const app = bound(), why = app === null ? '' : '<p class="why" role="status">' + (app ? pic(app, 'lock') : icon('lock')) + '<span>' + (app ? Hx('SayIsForMembersSignInAndYouGoStraightToIt3rz2', "{} is for members. Sign in and you go straight to it.", '<b>' + (esc(W(app))) + '</b>') : Hx('SaySignInAndYouGoStraightBackToWhereYouWere01kw', "Sign in and you go straight back to where you were.")) + '</span></p>';
      // On its own, with no menu around it (Shervin, 8 December): one box, one button, and the next step where the eye is.
      ready = () => { const c = $('contact'); if (c && !c.value) c.focus(); };
      return '<div class="lonely"><form class="signin solo" data-signin novalidate>' + avatar({ cover: SITE.logo, name: SITE.name }, 'l') + '<h1>' + esc(SITE.name) + '</h1>' + why
        + (inviteNow() ? '<p class="invby" role="status">' + icon('user') + '<span>' + Hx('SayInvitedYouJoinAndYouFollowEachOtherFromTheSt6ast', "{} invited you. Join, and you follow each other from the start.", '<b>@' + (esc(inviteNow())) + '</b>') + '</span></p>' : '')
        + '<div data-step1><label for="contact">' + Hx('SayOr6hra', "{} or {}", (esc(W('EmailAddress'))), (esc(W('Phone')))) + '</label>'
        + '<input class="field big" id="contact" name="contact" autocomplete="username" inputmode="email" placeholder="' + Hx('SayYouExampleComOr1604555010021sd', "you@example.com or +1 604 555 0100") + '" required autofocus>'
        + '<button class="btn big" name="by" value="auto" data-send>' + Hx('SaySendMeACode', "Send me a code") + '</button>'
        + '<p class="dim small">' + Hx('SayASixDigitCodeComesToYouByEmailOrByTextThereI20j2', "A six-digit code comes to you by email or by text. There is no password, and if you are new here, this is also how an account begins.") + '</p></div>'
        + '<div data-step2 hidden><p class="sent" data-sent></p><label for="code">' + esc(W('LoginCode')) + '</label>'
        + '<input class="field big code" id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">'
        + '<button class="btn big" name="go" value="verify">' + esc(W('login')) + '</button>'
        + '<p class="dim small"><button type="button" class="linkish" data-again>' + Hx('SayUseAnotherEmailOrNumber', "Use another email or number") + '</button></p></div>'
        + '<p class="err" data-msg role="status"></p></form>' + powered + '</div>';
    }
  };
