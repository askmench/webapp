  /* ---------- Reviews, by whoever cleaned ---------- */
  /* A review is also one of the cleaning before that stay (apps/3900252.cleaned.js). Whoever reads the reviews of the homes sees on each who cleaned, and on the tab Cleaners how each of them does. Somebody who reads no
     connection, as whoever is given the cleanings, sees the reviews of the stays they cleaned for and no others: the average of their latest as the share of a perfect 10, how those spread, and each with the home, the
     day and what the guest wrote. Not who wrote it */
  const rtCleanTask = (c, label) => '<a class="rtclean" href="' + esc(appOn('tasks', c.tag)) + '">' + icon('broom') + '<span>' + label + '</span></a>', rtNames = list => list.map(u => u.name).join(', ');
  // in the window of one review: each cleaning before that stay, with whoever did it
  const rtCleanedBy = x => (x.cleaned || []).map(c => c.by.map(u => rtAt(u.h, u.name)).join(', ') + (c.by.length ? ' ' : '') + '<small><a class="u" href="' + esc(appOn('tasks', c.tag)) + '" data-close>' + Hx('SayOpenTheCleaning', "Open the cleaning") + '</a></small>').join('<br>');
  function rtMineRow(x) {
    const line = !x.counts && !rt.lined ? rtLine() : ''; if (!x.counts) rt.lined = true;
    return line + '<li' + (x.counts ? '' : ' class="rtpast"') + '><div class="rtrow still"><span class="rtrank">' + n(x.rank) + '</span>' + rtScore(x.rating) + '<span class="rtwho"><b>' + esc(x.listing.t || Tx('SayNoListingNamed', "No {listing} named")) + '</b><small>' + [x.channel, rtDay(x.at)].filter(Boolean).map(esc).join(' · ') + '</small>'
      + (x.words ? '<span class="rtwords">' + esc(x.words) + '</span>' : '') + (x.clean === undefined ? '' : '<span class="rtwhy"><span class="rtsub' + (x.clean < 10 ? ' lo' : '') + '">' + Hx('SayCleanliness', "Cleanliness") + ' <b>' + rtTen(x.clean) + '</b></span></span>')
      + rtCleanTask(x.cleaning, x.cleaning.day ? Hx('SayYourCleaningOn4wzd', "Your cleaning on {}", esc(rtDay(x.cleaning.day + 'T12:00:00'))) : Hx('SayYourCleaning', "Your cleaning")) + '</span></div></li>';
  }
  function rtMine(r) {
    const roll = r.rolling; rt.lined = false; rt.size = r.window; ready = () => rtWatch();
    return appHead('Channels') + '<div class="pf rt">' + (!roll.total ? empty(Tx('SayNoReviewsForYouYet513g', "No {reviews} for you yet."), '')
      : '<div class="rthead">' + rtScore(roll.rating, 'big', rtPct) + '<p>' + (roll.total < r.window ? (roll.total === 1 ? Hx('SayFromThe1ReviewThereIsSoFarOfAStayYouCleanedF0imu', "From the 1 {review} there is so far of a stay you cleaned for. With more, it is the average of the latest {}.", n(r.window)) : Hx('SayTheAverageOfTheReviewsThereAreSoFarOfTheStay8rpa', "The average of the {} {reviews} there are so far of the stays you cleaned for. With more, it is the average of the latest {}.", n(roll.total), n(r.window)))
        : Hx('SayTheAverageOfTheLatestReviewsOfTheStaysYouCle9ifg', "The average of the latest {} {reviews} of the stays you cleaned for. {} in all.", n(r.window), n(roll.total))) + '</p></div>' + rtSpread(r) + '<ul class="rtlist cards" id="rtlist">' + r.rows.map(rtMineRow).join('') + '</ul>' + rtMore(r)) + '</div>';
  }
  // how somebody's reviews spread from 1 to 10, small enough for a cell of a table: said in words to whoever cannot see it
  const rtSmall = spread => { const most = Math.max(1, ...spread), says = spread.map((v, i) => [v, i + 1]).filter(([v]) => v).reverse().map(([v, k]) => k + ': ' + n(v)).join(', '); return '<span class="rtsmall" role="img" title="' + esc(says) + '" aria-label="' + esc(says) + '">' + spread.map((v, i) => '<i class="' + (i === 9 ? 'hi' : i + 1 >= decides('RatingThatIsLow') ? 'mid' : 'lo') + '" style="height:' + (v ? Math.max(12, Math.round(v / most * 100)) : 0) + '%"></i>').join('') + '</span>'; };
  function rtCleaners(r) {
    if (!r.rows.length) return empty(Tx('SayNoCleaningIsDoneYet', "No cleaning is done yet"), Tx('SayOnceACleaningIsSetToFinishedInTasksWhoeverDi7g8h', "Once a cleaning is set to {Finished} in {Tasks}, whoever did it stands here, with the {reviews} of the {guests} who came next."));
    const cell = v => '<td class="num">' + v + '</td>', none = '<span class="dim">–</span>', of = (x, v) => x.ratings ? '<a href="' + rtHref({ tab: 'ratings', cleaner: x.h, window: String(r.last) }) + '">' + v + '</a>' : v;
    return '<p class="pfrsum rtsum">' + Hx('SayEachCleaningIsTiedToTheGuestWhoCameNextAndSo7u18', "Each cleaning is tied to the {guest} who came next, and so is what they wrote. The average is that of somebody's latest {}.", n(r.last)) + '</p><div class="pftable rttab"><table><thead><tr>' + menuHeads('RatingsCleanerColumns', { average: 'num', ratings: 'num', found: 'num', cleanings: 'num', latest: 'num' }) + '</tr></thead><tbody>'
      + r.rows.map(x => '<tr>' + menuCells('RatingsCleanerColumns', { cleaner: '<th scope="row"><span class="rtface">' + avatar({ handle: x.h, name: x.name, cover: x.cover }, 's') + of(x, esc(x.name)) + '</span></th>', average: cell(x.ratings ? of(x, rtScore(x.rating, '', rtPct)) + (x.of < r.last ? '<small class="dim">' + Hx('SaySoFar8eco', "{} so far", n(x.of)) + '</small>' : '') : none),
        spread: '<td>' + (x.ratings ? rtSmall(x.spread) : none) + '</td>', ratings: cell(n(x.ratings)),
        // how their cleanings were found by whoever looked at one afterwards: the stars, as the share of a perfect 5, and how many of their cleanings that is of
        found: cell(x.found ? rtScore(x.found.rating * 2, '', rtPct) + '<small class="dim">' + Hx('SayOf0d97', "{} of {}", n(x.found.cleanings), n(x.done)) + '</small>' : none), cleanings: cell(n(x.done)), latest: cell(x.last ? esc(rtDay(x.last)) : none) }) + '</tr>').join('') + '</tbody></table></div>';
  }
