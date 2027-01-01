  /* Today (apps/7970729.js): one day of the homes Genie is on for. On top what needs somebody now, each a press away from where it is settled; under it who arrives and who leaves, the earliest first, each departure with
     the cleaning that follows it; then the guests who wait for an answer, what is to be fixed, and the money that is late. A guest opens in the window of their reservation, a home in its own, a cleaning in its task. The
     days, the parts and what needs somebody are lists of entities (@TodayDays, @TodayParts, @TodayNeeds), in the order and under the names Mench gives them */
  const td = { day: 'today', tries: 0 };
  const tdHour = at => new Date('2000-01-01T' + at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const tdChip = (says, cls = '') => '<span class="tdchip' + (cls ? ' ' + cls : '') + '">' + esc(says) + '</span>';
  // how the cleaning after a departure stands: its task, a press away, with who has it; where it has none, or it is not as it should be, why
  function tdClean(c) {
    if (!c) return ''; const says = x => Tx('SayCleaning8t8y', "Cleaning: {}", x), why = () => tdChip(says(menuSay('CheckoutStates', c.state)), c.look ? 'bad' : ''); if (!c.tasks.length) return why();
    return c.tasks.map(t => '<a class="tdchip ' + (t.state === 'Finished' ? 'good' : c.look ? 'bad' : '') + '" href="' + esc(appOn('tasks', t.hashtag)) + '" title="' + esc(t.title) + '">' + esc(says(W(t.state)) + ' · ' + (t.people.length ? t.people.join(', ') : Tx('SayNobodyHasIt7jtu', "nobody has it"))) + '</a>').join('') + (c.look && !c.nobody ? why() : '');
  }
  const tdFacts = x => [x.ch, x.nights === 1 ? Tx('Say1Night2e98', "1 night") : x.nights ? Tx('SayNights2p49', "{} nights", n(x.nights)) : '', x.guests === 1 ? Tx('Say1Guest8u8q', "1 {guest}") : x.guests ? Tx('SayGuests4wwl', "{} {guests}", n(x.guests)) : ''].filter(Boolean).join(' · ');
  const tdRow = (x, at, facts, says) => '<li class="tdrow"><span class="tdat">' + (at || '') + '</span><button type="button" data-pfbook="' + esc(x.h) + '"><b>' + esc(x.guest || x.code || '–') + '</b><small>' + esc(facts) + '</small></button>'
    + '<button type="button" data-pfone="' + esc(x.listing.h) + '"><b>' + esc(x.listing.t) + '</b><small>' + esc(x.listing.parent || '') + '</small></button>' + (says ? '<span class="tdsays">' + says + '</span>' : '') + '</li>';
  const tdOwes = x => (x.owes ? tdChip(Tx('SayStillToPay6f1g', "Still to pay: {}", pfMoney(x.owes, x.cur)), 'bad') : '');
  const tdArrival = x => tdRow(x, x.at && esc(tdHour(x.at)), tdFacts(x), (x.given ? '' : tdChip(Tx('SayNoUnitYet', "No unit yet"), 'bad')) + tdOwes(x) + (x.turn ? tdChip(Tx('SaySomebodyLeavesHereFirst', "Somebody leaves here first")) + tdClean(x.clean) : ''));
  const tdDeparture = x => tdRow(x, x.at && esc(tdHour(x.at)), tdFacts(x), tdClean(x.clean) + (x.next ? tdChip(typeof x.next === 'string' ? Tx('SayNextGuestAt5xyv', "Next {guest} at {}", tdHour(x.next)) : Tx('SayNextGuestTheSameDay', "Next {guest} the same day")) : ''));
  const tdFixes = r => (APP_VIEWS[r.fixIn] ? urlOf(r.fixIn) : '');      // Fix, where this site has it: an app whose page is said on Mench
  // what needs somebody: a line for each kind there is something of, which leads to where it is settled
  function tdNeeds(r) {
    const to = { guests: urlOf('messages'), cleans: urlOf('taskmapper'), units: urlOf('unassign'), fix: tdFixes(r), more: urlOf('upsells') }, some = menuChoices('TodayNeeds').filter(e => r.needs[e.key] > 0), part = k => (k === 'owed' ? 'money' : k);
    return !some.length ? '' : '<div class="tdneeds">' + some.map(e => '<a class="tdneed" href="' + esc(to[e.key] || '#td-' + part(e.key)) + '"' + (to[e.key] ? '' : ' data-tdto="' + esc(part(e.key)) + '"') + ' title="' + esc(e.about || '') + '">' + coverIcon(e.cover, 'circle') + '<b>' + n(r.needs[e.key]) + '</b><span>' + esc(e.name) + '</span></a>').join('') + '</div>';
  }
  const tdLine = (href, title, small, end = '') => '<li class="tdline"><a href="' + esc(href) + '"><b>' + esc(title) + '</b><small>' + esc(small) + '</small></a>' + end + '</li>';
  const tdGuests = r => r.guests.map(x => tdLine(appOn('messages', x.tag), x.title, [x.home, x.time ? agoWords(x.time) : ''].filter(Boolean).join(' · '), x.says ? '<p>' + esc(x.says) + '</p>' : '')).join('');
  const tdFix = r => r.fix.map(x => tdLine(appOn('tasks', x.hashtag), x.title, [x.day ? dueLabel(x.day) : Tx('SayAtACheckoutNotBookedYet6ans', "at a checkout not booked yet"), x.by].filter(Boolean).join(' · '), x.due ? '<span class="tdend">' + tdChip(Tx('SayDue', "Due"), 'bad') + '</span>' : '')).join('');
  // somebody to be won, whose next step is due: a press opens them in Leads
  const tdLead = tag => appOn('people', '', { tab: low(H('Leads')), ...(tag ? { lead: tag } : {}) }), tdLeads = r => r.leads.map(x => tdLine(tdLead(x.h), x.name, [menuSay('LeadKinds', x.kind), x.place].filter(Boolean).join(' · '), '<span class="tdend">' + tdChip(x.next === r.day ? Tx('SayToday', "Today") : pfDay(x.next), 'bad') + '</span>')).join('');
  function tdMoney(r) {
    const owed = [...r.arrivals.filter(x => x.owes).map(x => [x, Tx('SayArrivesToday8113', "arrives today")]), ...r.staying.map(x => [x, Tx('SayStaysUntil3qg4', "stays until {}", pfDay(x.out))])], late = r.payouts;
    return owed.map(([x, says]) => '<li class="tdline"><button type="button" data-pfbook="' + esc(x.h) + '"><b>' + esc(x.guest || x.code) + '</b><small>' + esc([x.listing.t, says].join(' · ')) + '</small></button><span class="tdend">' + esc(pfMoney(x.owes, x.cur)) + '</span></li>').join('')
      + late.rows.map(x => '<li class="tdline"><button type="button" data-pfbook="' + esc(x.h) + '"><b>' + esc(x.code || x.t) + '</b><small>' + esc([x.ch, x.t, x.late === 1 ? Tx('Say1DayLate0fkn', "1 day late") : Tx('SayDaysLate0u7m', "{} days late", n(x.late))].filter(Boolean).join(' · ')) + '</small></button><span class="tdend">' + esc(pfMoney(x.left / 100, x.cur)) + '</span></li>').join('');
  }
  views.today = async () => {
    document.title = W('Today') + ' | ' + SITE.name; if (!ME) return signInFirst();
    const r = await get('/api/today' + (td.day === 'today' ? '' : '?day=' + td.day)); if (r && r.loading) return pfLoading('Today', 'today', r); if (r && r.none) return pfNone('Today'); if (!r || !r.ok) return appHead('Today') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (r.late && td.tries++ < 5) setTimeout(() => { if (route()[0] === 'today' && !document.querySelector('dialog[open]')) render(); }, 4000); else if (!r.late) td.tries = 0;      // what another app was still reading is asked for again, a few times
    const now = r.which === 'today', cleaned = r.departures.filter(x => x.clean && x.clean.tasks.some(t => t.state === 'Finished')).length, all = (href, says) => '<a class="tdall" href="' + esc(href) + '">' + says + '</a>';
    const parts = {
      needs: [tdNeeds(r), r.total, r.late ? Hx('SaySomeOfItIsStillBeingRead4xxs', "Some of it is still being read…") : Hx('SayNothingNeedsYou', "Nothing needs you"), r.drafts ? all(urlOf('genieai'), r.drafts === 1 ? Hx('Say1AnswerByGenieIsReady425d', "1 answer by {Genie} is ready") : Hx('SayAnswersByGenieAreReady4501', "{} answers by {Genie} are ready", n(r.drafts))) : ''],
      arrivals: [r.arrivals.map(tdArrival).join(''), r.arrivals.length, Hx('SayNobodyArrives', "Nobody arrives")],
      departures: [r.departures.map(tdDeparture).join(''), r.departures.length, Hx('SayNobodyLeaves', "Nobody leaves"), cleaned ? '<small>' + Hx('SayCleaned3ied', "{} cleaned", n(cleaned)) + '</small>' : ''],
      ...(now ? { guests: [tdGuests(r), r.needs.guests, r.needs.guests === null ? Hx('SayStillBeingRead6f4u', "Still being read…") : Hx('SayNoGuestWaitsForAnAnswer', "No {guest} waits for an answer"), r.needs.guests > r.guests.length ? all(urlOf('messages'), Hx('SaySeeAll', "See all")) : ''],
        fix: [tdFix(r), r.fixes, Hx('SayNothingIsToBeFixed', "Nothing is to be fixed"), r.fixes > r.fix.length && tdFixes(r) ? all(tdFixes(r), Hx('SaySeeAll', "See all")) : ''],
        ...(r.needs.leads ? { leads: [tdLeads(r), r.needs.leads, '', r.needs.leads > r.leads.length ? all(tdLead(), Hx('SaySeeAll', "See all")) : ''] } : {}),      // (nothing is said of it on a day without)
        money: [tdMoney(r), r.needs.owed + r.payouts.n, Hx('SayNoMoneyIsLate', "No money is late"), r.payouts.n > r.payouts.rows.length ? all(appOn('reconciliation', '', { owed: 'late', days: r.payouts.days }), r.payouts.sums.map(s => esc(pfMoney(s.cents / 100, s.cur))).join(' + ')) : ''] } : {}) };
    return appHead('Today', '<span class="pfchips" role="group">' + menuChoices('TodayDays').map(e => '<button type="button" class="pfchip" data-tdday="' + esc(e.key) + '" aria-pressed="' + (r.which === e.key) + '">' + esc(e.name) + '</button>').join('') + '</span>')
      + '<div class="pf tdy"><p class="tdhead"><b>' + esc(new Date(r.day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + '</b><span>' + (now ? Hx('SayOfHomesAreTakenTonight8xrh', "{} of {} homes are taken tonight", n(r.taken), n(r.homes)) : Hx('SayOfHomesAreTakenThatNight8pn1', "{} of {} homes are taken that night", n(r.taken), n(r.homes)))
        + (r.on ? ' · ' + (r.on === 1 ? Hx('Say1GuestStaysOnWithAnotherReservation8kik', "1 {guest} stays on with another {reservation}") : Hx('SayGuestsStayOnWithAnotherReservation19lm', "{} {guests} stay on with another {reservation}", n(r.on))) : '') + '</span></p><div class="tdgrid">'
      + menuChoices('TodayParts').filter(e => parts[e.key]).map(e => { const [inside, k, none, more = ''] = parts[e.key]; return '<section class="tdpart td-' + e.key + '" id="td-' + e.key + '"><h3>' + esc(e.name) + (k ? ' <i>' + n(k) + '</i>' : '') + more + '</h3>' + (!inside ? '<p class="tdnone">' + none + '</p>' : e.key === 'needs' ? inside : '<ul>' + inside + '</ul>') + '</section>'; }).join('') + '</div></div>';
  };
  document.addEventListener('click', e => { if (!e.target.closest) return; const day = e.target.closest('[data-tdday]'), to = e.target.closest('[data-tdto]');
    if (day) { e.preventDefault(); Object.assign(td, { day: day.dataset.tdday, tries: 0 }); render(); } else if (to) { e.preventDefault(); const part = $('td-' + to.dataset.tdto); if (part) part.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
