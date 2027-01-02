  /* Arbitrage (apps/7816010.js): the listings that are rented from a landlord, a line for each, under one row of headings. On the left its name and the ones it is mapped to as one
     rental, then the rent and the hydro of a month, the deposit withheld and the landlord's contact, each written where it stands and saved as it is left. On the right what each of its last
     months left, a small bar over the number, up in a month that earned and down in one that lost, and last, in a color of its own, what a month left on average. The pointer (or a press) on
     one says how it was worked out: each thing the line of #WorkOutWhatARentedHomeLeaves adds or takes away, as the server worked it out (r.how). At the end all of them added up, one line for each currency. Where the
     page is narrow a line is three: the name, the terms under their names, the months under theirs. A window lists every listing, searched and filtered, to choose which of them
     are rented; the ones mapped as one are one box. The button beside a name opens that mapping (mapOpen, apps/3900242.page.mapping.js). */
  const dr = { data: null };
  views.directrentals = async () => {
    document.title = W('DirectRentals') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/directrentals?day=' + pfToday());
    const not = pfNot('DirectRentals', 'directrentals', r, Tx('SayWhatARentalCostsAndEarnsIsShownToWhoeverMade6o1h', "What a rental costs and earns is shown to whoever made the {connection} that brings its {listings} in, to whoever runs {a space} it is shared with, and to {members} who were given that."));
    if (not) return not;
    dr.data = r;
    const pick = r.choices.length && r.sets !== false ? '<button type="button" class="btn small" data-drpick>' + icon('list-check') + ' ' + Hx('SayChooseTheListings', "Choose the {listings}") + '</button>' : '';
    if (!r.choices.length) return pfNone('DirectRentals');
    const head = appHead('DirectRentals', '<span class="pfsum">' + Hx('SayOfListingsAreOnArbitrage7ywr', "{} of {} {listings} are on {Arbitrage}", '<b>' + n(r.on) + '</b>', n(r.all)) + '</span>' + pick);
    if (!r.rows.length) return head + '<div class="empty"><b>' + Hx('SayNoListingIsOnArbitrageYet8r2p', "No {listing} is on {Arbitrage} yet") + '</b>' + Hx('SayChooseWhichOfYourListingsYouRentFromALandlor3mde', "Choose which of your {listings} you rent from {a landlord}.") + '</div>';
    return head + '<div class="pf dr"><p class="pfrsum">' + Hx('SayEachMonthTheAverageIsOverTheMonthsShownFromT9zst', "Each month: {}. The average is over the months shown, from the first check-in on.", '<b>' + esc((r.how || {}).says || '') + '</b>') + (r.how ? ' <a class="u" href="/' + esc(r.how.at) + '">' + Hx('SayHowItIsWorkedOut', "How it is worked out") + '</a>' : '') + '</p><ul class="drl">' + drHead(r) + r.rows.map(drRow).join('') + '</ul><ul class="drl sums">' + drSumsHTML(r) + '</ul></div>';
  };
  const drMonth = (m, how) => new Date(m + '-15T12:00:00').toLocaleDateString(undefined, how), drNum = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString();
  const drMoney = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }).format(v); } catch (e) { return drNum(v); } };
  const drTyped = v => v === null || v === undefined ? '' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const drCents = v => Math.round(v * 100) / 100;
  // The months of a line, and what a month came to on average (drAvg): over the months since its first check-in, one
  // before that being no month of its own. What several lines come to is each month's lines added up, and their averages added up. The same holds for each part of what was worked out
  const drNets = x => x.months.map(m => ({ ...m, net: m.none ? 0 : m.net })), drHow = () => ((dr.data || {}).how || {}).parts || [], drAdd = (list, f, k = 1) => drCents(list.reduce((s, m) => s + (f(m) || 0), 0) / k), drParts = (list, k) => drHow().map((p, i) => drAdd(list, m => (m.parts || [])[i], k));
  function drAvg(x) {
    if (x.avg) return x.avg;
    const ms = drNets(x).filter(m => !m.none), k = ms.length || 1;
    return { avg: true, of: ms.length, none: !ms.length || undefined, income: drAdd(ms, m => m.income, k), net: drAdd(ms, m => m.net, k), parts: drParts(ms, k) };
  }
  // what one of them is made of: [{ name, value, in: it is the income }], and the income first where the line takes it into something else
  const drMade = m => { const list = drHow().map((p, i) => ({ name: p.says, value: (m.parts || [])[i] || 0, in: p.of === 'ownerpayoutsofamonth' })); return list.some(p => p.in) ? list : [{ name: '', value: m.income, in: true, of: true }, ...list]; };
  function drChart(x, key) {
    const ms = [...drNets(x), drAvg(x)], up = Math.max(0, ...ms.map(m => m.net)), down = Math.max(0, ...ms.map(m => -m.net)), all = up + down || 1, now = pfToday().slice(0, 7);
    return '<div class="drms" role="group" aria-label="' + esc(menuSay('DirectRentalsColumns', 'months')) + '" style="--zero:' + (up / all * 100).toFixed(1) + '%;--months:' + (ms.length - 1) + '">' + ms.map((m, i) => '<span class="drm' + (m.avg ? ' avg' : m.month === now ? ' cur' : '') + '" tabindex="0" data-drm="' + esc(key) + ':' + i + '" aria-label="' + esc(drSaid(x, m).join(', ')) + '"><small>' + (m.avg ? Hx('SayAverage', "Average") : esc(drMonth(m.month, { month: 'short' }))) + '</small>'
      + '<span class="drb" aria-hidden="true"><i class="' + (m.net < 0 ? 'lost' : 'won') + '" style="--h:' + (Math.abs(m.net) / all * 100).toFixed(1) + '%"' + (m.net ? '' : ' hidden') + '></i></span><b' + (m.net < 0 && !m.none ? ' class="lost"' : '') + '>' + (m.none ? '–' : esc(drNum(m.net))) + '</b></span>').join('') + '</div>';
  }
  // a month in words, for whoever does not see the chart
  const drStays = k => k === 1 ? Tx('Say1CheckIn66tt', "1 check-in") : Tx('SayCheckIns615p', "{} check-ins", n(k));
  const drOver = m => m.of === 1 ? Tx('SayAverageOf1Month6rbr', "Average of 1 month") : Tx('SayAverageOfMonths02v9', "Average of {} months", n(m.of));
  const drSaid = (x, m) => [m.avg ? (x.avg ? Tx('SayAverageAMonth', "Average a month") : drOver(m)) : drMonth(m.month, { month: 'long', year: 'numeric' }), ...(m.none ? [Tx('SayNoReservationYet0s1h', "no {reservation} yet")] : m.avg ? [] : drMade(m).map(p => p.in ? Tx('SayIncomeFrom2mpu', "income {} from {}", drMoney(m.income, x.cur), drStays(m.stays)) : p.name + ' ' + drMoney(p.value, x.cur))), ...(m.none ? [] : [Tx('SayNetProfit69zg', "net profit {}", drMoney(m.net, x.cur))])];
  // the lines added up, one for each currency with more than one in it
  const drSums = r => [...new Set(r.rows.map(x => x.cur))].map(cur => ({ cur, of: r.rows.filter(x => x.cur === cur) })).filter(s => s.of.length > 1).map(({ cur, of }) => { const add = (f, list = of) => drAdd(list, f), avgs = of.map(drAvg);
    return { cur, count: of.length, rent: add(x => x.rent), hydro: add(x => x.hydro), deposit: add(x => x.deposit), avg: { avg: true, none: avgs.every(a => a.none) || undefined, income: add(a => a.income, avgs), net: add(a => a.net, avgs), parts: drParts(avgs) },
      months: r.months.map((month, i) => { const its = of.filter(x => !x.months[i].none); return { month, none: !its.length || undefined, parts: drParts(its.map(x => x.months[i])), ...Object.fromEntries(['stays', 'unpaid', 'other', 'income', 'net'].map(k => [k, add(x => x.months[i][k], its)])) }; }) }; });
  // the terms of a line, in Mench's order (@DirectRentalsColumns): `put` gives the field, or the words, of one. Its name stands over it where the page is narrow
  const drCols = () => menuChoices('DirectRentalsColumns').filter(e => !['listing', 'months'].includes(e.key));
  const drTerms = put => '<div class="drf">' + drCols().map(e => '<label class="drv dr-' + e.key + '" title="' + esc(e.about) + '"><span>' + esc(e.name) + '</span>' + put(e.key, e.name) + '</label>').join('') + '</div>';
  // the headings, once over all the lines: whoever hears the page is told the name with each field and each month
  const drHead = r => '<li class="drr drhead" aria-hidden="true"><div class="drt">' + esc(menuSay('DirectRentalsColumns', 'listing')) + '</div><div class="drf">' + drCols().map(e => '<span>' + esc(e.name) + '</span>').join('') + '</div><div class="drms" style="--months:' + r.months.length + '">' + r.months.map(m => '<span>' + esc(drMonth(m, { month: 'short' })) + '</span>').join('') + '<span class="avg">' + Hx('SayAverage', "Average") + '</span></div></li>';
  // from when an amount that is paid each month counts, where it was another one before
  const drSince = (x, k) => { const l = (x.paid && x.paid[k]) || [], now = pfToday().slice(0, 7), is = l.filter(a => a.from <= now).pop(), says = a => a.from ? Tx('SayFromOn8hpr', "{} from {} on", drMoney(a.v, x.cur), drMonth(a.from, { month: 'long', year: 'numeric' })) : Tx('SayBefore6nf1', "{} before", drMoney(a.v, x.cur));
    return is && is.from ? '<small class="drfrom" title="' + esc([...l].reverse().map(says).join(' · ')) + '">' + Hx('SaySince9o0d', "Since {}", esc(drMonth(is.from, { month: 'short', year: 'numeric' }))) + '</small>' : ''; };
  const drReads = () => !!dr.data && dr.data.sets === false;      // (they were given what the homes earn to see, and change nothing)
  function drRow(x) {
    const field = (k, name) => { if (drReads()) return '<b>' + (k === 'landlord' ? x.people.length && !x.landlord ? x.people.map(pfWho).join(', ') : esc(x.landlord) : esc(drTyped(x[k]))) + '</b>'; const at = ' class="field" data-drset="' + esc(x.h) + ':' + k + '" aria-label="' + esc(Tx('SayOf0d97', "{} of {}", name, x.t)) + '"';
      if (k === 'landlord' && x.people.length && !x.landlord) return '<b class="drwho" title="' + esc(x.people.map(p => p.name).join(', ')) + '">' + x.people.map(pfWho).join(', ') + '</b>';      // (somebody among Landlords, in People, and no words about them here)
      return k === 'landlord' ? '<textarea rows="1" maxlength="' + longest('CharactersAboutALandlord') + '"' + at + '>' + esc(x.landlord) + '</textarea>' : '<input type="text" inputmode="decimal" autocomplete="off" placeholder="0" maxlength="14"' + at + ' value="' + esc(drTyped(x[k])) + '">' + drSince(x, k); };
    const map = Hx('SayMapListings', "Map {listings}"), others = (x.each || []).filter(e => e.h !== x.h), off = x.off ? '<small>' + Hx('SayGenieIsOff', "{Genie} is off") + '</small>' : '';
    return '<li class="drr" data-dr="' + esc(x.h) + '"><div class="drt" title="' + esc([x.t, ...others.map(e => e.t), x.at, x.up, x.cur].filter(Boolean).join(' · ')) + '"><p><button type="button" class="pflink" data-pfone="' + esc(x.h) + '">' + esc(x.t) + '</button></p><small><button type="button" class="drmap" data-maof=" ' + esc(x.h) + '" title="' + map + '" aria-label="' + map + '">' + icon('link') + (others.length ? '' : map) + '</button>'
      + (others.length ? ' <span class="vh">' + Hx('SayMappedTo', "Mapped to") + ' </span>' + others.map(e => '<button type="button" class="pflink" data-pfone="' + esc(e.h) + '">' + esc(e.t) + '</button>').join(', ') : '') + '</small>' + off + '</div>' + drTerms(field) + drChart(x, x.h) + '</li>';
  }
  const drSumsHTML = r => drSums(r).map(s => '<li class="drr"><div class="drt"><p><b>' + Hx('SayAllTogether24jw', "All {} together", n(s.count)) + '</b></p><small>' + esc(s.cur) + '</small></div>' + drTerms(k => k === 'landlord' ? '' : '<b title="' + esc(drMoney(s[k], s.cur)) + '">' + esc(drNum(s[k])) + '</b>') + drChart(s, ':' + s.cur) + '</li>').join('');
  // one of the terms of a line is another one now. What a month leaves with it says the server; until it has, the part of it that is this very term is taken as it is now (r.how: `by`, what one of it adds: 1 or -1): in all months where there was no amount before (`first`), else from this one on
  function drTerm(x, what, v, first) { const now = pfToday().slice(0, 7), i = drHow().findIndex(p => p.of === 'directrental' + what), by = (drHow()[i] || {}).by, part = drCents(by * (v || 0)) || 0; x[what] = v; if (by) for (const m of x.months) if (!m.none && (first || m.month >= now)) { m.net = drCents(m.net + part - m.parts[i]); m.parts = m.parts.map((p, k) => (k === i ? part : p)); } }
  // What was typed counts as its field is left: the charts that count it are drawn again at once, and the fields stay as they are, so the next one can be written. What the server refuses stays in its field, marked, and counts no more
  function drSave(el) {
    const at = el.dataset.drset.lastIndexOf(':'), h = el.dataset.drset.slice(0, at), what = el.dataset.drset.slice(at + 1), x = dr.data && dr.data.rows.find(y => y.h === h); if (!x) return;
    const typed = el.value, was = x[what], now = what === 'landlord' ? typed.trim() : typed.trim() ? Number(typed.replace(/[\s,$]/g, '')) : null, words = what === 'landlord', first = was === null || was === undefined; el.classList.remove('bad');
    const draws = () => { const y = !words && dr.data && dr.data.rows.find(z => z.h === h), row = y && el.closest('.drr'), box = row && row.querySelector('.drms'), sums = y && document.querySelector('.drl.sums'); if (box) box.outerHTML = drChart(y, h); if (sums) sums.innerHTML = drSumsHTML(dr.data); };
    atOnce({ on: 'rental/' + h, part: what, to: '/api/directrentals', body: { do: 'set', listing: h, what, value: typed }, no: () => { el.classList.add('bad'); return false; },
      show: is => { const y = dr.data && dr.data.rows.find(z => z.h === h); if (y) drTerm(y, what, is && !Number.isNaN(now) ? now : was, first); if (!words && is && el.value === typed && !Number.isNaN(now)) el.value = drTyped(now); draws(); },
      yes: got => { if (got && got.from) toast(Tx('SayItCountsFromOnTheMonthsBeforeKeepWhatItWas5d05', "It counts from {} on. The months before keep what it was", drMonth(got.from, { month: 'long', year: 'numeric' }))); el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1400); const began = Date.now(); if (!words) ask('/api/directrentals?day=' + pfToday()).then(r => { if (r && r.ok && r.rows && dr.data && !changedSince(began)) { dr.data = r; draws(); const y = r.rows.find(z => z.h === h), was = el.parentElement.querySelector('.drfrom'); if (was) was.remove(); if (y) el.insertAdjacentHTML('afterend', drSince(y, what)); } }, () => {}); } });      // (what it leaves now, as the server works it out)
  }
  // how a month was worked out, beside it: each thing that was added or taken away
  function drTip(cell) {
    let tip = $('drtip'); const key = cell && cell.dataset.drm, at = key ? key.lastIndexOf(':') : -1, of = key ? key.slice(0, at) : '', r = dr.data;
    const x = !key || !r ? null : of[0] === ':' ? drSums(r).find(s => ':' + s.cur === of) : r.rows.find(y => y.h === of), i = Number(key ? key.slice(at + 1) : 0), m = x && [...drNets(x), drAvg(x)][i];
    if (!m) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.id = 'drtip'; tip.className = 'cftip drtip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const mean = e => { const its = e.months.filter((y, j) => !x.months[j].none); return its.reduce((t, y) => t + y[0], 0) / (its.length || 1); };
    const line = (name, v, cls = '') => '<span class="' + cls + '">' + name + '</span><span class="num ' + cls + '">' + esc(drMoney(v, x.cur)) + '</span>', now = m.month === pfToday().slice(0, 7);
    tip.innerHTML = '<b>' + esc([m.avg ? (x.avg ? Tx('SayAverageAMonth', "Average a month") : drOver(m)) : drMonth(m.month, { month: 'long', year: 'numeric' }), x.cur].filter(Boolean).join(' · ')) + '</b>' + (m.none ? '<small>' + Hx('SayNoReservationYetItCountsInNoAverage2zs9', "No {reservation} yet. It counts in no average.") + '</small>' : '<div class="drsum">' + drMade(m).map(p => p.in ? line(m.avg ? Hx('SayIncome', "Income") : Hx('SayIncome0let', "Income, {}", esc(drStays(m.stays))), m.income, p.of ? 'of' : '') + (x.each || []).map(e => m.avg ? line(esc(e.t), mean(e), 'of') : line(esc(e.t + ', ' + drStays(e.months[i][1])), e.months[i][0], 'of')).join('') : line(esc(p.name), p.value)).join('') + line(Hx('SayNetProfit', "Net profit"), m.net, 'end') + '</div>')
      + (now && !m.none ? '<small>' + Hx('SayThisMonthSoFarWithTheCheckInsAlreadyBookedFo0lqe', "This month so far, with the check-ins already booked for it") + '</small>' : '')
      + (m.unpaid ? '<small>' + (m.unpaid === 1 ? Hx('Say1OfThemHasNoPayoutInThePMSYet2nh1', "1 of them has no payout in the {PMS} yet") : Hx('SayOfThemHaveNoPayoutInThePMSYet380t', "{} of them have no payout in the {PMS} yet", n(m.unpaid))) + '</small>' : '')
      + (m.other ? '<small>' + (m.other === 1 ? Hx('Say1MoreInAnotherCurrencyIsLeftOut7s8h', "1 more, in another currency, is left out") : Hx('SayMoreInAnotherCurrencyAreLeftOut4nsj', "{} more, in another currency, are left out", n(m.other))) + '</small>' : '');
    tip.hidden = false;
    const b = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = (b.top - h - 8 > 8 ? b.top - h - 8 : Math.min(innerHeight - h - 8, b.bottom + 8)) + 'px';
  }
  // which of the listings Genie is on for are rented from a landlord: a listing by itself, a unit, or what is mapped as one. A multi-unit that is not mapped is the heading its units stand under
  function drPick() {
    const r = dr.data; if (!r) return;
    const line = (c, of) => '<label class="drc" data-c="' + esc(c.h) + '" data-find="' + esc(low([of && of.t, c.t, ...(c.with || [])].join(' '))) + '"><input type="checkbox" value="' + esc(c.h) + '"' + (c.on ? ' checked' : '') + '><span>' + esc(c.t) + (c.with ? '<small>' + Hx('SayWith1333', "with {}", esc(c.with.join(', '))) + '</small>' : '') + '</span><small>'
      + [c.off ? Hx('SayGenieIsOff', "{Genie} is off") : '', c.inactive ? esc(menuSay('ListingsPMSStatus', 'inactive')) : ''].filter(Boolean).join(' · ') + '</small></label>';
    const group = c => { const units = r.choices.filter(k => k.up === c.h); return units.length ? '<div class="drg" role="group" aria-label="' + esc(c.t) + '"><p>' + esc(c.t) + '</p>' + units.map(k => line(k, c)).join('') + '</div>' : ''; };
    const d = dialog(Tx('SayWhichListingsDoYouRentFromALandlord2w48', "Which {listings} do you rent from {a landlord}?"), pic('DirectRentals'), '<div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-drfind autofocus aria-label="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '" placeholder="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '"></div><div class="fline pkbar"></div>'
      + '<div class="drlist">' + r.choices.filter(c => !c.up).map(c => c.multi ? group(c) : line(c)).join('') + '<p class="hint" data-drnone hidden>' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p></div><p class="hint"><b data-drn></b> ' + Hx('SayListingsThatAreMappedAsOneAreTickedAndUntick6xrf', "{Listings} that are mapped as one are ticked and unticked together.") + '</p>' + dlgEnd(Tx('SaySave', "Save")));
    dlgApp('DirectRentals');
    // a unit is found by its own name and by its multi-unit's; a heading with nothing found under it goes. What is ticked stays so while it is out of sight
    const by = new Map(r.choices.map(c => [c.h, c])), find = d.querySelector('[data-drfind]'), told = () => { const k = [...d.querySelectorAll('.drc input:checked')].reduce((t, b) => t + by.get(b.value).n, 0); d.querySelector('[data-drn]').textContent = k === 1 ? Tx('Say1ListingChosen4fsa', "1 {listing} chosen.") : Tx('SayListingsChosen8aab', "{} {listings} chosen.", n(k)); };
    const draw = () => { const want = low(find.value).split(/\s+/).filter(Boolean), all = [...d.querySelectorAll('.drc')];
      for (const l of all) l.hidden = !pkFit(by.get(l.dataset.c)) || !want.every(w => l.dataset.find.includes(w));
      for (const g of d.querySelectorAll('.drg')) g.hidden = !g.querySelector('.drc:not([hidden])');
      d.querySelector('[data-drnone]').hidden = all.some(l => !l.hidden); };
    find.addEventListener('input', e => { e.stopPropagation(); draw(); }); d.querySelector('.drlist').addEventListener('change', told);
    pkIn(d, () => r.choices.filter(c => !c.multi), draw, ['arb', 'genie', 'pms']); draw(); told();
    const form = d.querySelector('form'); form.addEventListener('submit', async e => {
      e.preventDefault(); const now = new Set([...d.querySelectorAll('.drc input:checked')].map(b => b.value)), on = r.choices.filter(c => !c.on && now.has(c.h)).map(c => c.h), off = r.choices.filter(c => c.on && !now.has(c.h)).map(c => c.h);
      if (!on.length && !off.length) return d.close();
      if (off.length && !(await sure(off.length === 1 ? Tx('SayTake1ListingOff74m5', "Take 1 {listing} off?") : Tx('SayTakeListingsOff3jue', "Take {} {listings} off?", n(off.length)), Tx('SayTakeOff', "Take off"), Tx('SayTheRentTheHydroTheDepositAndTheLandlordWritt7ph9', "The rent, the hydro, the deposit and the {landlord} written of it are kept, and are there again if you choose it again.")))) return;
      const done = await post('/api/directrentals', { do: 'choose', on, off, confirmed: off.length > 0 }).catch(() => null);
      if (!done || !done.ok) return sayIn(form, (done && done.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      d.close(); render();
    });
  }
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.drset) drSave(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-drset]')) { e.preventDefault(); e.target.blur(); } if (e.key === 'Escape') drTip(null); });
  document.addEventListener('mouseover', e => { if (e.target.closest) drTip(document.querySelector('.pf.dr') ? e.target.closest('[data-drm]') : null); });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-drm]')) drTip(e.target); });
  document.addEventListener('scroll', () => { const t = $('drtip'); if (t && !t.hidden) drTip(null); }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-drpick]')) drPick(); });
