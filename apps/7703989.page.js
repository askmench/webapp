  /* Unassign (apps/7703989.js): the reservations with no home yet, as @Unassigned lists them: parked on a multi-unit, waiting for
     one of its units, or on a listing where bookings wait. Each with its guest (the reservation opens in its window), its dates, what it
     is parked on (which opens in its window), the task that asks for it to be assigned, and its page at its PMS. Above them, the loop that keeps the
     list and when it last ran; for a holder of Ideation, Check now. */
  const una = { busy: false };
  views.unassign = async () => {
    document.title = menuSay('ReservationsViews', 'unassign') + ' | ' + W('Reservations') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/unassign');
    if (!r || !r.ok) return appHead('Unassign') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('Unassign') + empty(Tx('SayUnassignIsNotReadyOnThisSiteYet', "Unassign is not ready on this {site} yet"), '');
    if (r.loading) setTimeout(() => { if (route()[0] === 'unassign') render(); }, 5000);
    const all = r.rows.length + (r.waiting || []).length;
    const head = '<div class="unahead"><p>' + (r.loading ? Hx('SayReadingTheReservations59l6', "Reading the {reservations}…") : all === 1 ? Hx('SayReservationHasNoHomeYet39iw', "{} {reservation} has no home yet", '<b>1</b>') : all ? Hx('SayReservationsHaveNoHomeYet60rk', "{} {reservations} have no home yet", '<b>' + n(all) + '</b>') : Hx('SayEveryReservationHasAHome0yz5', "Every {reservation} has a home."))
      + '</p>' + unaLoops(r) + (r.may ? '<button type="button" class="btn small line" data-unacheck>' + icon('redo') + ' ' + Hx('SayCheckNow', "Check now") + '</button>' : '') + '</div><p class="exsay" id="unasay" role="status" hidden></p>';
    const list = r.rows.length ? '<ul class="unalist">' + r.rows.map(unaRow).join('') + '</ul>' : '';
    const waiting = (r.waiting || []).length ? '<h3 class="exh">' + Hx('SayParkedNowPlacedUnderUnassignedAtTheNextCheck58ys', "Parked now, placed under {Unassigned} at the next check") + ' <small>' + n(r.waiting.length) + '</small></h3><ul class="unalist">' + r.waiting.map(unaRow).join('') + '</ul>' : '';
    return appHead('Unassign') + '<div class="pf ex una">' + head + list + waiting + '</div>';
  };
  const unaNights = (a, b) => { if (!a || !b) return 0; return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); };
  function unaWhen(x) {
    const today = new Date().toLocaleDateString('en-CA'), k = unaNights(today, x.in);
    return !x.in ? '' : k > 1 ? Tx('SayArrivesInDays9w1e', "arrives in {} days", k) : k === 1 ? Tx('SayArrivesTomorrow0qdb', "arrives tomorrow") : k === 0 ? Tx('SayArrivesToday8113', "arrives today") : Tx('SayInTheUnitNow33zl', "in the unit now");
  }
  function unaRow(x) {
    const nights = unaNights(x.in, x.out), soon = x.in && unaNights(new Date().toLocaleDateString('en-CA'), x.in) <= 1;
    const task = x.task ? '<a class="unatask" href="' + esc(appOn('tasks', x.task.hashtag)) + '"><span class="unast s-' + esc(low(x.task.state)) + '">' + esc(W(x.task.state)) + '</span>' + (x.task.people && x.task.people.length ? '<small>' + esc(x.task.people.join(', ')) + '</small>' : '') + '</a>'
      : x.since !== undefined ? '<span class="dim unatask">' + Hx('SayNoTaskYet', "No {task} yet") + '</span>' : '';
    return '<li class="unarow' + (soon ? ' soon' : '') + '">'
      + '<button type="button" class="unaguest" data-pfbook="' + esc(x.h) + '" title="' + esc(Tx('SayOpenTheReservation', "Open the {reservation}")) + '"><b>' + esc(x.guest || x.code || x.h) + '</b><small>' + esc([x.code, x.channel, x.guests ? Tx('SayGuests4wwl', "{} {guests}", x.guests) : ''].filter(Boolean).join(' · ')) + '</small></button>'
      + '<span class="unadates"><b>' + esc(pfDay(x.in)) + ' → ' + esc(pfDay(x.out)) + '</b><small>' + esc([nights ? Tx('SayNights2p49', "{} nights", nights) : '', unaWhen(x)].filter(Boolean).join(' · ')) + '</small></span>'
      + (x.multi ? '<button type="button" class="unamulti" data-pfone="' + esc(x.multi.h) + '" title="' + esc(x.multi.waits ? Tx('SayOpenTheListing', "Open the {listing}") : Tx('SayOpenTheMultiUnit81um', "Open the {multi-unit}")) + '"><b>' + esc(x.multi.t) + '</b><small>' + esc(x.multi.waits ? Tx('SayWaitsHereForAHome', "Waits here for a home") : Tx('SayMultiUnitUnits7ohd', "{Multi-unit} · {} units", x.multi.units || '?')) + '</small></button>' : '<span></span>')
      + '<span class="unaend">' + task + (x.pms ? '<a class="unapms" href="' + esc(x.pms.url) + '" target="_blank" rel="noopener" title="' + esc(Tx('SayOpenItIn92ed', "Open it in {}", x.pms.name)) + '">' + esc(x.pms.name) + ' ↗</a>' : '')
      + (x.since ? '<small class="dim">' + esc(Tx('SayParkedSince87y3', "Parked since {}", tmStamp(x.since))) + '</small>' : '') + '</span></li>';
  }
  function unaLoops(r) {
    const ls = r.loops || [];
    if (!ls.length) return '<small class="dim">' + Hx('SayNoLoopKeepsThisListYetALoopThatReferencesUna8fhz', "No {loop} keeps this list yet: {a loop} that references {Unassigned} does.") + '</small>';
    return ls.map(l => '<small class="dim">' + Hx('SayKeptBy2ws0', "Kept by {}", '<a href="/' + esc(l.hashtag) + '">#' + esc(l.hashtag) + '</a>')
      + (l.last ? ' · ' + esc(Tx('SayLastCheckedAgo7gyh', "last checked {} ago", ago(l.last.time) || '1m')) : ' · ' + Hx('SayNotRunYet75kz', "not run yet")) + '</small>').join('');
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-unacheck]');
    if (!b || una.busy) return;
    una.busy = true; b.disabled = true;
    const say = $('unasay'); if (say) { say.hidden = false; say.className = 'exsay'; say.textContent = Tx('SayCheckingEveryReservationAndReadingTheParkedO4ew2', "Checking every {reservation}, and reading the parked ones again from their {PMS}…"); }
    const r = await post('/api/unassign', { do: 'check' }).catch(() => null);
    una.busy = false; b.disabled = false;
    if (!r || !r.ok) { if (say) { say.className = 'exsay bad'; say.textContent = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); } return; }
    toast(Tx('SayParkedPlacedTakenOffTasksMadeTasksClosed0ei5', "{} parked · {} placed · {} taken off · {} {tasks} made · {} {tasks} closed", r.parked, r.placed, r.taken, r.tasks, r.closed));
    render();
  });
