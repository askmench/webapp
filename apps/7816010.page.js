  /* Arbitrage (apps/7816010.js): the listings that are rented from a landlord, one under the other. Of each,
     what its last six months left, a small chart: the months above, the profit below, a bar between them, up from the line in a
     month that earned and down in one that lost. The pointer (or a press) on a month says how it was worked out: the income of
     the stays that checked in, less the rent, less the hydro. Under it the rent and the hydro of a month, the deposit withheld
     and the landlord's contact, each written where it stands and saved as it is left. Where there are several, the last adds
     them up, one for each currency. A window lists every listing, searched and filtered, to choose which of them are rented; the ones mapped as the same rental are, by that alone. Listings that are mapped to one
     another as one rental or one tenancy are one line and one box, with one rent and one hydro, and a month says what each of them earned: the button
     under a name opens that mapping (mapOpen, apps/3900242.page.mapping.js). */
  const dr = { data: null };
  views.directrentals = async () => {
    document.title = W('DirectRentals') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/directrentals?day=' + pfToday());
    const not = pfNot('DirectRentals', 'directrentals', r, Tx('SayWhatARentalCostsAndEarnsIsShownToWhoeverMade7ezo', "What a rental costs and earns is shown to whoever made the {connection} that brings its {listings} in, and to whoever runs {a space} it is shared with."));
    if (not) return not;
    dr.data = r;
    const pick = r.choices.length ? '<button type="button" class="btn small" data-drpick>' + icon('list-check') + ' ' + Hx('SayChooseTheListings', "Choose the {listings}") + '</button>' : '';
    if (!r.choices.length) return pfNone('DirectRentals');
    const head = appHead('DirectRentals', '<span class="pfsum">' + Hx('SayOfListingsAreOnArbitrage7ywr', "{} of {} {listings} are on {Arbitrage}", '<b>' + n(r.on) + '</b>', n(r.all)) + '</span>' + pick);
    if (!r.rows.length) return head + '<div class="empty"><b>' + Hx('SayNoListingIsOnArbitrageYet8r2p', "No {listing} is on {Arbitrage} yet") + '</b>' + Hx('SayChooseWhichOfYourListingsYouRentFromALandlor3mde', "Choose which of your {listings} you rent from a landlord.") + '</div>';
    return head + '<div class="pf dr"><p class="pfrsum">' + Hx('SayEachMonthWhatThePMSSaysItsOwnerEarnedOnEvery8h3e', "Each month: what the {PMS} says its owner earned on every confirmed {reservation} that checked in, less the rent and the hydro.") + '</p><ul class="drl">' + r.rows.map(drRow).join('') + '</ul><ul class="drl sums">' + drSumsHTML(r) + '</ul></div>';
  };
  const drMonth = (m, how) => new Date(m + '-15T12:00:00').toLocaleDateString(undefined, how), drNum = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString();
  const drMoney = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }).format(v); } catch (e) { return drNum(v); } };
  const drTyped = v => v === null || v === undefined ? '' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const drCents = v => Math.round(v * 100) / 100;
  // the months of a line with its rent and its hydro as they are now
  const drNets = x => x.months.map(m => ({ ...m, net: drCents(m.income - (x.rent || 0) - (x.hydro || 0)) }));
  function drChart(x, key) {
    const ms = drNets(x), up = Math.max(0, ...ms.map(m => m.net)), down = Math.max(0, ...ms.map(m => -m.net)), all = up + down || 1, now = pfToday().slice(0, 7);
    return '<div class="drms" role="group" aria-label="' + esc(menuSay('DirectRentalsColumns', 'months')) + '" style="--zero:' + (up / all * 100).toFixed(1) + '%">' + ms.map((m, i) => '<span class="drm' + (m.month === now ? ' cur' : '') + '" tabindex="0" data-drm="' + esc(key) + ':' + i + '" aria-label="' + esc(drSaid(x, m).join(', ')) + '"><small>' + esc(drMonth(m.month, { month: 'short' })) + '</small>'
      + '<span class="drb" aria-hidden="true"><i class="' + (m.net < 0 ? 'lost' : 'won') + '" style="--h:' + (Math.abs(m.net) / all * 100).toFixed(1) + '%"' + (m.net ? '' : ' hidden') + '></i></span><b>' + esc(drNum(m.net)) + '</b></span>').join('') + '</div>';
  }
  // a month in words, for whoever does not see the chart
  const drStays = k => k === 1 ? Tx('Say1CheckIn66tt', "1 check-in") : Tx('SayCheckIns615p', "{} check-ins", n(k));
  const drSaid = (x, m) => [drMonth(m.month, { month: 'long', year: 'numeric' }), Tx('SayIncomeFrom2mpu', "income {} from {}", drMoney(m.income, x.cur), drStays(m.stays)), Tx('SayRent4ejx', "rent {}", drMoney(x.rent || 0, x.cur)), Tx('SayHydro3q5s', "hydro {}", drMoney(x.hydro || 0, x.cur)), Tx('SayNetProfit69zg', "net profit {}", drMoney(m.net, x.cur))];
  // the lines added up, one for each currency with more than one in it
  const drSums = r => [...new Set(r.rows.map(x => x.cur))].map(cur => ({ cur, of: r.rows.filter(x => x.cur === cur) })).filter(s => s.of.length > 1).map(({ cur, of }) => { const add = f => drCents(of.reduce((s, x) => s + (f(x) || 0), 0));
    return { cur, count: of.length, rent: add(x => x.rent), hydro: add(x => x.hydro), deposit: add(x => x.deposit), months: r.months.map((month, i) => ({ month, ...Object.fromEntries(['stays', 'unpaid', 'other', 'income'].map(k => [k, add(x => x.months[i][k])])) })) }; });
  // the terms of a line, in the ledger's order (@DirectRentalsColumns), each under its name: `put` gives the field, or the words, of one
  const drTerms = put => '<div class="drf">' + menuChoices('DirectRentalsColumns').filter(e => !['listing', 'months'].includes(e.key)).map(e => { const html = put(e.key, e.name); return html === null ? '' : '<label class="dr-' + e.key + '" title="' + esc(e.about) + '"><span>' + esc(e.name) + '</span>' + html + '</label>'; }).join('') + '</div>';
  function drRow(x) {
    const field = (k, name) => { const at = ' class="field' + (k === 'landlord' && x.landlord ? ' filled' : '') + '" data-drset="' + esc(x.h) + ':' + k + '" aria-label="' + esc(Tx('SayOf0d97', "{} of {}", name, x.t)) + '"';
      return k === 'landlord' ? '<textarea rows="2" maxlength="4000"' + at + '>' + esc(x.landlord) + '</textarea>' : '<input type="text" inputmode="decimal" autocomplete="off" placeholder="0" maxlength="14"' + at + ' value="' + esc(drTyped(x[k])) + '">'; };
    return '<li class="drr" data-dr="' + esc(x.h) + '"><div class="drt"><button type="button" class="pflink" data-pfone="' + esc(x.h) + '">' + esc(x.t) + '</button><small>' + esc([x.at, x.up, x.cur, x.off ? Tx('SayGenieIsOff', "{Genie} is off") : ''].filter(Boolean).join(' · ')) + '</small>'
      + (x.each ? '<small>' + Hx('SayWith1333', "with {}", x.each.filter(e => e.h !== x.h).map(e => '<button type="button" class="pflink" data-pfone="' + esc(e.h) + '">' + esc(e.t) + '</button>').join(', ')) + '</small>' : '') + '<button type="button" class="drmap" data-maof=" ' + esc(x.h) + '">' + icon('link') + ' ' + Hx('SayMapListings', "Map {listings}") + '</button></div>' + drChart(x, x.h) + drTerms(field) + '</li>';
  }
  const drSumsHTML = r => drSums(r).map(s => '<li class="drr"><div class="drt"><b>' + Hx('SayAllTogether24jw', "All {} together", n(s.count)) + '</b><small>' + esc(s.cur) + '</small></div>' + drChart(s, ':' + s.cur) + drTerms(k => k === 'landlord' ? null : '<b>' + esc(drMoney(s[k], s.cur)) + '</b>') + '</li>').join('');
  // What was typed is saved as its field is left. The charts that count it are drawn again; the fields stay as they are, so the next one can be written meanwhile
  async function drSave(el) {
    const at = el.dataset.drset.lastIndexOf(':'), h = el.dataset.drset.slice(0, at), what = el.dataset.drset.slice(at + 1), x = dr.data && dr.data.rows.find(y => y.h === h); if (!x) return;
    const typed = el.value; el.classList.remove('bad'); el.classList.add('saving');
    const r = await post('/api/directrentals', { do: 'set', listing: h, what, value: typed }).catch(() => null);
    el.classList.remove('saving');
    if (!r || !r.ok) { el.classList.add('bad'); return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    if (what === 'landlord') { x.landlord = typed.trim(); el.classList.toggle('filled', !!x.landlord); } else { x[what] = typed.trim() ? Number(typed.replace(/[\s,$]/g, '')) : null; if (el.value === typed) el.value = drTyped(x[what]); }
    el.classList.add('saved'); setTimeout(() => el.classList.remove('saved'), 1400);
    if (what === 'landlord') return;
    const row = el.closest('.drr'), box = row && row.querySelector('.drms'), sums = document.querySelector('.drl.sums'); if (box) box.outerHTML = drChart(x, h);
    if (sums) sums.innerHTML = drSumsHTML(dr.data);
  }
  // how a month was worked out, beside it: its income, less the rent, less the hydro
  function drTip(cell) {
    let tip = $('drtip'); const key = cell && cell.dataset.drm, at = key ? key.lastIndexOf(':') : -1, of = key ? key.slice(0, at) : '', r = dr.data;
    const x = !key || !r ? null : of[0] === ':' ? drSums(r).find(s => ':' + s.cur === of) : r.rows.find(y => y.h === of), i = Number(key ? key.slice(at + 1) : 0), m = x && drNets(x)[i];
    if (!m) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.id = 'drtip'; tip.className = 'cftip drtip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const line = (name, v, cls = '') => '<span class="' + cls + '">' + name + '</span><span class="num ' + cls + '">' + esc(drMoney(v, x.cur)) + '</span>', now = m.month === pfToday().slice(0, 7);
    tip.innerHTML = '<b>' + esc([drMonth(m.month, { month: 'long', year: 'numeric' }), x.cur].filter(Boolean).join(' · ')) + '</b><div class="drsum">' + line(Hx('SayIncome0let', "Income, {}", esc(drStays(m.stays))), m.income) + (x.each || []).map(e => line(esc(e.t + ', ' + drStays(e.months[i][1])), e.months[i][0], 'of')).join('') + line(Hx('SayRent', "Rent"), 0 - (x.rent || 0)) + line(Hx('SayHydro', "Hydro"), 0 - (x.hydro || 0)) + line(Hx('SayNetProfit', "Net profit"), m.net, 'end') + '</div>'
      + (now ? '<small>' + Hx('SayThisMonthSoFarWithTheCheckInsAlreadyBookedFo0lqe', "This month so far, with the check-ins already booked for it") + '</small>' : '')
      + (m.unpaid ? '<small>' + (m.unpaid === 1 ? Hx('Say1OfThemHasNoPayoutInThePMSYet2nh1', "1 of them has no payout in the {PMS} yet") : Hx('SayOfThemHaveNoPayoutInThePMSYet380t', "{} of them have no payout in the {PMS} yet", n(m.unpaid))) + '</small>' : '')
      + (m.other ? '<small>' + (m.other === 1 ? Hx('Say1MoreInAnotherCurrencyIsLeftOut7s8h', "1 more, in another currency, is left out") : Hx('SayMoreInAnotherCurrencyAreLeftOut4nsj', "{} more, in another currency, are left out", n(m.other))) + '</small>' : '');
    tip.hidden = false;
    const b = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = (b.top - h - 8 > 8 ? b.top - h - 8 : Math.min(innerHeight - h - 8, b.bottom + 8)) + 'px';
  }
  // which of the listings Genie is on for are rented from a landlord: a listing by itself, a unit, or what is mapped as one. A multi-unit that is not mapped is the heading its units stand under
  function drPick() {
    const r = dr.data; if (!r) return;
    const line = (c, of) => '<label class="drc" data-c="' + esc(c.h) + '" data-find="' + esc(low([of && of.t, c.t, ...(c.with || [])].join(' '))) + '"><input type="checkbox" value="' + esc(c.h) + '"' + (c.on ? ' checked' : '') + (c.mapped ? ' disabled' : '') + '><span>' + esc(c.t) + (c.with ? '<small>' + Hx('SayWith1333', "with {}", esc(c.with.join(', '))) + '</small>' : '') + (c.mapped ? '<small>' + icon('link') + ' ' + esc(menuSay('ListingLinks', 'unit')) + '</small>' : '') + '</span><small>'
      + [c.off ? Hx('SayGenieIsOff', "{Genie} is off") : '', c.inactive ? esc(menuSay('ListingsPMSStatus', 'inactive')) : ''].filter(Boolean).join(' · ') + '</small></label>';
    const group = c => { const units = r.choices.filter(k => k.up === c.h); return units.length ? '<div class="drg" role="group" aria-label="' + esc(c.t) + '"><p>' + esc(c.t) + '</p>' + units.map(k => line(k, c)).join('') + '</div>' : ''; };
    const d = dialog(Tx('SayWhichListingsDoYouRentFromALandlord2w48', "Which {listings} do you rent from a landlord?"), pic('DirectRentals'), '<div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-drfind autofocus aria-label="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '" placeholder="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '"></div><div class="fline pkbar"></div>'
      + '<div class="drlist">' + r.choices.filter(c => !c.up).map(c => c.multi ? group(c) : line(c)).join('') + '<p class="hint" data-drnone hidden>' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</p></div><p class="hint"><b data-drn></b> ' + Hx('SayTheOnesMappedAsAreChosenByThatChangeThemInMa2hwo', "The ones mapped as {} are chosen by that. Change them in {Mappings}.", esc(menuSay('ListingLinks', 'unit'))) + '</p>' + dlgEnd(Tx('SaySave', "Save")));
    dlgApp('DirectRentals');
    // a unit is found by its own name and by its multi-unit's; a heading with nothing found under it goes. What is ticked stays so while it is out of sight
    const by = new Map(r.choices.map(c => [c.h, c])), find = d.querySelector('[data-drfind]'), told = () => { const k = [...d.querySelectorAll('.drc input:checked')].reduce((t, b) => t + by.get(b.value).n, 0); d.querySelector('[data-drn]').textContent = k === 1 ? Tx('Say1ListingChosen4fsa', "1 {listing} chosen.") : Tx('SayListingsChosen8aab', "{} {listings} chosen.", n(k)); };
    const draw = () => { const want = low(find.value).split(/\s+/).filter(Boolean), all = [...d.querySelectorAll('.drc')];
      for (const l of all) l.hidden = !pkFit(by.get(l.dataset.c)) || !want.every(w => l.dataset.find.includes(w));
      for (const g of d.querySelectorAll('.drg')) g.hidden = !g.querySelector('.drc:not([hidden])');
      d.querySelector('[data-drnone]').hidden = all.some(l => !l.hidden); };
    find.addEventListener('input', e => { e.stopPropagation(); draw(); }); d.querySelector('.drlist').addEventListener('change', told);
    pkIn(d, () => r.choices.filter(c => !c.multi), draw); draw(); told();
    const form = d.querySelector('form'); form.addEventListener('submit', async e => {
      e.preventDefault(); const now = new Set([...d.querySelectorAll('.drc input:checked')].map(b => b.value)), on = r.choices.filter(c => !c.on && now.has(c.h)).map(c => c.h), off = r.choices.filter(c => c.on && !now.has(c.h)).map(c => c.h);
      if (!on.length && !off.length) return d.close();
      if (off.length && !(await sure(off.length === 1 ? Tx('SayTake1ListingOff74m5', "Take 1 {listing} off?") : Tx('SayTakeListingsOff3jue', "Take {} {listings} off?", n(off.length)), Tx('SayTakeOff', "Take off"), Tx('SayTheRentTheHydroTheDepositAndTheLandlordWritt7ph9', "The rent, the hydro, the deposit and the landlord written of it are kept, and are there again if you choose it again.")))) return;
      const done = await post('/api/directrentals', { do: 'choose', on, off, confirmed: off.length > 0 }).catch(() => null);
      if (!done || !done.ok) return sayIn(form, (done && done.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      d.close(); menuNums(true); render();
    });
  }
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.drset) drSave(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-drset]')) { e.preventDefault(); e.target.blur(); } if (e.key === 'Escape') drTip(null); });
  document.addEventListener('mouseover', e => { if (e.target.closest) drTip(document.querySelector('.pf.dr') ? e.target.closest('[data-drm]') : null); });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-drm]')) drTip(e.target); });
  document.addEventListener('scroll', () => { const t = $('drtip'); if (t && !t.hidden) drTip(null); }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-drpick]')) drPick(); });
