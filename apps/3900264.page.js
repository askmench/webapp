  /* Reservations */
  /* Reservations: three lines. The search with the two views; then the filters; then what fits, with its order. The
     filters' line starts with the quick ones (today's check-ins, which the app opens on, tomorrow's, today's check-outs,
     who is staying today, every date), then each filter that was added, as its name and what it is set to, then the menu
     that adds one. Choosing a filter there opens its window: a date is on a day, between two, before one or after one,
     with the usual spans one press away; a status, a channel or a listing is picked from its list; nights, guests and the
     price are exactly, at least, at most or between. A filter is changed by pressing it and removed by its ×. The
     calendar has its own days, so the filters by date are for the list. */
  const PFR_KIND = { in: 'date', out: 'date', stay: 'stay', booked: 'date', status: 'pick', channel: 'pick', listing: 'pick', nights: 'count', guests: 'count', price: 'price' };
  const PFR_DATES = ['in', 'out', 'stay'];
  const pfrNames = () => Object.fromEntries(menuPairs('ReservationsFilters').map(p => [p[0], p[1]]));      // the ledger's (@ReservationsFilters, menus.js), in the order of its followers
  // The quick views are the ledger's (@ReservationsQuick, menus.js): its entries in the order of its followers, under their
  // own names. What a press on each narrows the bookings to is this code's, found by the entry's key.
  const pfrQuick = () => { const t = pfToday(), does = { 'in-today': { in: { mode: 'on', a: t } }, 'in-tomorrow': { in: { mode: 'on', a: pfShift(t, 1) } }, 'out-today': { out: { mode: 'on', a: t } }, staying: { stay: { mode: 'on', a: t } }, all: {} };
    return menuChoices('ReservationsQuick').filter(e => does[e.key]).map(e => [e.key, esc(e.name), does[e.key]]); };
  const pfrSame = (x, y) => (!x && !y) || (!!x && !!y && x.mode === y.mode && x.a === y.a && (x.b || '') === (y.b || ''));
  const pfrQuickNow = () => { const hit = pfrQuick().find(q => PFR_DATES.every(k => pfrSame(pf.r.f[k], q[2][k]))); return hit ? hit[0] : ''; };
  const pfrDayWord = d => { const t = pfToday(); return d === t ? Tx('SayToday8syn', "today") : d === pfShift(t, 1) ? Tx('SayTomorrow2gtm', "tomorrow") : d === pfShift(t, -1) ? Tx('SayYesterday3oq2', "yesterday") : pfDay(d); };
  // what a filter is set to, in a few words
  function pfrSays(k, v) {
    const kind = PFR_KIND[k];
    if (kind === 'date' || kind === 'stay') return v.mode === 'between' ? pfDay(v.a) + ' – ' + pfDay(v.b) : v.mode === 'before' ? Tx('SayBefore0goh', "before {}", pfDay(v.a)) : v.mode === 'after' ? Tx('SayAfter5eut', "after {}", pfDay(v.a)) : pfrDayWord(v.a);
    if (k === 'status') return v === 'all' ? Tx('SayEveryStatus', "Every status") : v;
    if (k === 'channel') return v;
    if (k === 'listing') return v.name || v.h;
    const num = x => k === 'price' ? n(Number(x)) : n(Number(x));
    const words = v.mode === 'is' ? num(v.a) : v.mode === 'min' ? Tx('SayOrMore9e0l', "{} or more", num(v.a)) : v.mode === 'max' ? Tx('SayOrLess9199', "{} or less", num(v.a)) : num(v.a) + ' – ' + num(v.b);
    return k === 'price' ? words + ' · ' + (v.per === 'night' ? Tx('SayANight', "A night") : v.per === 'payout' ? Tx('SayThePayout', "The payout") : Tx('SayTheWholeStay', "The whole stay")).toLowerCase() : words;
  }
  const pfResQuery = () => {
    const s = pf.r, f = s.f, cal = s.view === 'calendar', p = f.price || {};
    const dates = v => !v ? '' : v.mode === 'between' ? v.a + '..' + v.b : v.mode === 'before' ? '..' + pfShift(v.a, -1) : v.mode === 'after' ? pfShift(v.a, 1) + '..' : v.a + '..' + v.a;
    const count = v => !v ? '' : v.mode === 'is' ? v.a + '..' + v.a : v.mode === 'min' ? v.a + '..' : v.mode === 'max' ? '..' + v.a : v.a + '..' + v.b;
    return new URLSearchParams(Object.entries({ view: s.view === 'multi' ? 'list' : s.view, q: s.q, status: f.status || 'booked', channel: f.channel || '', listing: f.listing ? f.listing.h : '', in: cal ? '' : dates(f.in), out: cal ? '' : dates(f.out), stay: cal ? '' : dates(f.stay),
      booked: dates(f.booked), nights: count(f.nights), guests: count(f.guests), min: p.mode === 'min' || p.mode === 'between' ? p.a : '', max: p.mode === 'max' ? p.a : p.mode === 'between' ? p.b : '', per: p.per || 'total',
      sort: s.sort, from: s.from || pfToday(), days: s.days }).filter(([, v]) => v !== '' && v !== undefined)).toString();
  };
  views.reservations = async () => {
    document.title = W('Reservations') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    // it opens on the list of today's check-ins; a listing's window that asks for its bookings keeps its own filter
    if (pf.r.keep) pf.r.keep = false;
    else Object.assign(pf.r, { view: 'list', q: '', sort: '', f: { in: { mode: 'on', a: pfToday() } } });
    // the list, unless the address asks for Multi Calendar (the toggle writes it there, so the view holds when the page is drawn again)
    if (new URLSearchParams(location.search).get('view') === 'multi') pf.r.view = 'multi';
    const r = await get('/api/reservations?' + pfResQuery());
    if (r && r.loading) return pfLoading('Reservations', 'reservations', r);
    if (!r || r.none) return pfNone('Reservations');
    pf.r.last = r; pf.r.rows = r.rows || []; pf.r.skip = 0;
    if (pf.r.view === 'multi' && r.activated) {
      const m = await get('/api/multicalendar?' + mcQuery());
      if (m && m.loading) return pfLoading('Reservations', 'reservations', m);
      if (m && m.ok) { mc.last = m; return appHead('Reservations') + '<div class="pf"><form class="pfbarq pfrf" id="pfrf" autocomplete="off">' + pfResForm(r) + '</form><div id="pfrout">' + mcBox(mcGrid(m)) + '</div></div>'; }
      pf.r.view = 'list';
    }
    return appHead('Reservations') + '<div class="pf"><form class="pfbarq pfrf" id="pfrf" autocomplete="off">' + pfResForm(r) + '</form><div id="pfrout">' + pfResOut(r) + '</div></div>';
  };
  function pfResForm(r) {
    const s = pf.r, f = s.f, cal = s.view === 'calendar', multi = s.view === 'multi', names = pfrNames(), quick = cal ? '' : pfrQuickNow();
    const mine = k => !(cal && PFR_DATES.includes(k)), shown = Object.keys(names).filter(k => f[k] !== undefined && mine(k) && !(quick && PFR_DATES.includes(k)));
    const chip = k => '<span class="fpill on fset"><button type="button" data-pfredit="' + k + '" title="' + Hx('SayChangeThisFilter', "Change this filter") + '"><span>' + names[k] + '</span><b>' + esc(pfrSays(k, f[k])) + '</b></button>'
      + '<button type="button" class="fdrop" data-pfrdrop="' + k + '" aria-label="' + Hx('SayRemoveTheFilter2awl', "Remove the filter {}", names[k]) + '" title="' + Hx('SayRemoveTheFilter2awl', "Remove the filter {}", names[k]) + '">' + icon('times') + '</button></span>';
    return '<div class="pfrow"><div class="tfind pffind"' + (multi ? ' hidden' : '') + '>' + icon('search') + '<input type="search" name="q" class="field" value="' + esc(s.q) + '" placeholder="' + Hx('SayGuestCodeOrListing3rsi', "{Guest}, code or {listing}") + '" aria-label="' + Hx('SaySearchTheReservations', "Search the {reservations}") + '"></div>'
      + '<div class="pfchips" role="group" aria-label="' + esc(W('ReservationsViews')) + '">'
      // Multi Calendar is a view of Reservations: the same calendar, drawn here
      + menuChoices('ReservationsViews').filter(e => e.key !== 'multi' || (r && r.activated)).map(e => '<button type="button" class="pfchip" data-pfrview="' + e.key + '" aria-pressed="' + (s.view === e.key) + '">' + coverIcon(e.cover, 'list-ul') + esc(e.name) + '</button>').join('') + '</div>'
      + '<button type="button" class="btn small" data-pfnew>' + icon('plus') + '<span>' + Hx('SayNewReservation', "New {reservation}") + '</span></button></div>'
      // One line: a plus first, which opens the filters there are to add; then the filters that are set, each added here as it is
      // chosen; then the quick dates; and what clears them. No line of its own for adding.
      + (multi ? '' : '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + '<label class="fpill fadd plus" title="' + Hx('SayAddAFilter', "Add a filter") + '">' + icon('plus') + '<select data-pfradd aria-label="' + Hx('SayAddAFilter', "Add a filter") + '"><option value="">' + Hx('SayAddAFilter', "Add a filter") + '</option>' + Object.keys(names).filter(mine).map(k => '<option value="' + k + '">' + names[k] + '</option>').join('') + '</select></label>'
      + shown.map(chip).join('')
      + (cal ? '' : pfrQuick().map(q => '<button type="button" class="pfchip" data-pfrquick="' + q[0] + '" aria-pressed="' + (quick === q[0]) + '">' + q[1] + '</button>').join(''))
      + (shown.length ? '<button type="button" class="pfchip clear" data-pfrclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>');
  }
  // The window of one filter: what it can be set to. Applied, the list is read again; a filter that was set can be removed here too.
  function pfrOpen(k) {
    const s = pf.r, r = s.last || {}, names = pfrNames(), v = s.f[k], kind = PFR_KIND[k], t = pfToday();
    const d = document.createElement('dialog'); d.className = 'dlg fdlg'; d.setAttribute('aria-label', names[k].replace(/<[^>]*>/g, ''));
    const radio = (val, label, on) => '<label class="fopt"><input type="radio" name="mode" value="' + val + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>';
    const month = add => { const x = new Date(t + 'T12:00:00'); x.setDate(1); x.setMonth(x.getMonth() + add); const a = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-01'; x.setMonth(x.getMonth() + 1); x.setDate(0); return [a, a.slice(0, 8) + String(x.getDate()).padStart(2, '0')]; };
    let body = '', quick = [];
    if (kind === 'date' || kind === 'stay') {
      const mode = (v && v.mode) || 'on';
      // the spans offered are the ledger's (@ReservationsDates, menus.js); which days each covers is worked out here, and a filter by who is staying offers no day gone by
      const spans = { today: ['on', t], tomorrow: ['on', pfShift(t, 1)], next7: ['between', t, pfShift(t, 6)], next30: ['between', t, pfShift(t, 29)], month: ['between', ...month(0)], nextmonth: ['between', ...month(1)],
        ...(kind === 'stay' ? {} : { yesterday: ['on', pfShift(t, -1)], last7: ['between', pfShift(t, -6), t], last30: ['between', pfShift(t, -29), t], lastmonth: ['between', ...month(-1)] }) };
      quick = menuPairs('ReservationsDates').filter(p => spans[p[0]]).map(p => [p[1], ...spans[p[0]]]);
      body = '<div class="fquick" role="group" aria-label="' + Hx('SayQuickChoices', "Quick choices") + '">' + quick.map((q, i) => '<button type="button" class="pfchip" data-fq="' + i + '">' + q[0] + '</button>').join('') + '</div>'
        + '<div class="fmodes" role="radiogroup" aria-label="' + Hx('SayHowToNarrowIt', "How to narrow it") + '">' + (kind === 'stay' ? menuPairs('ReservationsStayModes')
          : menuPairs('ReservationsDateModes')).map(m => radio(m[0], m[1], mode === m[0])).join('') + '</div>'
        + '<div class="fvals"><label class="pfdate"><span data-fla></span><input class="field" type="date" name="a" value="' + esc((v && v.a) || t) + '" required></label><label class="pfdate" data-fb><span>' + Hx('SayTo', "To") + '</span><input class="field" type="date" name="b" value="' + esc((v && v.b) || '') + '"></label></div>';
    } else if (kind === 'pick') {
      const booked = (r.statuses || []).filter(x => x.booked).reduce((a, x) => a + x.n, 0);
      const opts = k === 'status' ? [...menuPairs('ReservationsStatuses', { booked, all: r.of }), ...(r.statuses || []).map(x => [x.name, esc(x.name), x.n])]
        : k === 'channel' ? [['', Hx('SayEveryChannel', "Every {channel}")], ...(r.channels || []).map(x => [x.name, esc(x.name), x.n])]
        : [['', Hx('SayEveryListing', "Every {listing}")], ...(r.places || []).map(x => [x.h, esc(x.t)])];
      const now = k === 'status' ? (v || 'booked') : k === 'channel' ? (v || '') : (v ? v.h : '');
      body = (k === 'listing' ? '<div class="tfind ffind">' + icon('search') + '<input type="search" class="field" data-ffind placeholder="' + Hx('SaySearchTheListings', "Search the {listings}") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div>' : '')
        + '<ul class="flist">' + opts.map(o => '<li><button type="button" data-fpick="' + esc(o[0]) + '" aria-pressed="' + (String(o[0]).toLowerCase() === String(now).toLowerCase()) + '"><span>' + o[1] + '</span>' + (o[2] !== undefined ? '<i>' + n(o[2]) + '</i>' : '') + '</button></li>').join('') + '</ul>';
    } else {
      const mode = (v && v.mode) || (kind === 'price' ? 'min' : 'min'), per = (v && v.per) || 'total';
      body = (kind === 'price' ? '<label class="pfdate fper"><span>' + esc(W('ReservationsPriceOf')) + '</span><select class="field" name="per">' + menuOpts('ReservationsPriceOf', per) + '</select></label>' : '')
        + '<div class="fmodes" role="radiogroup" aria-label="' + Hx('SayHowToNarrowIt', "How to narrow it") + '">' + menuPairs('ReservationsNumberModes').filter(p => kind !== 'price' || p[0] !== 'is').map(m => radio(m[0], m[1], mode === m[0])).join('') + '</div>'
        + '<div class="fvals"><label class="pfdate"><span data-fla></span><input class="field" type="number" min="0" step="' + (kind === 'price' ? 'any' : '1') + '" name="a" value="' + esc((v && v.a) || '') + '" inputmode="decimal" required></label><label class="pfdate" data-fb><span>' + Hx('SayAnd', "And") + '</span><input class="field" type="number" min="0" step="' + (kind === 'price' ? 'any' : '1') + '" name="b" value="' + esc((v && v.b) || '') + '" inputmode="decimal"></label></div>';
    }
    d.innerHTML = '<form method="dialog" class="sortform fform"><div class="dhead"><b>' + names[k] + '</b><button type="button" class="tdots" data-fclose aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="fbody">' + body + '<p class="err" data-msg role="status"></p></div>'
      + '<div class="dfoot">' + (v !== undefined ? '<button type="button" class="btn line" data-fremove>' + Hx('SayRemoveThisFilter', "Remove this filter") + '</button>' : '<span></span>') + '<span><button type="button" class="btn line" data-fclose>' + Hx('SayCancel', "Cancel") + '</button>' + (kind === 'pick' ? '' : ' <button type="submit" class="btn">' + Hx('SayApply', "Apply") + '</button>') + '</span></div></form>';
    document.body.appendChild(d);
    const form = d.querySelector('form'), done = () => { d.close(); pfResRedraw(); };
    // the second box is for "between" alone, and the first says what it stands for
    const fit = () => { if (kind === 'pick') return; const m = form.mode.value, b = d.querySelector('[data-fb]'); b.hidden = m !== 'between'; form.b.required = m === 'between';
      d.querySelector('[data-fla]').innerHTML = m === 'between' ? Hx('SayFrom', "From") : kind === 'date' || kind === 'stay' ? Hx('SayDate', "Date") : kind === 'price' ? Hx('SayAmount', "Amount") : Hx('SayNumber', "Number"); };
    fit(); d.showModal();
    d.addEventListener('change', e => { if (e.target.name === 'mode') fit(); });
    d.addEventListener('input', e => { if (!e.target.matches('[data-ffind]')) return; const want = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean); d.querySelectorAll('.flist li').forEach(li => { li.hidden = !want.every(w => li.textContent.toLowerCase().includes(w)); }); });
    d.addEventListener('click', e => {
      if (e.target.closest('[data-fclose]')) return d.close();
      if (e.target.closest('[data-fremove]')) { delete s.f[k]; return done(); }
      const q = e.target.closest('[data-fq]'), pick = e.target.closest('[data-fpick]');
      if (q) { const x = quick[Number(q.dataset.fq)]; s.f[k] = { mode: x[1], a: x[2], ...(x[3] ? { b: x[3] } : {}) }; return done(); }      // a usual span is applied with the one press
      if (pick) { const val = pick.dataset.fpick;
        if (k === 'status') { if (val === 'booked') delete s.f.status; else s.f.status = val; }
        else if (k === 'channel') { if (val) s.f.channel = val; else delete s.f.channel; }
        else if (val) s.f.listing = { h: val, name: pick.querySelector('span').textContent }; else delete s.f.listing;
        return done(); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault(); if (kind === 'pick') return;
      const m = form.mode.value, say = w => { d.querySelector('[data-msg]').textContent = w; }; let a = form.a.value, b = m === 'between' ? form.b.value : '';
      if (!a || (m === 'between' && !b)) return say(m === 'between' ? Tx('SayFillInBothEnds', "Fill in both ends") : Tx('SayFillItIn', "Fill it in"));
      if (m === 'between' && (kind === 'date' || kind === 'stay' ? a > b : Number(a) > Number(b))) [a, b] = [b, a];      // the two ends in either order
      s.f[k] = { mode: m, a, ...(m === 'between' ? { b } : {}), ...(kind === 'price' ? { per: form.per.value } : {}) };
      done();
    });
    d.addEventListener('close', () => d.remove());
  }
  function pfResSums(r) {
    const parts = Object.entries(r.sums || {}).map(([cur, x]) => Hx('SayReservationsNightsPayout29yd', "{}: {} {reservations}, {} nights, {} (payout {})", esc(cur || '–'), n(x.n), n(x.nights), esc(pfMoney(x.total, cur)), esc(pfMoney(x.payout, cur))));
    return '<p class="pfrsum">' + Hx('SayReservations8a6i', "{} {reservations}", '<b>' + n(r.total) + '</b>') + (parts.length > 1 ? '<span class="pfcur">' + parts.join('</span><span class="pfcur">') + '</span>' : parts.length ? ' · ' + parts[0] : '') + ' <span class="dim">· ' + Hx('SayGenieOnListings11d4', "{Genie} on {} {listings}", n(r.activated)) + '</span></p>';
  }
  function pfResRow(b, mini) {
    return '<li><button type="button" class="pfr" data-pfbook="' + esc(b.h) + '"><span class="pfrd"><b>' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) + '</b><small>' + (b.nights !== null ? Hx('SayNights2p49', "{} nights", n(b.nights)) : '') + (b.guests ? ' · ' + Hx('SayGuests4wwl', "{} {guests}", n(b.guests)) : '') + '</small></span>'
      + '<span class="pfm"><b>' + esc(b.guest || b.code || '') + '</b><small>' + esc(b.listing ? b.listing.t + (b.listing.parent ? ' · ' + b.listing.parent : '') : '') + '</small></span>'
      + (mini ? '' : '<span class="pfrc">' + (b.ch ? '<span class="pfch">' + esc(b.ch) + '</span>' : '') + '<small>' + esc(b.code) + '</small></span>')
      + '<span class="pfst' + (b.off ? ' off' : '') + '">' + esc(b.status) + '</span>'
      + '<span class="pfrt"><b>' + esc(pfMoney(b.total, b.cur)) + '</b>' + (b.night !== null ? '<small>' + Hx('SayANight0z88', "{} a night", esc(pfMoney(b.night, b.cur))) + '</small>' : '') + '</span></button></li>';
  }
  function pfResOut(r) {
    if (!r.activated) return '<div class="empty"><b>' + Hx('SayGenieIsOnForNoListingYet', "{Genie} is on for no {listing} yet") + '</b>' + Hx('SayTurnItOnInAndTheirReservationsShowHere0mc6', "Turn it on in {} and their {reservations} show here.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</div>';
    if (r.view === 'calendar') return pfResSums(r) + pfCal(r);
    const s = pf.r, opt = (v, label) => '<option value="' + v + '"' + (s.sort === v ? ' selected' : '') + '>' + label + '</option>';
    // the orders are the ledger's (@ReservationsOrder, menus.js): each choice under its own name, in the order of the menu's followers
    const order = '<select class="field" data-pfrsort aria-label="' + esc(W('ReservationsOrder')) + '">' + menuChoices('ReservationsOrder').map(e => opt(e.key, esc(e.name))).join('') + '</select>';
    return '<div class="pfrhead">' + pfResSums(r) + order + '</div>' + (pf.r.rows.length ? '<ul class="pfrs">' + pf.r.rows.map(b => pfResRow(b)).join('') + '</ul>' + (r.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfrmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '')
      : '<div class="empty"><b>' + Hx('SayNoReservationFitsTheseFilters', "No {reservation} fits these filters") + '</b></div>');
  }
  // the calendar: a row for each listing, a column for each day, each booking a bar from its check-in to its check-out (Multi
  // Calendar draws the same calendar with its own state `st` and its own buttons, `k` 'mc')
  function pfCal(r, st = pf.r, k = 'pfr') {
    const days = r.days, from = r.from, today = pfToday(), cols = [];
    for (let i = 0; i < days; i++) cols.push(pfShift(from, i));
    const at = d => { const i = Math.round((Date.parse(d + 'T12:00:00') - Date.parse(from + 'T12:00:00')) / 86400000); return i; };
    const head = cols.map(d => { const t = new Date(d + 'T12:00:00'), w = t.getDay(); return '<span class="pfcd' + (d === today ? ' now' : '') + (w === 0 || w === 6 ? ' we' : '') + '"><small>' + esc(t.toLocaleDateString(undefined, { weekday: 'narrow' })) + '</small>' + t.getDate() + '</span>'; }).join('');
    // a multi-unit and its units are one group: the multi-unit is the head, its units stand under it, and a group opens and closes
    const heads = new Map(r.lanes.filter(l => l.multi).map(l => [l.h, []])), shut = st.shut || (st.shut = new Set());
    for (const l of r.lanes) if (l.ph && heads.has(l.ph)) heads.get(l.ph).push(l);
    // on the head's row, each day says how many of its units are taken that night: the booked ones and the blocked ones, hatched where some are blocked
    const booked = (u, d) => u.bars.some(b => !b.off && b.in <= d && b.out > d), blocked = (u, d) => !booked(u, d) && (u.blocks || []).some(b => (!b.a || b.a <= d) && (!b.z || b.z >= d));
    const taken = units => '<div class="pfocc" aria-hidden="true">' + cols.map(d => { const b = units.filter(u => booked(u, d)).length, x = units.filter(u => blocked(u, d)).length, n = b + x;
      return '<span class="' + (n ? (n === units.length ? 'full' : '') + (x ? ' blk' : '') : 'none') + '"' + (x ? ' title="' + esc(Tx('SayBookedBlocked1jpn', "{} booked, {} blocked", b, x)) + '"' : '') + '>' + (n || '') + '</span>'; }).join('') + '</div>';
    const lane = l => { const own = heads.get(l.h), units = own && own.length ? own : null, closed = units && shut.has(l.h), kid = !units && l.ph && heads.has(l.ph);
      return '<div class="pfcl' + (units ? ' grp' : kid ? ' kid' : '') + '"><div class="pfcn">' + (units ? '<button type="button" class="pfctog" data-' + k + 'fold="' + esc(l.h) + '" aria-expanded="' + (closed ? 'false' : 'true') + '" aria-label="' + esc(closed ? Tx('SayShowTheUnitsOf1tm5', "Show the units of {}", l.t) : Tx('SayHideTheUnitsOf0typ', "Hide the units of {}", l.t)) + '">' + icon(closed ? 'chevron-right' : 'chevron-down') + '</button>' : '')
      + '<button type="button" class="pfcname" data-pfone="' + esc(l.h) + '" title="' + esc(l.t + (l.parent ? ' · ' + l.parent : '')) + '"><b>' + esc(l.t || '@' + l.h) + '</b>' + (units ? '<small>' + Hx('SayUnits0xo1', "{} units", units.length) + '</small>' : l.parent && !kid ? '<small>' + esc(l.parent) + '</small>' : '') + '</button></div><div class="pfcb">' + (units ? taken(units) : '')
      + (l.blocks || []).map((b, i) => { const a = b.a && at(b.a) >= 0 ? at(b.a) + .5 : 0, z = b.z ? Math.min(days, at(b.z) + 1.5) : days, said = pfBlockSaid(b);      // from the evening of its first night to the morning after its last
        return z <= a ? '' : '<button type="button" class="pfbar2 blk" data-' + k + 'block="' + esc(l.h) + ':' + i + '" style="left:calc(' + a + ' * var(--pfday));width:calc(' + (z - a) + ' * var(--pfday))" title="' + esc([said.why, said.of, said.when, said.note].filter(Boolean).join(' · ')) + '"><span>' + esc(said.note || said.of || said.why) + '</span></button>'; }).join('')
      + l.bars.map(b => { const a = Math.max(0, at(b.in)) + (at(b.in) >= 0 ? .5 : 0), z = Math.min(days, at(b.out) + .5), w = Math.max(.6, z - a);
        return '<button type="button" class="pfbar2' + (b.off ? ' off' : b.out <= today ? ' past' : b.in <= today ? ' now' : ' ahead') + '" data-pfbook="' + esc(b.h) + '" style="left:calc(' + a + ' * var(--pfday));width:calc(' + w + ' * var(--pfday))" title="' + esc(b.guest + ' · ' + pfDay(b.in) + ' → ' + pfDay(b.out) + (b.ch ? ' · ' + b.ch : '') + (b.total !== null ? ' · ' + pfMoney(b.total, b.cur) : '')) + '"><span>' + esc(b.guest || b.code) + '</span></button>'; }).join('') + '</div></div>'; };
    const open = [...heads.keys()].some(h => !shut.has(h)), shown = r.lanes.filter(l => !(l.ph && heads.has(l.ph) && shut.has(l.ph)));
    return '<div class="pfcalnav">' + (heads.size ? '<button type="button" class="btn small line pfcall" data-' + k + 'foldall="' + (open ? '1' : '0') + '">' + icon(open ? 'chevron-right' : 'chevron-down') + '<span>' + (open ? Hx('SayMinimizeAll', "Minimize all") : Hx('SayExpandAll', "Expand all")) + '</span></button>' : '') + '<button type="button" class="btn small line" data-' + k + 'shift="-1" aria-label="' + Hx('SayEarlier', "Earlier") + '">' + icon('chevron-left') + '</button><b>' + esc(pfDay(from, true)) + ' – ' + esc(pfDay(pfShift(from, days - 1), true)) + '</b>'
      + '<button type="button" class="btn small line" data-' + k + 'shift="1" aria-label="' + Hx('SayLater', "Later") + '">' + icon('chevron-right') + '</button><button type="button" class="btn small line" data-' + k + 'today>' + Hx('SayToday', "Today") + '</button>'
      + '<select class="field" data-' + k + 'days aria-label="' + Hx('SayDaysShown', "Days shown") + '">' + [14, 30, 60].map(d => '<option value="' + d + '"' + (d === days ? ' selected' : '') + '>' + Hx('SayDays8xns', "{} days", d) + '</option>').join('') + '</select></div>'
      + (r.lanes.length ? '<div class="pfcal" style="--pfdays:' + days + '"><div class="pfch2"><span class="pfcn"></span><div class="pfcds">' + head + '</div></div>' + shown.map(lane).join('') + pfNow(from, days) + '</div>' : '<div class="empty"><b>' + Hx('SayNoReservationInTheseDays', "No {reservation} in these days") + '</b></div>');
  }
  // the present moment, a red line through every row: it stands in today's column as far along as the day is, and moves with it
  const pfNowAt = from => { const t = new Date(), [y, m, d] = from.split('-').map(Number); return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12) - new Date(y, m - 1, d, 12)) / 86400000) + (t.getHours() * 60 + t.getMinutes()) / 1440; };
  const pfNowSaid = () => Tx('SayNow9gfj', "Now, {}", new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
  const pfNow = (from, days) => { const at = pfNowAt(from); return '<div class="pfnow" data-pfnow="' + esc(from) + '" data-days="' + days + '" style="--at:' + at.toFixed(4) + '"' + (at < 0 || at >= days ? ' hidden' : '') + '><i title="' + esc(pfNowSaid()) + '"></i></div>'; };
  setInterval(() => { if (document.hidden) return; for (const el of document.querySelectorAll('[data-pfnow]')) { const at = pfNowAt(el.dataset.pfnow); el.style.setProperty('--at', at.toFixed(4)); el.hidden = at < 0 || at >= Number(el.dataset.days); el.firstChild.title = pfNowSaid(); } }, 30000);
  // a block in words: why, which other listing's reservation it is, its nights, and what somebody wrote of it
  const pfBlockSaid = b => ({ why: menuSay('MultiCalendarBlocks', b.why) || Tx('SayBlocked', "Blocked"), of: b.of || '', note: b.note || '', when: [b.a ? pfDay(b.a) : '…', b.z ? pfDay(pfShift(b.z, 1)) : '…'].join(' → ') });
  async function pfResLoad(more) {
    const s = pf.r, seq = ++s.seq, skip = more ? s.skip + 60 : 0, r = await ask('/api/reservations?' + pfResQuery() + '&skip=' + skip);
    if (seq !== s.seq || !r || !$('pfrout')) return;
    if (r.loading) { setTimeout(() => { if (seq === s.seq) pfResLoad(more); }, 1200); return; }
    if (!r.ok) return toast(r.error || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    s.last = r; s.rows = more ? [...s.rows, ...(r.rows || [])] : (r.rows || []); s.skip = skip;
    $('pfrout').innerHTML = pfResOut(r);
  }
  const pfResRedraw = () => { const f = $('pfrf'); if (f && pf.r.last) f.innerHTML = pfResForm(pf.r.last);
    // the calendar has its own days and no filters: it is read by Multi Calendar's own code, into the place the list had
    if (pf.r.view === 'multi') { const out = $('pfrout'); if (out) { out.innerHTML = mcBox('<div class="empty pfload" role="status">' + Hx('SayOpeningTheCalendar', "Opening the {calendar}") + '</div>'); mcLoad(); } return; }
    pfResLoad(false); };
  // A listing's window: its key details, its units or its multi-unit, and the way on to its entity, where everything is
  const pfEditBtn = h => { const e = entryOf('entity', 'editEntity'); return '<button type="button" class="btn small line" data-pfedit="' + esc(h) + '">' + coverIcon(e.cover, 'pen') + '<span>' + (e.name ? esc(e.name) : Hx('SayEdit', "Edit")) + '</span></button>'; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-pfedit]'); if (!b) return; e.preventDefault(); act('editEntity', { k: 'entity', entity: b.dataset.pfedit }); });
  // the AI connection window: share the connection with a space, or stop. Stopping is asked once more first.
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aishare-ws]'); if (!b || b.disabled) return;
    e.preventDefault();
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (!on && !(await sure(Tx('SayStopSharingThisKeyWith9684', "Stop sharing this key with {}?", b.innerText.trim()), Tx('SayStopSharing', "Stop sharing"), Tx('SayItsPeopleAreNoLongerAnsweredWithYourKeyWhatI27xe', "Its people are no longer answered with your key. What it paid for so far stays on your {}.", W('AIUsage'))))) return;
    b.disabled = true;
    const r = await post('/api/ai/share', { app: b.dataset.app, space: b.dataset.aishareWs, on }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    b.setAttribute('aria-pressed', r.on ? 'true' : 'false');
    toast(r.on ? Tx('SaySharedWith6c4p', "Shared with @{}", r.space) : Tx('SayNoLongerSharedWith0zz8', "No longer shared with @{}", r.space));
  });
  // AI Usage: the star on an answer picks it as the best its question was given (@BestAnswer); pressed again, it is taken back
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aibest]'); if (!b || b.disabled) return;
    e.preventDefault(); b.disabled = true;
    const r = await post('/api/ai/best', { intent: b.dataset.aibest }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    render();
  });
  // AI Usage: the member's own editor, opened on the profile the button names (the AI Harness)
  document.addEventListener('click', e => { const b = e.target.closest('[data-uharness]'); if (!b || !ME) return; e.preventDefault(); act('editEntity', { k: 'entity', entity: ME.handle, own: true, open: b.dataset.uharness }); });
  pfBookOpen = windowOnce(pfBookOpen);                      // read before its window opens (page/onewindow.js)
  async function pfBookOpen(h) {
    const r = await ask('/api/reservations/one?booking=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.booking) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatReservationCouldNotBeOpened6ibc', "That {reservation} could not be opened.")) + '</p>');
    const b = r.booking;
    dialog((b.guest || b.code) + (b.code && b.guest ? ' · ' + b.code : ''), '', pfX() + '<p class="pfrsum"><b>' + esc(pfDay(b.in, true)) + ' → ' + esc(pfDay(b.out, true)) + '</b>' + (b.listing ? ' · <a href="/@' + esc(b.listing.h) + '" data-pfone="' + esc(b.listing.h) + '">' + esc(b.listing.t) + '</a>' : '') + (b.status ? ' · ' + esc(b.status) : '') + (b.ch ? ' · ' + esc(b.ch) : '') + '</p>'
      // its guest's chat, its property and its guest, at hand
      + '<p class="pfbtns">' + ((r.chats || [])[0] ? '<a class="btn small" href="' + esc(chatHref('in:' + r.chats[0].tag)) + '">' + pic('Messages', 'comments') + '<span>' + Hx('SayOpenTheGuestsChat0tm3', "Open the {guest}'s chat") + '</span></a>' : '<span class="btn small line" aria-disabled="true">' + pic('Messages', 'comments') + '<span>' + Hx('SayNoChatBroughtInForItYet', "No chat brought in for it yet") + '</span></span>')
      + (b.listing ? '<button type="button" class="btn small line" data-pfone="' + esc(b.listing.h) + '">' + pic('Listings', 'house') + '<span>' + Hx('SayOpenTheListing', "Open the {listing}") + '</span></button>' : '')
      + (b.gh ? '<button type="button" class="btn small line" data-pfperson="' + esc(b.gh) + '">' + icon('user') + '<span>' + Hx('SayOpenTheGuest', "Open the {guest}") + '</span></button>' : '') + pfEditBtn(b.h)
      + '<button type="button" class="btn small line" data-pfnew data-from="' + esc(b.h) + '">' + icon('copy') + '<span>' + Hx('SayDuplicate', "Duplicate") + '</span></button></p>' + pfFields(r.fields));
    dlgApp('Reservations');      // its app's window, wherever it was opened from (a search result, another window)
  }
