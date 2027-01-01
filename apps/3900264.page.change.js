  /* ---------- a reservation of one's own changed at the PMS, and nights taken off sale (apps/3900264.change.js) ----------
     A window in two steps, as a new reservation has: what is wanted and why, which changes nothing, then how it stands beside how it would, and only that is confirmed. */
  const pfc = { form: null, d: null, seen: null };
  const pfcStay = s => '<b>' + esc(pfDay(s.in, true)) + ' → ' + esc(pfDay(s.out, true)) + '</b>', pfcCount = s => s.nights + ' ' + (s.nights === 1 ? Hx('SayNight3xk3', "night") : Hx('SayNights22n6', "nights"));
  const pfcPlace = l => (l ? esc(l.t + (l.parent ? ' · ' + l.parent : '')) : ''), pfcNights = s => pfcStay(s) + ' · ' + pfcCount(s), pfcNights2 = s => pfcStay(s) + '<br><small class="dim">' + pfcCount(s) + '</small>';
  const pfcCoin = (v, cur) => (v === null || v === undefined ? '' : esc((cur ? cur + ' ' : '') + Number(v).toFixed(2)));
  const pfcMay = (r, k) => !r.does || (k === 'end' ? r.does.end : r.does.change);      // (to end one is a right of its own)
  const pfcTitle = () => Tx('SayChangeTheReservation', "Change the {reservation}");
  // who has a night that is wanted: a guest, or why it is closed
  const pfcTaken = list => (list.length ? '<div class="pfnclash"><b>' + Hx('SayNotFree', "Not free") + '</b>' + list.map(x => '<span>' + [esc(pfDay(x.from, true)) + ' → ' + esc(pfDay(x.to, true)), x.h ? '<button type="button" class="u" data-pfbook="' + esc(x.h) + '">' + esc(x.guest || x.code) + '</button>' : esc(x.why === 'booked' ? Tx('SayBooked', "Booked") : menuSay('MultiCalendarBlocks', x.why) || Tx('SayBlocked', "Blocked")), esc(x.note || '')].filter(Boolean).join(' · ') + '</span>').join('') + '</div>' : '');
  const pfcWarn = list => list.map(w => '<p class="hint pfnwarn">' + icon('clock') + ' ' + esc(w) + '</p>').join('');

  pfcOpen = windowOnce(pfcOpen);
  async function pfcOpen(h) {
    const r = await ask('/api/reservations/change?booking=' + encodeURIComponent(h));
    if (!r || !r.ok) return dialog(pfcTitle(), icon('calendar'), '<p class="hint">' + esc((r && r.error) || Tx('SayThatCouldNotBeReadJustNowTryAgain8lfy', "That could not be read just now. Try again.")) + '</p>' + dlgEnd());
    pfc.form = r; pfc.seen = null; pfc.d = { do: pfcMay(r, 'dates') ? 'dates' : 'end', in: r.now.in, out: r.now.out, listing: '', price: 'app', amount: '', time: '', by: 'us', terms: false, why: '' };
    pfcDraw();
  }
  function pfcDraw(err) {
    const r = pfc.form, d = pfc.d, wants = d.do === 'dates' || d.do === 'home', cur = (r.now.money && r.now.money.cur) || '', opt = (v, t, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>';
    const field = (name, label, type, extra) => '<label class="fl"><span>' + label + '</span><input class="field" type="' + type + '" name="' + name + '" value="' + esc(d[name]) + '" autocomplete="off"' + (extra || '') + '></label>';
    const body = '<p class="pfrsum pfcwho">' + esc([r.booking.guest, r.booking.code].filter(Boolean).join(' · ')) + '<br>' + pfcNights(r.now) + ' · ' + pfcPlace(r.now.listing) + (r.now.money ? ' · ' + pfcCoin(r.now.money.total, cur) : '') + '</p>'
      + '<div class="pfchips pfnkind" role="group" aria-label="' + esc(W('ReservationChanges')) + '">' + menuPairs('ReservationChanges').filter(([k]) => !(r.asked && k === 'late') && pfcMay(r, k)).map(([k, name]) => '<button type="button" class="pfchip" data-pfckind="' + k + '" aria-pressed="' + (d.do === k) + '">' + name + '</button>').join('') + '</div>'
      + (d.do === 'dates' ? '<div class="pfnrow">' + field('in', Hx('SayArrival', "Arrival"), 'date', ' required') + field('out', Hx('SayDeparture', "Departure"), 'date', ' required') + '</div>' : '')
      + (d.do === 'home' ? (r.homes.length ? fl('pfcl', Tx('SayListing', "{Listing}"), '<select class="field" id="pfcl" name="listing">' + opt('', Tx('SayChooseTheListing', "Choose the {listing}"), !d.listing) + r.homes.map(x => opt(x.h, x.t + (x.parent ? ' · ' + x.parent : '') + (x.max ? ' · ' + Tx('SaySleeps5eqb', "Sleeps {}.", x.max).replace(/\.$/, '') : ''), x.h === d.listing)).join('') + '</select>') : '<p class="hint">' + Hx('SayThereIsNoOtherHomeOnThisConnection8zfn', "There is no other home on this {connection}.") + '</p>') : '')
      + (d.do === 'late' ? '<div class="pfnrow">' + field('time', Hx('SayLeavesAt', "Leaves at"), 'time', ' required') + field('amount', Hx('SayCharge', "Charge") + (cur ? ' (' + esc(cur) + ')' : ''), 'text', ' inputmode="decimal"') + '</div><p class="hint">' + (r.leaves ? Hx('SayTheyLeaveAtNowTheChargeIsPutOnTheReservation96vd', "They leave at {} now. The charge is put on the {reservation}; left empty, nothing is charged.", esc(r.leaves)) : Hx('SayTheChargeIsPutOnTheReservationLeftEmptyNothi9dr5', "The charge is put on the {reservation}; left empty, nothing is charged.")) + '</p>' : '')
      + (d.do === 'end' && !r.asked ? fl('pfcb', Tx('SayWhoEndsIt', "Who ends it"), '<select class="field" id="pfcb" name="by">' + menuOpts('ReservationChangeBy', d.by) + '</select>') : '')
      + (wants ? fl('pfcp', Tx('SayPrice', "Price"), '<select class="field" id="pfcp" name="price">' + menuOpts('ReservationChangePrices', d.price, { app: [esc(r.app)] }) + '</select>') + (d.price === 'set' ? field('amount', Hx('SayAccommodationFare', "Accommodation fare") + (cur ? ' (' + esc(cur) + ')' : ''), 'text', ' inputmode="decimal" required') : '')
        + '<label class="ck"><input type="checkbox" name="terms"' + (d.terms ? ' checked' : '') + '><span>' + Hx('SayPassOverTheListingsTermsMinimumNightsAdvance5qgn', "Pass over the {listing}'s terms: minimum nights, advance notice") + '</span></label>' : '')
      + fl('pfcw', Tx('SayWhy', "Why"), '<input class="field" id="pfcw" name="why" maxlength="' + longest('CharactersInAValue') + '" required autocomplete="off" value="' + esc(d.why) + '">', Hx('SayOneLineItIsKeptWithTheChange3a9n', "One line. It is kept with the change."))
      + dlgEnd(Tx('SayNext', "Next"));
    const dlg = dialog(pfcTitle(), icon('calendar'), body, { pfcform: '1' }); dlgApp('Reservations'); if (err) sayIn(dlg.querySelector('form'), err);
  }
  // what was said on the way through its form on Mench, looked at once more here as what is typed in this window is (apps/6016312.trees.js)
  async function pfcWalked(body, r) { await pfcOpen(body.booking); if (!pfc.d) return; for (const [k, v] of Object.entries(body)) if (k in pfc.d) pfc.d[k] = v; pfc.seen = r.preview; pfcReview(r.preview); }
  const pfcRead = f => { const d = pfc.d; for (const n of ['in', 'out', 'listing', 'price', 'amount', 'time', 'by', 'why']) if (f.elements[n]) d[n] = String(f.elements[n].value || '').trim(); if (f.elements.terms) d.terms = f.elements.terms.checked; };
  const pfcBody = confirm => ({ ...pfc.d, booking: pfc.form.booking.h, seen: pfc.seen ? pfc.seen.seen : undefined, confirm: confirm || undefined });
  function pfcReview(p) {
    const a = p.was, z = p.then, ended = p.do === 'end', m = a.money || {}, t = (z && z.money) || {}, wants = p.do === 'dates' || p.do === 'home', cell = (x, y) => (x === y || y === '' ? '<td colspan="2">' + x + '</td>' : '<td>' + (x || '–') + '</td><td><b>' + y + '</b></td>');
    const said = { nights: cell(pfcNights2(a), ended ? '' : pfcNights2(z)), listing: cell(pfcPlace(a.listing), ended ? '' : pfcPlace(z.listing)), leaves: p.late ? cell(esc(p.late.was || '–'), esc(p.late.time)) : '', charge: p.late && p.late.amount ? cell('–', pfcCoin(p.late.amount, m.cur)) : '',
      ...(wants && (a.money || (z && z.money)) ? Object.fromEntries(['fare', 'cleaning', 'taxes', 'total'].map(k => [k, m[k] || t[k] ? cell(pfcCoin(m[k], m.cur), pfcCoin(t[k], t.cur || m.cur) || (z.money && p.price !== 'app' ? Hx('SayWorksItOut83xg', "{} works it out", esc(p.app)) : '?')) : ''])) : a.money ? { total: cell(pfcCoin(m.total, m.cur), '') } : {}),
      state: ended ? cell(esc(p.booking.status), p.asked ? Hx('SayClosed', "Closed") : Hx('SayCanceled', "Canceled")) : '', why: '<td colspan="2">' + esc(p.why) + '</td>', through: '<td colspan="2">' + esc(p.connection) + ' · ' + esc(p.app) + '</td>' };
    const body = '<p class="pfrsum pfcwho">' + esc([p.booking.guest, p.booking.code].filter(Boolean).join(' · ')) + '</p><table class="pfnsee pfcsee">' + (ended ? '' : '<thead><tr><th></th>' + menuHeads('ReservationChangeColumns') + '</tr></thead>') + '<tbody>' + menuPairs('ReservationChangeReview', said).map(([, name, cells]) => (cells ? '<tr><th scope="row">' + name + '</th>' + cells + '</tr>' : '')).join('') + '</tbody></table>'
      + pfcTaken(p.taken) + pfcWarn(p.warnings)
      + (p.can ? '<p class="hint">' + (ended ? Hx('SayThisEndsTheReservationAtItsNightsAreOnSaleAg482p', "This ends the {reservation} at {}: its nights are on sale again at once, and whatever {} does by itself then happens, {messages} to the {guest} included.", esc(p.app), esc(p.app)) : Hx('SayThisChangesTheReservationAtAndWhateverDoesBy4bzk', "This changes the {reservation} at {}, and whatever {} does by itself then happens, {messages} to the {guest} included.", esc(p.app), esc(p.app))) + '</p>' : '')
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-pfcback>' + esc(W('Back')) + '</button>' + (p.can ? '<button type="submit" class="btn">' + (ended ? Hx('SayEndItAt4aiq', "End it at {}", esc(p.app)) : Hx('SayChangeItAt1vrg', "Change it at {}", esc(p.app))) + '</button>' : '') + '</div>';
    dialog(Tx('SayReviewBeforeItIsChanged', "Review before it is changed"), icon('calendar'), body, { pfcmake: '1' }); dlgApp('Reservations');
  }
  // what was changed from here before, on the reservation's own window: when, by whom, what and why
  const pfcPast = list => (!list || !list.length ? '' : '<div class="pfnclash"><b>' + Hx('SayChangedFromMench67mq', "Changed from {Mench}") + '</b>' + list.map(x => '<span><small class="dim">' + esc(new Date(x.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + ' · ' + esc(x.by.name) + '</small><br>' + x.lines.map(esc).join('<br>') + '</span>').join('') + '</div>');
  // on that window: the way to change it where it is one's own, and else where it is changed
  const pfcBtn = (h, c) => (c && c.can ? '<button type="button" class="btn small line" data-pfcopen="' + esc(h) + '">' + icon('calendar') + '<span>' + (c.does && !c.does.change ? Hx('SayEndIt', "End it") : Hx('SayChangeIt', "Change it")) + '</span></button>' : '');
  const pfcSaid = c => (!c ? '' : (c.site ? '<p class="hint">' + Hx('SayBookedAtItsNightsItsPriceAndItsEndAreChanged23fh', "Booked at {}: its nights, its price and its end are changed there.", esc(c.site)) + '</p>' : c.why ? '<p class="hint">' + esc(c.why) + '</p>' : '') + pfcPast(c.past));

  /* Nights of a listing closed by hand, or opened again: asked for in the window of a new reservation, or at a block in the calendar */
  const pfcOff = { d: null };
  async function pfcNightsAsk(d, f) {
    const r = await post('/api/reservations/nights', d).catch(() => null), no = (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); if (!r || !r.ok) return f ? sayIn(f, no) : toast(no);
    if (r.done) { const dlg = $('dlg'); if (dlg && dlg.open) { dlg.dataset.dirty = ''; dlg.close(); } toast(r.done.open ? Tx('SayOpenAgainAtTheCalendarShowsItOnceItIsReadBac591r', "Open again at {}. The {calendar} shows it once it is read back", r.app) : Tx('SayBlockedAtTheCalendarShowsItOnceItIsReadBack35r3', "Blocked at {}. The {calendar} shows it once it is read back", r.app)); if (route()[0] === 'multicalendar') setTimeout(() => { if (route()[0] === 'multicalendar') late('mcLoad'); }, 6000); return; }
    const p = r.preview; pfcOff.d = d;
    dialog(p.open ? Tx('SayOpenTheseNights', "Open these nights") : Tx('SayBlockTheseNights', "Block these nights"), icon('calendar'), '<table class="pfnsee"><tbody>' + menuPairs('ReservationChangeReview', { listing: pfcPlace(p.listing), nights: pfcNights(p), reason: p.open ? '' : esc(menuSay('BlockReasons', p.reason) || ''), why: esc(p.why), through: esc(p.connection) + ' · ' + esc(p.app) }).map(([, name, said]) => (said ? '<tr><th scope="row">' + name + '</th><td>' + said + '</td></tr>' : '')).join('') + '</tbody></table>'
      + pfcTaken(p.taken) + pfcWarn(p.warnings) + (p.can ? '<p class="hint">' + (p.open ? Hx('SayAnybodyCanBookTheseNightsAgainOnEveryChannel72hj', "Anybody can book these nights again, on every {channel} the {listing} is on.") : Hx('SayNobodyCanBookTheseNightsOnAnyChannelTheListi9hxx', "Nobody can book these nights, on any {channel} the {listing} is on.")) + '</p>' : '')
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button>' + (p.can ? '<button type="submit" class="btn">' + (p.open ? Hx('SayOpenThemAt4x3j', "Open them at {}", esc(p.app)) : Hx('SayBlockThemAt1djx', "Block them at {}", esc(p.app))) + '</button>' : '') + '</div>', { pfcoff: '1' });
    dlgApp('MultiCalendar');
  }

  const pfbWalked = body => pfcNightsAsk(body);

  document.addEventListener('click', e => {
    const open = e.target.closest('[data-pfcopen]'), kind = e.target.closest('[data-pfckind]'), back = e.target.closest('[data-pfcback]'), free = e.target.closest('[data-pfcfree]');
    if (open) { e.preventDefault(); return pfcOpen(open.dataset.pfcopen); }
    if (kind) { const f = kind.closest('form'); if (f) pfcRead(f); pfc.d.do = kind.dataset.pfckind; pfc.d.amount = ''; return pfcDraw(); }
    if (back) { e.preventDefault(); return pfcDraw(); }
    if (free) { e.preventDefault(); return pfcNightsAsk({ listing: free.dataset.pfcfree, in: free.dataset.a, out: free.dataset.z, open: true }); }
  });
  document.addEventListener('change', e => { const f = e.target.closest('form[data-pfcform]'); if (f && e.target.name === 'price') { pfcRead(f); pfcDraw(); } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pfcform], form[data-pfcmake], form[data-pfcoff]')) return;
    e.preventDefault(); const go = f.querySelector('button[type=submit]'); if (!go || go.disabled) return;
    const was = go.textContent, off = f.matches('[data-pfcoff]'), making = f.matches('[data-pfcmake]'), again = () => { go.disabled = false; go.textContent = was; }; go.disabled = true; go.textContent = making || off ? Tx('SayChangingIt1j4s', "Changing it…") : Tx('SayChecking33iq', "Checking…"); sayIn(f, '');
    if (off) { await pfcNightsAsk({ ...pfcOff.d, confirm: true }, f); return again(); }
    if (!making) { pfcRead(f); pfc.seen = null; }
    const r = await post('/api/reservations/change', pfcBody(making)).catch(() => null);
    if (!r || !r.ok) { again(); return sayIn(f, (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    if (r.preview) { pfc.seen = r.preview; return pfcReview(r.preview); }
    const dlg = $('dlg'); if (dlg && dlg.open) { dlg.dataset.dirty = ''; dlg.close(); }
    if (r.notes && r.notes.length) { dialog(Tx('SayChangedWithSomethingToMind0cwk', "Changed, with something to mind"), icon('calendar'), pfcWarn(r.notes) + dlgEnd()); dlgApp('Reservations'); } else toast(Tx('SayChangedAtItShowsHereOnceItIsReadBackInAFewSe5b4y', "Changed at {}. It shows here once it is read back, in a few seconds", r.app || ''));
    if (route()[0] === 'reservations') setTimeout(() => { if (route()[0] === 'reservations') pfResLoad(false); }, 6000);
  });
