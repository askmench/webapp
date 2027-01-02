  /* ---------- Reviews: the tab Sentiment ---------- */
  /* How guests feel about their stays, over whatever the line under the tabs says: four numbers; what they rate, the best first, and how each of it moves; what they ticked; what they write about; how their ratings spread; the
     reviews to read first; and the homes they rate lowest. The server adds all of it up (3900252.sentiment.js). Every number and every bar leads to the reviews behind it, in the table.
     A category has the color of its place in @ReviewCategories, and keeps it whatever else is shown. Eight colors can be told apart; the ninth line, and any after it, is drawn in ink, and broken. */
  const rvHue = k => 'c' + Math.min(9, rtRated().indexOf(k) + 1);
  const rvSection = (title, about, inside, more = '') => '<section class="rvsec"><header><div><h3>' + title + '</h3>' + (about ? '<p class="hint">' + about + '</p>' : '') + '</div>' + more + '</header>' + inside + '</section>';
  // how far a number moved against the stretch before, as long: an arrow and by how much, and in words for whoever cannot see it
  function rvGap(now, was) {
    if (was === null || was === undefined || now === null) return ''; const d = Math.round((Math.round(now * 10) - Math.round(was * 10))) / 10, says = Tx('SayItWasJustBefore83wd', "It was {} just before", rtTen(was));
    return '<span class="rvgap' + (d > 0 ? ' up' : d < 0 ? ' down' : '') + '" title="' + esc(says) + '" aria-label="' + esc((d > 0 ? Tx('SayUpBy7xwi', "up by {}", d.toFixed(1)) : d < 0 ? Tx('SayDownBy8qbn', "down by {}", (-d).toFixed(1)) : Tx('SayNoChange6yb6', "no change")) + '. ' + says) + '">' + (d ? (d > 0 ? '↑ ' : '↓ ') + Math.abs(d).toFixed(1) : '=') + '</span>';
  }
  function rvSentiment(r) {
    if (!r.rolling.of) return rtNone(r);
    return rvTiles(r) + rvRated(r) + rvMoves(r) + rvTicks(r) + rvWrites(r) + rvSection(Hx('SayHowRatingsSpread', "How {ratings} spread"), Hx('SayPressABarToSeeItsReviews1dav', "Press a bar to see its {reviews}."), rtMix(r) + rtSpread(r)) + rvWorst(r) + rvLowest(r);
  }
  // Four numbers: the rating, the best and the lowest of what guests rate, and the home they rate lowest
  function rvTiles(r) {
    const cats = r.categories, best = cats[0], last = cats.length > 1 ? cats[cats.length - 1] : null, home = r.lowest[0], name = c => esc(menuSay('ReviewCategories', c.key));
    const tile = (label, big, small, to) => '<a class="rvtile" href="' + to + '"><small>' + label + '</small><b>' + big + '</b><span>' + small + '</span></a>';
    return '<div class="rvtiles">' + tile(Hx('SayAverageRating', "Average {rating}"), rtPct(r.rolling.rating), Hx('SayOutOf101kvl', "{} out of 10", rtTen(r.rolling.rating)) + ' · ' + esc(rtHow(r.rolling.of)) + rvGap(r.rolling.rating, r.was && r.was.rating), rtShow({}))
      + (best ? tile(Hx('SayBestRated', "Best rated"), name(best), rtTen(best.rating) + ' · ' + esc(rtHow(best.n)) + rvGap(best.rating, best.was), rtShow({ sort: best.key })) : '')
      + (last ? tile(Hx('SayLowestRated', "Lowest rated"), name(last), rtTen(last.rating) + ' · ' + esc(rtHow(last.n)) + rvGap(last.rating, last.was), rtShow({ sort: last.key })) : '')
      + (home ? tile(Hx('SayLowestRatedListing', "Lowest rated {listing}"), esc(home.name), rtTen(home.rating) + ' · ' + esc(rtHow(home.n)), rtShow({ listing: home.h })) : '') + '</div>';
  }
  // What they rate, the best first: a bar from 0 to 10, the number, how many gave it, and how far it moved. Some of it one site alone asks for, and then that site is named: it says as much about its guests as about the homes. Where only one site's reviews count, there is nothing to tell apart
  function rvRated(r) {
    if (!r.categories.length) return ''; const several = new Set(r.categories.flatMap(c => c.sites)).size > 1;
    return rvSection(esc(W('ReviewCategories')), Hx('SayTheBestFirstPressOneToSeeItsReviewsTheLowest5h2z', "The best first. Press one to see its {reviews}, the lowest first."), '<ol class="rvrated">' + r.categories.map((c, i) => '<li><a href="' + rtShow({ sort: c.key }) + '"><i>' + (i + 1) + '</i><b>' + esc(menuSay('ReviewCategories', c.key)) + (several && c.sites.length === 1 && c.sites[0] ? ' <small>' + Hx('SayAloneAsks8p98', "{} alone asks", esc(c.sites[0])) + '</small>' : '') + '</b>'
      + '<span class="rvb"><u class="' + rtHigh(c.rating) + '" style="width:' + (c.rating * 10).toFixed(1) + '%"></u></span>' + rtScore(c.rating) + '<small class="rvof">' + esc(rtHow(c.n)) + '</small>' + (rvGap(c.rating, c.was) || '<span class="rvgap"></span>') + '</a></li>').join('') + '</ol>');
  }
  const rvClose = words => words.replace(/\n\s*\n/g, '\n');      // what a site keeps apart by empty lines (a headline, what they liked, what they did not) stands line under line where there is little room

  /* ---------- how it moves ---------- */
  // the first day of a stretch, in short for the axis and in full for what is said of a point
  const rvAt = (day, unit, full) => { const t = new Date(day + 'T12:00:00'), y = t.getFullYear();
    return unit === 'week' ? (full ? Tx('SayWeekOf007j', "Week of {}", t.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })) : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
      : unit === 'month' ? t.toLocaleDateString(undefined, { month: full ? 'long' : 'short', ...(full || t.getMonth() === 0 ? { year: 'numeric' } : {}) }) : Tx('SayQ23jl', "Q{} {}", Math.floor(t.getMonth() / 3) + 1, y); };
  const rvLines = t => [{ key: '', name: Tx('SayWholeStay', "Whole stay"), points: t.whole }, ...menuChoices('ReviewCategories').filter(e => t.of[e.key]).map(e => ({ key: e.key, name: e.name, points: t.of[e.key] }))].map(l => ({ ...l, cls: l.key ? rvHue(l.key) : 'all', off: rt.only.size > 0 && !rt.only.has(l.key || 'all') }));
  function rvMoves(r) {
    const t = r.trend; if (t.starts.length < 2) return '';
    return rvSection(Hx('SayHowItMoves', "How it moves"), Hx('SayTheAverageOfEachStretchPressANameToSeeThatLi5u79', "The average of each stretch. Press a name to see that line alone, and another to compare."), '<div data-rvtrend>' + rvTrend(t) + '</div>', pfPill('data-rvunit', esc(W('ReviewTrendBy')), menuPairs('ReviewTrendBy').map(([k, name]) => [k, name]), t.unit, t.unit));
  }
  /* The chart is drawn in shares of its own size, so it is as wide as the page makes it, and the width of a line and the size of a word stay the same. A stretch nobody rated is passed over; a point with nobody
     on either side of it is a dot. What a stretch says is read off beside it, for every line at once (rvSays), with the arrow keys too; and all of it stands in a table under it */
  function rvTrend(t) {
    const lines = rvLines(t), all = lines.flatMap(l => l.points.map(p => p[0])).filter(v => v !== null), least = Math.min(9, Math.max(0, Math.floor(Math.min(...all)))), low$ = 10 - least > 5 ? least - least % 2 : least, last = t.starts.length - 1, x = i => i / last * 100, y = v => (10 - v) / (10 - low$) * 100;
    const ticks = Array.from({ length: 10 - low$ + 1 }, (_, i) => low$ + i).filter(v => 10 - low$ <= 5 || (10 - v) % 2 === 0), every = Math.max(1, Math.ceil(t.starts.length / 8));
    const path = l => { let d = '', open = false; l.points.forEach(([v], i) => { if (v === null) return; d += (open ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2); open = true; }); return d; }, lone = l => l.points.filter(p => p[0] !== null).length === 1 ? l.points.map(([v], i) => v === null ? '' : '<i class="rvdot ' + l.cls + '" style="left:' + x(i).toFixed(2) + '%;top:' + y(v).toFixed(2) + '%"></i>').join('') : '';
    const draw = [...lines].sort((a, b) => b.off - a.off || (a.key === '') - (b.key === ''));      // (the lines that are not asked for lie under the others)
    return '<div class="rvplot" data-rvplot="' + low$ + '" tabindex="0" role="img" aria-label="' + esc(Tx('SayHowRatingsMovedFromToTheNumbersAreInTheTable92n9', "How {ratings} moved from {} to {}. The numbers are in the table under it.", rvAt(t.starts[0], t.unit, true), rvAt(t.starts[last], t.unit, true))) + '"><div class="rvy" aria-hidden="true">' + ticks.map(v => '<span style="top:' + y(v).toFixed(2) + '%">' + v + '</span>').join('') + '</div>'
      + '<div class="rvarea">' + ticks.map(v => '<u style="top:' + y(v).toFixed(2) + '%"></u>').join('') + '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + draw.map(l => '<path class="' + l.cls + (l.off ? ' off' : '') + '" d="' + path(l) + '"/>').join('') + '</svg>' + lines.filter(l => !l.off).map(lone).join('') + '<b class="rvhair" hidden></b></div>'
      + '<div class="rvx" aria-hidden="true">' + t.starts.map((s, i) => i % every ? '' : '<span class="' + [i % (every * 2) ? 'odd' : '', x(i) > 94 ? 'end' : ''].filter(Boolean).join(' ') + '" style="left:' + x(i).toFixed(2) + '%">' + esc(rvAt(s, t.unit)) + '</span>').join('') + '</div></div>'
      + '<div class="rvkeys" role="group" aria-label="' + Hx('SayTheLinesOfTheChart', "The lines of the chart") + '">' + lines.map(l => '<button type="button" class="' + l.cls + (l.off ? ' off' : '') + '" data-rvline="' + (l.key || 'all') + '" aria-pressed="' + rt.only.has(l.key || 'all') + '"><i></i>' + esc(l.name) + '</button>').join('') + '</div>'
      + '<details class="rvgrid"><summary>' + Hx('SayTheNumbersInATable', "The numbers in a table") + '</summary><div class="pftable rttab"><table><thead><tr><td></td>' + t.starts.map(s => '<th scope="col" class="num">' + esc(rvAt(s, t.unit)) + '</th>').join('') + '</tr></thead><tbody>'
        + lines.map(l => '<tr><th scope="row">' + esc(l.name) + '</th>' + l.points.map(([v, k]) => '<td class="num">' + (v === null ? '<span class="dim">–</span>' : '<span title="' + esc(rtHow(k)) + '">' + rtScore(v) + '</span>') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></details>';
  }
  // what one stretch says, beside the line that marks it: every line's average, the highest first, with how many rated it
  function rvSays(box, i) {
    let tip = $('rvtip'); const hair = box && box.querySelector('.rvhair'); for (const x of document.querySelectorAll('.rvarea .rvat')) x.remove(); if (!box || i === null) { if (tip) tip.hidden = true; const h = document.querySelector('.rvhair'); if (h) h.hidden = true; return; }
    const t = rt.data.trend, area = box.querySelector('.rvarea').getBoundingClientRect(), left = i / (t.starts.length - 1); box.dataset.at = i; hair.hidden = false; hair.style.left = left * 100 + '%'; const lines = rvLines(t).filter(l => !l.off && l.points[i][0] !== null).sort((a, b) => b.points[i][0] - a.points[i][0]);
    hair.insertAdjacentHTML('beforebegin', lines.map(l => '<i class="rvdot rvat ' + l.cls + '" style="left:' + (left * 100).toFixed(2) + '%;top:' + ((10 - l.points[i][0]) / (10 - Number(box.dataset.rvplot)) * 100).toFixed(2) + '%"></i>').join(''));
    if (!tip) { tip = document.createElement('div'); tip.id = 'rvtip'; tip.className = 'cftip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    tip.innerHTML = '<b>' + esc(rvAt(t.starts[i], t.unit, true)) + '</b>' + (lines.map(l => '<span class="rvread ' + l.cls + '"><i></i><strong>' + rtTen(l.points[i][0]) + '</strong>' + esc(l.name) + ' <small>' + n(l.points[i][1]) + '</small></span>').join('') || '<small>' + Hx('SayNobodyRatedAStayThen90u1', "Nobody rated a stay then.") + '</small>'); tip.hidden = false;
    const at = area.left + left * area.width, w = tip.offsetWidth; tip.style.left = Math.max(8, at + 14 + w > innerWidth - 8 ? at - 14 - w : at + 14) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, area.top)) + 'px';
  }
  const rvNear = e => { const box = e.target.closest && e.target.closest('[data-rvplot]'); if (!box) return null; const a = box.querySelector('.rvarea').getBoundingClientRect(), most = rt.data.trend.starts.length - 1; return [box, Math.max(0, Math.min(most, Math.round((e.clientX - a.left) / a.width * most)))]; };
  document.addEventListener('pointermove', e => { if (!document.querySelector('[data-rvplot]')) return; const at = rvNear(e); if (at) rvSays(...at); else if (e.pointerType === 'mouse' && $('rvtip') && !$('rvtip').hidden) rvSays(null, null); });
  document.addEventListener('pointerdown', e => { if (!document.querySelector('[data-rvplot]')) return; const at = rvNear(e); if (at) rvSays(...at); else rvSays(null, null); });
  document.addEventListener('scroll', () => { if ($('rvtip') && !$('rvtip').hidden) rvSays(null, null); }, true);
  document.addEventListener('keydown', e => { const box = e.target.matches && e.target.matches('[data-rvplot]') ? e.target : null; if (!box) return; if (e.key === 'Escape') return rvSays(null, null);
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault(); const most = rt.data.trend.starts.length - 1, was = box.dataset.at === undefined ? (step > 0 ? -1 : most + 1) : Number(box.dataset.at); rvSays(box, Math.max(0, Math.min(most, was + step))); });
  document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-rvplot]')) rvSays(null, null); });
  // a name under the chart: its line alone, more of them beside it, and none pressed is all of them again
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rvline]'); if (!b) return; const k = b.dataset.rvline; if (rt.only.has(k)) rt.only.delete(k); else rt.only.add(k);
    const box = document.querySelector('[data-rvtrend]'), open = (box.querySelector('.rvgrid') || {}).open; box.innerHTML = rvTrend(rt.data.trend); box.querySelector('.rvgrid').open = open; box.querySelector('[data-rvline="' + k + '"]').focus({ preventScroll: true }); });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-rvunit]')) go(rtTo({ ...rt.q, unit: e.target.value }), true); });

  /* ---------- what they write, and where to look first ---------- */
  // What they ticked beside their scores, which Airbnb alone offers: what pleased them and what did not, what most of them ticked first, each leading to those reviews
  function rvTicks(r) {
    const t = r.ticked || { list: [] }; if (!t.list.length) return '';
    const group = (feel, name) => { const list = t.list.filter(x => x.feel === feel); return !list.length ? '' : '<div class="rvticks"><h4>' + name + '</h4><p>' + list.map(x => '<a class="rtchip ' + (feel > 0 ? 'praise' : 'lack') + '" href="' + rtShow({ ticked: x.h }) + '" title="' + esc((x.toward || []).length ? Tx('SayCountsToward63a1', "Counts toward {}", x.toward.join(', ')) : Tx('SayCountsTowardNoPatternYet', "Counts toward no pattern yet")) + '">' + esc(x.name) + ' <b>' + n(x.n) + '</b></a>').join('') + '</p></div>'; };
    return rvSection(Hx('SayWhatTheyTicked', "What they ticked"), Hx('SayAirbnbOffersItsGuestsWordsToTickBesideTheirS8g7h', "{Airbnb} offers its {guests} words to tick beside their scores: {} have some. Press one to see them.", esc(rtHow(t.of))), group(-1, Hx('SayDisliked', "Disliked")) + group(1, Hx('SayLiked', "Liked")));
  }
  // What their words are about, as an AI model of the member's read them: how many miss it to the left, how many praise it to the right, each leading to those reviews
  function rvWrites(r) {
    const w = r.written; if (!w.of.length) return ''; const most = Math.max(...w.of.flatMap(p => [p.praised, p.missed])), side = (p, k, feel, label) => '<a class="' + feel + '" href="' + rtShow({ pattern: p.key, feel }) + '"' + (k ? '' : ' tabindex="-1" aria-hidden="true"') + ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + (k ? '<b>' + n(k) + '</b><u style="width:' + (k / most * 100).toFixed(1) + '%"></u>' : '') + '</a>';
    return rvSection(Hx('SayWhatTheyWriteAbout', "What they write about"), Hx('SayYourAIModelReadTheWordsOfPressABarToSeeThem75nd', "Your {AI model} read the words of {}. Press a bar to see them.", esc(rtHow(w.read))), '<div class="rvwrites"><p aria-hidden="true"><span></span><small>' + Hx('SayMissed', "Missed") + '</small><small>' + Hx('SayPraised', "Praised") + '</small></p>'
      + w.of.map(p => '<p><span>' + (p.cover && !/\bfa-/.test(p.cover) ? '<i aria-hidden="true">' + esc(p.cover) + '</i>' : '') + esc(p.name) + '</span>' + side(p, p.missed, 'lacking', Tx('SayMissedIn9urv', "{}: missed in {}", p.name, rtHow(p.missed))) + side(p, p.praised, 'praised', Tx('SayPraisedIn2bm7', "{}: praised in {}", p.name, rtHow(p.praised))) + '</p>').join('') + '</div>');
  }
  // The reviews to read first: the lowest of them, the newer of two as low before the other. A few at first, and the rest at a press
  function rvWorst(r) {
    if (!r.worst.length) return '';
    return rvSection(Hx('SayWorstReviews', "Worst {reviews}"), Hx('SayTheLowestFirstAndOfTwoAsLowTheNewerOne8r17', "The lowest first, and of two as low the newer one."), '<ul class="rvworst' + (r.worst.length > 6 ? ' few' : '') + '">' + r.worst.map(x => '<li data-rtopen="' + esc(x.tag) + '"><p>' + rtScore(x.rating) + '<a href="' + rtHref({ tab: 'ratings', range: '', from: '', to: '', window: '', listing: x.listing.h }) + '">' + esc(x.listing.t) + '</a>' + (x.channel ? '<span class="rtchip">' + esc(x.channel) + '</span>' : '') + '<small>' + esc(rtDay(x.at)) + '</small></p>'
      + '<button type="button" class="rvsays">' + (x.words ? esc(rvClose(x.words)) : '<span class="dim">' + Hx('SayTheGuestWroteNothing81qh', "The {guest} wrote nothing.") + '</span>') + '</button></li>').join('') + '</ul>' + (r.worst.length > 6 ? '<p class="rvall"><button type="button" class="btn line small" data-rvall>' + Hx('SayShowAll3ddl', "Show all {}", n(r.worst.length)) + '</button></p>' : ''));
  }
  // The homes they rate lowest: a bar from 0 to 10, with the number and how many it is of
  function rvLowest(r) {
    if (!r.lowest.length) return '';
    return rvSection(Hx('SayLowestRatedListings', "Lowest rated {listings}"), Hx('SayPressOneToSeeItsReviews15v6', "Press one to see its {reviews}."), '<ul class="rvlow">' + r.lowest.map(x => '<li><a href="' + rtShow({ listing: x.h }) + '"><b>' + esc(x.name) + '</b><span class="rvb"><u class="' + rtHigh(x.rating) + '" style="width:' + (x.rating * 10).toFixed(1) + '%"></u></span>' + rtScore(x.rating) + '<small class="rvof">' + esc(rtHow(x.n)) + '</small></a></li>').join('') + '</ul>');
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rvall]'); if (!b) return; const list = b.closest('.rvsec').querySelector('.rvworst'); list.classList.remove('few'); b.parentElement.remove(); });
