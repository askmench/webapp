  /* Upcoming (apps/7930776.js), the first tab of Financials: what the reservations ahead bring in. On top stands what all of them come to in US dollars, the number beside Financials in the left menu. Under it are
     three tables with the same four amounts, one under the other: a line for each currency, with what one of it is worth and what that makes in US dollars; a line for each channel, in US dollars; and a line
     for each reservation in the currency it was booked in, the soonest check-in first. That list goes on by itself. A press on a currency or a channel narrows it to that one, as the filters and the search
     over it do; what stands above it is always of all of them. Amounts come in cents */
  const up = { data: null, rows: [], q: '', f: { channel: '', currency: '' }, seq: 0, forms: new Map() };
  // `whole`: to the dollar, as a sum is said; a line of the list says its cents
  function upMoney(cents, cur, whole) {
    if (cents === null || cents === undefined) return '–'; const k = cur + (whole ? 0 : 2);
    if (!up.forms.has(k)) { let f; try { f = new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }); } catch (e) { f = { format: v => v.toFixed(whole ? 0 : 2) + ' ' + cur }; } up.forms.set(k, f); }
    return up.forms.get(k).format((whole ? Math.round(cents / 100) : cents / 100) || 0);      // (never less than nothing by a few cents: -$0)
  }
  const upRate = c => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumSignificantDigits: 4 }).format(c.worth);
  const upAsk = (skip = 0) => '/api/financials?' + Object.entries({ day: pfToday(), ...up.f, q: up.q.trim(), skip }).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  views.upcoming = async () => {
    document.title = W('Upcoming') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    Object.assign(up, { q: '', f: { channel: '', currency: '' } });
    const r = await get(upAsk()), not = pfNot('Upcoming', 'upcoming', r, Tx('SayWhatYourReservationsBringInIsShownToWhoeverM4lzv', "What your {reservations} bring in is shown to whoever made the {connection} that brings them in, and to whoever runs {a space} it is shared with."));
    if (not) return not;
    up.data = r; up.rows = r.rows;
    if (!r.n) return appHead('Upcoming') + empty(Tx('SayNoReservationIsAhead', "No {reservation} is ahead"), Tx('SayEveryConfirmedReservationOfTheListingsGenieI794b', "Every confirmed {reservation} of the {listings} {Genie} is on for shows here until its {guest} has left."));
    const find = Hx('SaySearchTheReservations', "Search the {reservations}");
    return appHead('Upcoming') + '<div class="pf up">' + upTop() + '<div class="pfbarq upbar"><div class="pcfind"><div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-upfind autocomplete="off" aria-label="' + find + '" placeholder="' + find + '"></div></div><div class="fline" data-upbar>' + upBar() + '</div></div><div data-uplist>' + upList() + '</div></div>';
  };
  // the four amounts, in the ledger's order: their headings, and a line of them
  const upHeads = () => menuChoices('UpcomingAmounts').map(e => '<th scope="col" class="num up-' + e.key + '"' + (e.about ? ' title="' + esc(e.about) + '"' : '') + '>' + esc(e.name) + '</th>').join('');
  const upCells = put => menuCells('UpcomingAmounts', Object.fromEntries(menuPairs('UpcomingAmounts').map(([k, name]) => [k, '<td class="num up-' + k + '" data-l="' + name + '">' + put(k) + '</td>'])));
  const upSums = (first, rows) => '<table class="upt"><thead><tr><th scope="col">' + first + '</th><th scope="col" class="num upn">' + esc(W('Reservations')) + '</th>' + upHeads() + '</tr></thead><tbody>' + rows + '</tbody></table>';
  const upMany = c => c === 1 ? Hx('Say1Reservation63da', "1 {reservation}") : Hx('SayReservations8a6i', "{} {reservations}", n(c)), upOf = (c, more = '') => '<span class="upof">' + upMany(c) + (more ? ' · ' : '') + '</span>' + more;      // (where the page is too narrow for a column of it)
  const upCount = c => '<td class="num upn" data-l="' + esc(W('Reservations')) + '">' + n(c) + '</td>', upPick = (k, v, html) => '<button type="button" class="upk" data-uppick="' + esc(k + ':' + v) + '">' + html + '</button>';
  // all of them together: one sum, then each currency and each channel
  function upTop() {
    const r = up.data, usd = c => c.code === 'USD', share = x => r.sum.total > 0 ? Math.max(0, x.sum.total) / r.sum.total * 100 : 0;
    const each = c => '<tr><th scope="row">' + upPick('currency', c.code, (c.cover ? coverIcon(c.cover, 'coins') + ' ' : '') + esc(c.name)) + '<small>' + upOf(c.n, usd(c) || !c.worth ? '' : '1 ' + esc(c.code) + ' = ' + esc(upRate(c)) + (c.day ? ' · ' + esc(pfDay(c.day)) : '')) + '</small></th>' + upCount(c.n) + upCells(k => esc(upMoney(c.own[k], c.code, true)) + (usd(c) || !c.worth ? '' : '<small>' + esc(upMoney(c.sum[k], 'USD', true)) + '</small>')) + '</tr>';
    const channel = x => '<tr><th scope="row">' + upPick('channel', x.name, esc(x.name || '–')) + '<small>' + upOf(x.n) + '</small><span class="upshare"><span class="pcb" aria-hidden="true" style="--b:' + share(x).toFixed(1) + '%"><i></i></span><small>' + Math.round(share(x)) + '%</small></span></th>' + upCount(x.n) + upCells(k => esc(upMoney(x.sum[k], 'USD', true)) + (k === 'total' && r.currencies.length > 1 ? '<small>' + x.own.map(y => esc(upMoney(y.total, y.code, true))).join(' + ') + '</small>' : '')) + '</tr>';
    const all = r.currencies.length > 1 || !usd(r.currencies[0]) ? '<tr class="upall"><th scope="row">' + Hx('SayAllInUSDollars80rz', "All in US dollars") + '<small>' + upOf(r.n) + '</small></th>' + upCount(r.n) + upCells(k => esc(upMoney(r.sum[k], 'USD', true))) + '</tr>' : '';
    return '<div class="rthead chhead"><span class="rtscore big">' + esc(upMoney(r.sum.total, 'USD', true)) + '</span><p><b>' + (r.n === 1 ? Hx('Say1UpcomingOrCurrentReservation6td5', "1 upcoming or current {reservation}") : Hx('SayUpcomingAndCurrentReservations4ctc', "{} upcoming and current {reservations}", n(r.n))) + '</b><small>' + (r.now ? (r.now === 1 ? Hx('Say1GuestIsStayingNow7yr8', "1 {guest} is staying now.") : Hx('SayGuestsAreStayingNow7alo', "{} {guests} are staying now.", n(r.now))) + ' ' : '')
      + (all ? '<a href="/@' + esc(H('ExchangeRates')) + '">' + Hx('SayEstimatedInUSDollarsAtTheAverageMarketRateOf0ylz', "Estimated in US dollars at the average market rate of the day") + '</a>' : '') + '</small></p></div>'
      + (r.lacks.length ? '<p class="hint pad">' + Hx('SayNoRateIsKnownForWhatIsBookedInItIsNotInTheSu1b6f', "No rate is known for {}: what is booked in it is not in the sums in US dollars.", esc(r.lacks.map(c => c || '–').join(', '))) + '</p>' : '')
      + upSums(Hx('SayCurrency', "Currency"), r.currencies.map(each).join('') + all) + upSums(Hx('SayInUSDollars7wfd', "{}, in US dollars", esc(menuSay('UpcomingColumns', 'channel'))), r.channels.map(channel).join(''));
  }
  function upBar() {
    const r = up.data; return pfPill('data-upf="channel"', esc(menuSay('UpcomingColumns', 'channel')), [['', Hx('SayEveryChannel', "Every {channel}")], ...r.channels.map(x => [x.name, esc(x.name || '–'), x.n])], up.f.channel)
      + (r.currencies.length > 1 ? pfPill('data-upf="currency"', Hx('SayCurrency', "Currency"), [['', Hx('SayEveryCurrency', "Every currency")], ...r.currencies.map(c => [c.code, esc(c.name), c.n])], up.f.currency) : '')
      + (r.found ? '<span class="upfound">' + upMany(r.found.n) + (r.found.own.length ? ' · <b>' + r.found.own.map(x => esc(upMoney(x.total, x.code, true))).join(' + ') + '</b>' : '') + '</span>' : '');
  }
  const upRow = b => '<tr data-upr>' + menuCells('UpcomingColumns', { stay: '<td class="up-stay">' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) + '<small>' + (b.nights ? (b.nights === 1 ? Hx('Say1Night2e98', "1 night") : Hx('SayNights2p49', "{} nights", n(b.nights))) : '') + (b.now ? ' · <b>' + Hx('SayStayingNow803g', "staying now") + '</b>' : '') + '</small></td>',
    guest: '<td class="up-guest"><button type="button" class="upk" data-pfbook="' + esc(b.h) + '">' + esc(b.guest || b.code || '–') + '</button></td>', listing: '<td class="up-listing">' + (b.listing ? '<button type="button" class="pflink" data-pfone="' + esc(b.listing.h) + '">' + esc(b.listing.t) + '</button>' : '') + (b.ch ? '<span class="upof"> · ' + esc(b.ch) + '</span>' : '') + '</td>',
    channel: '<td class="up-channel">' + esc(b.ch) + '</td>' }) + upCells(k => esc(upMoney(b[k], b.cur))) + '</tr>';
  function upList() {
    if (!up.rows.length) return '<p class="hint pad">' + Hx('SayNoReservationFitsTheseFilters', "No {reservation} fits these filters") + '</p>';
    return '<table class="upt uplist"><thead><tr>' + menuHeads('UpcomingColumns', Object.fromEntries(menuPairs('UpcomingColumns').map(([k]) => [k, 'up-' + k]))) + upHeads() + '</tr></thead><tbody>' + up.rows.map(upRow).join('') + '</tbody></table>' + (up.data.more ? '<div class="more"><button type="button" class="btn line" data-upmore>' + Hx('SayLoadingMore4lxg', "Loading more…") + '</button></div>' : '');
  }
  // asked again for what is chosen now; an answer that comes after a newer question is passed over
  async function upLoad(to = false) {
    const seq = ++up.seq, r = await ask(upAsk()), box = document.querySelector('[data-uplist]'); if (seq !== up.seq || !box || !r || !r.ok || r.loading) return;
    up.data = r; up.rows = r.rows; document.querySelector('[data-upbar]').innerHTML = upBar(); box.innerHTML = upList(); if (to) document.querySelector('.upbar').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  async function upMore(b) {
    b.disabled = true; const seq = up.seq, r = await ask(upAsk(up.rows.length)); if (seq !== up.seq || !b.isConnected) return; if (!r || !r.ok || r.loading) { b.disabled = false; return; }
    up.rows.push(...r.rows); up.data.more = r.more; b.closest('[data-uplist]').querySelector('tbody').insertAdjacentHTML('beforeend', r.rows.map(upRow).join('')); if (r.more) { b.dataset.upmore = up.rows.length; b.disabled = false; } else b.parentElement.remove();      // (the button says where it goes on, so whoever presses it by itself, page/lists.js, sees that more came)
  }
  { let wait = 0; document.addEventListener('input', e => { if (!e.target.matches || !e.target.matches('[data-upfind]')) return; up.q = e.target.value; clearTimeout(wait); wait = setTimeout(upLoad, 250); }); }
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.upf; if (k) { up.f[k] = e.target.value; upLoad(); } });
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const pick = e.target.closest('[data-uppick]'), more = e.target.closest('[data-upmore]'), row = e.target.closest('[data-upr]');
    if (more) return upMore(more);
    if (pick) { const at = pick.dataset.uppick.indexOf(':'), k = pick.dataset.uppick.slice(0, at); up.f = { channel: '', currency: '', [k]: pick.dataset.uppick.slice(at + 1) }; return upLoad(true); }
    if (row && !e.target.closest('button, a')) row.querySelector('[data-pfbook]').click();
  });
