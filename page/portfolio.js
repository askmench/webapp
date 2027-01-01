  // https://mench.com/@3900176 PMS Objects
  /* ---------- Listings, People, Reservations and Channels ----------
     What a member's PMS connections brought in, opened for them by the server (apps/3900176.js). Listings come whole and
     are filtered here, so a filter answers at once and a mass change takes exactly what it shows; people and bookings
     are many, so the server filters them and sends a page at a time. While the server is still opening them the first
     time, the page says how far it has come and asks again. */
  const pfUnits = c => c === 1 ? Tx('Say1Unit69w2', "1 unit") : Tx('SayUnits0xo1', "{} units", n(c));      // how many units a multi-unit has
  const pf = {
    l: { data: null, q: '', tag: '', genie: '', src: '', pms: '', listed: '' },
    p: { q: '', kind: '', views: {}, first: {}, source: '', rows: [], total: 0, more: false, skip: 0, seq: 0, sources: [], gn: { on: 0, off: 0 }, bulk: { on: 0, off: 0 }, can: false },
    r: { q: '', f: {}, sort: '', rows: [], skip: 0, seq: 0 }
  };
  const PF_KIND = { Guests: 'user', TeamUsers: 'id-badge', HomeOwners: 'house-user', Landlords: 'key', LicenseHolders: 'id-card' };
  // somebody a member ties to a home, wherever a home names them: a press opens all that is known of them (apps/5699101.page.leads.js)
  const pfWhoIs = k => k === 'HomeOwners' ? Tx('SayHomeOwner', "{Home owner}") : k === 'Landlords' ? Tx('SayLandlord', "{Landlord}") : k === 'LicenseHolders' ? Tx('SayLicenseHolder', "{License holder}") : menuSay('LeadKinds', k);
  const pfWho = p => '<button type="button" class="pflink" data-pfwho="' + esc(p.lead) + '">' + esc(p.name) + '</button>';
  document.addEventListener('click', e => { const one = e.target.closest && e.target.closest('[data-pfwho]'); if (!one) return; e.preventDefault(); late('plOpen', one.dataset.pfwho); });
  const pfMoney = (v, cur) => { if (v === null || v === undefined || v === '') return ''; const x = Number(v); try { return cur ? new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(x) >= 1000 || Number.isInteger(x) ? 0 : 2 }).format(x) : n(Math.round(x * 100) / 100); } catch (e) { return n(Math.round(x * 100) / 100) + ' ' + cur; } };
  const pfDay = (d, year) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? d : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year || t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const pfToday = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const pfShift = (d, days) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + days); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const pfX = () => '<button type="button" class="pfx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
  // a picture a booking site or a PMS no longer serves: its place stays, empty
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && (t.classList.contains('pfpic') || t.classList.contains('pfface'))) { t.removeAttribute('src'); t.classList.add('none'); } }, true);
  const pfPic = (src, cls) => src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="' + cls + ' none" aria-hidden="true">' + icon('house') + '</span>';
  // the first time a member's connections are opened, the server reads them in parts: the page says how far it is, and asks again
  function pfLoading(handle, view, r) {
    const p = Object.values(r.progress || {}).find(x => x.total) || null;
    setTimeout(() => { if (route()[0] === view) render(); }, 1200);
    return appHead(handle) + '<div class="empty pfload" role="status"><b>' + Hx('SayOpeningWhatYourConnectionsBroughtIn', "Opening what your {connections} brought in") + '</b>'
      + (p ? Hx('SayOfRead4q6z', "{} of {} read", n(p.done), n(p.total)) + '<span class="pfbar" aria-hidden="true"><i style="width:' + Math.round(p.done / Math.max(1, p.total) * 100) + '%"></i></span>' : Hx('SayThisTakesAMomentTheFirstTime6zyo', "This takes a moment the first time.")) + '</div>';
  }
  // ...and while a connection that was just made brings it in, how far that is, asked again until it is there
  async function pfComes(view) {
    const r = await get('/api/pms?app=*').catch(() => null), c = ((r && r.connections) || []).find(x => x.run && x.run.state === 'running' && x.run.what === 'import' && !x.run.how), at = document.querySelector('[data-pfnone]'); if (!c || !at || route()[0] !== view) return;
    at.innerHTML = '<b>' + Hx('SayIsBeingBroughtIn08pk', "{} is being brought in", esc(c.name)) + '</b>' + Hx('SayOfKindsAreHereSoFarThisPageFillsByItself3hlb', "{} of {} kinds are here so far. This page fills by itself.", n(c.run.done), n(c.run.of)) + '<span class="pfbar" aria-hidden="true"><i style="width:' + Math.max(2, Math.round(100 * c.run.done / Math.max(1, c.run.of))) + '%"></i></span>'; at.classList.add('pfload'); setTimeout(() => { if (route()[0] === view) render(); }, 8000);
  }
  const pfNone = handle => { const view = route()[0]; setTimeout(() => pfComes(view), 0); return appHead(handle) + '<div class="empty" data-pfnone><b>' + Hx('SayNothingBroughtInYet', "Nothing brought in yet") + '</b>' + (given('MayConnectApps') ? Hx('SayConnectYourPMSInAndBringItsListingsGuestsAnd9hns', "Connect your {PMS} in {} and bring its {listings}, {guests} and {reservations} in.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') : Hx('SayWhatYourSpaceBringsInFromItsPMSShowsHere8pnm', "What your {space} brings in from its {PMS} shows here.")) + '</div>'; };
  // what a tab for whoever runs the space the listings belong to says while it has nothing to show, or '' where it has. `who`: who else sees what it shows
  const pfNot = (handle, view, r, who) => !r || !r.ok ? appHead(handle) + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''))
    : !r.ready ? appHead(handle) + empty(Tx('SayIsNotOnThisSiteYet0ibr', "{} is not on this {site} yet", W(handle)), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."))
    : r.loading ? pfLoading(handle, view, r) : r.none ? pfNone(handle) : !r.may ? appHead(handle) + empty(Tx('SayForWhoeverRunsASpaceWithListings', "For whoever runs {a space} with {listings}"), who) : '';
  // how big a listing is, in words: its bedrooms, its bathrooms and the guests it takes, those its PMS said
  const pfSize = x => [x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : '', x.guests !== null ? Tx('SayGuests4wwl', "{} {guests}", x.guests) : ''].filter(Boolean).join(' · ');
  const pfPill = (attr, name, options, now, base = '') => '<label class="fpill' + (now !== base ? ' on' : '') + '"><span>' + name + '</span><select ' + attr + ' aria-label="' + name + '">'
    + options.map(([v, label, count]) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + (count !== undefined ? ' (' + n(count) + ')' : '') + '</option>').join('') + '</select></label>';
  /* The filters over every list listings are chosen from (Arbitrage, a mapping): whether Genie is on, and whether the PMS has them active. One choice for all
     of these lists, kept while the page is open; it begins with the ones Genie is on for. A listing says `off` and `inactive`, and in Arbitrage `on`: that filter
     stands first there, and begins with all of them each time. The number beside a choice is how many
     of `all` it would leave, the other filter as it is */
  const pk = { arb: '', genie: 'on', pms: '' }, PK = { arb: x => x.on ? 'on' : 'off', genie: x => x.off ? 'off' : 'on', pms: x => x.inactive ? 'inactive' : 'active' };
  // (the two as an address keeps them, and as they are said where nothing fits: page/narrow.js)
  const PK_KEYS = { genie: { in: pk, base: 'on', is: v => ['on', 'off'].includes(v), says: v => menuSay('ListingsFilters', 'genie') + ': ' + menuSay('ListingsGenieStatus', v) }, pms: { in: pk, is: v => ['active', 'inactive'].includes(v), says: v => menuSay('ListingsFilters', 'pms') + ': ' + menuSay('ListingsPMSStatus', v) } };
  const pkFit = (x, but = '') => Object.keys(PK).every(k => k === but || !pk[k] || pk[k] === PK[k](x));
  const pkBar = (all, keys) => keys.map(k => pfPill('data-pk="' + k + '"', esc(k === 'arb' ? W('ArbitrageStatus') : menuSay('ListingsFilters', k)), menuPairs({ arb: 'ArbitrageStatus', genie: 'ListingsGenieStatus', pms: 'ListingsPMSStatus' }[k], { '': all.filter(x => pkFit(x, k)).length, ...Object.fromEntries(['on', 'off', 'active', 'inactive'].map(v => [v, all.filter(x => pkFit(x, k) && PK[k](x) === v).length])) }).filter(o => o[0] !== 'deleted'), pk[k])).join('');
  // the filters of a window: `draw` shows its list again. What is looked for is nothing to save, so the window does not hear of it
  function pkIn(d, all, draw, keys = ['genie', 'pms']) {
    const box = d.querySelector('.pkbar'), show = () => { box.innerHTML = pkBar(all(), keys); }; pk.arb = '';
    box.addEventListener('input', e => e.stopPropagation());
    box.addEventListener('change', e => { e.stopPropagation(); const k = e.target.dataset.pk; if (!k) return; pk[k] = e.target.value; show(); draw(); box.querySelector('[data-pk="' + k + '"]').focus(); });
    show(); return show;
  }
  // a record its PMS no longer has, with the day that was found
  const pfGone = day => day && day !== '-' ? Tx('SayDeletedInThePMS8ogl', "Deleted in the {PMS}, {}", pfDay(day, true)) : Tx('SayDeletedInThePMS2zr6', "Deleted in the {PMS}");
  const pfFields = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt>' + esc(f.name) + '</dt><dd>' + (f.type === 'url' && /^https:\/\//.test(f.value) ? '<a href="' + esc(f.value) + '" target="_blank" rel="noopener noreferrer">' + esc(f.value.replace(/^https:\/\/(www\.)?/, '').slice(0, 60)) + '</a>' : esc(f.value)) + '</dd>').join('') + '</dl>' : '';

  // the way from a listing, a person or a booking to its entity, where everything about it is changed
  const pfEditBtn = h => { const e = entryOf('entity', 'editEntity'); return '<button type="button" class="btn small line" data-pfedit="' + esc(h) + '">' + coverIcon(e.cover, 'pen') + '<span>' + (e.name ? esc(e.name) : Hx('SayEdit', "Edit")) + '</span></button>'; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-pfedit]'); if (!b) return; e.preventDefault(); act('editEntity', { k: 'entity', entity: b.dataset.pfedit }); });
  // a booking on one line: its nights, who stays, where, how it stands and what it comes to
  function pfResRow(b, mini) {
    return '<li><button type="button" class="pfr" data-pfbook="' + esc(b.h) + '"><span class="pfrd"><b>' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) + '</b><small>' + (b.nights !== null ? Hx('SayNights2p49', "{} nights", n(b.nights)) : '') + (b.guests ? ' · ' + Hx('SayGuests4wwl', "{} {guests}", n(b.guests)) : '') + '</small></span>'
      + '<span class="pfm"><b>' + esc(b.guest || b.code || '') + '</b><small>' + esc(b.listing ? b.listing.t + (b.listing.parent ? ' · ' + b.listing.parent : '') : '') + '</small></span>'
      + (mini ? '' : '<span class="pfrc">' + (b.ch ? '<span class="pfch">' + esc(b.ch) + '</span>' : '') + '<small>' + esc(b.code) + '</small></span>')
      + '<span class="pfst' + (b.off ? ' off' : '') + '">' + esc(b.status) + '</span>'
      + '<span class="pfrt"><b>' + esc(pfMoney(b.total, b.cur)) + '</b>' + (b.night !== null ? '<small>' + Hx('SayANight0z88', "{} a night", esc(pfMoney(b.night, b.cur))) + '</small>' : '') + '</span></button></li>';
  }
