  /* Today (Shervin, 18 and 22 December 2026; today.js, whose name this part shares until the app has its number): one day of
     the homes Genie is on for. At the top what needs the member now, each line a press away from where it is settled; then
     who arrives and who leaves, the earliest first, each departure with the clean that follows it. A guest opens in the
     window of their reservation, a home in its own. The parts, the days and the lines are lists of the ledger
     (@TodayParts, @TodayDays, @TodayNeeds), in the order and under the names it gives them. */
  /* The tools of Genie's menu that stand inside the page they serve (Shervin, 18 and 22 December 2026): the pages of one of these
     lists of the ledger are tabs over each other. Only for a member who has that menu: whose site, or who themselves, follows
     @Today, its first page. So Tasks shows Task Mapper to who runs homes, and to nobody else. */
  const INSIDE = ['InsideCalendar', 'InsideReservations', 'InsideTasks', 'InsideListings', 'InsideFinance', 'InsideSkills', 'InsideConnectors'];
  function foldTabs(view) {
    const has = m => ((m && m.menu && m.menu.add) || []).some(a => String(a.born).toLowerCase() === 'today');
    const list = ME && (has(SITE) || has(ME)) ? INSIDE.map(x => menuChoices(x).filter(e => APP_VIEWS[e.key])).find(l => l.length > 1 && l.some(e => e.key === view)) : null;
    return list ? '<nav class="chips folds" aria-label="' + Hx('SayPagesThatBelongTogether', "Pages that belong together") + '">' + list.map(e => '<a href="' + esc(urlOf(e.key)) + '"' + (e.key === view ? ' aria-current="page"' : '') + '>' + esc(e.name) + '</a>').join('') + '</nav>' : '';
  }
  const td = { day: 'today', tries: 0 };
  const tdChip = (tone, text) => '<span class="tdchip ' + tone + '">' + esc(text) + '</span>';
  // the clean of a checkout: its task a press away, how it stands and who is on it; or, with no task, why there is none
  function tdClean(c) {
    if (!c) return '';
    const says = Tx('SayClean4ilq', "Clean: {}", menuSay('CheckoutStates', c.state));
    return c.tasks.map(t => '<a class="tdchip ' + (/^finished$/i.test(t.state) ? 'tdok' : c.look ? 'tdwarn' : '') + '" href="' + esc(taskHref(t.hashtag)) + '" title="' + esc(t.title || '') + '">'
      + esc([Tx('SayClean4ilq', "Clean: {}", t.state), t.people.join(', ') || (t.closed ? '' : Tx('SayNobodyOnIt8rsi', "nobody on it"))].filter(Boolean).join(' · ')) + '</a>').join('') + (!c.tasks.length ? tdChip(c.look ? 'tdwarn' : '', says) : c.look && !c.nobody ? tdChip('tdwarn', says) : '');
  }
  const tdRow = (x, says) => '<li class="tdrow"><b class="tdat">' + esc(x.at || '') + '</b>'
    + '<button type="button" data-pfbook="' + esc(x.h) + '" title="' + esc(Tx('SayOpenTheReservation', "Open the reservation")) + '"><b>' + esc(x.guest || x.code || x.h) + '</b><small>'
    + esc([x.ch, x.nights === 1 ? Tx('Say1Night2e98', "1 night") : x.nights ? Tx('SayNights2p49', "{} nights", x.nights) : '', x.guests === 1 ? Tx('Say1Guest8u8q', "1 guest") : x.guests ? Tx('SayGuests4wwl', "{} guests", x.guests) : ''].filter(Boolean).join(' · ')) + '</small></button>'
    + '<button type="button" data-pfone="' + esc(x.listing.h) + '" title="' + esc(Tx('SayOpenTheHome', "Open the home")) + '"><b>' + esc(x.listing.t) + '</b><small>' + esc(x.listing.parent || '') + '</small></button>'
    + '<span class="tdsay">' + says + '</span></li>';
  const tdArrival = x => tdRow(x, (x.given ? '' : tdChip('tdwarn', Tx('SayNoUnitYet', "No unit yet"))) + (x.owes ? tdChip('tdwarn', Tx('SayStillOwes7rn2', "Still owes {}", pfMoney(x.owes, x.cur))) : '')
    + (x.turn ? tdChip('', Tx('SaySomebodyLeavesHereFirst', "Somebody leaves here first")) + tdClean(x.clean) : ''));
  const tdDeparture = x => tdRow(x, tdClean(x.clean) + (x.next ? tdChip('', typeof x.next === 'string' ? Tx('SayNextGuestAt5xyv', "Next guest at {}", x.next) : Tx('SayNextGuestTheSameDay', "Next guest the same day")) : ''));
  // what needs the member, each line leading to where it is settled
  function tdNeeds(r) {
    const go = { guests: urlOf('messages') + '?status=waiting', cleans: urlOf('taskmapper'), units: urlOf('unassign'), issues: urlOf('homeissues') };
    return menuChoices('TodayNeeds').filter(e => r.needs[e.key] > 0).map(e => {
      const says = coverIcon(e.cover, 'circle') + '<b>' + n(r.needs[e.key]) + '</b><span>' + esc(e.name) + '<small>' + esc(e.about || '') + '</small></span>';
      return '<li>' + (go[e.key] ? '<a href="' + esc(go[e.key]) + '">' + says + '</a>' : '<button type="button" data-tdto="arrivals">' + says + '</button>')
        + (e.key === 'guests' && r.drafts ? '<a class="tdmore" href="' + esc(urlOf('genieai')) + '" data-tdgenie>' + (r.drafts === 1 ? Hx('Say1AnswerByGenieAIIsReady4omd', "1 answer by Genie AI is ready") : Hx('SayAnswersByGenieAIAreReady6loo', "{} answers by Genie AI are ready", n(r.drafts))) + '</a>' : '') + '</li>';
    }).join('');
  }
  views.today = async () => {
    document.title = W('Today') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/today?day=' + encodeURIComponent(td.day));
    if (r && r.loading) return pfLoading('Today', 'today', r);
    if (!r || r.none) return pfNone('Today');
    if (!r.ok) return appHead('Today') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    // a number another app was still reading is asked for again, a few times
    if (r.late && td.tries++ < 5) setTimeout(() => { if (route()[0] === 'today') render(); }, 4000); else if (!r.late) td.tries = 0;
    const tabs = '<nav class="chips">' + menuChoices('TodayDays').map(e => '<a href="#" data-tdday="' + esc(e.key) + '"' + (r.which === e.key ? ' aria-current="page"' : '') + '>' + esc(e.name) + '</a>').join('') + '</nav>';
    const taken = [n(r.taken), n(r.homes)], head = '<p class="tdhead"><b>' + esc(new Date(r.day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + '</b>'
      + (r.which === 'today' ? Hx('SayOfHomesAreTakenTonight8xrh', "{} of {} homes are taken tonight", ...taken) : Hx('SayOfHomesAreTakenThatNight8pn1', "{} of {} homes are taken that night", ...taken)) + (r.on ? ' · ' + (r.on === 1 ? Hx('Say1GuestStaysOnWithANewBooking18i3', "1 guest stays on with a new booking") : Hx('SayGuestsStayOnWithANewBooking0xnz', "{} guests stay on with a new booking", n(r.on))) : '') + '</p>';
    const parts = { needs: ['tdneeds', tdNeeds(r), r.total], arrivals: ['tdlist', r.arrivals.map(tdArrival).join(''), r.arrivals.length], departures: ['tdlist', r.departures.map(tdDeparture).join(''), r.departures.length] };
    return appHead('Today') + '<div class="pf ex tdy">' + tabs + head + menuChoices('TodayParts').filter(e => parts[e.key]).map(e => { const [cls, rows, k] = parts[e.key];
      return '<section id="td-' + e.key + '"><h3 class="exh">' + esc(e.name) + (k ? ' <small>' + n(k) + '</small>' : '') + '</h3>' + (rows ? '<ul class="' + cls + '">' + rows + '</ul>' : '<p class="tdnone">' + (e.key === 'needs' && r.late ? Hx('SayStillCounting2f1a', "Still counting…") : esc(e.about || '')) + '</p>') + '</section>'; }).join('') + '</div>';
  };
  document.addEventListener('click', e => {
    const at = s => e.target.closest && e.target.closest(s), day = at('[data-tdday]'), to = at('[data-tdto]');
    if (day) { e.preventDefault(); td.day = day.dataset.tdday; td.tries = 0; render(); }
    else if (to) { const part = $('td-' + to.dataset.tdto); if (part) part.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (at('[data-tdgenie]')) ga.tab = at('[data-tdgenie]').dataset.tdgenie || 'waiting';        // Genie AI opens on the answers that wait, or on what the link says
  }, true);
