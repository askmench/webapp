  /* Recently Created: every entity and intent a member created, newest first. The newest stand at the foot of the left menu
     (page/menufoot.js). */
  views.recent = async () => {
    if (!ME) return signInFirst();
    document.title = W('RecentlyCreated') + ' | ' + SITE.name;
    const r = await get('/api/created?n=50');
    if (!r || !r.rows) return appHead('RecentlyCreated') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const off = ((ME.menu && ME.menu.hide) || []).includes('recentlycreated');
    return appHead('RecentlyCreated', '<b class="hnum">' + n(r.total) + '</b>')
      + '<p class="sample">' + Hx('SayEntitiesAndIntentsYouCreatedNewestFirst1kv1', "{} {entities} and {} {intents} you created, newest first.", n(r.entities), n(r.intents)) + (off ? ' <button type="button" class="u" data-recenton>' + Hx('SayShowTheLatestTenInMyLeftMenu', "Show the latest ten in my {left menu}") + '</button>' : ' <span class="dim">' + Hx('SayTheLatestTenStandAtTheFootOfYourLeftMenu0fpk', "The latest ten stand at the foot of your {left menu}.") + '</span>') + '</p>'
      + (r.rows.length ? '<ul class="rclist" id="rclist">' + r.rows.map(rcLine).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-recentmore="' + esc(r.more) + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayAnEntityOrAnIntentYouCreateShowsHere4lca', "{An entity} or {an intent} you create shows here.")));
  };

