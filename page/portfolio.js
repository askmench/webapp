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
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && (t.classList.contains('pfpic') || t.classList.contains('pfface'))) { t.removeAttribute('src'); t.classList.add('none'); } else if (t && t.tagName === 'IMG' && t.parentNode.classList.contains('pfth')) t.parentNode.hidden = true; }, true);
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
  // what a field says, safe for HTML: an address in it is a link, which opens in a tab of its own
  const pfSays = v => String(v).split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/).map((x, i) => i % 2 ? '<a href="' + esc(x) + '" target="_blank" rel="noopener noreferrer">' + esc(x.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 60)) + (x.replace(/^https?:\/\/(www\.)?/, '').length > 61 ? '…' : '') + '</a>' : esc(x)).join('');
  const pfFields = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt>' + esc(f.name) + '</dt><dd>' + pfSays(f.value) + '</dd>').join('') + '</dl>' : '';
  // the custom fields of a record, by name: a field's name leads to its entity, and a unit that holds none of its own says its multi-unit's
  const pfCustoms = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt><a href="/@' + esc(f.h) + '">' + esc(f.name) + '</a></dt><dd>' + pfSays(f.value) + (f.up ? ' <small class="dim">' + Hx('SayFromItsMultiUnit1fud', "From its {multi-unit}") + '</small>' : '') + '</dd>').join('') + '</dl>'
    : '<p class="hint">' + Hx('SayNoCustomFieldHoldsAValueHere3tv7', "No {custom field} holds a value here.") + '</p>';

  /* ---------- One record in a window: its parts in tabs, its pictures, and what else can be done ----------
     The window of a listing, a person and a booking says what it holds in parts, one shown at a time. The parts are a menu on Mench, @RecordWindowTabs, in its
     order and by its names: `parts` says what each holds ({ key: html }), a part with nothing to say has no tab, and one part alone is shown with no tabs at all.
     `kind`: whose window it is, so the next one of its kind opens on the part that was open last. `counts`: a number beside a name ({ key: n }). */
  const pfTab = {};
  const pfTabs = (kind, parts, counts = {}) => {
    const its = menuPairs('RecordWindowTabs', parts).filter(t => t[2]), at = its.some(t => t[0] === pfTab[kind]) ? pfTab[kind] : (its[0] || [])[0];
    return its.length < 2 ? its.map(t => t[2]).join('') : '<nav class="tabs sub pftabs" role="tablist" data-pftabs="' + kind + '">' + its.map(t => '<button type="button" role="tab" data-pftab="' + esc(t[0]) + '" aria-selected="' + (t[0] === at) + '"' + (t[0] === at ? '' : ' tabindex="-1"') + '><span>' + t[1] + (counts[t[0]] ? '<i>' + n(counts[t[0]]) + '</i>' : '') + '</span></button>').join('') + '</nav>'
      + its.map(t => '<div class="pfpane" role="tabpanel" data-pfpane="' + esc(t[0]) + '"' + (t[0] === at ? '' : ' hidden') + '>' + t[2] + '</div>').join('');
  };
  const pfTabGo = t => { const nav = t.closest('[data-pftabs]'); pfTab[nav.dataset.pftabs] = t.dataset.pftab;
    for (const b of nav.querySelectorAll('[data-pftab]')) { b.setAttribute('aria-selected', String(b === t)); if (b === t) b.removeAttribute('tabindex'); else b.tabIndex = -1; }
    for (const p of nav.parentNode.querySelectorAll(':scope > [data-pfpane]')) p.hidden = p.dataset.pfpane !== t.dataset.pftab;
    t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-pftab]'); if (t) { e.preventDefault(); pfTabGo(t); } });
  /* The pictures of a record: small and side by side, never their addresses. A press shows one large over the window, and the one before or after it is a press
     on an arrow, an arrow key or a swipe away; Escape, its X or a press beside it goes back to the window. */
  const pfGallery = list => '<div class="pfgal">' + list.map((u, i) => '<button type="button" class="pfth" data-pfshot="' + i + '" data-src="' + esc(u) + '" aria-label="' + Hx('SayPictureOf06fa', "Picture {} of {}", n(i + 1), n(list.length)) + '"><img src="' + esc(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></button>').join('') + '</div>';
  function pfShot(from) {
    const its = [...from.closest('.pfgal').querySelectorAll('[data-pfshot]:not([hidden])')], all = its.map(b => b.dataset.src), d = from.closest('dialog') || document.body; let at = Math.max(0, its.indexOf(from)), x0 = null;      // (one its site no longer serves is left out)
    const v = document.createElement('div'); v.className = 'pfzoom'; v.tabIndex = -1; v.setAttribute('role', 'group');
    v.innerHTML = '<button type="button" class="pfvx" data-pfvx aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button><button type="button" class="pfvn prev" data-pfvgo="-1" aria-label="' + Hx('SayThePictureBefore', "The picture before") + '">' + icon('chevron-left') + '</button>'
      + '<img alt="" referrerpolicy="no-referrer"><button type="button" class="pfvn next" data-pfvgo="1" aria-label="' + Hx('SayThePictureAfter', "The picture after") + '">' + icon('chevron-right') + '</button><span class="pfvc" aria-live="polite"></span>';
    const show = () => { v.querySelector('img').src = all[at]; v.querySelector('.pfvc').textContent = n(at + 1) + ' / ' + n(all.length); for (const j of [at + 1, at - 1]) if (all[j]) new Image().src = all[j];      // (the two beside it are read ahead)
      for (const b of v.querySelectorAll('[data-pfvgo]')) b.hidden = all.length < 2; };
    const go = by => { at = (at + by + all.length) % all.length; show(); }, shut = () => { v.remove(); if (from.isConnected) from.focus({ preventScroll: true }); };
    v.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const g = e.target.closest('[data-pfvgo]'); if (g) return go(Number(g.dataset.pfvgo)); if (e.target.tagName !== 'IMG') shut(); });
    v.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } });
    v.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener('touchend', e => { const by = x0 === null ? 0 : e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(by) > 40) go(by < 0 ? 1 : -1); }, { passive: true });
    d.appendChild(v); show(); v.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pfshot]'); if (b) { e.preventDefault(); pfShot(b); } });
  document.addEventListener('cancel', e => { const v = e.target.querySelector && e.target.querySelector(':scope > .pfzoom'); if (v) { e.preventDefault(); e.stopImmediatePropagation(); v.remove(); } }, true);      // Escape with a picture open closes the picture, and the window stays
  /* What else can be done with a record, tucked behind three dots beside its X: `items` are its entries (pfDo, pfGo), each something the page hears already. */
  const pfDo = (attrs, cover, name) => '<button type="button" role="menuitem" ' + attrs + '>' + cover + '<span>' + name + '</span></button>';
  const pfGo = (href, cover, name) => '<a role="menuitem" href="' + esc(href) + '">' + cover + '<span>' + name + '</span></a>';
  const pfMore = items => { const its = items.filter(Boolean), m = (LEGEND.menus || {}).entity || { name: '', cover: '' };
    return its.length ? '<span class="pfdots"><button type="button" class="dots" data-pfdots aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(m.name) + '" title="' + esc(m.name) + '">' + coverIcon(m.cover, 'ellipsis-h') + '</button><span class="ddmenu pfmenu" role="menu" hidden>' + its.join('') + '</span></span>' : ''; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pfdots]');
    for (const m of document.querySelectorAll('.pfmenu:not([hidden])')) if (!b || m.previousElementSibling !== b) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); }
    if (b) { e.preventDefault(); const m = b.nextElementSibling; m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('a, button').focus({ preventScroll: true }); } });
  document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('[data-pftab], .pfmenu [role=menuitem]'); if (!t || !/^Arrow/.test(e.key)) return;      // the arrow keys go from a tab to the next, and from an entry of the menu to the next
    const all = [...t.parentNode.children].filter(x => !x.hidden), next = all[(all.indexOf(t) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length];
    if ((t.dataset.pftab !== undefined) === /Left|Right/.test(e.key)) { e.preventDefault(); next.focus(); if (next.dataset.pftab !== undefined) pfTabGo(next); } });

  // the way from a listing, a person or a booking to its entity, where everything about it is changed
  const pfEditDo = h => { const e = entryOf('entity', 'editEntity'); return pfDo('data-pfedit="' + esc(h) + '"', coverIcon(e.cover, 'pen'), e.name ? esc(e.name) : Hx('SayEdit', "Edit")); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-pfedit]'); if (!b) return; e.preventDefault(); act('editEntity', { k: 'entity', entity: b.dataset.pfedit }); });
  // a booking on one line: its nights, who stays, where, how it stands and what it comes to
  function pfResRow(b, mini) {
    return '<li><button type="button" class="pfr" data-pfbook="' + esc(b.h) + '"><span class="pfrd"><b>' + esc(pfDay(b.in)) + ' → ' + esc(pfDay(b.out)) + '</b><small>' + (b.nights !== null ? Hx('SayNights2p49', "{} nights", n(b.nights)) : '') + (b.guests ? ' · ' + Hx('SayGuests4wwl', "{} {guests}", n(b.guests)) : '') + '</small></span>'
      + '<span class="pfm"><b>' + esc(b.guest || b.code || '') + '</b><small>' + esc(b.listing ? b.listing.t + (b.listing.parent ? ' · ' + b.listing.parent : '') : '') + '</small></span>'
      + (mini ? '' : '<span class="pfrc">' + (b.ch ? '<span class="pfch">' + esc(b.ch) + '</span>' : '') + '<small>' + esc(b.code) + '</small></span>')
      + '<span class="pfst' + (b.off ? ' off' : '') + '">' + esc(b.status) + '</span>'
      + '<span class="pfrt"><b>' + esc(pfMoney(b.total, b.cur)) + '</b>' + (b.night !== null ? '<small>' + Hx('SayANight0z88', "{} a night", esc(pfMoney(b.night, b.cur))) + '</small>' : '') + '</span></button></li>';
  }
