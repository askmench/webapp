  /* Channels */
  /* Ratings, the app born @Channels (Shervin, 11 December, 10:45 am). Its main number is the rolling average: the last 100
     ratings received, whatever the channel, out of 10. Four tabs: every rating, the latest first (more are read as the
     list is scrolled; narrowed by channel, connection or property from three short menus), then the same ratings added
     up by connection, by channel and by property. A tab or a filter is part of the address, so it can be kept or sent. */
  // Ranked by when they were received, and read for what lies behind them (Shervin, 11 December, 6:09 pm). The latest
  // rating is number 1. The rating is the average of the latest 100, or of the latest 10 or 1,000 where that is chosen; a
  // line in the list says where those end, and the ratings under it no longer count. A rating, a pattern or "with a
  // suggested task" narrows what is shown, and each rating keeps its number. A rating opens on what it is tied to (its
  // property, reservation and guest), why it was given, and the tasks suggested from it.
  const RT_KEYS = ['tab', 'channel', 'connection', 'listing', 'window', 'min', 'max', 'below', 'pattern', 'feel', 'todo'];
  const rt = { q: { tab: 'ratings', channel: '', connection: '', listing: '', window: '', min: '', max: '', below: '', pattern: '', feel: '', todo: '' }, eye: null, turn: 0, lined: false, size: 100, poll: 0 };
  const rtTen = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  // The app's main number as a share of a perfect 10 (Shervin, 13 December 2026, 4:24 pm: "Instead of 8.1, for example,
  // show it as 81% ... change the very top review score to a percentage as well, but leave everything else below that
  // top line the same"): at the top of the page and beside the app's entry in the menu. Under that top line every
  // rating and every average stays out of 10.
  const rtPct = v => v === null || v === undefined ? '–' : Math.round(v * 10) + '%';
  const rtScore = (v, cls, said = rtTen) => '<span class="rtscore' + (cls ? ' ' + cls : '') + (v === null || v === undefined ? ' none' : v >= 9 ? ' hi' : v >= 8 ? ' mid' : ' lo') + '">' + said(v) + '</span>';
  const rtDay = t => { if (!t) return ''; try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
  // the window a tab takes when none is chosen: each listing's latest 10 on Listings, the latest 100 elsewhere
  const rtWinOf = tab => tab === 'listings' ? '10' : '100';
  const rtQuery = (extra = {}) => { const o = { ...rt.q, ...extra }, sp = new URLSearchParams(); for (const k of [...RT_KEYS, 'skip']) if (o[k] && !(k === 'tab' && o[k] === 'ratings') && !(k === 'window' && String(o[k]) === rtWinOf(o.tab))) sp.set(k, o[k]); const t = sp.toString(); return t ? '?' + t : ''; };
  const rtChip = z => '<i class="rtchip ' + (z.feel > 0 ? 'praise' : 'lack') + '" title="' + esc(z.feel > 0 ? Tx('SayPraised3alh', "Praised: {}", z.name) : Tx('SayLacking88w3', "Lacking: {}", z.name)) + '">' + (z.cover && !/\bfa-/.test(z.cover) ? '<span aria-hidden="true">' + esc(z.cover) + '</span>' : '') + esc(z.name) + '</i>';
  // the line that says where the ratings that count end: drawn once, before the first rating past the window
  const rtLine = () => '<li class="rtline" role="separator"><span>' + Hx('SayUpToHereTheLatestRatingsTheyMakeUpYourRating4h2z', "Up to here, the latest {} ratings: they make up your rating. From here down, a rating no longer counts toward it.", n(rt.size)) + '</span></li>';
  function rtRow(x) {
    const line = !x.counts && !rt.lined ? rtLine() : ''; if (!x.counts) rt.lined = true;
    const what = x.counts ? Tx('SayNumberByWhenItWasReceivedItCountsTowardYourR44x4', "Number {} by when it was received. It counts toward your rating", n(x.rank)) : Tx('SayNumberByWhenItWasReceivedItNoLongerCountsTow2rnp', "Number {} by when it was received. It no longer counts toward your rating", n(x.rank));
    return line + '<li' + (x.counts ? '' : ' class="rtpast"') + '><div class="rtrow" role="button" tabindex="0" data-rtopen="' + esc(x.tag) + '"><span class="rtrank" title="' + esc(what) + '" aria-label="' + esc(what) + '">' + n(x.rank) + '</span>' + rtScore(x.rating)
      + '<span class="rtwho"><b>' + esc(x.listing ? x.listing.t : Tx('SayNoListingNamed', "No listing named")) + '</b>'
      + '<small>' + [x.channel, x.guest, x.reservation && x.reservation.code, rtDay(x.at)].filter(Boolean).map(esc).join(' · ') + '</small>' + (x.words ? '<span class="rtwords">' + esc(x.words) + '</span>' : '')
      + (x.reasons.length ? '<span class="rtwhy">' + x.reasons.map(rtChip).join('') + '</span>' : '')
      + (x.open ? '<span class="rttask">' + icon('lightbulb') + '<span>' + esc(x.tasks[0].title) + (x.open > 1 ? ' <small>' + Hx('SayAndMore9k2r', "and {} more", n(x.open - 1)) + '</small>' : '') + '</span></span>' : '')
      + (x.made ? '<span class="rttask made">' + icon('check') + '<span>' + (x.made === 1 ? Hx('Say1TaskMadeFromIt1ndz', "1 task made from it") : Hx('SayTasksMadeFromIt735z', "{} tasks made from it", n(x.made))) + '</span></span>' : '')
      + (x.read ? '' : '<small class="rtunread">' + Hx('SayNotReadYet', "Not read yet") + '</small>') + '</span></div></li>';
  }
  const rtMore = r => r.more ? '<div class="rtmore" data-rtmore="' + r.more + '" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>' : '';
  function rtList(r) {
    const q = rt.q, shown = q.min || q.max || q.below || q.pattern || q.todo, any = shown || q.channel || q.connection || q.listing;
    rt.lined = false; rt.size = r.window;
    const lead = shown ? Hx('SayOfRatingsFitAveragingAmongTheLatestWhichMake1dv9', "{} of {} ratings fit, averaging {}. Among the latest {}, which make up your rating: {}.", '<b>' + n(r.total) + '</b>', n(r.of), '<b>' + rtTen(r.average) + '</b>', n(r.window), '<b>' + n(r.inWindow) + '</b>')
      : Hx('SayRatingsRankedByWhenTheyWereReceivedTheLatest7ikl', "{} ratings, ranked by when they were received: the latest is number 1.", '<b>' + n(r.total) + '</b>') + (r.of > r.window ? ' ' + Hx('SayTheLatestMakeUpYourRating4dd4', "The latest {} make up your rating.", n(r.window)) : '');
    const loose = r.untied && (r.untied.reservation || r.untied.guest) ? ' ' + [r.untied.reservation ? Hx('SayTiedToNoReservationYourConnectionsBroughtIn5d6s', "Tied to no reservation your connections brought in: {}.", n(r.untied.reservation)) : '', r.untied.guest ? Hx('SayTiedToNoGuest56te', "Tied to no guest: {}.", n(r.untied.guest)) : ''].filter(Boolean).join(' ') : r.tied === false ? ' ' + Hx('SayTheirReservationsAndGuestsAreStillBeingRead3nnt', "Their reservations and guests are still being read.") : '';
    return '<p class="pfrsum rtsum">' + lead + loose + '</p>'
      + (r.rows.length ? '<ul class="rtlist" id="rtlist">' + r.rows.map(rtRow).join('') + '</ul>' + rtMore(r) : empty(Tx('SayNoRatingsHere', "No ratings here"), any ? Tx('SayNoRatingFitsTheseFilters18gu', "No rating fits these filters.") : Tx('SayRatingsComeFromTheGuestReviewsYourConnection6ouh', "Ratings come from the guest reviews your connections bring in.")));
  }
  // the rating filter, as one menu: this and up, below this, one rating, or between two
  const rtScoreNow = q => q.below ? 'lt' + q.below : q.min && q.max ? (q.min === q.max ? 'eq' + q.min : 'range') : q.min ? 'ge' + q.min : q.max ? 'range' : '';
  const rtScoreSet = v => v === 'range' ? { min: rt.q.min && rt.q.min !== rt.q.max ? rt.q.min : '1', max: rt.q.max && rt.q.min !== rt.q.max ? rt.q.max : '8', below: '' } : /^ge\d+$/.test(v) ? { min: v.slice(2), max: '', below: '' } : /^lt\d+$/.test(v) ? { min: '', max: '', below: v.slice(2) } : /^eq\d+$/.test(v) ? { min: v.slice(2), max: v.slice(2), below: '' } : { min: '', max: '', below: '' };
  function rtFilters(r) {
    const f = r.filters || { channels: [], connections: [], listings: [], patterns: [] }, q = rt.q, opt = (v, label, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + label + '</option>';
    const sel = (name, every, list, now) => '<select class="field" name="' + name + '" aria-label="' + every + '">' + opt('', every, !now) + list.map(x => opt(x.v, esc(x.label) + (x.n === undefined ? '' : ' (' + n(x.n) + ')'), low(now) === low(x.v))).join('') + '</select>';
    const now = rtScoreNow(q), group = (label, list) => '<optgroup label="' + label + '">' + list.map(x => opt(x[0], x[1], now === x[0])).join('') + '</optgroup>';
    const score = '<select class="field" name="score" aria-label="' + Hx('SayEveryRating', "Every rating") + '">' + opt('', Hx('SayEveryRating', "Every rating"), !now)
      + group(Hx('SayPerfectOrNot', "Perfect or not"), [['eq10', Hx('SayPerfect10OutOf103g9s', "Perfect: 10 out of 10")], ['lt10', Hx('SayImperfectBelow102fwj', "Imperfect: below 10")]])
      + group(Hx('SayAndUp', "And up"), [9, 8, 7, 6, 5].map(v => ['ge' + v, Hx('SayAndUp5700', "{} and up", v)]))
      + group(Hx('SayBelow', "Below"), [9, 8, 7, 6, 5].map(v => ['lt' + v, Hx('SayBelow898f', "Below {}", v)]))
      + group(Hx('SayOneRating', "One rating"), [9, 8, 7, 6, 5, 4, 3, 2, 1].map(v => ['eq' + v, Hx('SayOnly7zgr', "Only {}", v)]))
      + opt('range', Hx('SayBetweenTwoRatings', "Between two ratings"), now === 'range') + '</select>'
      + (now === 'range' ? '<span class="rtrange"><input class="field" type="number" name="min" min="1" max="10" step="1" value="' + esc(q.min || '1') + '" aria-label="' + Hx('SayFromThisRating', "From this rating") + '"><span>' + Hx('SayTo81va', "to") + '</span><input class="field" type="number" name="max" min="1" max="10" step="1" value="' + esc(q.max || '10') + '" aria-label="' + Hx('SayToThisRating', "To this rating") + '"></span>' : '');
    const pats = f.patterns || [], pat = pats.length ? '<select class="field" name="pattern" aria-label="' + Hx('SayEveryPattern', "Every pattern") + '">' + opt('', Hx('SayEveryPattern', "Every pattern"), !q.pattern)
      + pats.flatMap(x => [opt(x.key + ':lacking', esc(x.name) + ': ' + Hx('SayLacking6t0b', "lacking"), q.pattern === x.key && q.feel !== 'praised'), opt(x.key + ':praised', esc(x.name) + ': ' + Hx('SayPraised5yo5', "praised"), q.pattern === x.key && q.feel === 'praised')]).join('') + '</select>' : '';
    const set = q.channel || q.connection || q.listing || now || q.pattern || q.todo;
    return '<form class="pfbarq rtf" id="rtf" autocomplete="off"><div class="pfrow">' + score
      + sel('channel', Hx('SayEveryChannel', "Every channel"), f.channels.map(x => ({ v: x.name || '-', label: x.name || Tx('SayNoChannelNamed', "No channel named"), n: x.n })), q.channel)
      + sel('connection', Hx('SayEveryConnection', "Every connection"), f.connections.map(x => ({ v: x.h, label: x.name, n: x.n })), q.connection)
      + sel('listing', Hx('SayEveryListing', "Every listing"), (f.listings || []).map(x => ({ v: x.h, label: x.name, n: x.n })), q.listing) + pat
      + (pats.length ? '<label class="rttodo"><input type="checkbox" name="todo" value="1"' + (q.todo ? ' checked' : '') + '><span>' + Hx('SayWithASuggestedTask', "With a suggested task") + '</span></label>' : '')
      + (set ? '<button type="button" class="btn small line" data-rtclear>' + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div></form>';
  }
  // The three windows: how many of the latest ratings are averaged, each with what it comes to. They stand under the tabs
  // (Shervin, 13 December 2026, 11:16 pm), and on Listings they are how many of each listing's own latest ratings count.
  function rtWindows(r) {
    if (r.tab === 'listings') return '<div class="rtwin" role="group" aria-label="' + Hx('SayHowManyOfEachListingsLatestRatingsAreAverage6a1z', "How many of each listing's latest ratings are averaged") + '">' + (r.eaches || []).map(k => '<a data-keep href="' + urlOf('channels') + rtQuery({ tab: 'listings', window: String(k), skip: '' }) + '"' + (k === r.each ? ' aria-current="true"' : '') + '><span>' + Hx('SayLastPerListing66xv', "Last {} per listing", n(k)) + '</span></a>').join('') + '</div>';
    return '<div class="rtwin" role="group" aria-label="' + Hx('SayHowManyOfTheLatestRatingsMakeUpTheRating', "How many of the latest ratings make up the rating") + '">' + (r.windows || []).map(w => '<a data-keep href="' + urlOf('channels') + rtQuery({ window: String(w.size), skip: '' }) + '"' + (w.size === r.window ? ' aria-current="true"' : '') + '><span>' + Hx('SayLast31pm', "Last {}", n(w.size)) + '</span><b>' + rtTen(w.rating) + '</b>'
      + (w.of < w.size ? '<small>' + Hx('SaySoFar8eco', "{} so far", n(w.of)) + '</small>' : '') + '</a>').join('') + '</div>';
  }
  // Perfect and imperfect (Shervin, 11 December, 6:44 pm): how many of the latest that count are a 10 out of 10, and how
  // many are anything else. The goal is always a 10, so the two stand at the top; a press on one shows those ratings.
  function rtMix(r) {
    const m = r.mix; if (!m || !(m.perfect + m.imperfect)) return '';
    const now = rtScoreNow(rt.q), to = v => urlOf('channels') + rtQuery({ tab: 'ratings', ...rtScoreSet(now === v ? '' : v), skip: '' });
    return '<div class="rtmix" role="group" aria-label="' + Hx('SayPerfectAndImperfectAmongTheLatest2fjw', "Perfect and imperfect among the latest {}", n(m.perfect + m.imperfect)) + '"><a data-keep class="perfect" href="' + to('eq10') + '"' + (now === 'eq10' ? ' aria-current="true"' : '') + '><b>' + n(m.perfect) + '</b><span>' + Hx('SayPerfect6ww4', "perfect") + '</span></a>'
      + '<a data-keep class="imperfect" href="' + to('lt10') + '"' + (now === 'lt10' ? ' aria-current="true"' : '') + '><b>' + n(m.imperfect) + '</b><span>' + Hx('SayImperfect4yto', "imperfect") + '</span></a><small>' + Hx('SayOfTheLatestAPerfectRatingIsA10OutOf107bjn', "of the latest {}. A perfect rating is a 10 out of 10.", n(m.perfect + m.imperfect)) + '</small></div>';
  }
  // The spread of the latest that count over 1 to 10 (Shervin, 11 December, 7:04 pm): a bar a rating, its height how many
  // got it. The pointer says how many; a press opens those ratings in a window, without leaving the page.
  function rtSpread(r) {
    const s = r.spread; if (!s || !s.some(Boolean)) return '';
    const most = Math.max(...s), of = s.reduce((t, v) => t + v, 0);
    return '<div class="rtspread" role="group" aria-label="' + esc(Tx('SayHowTheLatestRatingsSpreadOver1To109nxj', "How the latest {} ratings spread over 1 to 10", n(of))) + '">' + s.map((v, i) => { const k = i + 1, said = v === 1 ? Tx('Say1RatingOfAmongTheLatest215j', "1 rating of {} among the latest {}", k, n(of)) : Tx('SayRatingsOfAmongTheLatest0f4f', "{} ratings of {} among the latest {}", n(v), k, n(of));
      return '<button type="button" class="rtbar' + (k === 10 ? ' hi' : k >= 8 ? ' mid' : ' lo') + '" data-rtbar="' + k + '"' + (v ? '' : ' disabled') + ' title="' + esc(said) + '" aria-label="' + esc(said) + '"><span class="rtbn">' + (v ? n(v) : '') + '</span><span class="rtbf" style="height:' + (v ? Math.max(4, Math.round(v / most * 100)) : 0) + '%"></span><span class="rtbk">' + k + '</span></button>'; }).join('') + '</div>';
  }
  // the ratings of one bar, in a window: the latest that count that got that rating, each opening as any rating does
  rtBarOpen = windowOnce(rtBarOpen);                        // read before its window opens (page/onewindow.js)
  async function rtBarOpen(k) {
    let r = null; try { r = await ask('/api/channels' + rtQuery({ tab: 'ratings', min: String(k), max: String(k), below: '', pattern: '', feel: '', todo: '', skip: '' }) + '&inwindow=1'); } catch (e) { r = null; }
    if (!r || !r.rows) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const all = r.rows.slice(), more = async (skip) => { const m = await ask('/api/channels' + rtQuery({ tab: 'ratings', min: String(k), max: String(k), below: '', pattern: '', feel: '', todo: '', skip: String(skip) }) + '&inwindow=1').catch(() => null); return m && m.rows ? m : null; };
    let next = r.more; while (next) { const m = await more(next); if (!m) break; all.push(...m.rows); next = m.more; }
    const d = dialog(all.length === 1 ? Tx('Say1RatingOfAmongTheLatest215j', "1 rating of {} among the latest {}", k, n(r.window)) : Tx('SayRatingsOfAmongTheLatest0f4f', "{} ratings of {} among the latest {}", n(all.length), k, n(r.window)), icon('star'), '<ul class="rtlist rtbarlist">' + (() => { const was = rt.lined; rt.lined = true; const html = all.map(rtRow).join(''); rt.lined = was; return html; })() + '</ul><div class="row"><button type="button" class="btn" data-close autofocus>' + Hx('SayClose', "Close") + '</button></div>');
    d.classList.add('rtdlg'); d.addEventListener('close', () => d.classList.remove('rtdlg'), { once: true });
  }
  // what is read, and what is not yet: a run reads the ratings on the member's own AI key
  function rtReadBar(r) {
    const g = r.reading, on = g && g.state === 'running';
    if (on) return '<div class="rtread on" id="rtread" role="status"><span class="pagespin" aria-hidden="true"></span><span>' + (g.of ? Hx('SayReadingYourRatingsForWhatLiesBehindThemOfRea57os', "Reading your ratings for what lies behind them: {} of {} read, {} tasks suggested so far.", n(g.done), n(g.of), n(g.tasks)) : Hx('SayReadingYourRatingsStarting0s38', "Reading your ratings: starting.")) + '</span><button type="button" class="btn small line" data-rtstop>' + Hx('SayStop', "Stop") + '</button></div>';
    if (!r.unread) return '';
    return '<div class="rtread" id="rtread"><span>' + (r.unread === 1 ? Hx('Say1RatingHasNotBeenReadYetForWhatLiesBehindIt1nq9', "1 rating has not been read yet for what lies behind it.") : Hx('SayRatingsHaveNotBeenReadYetForWhatLiesBehindTh8ft4', "{} ratings have not been read yet for what lies behind them.", '<b>' + n(r.unread) + '</b>')) + ' ' + Hx('SayAnAIAppYouConnectedReadsThemOnYourOwnKeyMaps7dwz', "An AI app you connected reads them on your own key, maps each to a pattern, and suggests what to do.")
      + (g && g.why ? ' <span class="bad">' + Hx('SayTheLastReadingStopped9sbz', "The last reading stopped: {}", esc(g.why)) + '</span>' : '') + '</span><button type="button" class="btn small" data-rtread>' + icon('lightbulb') + '<span>' + Hx('SayReadThem', "Read them") + '</span></button></div>';
  }
  // while a reading is under way its line is kept up to date, and the page is drawn again when it ends
  function rtPoll() {
    clearTimeout(rt.poll); if (!$('rtread') || !$('rtread').classList.contains('on')) return;
    const mine = rt.turn;
    rt.poll = setTimeout(async () => {
      let r = null; try { r = await ask('/api/channels?tab=connections'); } catch (e) { r = null; }
      if (mine !== rt.turn || !$('rtread')) return;
      if (r && (!r.reading || r.reading.state !== 'running')) return render();
      if (r) { const span = $('rtread').children[1], g = r.reading; if (span && g.of) span.innerHTML = Hx('SayReadingYourRatingsForWhatLiesBehindThemOfRea57os', "Reading your ratings for what lies behind them: {} of {} read, {} tasks suggested so far.", n(g.done), n(g.of), n(g.tasks)); }
      rtPoll();
    }, 3000);
  }
  // Patterns: what lies behind the ratings, added up, the one that costs the most among the latest first
  function rtPatterns(r) {
    const to = (extra, label) => '<a href="' + urlOf('channels') + '?' + new URLSearchParams(extra) + '">' + label + '</a>', none = '<span class="dim">0</span>';
    const th = list => '<thead><tr>' + list.map(c => '<th scope="col"' + (c[1] ? ' class="num"' : '') + '>' + c[0] + '</th>').join('') + '</tr></thead>';
    return '<p class="pfrsum rtsum">' + Hx('SayOfRatingsAreReadWhatGuestsFoundLackingByPatt3ur5', "{} of {} ratings are read. What guests found lacking, by pattern: the ones that cost the most among the latest {} come first.", '<b>' + n(r.read) + '</b>', n(r.total), n(r.window)) + '</p>'
      + (r.rows.length ? '<div class="pftable rttab"><table>' + th([[Hx('SayPattern', "Pattern")], [Hx('SayFoundLacking', "Found lacking"), 1], [Hx('SayAmongTheLatest35o7', "Among the latest {}", n(r.window)), 1], [Hx('SayTheirAverage', "Their average"), 1], [Hx('SayPraised', "Praised"), 1], [Hx('SaySuggestedTasks', "Suggested tasks"), 1], [Hx('SayTasksMade', "Tasks made"), 1], [Hx('SayDone', "Done"), 1]]) + '<tbody>'
        + r.rows.map(x => '<tr><th scope="row"><span class="rtpn">' + (x.cover && !/\bfa-/.test(x.cover) ? '<span aria-hidden="true">' + esc(x.cover) + '</span>' : '') + (x.lacking ? to({ pattern: x.key, feel: 'lacking' }, esc(x.name)) : to({ pattern: x.key, feel: 'praised' }, esc(x.name))) + '</span><small>' + esc(x.about) + '</small>'
          // what was suggested for it most often, and where it was found lacking most: the pattern's fix across the board
          + (x.fixes && x.fixes.length ? '<span class="rtfix">' + icon('lightbulb') + '<span>' + x.fixes.map(f => esc(f.title) + (f.n > 1 ? ' <small>' + Hx('SayTimes7sk0', "{} times", n(f.n)) + '</small>' : '')).join('<br>') + '</span></span>' : '')
          + (x.at && x.at.length ? '<span class="rtat">' + Hx('SayMostAt7jvp', "Most at: {}", x.at.map(o => '<a href="' + urlOf('channels') + '?' + new URLSearchParams({ listing: o.h, pattern: x.key, feel: 'lacking' }) + '">' + esc(o.t) + '</a> <small>' + n(o.n) + '</small>').join(', ')) + '</span>' : '') + '</th>'
          + '<td class="num">' + (x.lacking ? to({ pattern: x.key, feel: 'lacking' }, n(x.lacking)) : none) + '</td><td class="num">' + (x.counting ? '<b>' + n(x.counting) + '</b>' : none) + '</td><td class="num">' + (x.lacking ? rtScore(x.rating) : '<span class="dim">–</span>') + '</td>'
          + '<td class="num">' + (x.praised ? to({ pattern: x.key, feel: 'praised' }, n(x.praised)) : none) + '</td><td class="num">' + (x.open ? to({ pattern: x.key, todo: '1' }, n(x.open)) : none) + '</td><td class="num">' + (x.made ? n(x.made) : none) + '</td><td class="num">' + (x.done ? n(x.done) : none) + '</td></tr>').join('') + '</tbody></table></div>'
        : empty(Tx('SayNoPatternYet', "No pattern yet"), Tx('SayPatternsShowOnceYourRatingsAreRead3dix', "Patterns show once your ratings are read.")));
  }
  // One rating, opened: where it stands, what it is tied to, why it was given, and the tasks suggested from it
  const rtAt = (h, label) => '<a class="at" href="/@' + esc(h) + '" data-glance="@' + esc(h) + '">' + esc(label) + '</a>';
  function rtTaskRow(t) {
    const st = t.state, tag = esc(t.tag);
    const does = st === 'suggested' ? '<button type="button" class="btn small" data-rttask="' + tag + '" data-do="make">' + icon('check') + '<span>' + Hx('SayMakeItATask', "Make it a task") + '</span></button><button type="button" class="btn small line" data-rttask="' + tag + '" data-do="dismiss">' + Hx('SayDismiss', "Dismiss") + '</button>'
      : st === 'dismissed' ? '<span class="dim">' + Hx('SayDismissed', "Dismissed") + '</span><button type="button" class="btn small line" data-rttask="' + tag + '" data-do="restore">' + Hx('SayBringItBack', "Bring it back") + '</button>'
      : '<a class="btn small line" href="/' + tag + '" data-close>' + Hx('SayTask2qsu', "Task: {}", esc(W(st) || st)) + '</a>';
    return '<li class="rtt ' + (st === 'suggested' ? 'open' : st === 'dismissed' ? 'off' : 'made') + '"><b>' + esc(t.title) + '</b>' + (t.what ? '<p>' + esc(t.what) + '</p>' : '') + '<div class="rttd">' + (t.pattern ? rtChip({ ...t.pattern, feel: -1 }) : '') + '<span class="rttb">' + does + '</span></div></li>';
  }
  rtOpen = windowOnce(rtOpen);
  async function rtOpen(tag) {
    let r = null; try { r = await ask('/api/channels/one?rating=' + encodeURIComponent(tag) + (rt.q.window ? '&window=' + rt.q.window : '')); } catch (e) { r = null; }
    if (!r || !r.rating) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const x = r.rating, row = (label, val) => val ? '<div><dt>' + label + '</dt><dd>' + val + '</dd></div>' : '';
    const ties = '<dl class="rtties">' + row(Hx('SayListing', "Listing"), x.listing ? rtAt(x.listing.h, x.listing.t) : '<span class="dim">' + Hx('SayNoneNamed', "None named") + '</span>')
      + row(Hx('SayReservation', "Reservation"), x.reservation ? rtAt(x.reservation.h, x.reservation.code || '@' + x.reservation.h) + (x.reservation.from ? ' <small class="dim">' + esc(x.reservation.from) + ' – ' + esc(x.reservation.to) + '</small>' : '') : '<span class="dim">' + (r.tied === false ? Hx('SayStillBeingRead', "Still being read") : Hx('SayNoneNamed', "None named")) + '</span>')
      + row(Hx('SayGuest', "Guest"), x.person ? rtAt(x.person.h, x.person.name) : x.guest ? esc(x.guest) : '<span class="dim">' + (r.tied === false ? Hx('SayStillBeingRead', "Still being read") : Hx('SayNoneNamed', "None named")) + '</span>')
      + row(Hx('SayChannel', "Channel"), esc(x.channel || '')) + row(Hx('SayReceived', "Received"), esc(rtDay(x.at)))
      + (x.sub ? row(Hx('SayCategoryScores', "Category scores"), Object.entries(x.sub).map(([k, v]) => '<span class="rtsub' + (v < 10 ? ' lo' : '') + '">' + esc(k.replace(/([a-z])([A-Z])/g, '$1 $2')) + ' <b>' + rtTen(v) + '</b></span>').join('')) : '') + '</dl>';
    const why = x.reasons.length ? '<ul class="rtwl">' + x.reasons.map(z => '<li>' + rtChip(z) + '<span>' + esc(z.why || '') + '</span></li>').join('') + '</ul>'
      : '<p class="dim">' + (x.read ? Hx('SayA10WithNoWordsNothingToRead739d', "A 10 with no words: nothing to read.") : Hx('SayNotReadYetReadYourRatingsFromTheRatingsPageT18lo', "Not read yet. Read your ratings from the Ratings page to see why it was given and what to do.")) + '</p>';
    const tasks = x.tasks.length ? '<ul class="rttl">' + x.tasks.map(rtTaskRow).join('') + '</ul>'
      : '<p class="dim">' + (!x.read ? Hx('SayNoneYetItIsNotRead9aco', "None yet: it is not read.") : x.rating >= 10 ? Hx('SayNoneA10WithNothingNamedToPutRight3yvb', "None: a 10, with nothing named to put right.") : Hx('SayNoneWasSuggested7ybb', "None was suggested.")) + '</p>';
    const stands = x.counts ? Hx('SayNumberByWhenItWasReceivedItCountsTowardYourR2vdz', "Number {} by when it was received. It counts toward your rating, the latest {}.", '<b>' + n(x.rank) + '</b>', n(r.window)) : Hx('SayNumberByWhenItWasReceivedItNoLongerCountsTow4iga', "Number {} by when it was received. It no longer counts toward your rating, the latest {}.", '<b>' + n(x.rank) + '</b>', n(r.window));
    const d = dialog(Tx('SayRating', "Rating"), icon('star'), '<div class="rtone" data-rtone="' + esc(x.tag) + '"><div class="rtoh">' + rtScore(x.rating, 'big') + '<span class="rtof">/10</span><p>' + stands + '</p></div>' + ties
      + (x.words ? '<blockquote class="rtsaid">' + esc(x.words) + '</blockquote>' : '<p class="dim">' + Hx('SayTheGuestWroteNothing81qh', "The guest wrote nothing.") + '</p>')
      + '<h3>' + Hx('SayWhatLiesBehindIt', "What lies behind it") + '</h3>' + why + '<h3>' + icon('lightbulb') + Hx('SaySuggestedTasks', "Suggested tasks") + '</h3>' + tasks
      + '<div class="row"><a class="btn line" href="/' + esc(x.tag) + '" data-close>' + Hx('SayOpenTheReview', "Open the review") + '</a><button type="button" class="btn" data-close autofocus>' + Hx('SayClose', "Close") + '</button></div></div>');
    d.classList.add('rtdlg'); d.addEventListener('close', () => d.classList.remove('rtdlg'), { once: true });      // the window is shared: it is wide for a rating only
  }
  const low = v => String(v || '').toLowerCase();
  function rtTable(r) {
    const last = x => x.last ? rtDay(x.last) : '<span class="dim">–</span>', num$ = x => x.ratings ? n(x.ratings) : '<span class="dim">0</span>';
    const th = list => '<thead><tr>' + list.map(c => '<th scope="col"' + (c[1] ? ' class="num"' : '') + '>' + c[0] + '</th>').join('') + '</tr></thead>';
    const avg = Hx('SayAverageOutOf106uz6', "Average, out of 10"), tot = Hx('SayRatings', "Ratings"), latest = Hx('SayLatestRating', "Latest rating");
    // a row leads to its ratings: the first tab, narrowed to it
    const to = (key, v, label) => '<a href="' + urlOf('channels') + '?' + new URLSearchParams({ [key]: v }) + '">' + esc(label) + '</a>';
    if (r.tab === 'connections') return '<div class="pftable rttab"><table>' + th([[esc(W('PMSConnections'))], [tot, 1], [avg, 1], [latest, 1]]) + '<tbody>'
      + r.rows.map(x => '<tr><th scope="row">' + to('connection', x.h, x.name) + '<small>' + esc(x.app) + '</small></th><td class="num">' + num$(x) + '</td><td class="num">' + rtScore(x.rating) + '</td><td class="num">' + last(x) + '</td></tr>').join('') + '</tbody></table></div>';
    if (r.tab === 'channels') return '<div class="pftable rttab"><table>' + th([[Hx('SayChannel', "Channel")], [Hx('SayActiveListings', "Active listings"), 1], [tot, 1], [avg, 1], [latest, 1]]) + '<tbody>'
      + r.rows.map(x => '<tr><th scope="row">' + to('channel', x.name || '-', x.name || Tx('SayNoChannelNamed', "No channel named")) + '</th><td class="num">' + n(x.listings) + '</td><td class="num">' + num$(x) + '</td><td class="num">' + rtScore(x.rating) + '</td><td class="num">' + last(x) + '</td></tr>').join('') + '</tbody></table></div>';
    return rtGrid(r);
  }
  // Listings (Shervin, 13 December 2026, 11:16 pm): one line a listing, a column a channel with its name standing upright,
  // and in each cell the average of that listing's latest ratings there; the first number is of its latest from every
  // channel. A cell leads to those ratings.
  function rtGrid(r) {
    const cols = r.columns || [], each = r.each || 10, none = '<span class="dim">–</span>';
    const to = (x, ch) => urlOf('channels') + '?' + new URLSearchParams({ listing: x.h, ...(ch === undefined ? {} : { channel: ch || '-' }) });
    // `ch` undefined: the listing's latest from every channel
    const cell = (x, ch, c) => { if (!c || !c.n) return '<td class="rtgc' + (ch === undefined ? ' all' : '') + '">' + none + '</td>';
      const where = ch === undefined ? Tx('SayEveryChannel1laz', "every channel") : ch || Tx('SayNoChannelNamed', "No channel named"), said = Tx('SayOutOf10TheAverageOfItsLatest137z', "{}, {}: {} out of 10, the average of its latest {}", x.t, where, rtTen(c.rating), n(c.n));
      return '<td class="rtgc' + (ch === undefined ? ' all' : '') + '"><a href="' + to(x, ch) + '" title="' + esc(said) + '" aria-label="' + esc(said) + '">' + rtScore(c.rating) + (c.n < each ? '<sup>' + n(c.n) + '</sup>' : '') + '</a></td>'; };
    const head = '<thead><tr><th scope="col" class="rtgl">' + Hx('SayListing', "Listing") + '</th><th scope="col" class="rtgh"><span class="chv">' + Hx('SayEveryChannel', "Every channel") + '</span></th>'
      + cols.map(c => '<th scope="col" class="rtgh"><span class="chv">' + esc(c || Tx('SayNoChannelNamed', "No channel named")) + '</span></th>').join('') + '</tr></thead>';
    return '<p class="pfrsum rtsum">' + Hx('SayEachListingsAverageOverItsLatestRatingsFirst9g3y', "Each listing's average over its latest {} ratings: first from every channel, then on each channel. A small number is how many there are when there are fewer.", n(each)) + '</p>'
      + '<div class="pftable rttab rtgrid"><table>' + head + '<tbody>'
      + r.rows.map(x => '<tr' + (x.active ? '' : ' class="off"') + '><th scope="row" class="rtgl"><a href="' + to(x) + '" title="' + esc([x.t, x.where, x.multi ? Tx('SayMultiUnit5nk1', "Multi-unit") : '', x.active ? '' : Tx('SayNotActive', "Not active"), x.last ? Tx('SayLatestRating18fo', "Latest rating {}", rtDay(x.last)) : ''].filter(Boolean).join(' · ')) + '">' + esc(x.t) + '</a></th>'
        + cell(x, undefined, { n: x.ratings, rating: x.rating }) + cols.map(c => cell(x, c, (x.per || {})[c])).join('') + '</tr>').join('')
      + '</tbody></table></div>' + (r.unplaced ? '<p class="hint pad">' + Hx('SayRatingsNameNoListingYourConnectionsBroughtIn3ooc', "{} ratings name no listing your connections brought in. They are in the Ratings list, and count in the average at the top.", n(r.unplaced)) + '</p>' : '');
  }
  // more of the list, read when its end comes near the screen
  function rtWatch() {
    if (rt.eye) { rt.eye.disconnect(); rt.eye = null; }
    const el = document.querySelector('[data-rtmore]'); if (!el) return;
    const more = async () => {
      if (el.dataset.busy) return; el.dataset.busy = '1';
      const mine = rt.turn; let r = null;
      try { r = await ask('/api/channels' + rtQuery({ skip: el.dataset.rtmore })); } catch (e) { r = null; }
      if (mine !== rt.turn || !el.isConnected) return;
      if (!r || !r.rows) { delete el.dataset.busy; return; }
      const list = $('rtlist'); if (list) list.insertAdjacentHTML('beforeend', r.rows.map(rtRow).join(''));
      grown = true; el.outerHTML = rtMore(r); rtWatch();
    };
    if (!('IntersectionObserver' in window)) { el.innerHTML = '<button type="button" class="btn line">' + esc(W('SeeMore')) + '</button>'; el.onclick = more; return; }
    rt.eye = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' });
    rt.eye.observe(el);
  }
  views.channels = async () => {
    document.title = W('Channels') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = new URLSearchParams(location.search), num = k => /^\d{1,2}(\.\d)?$/.test(at.get(k) || '') ? at.get(k) : '';
    const tab = at.get('tab') === 'properties' ? 'listings' : ['connections', 'channels', 'listings', 'patterns'].includes(at.get('tab')) ? at.get('tab') : 'ratings';
    rt.q = { tab, channel: at.get('channel') || '', connection: at.get('connection') || '', listing: at.get('listing') || at.get('property') || '',
      window: ['10', '100', '1000'].includes(at.get('window')) && at.get('window') !== rtWinOf(tab) ? at.get('window') : '', min: num('min'), max: num('max'), below: num('below'), pattern: (at.get('pattern') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40), feel: at.get('feel') === 'praised' ? 'praised' : at.get('feel') === 'lacking' ? 'lacking' : '', todo: at.get('todo') === '1' ? '1' : '' };
    rt.turn++;
    const r = await get('/api/channels' + rtQuery());
    if (r && r.loading) return pfLoading('Channels', 'channels', r);
    if (!r || r.none) return pfNone('Channels');
    // (Shervin, 13 December 2026, 11:16 pm: "1. Ratings 2. Listings 3. Patterns")
    // (the tabs are the ledger's since 21 December 2026: the entries of @RatingsTabs, in the order of its followers, each under its own name; menus.js)
    const roll = r.rolling || {}, tabs = menuChoices('RatingsTabs').map(e => [e.key, esc(e.name)]);
    const headline = '<div class="rthead">' + rtScore(roll.rating, 'big', rtPct) + '<p>' + (roll.of ? (roll.of < r.window ? Hx('SayTheAverageOfTheRatingsThereAreSoFarItBecomes8lqv', "The average of the {} ratings there are so far{}. It becomes the average of the latest {} once there are more.", n(roll.of), r.narrowed ? ' ' + Hx('SayThatTheseFiltersKeep1sn4', "that these filters keep") : '', n(r.window))
        : r.narrowed ? Hx('SayTheAverageOfTheLatestRatingsThatTheseFilters1ben', "The average of the latest {} ratings that these filters keep. {} of them in all.", n(r.window), n(roll.total))
        : Hx('SayTheAverageOfTheLatestRatingsOfTheListingsGen9wap', "The average of the latest {} ratings of the listings Genie is on for, from every channel. {} ratings in all.", n(r.window), n(roll.total)))
      : r.genie === 0 ? Hx('SayGenieIsOnForNoListingYetTurnItOnInRatingsAre90uv', "Genie is on for no listing yet. Turn it on in {}: ratings are counted for the listings Genie is on for.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>')
      : Hx('SayNoRatingsYetTheyComeFromTheGuestReviewsYourC1809', "No ratings yet. They come from the guest reviews your connections bring in: set Guest Reviews to Read for them in {}.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>')) + '</p></div>' + (roll.of ? rtMix(r) + rtSpread(r) : '');
    // a window chosen on Listings is of each listing, so it is not carried to another tab, nor theirs to it
    const keep = rt.q.window && r.tab !== 'listings' ? '&window=' + rt.q.window : '';
    const bar = '<div class="tabs rttabs" role="tablist">' + tabs.map(t => '<a data-keep role="tab" href="' + urlOf('channels') + (t[0] === 'ratings' ? (keep ? '?' + keep.slice(1) : '') : '?tab=' + t[0] + (t[0] === 'listings' ? '' : keep)) + '"' + (t[0] === r.tab ? ' aria-current="page"' : '') + '><span>' + t[1] + '</span></a>').join('') + '</div>';
    ready = () => { rtWatch(); rtPoll(); };
    return appHead('Channels') + '<div class="pf rt">' + headline + bar + (roll.of ? rtWindows(r) : '') + rtReadBar(r) + (r.tab === 'ratings' ? rtFilters(r) + '<div id="rtout">' + rtList(r) + '</div>' : r.tab === 'patterns' ? rtPatterns(r) : r.rows.length ? rtTable(r) : empty(Tx('SayNothingHere', "Nothing here"), '')) + '</div>';
  };
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-rtopen]')) { e.preventDefault(); rtOpen(e.target.dataset.rtopen); } });
  // a filter chosen: the page at that address, so it can be kept, sent, and gone back from
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('#rtf'); if (!f) return; const d = new FormData(f), score = d.get('score') || '', pat = String(d.get('pattern') || '').split(':');
    const range = score === 'range' && rtScoreNow(rt.q) === 'range' && d.get('min') !== null ? { min: String(d.get('min') || '1'), max: String(d.get('max') || '10'), below: '' } : rtScoreSet(score);
    go(urlOf('channels') + rtQuery({ tab: 'ratings', channel: d.get('channel') || '', connection: d.get('connection') || '', listing: d.get('listing') || '', ...range, pattern: pat[0] || '', feel: pat[0] ? pat[1] || 'lacking' : '', todo: d.get('todo') ? '1' : '', skip: '' }), true); });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-rtclear]')) { e.preventDefault(); return go(urlOf('channels') + (rt.q.window ? '?window=' + rt.q.window : ''), true); }
    const bar = e.target.closest('[data-rtbar]'); if (bar) { e.preventDefault(); return rtBarOpen(Number(bar.dataset.rtbar)); }
    const open = e.target.closest('[data-rtopen]'), read = e.target.closest('[data-rtread]'), stop = e.target.closest('[data-rtstop]'), task = e.target.closest('[data-rttask]');
    if (open) { e.preventDefault(); return rtOpen(open.dataset.rtopen); }      // a rating opens in its window, which leads on to its own page
    if (read || stop) {
      e.preventDefault(); (read || stop).disabled = true;
      const r = await post('/api/channels/read', stop ? { stop: true } : {}).catch(() => null);
      if (!r || !r.ok) { (read || stop).disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      return render();
    }
    if (task) {
      e.preventDefault(); const what = task.dataset.do, one = task.closest('[data-rtone]');
      // setting a suggestion aside takes it away, so it is asked once more; it can be brought back
      if (what === 'dismiss' && !(await sure(Tx('SayDismissThisSuggestedTask2wsx', "Dismiss this suggested task?"), Tx('SayDismissIt', "Dismiss it"), Tx('SayItStaysWithItsRatingMarkedAsDismissedAndCanB0vmc', "It stays with its rating, marked as dismissed, and can be brought back.")))) return;
      task.disabled = true;
      const r = await post('/api/channels/task', { tag: task.dataset.rttask, do: what }).catch(() => null);
      if (!r || !r.ok) { task.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      toast(what === 'make' ? Tx('SayItIsATaskNowGivenToYou3iq5', "It is a task now, given to you") : what === 'dismiss' ? Tx('SayDismissed', "Dismissed") : Tx('SayBroughtBack', "Brought back"), what === 'make' ? '/' + r.tag : undefined, what === 'make' ? Tx('SayOpenTheTask', "Open the task") : undefined);
      if (one) await rtOpen(one.dataset.rtone);
      if (route()[0] === 'channels') render();
    }
  });

