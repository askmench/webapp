  /* ---------- the feed (@feed): For You and Following ----------
     The two lists are entities Mench places under @feed: their names, and which opens first, are read from there.
     Each intent is a card like any other, so when it comes on screen its videos play and a member's View Intent is written
     (see "in view" below): a view in the feed counts with the views of the intent's own page and of a walk. */
  const feedRead = { tab: '', seed: 0, at: 0 };
  document.addEventListener('click', e => { const a = e.target.closest('#nav a, #tabbar a'); if (a && a.getAttribute('href') === urlOf('feed')) feedRead.seed = 0; }, true);
  views.feed = async () => {
    const asked = new URLSearchParams(location.search).get('tab') || '';
    // What a reader was given stays as it is: the page is not drawn again when Mench moves (it is one of the quiet
    // pages), and if something else draws it again within the hour it asks for the same reading, so the order holds.
    // Only more intents are added, at the end. Pressing Feed in the menu, or loading the page, starts a new reading.
    const keep = feedRead.tab === asked && Date.now() - feedRead.at < 3600000 ? feedRead.seed : 0;
    const f = await get('/api/timeline?' + (asked ? 'tab=' + encodeURIComponent(asked) + '&' : '') + (keep ? 'seed=' + keep + '&keep=1' : ''));
    feedRead.tab = asked; feedRead.seed = f.seed || 0; if (!keep) feedRead.at = Date.now();
    document.title = W('feed') + ' | ' + SITE.name;
    const first = (f.tabs[0] || {}).key, hrefOf = t => urlOf('feed') + (t.key === first ? '' : '?tab=' + encodeURIComponent(t.handle.toLowerCase()));
    const bar = f.tabs.length > 1 ? '<div class="tabs" role="tablist">' + f.tabs.map(t => '<a data-keep role="tab" href="' + esc(hrefOf(t)) + '"' + (t.key === f.tab ? ' aria-current="page"' : '') + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><span>' + esc(t.name) + '</span></a>').join('') + '</div>' : '';
    const now = f.tabs.find(t => t.key === f.tab) || { name: W('feed') };
    const next = f.tab === 'following' ? '/api/timeline?tab=following&before=' : f.tab === 'trending' ? '/api/timeline?tab=trending&before=' : '/api/timeline?seed=' + f.seed + '&before=';
    // Trending: the hashtags most referenced today, above the intents that moved most
    const trend = f.tags && f.tags.length ? '<div class="trtags" aria-label="' + Hx('SayHashtagsReferencedMostToday', "{Hashtags} referenced most today") + '">' + f.tags.map(t => '<a class="trtag" href="/' + esc(t.hashtag) + '"><b>#' + esc(t.hashtag) + '</b>' + (t.title && t.title.toLowerCase() !== t.hashtag.toLowerCase() ? '<span>' + esc(t.title) + '</span>' : '') + '<i>' + Hx('SayIntents0htp', "{} {intents}", num(t.count)) + '</i></a>').join('') + '</div>' : '';
    const body = f.signin ? empty(now.name, Tx('SaySignInToSeeTheIntentsOfTheEntitiesYouFollow083m', "Sign in to see the {intents} of the {entities} you follow.")) + '<p class="center"><a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a></p>'
      : f.nobody ? empty(now.name, Tx('SayYouFollowNobodyYetFollowSomeoneOrAHashtagAnd3bi1', "You follow nobody yet. Follow someone, or a #{hashtag}, and their {intents} show here.")) + '<p class="center"><a class="btn line" href="' + urlOf('suggest') + '">' + esc(W('WhoToFollow')) + '</a></p>'
      : (f.covers || []).length || f.intents.length ? (f.covers ? '<div class="cvfeed">' + coverList(f.covers) + '</div>' : '') + trend + listOf(f) + (f.more ? moreAt(next + f.more) : '') : trend + empty(Tx('SayNothingHereYet', "Nothing here yet"), f.tab === 'following' ? Tx('SayTheEntitiesAndHashtagsYouFollowHaveNothingNe281k', "The {entities} and {hashtags} you follow have nothing new yet.") : f.tab === 'trending' ? Tx('SayNothingHasMovedOnInTheLastDay8x7t', "Nothing has moved on {} in the last day.", SITE.name) : Tx('SayNothingIsOpenToShowYet8y8g', "Nothing is open to show yet."));
    return appHead('feed') + bar + body;
  };
