  const recentView = async () => {
    if (!ME) return signInFirst();
    document.title = W('RecentlyCreated') + ' | ' + SITE.name;
    const r = await get('/api/created?n=50');
    if (!r || !r.rows) return appHead('RecentlyCreated') + empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const off = ((ME.menu && ME.menu.hide) || []).includes('recentlycreated');
    return appHead('RecentlyCreated', '<b class="hnum">' + n(r.total) + '</b>')
      + '<p class="sample">' + Hx('SaySourcesAndNotesYouCreatedNewestFirst4kb7', "{} sources and {} notes you created, newest first.", n(r.users), n(r.posts)) + (off ? ' <button type="button" class="u" data-recenton>' + Hx('SayShowTheLatestTenInMyLeftMenu', "Show the latest ten in my left menu") + '</button>' : ' <span class="dim">' + Hx('SayTheLatestTenStandAtTheFootOfYourLeftMenu0fpk', "The latest ten stand at the foot of your left menu.") + '</span>') + '</p>'
      + (r.rows.length ? '<ul class="rclist" id="rclist">' + r.rows.map(rcLine).join('') + '</ul>' + (r.more ? '<p class="lvmore"><button type="button" class="btn small line" data-recentmore="' + esc(r.more) + '">' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
        : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayASourceOrANoteYouCreateShowsHere84kn', "A source or a note you create shows here.")));
  };
  async function sugLoad() { if (sug.busy) return; sug.busy = true; try { const r = await get('/api/tofollow'); sug.all = r.users; sug.shown = 6; sug.done = new Set(); } catch (e) { /* the menu simply has no such list */ } sug.busy = false; sugDraw(); }
  /* The page of the app: the same people by rating, best first. Fifty to begin with; fifty more each time the reader nears
     the end, to 250. A follow keeps its row, now followed, so the list does not jump under the reader. */
  const sugp = { list: [], more: false, busy: false, done: new Set(), turn: 0 };
  const sugPageRow = x => { const on = sugp.done.has(x.handle); return '<li><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.handle) + (x.followers ? ' · ' + n(x.followers) + ' ' + esc(W('Followers')) : '') + '</small>'
    + (x.about ? '<em>' + esc(x.about) + '</em>' : '') + '</span></a>'
    + '<button type="button" class="btn small' + (on ? ' line' : '') + '" data-sfollow="' + esc(x.handle) + '" data-spage' + (x.ai ? ' data-ai' : '') + (on ? ' disabled' : '') + ' aria-label="' + esc(W('Follow')) + ' @' + esc(x.handle) + '">' + (on ? icon('check') : esc(W('Follow'))) + '</button></li>'; };
  function sugPageDraw() {
    const page = $('suggpage'); if (!page) return;
    page.innerHTML = sugp.list.length ? '<ul>' + sugp.list.map(sugPageRow).join('') + '</ul>' + (sugp.more ? '<p class="dim sugmore" id="sugmore">' + Hx('SayLoadingMore4lxg', "Loading more…") + '</p>' : '<p class="dim sugmore">' + (sugp.list.length >= 250 ? Hx('SayThatIsTheFirst250FollowAFewAndTheListMovesOn1rog', "That is the first 250. Follow a few and the list moves on.") : Hx('SayThatIsEveryoneToSuggestForNow5gzl', "That is everyone to suggest for now.")) + '</p>')
      : sugp.busy ? '<p class="dim" style="padding:16px">' + Hx('SayReadingWhoToFollow7ai2', "Reading who to follow…") + '</p>' : '<p class="dim" style="padding:16px">' + Hx('SayYouFollowEveryoneSuggestedHere1tto', "You follow everyone suggested here.") + '</p>';
    const end = $('sugmore'); if (end && sugSeen) sugSeen.observe(end);
  }
  async function sugPageMore(fresh) {
    if (sugp.busy || (!fresh && !sugp.more)) return;
    const mine = fresh ? ++sugp.turn : sugp.turn;
    if (fresh) { sugp.list = []; sugp.done = new Set(); sugp.more = false; }
    sugp.busy = true; sugPageDraw();
    // those followed since the list was read have left the server's list: the next batch starts that many earlier
    let r = null; try { r = await get('/api/tofollow?at=' + (sugp.list.length - sugp.done.size)); } catch (e) { /* said below */ }
    sugp.busy = false;
    if (mine !== sugp.turn) return;
    if (r && r.users) { const have = new Set(sugp.list.map(x => x.handle)); sugp.list.push(...r.users.filter(x => !have.has(x.handle))); sugp.more = !!r.more && sugp.list.length < 250; }
    sugPageDraw();
  }
  const sugSeen = 'IntersectionObserver' in window ? new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) sugPageMore(false); }, { rootMargin: '600px' }) : null;
  function sugRefresh() { if (sug.all && !sug.done.size) sugLoad(); }      // followed or unfollowed elsewhere: the list is read again, unless it is mid-way through growing
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sfollow]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    if (b.disabled) return;
    b.disabled = true;
    const handle = b.dataset.sfollow, r = await post('/api/act', { verb: 'follow', user: handle, on: true }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    if (b.hasAttribute('data-spage')) { sugp.done.add(handle); sugPageDraw(); sugLoad(); }
    else { sug.done.add(handle); sug.shown = Math.min(12, sug.all.length, sug.shown + 1); sugDraw(); }
    if (b.hasAttribute('data-ai')) aiOpen(handle, true);
    else if (route()[0] === 'user') render();
  }, true);

