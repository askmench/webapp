  /* Reviews, the app born @Channels. It opens on the tab Sentiment (3900252.page.sentiment.js): how guests feel about their stays, added up. Then every review in a table (3900252.page.table.js), and the same
     reviews added up by listing, by whoever cleaned, by what lies behind them, by channel and by connection. What they are narrowed by, and what they count over, holds for every tab, and goes along from one
     to the next. All of it is part of the address, so it can be kept or sent. What somebody who cleans sees is in 3900252.page.cleaned.js. */
  // They are ranked by when they were received: the latest is number 1. What counts is the latest 100, or as many as were chosen, or those of some days; a line in the table says where those end, and the reviews
  // under it no longer count. A review opens on what it is tied to (its listing, reservation and guest), why it was given, and the tasks suggested from it.
  const RT_MANY = ['tag', 'listing', 'channel', 'connection', 'cleaner'], RT_SCOPE = [...RT_MANY, 'status', 'by', 'window', 'range', 'from', 'to'], RT_KEYS = ['tab', ...RT_SCOPE, 'each', 'unit', 'min', 'max', 'below', 'pattern', 'feel', 'todo', 'ticked', 'sort', 'turn', 'inwindow'];
  const RT_LATEST = ['sentiment', 'ratings', 'patterns'], rtRated = () => menuChoices('ReviewCategories').map(e => e.key), rtSorts = () => ['came', 'wrote', 'rating', ...rtRated()];      // the tabs where the latest so many count; what guests rate beside the whole stay, each by its number, in the order Mench has them; and what the table can be in the order of
  const rt = { q: { tab: 'sentiment' }, eye: null, turn: 0, lined: false, size: 100, poll: 0, only: new Set(), data: null };
  const rtWords = o => { const sp = new URLSearchParams(); for (const k of [...RT_KEYS, 'skip', 'all', 'tz']) if (o[k]) sp.set(k, o[k]); return sp.toString(); };
  const rtZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
  const rtAsk = (extra = {}) => '/api/channels?' + rtWords({ ...rt.q, ...extra, tz: rtZone() });      // what is asked of the server
  // an address in this app, safe for HTML: what narrows every tab goes along. It says nothing of the tab the app opens on
  const rtTo = (extra = {}) => { const o = { ...Object.fromEntries(RT_SCOPE.map(k => [k, rt.q[k]])), ...extra }, w = rtWords({ ...o, tab: o.tab === 'sentiment' ? '' : o.tab }); return urlOf('channels') + (w ? '?' + w : ''); }, rtHref = extra => esc(rtTo(extra));
  const rtList = k => String(rt.q[k] || '').split(',').filter(Boolean), rtHow = k => k === 1 ? Tx('Say1Review6qjh', "1 {review}") : Tx('SayReviews6etb', "{} {reviews}", n(k));
  const rtTen = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  // The app's main number as a share of a perfect 10: at the top of the page and beside the app's entry in the menu.
  // Under that top line every rating and every average stays out of 10.
  const rtPct = v => v === null || v === undefined ? '–' : Math.round(v * 10) + '%';
  // high, middling or low, by the number as it is written: one that reads as the lowest good enough is never a low one
  const rtHigh = v => { const at = Math.round(v * 10) / 10; return at >= decides('RatingThatIsGood') ? 'hi' : at >= decides('RatingThatIsLow') ? 'mid' : 'lo'; };
  const rtScore = (v, cls, said = rtTen) => '<span class="rtscore' + (cls ? ' ' + cls : '') + (v === null || v === undefined ? ' none' : ' ' + rtHigh(v)) + '">' + said(v) + '</span>';
  const rtDay = t => { if (!t) return ''; try { return new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
  // what the guest ticked beside their scores: what pleased them, and what did not
  const rtTicks = x => (x.ticked || []).map(t => '<span class="rtchip ' + (t.feel > 0 ? 'praise' : 'lack') + '" title="' + esc(t.feel > 0 ? Tx('SayLiked2vb3', "Liked: {}", t.name) : Tx('SayDisliked0tm9', "Disliked: {}", t.name)) + '">' + esc(t.name) + '</span>').join('');
  const rtChip = z => '<i class="rtchip ' + (z.feel > 0 ? 'praise' : 'lack') + '" title="' + esc(z.feel > 0 ? Tx('SayPraised3alh', "Praised: {}", z.name) : Tx('SayLacking88w3', "Lacking: {}", z.name)) + '">' + (z.cover && !/\bfa-/.test(z.cover) ? '<span aria-hidden="true">' + esc(z.cover) + '</span>' : '') + esc(z.name) + '</i>';
  // the line that says where the ratings that count end: drawn once, before the first rating past the window
  const rtLine = () => '<li class="rtline" role="separator"><span>' + Hx('SayUpToHereTheLatestRatingsTheyMakeUpYourRating4h2z', "Up to here, the latest {} {ratings}: they make up your {rating}. From here down, {a rating} no longer counts toward it.", n(rt.size)) + '</span></li>';
  const rtMore = r => r.more ? '<div class="rtmore" data-rtmore="' + r.more + '" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>' : '';
  /* The line under the tabs: what the reviews count over, the window Filters, and what is chosen in it, each a chip that is pressed to let it go. On Listings the latest so many of each listing count; the tabs that add
     everything up count all there are until days are chosen */
  // what is chosen in the window Filters: each as it is said, and what the address says without it
  function rtChosen(r) {
    const q = rt.q, o = r.over || {}, c = r.chosen || {};
    return [...RT_MANY.flatMap(k => (c[k] || []).map(x => [x.name || Tx('SayNoChannelNamed', "No {channel} named"), { [k]: rtList(k).filter(v => low(v) !== low(x.h)).join(',') }])), ...(q.status ? [[menuSay('ReviewsOfWhichListings', q.status), { status: '' }]] : []),
      ...(q.by ? [[menuSay('ReviewDates', q.by), { by: '' }]] : []), ...(o.custom ? [[o.from === o.to ? pfDay(o.from, true) : pfDay(o.from, true) + ' – ' + pfDay(o.to, true), { from: '', to: '' }]] : [])];
  }
  // everything that may leave a review out now: each as it is said, and what the address says without it. In those words a search that is kept under a name says what it shows, too (page/keptviews.js)
  function rtNarrows(r) {
    const q = rt.q, o = r.over || {}, table = r.tab === 'ratings', score = table ? rtScoreNow(q) : '', named = menuChoices('RatingsScore').flatMap(e => [e, ...(e.kids || [])]).find(e => e.key === score), why = (r.patterns || []).find(x => x.key === q.pattern);
    return [...rtChosen(r).filter(([, to]) => !('by' in to)), ...(o.range && !o.custom ? [[Tx('SayOver', "Over") + ': ' + ((o.ranges || []).find(w => w.h === o.range) || { name: o.range }).name, { range: '' }]] : []), ...(score ? [[menuSay('ReviewColumns', 'rating') + ': ' + (score === 'range' ? (q.min || '1') + ' – ' + (q.max || '10') : named ? named.name : score), { min: '', max: '', below: '' }]] : []),
      ...(table && q.pattern ? [[menuSay('ReviewColumns', 'why') + ': ' + (why ? why.name : q.pattern), { pattern: '', feel: '' }]] : []), ...(table && q.todo ? [[Tx('SayWithASuggestedTask', "With a suggested {task}"), { todo: '' }]] : []), ...(table && q.inwindow ? [[Tx('SayOnlyThoseThatCount', "Only those that count"), { inwindow: '' }]] : [])];
  }
  viewWords('channels', () => (rt.data && rt.data.ok ? rtNarrows(rt.data).map(([says]) => says) : []));
  // where no review is left, all of that in the red box of every page (page/narrow.js). This one keeps it in its address by itself, so each is a link
  function rtNone(r) {
    const q = rt.q, at = to => 'href="' + rtHref({ ...q, skip: '', ...to }) + '" data-keep', on = rtNarrows(r);
    return on.length ? fitBox({ on: on.map(([label, to]) => [label, at(to)]), all: at(Object.fromEntries(RT_KEYS.filter(k => !['tab', 'sort', 'turn', 'each', 'unit'].includes(k)).map(k => [k, '']))) }) : empty(Tx('SayNoRatingsHere', "No {ratings} here"), '');
  }
  function rtBar(r) {
    const q = rt.q, o = r.over || { ranges: [] }, latest = RT_LATEST.includes(r.tab), each = r.tab === 'listings', now = o.range ? 'range=' + o.range : latest ? 'window=' + r.window : each ? 'each=' + r.each : '', chose = o.range || (latest && q.window) || (each && q.each);
    const over = pfPill('data-rtover', Hx('SayOver', "Over"), [...(latest ? r.windows.map(k => ['window=' + k, Hx('SayTheLatest5304', "the latest {}", n(k))]) : each ? r.eaches.map(k => ['each=' + k, Hx('SayTheLatestOfEach1fh9', "the latest {} of each", n(k))]) : [['', Hx('SayAll', "All")]]), ...o.ranges.filter(w => latest || each || w.kind !== 'all').map(w => ['range=' + w.h, esc(w.name)])], now, chose ? '-' : now);
    const chips = rtChosen(r).map(([label, to]) => '<a data-keep class="pfchip on" href="' + rtHref({ ...q, skip: '', ...to }) + '" aria-label="' + esc(Tx('SayLetGoOf7tta', "Let go of {}", label)) + '">' + esc(label) + icon('times') + '</a>'), on = RT_MANY.filter(k => ((r.chosen || {})[k] || []).length).length + [q.status, q.by, o.custom].filter(Boolean).length;
    return '<div class="fline rvbar" data-viewsat role="group" aria-label="' + Hx('SayFilters', "Filters") + '">' + over + '<button type="button" class="pfchip" data-rtfilters aria-haspopup="dialog">' + icon('filter') + '<span>' + esc(W('ReviewFilters')) + '</span>' + (on ? '<b class="rvbadge">' + on + '</b>' : '') + '</button>' + chips.join('')
      + (on > 1 ? '<a data-keep class="pfchip clear" href="' + rtHref({ ...q, ...Object.fromEntries([...RT_MANY, 'status', 'by', 'from', 'to'].map(k => [k, ''])), skip: '' }) + '">' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</a>' : '') + '</div>';
  }
  /* The window Filters: a part for each thing the reviews can be narrowed by (@ReviewFilters), open where something in it is chosen. Read before it opens (page/onewindow.js) */
  rtFilterOpen = windowOnce(rtFilterOpen);
  async function rtFilterOpen() {
    const r = await ask(rtAsk({ tab: 'filters', skip: '' })); if (!r || !r.filters) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const q = rt.q, o = r.over || {}, f = r.filters, is = (k, h) => rtList(k).some(v => low(v) === low(h));
    const some = k => (f[k] || []).length < (k === 'connection' ? 2 : 1) ? '' : sapSome('rt' + k, f[k].map(x => ({ h: x.h, t: x.name || Tx('SayNoChannelNamed', "No {channel} named"), about: rtHow(x.n) })), f[k].filter(x => is(k, x.h)).map(x => x.h));
    const one = (name, list, now, count = {}) => '<div class="rvone" role="radiogroup" aria-label="' + esc(W(list)) + '">' + menuChoices(list).map(e => '<label class="saptick"><input type="radio" name="' + name + '" value="' + esc(e.key) + '"' + (e.key === (now || '') ? ' checked' : '') + '><span><b>' + esc(e.name) + '</b><small>' + esc([e.about, count[e.key] === undefined ? '' : rtHow(count[e.key])].filter(Boolean).join(' ')) + '</small></span></label>').join('') + '</div>';
    const day = (name, label, v) => '<label><span>' + label + '</span><input class="field" type="date" name="' + name + '" value="' + esc(v || '') + '"></label>', on = { status: q.status ? 1 : 0, date: (q.by ? 1 : 0) + (o.custom ? 1 : 0) };
    const inside = { status: () => one('status', 'ReviewsOfWhichListings', q.status, f.status), date: () => one('by', 'ReviewDates', q.by) + '<div class="rvdays">' + day('from', Hx('SayFrom', "From"), o.custom ? o.from : '') + day('to', Hx('SayTo', "To"), o.custom ? o.to : '') + '</div>' };
    const d = dialog(W('ReviewFilters'), pic('ReviewFilters', 'filter'), '<div>' + menuChoices('ReviewFilters').map(e => { const html = inside[e.key] ? inside[e.key]() : some(e.key), k = inside[e.key] ? on[e.key] : rtList(e.key).length; return !html ? '' : '<details class="rvf" data-rvf="' + e.key + '"' + (k ? ' open' : '') + '><summary>' + coverIcon(e.cover, 'filter') + '<span><b>' + esc(e.name) + '</b><small>' + esc(e.about) + '</small></span>' + (k ? '<i class="rvbadge">' + k + '</i>' : '') + '</summary>' + html + '</details>'; }).join('')
      + '</div><p class="rvclear"><button type="button" class="linkish" data-rtnone>' + Hx('SayClearAll', "Clear all") + '</button></p>' + dlgEnd(Tx('SayShowTheReviews', "Show the {reviews}")), { save: 'reviewfilters' });
    d.classList.add('rtdlg'); d.addEventListener('close', () => d.classList.remove('rtdlg'), { once: true }); return d;
  }
  saves.reviewfilters = async (form, f) => {
    const from = String(f.get('from') || ''), to = String(f.get('to') || ''), today = dayOf(new Date()), days = from || to ? { from: from || to, to: to || (from > today ? from : today) } : { from: '', to: '' };
    if (days.from > days.to) return Tx('SayTheFirstDayIsAfterTheLastOne1kcz', "The first day is after the last one.");
    const many = Object.fromEntries(RT_MANY.map(k => { const box = form.querySelector('[data-sapsome="rt' + k + '"]'); return [k, box ? [...box.querySelectorAll('.sapticks input:checked')].map(x => x.value).join(',') : rt.q[k] || '']; }));
    $('dlg').close(); go(rtTo({ ...rt.q, ...many, status: f.get('status') || '', by: f.get('by') || '', ...days, ...(days.from ? { window: '', range: '' } : {}), skip: '' }), true);
  };
  // the rating filter, as one menu: this and up, below this, one rating, or between two
  const rtScoreNow = q => q.below ? 'lt' + q.below : q.min && q.max ? (q.min === q.max ? 'eq' + q.min : 'range') : q.min ? 'ge' + q.min : q.max ? 'range' : '';
  const rtScoreSet = v => v === 'range' ? { min: rt.q.min && rt.q.min !== rt.q.max ? rt.q.min : '1', max: rt.q.max && rt.q.min !== rt.q.max ? rt.q.max : '8', below: '' } : /^ge\d+$/.test(v) ? { min: v.slice(2), max: '', below: '' } : /^lt\d+$/.test(v) ? { min: '', max: '', below: v.slice(2) } : /^eq\d+$/.test(v) ? { min: v.slice(2), max: v.slice(2), below: '' } : { min: '', max: '', below: '' };
  // the table, narrowed further, of the reviews that count alone: where a number or a bar of the tab Sentiment leads
  const rtShow = extra => rtHref({ tab: 'ratings', inwindow: '1', ...extra });
  // Perfect and imperfect: how many of those that count are a 10 out of 10, and how many are anything else. The goal is
  // always a 10. A press on one shows those reviews.
  function rtMix(r) {
    const m = r.mix; if (!m || !(m.perfect + m.imperfect)) return '';
    return '<div class="rtmix" role="group" aria-label="' + Hx('SayPerfectAndImperfect', "Perfect and imperfect") + '"><a class="perfect" href="' + rtShow(rtScoreSet('eq10')) + '"><b>' + n(m.perfect) + '</b><span>' + Hx('SayPerfect6ww4', "perfect") + '</span></a>'
      + '<a class="imperfect" href="' + rtShow(rtScoreSet('lt10')) + '"><b>' + n(m.imperfect) + '</b><span>' + Hx('SayImperfect4yto', "imperfect") + '</span></a><small>' + Hx('SayAPerfectRatingIsA10OutOf102hmc', "A perfect {rating} is a 10 out of 10.") + '</small></div>';
  }
  // The spread of those that count over 1 to 10: a bar a rating, its height how many got it. The pointer says how many. A press
  // leads to those reviews; for whoever cleaned, who has no table, it opens them in a window, without leaving the page.
  function rtSpread(r) {
    const s = r.spread; if (!s || !s.some(Boolean)) return '';
    const most = Math.max(...s), of = s.reduce((t, v) => t + v, 0);
    return '<div class="rtspread" role="group" aria-label="' + esc(Tx('SayHowTheLatestRatingsSpreadOver1To109nxj', "How the latest {} {ratings} spread over 1 to 10", n(of))) + '">' + s.map((v, i) => { const k = i + 1, said = v === 1 ? Tx('Say1RatingOfAmongTheLatest215j', "1 {rating} of {} among the latest {}", k, n(of)) : Tx('SayRatingsOfAmongTheLatest0f4f', "{} {ratings} of {} among the latest {}", n(v), k, n(of));
      const inside = '<span class="rtbn">' + (v ? n(v) : '') + '</span><span class="rtbf" style="height:' + (v ? Math.max(4, Math.round(v / most * 100)) : 0) + '%"></span><span class="rtbk">' + k + '</span>', as = ' class="rtbar' + (k === 10 ? ' hi' : k >= decides('RatingThatIsLow') ? ' mid' : ' lo') + '" title="' + esc(said) + '" aria-label="' + esc(said) + '"';
      return !v ? '<span' + as + '>' + inside + '</span>' : r.mine ? '<button type="button" data-rtbar="' + k + '"' + as + '>' + inside + '</button>' : '<a href="' + rtShow(rtScoreSet('eq' + k)) + '"' + as + '>' + inside + '</a>'; }).join('') + '</div>';
  }
  // the ratings of one bar, in a window: the latest that count that got that rating, each opening as any rating does
  rtBarOpen = windowOnce(rtBarOpen);                        // read before its window opens (page/onewindow.js)
  async function rtBarOpen(k) {
    const at = skip => ask(rtAsk({ tab: 'ratings', min: String(k), max: String(k), inwindow: '1', skip })), r = await at('');
    if (!r || !r.rows) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const all = r.rows.slice(); let next = r.more; while (next) { const m = await at(String(next)); if (!m || !m.rows) break; all.push(...m.rows); next = m.more; }
    const d = dialog(all.length === 1 ? Tx('Say1RatingOfAmongTheLatest215j', "1 {rating} of {} among the latest {}", k, n(r.window)) : Tx('SayRatingsOfAmongTheLatest0f4f', "{} {ratings} of {} among the latest {}", n(all.length), k, n(r.window)), icon('star'), '<ul class="rtlist rtbarlist">' + (() => { const was = rt.lined; rt.lined = true; const html = all.map(rtMineRow).join(''); rt.lined = was; return html; })() + '</ul><div class="row"><button type="button" class="btn" data-close autofocus>' + Hx('SayClose', "Close") + '</button></div>');
    d.classList.add('rtdlg'); d.addEventListener('close', () => d.classList.remove('rtdlg'), { once: true });
  }
  // what is read, and what is not yet: a run reads the ratings on the member's own AI key
  function rtReadBar(r) {
    const g = r.reading, on = g && g.state === 'running';
    if (on) return '<div class="rtread on" id="rtread" role="status"><span class="pagespin" aria-hidden="true"></span><span>' + (g.of ? Hx('SayReadingYourRatingsForWhatLiesBehindThemOfRea57os', "Reading your {ratings} for what lies behind them: {} of {} read, {} {tasks} suggested so far.", n(g.done), n(g.of), n(g.tasks)) : Hx('SayReadingYourRatingsStarting0s38', "Reading your {ratings}: starting.")) + '</span><button type="button" class="btn small line" data-rtstop>' + Hx('SayStop', "Stop") + '</button></div>';
    if (!r.unread) return '';
    return '<div class="rtread" id="rtread"><span>' + (r.unread === 1 ? Hx('Say1RatingHasNotBeenReadYetForWhatLiesBehindIt1nq9', "1 {rating} has not been read yet for what lies behind it.") : Hx('SayRatingsHaveNotBeenReadYetForWhatLiesBehindTh8ft4', "{} {ratings} have not been read yet for what lies behind them.", '<b>' + n(r.unread) + '</b>')) + ' ' + Hx('SayAnAIModelYouConnectedReadsThemOnYourOwnKeyMa75m4', "{An AI model} you connected reads them on your own key, maps each to a pattern, and suggests what to do.")
      + (g && g.why ? ' <span class="bad">' + Hx('SayTheLastReadingStopped9sbz', "The last reading stopped: {}", esc(g.why)) + '</span>' : '') + '</span><button type="button" class="btn small" data-rtread>' + icon('lightbulb') + '<span>' + Hx('SayReadThem', "Read them") + '</span></button></div>';
  }
  // while a reading is under way its line is kept up to date, and the page is drawn again when it ends
  function rtPoll() {
    clearTimeout(rt.poll); if (!$('rtread') || !$('rtread').classList.contains('on')) return;
    const mine = rt.turn;
    rt.poll = setTimeout(async () => {
      const r = await ask('/api/channels?tab=connections');
      if (mine !== rt.turn || !$('rtread')) return;
      if (r && (!r.reading || r.reading.state !== 'running')) return render();
      if (r) { const span = $('rtread').children[1], g = r.reading; if (span && g.of) span.innerHTML = Hx('SayReadingYourRatingsForWhatLiesBehindThemOfRea57os', "Reading your {ratings} for what lies behind them: {} of {} read, {} {tasks} suggested so far.", n(g.done), n(g.of), n(g.tasks)); }
      rtPoll();
    }, 3000);
  }
  // Patterns: what lies behind the ratings, added up, the one that costs the most among the latest first
  function rtPatterns(r) {
    const to = (extra, label) => '<a href="' + rtHref({ tab: 'ratings', ...extra }) + '">' + label + '</a>', none = '<span class="dim">0</span>';
    const th = list => '<thead><tr>' + list.map(c => '<th scope="col"' + (c[1] ? ' class="num"' : '') + '>' + c[0] + '</th>').join('') + '</tr></thead>';
    return '<p class="pfrsum rtsum">' + Hx('SayOfRatingsAreReadWhatGuestsFoundLackingByPatt3ur5', "{} of {} {ratings} are read. What {guests} found lacking, by pattern: the ones that cost the most among the latest {} come first.", '<b>' + n(r.read) + '</b>', n(r.total), n(r.rolling.of)) + '</p>'
      + (r.rows.length ? '<div class="pftable rttab"><table>' + th(menuPairs('RatingsPatternColumns', { lacking: 1, latest: 1, average: 1, praised: 1, suggested: 1, made: 1, done: 1 }, { latest: [n(r.rolling.of)] }).map(p => [p[1], p[2]])) + '<tbody>'
        + r.rows.map(x => '<tr>' + menuCells('RatingsPatternColumns', { pattern: '<th scope="row"><span class="rtpn">' + (x.cover && !/\bfa-/.test(x.cover) ? '<span aria-hidden="true">' + esc(x.cover) + '</span>' : '') + (x.lacking ? to({ pattern: x.key, feel: 'lacking' }, esc(x.name)) : to({ pattern: x.key, feel: 'praised' }, esc(x.name))) + '</span><small>' + esc(x.about) + '</small>'
          // what was suggested for it most often, and where it was found lacking most: the pattern's fix across the board
          + (x.fixes && x.fixes.length ? '<span class="rtfix">' + icon('lightbulb') + '<span>' + x.fixes.map(f => esc(f.title) + (f.n > 1 ? ' <small>' + Hx('SayTimes7sk0', "{} times", n(f.n)) + '</small>' : '')).join('<br>') + '</span></span>' : '')
          + (x.at && x.at.length ? '<span class="rtat">' + Hx('SayMostAt7jvp', "Most at: {}", x.at.map(o => to({ listing: o.h, pattern: x.key, feel: 'lacking' }, esc(o.t)) + ' <small>' + n(o.n) + '</small>').join(', ')) + '</span>' : '')
          // and which of the words Airbnb offers to tick count toward it
          + (x.ticks && x.ticks.length ? '<span class="rtat">' + Hx('SayTicked33c4', "Ticked: {}", x.ticks.map(k => to({ ticked: k.h }, esc(k.name)) + ' <small>' + n(k.n) + '</small>').join(', ')) + '</span>' : '') + '</th>',
          lacking: '<td class="num">' + (x.lacking ? to({ pattern: x.key, feel: 'lacking' }, n(x.lacking)) : none) + '</td>', latest: '<td class="num">' + (x.counting ? '<b>' + n(x.counting) + '</b>' : none) + '</td>', average: '<td class="num">' + (x.lacking ? rtScore(x.rating) : '<span class="dim">–</span>') + '</td>',
          praised: '<td class="num">' + (x.praised ? to({ pattern: x.key, feel: 'praised' }, n(x.praised)) : none) + '</td>', suggested: '<td class="num">' + (x.open ? to({ pattern: x.key, todo: '1' }, n(x.open)) : none) + '</td>', made: '<td class="num">' + (x.made ? n(x.made) : none) + '</td>', done: '<td class="num">' + (x.done ? n(x.done) : none) + '</td>' }) + '</tr>').join('') + '</tbody></table></div>'
        : empty(Tx('SayNoPatternYet', "No pattern yet"), Tx('SayPatternsShowOnceYourRatingsAreRead3dix', "Patterns show once your {ratings} are read.")));
  }
  // One rating, opened: where it stands, what it is tied to, why it was given, and the tasks suggested from it
  const rtAt = (h, label) => '<a class="at" href="/@' + esc(h) + '" data-glance="@' + esc(h) + '">' + esc(label) + '</a>';
  function rtTaskRow(t) {
    const st = t.state, tag = esc(t.tag);
    const does = st === 'suggested' ? '<button type="button" class="btn small" data-rttask="' + tag + '" data-do="make">' + icon('check') + '<span>' + Hx('SayMakeItATask', "Make it {a task}") + '</span></button><button type="button" class="btn small line" data-rttask="' + tag + '" data-do="dismiss">' + Hx('SayDismiss', "Dismiss") + '</button>'
      : st === 'dismissed' ? '<span class="dim">' + Hx('SayDismissed', "Dismissed") + '</span><button type="button" class="btn small line" data-rttask="' + tag + '" data-do="restore">' + Hx('SayBringItBack', "Bring it back") + '</button>'
      : '<a class="btn small line" href="/' + tag + '" data-close>' + Hx('SayTask2qsu', "{Task}: {}", esc(W(st) || st)) + '</a>';
    return '<li class="rtt ' + (st === 'suggested' ? 'open' : st === 'dismissed' ? 'off' : 'made') + '"><b>' + esc(t.title) + '</b>' + (t.what ? '<p>' + esc(t.what) + '</p>' : '') + '<div class="rttd">' + (t.pattern ? rtChip({ ...t.pattern, feel: -1 }) : '') + '<span class="rttb">' + does + '</span></div></li>';
  }
  rtOpen = windowOnce(rtOpen);
  async function rtOpen(tag) {
    let r = null; try { r = await ask('/api/channels/one?rating=' + encodeURIComponent(tag) + (rt.q.window ? '&window=' + rt.q.window : '')); } catch (e) { r = null; }
    if (!r || !r.rating) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const x = r.rating, row = (label, val) => val ? '<div><dt>' + label + '</dt><dd>' + val + '</dd></div>' : '';
    const tie = { listing: x.listing ? rtAt(x.listing.h, x.listing.t) : '<span class="dim">' + Hx('SayNoneNamed', "None named") + '</span>',
      reservation: x.reservation ? rtAt(x.reservation.h, x.reservation.code || '@' + x.reservation.h) + (x.reservation.from ? ' <small class="dim">' + esc(x.reservation.from) + ' – ' + esc(x.reservation.to) + '</small>' : '') : '<span class="dim">' + (r.tied === false ? Hx('SayStillBeingRead', "Still being read") : Hx('SayNoneNamed', "None named")) + '</span>',
      guest: x.person ? rtAt(x.person.h, x.person.name) : x.guest ? esc(x.guest) : '<span class="dim">' + (r.tied === false ? Hx('SayStillBeingRead', "Still being read") : Hx('SayNoneNamed', "None named")) + '</span>',
      channel: esc(x.channel || ''),
      received: esc(rtDay(x.at)) + (x.came && rtDay(x.came) !== rtDay(x.wrote) ? ' <small class="dim">' + Hx('SayWritten0bg2', "written {}", esc(rtDay(x.wrote))) + '</small>' : ''),
      cleaned: rtCleanedBy(x),
      categories: x.sub ? menuChoices('ReviewCategories').filter(e => x.sub[e.key] !== undefined).map(e => '<span class="rtsub' + (x.sub[e.key] < 10 ? ' lo' : '') + '">' + esc(e.name) + ' <b>' + rtTen(x.sub[e.key]) + '</b></span>').join('') : '', ticked: rtTicks(x) };
    const ties = '<dl class="rtties">' + menuPairs('RatingFacts', tie).map(l => row(l[1], l[2])).join('') + '</dl>';
    const why = x.reasons.length ? '<ul class="rtwl">' + x.reasons.map(z => '<li>' + rtChip(z) + '<span>' + esc(z.why || '') + '</span></li>').join('') + '</ul>'
      : '<p class="dim">' + (x.read ? Hx('SayA10WithNoWordsNothingToRead739d', "A 10 with no words: nothing to read.") : Hx('SayNotReadYetReadYourRatingsFromTheReviewsPageT08qg', "Not read yet. Read your {ratings} from the {Reviews} page to see why it was given and what to do.")) + '</p>';
    const tasks = x.tasks.length ? '<ul class="rttl">' + x.tasks.map(rtTaskRow).join('') + '</ul>'
      : '<p class="dim">' + (!x.read ? Hx('SayNoneYetItIsNotRead9aco', "None yet: it is not read.") : x.rating >= 10 ? Hx('SayNoneA10WithNothingNamedToPutRight3yvb', "None: a 10, with nothing named to put right.") : Hx('SayNoneWasSuggested7ybb', "None was suggested.")) + '</p>';
    const stands = x.counts ? Hx('SayNumberByWhenItWasReceivedItCountsTowardYourR2vdz', "Number {} by when it was received. It counts toward your {rating}, the latest {}.", '<b>' + n(x.rank) + '</b>', n(r.window)) : Hx('SayNumberByWhenItWasReceivedItNoLongerCountsTow4iga', "Number {} by when it was received. It no longer counts toward your {rating}, the latest {}.", '<b>' + n(x.rank) + '</b>', n(r.window));
    const d = dialog(Tx('SayRating', "{Rating}"), icon('star'), '<div class="rtone" data-rtone="' + esc(x.tag) + '"><div class="rtoh">' + rtScore(x.rating, 'big') + '<span class="rtof">/10</span><p>' + stands + '</p></div>' + ties
      + (x.words ? '<blockquote class="rtsaid">' + esc(x.words) + '</blockquote>' : '<p class="dim">' + Hx('SayTheGuestWroteNothing81qh', "The {guest} wrote nothing.") + '</p>')
      + '<h3>' + Hx('SayWhatLiesBehindIt', "What lies behind it") + '</h3>' + why + '<h3>' + icon('lightbulb') + Hx('SaySuggestedTasks', "Suggested {tasks}") + '</h3>' + tasks
      + '<div class="row"><a class="btn line" href="/' + esc(x.tag) + '" data-close>' + Hx('SayOpenTheReview', "Open the {review}") + '</a>' + ((ME.places || 0) > 0 && doEntry('keepSkill').name ? '<button type="button" class="btn line" data-close data-skkeep="' + esc(x.tag) + '">' + esc(doEntry('keepSkill').name) + '</button>' : '') + '<button type="button" class="btn" data-close autofocus>' + Hx('SayClose', "Close") + '</button></div></div>');
    d.classList.add('rtdlg'); d.addEventListener('close', () => d.classList.remove('rtdlg'), { once: true });      // the window is shared: it is wide for a rating only
  }
  function rtTable(r) {
    const last = x => x.last ? rtDay(x.last) : '<span class="dim">–</span>', num$ = x => x.ratings ? n(x.ratings) : '<span class="dim">0</span>';
    const num = { listings: 'num', ratings: 'num', average: 'num', latest: 'num' }, cell = v => '<td class="num">' + v + '</td>';      // the columns are Mench's (apps/7748583.js), in the order of their list's followers
    // a row leads to its ratings: the first tab, narrowed to it
    const to = (key, v, label) => '<a href="' + rtHref({ tab: 'ratings', [key]: v }) + '">' + esc(label) + '</a>';
    if (r.tab === 'connections') return '<div class="pftable rttab"><table><thead><tr>' + menuHeads('RatingsConnectionColumns', num) + '</tr></thead><tbody>'
      + r.rows.map(x => '<tr>' + menuCells('RatingsConnectionColumns', { connection: '<th scope="row">' + to('connection', x.h, x.name) + '<small>' + esc(x.app) + '</small></th>', ratings: cell(num$(x)), average: cell(rtScore(x.rating)), latest: cell(last(x)) }) + '</tr>').join('') + '</tbody></table></div>';
    if (r.tab === 'channels') return '<div class="pftable rttab"><table><thead><tr>' + menuHeads('RatingsChannelColumns', num) + '</tr></thead><tbody>'
      + r.rows.map(x => '<tr>' + menuCells('RatingsChannelColumns', { channel: '<th scope="row">' + to('channel', x.name || '-', x.name || Tx('SayNoChannelNamed', "No {channel} named")) + '</th>', listings: cell(n(x.listings)), ratings: cell(num$(x)), average: cell(rtScore(x.rating)), latest: cell(last(x)) }) + '</tr>').join('') + '</tbody></table></div>';
    return rtGrid(r);
  }
  // Listings: one line a listing, a column a channel with its name standing upright, and in each cell the average of that
  // listing's latest ratings there; the first number is of its latest from every channel. A cell leads to those ratings.
  function rtGrid(r) {
    const cols = r.columns || [], each = r.each || 10, none = '<span class="dim">–</span>';
    const to = (x, ch) => rtHref({ tab: 'ratings', listing: x.h, ...(ch === undefined ? {} : { channel: ch || '-' }) });
    // `ch` undefined: the listing's latest from every channel
    const cell = (x, ch, c) => { if (!c || !c.n) return '<td class="rtgc' + (ch === undefined ? ' all' : '') + '">' + none + '</td>';
      const where = ch === undefined ? Tx('SayEveryChannel1laz', "every {channel}") : ch || Tx('SayNoChannelNamed', "No {channel} named"), said = Tx('SayOutOf10TheAverageOfItsLatest137z', "{}, {}: {} out of 10, the average of its latest {}", x.t, where, rtTen(c.rating), n(c.n));
      return '<td class="rtgc' + (ch === undefined ? ' all' : '') + '"><a href="' + to(x, ch) + '" title="' + esc(said) + '" aria-label="' + esc(said) + '">' + rtScore(c.rating) + (c.n < each ? '<sup>' + n(c.n) + '</sup>' : '') + '</a></td>'; };
    const head = '<thead><tr><th scope="col" class="rtgl">' + Hx('SayListing', "{Listing}") + '</th><th scope="col" class="rtgh"><span class="chv">' + Hx('SayEveryChannel', "Every {channel}") + '</span></th>'
      + cols.map(c => '<th scope="col" class="rtgh"><span class="chv">' + esc(c || Tx('SayNoChannelNamed', "No {channel} named")) + '</span></th>').join('') + '</tr></thead>';
    return '<p class="pfrsum rtsum">' + Hx('SayEachListingsAverageOverItsLatestRatingsFirst9g3y', "Each {listing}'s average over its latest {} {ratings}: first from every {channel}, then on each {channel}. A small number is how many there are when there are fewer.", n(each)) + '</p>'
      + '<div class="pftable rttab rtgrid"><table>' + head + '<tbody>'
      + r.rows.map(x => '<tr' + (x.active ? '' : ' class="off"') + '><th scope="row" class="rtgl"><a href="' + to(x) + '" title="' + esc([x.t, x.where, x.multi ? Tx('SayMultiUnit5nk1', "{Multi-unit}") : '', x.active ? '' : Tx('SayNotActive', "Not active"), x.last ? Tx('SayLatestRating18fo', "Latest {rating} {}", rtDay(x.last)) : ''].filter(Boolean).join(' · ')) + '">' + esc(x.t) + '</a></th>'
        + cell(x, undefined, { n: x.ratings, rating: x.rating }) + cols.map(c => cell(x, c, (x.per || {})[c])).join('') + '</tr>').join('') + '</tbody></table></div>' + (r.unplaced ? '<p class="hint pad">' + Hx('SayRatingsNameNoListingYourConnectionsBroughtIn0zvf', "{} {ratings} name no {listing} your {connections} brought in. They are in the {Reviews} list, and count in the average at the top.", n(r.unplaced)) + '</p>' : '');
  }
  // more of the list, read when its end comes near the screen
  function rtWatch() {
    if (rt.eye) { rt.eye.disconnect(); rt.eye = null; }
    const el = document.querySelector('[data-rtmore]'); if (!el) return;
    const more = async () => {
      if (el.dataset.busy) return; el.dataset.busy = '1';
      const mine = rt.turn; let r = null;
      try { r = await ask(rtAsk({ skip: el.dataset.rtmore })); } catch (e) { r = null; }
      if (mine !== rt.turn || !el.isConnected) return;
      if (!r || !r.rows) { delete el.dataset.busy; return; }
      const list = $('rtlist'); if (list) list.insertAdjacentHTML('beforeend', r.rows.map(r.mine ? rtMineRow : rvRow).join(''));
      grown = true; el.outerHTML = rtMore(r); rtWatch();
    };
    if (!('IntersectionObserver' in window)) { el.innerHTML = '<button type="button" class="btn line">' + esc(W('SeeMore')) + '</button>'; el.onclick = more; return; }
    rt.eye = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '0px 0px ' + Math.max(600, window.innerHeight) + 'px 0px' });
    rt.eye.observe(el);
  }
  views.channels = async () => {
    document.title = W('Channels') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const at = new URLSearchParams(location.search), of = k => String(at.get(k) || '').slice(0, 2000), one = (k, list) => list.includes(of(k)) ? of(k) : '', num = k => /^\d{1,2}(\.\d)?$/.test(of(k)) ? of(k) : '', day = k => /^\d{4}-\d{2}-\d{2}$/.test(of(k)) ? of(k) : '';
    const tabs = menuChoices('RatingsTabs'), tab = of('tab') === 'properties' ? 'listings' : tabs.some(t => t.key === of('tab')) ? of('tab') : ['min', 'max', 'below', 'pattern', 'todo', 'ticked', 'sort'].some(of) ? 'ratings' : 'sentiment';      // (an address that names no tab, and narrows what the table alone narrows, is one of the table)
    rt.q = { tab, ...Object.fromEntries(['tag', 'listing', 'channel', 'connection', 'cleaner'].map(k => [k, of(k)])), status: one('status', ['listed', 'every']), by: one('by', ['written']), window: one('window', ['10', '100', '1000']), range: of('range').replace(/[^A-Za-z0-9]/g, ''), from: day('from'), to: day('to'), each: one('each', ['10', '100', '1000']),
      unit: one('unit', ['week', 'month', 'quarter']), min: num('min'), max: num('max'), below: num('below'), pattern: of('pattern').replace(/[^A-Za-z0-9]/g, '').slice(0, 40), feel: one('feel', ['praised', 'lacking']), todo: one('todo', ['1']), ticked: /^\d{1,18}$/.test(of('ticked')) ? of('ticked') : '', sort: one('sort', rtSorts()), turn: one('turn', ['1']), inwindow: one('inwindow', ['1']) };
    if (of('property') && !rt.q.listing) rt.q.listing = of('property');
    rt.turn++;
    const r = await get(rtAsk());
    if (r && r.loading) return pfLoading('Channels', 'channels', r);
    if (!r || r.none) return pfNone('Channels'); if (r.mine) return rtMine(r);      // (somebody who reads no connection: the reviews of the stays they cleaned for)
    if (!r.ok) return appHead('Channels') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), r.error || '');
    // (the tabs are the entries of @RatingsTabs, in the order of its followers, each under its own name: apps/7748583.js)
    rt.data = r; const row = '<div class="tabs sub rttabs" role="tablist">' + tabs.map(t => '<a data-keep role="tab" href="' + rtHref({ tab: t.key }) + '"' + (t.key === r.tab ? ' aria-current="page"' : '') + '><span>' + esc(t.name) + '</span></a>').join('') + '</div>';
    const none = r.empty && !r.rolling.total ? '<div class="empty">' + (r.genie === 0 ? Hx('SayGenieIsOnForNoListingYetTurnItOnInRatingsAre90uv', "{Genie} is on for no {listing} yet. Turn it on in {}: {ratings} are counted for the {listings} {Genie} is on for.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>')
      : Hx('SayNoRatingsYetTheyComeFromTheGuestReviewsYourC1809', "No {ratings} yet. They come from the {guest} {reviews} your {connections} bring in: set {Guest Reviews} to {Read} for them in {}.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>')) + '</div>' : '';
    ready = () => { rtWatch(); rtPoll(); };
    return appHead('Channels') + '<div class="pf rt">' + row + rtBar(r) + (none || rtReadBar(r) + (r.tab === 'sentiment' ? rvSentiment(r) : r.tab === 'ratings' ? rvTable(r) : r.tab === 'patterns' ? rtPatterns(r) : r.tab === 'cleaners' ? rtCleaners(r) : r.rows.length ? rtTable(r) : rtNone(r))) + '</div>';
  };
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-rtopen]')) { e.preventDefault(); rtOpen(e.target.dataset.rtopen); } });
  // over what they count was chosen: the page at that address, so it can be kept, sent, and gone back from. Two days are chosen in the window Filters
  document.addEventListener('change', e => { const pick = e.target.closest && e.target.closest('[data-rtover]'); if (!pick) return; const [k, v] = pick.value.split('='), o = (rt.data || {}).over || { ranges: [] };
    if (k === 'range' && (o.ranges.find(w => w.h === v) || {}).kind === 'custom') return rtFilterOpen().then(d => { const part = d && d.querySelector('[data-rvf="date"]'); if (part) { part.open = true; part.querySelector('[name=from]').focus(); } });
    go(rtTo({ ...rt.q, window: '', range: '', from: '', to: '', each: '', skip: '', ...(k ? { [k]: v } : {}) }), true); });
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-rtfilters]')) return rtFilterOpen();
    if (e.target.closest('[data-rtnone]')) { const f = e.target.closest('form'); for (const x of f.querySelectorAll('.sapticks input, [data-sapevery]')) x.checked = false; for (const x of f.querySelectorAll('input[type=date]')) x.value = ''; for (const x of f.querySelectorAll('.rvone')) x.querySelector('input').checked = true; for (const x of f.querySelectorAll('.rvf .rvbadge')) x.remove(); return; }
    const bar = e.target.closest('[data-rtbar]'); if (bar) { e.preventDefault(); return rtBarOpen(Number(bar.dataset.rtbar)); }
    const open = e.target.closest('[data-rtopen]'), read = e.target.closest('[data-rtread]'), stop = e.target.closest('[data-rtstop]'), task = e.target.closest('[data-rttask]');
    if (open && !e.target.closest('a[href], .linkish')) { e.preventDefault(); return rtOpen(open.dataset.rtopen); }      // a rating opens in its window, which leads on to its own page
    if (read || stop) {
      e.preventDefault(); (read || stop).disabled = true;
      const r = await post('/api/channels/read', stop ? { stop: true } : {}).catch(() => null);
      if (!r || !r.ok) { (read || stop).disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      return render();
    }
    if (task) {
      e.preventDefault(); const what = task.dataset.do, one = task.closest('[data-rtone]');
      // setting a suggestion aside takes it away, so it is asked once more; it can be brought back
      if (what === 'dismiss' && !(await sure(Tx('SayDismissThisSuggestedTask2wsx', "Dismiss this suggested {task}?"), Tx('SayDismissIt', "Dismiss it"), Tx('SayItStaysWithItsRatingMarkedAsDismissedAndCanB0vmc', "It stays with its {rating}, marked as dismissed, and can be brought back.")))) return;
      const make = what === 'make'; goneTell(task.parentElement, { to: '/api/channels/task', body: { tag: task.dataset.rttask, do: what }, says: make ? '' : what === 'dismiss' ? Tx('SayDismissed', "Dismissed") : Tx('SayBroughtBack', "Brought back"),
        yes: r => { if (make) toast(Tx('SayItIsATaskNowGivenToYou3iq5', "It is {a task} now, given to you"), '/' + r.tag, Tx('SayOpenTheTask', "Open the {task}")); if (one && one.isConnected) rtOpen(one.dataset.rtone); } });
    }
  });

