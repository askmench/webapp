  /* What is still owed, over the lists of Payout Monitor (apps/7930782.board.js): how much it is, of how many reservations and listings, which listings it is of, and how long ago those reservations began. It looks at the last days, by
     check-in, and at every channel; other days, one tag or one channel are chosen over it. A number, a listing or a column of it that is pressed shows the reservations it is made of in the list below (rn.pick), until they are let go
     of there. What each number and each part is called, and their order, are the menus @PayoutTiles and @PayoutCards */
  const rnWhole = (cents, cur) => esc(pfMoney(cents / 100, cur)), rnShort = cents => shortNum(Math.round(cents / 100)), rnMany = c => c === 1 ? Hx('Say1Reservation63da', "1 {reservation}") : Hx('SayReservations8a6i', "{} {reservations}", n(c));
  // what of it the list below shows (rn.pick): 'all', 'late', 'before' the days that are looked at, '@Loft', one listing, or '16-30', so many days since check-in
  const rnPress = (which, html, cls = 'rnlk', more = '') => '<button type="button" class="' + cls + '" data-rnowed="' + esc(which) + '"' + more + '>' + html + '</button>';
  const rnSpan = b => { const f = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', ...(b.from.slice(0, 4) === pfToday().slice(0, 4) ? {} : { year: 'numeric' }) }), [a, z] = [b.from, b.to].map(d => new Date(d + 'T12:00:00')); return f.formatRange ? f.formatRange(a, z) : f.format(a) + ' – ' + f.format(z); };
  const rnPicked = () => { const b = rn.board, [from, to] = rn.pick.split('-'); return rn.pick === 'all' ? menuSay('PayoutTiles', 'reservations') : rn.pick === 'late' ? Tx('SayOverdue', "Overdue") : rn.pick === 'before' ? Tx('SayBefore2o1g', "Before {}", pfDay(b.from)) : rn.pick[0] === '@' ? rn.called : Tx('SayToDaysSinceCheckIn3i5x', "{} to {} days since check-in", n(Number(from)), n(Number(to))); };
  function rnBoard() {
    const b = rn.board; if (!b) return ''; const few = b.channels.length > 1 || rn.b.by;
    return '<section class="rnbd"><div class="rnbh"><p>' + Hx('SayReservationsWhosePayoutHasNotFullyComeIn', "{Reservations} whose payout has not fully come in") + ' <button type="button" class="pfchip" aria-haspopup="dialog" data-rnhow>' + icon('circle-info') + Hx('SayHowPayoutsWork', "How payouts work") + '</button></p>'
      + (b.tags.length ? pfPill('data-rnb="tag"', esc(menuSay('ListingsFilters', 'tag')), [['', Hx('SayAll', "All")], ...b.tags.map(t => [t.name, esc(t.name), t.n])], rn.b.tag) : '') + '<button type="button" class="fpill" aria-haspopup="dialog" data-rndays title="' + esc(Tx('SayByCheckIn4xbe', "By check-in")) + '">' + pic('PayoutDaysBack', 'calendar') + ' ' + esc(rnSpan(b)) + '</button></div>'
      + (few ? '<div class="pfchips rnby" role="group" aria-label="' + esc(W('ListingChannels')) + '">' + [{ name: '', n: b.channels.reduce((t, x) => t + x.n, 0), sum: b.channels.reduce((t, x) => t + x.sum, 0) }, ...b.channels].map(x => '<button type="button" class="pfchip" data-rnby="' + esc(x.name) + '" aria-pressed="' + (low(rn.b.by) === low(x.name)) + '">' + (x.name ? esc(x.name) : Hx('SayAll', "All")) + ' <i>' + rnWhole(x.sum, b.cur) + '</i></button>').join('') + '</div>' : '')
      + rnTiles(b) + (b.lacks.length ? '<p class="rnnote">' + icon('circle-info') + '<span>' + Hx('SayNoRateIsKnownForWhatIsOwedInItIsNotInTheSums0ehf', "No rate is known for {}: what is owed in it is not in the sums.", esc(b.lacks.map(c => c || '–').join(', '))) + '</span></p>' : '')
      + (b.before.n ? '<p class="rnnote">' + icon('circle-info') + '<span>' + (b.before.n === 1 ? Hx('Say1ReservationThatBeganBeforeHasABalanceLeftTo7psr', "1 {reservation} that began before {} has a balance left too: {}.", esc(pfDay(b.from)), rnWhole(b.before.sum, b.cur)) : Hx('SayReservationsThatBeganBeforeHaveABalanceLeftT5x1p', "{} {reservations} that began before {} have a balance left too: {}.", n(b.before.n), esc(pfDay(b.from)), rnWhole(b.before.sum, b.cur))) + ' ' + rnPress('before', Hx('SayShowThem', "Show them"), 'rnlk u') + '</span></p>' : '')
      + (b.n ? '<div class="rncs">' + menuChoices('PayoutCards').map(e => RNCARDS[e.key] ? '<section class="rncd"><h3>' + esc(e.name) + '</h3>' + (e.about ? '<p>' + esc(e.about) + '</p>' : '') + RNCARDS[e.key](b) + '</section>' : '').join('') + '</div>' : '<p class="dim">' + Hx('SayNothingIsOutstandingOfTheReservationsOfThese40mu', "Nothing is outstanding of the {reservations} of these days.") + '</p>') + '</section>';
  }
  function rnTiles(b) {
    const top = b.listings[0], one = top && top.own.length === 1 ? top.own[0] : { cents: top && top.sum, cur: b.cur }, over = html => (b.late.n ? rnPress('late', html, 'rnlk late') : '');
    const says = { owed: [rnWhole(b.sum, b.cur), over(Hx('SayOverdue1r1e', "{} overdue", rnWhole(b.late.sum, b.cur))), b.own.length > 1 ? '<a href="/@' + esc(H('ExchangeRates')) + '" title="' + esc(Tx('SayAtTheAverageMarketRateOfTheDay', "At the average market rate of the day")) + '">' + Hx('SayEstimated', "Estimated") + '</a> ' + b.own.map(x => rnWhole(x.cents, x.cur)).join(' + ') : ''],
      reservations: [n(b.n), over(Hx('SayOverdue1r1e', "{} overdue", n(b.late.n)))], listings: [n(b.homes), b.of ? Hx('SayOfWithReservations5jpn', "of {} with {reservations}", n(b.of)) : ''], highest: top ? [rnWhole(one.cents, one.cur), rnPress('@' + top.h, esc(top.t))] : ['–'] };
    return '<ul class="rnts">' + menuChoices('PayoutTiles').map(e => { const [v, ...more] = says[e.key] || []; return v === undefined ? '' : '<li' + (e.about ? ' title="' + esc(e.about) + '"' : '') + '><p>' + esc(e.name) + coverIcon(e.cover) + '</p><b>' + (b.n && ['owed', 'reservations'].includes(e.key) ? rnPress('all', v) : v) + '</b>' + more.filter(Boolean).map(x => '<small>' + x + '</small>').join('') + '</li>'; }).join('') + '</ul>';
  }
  // the listings something is owed of, in one order: what the order is by stands first at the right of each, and the other under it
  function rnRanked(b, list, first) {
    const owed = x => x.own.map(y => rnWhole(y.cents, y.cur)).join(' + ');
    return '<ol class="rnrk">' + list.map(x => '<li>' + rnPress('@' + x.h, '<span class="pcn"><b>' + esc(x.t) + '</b><small>' + (x.late ? '<span class="late">' + Hx('SayOverdue1r1e', "{} overdue", n(x.late)) + '</span>' : Hx('SayNoneOverdue9c53', "none overdue")) + '</small></span><span class="rnm">' + (first === 'n' ? '<b>' + rnMany(x.n) + '</b><small>' + owed(x) + '</small>' : '<b>' + owed(x) + '</b><small>' + rnMany(x.n) + '</small>') + '</span>', 'rnr') + '</li>').join('')
      + (b.homes > list.length ? '<li class="dim">' + Hx('SayAndMore9k2r', "and {} more", n(b.homes - list.length)) + '</li>' : '') + '</ol>';
  }
  const RNCARDS = { most: b => rnRanked(b, b.many.map(i => b.listings[i]), 'n'), highest: b => rnRanked(b, b.listings.slice(0, b.many.length), 'sum'),
    // a column for every so many days, what is overdue under what is still in time; what it says in full stands over it while it is pointed at
    days: b => { const top = Math.max(1, ...b.ages.map(x => x.sum)), part = cents => (cents / top).toFixed(4);
      return '<div class="rnag" role="group" aria-label="' + esc(menuSay('PayoutCards', 'days')) + '">' + b.ages.map(x => { const days = x.from === x.to ? n(x.from) : n(x.from) + '–' + n(x.to), told = [x.to === 1 && x.from === 1 ? Hx('Say1DaySinceCheckIn86r8', "1 day since check-in") : Hx('SayDaysSinceCheckIn855d', "{} days since check-in", days), Hx('SayOutstanding7whx', "{} outstanding", rnWhole(x.sum, b.cur)), rnMany(x.n), x.late ? Hx('SayOfItOverdue9f0v', "{} of it overdue", rnWhole(x.late, b.cur)) : ''].filter(Boolean);
        return rnPress(x.from + '-' + x.to, '<span class="rnagb"><b>' + (x.sum ? esc(rnShort(x.sum)) : '') + '</b>' + (x.sum > x.late ? '<u style="--h:' + part(x.sum - x.late) + '"></u>' : '') + (x.late ? '<i style="--h:' + part(x.late) + '"></i>' : '') + '</span><small>' + days + '</small><span class="rntip" aria-hidden="true"><b>' + told[0] + '</b>' + told.slice(1).map(t => '<small>' + t + '</small>').join('') + '</span>', '', ' aria-label="' + told.join(', ') + '"'); }).join('') + '</div>'
        + '<p class="rnkey"><span>' + Hx('SayOverdue', "Overdue") + '</span><span class="due">' + Hx('SayNotDueYet', "Not due yet") + '</span>' + esc(b.own.length > 1 ? Tx('SayEstimated9iqq', "{}, estimated", b.cur) : b.cur) + '</p>'; } };
  // it is drawn anew only where it says something else, so that a list in it stays where its reader moved it to, and what is shown below is marked in it
  const rnSays = () => JSON.stringify([rn.board, rn.b]);
  function rnBoardDraw() {
    const box = document.querySelector('[data-rnboard]'); if (!box) return; if (rn.drawn !== rnSays()) { rn.drawn = rnSays(); box.innerHTML = rnBoard(); }
    for (const b of box.querySelectorAll('[data-rnowed]')) b.setAttribute('aria-pressed', low(b.dataset.rnowed) === low(rn.pick));
  }
  // what was pressed is shown in the list, which is that of the payouts nothing is matched to; let go of, the list is what it was
  function rnShow(which) {
    const x = which[0] === '@' && rn.board.listings.find(y => low('@' + y.h) === low(which)); Object.assign(rn, { pick: low(which) === low(rn.pick) ? '' : which, called: x ? x.t : '', order: '', q: '' }); const find = document.querySelector('[data-rnfind]'); if (find) find.value = '';
    if (rn.view === 'open') return rnLoad(!!rn.pick); rn.goes = true; go(rnUrl('open'), true);
  }
  const rnToList = () => { const box = document.querySelector('.rn > .pfbarq'); if (box) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  // which days are looked at: so many back, or from one day to another
  function rnDays() {
    const b = rn.board, day = (id, name, v) => fl(id, name, '<input class="field" id="' + id + '" type="date" required max="' + esc(rn.data.today) + '" value="' + esc(v) + '">');
    const d = dialog(Tx('SayWhichDays8gd3', "Which days?"), pic('PayoutDaysBack', 'calendar'), '<p class="hint">' + Hx('SayTheReservationsWhoseCheckInWasOnTheseDays35kr', "The {reservations} whose check-in was on these days.") + '</p><p class="rnsug">' + menuPairs('PayoutDaysBack').map(([k, name]) => '<button type="button" class="pfchip" data-rnfar="' + esc(k) + '" aria-pressed="' + (b.days === k) + '">' + name + '</button>').join('') + '</p><div class="rntwo">' + day('rnfrom', Tx('SayFrom', "From"), b.from) + day('rnto', Tx('SayTo', "To"), b.to) + '</div>' + dlgEnd(Tx('SayApply', "Apply")));
    dlgApp('Reconciliation'); const form = d.querySelector('form'), set = to => { Object.assign(rn.b, { days: '', from: '', to: '' }, to); rn.pick = ''; rnDone(); };
    form.addEventListener('submit', e => { e.preventDefault(); const [from, to] = [$('rnfrom').value, $('rnto').value]; if (!from || !to) return sayIn(form, Tx('SayChooseBothDays', "Choose both days")); set(from < to ? { from, to } : { from: to, to: from }); });
    form.addEventListener('click', e => { const k = e.target.closest('[data-rnfar]'); if (k) set({ days: k.dataset.rnfar }); });
  }
  // what is counted as owed, when it is overdue, and the rules that say when each channel pays
  let rnHow = async () => {
    const r = await ask('/api/reconciliation?view=accounts'); if (!r || !r.ok || !r.rules) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    dialog(Tx('SayHowPayoutsWork', "How payouts work"), pic('Reconciliation'), '<div class="pcwin rnwin"><h3>' + Hx('SayOutstanding', "Outstanding") + '</h3><p>' + Hx('SayAReservationIsOutstandingFromTheDayItsChanne2xw7', "{A reservation} is outstanding from the day its {channel} sends the money until all of it is there. What your {PMS} has on file as paid is taken off, and so is what came into an account you connected. One that is reconciled or settled counts as paid, and a long stay that is paid in parts owes the parts that were sent by now.") + '</p><p>' + Hx('SayTheAmountsAreThePayoutsAsYourPMSHasThemWhich2nf0', "The amounts are the payouts as your {PMS} has them, which of some {channels} is before their commission. The {listings} {Genie} is on for are counted.") + '</p><h3>' + Hx('SayOverdue', "Overdue") + '</h3><p>' + Hx('SayItIsOverdueOnceTheLastDayItsChannelMayTakeHa1w1a', "It is overdue once the last day its {channel} may take has passed. Until then the money may be on its way.") + '</p><h3>' + Hx('SayWhenEachChannelPays', "When each {channel} pays") + '</h3>' + rnRules(r.rules)
      + '<div class="dlgbtns"><button type="button" class="btn" data-close autofocus>' + Hx('SayDone', "Done") + '</button></div></div>'); dlgApp('Reconciliation');
  };
  rnHow = windowOnce(rnHow);
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.rnb; if (k) { rn.b[k] = e.target.value; rn.pick = ''; rnLoad(); } });
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const at = k => e.target.closest('[data-rn' + k + ']');
    if (at('owed')) return rnShow(at('owed').dataset.rnowed); if (at('days')) return rnDays(); if (at('how')) return rnHow(); if (at('by')) { rn.b.by = at('by').dataset.rnby; rn.pick = ''; return rnLoad(); }
  });
