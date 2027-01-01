  /* ---------- Reviews: every one of them, in a table ---------- */
  /* A line each, the one received last first, and a column for each thing it says. Which columns, a member chooses, and has them on every device (apps/5736774.keeps.js). A heading puts them in the order of its
     column. The latest that count stand over a line that says so; in another order, or where days were chosen, only the ones that count are here. On a phone each is a block of its own. */
  const RV_FIRST = ['came', 'wrote', 'listing', 'code', 'rating', 'words'];      // what it says where nobody chose
  const rvKept = () => { const kept = ((ME && ME.kept) || {}).columns || []; return kept.length ? kept : RV_FIRST; };
  const rvCols = () => { const has = new Set([...rvKept(), ...(rt.q.sort ? [rt.q.sort] : [])]); return menuChoices('ReviewColumns').filter(e => has.has(e.key)); };      // (what they are in the order of is said, chosen or not)
  const rvNone = '<span class="dim">–</span>', rvTime = t => t ? '<span title="' + esc(new Date(t).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })) + '">' + esc(rtDay(t)) + '</span>' : rvNone;
  // what a column says of a review, as HTML
  const rvSay = {
    came: x => rvTime(x.came), wrote: x => rvTime(x.wrote), listing: x => x.listing ? rtAt(x.listing.h, x.listing.t) : rvNone, code: x => x.reservation && x.reservation.code ? '<button type="button" class="linkish" data-pfbook="' + esc(x.reservation.h) + '">' + esc(x.reservation.code) + '</button>' : rvNone,
    rating: x => rtScore(x.rating), words: x => x.words ? '<div class="rvwords">' + esc(rvClose(x.words)) + '</div>' : rvNone, channel: x => esc(x.channel) || rvNone, guest: x => x.person ? rtAt(x.person.h, x.person.name) : esc(x.guest) || rvNone,
    why: x => x.reasons.length ? '<span class="rtwhy">' + x.reasons.map(rtChip).join('') + '</span>' : x.read ? rvNone : '<small class="dim">' + Hx('SayNotReadYet', "Not read yet") + '</small>',
    ticked: x => x.ticked ? '<span class="rtwhy">' + rtTicks(x) + '</span>' : rvNone,
    cleaned: x => esc(rtNames(rvHands(x))) || rvNone, task: x => x.open ? esc(x.tasks[0].title) + (x.open > 1 ? ' <small>' + Hx('SayAndMore9k2r', "and {} more", n(x.open - 1)) + '</small>' : '') : x.made ? '<small>' + (x.made === 1 ? Hx('Say1TaskMadeFromIt1ndz', "1 {task} made from it") : Hx('SayTasksMadeFromIt735z', "{} {tasks} made from it", n(x.made))) + '</small>' : rvNone
  };
  const rvHands = x => [...new Map((x.cleaned || []).flatMap(c => c.by).map(u => [u.h, u])).values()];
  const rvCell = (k, x) => rvSay[k] ? rvSay[k](x) : x.sub && x.sub[k] !== undefined ? rtScore(x.sub[k]) : rvNone;
  function rvRow(x) {
    const cols = rvCols(), line = !x.counts && !rt.lined ? '<tr class="rtline"><td colspan="' + (cols.length + 1) + '">' + Hx('SayUpToHereTheLatestRatingsTheyMakeUpYourRating4h2z', "Up to here, the latest {} {ratings}: they make up your {rating}. From here down, {a rating} no longer counts toward it.", n(rt.size)) + '</td></tr>' : ''; if (!x.counts) rt.lined = true;
    const what = x.counts ? Tx('SayNumberByWhenItWasReceivedItCountsTowardYourR44x4', "Number {} by when it was received. It counts toward your {rating}", n(x.rank)) : Tx('SayNumberByWhenItWasReceivedItNoLongerCountsTow2rnp', "Number {} by when it was received. It no longer counts toward your {rating}", n(x.rank));
    return line + '<tr data-rtopen="' + esc(x.tag) + '"' + (x.counts ? '' : ' class="rtpast"') + '><td class="num rvnum"><button type="button" title="' + esc(what) + '" aria-label="' + esc(what) + '">' + n(x.rank) + '</button></td>' + cols.map(e => '<td class="k-' + e.key.toLowerCase() + (rvSay[e.key] && e.key !== 'rating' ? '' : ' num') + '" data-name="' + esc(e.name) + '">' + rvCell(e.key, x) + '</td>').join('') + '</tr>';
  }
  // the headings: one that can put them in order says which way it does, and pressed again it turns them round
  function rvHead(cols) {
    const q = rt.q, first = q.by === 'written' ? 'wrote' : 'came', now = q.sort || first, time = k => k === 'came' || k === 'wrote', sorts = rtSorts();
    return '<thead><tr><th scope="col" class="num rvnum"><span aria-hidden="true">#</span><span class="vh">' + Hx('SayNumber', "Number") + '</span></th>' + cols.map(e => { const k = e.key, can = sorts.includes(k), on = can && now === k, turn = on && !q.turn ? '1' : '', up = !!q.turn === time(k);
      return '<th scope="col"' + (rvSay[k] && k !== 'rating' ? '' : ' class="num"') + (on ? ' aria-sort="' + (up ? 'ascending' : 'descending') + '"' : '') + '>' + (can ? '<a data-keep href="' + rtHref({ ...q, sort: k === first && !turn ? '' : k, turn, skip: '' }) + '">' + esc(e.name) + (on ? (up ? ' ↑' : ' ↓') : '') + '</a>' : esc(e.name)) + '</th>'; }).join('') + '</tr></thead>';
  }
  // the table's own line: a rating, what lies behind it, those with a suggested task; and which columns there are
  function rvLine(r) {
    const q = rt.q, now = rtScoreNow(q), opt = (v, label, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + label + '</option>', kidsOf = e => (e.kids || []).filter(k => k.key !== undefined), pill = (name, on, inside) => '<label class="fpill' + (on ? ' on' : '') + '"><span>' + name + '</span>' + inside + '</label>';
    // the scores offered are Mench's (@RatingsScore, apps/7748583.js), in groups: an entry with entries under it is a group
    const score = '<select name="score" aria-label="' + esc(menuSay('ReviewColumns', 'rating')) + '">' + menuChoices('RatingsScore').map(e => kidsOf(e).length ? '<optgroup label="' + esc(e.name) + '">' + kidsOf(e).map(k => opt(k.key, esc(k.name), now === k.key)).join('') + '</optgroup>' : opt(e.key, esc(e.name), now === e.key)).join('') + '</select>';
    const two = now !== 'range' ? '' : '<span class="rtrange"><input class="field" type="number" name="min" min="1" max="10" step="1" value="' + esc(q.min || '1') + '" aria-label="' + Hx('SayFromThisRating', "From this {rating}") + '"><span>' + Hx('SayTo81va', "to") + '</span><input class="field" type="number" name="max" min="1" max="10" step="1" value="' + esc(q.max || '10') + '" aria-label="' + Hx('SayToThisRating', "To this {rating}") + '"></span>';
    const pats = r.patterns || [], pat = !pats.length ? '' : pill(esc(menuSay('ReviewColumns', 'why')), q.pattern, '<select name="pattern" aria-label="' + esc(menuSay('ReviewColumns', 'why')) + '">' + opt('', Hx('SayAll', "All"), !q.pattern) + pats.flatMap(x => [opt(x.key + ':lacking', esc(x.name) + ': ' + Hx('SayLacking6t0b', "lacking"), q.pattern === x.key && q.feel !== 'praised'), opt(x.key + ':praised', esc(x.name) + ': ' + Hx('SayPraised5yo5', "praised"), q.pattern === x.key && q.feel === 'praised')]).join('') + '</select>');
    const only = q.inwindow && !q.sort && !(r.over || {}).range ? '<a data-keep class="pfchip on" href="' + rtHref({ ...q, inwindow: '', skip: '' }) + '">' + Hx('SayOnlyThoseThatCount', "Only those that count") + icon('times') + '</a>' : '', set = now || q.pattern || q.todo || q.ticked, tick = r.ticked && r.ticked.name ? '<a data-keep class="pfchip on" href="' + rtHref({ ...q, ticked: '', skip: '' }) + '" aria-label="' + esc(Tx('SayLetGoOf7tta', "Let go of {}", r.ticked.name)) + '">' + (r.ticked.feel > 0 ? Hx('SayLiked2vb3', "Liked: {}", esc(r.ticked.name)) : Hx('SayDisliked0tm9', "Disliked: {}", esc(r.ticked.name))) + icon('times') + '</a>' : '';
    return '<div class="rvtools"><form class="fline rtf" id="rtf" autocomplete="off" role="group" aria-label="' + esc(W('ReviewColumns')) + '">' + pill(esc(menuSay('ReviewColumns', 'rating')), now, score) + two + pat + (pats.length ? '<label class="pfchip rttodo"><input type="checkbox" name="todo" value="1"' + (q.todo ? ' checked' : '') + '><span>' + Hx('SayWithASuggestedTask', "With a suggested {task}") + '</span></label>' : '') + tick + only
      + (set ? '<a data-keep class="pfchip clear" href="' + rtHref({ tab: 'ratings', sort: q.sort, turn: q.turn }) + '">' + icon('times') + Hx('SayEveryReview', "Every {review}") + '</a>' : '') + '</form>'
      + '<span class="rvout"><button type="button" class="btn line small" data-rvcols aria-haspopup="dialog">' + icon('table-columns') + '<span>' + Hx('SayColumns', "Columns") + '</span></button></span></div>';
  }
  function rvTable(r) {
    const q = rt.q, shown = q.min || q.max || q.below || q.pattern || q.todo || q.ticked, cols = rvCols(); rt.lined = false; rt.size = r.window;
    const lead = shown ? Hx('SayOfRatingsFitAveragingAmongTheLatestWhichMake1dv9', "{} of {} {ratings} fit, averaging {}. Among the latest {}, which make up your {rating}: {}.", '<b>' + n(r.total) + '</b>', n(r.of), '<b>' + rtTen(r.average) + '</b>', n(r.rolling.of), '<b>' + n(r.inWindow) + '</b>')
      : r.total < r.of ? Hx('SayTheOfReviewsThatCountAveraging2oek', "The {} of {} {reviews} that count, averaging {}.", '<b>' + n(r.total) + '</b>', n(r.of), '<b>' + rtTen(r.average) + '</b>') : Hx('SayRatingsRankedByWhenTheyWereReceivedTheLatest7ikl', "{} {ratings}, ranked by when they were received: the latest is number 1.", '<b>' + n(r.total) + '</b>');
    const loose = r.untied && (r.untied.reservation || r.untied.guest) ? ' ' + [r.untied.reservation ? Hx('SayTiedToNoReservationYourConnectionsBroughtIn5d6s', "Tied to no {reservation} your {connections} brought in: {}.", n(r.untied.reservation)) : '', r.untied.guest ? Hx('SayTiedToNoGuest56te', "Tied to no {guest}: {}.", n(r.untied.guest)) : ''].filter(Boolean).join(' ') : r.tied === false ? ' ' + Hx('SayTheirReservationsAndGuestsAreStillBeingRead3nnt', "Their {reservations} and {guests} are still being read.") : '';
    return rvLine(r) + '<div id="rtout"><p class="pfrsum rtsum">' + lead + loose + '</p>' + (r.rows.length ? '<div class="pftable rttab rvtab"><table>' + rvHead(cols) + '<tbody id="rtlist">' + r.rows.map(rvRow).join('') + '</tbody></table></div>' + rtMore(r) : rtNone(r)) + '</div>';
  }
  // Which columns: each ticked is shown, in the order Mench has them
  function rvColumnsOpen() {
    const has = new Set(rvKept()); dialog(Tx('SayColumns', "Columns"), icon('table-columns'), '<p class="hint">' + Hx('SayTheyStayAsYouLeaveThemOnEveryDevice8ga2', "They stay as you leave them, on every device.") + '</p><div class="sapticks">' + menuChoices('ReviewColumns').map(e => '<label class="saptick"><input type="checkbox" name="col" value="' + esc(e.key) + '"' + (has.has(e.key) ? ' checked' : '') + '><span><b>' + esc(e.name) + '</b>' + (e.about ? '<small>' + esc(e.about) + '</small>' : '') + '</span></label>').join('') + '</div><p class="rvclear"><button type="button" class="linkish" data-rvfirst>' + Hx('SayAsTheyWereAtFirst', "As they were at first") + '</button></p>' + dlgEnd(Tx('SayShowTheseColumns', "Show these columns")), { save: 'reviewcolumns' });
  }
  saves.reviewcolumns = async (form, f) => {
    const list = f.getAll('col'); if (!list.length) return Tx('SayLeaveAtLeastOneColumn4o86', "Leave at least one column.");
    $('dlg').close(); keepSoon('columns', list.join() === RV_FIRST.join() ? [] : list, 0, true); if (rt.data && rt.data.tab === 'ratings') { const y = window.scrollY; await render(); window.scrollTo(0, y); }
  };
  // a filter of the table chosen: the page at that address
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('#rtf'); if (!f) return; const d = new FormData(f), score = d.get('score') || '', pat = String(d.get('pattern') || '').split(':');
    const range = score === 'range' && rtScoreNow(rt.q) === 'range' && d.get('min') !== null ? { min: String(d.get('min') || '1'), max: String(d.get('max') || '10'), below: '' } : rtScoreSet(score);
    go(rtTo({ ...rt.q, ...range, pattern: pat[0] || '', feel: pat[0] ? pat[1] || 'lacking' : '', todo: d.get('todo') ? '1' : '', skip: '' }), true); });
  document.addEventListener('click', e => { if (!e.target.closest) return; if (e.target.closest('[data-rvcols]')) return rvColumnsOpen();
    if (e.target.closest('[data-rvfirst]')) for (const x of e.target.closest('form').querySelectorAll('[name=col]')) x.checked = RV_FIRST.includes(x.value); });
