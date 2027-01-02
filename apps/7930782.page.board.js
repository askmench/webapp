  /* What is still to come, over the lists of Payout Monitor (apps/7930782.board.js): how much of it is overdue, how much is due and how much not yet; then what is due, of how many reservations and listings, which listings it is of, and how
     long ago those reservations began. It looks at the reservations of the last days, by check-in, and at every one ahead, of every channel; other days, one tag, one channel or one status are chosen over it, stand in the address, and are kept for whoever chose
     them (RNKEEPS). A number, a listing or a column of it that is pressed shows the reservations it is made of in the list below (rn.pick), until they are let go of there. What each number and each part is called, and their order, are menus:
     @PayoutStands, @PayoutTiles and @PayoutCards */
  const rnWhole = (cents, cur) => esc(pfMoney(cents / 100, cur)), rnShort = cents => shortNum(Math.round(cents / 100)), rnMany = c => c === 1 ? Hx('Say1Reservation63da', "1 {reservation}") : Hx('SayReservations8a6i', "{} {reservations}", n(c));
  const rnOwn = (list, cur) => list.length > 1 || (list[0] && list[0].cur !== cur) ? list.map(x => rnWhole(x.cents, x.cur)).join(' + ') : '';
  // that a sum is made of several currencies, with what it is of each
  const rnGuess = (list, cur) => (list.length > 1 ? '<a href="/@' + esc(H('ExchangeRates')) + '" title="' + esc(Tx('SayAtTheAverageMarketRateOfTheDay', "At the average market rate of the day")) + '">' + Hx('SayEstimated', "Estimated") + '</a> ' + rnOwn(list, cur) : '');
  // what of it the list below shows (rn.pick): 'due', 'late', 'wait', 'now', 'later', 'paid', 'never', what a rule says nothing is to come of, 'new-paid' and its like, what changed since they last looked, 'before' the days that are looked at, 'ahead', still to begin, '@Loft', one listing, 'later@Loft', what of it is not due yet, '16-30', so many days since check-in, 'in-16-30', so many days away, or 'on-3-9', all that should be there in those days, which a week of Cash Flow leads to
  const rnPress = (which, html, cls = 'rnlk', more = '') => '<button type="button" class="' + cls + '" data-rnowed="' + esc(which) + '"' + more + '>' + html + '</button>';
  const rnSpan = b => { const year = pfToday().slice(0, 4), f = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', ...(b.from.slice(0, 4) === year && (!b.to || b.to.slice(0, 4) === year) ? {} : { year: 'numeric' }) }), [a, z] = [b.from, b.to || b.from].map(d => new Date(d + 'T12:00:00')); return !b.to ? Tx('SaySince9o0d', "Since {}", f.format(a)) : f.formatRange ? f.formatRange(a, z) : f.format(a) + ' – ' + f.format(z); };
  const rnSkill = x => '<a class="u" href="/' + esc(x.h) + '">' + esc(x.title) + '</a>';
  const rnInDays = (from, to) => !to ? Tx('SayDueInDaysOrMore9oss', "Due in {} days or more", n(from)) : from === to ? Tx('SayDueInDays5lub', "Due in {} days", n(from)) : Tx('SayDueInToDays2uhk', "Due in {} to {} days", n(from), n(to));
  function rnPicked() {
    const news = /^new-(\w+)$/.exec(rn.pick); if (news) return Tx('SaySinceYouLastLooked6lao', "{} since you last looked", menuSay('PayoutNews', news[1]));
    const on = /^on-(\d+)-(\d+)$/.exec(rn.pick), ahead = days => { const d = new Date(pfToday() + 'T12:00:00'); d.setDate(d.getDate() + Number(days)); return d.toLocaleDateString('en-CA'); }; if (on) return Tx('SayDue7p0u', "Due {}", rnSpan({ from: ahead(on[1]), to: ahead(on[2]) }));
    const b = rn.board, p = rn.pick, [, soon, from, to] = /^(in-)?(\d+)(?:-(\d+))?$/.exec(p) || []; if (p.includes('@')) return ((rn.data && rn.data.called) || p) + (p[0] === '@' ? '' : ' · ' + menuSay('PayoutStands', p.split('@')[0])); if (p === 'before') return rnSpan(b.before); if (p === 'due') return menuSay('PayoutTiles', 'owed'); if (p === 'ahead') return Tx('SayNotBegunYet', "Not begun yet");
    return soon ? rnInDays(Number(from), Number(to)) : from ? Tx('SayToDaysSinceCheckIn3i5x', "{} to {} days since check-in", n(Number(from)), n(Number(to))) : menuSay('PayoutStands', p);
  }
  // one row of what it can be narrowed to, all of it first, each with what it would leave: the channels, and how the reservations stand. None where there is but one
  function rnChips(k, list, name, says) {
    const at = low(rn.b[k]), on = x => at === low(x.id || x.name) || (!!x.name && at === low(x.name)); if (list.length < 2 && !at) return '';
    return '<div class="pfchips rnby" role="group" aria-label="' + esc(name) + '">' + [{ name: '', n: list.reduce((t, x) => t + x.n, 0), sum: list.reduce((t, x) => t + x.sum, 0) }, ...list].map(x => '<button type="button" class="pfchip" data-rn' + k + '="' + esc(x.id || x.name) + '" aria-pressed="' + on(x) + '">' + (x.name ? esc(x.name) : Hx('SayAll', "All")) + ' <i>' + says(x) + '</i></button>').join('') + '</div>';
  }
  function rnBoard() {
    const b = rn.board; if (!b) return '';
    return '<section class="rnbd"><div class="rnbh"><p>' + Hx('SayWhatYourReservationsAreStillToBringInAndWhen3bh8', "What your {reservations} are still to bring in, and when it is due") + ' <button type="button" class="pfchip" aria-haspopup="dialog" data-rnhow>' + icon('circle-info') + Hx('SayHowPayoutsWork', "How payouts work") + '</button></p>'
      + (b.tags.length ? pfPill('data-rnb="tag"', esc(menuSay('ListingsFilters', 'tag')), [['', Hx('SayAll', "All")], ...b.tags.map(t => [String(t.id || t.name), esc(t.name), t.n])], (b.tags.map(t => String(t.id || t.name)).find(v => low(v) === low(rn.b.tag))) || rn.b.tag) : '') + '<button type="button" class="fpill" aria-haspopup="dialog" data-rndays title="' + esc(Tx('SayByCheckIn4xbe', "By check-in")) + '">' + pic('PayoutDaysBack', 'calendar') + ' ' + esc(rnSpan(b)) + '</button></div><div class="rnnews" data-rnnews' + (rnNew.data && !rnNew.data.since ? ' hidden' : '') + '>' + rnNewsSays() + '</div>'
      + rnChips('by', b.channels, W('ListingChannels'), x => rnWhole(x.sum, b.cur)) + rnChips('status', b.statuses, menuSay('ReservationsFilters', 'status'), x => n(x.n) + (x.name ? ' · ' + rnWhole(x.sum, b.cur) : ''))
      + rnStands(b) + rnTiles(b) + (b.lacks.length ? '<p class="rnnote">' + icon('circle-info') + '<span>' + Hx('SayNoRateIsKnownForWhatIsOwedInItIsNotInTheSums0ehf', "No rate is known for {}: what is owed in it is not in the sums.", esc(b.lacks.map(c => c || '–').join(', '))) + '</span></p>' : '')
      + (b.before.n ? '<p class="rnnote">' + icon('circle-info') + '<span>' + (b.before.n === 1 ? Hx('Say1OlderReservationHasABalanceLeftToo9mec', "1 older {reservation} ({}) has a balance left too: {}.", esc(rnSpan(b.before)), rnWhole(b.before.sum, b.cur)) : Hx('SayOlderReservationsHaveABalanceLeftToo9fkd', "{} older {reservations} ({}) have a balance left too: {}.", n(b.before.n), esc(rnSpan(b.before)), rnWhole(b.before.sum, b.cur))) + ' ' + rnPress('before', Hx('SayShowThem', "Show them"), 'rnlk u') + '</span></p>' : '')
      + b.none.map(x => '<p class="rnnote">' + icon('circle-info') + '<span>' + (x.n === 1 ? Hx('SayNothingIsToComeOf1ReservationByTheSkill1afz', "Nothing is to come of 1 {reservation} ({}), by the {skill} {}.", rnWhole(x.sum, b.cur), rnSkill(x)) : Hx('SayNothingIsToComeOfReservationsByTheSkill7s7p', "Nothing is to come of {} {reservations} ({}), by the {skill} {}.", n(x.n), rnWhole(x.sum, b.cur), rnSkill(x))) + ' ' + rnPress('never', Hx('SayShowThem', "Show them"), 'rnlk u') + '</span></p>').join('')
      + (b.left.n || b.ahead ? '<div class="rncs">' + menuChoices('PayoutCards').map(e => { const x = RNCARDS[e.key] && RNCARDS[e.key](b); return !x ? '' : '<section class="rncd rn-' + e.key + '"><h3>' + esc(e.name) + '</h3>' + (e.about ? '<p>' + esc(e.about) + '</p>' : '') + x + '</section>'; }).join('') + '</div>' : '<p class="dim">' + Hx('SayNothingIsStillToComeOfTheReservationsOfThese9n7f', "Nothing is still to come of the {reservations} of these days.") + '</p>') + '</section>';
  }
  /* What changed since its reader last looked (changes, apps/7930782.then.js): asked for beside the overview, of the same days, tag, channel and status, and again where the overview says something else. A press on one of them lists the
     reservations it is made of. Its line is there from the start, so nothing moves as it comes; somebody who never looked before has none */
  const rnNew = { key: '', data: null };
  function rnNewsSays() {
    const r = rnNew.data; if (!r || !r.since) return ''; const its = menuChoices('PayoutNews').filter(e => r[e.key]), when = '<time title="' + esc(tmStamp(r.since)) + '">' + esc(agoWords(r.since)) + '</time>';
    return its.length ? '<span>' + Hx('SaySinceYouLastLooked4f0t', "Since you last looked, {}:", when) + '</span><div class="pfchips rnby">' + its.map(e => rnPress('new-' + e.key, '<span class="rn-' + e.key + '">' + esc(e.name) + '</span> <i>' + n(r[e.key].n) + ' · ' + rnWhole(r[e.key].sum, r.cur) + '</i>', 'pfchip', e.about ? ' title="' + esc(e.about) + '"' : '')).join('') + '</div>' : '<span>' + Hx('SayNothingChangedSinceYouLastLooked3nyx', "Nothing changed since you last looked, {}.", when) + '</span>';
  }
  async function rnNews() {
    const key = JSON.stringify([rn.b, rn.data.today, rn.board.left, rn.board.when.late.n]); if (rnNew.key === key) return; rnNew.key = key;
    const r = await ask('/api/reconciliation?news=1&' + Object.entries(rn.b).filter(x => x[1]).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')); if (rnNew.key !== key) return; if (!r || !r.ok || r.loading) { rnNew.key = ''; return; }
    rnNew.data = r; const at = document.querySelector('[data-rnnews]'); if (at) { at.hidden = !r.since; at.innerHTML = rnNewsSays(); rnMark(at); }
  }
  // All that is still to come, in one bar: what of it is overdue, what is due and what is not yet, each with its share. A press shows those
  function rnStands(b) {
    if (!b.left.n) return ''; const its = menuChoices('PayoutStands').filter(e => b.when[e.key] && (e.key !== 'wait' || b.when.wait.n)), all = its.reduce((t, e) => t + Math.max(0, b.when[e.key].sum), 0), share = e => (all ? Math.max(0, b.when[e.key].sum) / all * 100 : 0);
    return '<section class="rnst"><p><b>' + rnPress('', rnWhole(b.left.sum, b.cur)) + '</b> <span>' + (b.left.n === 1 ? Hx('SayStillToComeOf1Reservation0h21', "still to come, of 1 {reservation}") : Hx('SayStillToComeOfReservations6g7v', "still to come, of {} {reservations}", n(b.left.n))) + '</span>' + (b.left.own.length > 1 ? '<small>' + rnGuess(b.left.own, b.cur) + '</small>' : '') + '</p><span class="rnbar" aria-hidden="true">' + its.map(e => (share(e) ? '<i class="rn-' + e.key + '" style="flex-grow:' + share(e).toFixed(2) + '"></i>' : '')).join('') + '</span>'
      + '<ul>' + its.map(e => { const x = b.when[e.key]; return '<li' + (e.about ? ' title="' + esc(e.about) + '"' : '') + '>' + rnPress(e.key, '<span class="rn-' + e.key + '">' + esc(e.name) + ' <i>' + (share(e) > 0 && share(e) < 1 ? '&lt;1' : Math.round(share(e))) + '%</i></span><b>' + rnWhole(x.sum, b.cur) + '</b><small>' + rnMany(x.n) + '</small>', 'rnsh') + '</li>'; }).join('') + '</ul>'
      + (b.paid.ahead ? '<p class="dim">' + (b.paid.ahead === 1 ? Hx('Say1ReservationAheadIsPaidAlready5qfw', "1 {reservation} ahead is paid already.") : Hx('SayReservationsAheadArePaidAlready3axo', "{} {reservations} ahead are paid already.", n(b.paid.ahead))) + ' ' + rnPress('paid', Hx('SayShowThem', "Show them"), 'rnlk u') + '</p>' : '') + rnAsks(b) + '</section>';
  }
  // the tasks that ask for what is overdue (apps/7930782.tasks.js), one for each channel; and where none is open yet, the loop that is to make them, for whoever has one
  function rnAsks(b) {
    const a = b.asks; if (!a || !(a.tasks.length || (a.loop && b.when.late.n))) return '';
    return '<p class="dim">' + (a.tasks.length ? Hx('SayTasksAskForWhatIsOverdue7d23', "{Tasks} ask for what is overdue:") + ' ' + a.tasks.map(t => '<a class="u" href="/' + esc(t.h) + '">' + esc(t.name) + '</a>').join(' · ') : Hx('SayATaskIsMadeForEachChannelTheNextTimeTheLoopR5eg8', "{A task} is made for each {channel} the next time the {loop} runs.") + ' <a class="u" href="/' + esc(a.loop) + '">' + Hx('SayOpenTheLoop', "Open the {loop}") + '</a>') + '</p>';
  }
  function rnTiles(b) {
    const top = b.listings[0], one = top && top.own.length === 1 ? top.own[0] : { cents: top && top.sum, cur: b.cur }, over = html => (b.late.n ? rnPress('late', html, 'rnlk late') : '');
    const says = { owed: [rnWhole(b.sum, b.cur), over(Hx('SayOverdue1r1e', "{} overdue", rnWhole(b.late.sum, b.cur))), rnGuess(b.own, b.cur)],
      reservations: [n(b.n), over(Hx('SayOverdue1r1e', "{} overdue", n(b.late.n)))], listings: [n(b.homes), b.of ? Hx('SayOfWithReservations5jpn', "of {} with {reservations}", n(b.of)) : ''], highest: top ? [rnWhole(one.cents, one.cur), rnPress('@' + top.h, esc(top.t))] : ['–'] };
    return '<ul class="rnts">' + menuChoices('PayoutTiles').map(e => { const [v, ...more] = says[e.key] || []; return v === undefined ? '' : '<li' + (e.about ? ' title="' + esc(e.about) + '"' : '') + '><p>' + esc(e.name) + coverIcon(e.cover) + '</p><b>' + (b.n && ['owed', 'reservations'].includes(e.key) ? rnPress('due', v) : v) + '</b>' + more.filter(Boolean).map(x => '<small>' + x + '</small>').join('') + '</li>'; }).join('') + '</ul>';
  }
  // the listings something is due of, in one order: what the order is by stands first at the right of each, and the other under it
  function rnRanked(b, list, first) {
    const owed = x => x.own.map(y => rnWhole(y.cents, y.cur)).join(' + '); if (!list.length) return '';
    return '<ol class="rnrk">' + list.map(x => '<li>' + rnPress('@' + x.h, '<span class="pcn"><b>' + esc(x.t) + '</b><small>' + (x.late ? '<span class="late">' + Hx('SayOverdue1r1e', "{} overdue", n(x.late)) + '</span>' : Hx('SayNoneOverdue9c53', "none overdue")) + '</small></span><span class="rnm">' + (first === 'n' ? '<b>' + rnMany(x.n) + '</b><small>' + owed(x) + '</small>' : '<b>' + owed(x) + '</b><small>' + rnMany(x.n) + '</small>') + '</span>', 'rnr') + '</li>').join('')
      + (b.homes > list.length ? '<li class="dim">' + Hx('SayAndMore9k2r', "and {} more", n(b.homes - list.length)) + '</li>' : '') + '</ol>';
  }
  /* A column for every so many days: `cols`, each { which: what a press shows, days: what stands under it, sum, parts: [[its color, cents]], told: what it says in full, over it while it is pointed at }, and `key`, what the colors are */
  function rnColumns(name, cols, key) {
    const top = Math.max(1, ...cols.map(x => x.sum)); if (!cols.some(x => x.sum)) return '';
    return '<div class="rnag" role="group" aria-label="' + esc(name) + '">' + cols.map(x => { const told = x.told.filter(Boolean); return rnPress(x.which, '<span class="rnagb"><b>' + (x.sum ? esc(rnShort(x.sum)) : '') + '</b>' + x.parts.filter(p => p[1] > 0).map(([color, cents]) => '<i class="rn-' + color + '" style="--h:' + (cents / top).toFixed(4) + '"></i>').join('') + '</span><small>' + x.days + '</small><span class="rntip" aria-hidden="true"><b>' + told[0] + '</b>' + told.slice(1).map(t => '<small>' + t + '</small>').join('') + '</span>', '', ' aria-label="' + told.join(', ') + '"'); }).join('') + '</div><p class="rnkey">' + key + '</p>';
  }
  const rnIs = k => '<span class="rn-' + k + '">' + esc(menuSay('PayoutStands', k)) + '</span>', rnIn = (own, cur) => esc(own.length > 1 ? Tx('SayEstimated9iqq', "{}, estimated", cur) : cur);
  const RNCARDS = { most: b => rnRanked(b, b.many.map(i => b.listings[i]), 'n'), highest: b => rnRanked(b, b.listings.slice(0, b.many.length), 'sum'),
    // what is due, by how long ago the stay began: what is overdue under what is still in time
    days: b => rnColumns(menuSay('PayoutCards', 'days'), b.ages.map(x => { const days = x.ahead ? Hx('SayAhead8wrr', "ahead") : x.from === x.to ? n(x.from) : n(x.from) + '–' + n(x.to);
      return { which: x.ahead ? 'ahead' : x.from + '-' + x.to, days, sum: x.sum, parts: [['now', x.sum - x.late], ['late', x.late]], told: [x.ahead ? Hx('SayNotBegunYet', "Not begun yet") : x.to === 1 && x.from === 1 ? Hx('Say1DaySinceCheckIn86r8', "1 day since check-in") : Hx('SayDaysSinceCheckIn855d', "{} days since check-in", days), Hx('SayOutstanding7whx', "{} outstanding", rnWhole(x.sum, b.cur)), rnMany(x.n), x.late ? Hx('SayOfItOverdue9f0v', "{} of it overdue", rnWhole(x.late, b.cur)) : ''] }; }), rnIs('late') + rnIs('now') + rnIn(b.own, b.cur)),
    // what is not due yet, by how many days are left until it should be there
    soon: b => rnColumns(menuSay('PayoutCards', 'soon'), b.soon.map(x => ({ which: 'in-' + x.from + (x.to ? '-' + x.to : ''), days: x.to ? (x.from === x.to ? n(x.from) : n(x.from) + '–' + n(x.to)) : n(x.from) + '+', sum: x.sum, parts: [['later', x.sum]], told: [esc(rnInDays(x.from, x.to)), rnWhole(x.sum, b.cur), rnMany(x.n)] })), rnIs('later') + rnIn(b.when.later.own, b.cur)),
    // how it went: drawn once its days are read (rnCourseDraw)
    course: () => '<div data-rncourse class="rncv"><p class="hint" role="status">' + Hx('SayLoading', "Loading") + '</p></div>', ahead: b => (b.ahead ? rnAhead(b.ahead) : '') };
  // it is drawn anew only where it says something else, so that a list in it stays where its reader moved it to, and what is shown below is marked in it
  const rnSays = () => JSON.stringify([rn.board, rn.b]);
  function rnBoardDraw() {
    const box = document.querySelector('[data-rnboard]'); if (!box) return; if (rn.drawn !== rnSays()) { rn.drawn = rnSays(); box.innerHTML = rnBoard(); }
    rnMark(box); rnCourse(); rnNews();
  }
  const rnMark = box => { for (const b of box.querySelectorAll('[data-rnowed]')) b.setAttribute('aria-pressed', !!rn.pick && low(b.dataset.rnowed) === low(rn.pick)); };
  // what was pressed is shown in the list of the payouts; let go of, the list is what it was
  function rnShow(which) {
    Object.assign(rn, { pick: low(which) === low(rn.pick) ? '' : which, order: '', q: '' }); const find = document.querySelector('[data-rnfind]'); if (find) find.value = ''; rnSelect(false);
    if (rn.view === 'payouts') { rnAddress(); return rnLoad(true); } rn.goes = true; go(rnUrl('payouts', { owed: rn.pick }), true);
  }
  const rnToList = () => { const box = document.querySelector('.rn > .rnvs'); if (box) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); };

  /* ---------- what is chosen over it ---------- */
  // Days, a tag, a channel and a status stand in the address. An address that says none of them opens on what this member chose last, which is kept for them (apps/5736774.keeps.js): each by itself, all but the days by its entity; days that
  // begin and end on a date are for once
  const RNKEEPS = { days: 'payoutDays', tag: 'payoutTag', by: 'payoutChannel', status: 'payoutStatus' };
  function rnAsked() {
    const at = new URLSearchParams(location.search), of = k => String(at.get(k) || '').slice(0, 200), day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''), days = v => (/^(\d{1,4}|all)$/.test(v) ? v : ''), kept = (ME && ME.kept) || {};
    rn.b = ['days', 'from', 'to', 'tag', 'by', 'status'].some(of) ? { days: days(of('days')), from: day(of('from')), to: day(of('to')), tag: of('tag'), by: of('by'), status: of('status') } : { days: days(String(kept.payoutDays || '')), from: '', to: '', tag: String(kept.payoutTag || ''), by: String(kept.payoutChannel || ''), status: String(kept.payoutStatus || '') }; rn.pick = rn.view === 'payouts' ? of('owed') : '';
  }
  const rnAddress = () => { history.replaceState(history.state, '', rnUrl(rn.view, { owed: rn.pick })); render.where = location.pathname + location.search; };
  function rnSet(to) {
    Object.assign(rn.b, to); rn.pick = ''; for (const k of Object.keys(to)) if (RNKEEPS[k] && !(k === 'days' && to.from)) keepSoon(RNKEEPS[k], k === 'days' && to[k] === rn.board.usual ? '' : to[k]); rnSelect(false); rnAddress(); rnLoad();
  }
  // which days are looked at: from so many back on, with whatever is ahead, or from one day to another
  function rnDays() {
    const b = rn.board, day = (id, name, v, more) => fl(id, name, '<input class="field" id="' + id + '" type="date" value="' + esc(v) + '"' + more + '>');
    const d = dialog(Tx('SayWhichDays8gd3', "Which days?"), pic('PayoutDaysBack', 'calendar'), '<p class="hint">' + Hx('SayTheReservationsWhoseCheckInIsOnTheseDaysAndE7z39', "The {reservations} whose check-in is on these days, and every one ahead unless you say where they end.") + (b.since ? ' ' + Hx('SayNothingThatBeganBeforeIsCounted58x1', "Nothing that began before {} is counted.", esc(pfDay(b.since, true))) + ' <button type="button" class="rnlk u" data-rnsince>' + Hx('SayChangeThatDay', "Change that day") + '</button>' : '') + '</p><p class="rnsug">' + menuPairs('PayoutDaysBack').map(([k, name]) => '<button type="button" class="pfchip" data-rnfar="' + esc(k) + '" aria-pressed="' + (b.days === k) + '">' + name + '</button>').join('') + '</p><div class="rntwo">' + day('rnfrom', Tx('SayFrom', "From"), b.from, ' required') + day('rnto', Tx('SayTo', "To"), b.to, '') + '</div>' + dlgEnd(Tx('SayApply', "Apply")));
    dlgApp('Reconciliation'); const form = d.querySelector('form'), set = to => { const d = $('dlg'); if (d && d.open) { d.dataset.dirty = ''; d.close(); } rnSet({ days: '', from: '', to: '', ...to }); };
    form.addEventListener('submit', e => { e.preventDefault(); const [from, to] = [$('rnfrom').value, $('rnto').value]; if (!from) return sayIn(form, Tx('SayChooseTheDayTheyBegin', "Choose the day they begin")); set(!to || from <= to ? { from, to } : { from: to, to: from }); });
    form.addEventListener('click', e => { const k = e.target.closest('[data-rnfar]'); if (k) set({ days: k.dataset.rnfar }); });
  }
  // what is counted, when it is due and when it is overdue: an intent, read as it stands on Mench, and under it the rules that say when each channel pays
  let rnHow = async () => {
    const r = await ask('/api/reconciliation?view=accounts'); if (!r || !r.ok || !r.rules) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const card = r.about ? await embRead(r.about) : null;
    dialog(Tx('SayHowPayoutsWork', "How payouts work"), pic('Reconciliation'), '<div class="pcwin rnwin">' + (card ? '<div class="text">' + rich(card.text, card.known, card.files, 'home').html + '</div><p class="hint"><a class="u" href="/' + esc(r.about) + '">' + Hx('SayOpenThisIntent', "Open this {intent}") + '</a></p>' : '') + '<h3>' + Hx('SayWhenEachChannelPays', "When each {channel} pays") + '</h3>' + rnRules(r.rules)
      + '<div class="dlgbtns"><button type="button" class="btn" data-close autofocus>' + Hx('SayDone', "Done") + '</button></div></div>'); dlgApp('Reconciliation'); rnTook();
  };
  rnHow = windowOnce(rnHow);
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.rnb; if (k) rnSet({ [k]: e.target.value }); });
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const at = k => e.target.closest('[data-rn' + k + ']');
    if (at('owed')) return rnShow(at('owed').dataset.rnowed); if (at('days')) return rnDays(); if (at('how')) return rnHow(); if (at('by')) return rnSet({ by: at('by').dataset.rnby }); if (at('status')) return rnSet({ status: at('status').dataset.rnstatus });
  });
