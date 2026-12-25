  /* Direct Rentals (apps/7816010.js): the listings Genie is on for that are rented from a landlord, one under the other. Of each,
     what its last six months left, a small chart: the months above, the profit below, a bar between them, up from the line in a
     month that earned and down in one that lost. The pointer (or a press) on a month says how it was worked out: the income of
     the stays that checked in, less the rent, less the hydro. Under it the rent and the hydro of a month, the deposit withheld
     and the landlord's contact, each written where it stands and saved as it is left. Where there are several, the last adds
     them up, one for each currency. A window lists every listing Genie is on for, to choose which of them are direct rentals. */
  const dr = { data: null };
  views.directrentals = async () => {
    document.title = W('DirectRentals') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/directrentals?day=' + pfToday());
    if (!r || !r.ok) return appHead('DirectRentals') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('DirectRentals') + empty(Tx('SayDirectRentalsIsNotOnThisSiteYet0z1s', "Direct Rentals is not on this {site} yet"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    if (r.loading) return pfLoading('DirectRentals', 'directrentals', r);
    if (r.none) return pfNone('DirectRentals');
    if (!r.may) return appHead('DirectRentals') + empty(Tx('SayForWhoeverRunsASpaceWithListings', "For whoever runs {a space} with {listings}"), Tx('SayWhatARentalCostsAndEarnsIsShownToWhoeverMade7ezo', "What a rental costs and earns is shown to whoever made the {connection} that brings its {listings} in, and to whoever runs {a space} it is shared with."));
    dr.data = r;
    const pick = r.choices.length ? '<button type="button" class="btn small" data-drpick>' + icon('list-check') + ' ' + Hx('SayChooseTheListings', "Choose the {listings}") + '</button>' : '';
    if (!r.choices.length) return appHead('DirectRentals') + '<div class="empty"><b>' + Hx('SayGenieIsOnForNoListingYet', "{Genie} is on for no {listing} yet") + '</b>' + Hx('SayTurnItOnInAndChooseHereWhichOfThemAreRentedF0uyx', "Turn it on in {} and choose here which of them are rented from a landlord.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</div>';
    if (!r.rows.length) return appHead('DirectRentals') + '<div class="empty"><b>' + Hx('SayNoDirectRentalYet', "No direct rental yet") + '</b>' + Hx('SayChooseWhichOfTheListingsGenieIsOnForYouRentF1a8y', "Choose which of the {listings} {Genie} is on for you rent from a landlord.") + '<p>' + pick + '</p></div>';
    return appHead('DirectRentals', pick) + '<div class="pf dr"><p class="pfrsum">' + Hx('SayEachMonthWhatThePMSSaysItsOwnerEarnedOnEvery8h3e', "Each month: what the {PMS} says its owner earned on every confirmed {reservation} that checked in, less the rent and the hydro.") + '</p><ul class="drl">' + r.rows.map(drRow).join('') + '</ul><ul class="drl sums">' + drSumsHTML(r) + '</ul></div>';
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
  // the lines added up, one for each currency with more than one in it: a unit and a whole stand apart, so nothing is in two of them
  const drSums = r => [...new Set(r.rows.map(x => x.cur))].map(cur => ({ cur, of: r.rows.filter(x => x.cur === cur) })).filter(s => s.of.length > 1).map(({ cur, of }) => { const add = f => drCents(of.reduce((s, x) => s + (f(x) || 0), 0));
    return { cur, count: of.length, rent: add(x => x.rent), hydro: add(x => x.hydro), deposit: add(x => x.deposit), months: r.months.map((month, i) => ({ month, ...Object.fromEntries(['stays', 'unpaid', 'other', 'income'].map(k => [k, add(x => x.months[i][k])])) })) }; });
  // the terms of a line, in the ledger's order (@DirectRentalsColumns), each under its name: `put` gives the field, or the words, of one
  const drTerms = put => '<div class="drf">' + menuChoices('DirectRentalsColumns').filter(e => !['listing', 'months'].includes(e.key)).map(e => { const html = put(e.key, e.name); return html === null ? '' : '<label class="dr-' + e.key + '" title="' + esc(e.about) + '"><span>' + esc(e.name) + '</span>' + html + '</label>'; }).join('') + '</div>';
  function drRow(x) {
    const field = (k, name) => { const at = ' class="field' + (k === 'landlord' && x.landlord ? ' filled' : '') + '" data-drset="' + esc(x.h) + ':' + k + '" aria-label="' + esc(Tx('SayOf0d97', "{} of {}", name, x.t)) + '"';
      return k === 'landlord' ? '<textarea rows="2" maxlength="4000"' + at + '>' + esc(x.landlord) + '</textarea>' : '<input type="text" inputmode="decimal" autocomplete="off" placeholder="0" maxlength="14"' + at + ' value="' + esc(drTyped(x[k])) + '">'; };
    return '<li class="drr" data-dr="' + esc(x.h) + '"><div class="drt"><button type="button" class="pflink" data-pfone="' + esc(x.h) + '">' + esc(x.t) + '</button><small>' + esc([x.cur, x.units ? pfUnits(x.units) : x.up].filter(Boolean).join(' · ')) + '</small></div>' + drChart(x, x.h) + drTerms(field) + '</li>';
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
    const x = !key || !r ? null : of[0] === ':' ? drSums(r).find(s => ':' + s.cur === of) : r.rows.find(y => y.h === of), m = x && drNets(x)[Number(key.slice(at + 1))];
    if (!m) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.id = 'drtip'; tip.className = 'cftip drtip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const line = (name, v, cls = '') => '<span class="' + cls + '">' + name + '</span><span class="num ' + cls + '">' + esc(drMoney(v, x.cur)) + '</span>', now = m.month === pfToday().slice(0, 7);
    tip.innerHTML = '<b>' + esc([drMonth(m.month, { month: 'long', year: 'numeric' }), x.cur].filter(Boolean).join(' · ')) + '</b><div class="drsum">' + line(Hx('SayIncome0let', "Income, {}", esc(drStays(m.stays))), m.income) + line(Hx('SayRent', "Rent"), -(x.rent || 0)) + line(Hx('SayHydro', "Hydro"), -(x.hydro || 0)) + line(Hx('SayNetProfit', "Net profit"), m.net, 'end') + '</div>'
      + (now ? '<small>' + Hx('SayThisMonthSoFarWithTheCheckInsAlreadyBookedFo0lqe', "This month so far, with the check-ins already booked for it") + '</small>' : '')
      + (m.unpaid ? '<small>' + (m.unpaid === 1 ? Hx('Say1OfThemHasNoPayoutInThePMSYet2nh1', "1 of them has no payout in the {PMS} yet") : Hx('SayOfThemHaveNoPayoutInThePMSYet380t', "{} of them have no payout in the {PMS} yet", n(m.unpaid))) + '</small>' : '')
      + (m.other ? '<small>' + (m.other === 1 ? Hx('Say1MoreInAnotherCurrencyIsLeftOut7s8h', "1 more, in another currency, is left out") : Hx('SayMoreInAnotherCurrencyAreLeftOut4nsj', "{} more, in another currency, are left out", n(m.other))) + '</small>' : '');
    tip.hidden = false;
    const b = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = (b.top - h - 8 > 8 ? b.top - h - 8 : Math.min(innerHeight - h - 8, b.bottom + 8)) + 'px';
  }
  // which of the listings Genie is on for are direct rentals: a multi-unit as a whole, or its units one by one, never both
  function drPick() {
    const r = dr.data; if (!r) return;
    const title = new Map(r.choices.map(c => [c.h, c.t])), kids = new Map(); for (const c of r.choices) if (c.up) kids.set(c.up, [...(kids.get(c.up) || []), c]);
    const line = (c, unit) => '<label class="drc' + (unit ? ' unit' : '') + '" data-find="' + esc(low(c.t)) + '"' + (unit ? ' data-up="' + esc(c.up) + '"' : '') + (unit && !kids.get(c.up).some(k => k.on) ? ' hidden' : '') + '><input type="checkbox" value="' + esc(c.h) + '"' + (c.on ? ' checked' : '') + '><span>' + esc(c.t) + (unit ? '<small class="drof">' + esc(title.get(c.up) || '') + '</small>' : '') + '</span>'
      + (c.inactive ? '<small>' + esc(menuSay('ListingsPMSStatus', 'inactive')) + '</small>' : '') + (kids.has(c.h) ? '<button type="button" class="pflink" data-drunits="' + esc(c.h) + '">' + esc(pfUnits(kids.get(c.h).length)) + '</button>' : '') + '</label>';
    const d = dialog(Tx('SayWhichListingsDoYouRentFromALandlord2w48', "Which {listings} do you rent from a landlord?"), pic('DirectRentals'), '<div class="tfind pffind">' + icon('search') + '<input class="field" type="search" data-drfind autofocus aria-label="' + esc(Tx('SaySearchTheListings', "Search the {listings}")) + '"></div>'
      + '<div class="drlist">' + r.choices.filter(c => !c.up).map(c => line(c) + (kids.get(c.h) || []).map(k => line(k, true)).join('')).join('') + '</div><p class="hint">' + Hx('SayAMultiUnitIsChosenAsAWholeOrItsUnitsOneByOne53hz', "{A multi-unit} is chosen as a whole, or its units one by one: {a reservation} is counted once.") + '</p>' + dlgEnd(Tx('SaySave', "Save")));
    dlgApp('DirectRentals');
    const boxes = () => [...d.querySelectorAll('.drc input')], of = h => d.querySelector('.drc input[value="' + CSS.escape(h) + '"]');
    d.querySelector('[data-drfind]').addEventListener('input', e => { const want = low(e.target.value).split(/\s+/).filter(Boolean); d.querySelector('.drlist').classList.toggle('found', want.length > 0);      // (a unit that is found says which multi-unit it is of)
      for (const l of d.querySelectorAll('.drc')) l.hidden = want.length ? !want.every(w => l.dataset.find.includes(w)) : !!l.dataset.up && !(kids.get(l.dataset.up) || []).some(k => of(k.h).checked); });
    d.querySelector('.drlist').addEventListener('click', e => { const b = e.target.closest('[data-drunits]'); if (!b) return; e.preventDefault(); const units = [...d.querySelectorAll('.drc[data-up="' + CSS.escape(b.dataset.drunits) + '"]')], shut = units.some(u => u.hidden); for (const u of units) u.hidden = !shut; });
    d.querySelector('.drlist').addEventListener('change', e => { const c = r.choices.find(x => x.h === e.target.value); if (!c || !e.target.checked) return; if (c.up) { const head = of(c.up); if (head) head.checked = false; } else for (const k of kids.get(c.h) || []) of(k.h).checked = false; });
    const form = d.querySelector('form'); form.addEventListener('submit', async e => {
      e.preventDefault(); const now = new Set(boxes().filter(b => b.checked).map(b => b.value)), on = r.choices.filter(c => !c.on && now.has(c.h)).map(c => c.h), off = r.choices.filter(c => c.on && !now.has(c.h)).map(c => c.h);
      if (!on.length && !off.length) return d.close();
      if (off.length && !(await sure(off.length === 1 ? Tx('SayTake1ListingOff74m5', "Take 1 {listing} off?") : Tx('SayTakeListingsOff3jue', "Take {} {listings} off?", n(off.length)), Tx('SayTakeOff', "Take off"), Tx('SayTheRentTheHydroTheDepositAndTheLandlordWritt7ph9', "The rent, the hydro, the deposit and the landlord written of it are kept, and are there again if you choose it again.")))) return;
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
