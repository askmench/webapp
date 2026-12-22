  /* Access (Shervin, 18 and 22 December 2026; access.js, whose name this part shares until the app has its number): the guests who
     arrive in the coming week, day by day, each with what is written down to let them in. It never shows a code or an
     instruction: only which are filled in. A line is drawn as Today's are. */
  const accessRow = x => tdRow(x, (x.given ? '' : tdChip('tdwarn', menuSay('AccessStates', 'unit'))) + (x.ways.length ? x.ways.map(w => tdChip('tdok', w)).join('') : tdChip('tdwarn', menuSay('AccessStates', 'none'))));
  views.access = async () => {
    document.title = W('Access') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/access');
    if (r && r.loading) return pfLoading('Access', 'access', r);
    if (!r || r.none) return pfNone('Access');
    if (!r.ok) return appHead('Access') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc(r.error || ''));
    const days = [...new Set(r.arrivals.map(x => x.in))], k = r.arrivals.length;
    const head = '<p class="tdhead"><b>' + (k === 1 ? Hx('Say1GuestArrivesInTheNext7Days9fr9', "1 guest arrives in the next 7 days") : Hx('SayGuestsArriveInTheNext7Days0u5w', "{} guests arrive in the next 7 days", n(k))) + '</b>'
      + (!k ? '' : !r.shut ? Hx('SayEachHasAWayInWrittenDown0a6v', "Each has a way in written down.") : r.shut === 1 ? Hx('Say1HasNoWayInWrittenDown81on', "1 has no way in written down.") : Hx('SayHaveNoWayInWrittenDown72ty', "{} have no way in written down.", n(r.shut))) + '</p>';
    const choose = '<p class="tdnote">' + (r.near.length ? Hx('SayBesideYourPMSsOwnCheckInInstructionsAndKeyCo3whz', "Beside your PMS's own check-in instructions and key codes, this counts: {}.", esc(r.near.join(', '))) : Hx('SayThisCountsYourPMSsOwnCheckInInstructionsAndK8d3w', "This counts your PMS's own check-in instructions and key codes. If yours are in a custom field, choose it, and Genie AI may tell it to a guest near their stay."))
      + ' <a href="' + esc(urlOf('genieai')) + '" data-tdgenie="how">' + (r.near.length ? Hx('SayChangeWhatCounts', "Change what counts") : Hx('SayChooseYourFields', "Choose your fields")) + '</a></p>';
    return appHead('Access') + '<div class="pf ex tdy">' + head + choose + days.map(d => { const rows = r.arrivals.filter(x => x.in === d);
      return '<section><h3 class="exh">' + esc(new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + ' <small>' + n(rows.length) + '</small></h3><ul class="tdlist">' + rows.map(accessRow).join('') + '</ul></section>'; }).join('') + '</div>';
  };
