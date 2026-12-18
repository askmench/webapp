  /* ---------- making a booking at the PMS (Shervin, 12 December 2026, 3:55 pm): a new one, one like another, an owner's stay ----------
     One window in two steps. The first is filled in and sends nothing: the server answers with what would be made (POST
     /api/reservations/new). The second shows that, with the bookings already on those nights, and makes it only when pressed. */
  const pfn = { form: null, d: null, seen: null, timer: 0, found: [] };
  const pfnKinds = () => [['guest', Hx('SayAGuestsBooking1cdk', "A guest's booking")], ['owner', Hx('SayAnOwnersStay2duj', "An owner's stay")], ['family', Hx('SayAnOwnersFriendsAndFamily51hm', "An owner's friends and family")]];
  const pfnStates = () => ({ confirmed: Tx('SayConfirmed', "Confirmed"), reserved: Tx('SayReservedHoldsTheNights77l2', "Reserved: holds the nights"), awaiting_payment: Tx('SayAwaitingPayment', "Awaiting payment"), inquiry: Tx('SayInquiryHoldsNoNights2qnf', "Inquiry: holds no nights") });
  async function pfnOpen(opts = {}) {
    const title = opts.from ? Tx('SayDuplicateReservation', "Duplicate reservation") : Tx('SayNewReservation', "New reservation");
    dialog(title, icon('calendar'), '<p class="hint">' + Hx('SayReadingYourListings35bt', "Reading your listings…") + '</p>' + dlgEnd());
    dlgApp('Reservations');
    const r = await ask('/api/reservations/new?' + new URLSearchParams({ ...(opts.from ? { from: opts.from } : {}), ...(opts.listing ? { listing: opts.listing } : {}) }).toString());
    const say = text => dialog(title, icon('calendar'), '<p class="hint">' + text + '</p>' + dlgEnd());
    if (!r || !r.ok) return say(Hx('SayThatCouldNotBeReadJustNowTryAgain8lfy', "That could not be read just now. Try again."));
    if (r.loading) return say(Hx('SayYourListingsAreStillBeingReadTryAgainInAMome1byj', "Your listings are still being read. Try again in a moment."));
    if (r.none || !r.can) return say(esc(r.why || Tx('SayNoConnectionOfYoursCanMakeABookingYet9fot', "No connection of yours can make a booking yet.")) + ' <a class="u" href="' + urlOf('connectors') + '">' + esc(W('Connectors')) + '</a>');
    const src = r.from || null, first = (src && r.listings.find(x => x.h === src.listing)) || r.listings.find(x => x.h === r.start) || r.listings[0];
    pfn.form = r; pfn.seen = null; pfn.found = [];
    pfn.d = { kind: 'guest', listing: first.h, in: '', out: '', adults: src && src.guests ? String(Math.max(1, src.guests)) : '2', children: '0', infants: '0', pets: '0', gmode: src && src.guestOf ? 'same' : 'new', guest: '', guestName: '', gq: '',
      first: '', last: '', email: '', phone: '', status: 'confirmed', fare: src && src.fare !== null && src.fare !== undefined ? String(src.fare) : '', cleaning: src && src.cleaning !== null && src.cleaning !== undefined ? String(src.cleaning) : '', cal: false, terms: false, owner: '', note: '' };
    pfnDraw();
  }
  function pfnDraw(err) {
    const r = pfn.form, d = pfn.d, src = r.from, l = r.listings.find(x => x.h === d.listing) || r.listings[0], stay = d.kind !== 'guest', conn = r.connections.find(c => c.handle === l.conn) || { name: l.conn, app: '' };
    const opt = (v, t, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>';
    const numf = (name, label, min) => '<label class="fl"><span>' + label + '</span><input class="field" type="number" inputmode="numeric" name="' + name + '" min="' + min + '" max="50" value="' + esc(d[name]) + '"></label>';
    const textf = (name, label, type, extra) => '<label class="fl"><span>' + label + '</span><input class="field" type="' + type + '" name="' + name + '" value="' + esc(d[name]) + '" autocomplete="off"' + (extra || '') + '></label>';
    const radio = (v, label) => '<label><input type="radio" name="gmode" value="' + v + '"' + (d.gmode === v ? ' checked' : '') + '><span>' + label + '</span></label>';
    if (stay && d.gmode === 'new' && !d.first && !d.last && !d.email) d.gmode = 'none';
    if (!stay && d.gmode === 'none') d.gmode = src && src.guestOf ? 'same' : 'new';
    const guest = '<fieldset class="pmsback pfng"><legend>' + (stay ? Hx('SayWhoStays', "Who stays") : Hx('SayGuest', "Guest")) + '</legend>'
      + (stay ? radio('none', d.kind === 'owner' ? Hx('SayTheOwner', "The owner") : Hx('SayNobodyNamed', "Nobody named")) : '')
      + (src && src.guestOf ? radio('same', Hx('SayTheSameGuest4qv0', "The same guest: {}", esc(src.guestOf.name))) : '') + radio('find', Hx('SayAGuestYouAlreadyHave', "A guest you already have")) + radio('new', Hx('SayANewGuest', "A new guest"))
      + (d.gmode === 'find' ? '<div class="pfnfind"><input class="field" type="search" name="gq" value="' + esc(d.gq) + '" placeholder="' + Hx('SayNameEmailOrPhone7e9c', "Name, email or phone") + '" aria-label="' + Hx('SayFindAGuest', "Find a guest") + '" autocomplete="off"><div class="pfnfound" id="pfnfound">' + pfnFound() + '</div></div>' : '')
      + (d.gmode === 'new' ? '<div class="pfnrow">' + textf('first', Hx('SayFirstName', "First name"), 'text') + textf('last', Hx('SayLastName', "Last name"), 'text') + '</div><div class="pfnrow">' + textf('email', Hx('SayEmail', "Email"), 'email') + textf('phone', Hx('SayPhoneWithItsCountryCode01q2', "Phone, with its country code"), 'tel', ' placeholder="+1 604 555 0100"') + '</div>' : '')
      + '</fieldset>';
    const body = (src ? '<p class="hint">' + icon('copy') + ' ' + Hx('SayLikeOfItsListingGuestAndPriceAreFilledInChoo7qju', "Like {} of {}: its listing, guest and price are filled in. Choose the nights.", esc(src.code || ''), esc(src.guest || '')) + '</p>' : '')
      + '<div class="pfchips pfnkind" role="group" aria-label="' + Hx('SayWhatToMake', "What to make") + '">' + pfnKinds().map(k => '<button type="button" class="pfchip" data-pfnkind="' + k[0] + '" aria-pressed="' + (d.kind === k[0]) + '">' + k[1] + '</button>').join('') + '</div>'
      + fl('pfnl', Tx('SayListing', "Listing"), '<select class="field" id="pfnl" name="listing">' + r.listings.map(x => opt(x.h, x.t + (x.parent ? ' · ' + x.parent : '') + (x.genie ? '' : ' (' + Tx('SayGenieOff', "Genie off") + ')'), x.h === l.h)).join('') + '</select>',
        Hx('SayMadeAtThrough6spb', "Made at {} through {}.", esc(conn.app || ''), esc(conn.name)) + (l.max ? ' ' + Hx('SaySleeps5eqb', "Sleeps {}.", esc(l.max)) : ''))
      + '<div class="pfnrow">' + textf('in', Hx('SayArrival', "Arrival"), 'date', ' required') + textf('out', Hx('SayDeparture', "Departure"), 'date', ' required') + '</div>'
      + '<div class="pfnrow four">' + numf('adults', Hx('SayAdults', "Adults"), 1) + numf('children', Hx('SayChildren', "Children"), 0) + numf('infants', Hx('SayInfants', "Infants"), 0) + numf('pets', Hx('SayPets', "Pets"), 0) + '</div>'
      + (stay ? (l.owners.length ? fl('pfnw', Tx('SayOwner', "Owner"), '<select class="field" id="pfnw" name="owner">' + (l.owners.length > 1 ? opt('', Tx('SayChooseTheOwner', "Choose the owner"), !d.owner) : '') + l.owners.map(o => opt(o.h, o.name, d.owner === o.h || l.owners.length === 1)).join('') + '</select>', Hx('SayConfirmedAtOnceWithNoPrice0wce', "Confirmed at once, with no price."))
          : '<p class="hint pfnwarn">' + icon('clock') + ' ' + Hx('SayNamesNoOwnerForThisListingSoAnOwnersStayCann0amt', "{} names no owner for this listing, so an owner's stay cannot be made on it.", esc(conn.app || '')) + '</p>') : '')
      + guest
      + (stay ? fl('pfnt', Tx('SayNote', "Note"), '<textarea class="field" id="pfnt" name="note" rows="2" maxlength="2000">' + esc(d.note) + '</textarea>', Hx('SayOptionalKeptOnTheReservation9rr8', "Optional. Kept on the reservation."))
        : fl('pfns', Tx('SayState', "State"), '<select class="field" id="pfns" name="status">' + Object.entries(pfnStates()).filter(([k]) => r.statuses.includes(k)).map(([k, t]) => opt(k, t, d.status === k)).join('') + '</select>')
          + '<div class="pfnrow">' + textf('fare', Hx('SayAccommodationFare', "Accommodation fare") + (l.cur ? ' (' + esc(l.cur) + ')' : ''), 'text', ' inputmode="decimal"') + textf('cleaning', Hx('SayCleaningFee', "Cleaning fee") + (l.cur ? ' (' + esc(l.cur) + ')' : ''), 'text', ' inputmode="decimal"') + '</div>'
          + (src && src.fare !== null && src.fare !== undefined ? '<p class="hint">' + Hx('SayTheOriginalWasNightsWithAFareOfClearTheFareT4b1x', "The original was {} nights, with a fare of {}. Clear the fare to have these nights priced anew.", esc(src.nights || ''), esc((src.cur ? src.cur + ' ' : '') + src.fare)) + '</p>' : '')
          + '<p class="hint">' + Hx('SayForTheWholeStayLeftEmptyPricesItItself9bcb', "For the whole stay. Left empty, {} prices it itself.", esc(conn.app || '')) + '</p>'
          + '<label class="ck"><input type="checkbox" name="cal"' + (d.cal ? ' checked' : '') + '><span>' + Hx('SayMakeItEvenIfTheCalendarShowsTheseNightsAsTak3jkr', "Make it even if the calendar shows these nights as taken") + '</span></label>'
          + '<label class="ck"><input type="checkbox" name="terms"' + (d.terms ? ' checked' : '') + '><span>' + Hx('SayPassOverTheListingsTermsMinimumNightsAdvance5qgn', "Pass over the listing's terms: minimum nights, advance notice") + '</span></label>')
      + dlgEnd(Tx('SayReview', "Review"));
    const dlg = dialog(src ? Tx('SayDuplicateReservation', "Duplicate reservation") : Tx('SayNewReservation', "New reservation"), icon('calendar'), body, { pfnform: '1' });
    dlgApp('Reservations');
    if (err) sayIn(dlg.querySelector('form'), err);
  }
  const pfnFound = () => { const d = pfn.d; return (d.guest ? '<span class="fpill on"><b>' + esc(d.guestName) + '</b></span>' : '')
    + pfn.found.filter(x => x.h !== d.guest).slice(0, 8).map(x => '<button type="button" class="pfchip" data-pfnguest="' + esc(x.h) + '" data-name="' + esc(x.name) + '">' + esc(x.name) + (x.sub ? ' <small>' + esc(x.sub) + '</small>' : '') + '</button>').join('')
    || (d.gq ? '<small class="dim">' + Hx('SayNoGuestByThatName35hk', "No guest by that name.") + '</small>' : ''); };
  // what is typed so far, kept while the window is drawn again
  function pfnRead(f) {
    const d = pfn.d, v = n => f.elements[n];
    for (const n of ['listing', 'in', 'out', 'adults', 'children', 'infants', 'pets', 'gq', 'first', 'last', 'email', 'phone', 'status', 'fare', 'cleaning', 'owner', 'note']) if (v(n)) d[n] = String(v(n).value || '').trim();
    for (const n of ['cal', 'terms']) if (v(n)) d[n] = v(n).checked;
    const g = f.querySelector('input[name=gmode]:checked'); if (g) d.gmode = g.value;
  }
  const pfnBody = (d, confirm) => { const src = pfn.form.from, guest = d.gmode === 'same' && src && src.guestOf ? src.guestOf.h : d.gmode === 'find' ? d.guest : d.gmode === 'new' ? { first: d.first, last: d.last, email: d.email, phone: d.phone } : null;
    return { kind: d.kind, listing: d.listing, in: d.in, out: d.out, guests: { adults: Number(d.adults || 0), children: Number(d.children || 0), infants: Number(d.infants || 0), pets: Number(d.pets || 0) }, guest,
      status: d.status, fare: d.fare, cleaning: d.cleaning, skip: { calendar: d.cal, terms: d.terms }, owner: d.owner, note: d.note, from: src ? src.h : undefined, confirm: confirm || undefined }; };
  function pfnReview(p) {
    const row = (k, v) => v ? '<tr><th>' + k + '</th><td>' + v + '</td></tr>' : '', g = p.guests, who = [g.adults + ' ' + (g.adults === 1 ? Hx('SayAdult321a', "adult") : Hx('SayAdults82n2', "adults")), g.children ? g.children + ' ' + Hx('SayChildren8o0x', "children") : '', g.infants ? g.infants + ' ' + Hx('SayInfants0ign', "infants") : '', g.pets ? g.pets + ' ' + Hx('SayPets1jsv', "pets") : ''].filter(Boolean).join(', ');
    const kind = (pfnKinds().find(k => k[0] === p.kind) || [])[1] || '', money = v => v === null || v === undefined ? '' : esc((p.cur ? p.cur + ' ' : '') + Number(v).toFixed(2));
    const body = '<table class="pfnsee">' + row(Hx('SayWhat', "What"), kind + (p.from ? ' · ' + Hx('SayLike43a3', "like {}", esc(p.from.code || '')) : ''))
      + row(Hx('SayListing', "Listing"), esc(p.listing.t + (p.listing.parent ? ' · ' + p.listing.parent : '')))
      + row(Hx('SayNights', "Nights"), '<b>' + esc(pfDay(p.in, true)) + ' → ' + esc(pfDay(p.out, true)) + '</b> · ' + p.nights + ' ' + (p.nights === 1 ? Hx('SayNight3xk3', "night") : Hx('SayNights22n6', "nights")))
      + row(Hx('SayWhoStays', "Who stays"), who) + row(Hx('SayOwner', "Owner"), p.owner ? esc(p.owner.name) : '')
      + row(Hx('SayGuest', "Guest"), p.guest ? esc(p.guest.name) + ' · ' + (p.guest.existing ? Hx('SayAlreadyAGuestThere2aam', "already a guest there") : Hx('SayANewGuestIsMadeThere737l', "a new guest is made there")) : p.kind === 'owner' ? Hx('SayTheOwner', "The owner") : '')
      + row(Hx('SayState', "State"), esc(pfnStates()[p.status] || p.status || ''))
      + (p.kind === 'guest' ? row(Hx('SayPrice', "Price"), p.fare === null && p.cleaning === null ? Hx('SayPricedByItself4j1c', "Priced by {} itself", esc(p.connection.app)) : [p.fare !== null ? Hx('SayFare5l2p', "fare {}", money(p.fare)) : '', p.cleaning !== null ? Hx('SayCleaning6h70', "cleaning {}", money(p.cleaning)) : ''].filter(Boolean).join(', ')) : '')
      + row(Hx('SayPassedOver', "Passed over"), [p.skip && p.skip.calendar ? Hx('SayTheCalendar8tn1', "the calendar") : '', p.skip && p.skip.terms ? Hx('SayTheListingsTerms34w3', "the listing's terms") : ''].filter(Boolean).join(', '))
      + row(Hx('SayNote', "Note"), p.note ? esc(p.note) : '')
      + row(Hx('SayThrough', "Through"), esc(p.connection.name) + ' · ' + esc(p.connection.app)) + '</table>'
      + (p.clashes.length ? '<div class="pfnclash"><b>' + Hx('SayAlreadyOnTheseNights', "Already on these nights") + '</b>' + p.clashes.map(c => '<span>' + esc([c.guest || c.code, pfDay(c.in, true) + ' → ' + pfDay(c.out, true), c.status, c.listing].filter(Boolean).join(' · ')) + '</span>').join('') + '</div>' : '')
      + p.warnings.map(w => '<p class="hint pfnwarn">' + icon('clock') + ' ' + esc(w) + '</p>').join('')
      + '<p class="hint">' + Hx('SayThisMakesARealReservationAtItsCalendarIsTake2wyh', "This makes a real reservation at {}: its calendar is taken up on every channel, and whatever {} does by itself for a new reservation happens, messages to the guest included.", esc(p.connection.app), esc(p.connection.app)) + '</p>'
      + '<p class="err" role="alert" hidden></p><div class="dlgbtns"><button type="button" class="btn line" data-pfnback>' + esc(W('Back')) + '</button><button type="submit" class="btn">' + Hx('SayMakeItAt9v0l', "Make it at {}", esc(p.connection.app)) + '</button></div>';
    dialog(Tx('SayReviewBeforeItIsMade', "Review before it is made"), icon('calendar'), body, { pfnmake: '1' });
    dlgApp('Reservations');
  }
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-pfnew]'), kind = e.target.closest('[data-pfnkind]'), pick = e.target.closest('[data-pfnguest]'), back = e.target.closest('[data-pfnback]');
    if (open) { e.preventDefault(); return pfnOpen({ from: open.dataset.from || '', listing: open.dataset.listing || '' }); }
    const f = e.target.closest('form[data-pfnform]');
    if (kind && f) { pfnRead(f); const k = kind.dataset.pfnkind, src = pfn.form.from; if (k !== pfn.d.kind) pfn.d.gmode = k === 'guest' ? (src && src.guestOf ? 'same' : 'new') : 'none'; pfn.d.kind = k; return pfnDraw(); }      // an owner's stay starts as the owner's own
    if (pick && f) { pfnRead(f); pfn.d.guest = pick.dataset.pfnguest; pfn.d.guestName = pick.dataset.name || ''; return pfnDraw(); }
    if (back) { e.preventDefault(); return pfnDraw(); }
  });
  document.addEventListener('change', e => {
    const f = e.target.closest('form[data-pfnform]'); if (!f) return;
    if (e.target.name === 'gmode' || e.target.name === 'listing') { pfnRead(f); if (e.target.name === 'listing') pfn.d.owner = ''; pfnDraw(); }
  });
  document.addEventListener('input', e => {
    const f = e.target.closest('form[data-pfnform]'); if (!f || e.target.name !== 'gq') return;
    const q = e.target.value.trim(); pfn.d.gq = q; clearTimeout(pfn.timer);
    pfn.timer = setTimeout(async () => {
      const r = q.length < 2 ? null : await ask('/api/people?kind=Guests&q=' + encodeURIComponent(q));
      if (pfn.d.gq !== q) return;
      pfn.found = ((r && r.rows) || []).map(x => ({ h: x.h, name: x.name, sub: x.sub }));
      const box = $('pfnfound'); if (box) box.innerHTML = pfnFound();
    }, 250);
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('form[data-pfnform], form[data-pfnmake]')) return;
    e.preventDefault();
    const go = f.querySelector('button[type=submit]'); if (!go || go.disabled) return;
    const making = f.matches('[data-pfnmake]');
    if (!making) pfnRead(f);
    const d = pfn.d;
    if (!making && (!d.in || !d.out)) return sayIn(f, Tx('SayChooseTheDayOfArrivalAndTheDayOfDeparture', "Choose the day of arrival and the day of departure"));
    if (!making && d.gmode === 'find' && !d.guest) return sayIn(f, Tx('SayFindTheGuestAndChooseThemOrEnterANewGuest9zur', "Find the guest and choose them, or enter a new guest"));
    const was = go.textContent; go.disabled = true; go.textContent = making ? Tx('SayMakingIt9j0l', "Making it…") : Tx('SayChecking33iq', "Checking…"); sayIn(f, '');
    let r = null; try { r = await post('/api/reservations/new', pfnBody(d, making)); } catch (err) { r = null; }
    if (!r || !r.ok) { go.disabled = false; go.textContent = was; return sayIn(f, (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    if (r.preview) { pfn.seen = r.preview; return pfnReview(r.preview); }
    const dlg = $('dlg'); if (dlg && dlg.open) { dlg.dataset.dirty = ''; dlg.close(); }
    toast(Tx('SayMadeAtItShowsHereOnceItIsReadBackInAboutAMin83ay', "Made at {}: {}. It shows here once it is read back, in about a minute.", r.app || '', (r.made && (r.made.code || r.made.id)) || ''));
    if (route()[0] === 'reservations') setTimeout(() => { if (route()[0] === 'reservations') pfResLoad(false); }, 9000);
  });
  document.addEventListener('input', e => {
    const f = e.target.closest('#pfrf'); if (!f || e.target.name !== 'q') return;
    pf.r.q = e.target.value; clearTimeout(pf.r.timer); pf.r.timer = setTimeout(() => pfResLoad(false), 250);
  });
  document.addEventListener('change', e => {
    if (e.target.matches('[data-pfrdays]')) { pf.r.days = Number(e.target.value) || 30; return pfResLoad(false); }
    if (e.target.matches('[data-pfrsort]')) { pf.r.sort = e.target.value; return pfResLoad(false); }
    if (e.target.matches('[data-pfradd]')) { const k = e.target.value; e.target.value = ''; if (k) pfrOpen(k); }      // the menu that adds a filter opens that filter's window
  });
  document.addEventListener('submit', e => { if (e.target.id === 'pfrf') { e.preventDefault(); pfResLoad(false); } });
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-pfrview]'), more = e.target.closest('[data-pfrmore]'), book = e.target.closest('[data-pfbook]'), shift = e.target.closest('[data-pfrshift]'), today = e.target.closest('[data-pfrtoday]'), clear = e.target.closest('[data-pfrclear]'), quick = e.target.closest('[data-pfrquick]'), edit = e.target.closest('[data-pfredit]'), drop = e.target.closest('[data-pfrdrop]');
    if (v) { pf.r.view = v.dataset.pfrview; history.replaceState(null, '', urlOf('reservations') + (pf.r.view === 'multi' ? '?view=multi' : '')); return pfResRedraw(); }
    if (more) { more.disabled = true; return pfResLoad(true); }
    if (book) return pfBookOpen(book.dataset.pfbook);
    if (shift) { pf.r.from = pfShift(pf.r.from || pfToday(), Number(shift.dataset.pfrshift) * Math.max(7, Math.round(pf.r.days / 2))); return pfResLoad(false); }
    if (today) { pf.r.from = ''; return pfResLoad(false); }
    if (quick) { const want = (pfrQuick().find(q => q[0] === quick.dataset.pfrquick) || [])[2]; if (!want) return; for (const k of PFR_DATES) { if (want[k]) pf.r.f[k] = { ...want[k] }; else delete pf.r.f[k]; } return pfResRedraw(); }
    if (edit) return pfrOpen(edit.dataset.pfredit);
    if (drop) { delete pf.r.f[drop.dataset.pfrdrop]; return pfResRedraw(); }
    const fold = e.target.closest('[data-pfrfold]'), foldAll = e.target.closest('[data-pfrfoldall]'), out = $('pfrout');
    if ((fold || foldAll) && pf.r.last && out) {                // groups open and close on the page, from what was last read
      const shut = pf.r.shut || (pf.r.shut = new Set()), left = (out.querySelector('.pfcal') || {}).scrollLeft || 0;
      if (fold) shut.has(fold.dataset.pfrfold) ? shut.delete(fold.dataset.pfrfold) : shut.add(fold.dataset.pfrfold);
      else { shut.clear(); if (foldAll.dataset.pfrfoldall === '1') for (const l of pf.r.last.lanes || []) if (l.multi) shut.add(l.h); }
      out.innerHTML = pfResOut(pf.r.last); const cal = out.querySelector('.pfcal'); if (cal) cal.scrollLeft = left; return;
    }
    const lane = e.target.closest('[data-pfrlist]');
    if (lane) { pf.r.f.listing = { h: lane.dataset.pfrlist, name: lane.dataset.name || '' }; return pfResRedraw(); }
    if (clear) { const quickNow = pf.r.view === 'calendar' ? '' : pfrQuickNow(); for (const k of Object.keys(pf.r.f)) if (!(quickNow && PFR_DATES.includes(k)) && !(pf.r.view === 'calendar' && PFR_DATES.includes(k))) delete pf.r.f[k]; return pfResRedraw(); }      // every filter that was added goes; the quick one chosen stays
  });

