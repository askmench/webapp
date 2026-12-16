  /* Channels, the app born @ListingChannels (Shervin, 11 December, 1:06 pm): how far the listings Genie is on for are
     seen. Its number is every live channel of every one of them, added up. Under it, each channel: how many listings
     are live on it, how many are connected and not live, how many are not on it, and its rating. Then each listing with
     the channels it is on: a green dot where it is live, amber where it is live and no reservation came for a while,
     red where it is connected and takes none, with its rating there; a dashed one for a channel it is not on yet. The
     line of filters narrows the list to a channel, to what needs attention, and puts it in order.

     What each channel is expected of (Shervin, 13 December 2026, 10:37 pm and 10:59 pm, portfolio.js planOf): under each
     channel's name a box, ticked from the start for every channel the connections brought in and unticked for the project
     the member is in when it should not count; a ticked channel is expected on every listing that qualifies, and a missing
     one counts against the score. A cell is N/A by itself where the channel takes none of the listing's room types. Cells
     are pressed to pick them, as many as wanted, and a bar at the foot changes them all at once: automatic, not applicable
     (it counts nowhere) or applicable. Resting on a cell shows the last three reservations that came from that channel to
     that listing (10:38 pm). A number of what needs attention opens the listings behind it, each with what needs attention
     there, and makes tasks of them (11:01 pm, 11:03 pm). A live channel with no reservation in 30 days has an orange ring,
     in 90 days a red one (11:05 pm). */
  const chx = { data: null, q: '', channel: '', state: '', sort: '', tries: 0, tucked: false, pick: new Map(), shown: [] };      // pick: 'handle|channel' → { h, name }; shown: the listings the grid shows
  // why a channel stands as it does: what the PMS says of that connection (Shervin, 13 December 2026, 7:25 pm), and beside a
  // live one, that no reservation came from it for a while (said, not counted against it: the PMS says it is live)
  const chWhy = c => [c.why === 'inactive' ? Tx('SayInactiveInThePMS6syx', "Inactive in the PMS") : c.why === 'unlisted' ? Tx('SayUnlistedInThePMS32mt', "Unlisted in the PMS") : c.why === 'ahead' ? (c.ahead === 1 ? Tx('SayCountedLive1ConfirmedReservationIsComingUpOn0g30', "Counted live: 1 confirmed reservation is coming up on it, whatever the PMS says") : Tx('SayCountedLiveConfirmedReservationsAreComingUpO2ow9', "Counted live: {} confirmed reservations are coming up on it, whatever the PMS says", n(c.ahead))) : '',
    c.reset ? Tx('SayLiveRatingBelowTheListingNeedsAResetThere3nhy', "Live rating {}%, below {}%: the listing needs a reset there", c.reset, (chx.data && chx.data.resetBelow) || 75) : '',
    c.why === 'nopage' ? Tx('SayNoPageAddressSoItsLiveRatingCannotBeRead63p4', "No page address, so its live rating cannot be read") : c.why === 'gone' ? Tx('SayItsPageWasNotThereWhenItWasLastOpened0uwv', "Its page was not there when it was last opened ({})", c.gone || '') : '',
    c.pms ? Tx('SayThePMSSays87im', "the PMS says {}", c.pms) : '', c.quiet ? Tx('SayNoReservationInDays0xq4', "No reservation in {} days", c.quiet) : ''].filter(Boolean).join(' · ');
  function chFit(x) {
    const s = chx, c = s.channel, has = c ? x.channels.find(k => k.name === c) : null, of = c ? (has ? [has] : []) : x.channels;
    if (s.state === 'missing') { if (c ? !x.missing.includes(c) : !x.missing.length) return false; }
    else if (s.state === 'na') { if (!Object.entries(x.cell || {}).some(([k, v]) => v.na && (!c || k === c))) return false; }
    else {
      if (c && !has) return false;
      if (s.state === 'none' && x.channels.length) return false;
      if ((s.state === 'off' || s.state === 'attention' || s.state === 'live') && !of.some(k => k.state === s.state)) return false;
      if (s.state === 'quiet' && !of.some(k => k.quiet === chx.data.quietDays)) return false;
      if (s.state === 'soon' && !of.some(k => k.quiet)) return false;
    }
    const q = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return !q.length || q.every(w => [x.t, x.where, ...x.channels.map(k => k.name), ...x.src].join(' ').toLowerCase().includes(w));
  }
  // The grid (Shervin, 11 December, 6:48 pm): one slim line a listing, one column a channel, the best known channels first
  // (Airbnb, Booking.com, VRBO, then the listing's own website) and the rest by how many listings are on them. A channel's
  // name stands upright at the top, so many fit. Each cell is a dot: green live, orange live and needing attention (no
  // reservation for a while), red connected and not live, a dash where the listing is not on that channel; beside it the
  // listing's rating there out of 10, with how many ratings made it. Each line says how many of its channels are live
  // and how many need attention, and the first line adds every listing up.
  const CH_FIRST = ['airbnb', 'bookingcom', 'vrbo', 'direct'], chKey = name => String(name).toLowerCase().replace(/[^a-z0-9]/g, '');      // by what each is called with its marks taken out
  const chRank = name => CH_FIRST.indexOf(chKey(name));
  const chOrder = r => [...r.channels].sort((a, b) => { const i = chRank(a.name), j = chRank(b.name); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || b.listings - a.listings || a.name.localeCompare(b.name); }).map(c => c.name);
  const chName = c => chKey(c) === CH_FIRST[3] ? Tx('SayOwnWebsite', "Own website") : c;
  // The live rating (Shervin, 13 December 2026, 11:34 pm): what the channel's own page shows, out of its own scale, as a share
  // of a perfect rating ("normalize to 100%"), with how many reviews make it. A listing with none yet is the dot alone.
  const chLivePct = l => l && l.n && l.rating !== null && l.of ? Math.round(l.rating / l.of * 100) : null;
  const chLiveSaid = l => !l ? '' : l.n ? Tx('SayLiveRatingOutOfFromReviews0tbm', "Live rating {}% ({} out of {}), from {} reviews", chLivePct(l), l.rating, l.of, n(l.n)) : Tx('SayNoReviewsYetOnItsLivePage', "No reviews yet on its live page");
  const chState = c => c.state === 'off' ? Tx('SayNotLive', "Not live") : c.state === 'attention' ? Tx('SayNeedsAttention', "Needs attention") : Tx('SayLive', "Live");
  const chOf = name => (chx.data.channels || []).find(c => c.name === name) || { name, id: 0 };
  // a column counts unless its channel is unticked for the project
  const chCounts = name => chOf(name).on !== false;
  // why a cell is N/A: set by hand, or the channel's rule (the room types it takes, and the listing's)
  const chNaWhy = (x, name, e) => e.na === 'set' ? Tx('SayNotApplicableSetByHand382l', "Not applicable: set by hand") : e.na === 'unset' ? Tx('SayNotApplicableItWasNeverSetUpOnWhichThePMSCal3ekn', "Not applicable: it was never set up on {}, which the PMS calls disconnected", chName(name)) : Tx('SayNotApplicableTakesOnlyAndThisListingIs025g', "Not applicable: {} takes only {}, and this listing is {}", chName(name), (chOf(name).takes || []).join(', '), x.room || Tx('SayAnotherRoomType9s8a', "another room type"));
  function chSaid(x, name) {
    const c = x.channels.find(k => k.name === name), e = (x.cell || {})[name] || {};
    // not applicable still says how the listing stands there (Shervin, 13 December 2026, 11:24 pm)
    if (e.na) return [chName(name) + ': ' + chNaWhy(x, name, e), c ? chState(c) : Tx('SayNotOnIt061c', "not on it"), c && c.last ? Tx('SayLastReservation3lrr', "last reservation {}", pfDay(c.last, true)) : ''].filter(Boolean).join(' · ');
    if (!c) return Tx('SayNotFoundIsNotOn8m9j', "Not found: {} is not on {}", x.t, chName(name)) + (e.counts ? ' · ' + Tx('SayMissingItCountsAgainstTheScore09h7', "missing: it counts against the score") : '');
    return [chName(name) + ': ' + chState(c), chWhy(c), chLiveSaid(c.live), c.unit ? Tx('SayThroughItsUnit8nzx', "through its unit {}", c.unit) : '', c.last ? Tx('SayLastReservation3lrr', "last reservation {}", pfDay(c.last, true)) : '', c.ahead ? Tx('SayConfirmedStaysAhead7nv4', "{} confirmed stays ahead", n(c.ahead)) : ''].filter(Boolean).join(' · ');
  }
  function chCell(x, name) {
    const c = x.channels.find(k => k.name === name), e = (x.cell || {})[name] || {}, said = chSaid(x, name), pk = chx.pick.has(x.h + '|' + name), dim = (chCounts(name) ? '' : ' choff') + (pk ? ' chpicked' : '');
    const at = ' data-chcell="' + esc(x.h) + '" data-chname="' + esc(name) + '" tabindex="0" role="button" aria-pressed="' + pk + '"';
    // N/A (Shervin, 13 December 2026, 11:24 pm): "stop counting it towards the general statistics, but still show the actual
    // listing status color through the not applicable color": green where it is live, amber where it needs attention, red
    // where it is not live or not on the channel, and the same ring as a live dot where no reservation came in 30 or 90 days
    if (e.na) return '<td class="chg-c na na-' + (c ? c.state : 'gone') + (c && c.state === 'live' && c.quiet ? ' naq' + c.quiet : '') + (e.na === 'set' ? ' set' : '') + dim + '"' + at + ' aria-label="' + esc(said) + '"><span>' + Hx('SayNA3wz7', "N/A") + '</span></td>';
    if (!c) return '<td class="chg-c none' + (e.counts ? ' miss' : '') + dim + '"' + at + ' aria-label="' + esc(said) + '"><span>–</span></td>';
    // the dot alone (Shervin, 13 December 2026, 11:11 pm): the average of the reviews a PMS brought in from past stays is not
    // the rating the live listing shows on its channel, so it is not shown as one. (From 11 December a rating stood for the dot.)
    const pct = c.state === 'live' ? chLivePct(c.live) : null, inner = pct !== null ? '<b>' + pct + '</b>' : '<i class="chdot" aria-hidden="true"></i>';
    return '<td class="chg-c ' + c.state + (c.reset ? ' reset' : '') + (c.quiet ? ' quiet q' + c.quiet : '') + (e.forced ? ' forced' : '') + dim + '"' + at + ' aria-label="' + esc(said) + '"><span>' + inner + '</span></td>';
  }
  // a number of what needs attention: a button that opens the listings behind it, or the plain number when it is 0
  const chNeedBtn = (k, name, h, label) => k ? '<button type="button" class="chneed" data-chneed="' + esc(name) + '" data-chneedh="' + esc(h) + '" title="' + esc(label) + '" aria-haspopup="dialog">' + n(k) + '</button>' : n(k);
  // `tucked`: the listings that are unlisted or inactive in the PMS, under the grid when asked for: their own channels, no sums
  function chGrid(shown, tucked) {
    const r = chx.data, cols = tucked ? chOrder({ channels: [...new Set(shown.flatMap(x => x.channels.map(c => c.name)))].map(name => ({ name, listings: shown.filter(x => x.channels.some(c => c.name === name)).length })) }) : chOrder(r), wide = new Set();
    const liveName = Tx('SayLiveChannels', "Live channels"), needName = Tx('SayChannelsThatNeedAttentionNotLiveInAStateTheP7qvy', "Channels that need attention: not live, in a state the PMS does not call live, or missing where they are expected");
    const head = '<thead><tr><th scope="col" class="chg-n">' + Hx('SayListing', "Listing") + '</th><th scope="col" class="chg-t" title="' + esc(liveName) + '"><span class="chv">' + Hx('SayLive', "Live") + '</span></th><th scope="col" class="chg-t" title="' + esc(needName) + '"><span class="chv">' + Hx('SayNeedsAttention', "Needs attention") + '</span></th>'
      + cols.map(c => '<th scope="col" class="chg-h' + (wide.has(c) ? ' wide' : '') + (tucked || chCounts(c) ? '' : ' choff') + '"><button type="button" class="chv" data-chpick="' + esc(c) + '" title="' + esc(Tx('SayShowTheListingsOn7hb2', "Show the listings on {}", chName(c))) + '">' + esc(chName(c)) + '</button></th>').join('') + '</tr>'
      // the box under each channel's name (Shervin, 13 December 2026, 10:37 pm): ticked, every listing that qualifies is expected on it; with its own share live
      + (tucked ? '' : '<tr class="chg-on"><th scope="row" class="chg-n" title="' + esc(Tx('SayEveryChannelCountsUntilItIsUntickedItIsExpec8jen', "Every channel counts until it is unticked: it is expected on every listing that qualifies, and a listing missing from it counts against the score. One not applicable never does.")) + '">' + Hx('SayActivated', "Activated") + '</th><td class="chg-t"></td><td class="chg-t"></td>'
        + cols.map(c => { const k = chOf(c), pct = k.on && k.percent !== null && k.percent !== undefined ? k.percent + '%' : '';
          return '<td class="chg-c"><label class="chon" title="' + esc(k.on ? Tx('SayCountsOfTheListingsExpectedOnItAreLiveUntick3gka', "{} counts: {} of the {} listings expected on it are live. Untick it to deactivate its stats", chName(c), n(k.live), n(k.expected)) : Tx('SayStatsAreDeactivatedForTickItToActivateThem5mss', "Stats are deactivated for {}. Tick it to activate them", chName(c))) + '"><input type="checkbox" data-chon="' + esc(String(k.id || '')) + '" data-chname="' + esc(c) + '"' + (k.on ? ' checked' : '') + (k.id && r.can ? '' : ' disabled') + ' aria-label="' + esc(Tx('SayCount2mdj', "Count {}", chName(c))) + '"></label>' + (pct ? '<small class="chpct' + (k.percent === 100 ? ' full' : '') + '">' + pct + '</small>' : '') + '</td>'; }).join('') + '</tr>')
      + '</thead>';
    // every listing shown, added up, of the cells that count: on each channel how many are live, and in its pointer the rest
    const sum = c => { let live = 0, quiet = 0, soon = 0, off = 0, attention = 0, missing = 0, na = 0; for (const x of shown) { const e = (x.cell || {})[c] || {}, k = x.channels.find(z => z.name === c); if (e.na) { na++; continue; } if (!e.counts) continue; if (!k) missing++; else if (k.state === 'off') off++; else if (k.state === 'attention') attention++; else { live++; if (k.reset) attention++; if (k.quiet === r.quietDays) quiet++; else if (k.quiet) soon++; } } return { live, quiet, soon, off, attention, missing, na }; };
    // two lines add every listing shown up: how many are live on each channel, and how many need attention there
    const all = '<tr class="chg-all"><th scope="row">' + (shown.length === 1 ? Hx('SayLiveOf1Listing95te', "Live, of 1 listing") : Hx('SayLiveOfListings5w6p', "Live, of {} listings", n(shown.length))) + '</th><td class="chg-t live">' + n(shown.reduce((t, x) => t + x.live, 0)) + '</td><td class="chg-t"></td>'
      + cols.map(c => { if (!chCounts(c)) return '<td class="chg-c sum choff" title="' + esc(Tx('SayStatsAreDeactivatedForNothingInItsColumnCoun9n6z', "Stats are deactivated for {}: nothing in its column counts", chName(c))) + '"></td>'; const t = sum(c), said = Tx('SayLiveWithNoReservationInDaysMoreInDaysNeeding7g54', "{}: {} live ({} with no reservation in {} days, {} more in {} days), {} needing attention, {} not live, {} missing, {} not applicable", chName(c), n(t.live), n(t.quiet), r.quietDays, n(t.soon), r.soonDays, n(t.attention), n(t.off), n(t.missing), n(t.na)); return '<td class="chg-c sum live" title="' + esc(said) + '">' + n(t.live) + '</td>'; }).join('') + '</tr>'
      + '<tr class="chg-all"><th scope="row">' + Hx('SayNeedAttention', "Need attention") + '</th><td class="chg-t"></td><td class="chg-t need">' + chNeedBtn(shown.reduce((t, x) => t + (x.need || 0), 0), '', '', Tx('SayEveryListingWithSomethingThatNeedsAttention', "Every listing with something that needs attention")) + '</td>'
      + cols.map(c => { if (!chCounts(c)) return '<td class="chg-c sum choff"></td>'; const t = sum(c), need = t.off + t.attention + t.missing; return '<td class="chg-c sum need' + (need ? '' : ' zero') + '">' + chNeedBtn(need, c, '', Tx('SayNeedingAttentionNotLiveMissingPressForTheLis4pn2', "{}: {} needing attention, {} not live, {} missing. Press for the listings", chName(c), n(t.attention), n(t.off), n(t.missing))) + '</td>'; }).join('') + '</tr>';
    const row = x => { const need = x.need || 0, meta = [x.where, x.type === 'multi' ? Tx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) : '', x.room].filter(Boolean).join(' · ');
      return '<tr><th scope="row"><a class="chg-l" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '" title="' + esc(x.t + (meta ? ' · ' + meta : '')) + '">' + esc(x.t) + '</a></th><td class="chg-t live' + (x.live ? '' : ' zero') + '">' + n(x.live) + '</td><td class="chg-t need' + (need ? '' : ' zero') + '">' + chNeedBtn(need, '', x.h, Tx('SayWhatNeedsAttentionOn1jgt', "What needs attention on {}", x.t)) + '</td>' + cols.map(c => chCell(x, c)).join('') + '</tr>'; };
    return '<div class="chgrid' + (tucked ? ' tucked' : '') + '"><table>' + head + '<tbody>' + (tucked ? '' : all) + shown.map(row).join('') + '</tbody></table></div>'
      + (tucked ? '' : '<p class="chkey"><span class="chg-c live"><i class="chdot"></i>' + Hx('SayLive', "Live") + '</span><span class="chg-c live quiet q' + r.soonDays + '"><i class="chdot"></i>' + Hx('SayLiveNoReservationInDays6qwk', "Live, no reservation in {} days", r.soonDays) + '</span><span class="chg-c live quiet q' + r.quietDays + '"><i class="chdot"></i>' + Hx('SayLiveNoReservationInDays6qwk', "Live, no reservation in {} days", r.quietDays) + '</span><span class="chg-c attention"><i class="chdot"></i>' + Hx('SayNeedsAttentionThePMSDoesNotCallItLive03dk', "Needs attention: the PMS does not call it live") + '</span><span class="chg-c off"><i class="chdot"></i>' + Hx('SayConnectedNotLive334x', "Connected, not live") + '</span>'
        + '<span class="chg-c live reset"><b>62</b> ' + Hx('SayLiveRatingUnderTheListingNeedsAResetNeverAsk20q8', "Live rating under {}%: the listing needs a reset (never asked on a channel that does not allow it, as Airbnb)", r.resetBelow || 75) + '</span>'
        + '<span class="chg-c none miss">– ' + Hx('SayMissingNotOnAChannelThatCountsAndCountedAgai75wl', "Missing: not on a channel that counts, and counted against the score") + '</span><span class="chg-c na na-live"><span>' + Hx('SayNA3wz7', "N/A") + '</span> ' + Hx('SayNotApplicableCountedNowhereItsColourAndRingS5zhx', "Not applicable: counted nowhere, its colour and ring still say how the listing stands") + '</span>'
        + '<span class="dim">' + Hx('SayRestOnACellForItsLastReservationsPressCellsT266h', "Rest on a cell for its last reservations. Press cells to pick them, then change them together in the bar at the foot. Press a number that needs attention for the listings behind it.") + '</span></p>');
  }
  function chFilters() {
    const s = chx, r = s.data, by = f => r.rows.filter(f).length;
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + pfPill('data-chsel="channel"', Hx('SayChannel', "Channel"), [['', Hx('SayAllChannels', "All channels")], ...r.channels.map(c => [c.name, esc(c.name), c.listings])], s.channel)
      + pfPill('data-chsel="state"', Hx('SayShow', "Show"), [['', Hx('SayEveryListing', "Every listing"), r.rows.length], ['live', Hx('SayWithALiveChannel', "With a live channel"), by(x => x.channels.some(c => c.state === 'live'))], ['off', Hx('SayWithAChannelNotLive', "With a channel not live"), by(x => x.channels.some(c => c.state === 'off'))], ['attention', Hx('SayWithAChannelNeedingAttention', "With a channel needing attention"), by(x => x.channels.some(c => c.state === 'attention'))],
        ['soon', Hx('SayWithAChannelWithNoReservationInDays4aqm', "With a channel with no reservation in {} days", r.soonDays), by(x => x.channels.some(c => c.quiet))], ['quiet', Hx('SayWithAChannelWithNoReservationInDays4aqm', "With a channel with no reservation in {} days", r.quietDays), by(x => x.channels.some(c => c.quiet === r.quietDays))], ['missing', Hx('SayMissingFromAChannelThatCounts', "Missing from a channel that counts"), by(x => x.missing.length > 0)], ['na', Hx('SayWithAChannelNotApplicable', "With a channel not applicable"), by(x => Object.values(x.cell || {}).some(v => v.na))], ['none', Hx('SayWithNoChannel', "With no channel"), by(x => !x.channels.length)]], s.state)
      + pfPill('data-chsel="sort"', Hx('SayOrder', "Order"), [['', Hx('SayByName', "By name")], ['few', Hx('SayFewestLiveChannelsFirst', "Fewest live channels first")], ['many', Hx('SayMostLiveChannelsFirst', "Most live channels first")], ['need', Hx('SayMostNeedingAttentionFirst', "Most needing attention first")]], s.sort)
      + (s.channel || s.state ? '<button type="button" class="pfchip clear" data-chclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  function chDraw() {
    const s = chx, r = s.data; if (!r || !$('chlist')) return;
    chPopClose();
    const shown = r.rows.filter(chFit); chx.shown = shown; const cmp = (a, b) => a.t.localeCompare(b.t, undefined, { numeric: true, sensitivity: 'base' });
    if (s.sort === 'few') shown.sort((a, b) => a.live - b.live || cmp(a, b)); else if (s.sort === 'many') shown.sort((a, b) => b.live - a.live || cmp(a, b));
    else if (s.sort === 'need') shown.sort((a, b) => (b.need || 0) - (a.need || 0) || cmp(a, b));
    const line = $('chfilters').querySelector('.fline'), left = line ? line.scrollLeft : 0, held = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.chsel : '';
    const grid = $('chlist').querySelector('.chgrid'), gridLeft = grid ? grid.scrollLeft : 0;
    $('chfilters').innerHTML = chFilters();
    const now = $('chfilters').querySelector('.fline'); if (now) now.scrollLeft = left;
    if (held) { const again = $('chfilters').querySelector('[data-chsel="' + held + '"]'); if (again) again.focus({ preventScroll: true }); }
    // the listings unlisted or inactive in the PMS (Shervin, 13 December 2026, 7:27 pm): tucked under the grid, shown when asked
    // for, with no expectation on them and counted nowhere
    const tucked = (r.tucked || []).filter(chFit);
    $('chlist').innerHTML = '<div class="pfbulk"><span>' + Hx('SayListingsShown9mv1', "{} listings shown", '<b>' + n(shown.length) + '</b>') + ' · ' + Hx('SayLiveChannels1kdb', "{} live channels", n(shown.reduce((t, x) => t + x.live, 0))) + '</span></div>'
      + (shown.length ? chGrid(shown) : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No listing fits these filters") + '</b></div>')
      + ((r.tucked || []).length ? '<div class="chtuck"><button type="button" class="btn small line" data-chtuck aria-expanded="' + s.tucked + '">' + icon(s.tucked ? 'chevron-down' : 'chevron-right') + '<span>' + Hx('SaySeeUnlistedInactive6diw', "See unlisted/inactive") + ' (' + n(tucked.length) + ')</span></button>'
        + (s.tucked ? '<p class="hint">' + Hx('SayGenieIsOnForTheseButTheyAreUnlistedOrInactiv3ngj', "Genie is on for these, but they are unlisted or inactive in the PMS: nothing is expected of their channels, and they are not counted.") + '</p>' + (tucked.length ? chGrid(tucked, true) : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No listing fits these filters") + '</b></div>') : '') + '</div>' : '');
    const g2 = $('chlist').querySelector('.chgrid'); if (g2) g2.scrollLeft = gridLeft;      // a box ticked far to the right keeps the grid where it was
    chSelBar();
  }
  const chHead = r => {
    // its number (Shervin, 13 December 2026, 7:25 pm): the share of the cells that count that are live as their PMS says, out of
    // 100. A listing counts when Genie is on for it and the PMS has it active and listed; a cell counts where its channel is
    // ticked and the listing qualifies (10:37 pm, 10:59 pm), and a missing one counts against it
    const need = r.rows.reduce((t, x) => t + (x.need || 0), 0), quiet = r.channels.reduce((t, c) => t + c.quiet, 0), soon = r.channels.reduce((t, c) => t + (c.soon || 0), 0);
    return '<span class="rtscore big">' + (r.percent === null ? '–' : r.percent + '%') + '</span><p>' + (r.genie
        ? Hx('SayOfTheChannelsExpectedAreLiveOfAcrossTheListi7arr', "of the channels expected are live: {} of {}, across the {} listings Genie is on for that are active and listed in the PMS. Every channel that is ticked is expected on each listing that qualifies.", '<b>' + n(r.total) + '</b>', n(r.connected), '<b>' + n(r.counted) + '</b>')
          + (need ? ' ' + Hx('SayNeedAttention3pt3', "{} need attention.", '<b>' + n(need) + '</b>') : '') + (soon ? ' ' + Hx('SayAreLiveWithNoReservationInDays2uxz', "{} are live with no reservation in {} days.", '<b>' + n(soon) + '</b>', r.soonDays) : '') + (quiet ? ' ' + Hx('SayAreLiveWithNoReservationInDays2uxz', "{} are live with no reservation in {} days.", '<b>' + n(quiet) + '</b>', r.quietDays) : '')
          + (r.na ? ' ' + (r.na === 1 ? Hx('Say1IsNotApplicableAndNotCounted2pqu', "1 is not applicable and not counted.") : Hx('SayAreNotApplicableAndNotCounted92wu', "{} are not applicable and not counted.", n(r.na))) : '')
          + ((r.tucked || []).length ? ' ' + Hx('SayMoreAreUnlistedOrInactiveInThePMSAndNotCount0b38', "{} more are unlisted or inactive in the PMS and not counted.", n(r.tucked.length)) : '')
        : Hx('SayGenieIsOnForNoListingYetTurnItOnInChannelsAr77ul', "Genie is on for no listing yet. Turn it on in {}: channels are counted for the listings Genie is on for.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>')) + '</p>';
  };
  // the data again after a change, drawn where the reader was: the grid, its filters and its scroll stay
  async function chReload() {
    const r = await get('/api/listingchannels?day=' + pfToday()).catch(() => null);
    if (!r || r.loading || r.none || !r.rows) return render();
    chx.data = r; const h = document.querySelector('.chhead'); if (h) h.innerHTML = chHead(r); chDraw();
  }
  views.listingchannels = async () => {
    document.title = W('ListingChannels') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listingchannels?day=' + pfToday());
    if (r && r.loading) return pfLoading('ListingChannels', 'listingchannels', r);
    if (!r || r.none) return pfNone('ListingChannels');
    chx.data = r;
    // the reservations say which channels bring them: while they are still being opened the page asks again, a few times
    if (!r.booked && chx.tries < 6) { chx.tries++; setTimeout(() => { if (route()[0] === 'listingchannels') render(); }, 3000); } else if (r.booked) chx.tries = 0;
    ready = () => { chDraw(); const i = $('chq'); if (i) i.value = chx.q; };
    return appHead('ListingChannels') + '<div class="pf rt"><div class="rthead chhead">' + chHead(r) + '</div>' + (r.genie ? '<div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="chq" class="field" placeholder="' + Hx('SaySearchByListingCityOrChannel3yv3', "Search by listing, city or channel") + '" aria-label="' + Hx('SaySearchTheListings', "Search the listings") + '" autocomplete="off"></div>'
      + '<div id="chfilters"></div></div><div id="chlist"></div><div id="chsel" class="selbar chsel" role="toolbar" aria-label="' + Hx('SayChangeThePickedCells', "Change the picked cells") + '" hidden></div>' : '') + '</div>';
  };
  // What a cell holds, for a quick audit (Shervin, 13 December 2026, 10:38 pm): how it stands, the last reservation from that
  // channel, and the last three with their dates, guest and total; the latest booked first
  function chInfo(x, name) {
    const c = x.channels.find(k => k.name === name), e = (x.cell || {})[name] || {}, list = e.recent || [];
    const state = e.na ? [chNaWhy(x, name, e), c ? chState(c) : Tx('SayNotOnIt061c', "not on it"), c ? chLiveSaid(c.live) : ''].filter(Boolean).join(' · ') : c ? [chLiveSaid(c.live), chState(c), chWhy(c), c.unit ? Tx('SayThroughItsUnit8nzx', "through its unit {}", c.unit) : ''].filter(Boolean).join(' · ') : Tx('SayNotOn5aqg', "Not on {}", chName(name)) + (e.counts ? ' · ' + Tx('SayMissingItCountsAgainstTheScore09h7', "missing: it counts against the score") : '');
    return '<p class="chpst"><b>' + esc(x.t) + '</b> · ' + esc(chName(name)) + '</p><p class="chpst dim">' + esc(state) + (e.forced ? ' · ' + esc(Tx('SayCountedByHand7qby', "counted by hand")) : '') + '</p>'
      + (e.task ? '<p class="chptask">' + icon('check') + ' ' + Hx('SayATaskIsOpenForIt5kzc', "A task is open for it: {}", '<a class="at" href="/' + esc(e.task) + '">#' + esc(e.task) + '</a>') + '</p>' : '')
      + '<p class="chplast">' + (e.last ? Hx('SayLastReservation92ms', "Last reservation: {}", '<b>' + esc(pfDay(e.last, true)) + '</b>') : list.length ? Hx('SayNoReservationBookedFromItToThisDay', "No reservation booked from it to this day") : Hx('SayNoReservationFromYet0453', "No reservation from {} yet", esc(chName(name)))) + '</p>'
      + (list.length ? '<ul class="chpres">' + list.map(b => '<li><span class="chpd">' + esc(pfDay(b.in) + ' – ' + pfDay(b.out)) + '</span><span class="chpg">' + esc(b.guest || Tx('SayNoGuestName', "No guest name")) + '</span><span class="chpt">' + esc(b.total !== null && b.total !== undefined ? pfMoney(b.total, b.cur) : '–') + '</span></li>').join('') + '</ul>' : '');
  }
  const chPop = { box: null, for: null, wait: 0, gone: 0 };
  function chPopClose() { clearTimeout(chPop.wait); clearTimeout(chPop.gone); if (chPop.box) chPop.box.remove(); chPop.box = null; chPop.for = null; }
  const chRowOf = h => chx.data && ([...chx.data.rows, ...(chx.data.tucked || [])].find(x => x.h === h) || null);
  function chPopOpen(td) {
    const x = chRowOf(td.dataset.chcell); if (!x) return;
    chPopClose();
    const box = document.createElement('div'); box.className = 'glance chpop'; box.setAttribute('role', 'tooltip');
    const c = x.channels.find(k => k.name === td.dataset.chname);
    box.innerHTML = chInfo(x, td.dataset.chname) + (c && c.page && c.page.url ? '<p class="chplink"><a class="at" href="' + esc(c.page.url) + '" target="_blank" rel="noopener">' + icon('arrow-up-right-from-square') + ' ' + Hx('SayOpenItsPageOn3nm3', "Open its page on {}", esc(chName(td.dataset.chname))) + '</a></p>' : '')
      + '<p class="chphint dim">' + Hx('SayPressCellsToPickThemThenChangeThemTogetherIn1r0l', "Press cells to pick them, then change them together in the bar at the foot.") + '</p>';
    document.body.appendChild(box); chPop.box = box; chPop.for = td;
    const r = td.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    let x0 = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
    box.style.left = (x0 + window.scrollX) + 'px'; box.style.top = (y + window.scrollY) + 'px';
    box.addEventListener('mouseenter', () => clearTimeout(chPop.gone)); box.addEventListener('mouseleave', () => { chPop.gone = setTimeout(chPopClose, 200); });
  }
  document.addEventListener('mouseover', e => {
    if (!window.matchMedia('(hover: hover)').matches || !e.target.closest) return;
    const td = e.target.closest('[data-chcell]');
    if (!td) { if (chPop.box && !e.target.closest('.chpop')) { clearTimeout(chPop.gone); chPop.gone = setTimeout(() => { if (chPop.for && !chPop.for.matches(':hover') && !(chPop.box && chPop.box.matches(':hover'))) chPopClose(); }, 200); } return; }
    clearTimeout(chPop.gone); if (chPop.for === td) return;
    clearTimeout(chPop.wait); chPop.wait = setTimeout(() => { if (td.matches(':hover') && document.contains(td)) chPopOpen(td); }, 250);
  });
  document.addEventListener('scroll', e => { if (chPop.box && !(e.target.closest && e.target.closest('.chpop'))) chPopClose(); }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && chPop.box) chPopClose();
    const td = e.target.closest && e.target.closest('[data-chcell]'); if (td && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); chPickToggle(td); }
  });
  // A cell pressed is picked, or let go; the bar at the foot shows as soon as one is picked (Shervin, 13 December 2026, 10:59 pm)
  function chPickSet(key, h, name, on) {
    if (on) chx.pick.set(key, { h, name }); else chx.pick.delete(key);
    for (const c of document.querySelectorAll('[data-chcell="' + CSS.escape(h) + '"][data-chname="' + CSS.escape(name) + '"]')) { c.classList.toggle('chpicked', on); c.setAttribute('aria-pressed', String(on)); }
  }
  function chPickToggle(td) {
    const h = td.dataset.chcell, name = td.dataset.chname, key = h + '|' + name, on = !chx.pick.has(key);
    if (on && chx.pick.size >= 2000) return toast(Tx('SayThatIsTheMostForOneGo', "That is the most for one go"));
    chPickSet(key, h, name, on); chSelBar();
  }
  function chSelBar() {
    const bar = $('chsel'); if (!bar) return;
    const count = chx.pick.size;
    if (!count) { bar.hidden = true; bar.innerHTML = ''; return; }
    const held = bar.querySelector('#chsetall'), was = held ? held.value : '';
    bar.hidden = false;
    bar.innerHTML = '<b aria-live="polite">' + (count === 1 ? Hx('Say1CellPicked04qs', "1 cell picked") : Hx('SayCellsPicked4ohi', "{} cells picked", n(count))) + '</b>'
      + '<select class="field" id="chsetall" aria-label="' + Hx('SayWhatThePickedCellsBecome', "What the picked cells become") + '"' + (chx.data && chx.data.can ? '' : ' disabled') + '><option value="">' + Hx('SayChangeThemTo479f', "Change them to…") + '</option>'
      + '<option value="na">' + Hx('SayNotApplicable', "Not applicable") + '</option><option value="counts">' + Hx('SayApplicable', "Applicable") + '</option><option value="auto">' + Hx('SayAutomaticAsTheChannelsRuleSays4mfz', "Automatic: as the channel's rule says") + '</option></select>'
      + '<button type="button" class="btn small" data-chselapply' + (was ? '' : ' disabled') + '>' + Hx('SayApply', "Apply") + '</button>'
      + '<button type="button" class="btn line small" data-chselclear>' + Hx('SayClear', "Clear") + '</button>';
    if (was) bar.querySelector('#chsetall').value = was;
  }
  async function chSelApply(btn) {
    const to = ($('chsetall') || {}).value, cells = [...chx.pick.values()]; if (!to || !cells.length || !chx.data) return;
    const byH = new Map([...chx.data.rows, ...(chx.data.tucked || [])].map(x => [x.h, x]));
    // taking overrides back is asked once more
    const back = cells.filter(c => { const e = ((byH.get(c.h) || {}).cell || {})[c.name] || {}; return e.na === 'set' || e.forced; }).length;
    if (to === 'auto' && back && !(await sure(back === 1 ? Tx('SayTakeBack1Override1n0r', "Take back 1 override?") : Tx('SayTakeBackOverrides3zl6', "Take back {} overrides?", n(back)), Tx('SayTakeThemBack', "Take them back"), Tx('SayThoseCellsGoBackToWhatEachChannelsRuleSaysOf3a52', "Those cells go back to what each channel's rule says of the listing.")))) return;
    btn.disabled = true;
    const got = await post('/api/listingchannels', { do: 'cells', cells: cells.map(c => ({ listing: c.h, channel: chOf(c.name).id })), set: to, confirmed: to === 'auto' }).catch(() => null);
    if (!got || !got.ok) { btn.disabled = false; return toast((got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    const said = to === 'na' ? Tx('SaySetToNotApplicable', "Set to not applicable") : to === 'counts' ? Tx('SaySetToApplicable', "Set to applicable") : Tx('SayBackToAutomatic', "Back to automatic");
    toast(said + ' · ' + (got.changedCells === 1 ? Tx('Say1CellChanged6win', "1 cell changed") : Tx('SayCellsChanged8h92', "{} cells changed", n(got.changedCells || 0))));
    chx.pick.clear(); chReload();
  }
  // What a number of what needs attention stands for (Shervin, 13 December 2026, 11:01 pm): "When you click on it, I want a
  // pop-up modal to show up and show all those listings with the item that needs attention." For a channel's number, the
  // listings shown that need attention on it; for a listing's, its channels; for the total, every listing shown with its
  // own. Each with what needs attention there: missing, not live, or a state the PMS does not call live, and why.
  function chNeedOf(x, name) {
    const e = (x.cell || {})[name] || {}; if (!e.counts) return null;
    const c = x.channels.find(k => k.name === name);
    if (!c) return { name, kind: 'missing', said: Tx('SayMissingNotOn96xa', "Missing: not on {}", chName(name)), task: e.task };
    if (c.state === 'live' && !c.reset) return null;
    if (c.reset) return { name, kind: 'attention', said: chWhy(c), page: c.page && c.page.url ? c.page.url : '', task: e.task };
    return { name, kind: c.state, said: [chState(c), chWhy(c)].filter(Boolean).join(' · '), page: c.page && c.page.url ? c.page.url : '', task: e.task, nopage: c.why === 'nopage' };
  }
  function chNeedOpen(btn) {
    const name = btn.dataset.chneed, h = btn.dataset.chneedh, r = chx.data, cols = chOrder(r).filter(chCounts);
    const rows = (h ? chx.shown.filter(x => x.h === h) : chx.shown).map(x => ({ x, items: (name ? [name] : cols).map(c => chNeedOf(x, c)).filter(Boolean) })).filter(z => z.items.length);
    const items = rows.flatMap(z => z.items.map(it => ({ x: z.x, it }))), total = items.length, fresh = items.filter(z => !z.it.task).length, x1 = h && rows[0] ? rows[0].x : null;
    const title = h ? Tx('SayNeedAttention5vfd', "{}: {} need attention", x1 ? x1.t : '', n(total)) : name ? (rows.length === 1 ? Tx('Say1ListingNeedsAttention9qvq', "{}: 1 listing needs attention", chName(name)) : Tx('SayListingsNeedAttention6vx2', "{}: {} listings need attention", chName(name), n(rows.length)))
      : Tx('SayListingsNeedAttentionOnChannelsInAll3566', "{} listings need attention, on {} channels in all", n(rows.length), n(total));
    const dot = k => '<span class="chg-c ' + (k === 'missing' ? 'none miss' : k) + '">' + (k === 'missing' ? '<span>–</span>' : '<i class="chdot"></i>') + '</span>';
    const d = document.createElement('dialog'); d.className = 'sheet chneeddlg'; d.setAttribute('aria-label', title);
    d.innerHTML = '<p class="q">' + esc(title) + '</p>'
      + (total - fresh ? '<p class="dim">' + (total - fresh === 1 ? Hx('Say1OfThemHasATaskOpenAlready3m5d', "1 of them has a task open already.") : Hx('SayOfThemHaveATaskOpenAlready4mxu', "{} of them have a task open already.", n(total - fresh))) + '</p>' : '')
      + '<ul class="chneedl">' + rows.map(({ x, items }) => '<li><a class="chneedt" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t) + '</a>' + (x.where || x.room ? '<small class="dim">' + esc([x.where, x.room].filter(Boolean).join(' · ')) + '</small>' : '')
        + '<ul>' + items.map(it => '<li>' + dot(it.kind) + '<span><b>' + esc(chName(it.name)) + '</b> ' + esc(it.said) + (it.page ? ' · <a class="at" href="' + esc(it.page) + '" target="_blank" rel="noopener">' + Hx('SayItsPage6rk1', "its page") + '</a>' : '')
          + (it.task ? ' · <a class="at chtaskl" href="/' + esc(it.task) + '">' + icon('check') + ' #' + esc(it.task) + '</a>' : '')
          // its page address, given here where the PMS gives none (Shervin, 13 December 2026, 11:34 pm)
          + (it.nopage && r.can ? '<form class="chpage" data-chpage="' + esc(x.h) + '" data-chname="' + esc(it.name) + '"><input class="field" type="url" name="url" aria-label="' + esc(Tx('SayItsPageAddressOn1j13', "Its page address on {}", chName(it.name))) + '" required><button type="submit" class="btn small">' + Hx('SaySave', "Save") + '</button></form>' : '')
          + '</span></li>').join('') + '</ul></li>').join('') + '</ul>'
      // one press makes a task of each that has none open yet (Shervin, 13 December 2026, 11:03 pm): given to the member, in
      // their Channels project, with no due date; those made before and still open are not made again
      + '<div class="col"><button type="button" class="btn" data-chneedtasks' + (fresh && r.can ? '' : ' disabled') + '>' + icon('check') + ' ' + (!fresh ? Hx('SayEveryOneHasATaskOpen', "Every one has a task open") : total === fresh ? Hx('SayCreateAllOfTheseIntoTasks', "Create all of these into tasks") : fresh === 1 ? Hx('SayCreateATaskForThe1WithoutOne2b3l', "Create a task for the 1 without one") : Hx('SayCreateTasksForTheWithoutOne53oc', "Create tasks for the {} without one", n(fresh))) + '</button>'
      + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayClose', "Close") + '</button><button type="button" class="btn line" data-chneedpick' + (total ? '' : ' disabled') + '>' + (total === 1 ? Hx('SayPickThisCell', "Pick this cell") : Hx('SayPickTheseCells44gq', "Pick these {} cells", n(total))) + '</button></div></div>';
    document.body.appendChild(d); d.showModal();
    const end = () => { d.close(); d.remove(); };
    d.addEventListener('cancel', ev => { ev.preventDefault(); end(); });
    d.addEventListener('submit', async ev => {
      const f = ev.target.closest('[data-chpage]'); if (!f) return; ev.preventDefault();
      const url = String(new FormData(f).get('url') || '').trim(), b = f.querySelector('button'); b.disabled = true;
      const got = await post('/api/listingchannels', { do: 'page', listing: f.dataset.chpage, channel: chOf(f.dataset.chname).id, url }).catch(() => null);
      b.disabled = false;
      if (!got || !got.ok) return toast((got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      f.outerHTML = ' · <span class="dim">' + Hx('SayPageAddressSavedItsRatingIsReadOnTheNextRunO87ql', "Page address saved: its rating is read on the next run of the loop") + '</span>'; chx.dirty = true;
    });
    d.addEventListener('close', () => { if (chx.dirty) { chx.dirty = false; chReload(); } });
    d.addEventListener('click', async ev => {
      if (ev.target === d || ev.target.closest('[data-no]')) return end();
      if (ev.target.closest('.chpage')) return;
      if (ev.target.closest('a')) return end();      // a listing's own window, a task or a channel's page opens over the page
      const make = ev.target.closest('[data-chneedtasks]');
      if (make) {
        make.disabled = true; make.innerHTML = Hx('SayCreatingTheTasks5vh0', "Creating the tasks…");
        const got = await post('/api/listingchannels', { do: 'tasks', cells: items.filter(z => !z.it.task).map(z => ({ listing: z.x.h, channel: chOf(z.it.name).id })) }).catch(() => null);
        if (!got || !got.ok) { make.disabled = false; make.innerHTML = Hx('SayCreateAllOfTheseIntoTasks', "Create all of these into tasks"); return toast((got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
        end(); toast((got.made === 1 ? Tx('Say1TaskMade09g3', "1 task made") : Tx('SayTasksMade2yrf', "{} tasks made", n(got.made))) + (got.workspace ? ' · ' + Tx('SayInChannelsGivenToYou1mj5', "in Channels, given to you") : ''), urlOf('tasks'), Tx('SayOpenTasks3290', "Open Tasks"));
        return chReload();
      }
      if (!ev.target.closest('[data-chneedpick]')) return;
      // picked for the bar at the foot, to set them all at once (a listing that is not on a channel and never will be: not applicable)
      for (const { x, it } of items) { if (chx.pick.size >= 2000) break; chPickSet(x.h + '|' + it.name, x.h, it.name, true); }
      end(); chSelBar(); toast(total === 1 ? Tx('Say1CellPicked04qs', "1 cell picked") : Tx('SayCellsPicked4ohi', "{} cells picked", n(total)));
    });
  }
  document.addEventListener('change', async e => {
    const k = e.target.dataset && e.target.dataset.chsel; if (k && chx.data) { chx[k] = e.target.value; return chDraw(); }
    if (e.target.id === 'chsetall') { const a = document.querySelector('[data-chselapply]'); if (a) a.disabled = !e.target.value; return; }
    const box = e.target.closest && e.target.closest('[data-chon]'); if (!box || !chx.data) return;
    const on = box.checked, name = box.dataset.chname;
    // unticking deactivates a channel's stats: asked once, and once confirmed while the page is open, the next ones go
    // ahead without asking (Shervin, 13 December 2026, 11:18 pm)
    if (!on && !chx.offOk) { if (!(await sure(Tx('SayDeactivateStatsFor6nz8', "Deactivate stats for {}?", chName(name)), Tx('SayDeactivateStats', "Deactivate stats"), Tx('SayListingsMissingFromNoLongerCountAgainstTheSc4zx1', "Listings missing from {} no longer count against the score, and nothing in its column counts. Tick it again any time. Other channels you untick from now on are deactivated without asking.", chName(name))))) { box.checked = true; return; } chx.offOk = true; }
    box.disabled = true;
    const got = await post('/api/listingchannels', { do: 'activate', channel: Number(box.dataset.chon), on, confirmed: !on }).catch(() => null);
    if (!got || !got.ok) { box.disabled = false; box.checked = !on; return toast((got && got.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayStatsActivatedFor6pa1', "Stats activated for {}", chName(name)) : Tx('SayStatsDeactivatedFor5n9f', "Stats deactivated for {}", chName(name))); chReload();
  });
  document.addEventListener('input', e => { if (e.target.id === 'chq') { chx.q = e.target.value; clearTimeout(chx.timer); chx.timer = setTimeout(chDraw, 120); } });
  document.addEventListener('click', e => {
    const pick = e.target.closest('[data-chpick]');
    if (pick && chx.data) { chx.channel = chx.channel === pick.dataset.chpick ? '' : pick.dataset.chpick; chDraw(); const l = $('chlist'); if (l) l.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }      // a channel of the table narrows the list to it
    const need = e.target.closest('[data-chneed]'); if (need && chx.data) { e.preventDefault(); return chNeedOpen(need); }
    const td = e.target.closest('[data-chcell]');
    if (td && chx.data) { if (e.target.closest('a')) return; e.preventDefault(); chPickToggle(td); if (!window.matchMedia('(hover: hover)').matches) chPopOpen(td); return; }      // on a screen with nothing to hover with, a press shows the card too
    const apply = e.target.closest('[data-chselapply]'); if (apply && chx.data) return chSelApply(apply);
    if (e.target.closest('[data-chselclear]') && chx.data) { chx.pick.clear(); return chDraw(); }
    if (chPop.box && !e.target.closest('.chpop')) chPopClose();
    if (e.target.closest('[data-chclear]') && chx.data) { chx.channel = ''; chx.state = ''; chDraw(); }
    if (e.target.closest('[data-chtuck]') && chx.data) { chx.tucked = !chx.tucked; chDraw(); }
  });

