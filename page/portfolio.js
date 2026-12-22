  /* ---------- Listings, People, Reservations and Channels (Shervin, 9 December, 9:35 and 10:28 pm) ----------
     What a member's PMS connections brought in, opened for them by the server (portfolio.js). Listings come whole and
     are filtered here, so a filter answers at once and a mass change takes exactly what it shows; people and bookings
     are many, so the server filters them and sends a page at a time. While the server is still opening them the first
     time, the page says how far it has come and asks again. */
  const pf = {
    l: { data: null, q: '', tag: '', type: 'main', genie: '', src: '', pms: '' },
    p: { q: '', kind: '', genie: '', source: '', rows: [], total: 0, more: false, kinds: [], skip: 0, seq: 0, sources: [], gn: { on: 0, off: 0 }, bulk: { on: 0, off: 0 }, can: false },
    r: { view: 'list', q: '', f: {}, sort: '', from: '', days: 30, rows: [], skip: 0, seq: 0 }
  };
  const PF_KIND = { Guests: 'user', TeamUsers: 'id-badge', HomeOwners: 'house-user', Vendors: 'screwdriver-wrench', PhoneBook: 'address-book' };
  const pfMoney = (v, cur) => { if (v === null || v === undefined || v === '') return ''; const x = Number(v); try { return cur ? new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(x) >= 1000 || Number.isInteger(x) ? 0 : 2 }).format(x) : n(Math.round(x * 100) / 100); } catch (e) { return n(Math.round(x * 100) / 100) + ' ' + cur; } };
  const pfDay = (d, year) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? d : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year || t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const pfToday = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const pfShift = (d, days) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + days); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  // a rating as the booking site gives it: out of 10 on Booking.com, in stars elsewhere (they are kept from 1 to 10)
  const pfRate = (site, v) => v === null || v === undefined ? '' : /booking/i.test(site) ? (Math.round(v * 10) / 10).toFixed(1) + '/10' : (Math.round(v / 2 * 100) / 100).toFixed(2) + ' ★';
  const pfX = () => '<button type="button" class="pfx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
  // a picture a booking site or a PMS no longer serves: its place stays, empty
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && (t.classList.contains('pfpic') || t.classList.contains('pfface'))) { t.removeAttribute('src'); t.classList.add('none'); } }, true);
  const pfPic = (src, cls) => src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="' + cls + ' none" aria-hidden="true">' + icon('house') + '</span>';
  // the first time a member's connections are opened, the server reads them in parts: the page says how far it is, and asks again
  function pfLoading(handle, view, r) {
    const p = Object.values(r.progress || {}).find(x => x.total) || null;
    setTimeout(() => { if (route()[0] === view) render(); }, 1200);
    return appHead(handle) + '<div class="empty pfload" role="status"><b>' + Hx('SayOpeningWhatYourConnectionsBroughtIn', "Opening what your connections brought in") + '</b>'
      + (p ? Hx('SayOfRead4q6z', "{} of {} read", n(p.done), n(p.total)) + '<span class="pfbar" aria-hidden="true"><i style="width:' + Math.round(p.done / Math.max(1, p.total) * 100) + '%"></i></span>' : Hx('SayThisTakesAMomentTheFirstTime6zyo', "This takes a moment the first time.")) + '</div>';
  }
  const pfNone = handle => appHead(handle) + '<div class="empty"><b>' + Hx('SayNothingBroughtInYet', "Nothing brought in yet") + '</b>' + Hx('SayConnectYourPMSInAndBringItsListingsGuestsAnd01op', "Connect your PMS in {} and bring its listings, guests and bookings in.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') + '</div>';

  /* Listings */
  views.listings = async () => {
    document.title = W('Listings') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listings');
    if (r && r.loading) return pfLoading('Listings', 'listings', r);
    if (!r || r.none || !r.listings.length) return pfNone('Listings');
    pf.l.data = r;
    // The first time the app is opened (Shervin, 11 December, 6:25 pm): the listings Genie is on for, where there is one;
    // only when it is on for none, the ones it is off for. What the member chooses after that stays as they chose it.
    if (!pf.l.opened) { pf.l.opened = true; pf.l.genie = r.listings.some(x => x.genie) ? 'on' : 'off'; }
    ready = () => { pfListDraw(); const i = $('pflq'); if (i) i.value = pf.l.q; };
    return appHead('Listings', '<span class="pfsum" id="pflsum"></span>') + '<div class="pf"><div class="pfbarq">' + '<div class="tfind pffind">' + icon('search') + '<input type="search" id="pflq" class="field" placeholder="' + Hx('SaySearchByNameCityOrTag1u1v', "Search by name, city or tag") + '" aria-label="' + Hx('SaySearchTheListings', "Search the listings") + '" autocomplete="off"></div>'
      + '<div id="pflchips"></div></div><div id="pflist"></div></div>';
  };
  const pfListHas = (x, tag) => x.tags.some(t => t.toLowerCase() === tag);
  function pfListFit(x) {
    const s = pf.l;
    if (s.type === 'main' && x.type === 'sub') return false;
    if (s.type !== 'main' && s.type && x.type !== s.type) return false;
    if (s.genie === 'on' && !x.genie) return false;
    if (s.genie === 'off' && x.genie) return false;
    if (s.src && !x.src.includes(s.src)) return false;
    // active in its PMS, and listed on its channels: the two switches a PMS keeps on a listing (Shervin, 9 December, 11:49 pm). One the PMS did not say counts as off
    // one filter for both (Shervin, 13 December 2026, 7:39 pm): "active-listed", "active-unlisted", "inactive-listed" or "inactive-unlisted"
    // what its PMS has deleted is shown only where it is asked for (22 December 2026)
    if (s.pms ? s.pms !== pfPms(x) : !!x.gone) return false;
    if (s.tag && !pfListHas(x, s.tag)) return false;
    const q = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (q.length) { const hay = [x.t, x.full, x.where, x.ptype, x.parent && x.parent.t, ...x.tags, ...x.ch].join(' ').toLowerCase(); if (!q.every(w => hay.includes(w))) return false; }
    return true;
  }
  /* One line of filters (Shervin, 11 December, 12:36 pm): each is its name with a menu that drops down from it, one choice
     at a time, and it shows what it is set to. Where they do not all fit the line is moved left and right. A filter that
     narrows anything stands out. `options`: [value, words, how many]; `base`: the value that narrows nothing. */
  // where a listing stands with its PMS's two switches, active and listed: one of four. One the PMS did not say counts as off
  const pfPms = x => x.gone ? 'deleted' : (x.active === true ? 'active' : 'inactive') + '-' + (x.listed === true ? 'listed' : 'unlisted');
  const pfPill = (attr, name, options, now, base = '') => '<label class="fpill' + (now !== base ? ' on' : '') + '"><span>' + name + '</span><select ' + attr + ' aria-label="' + name + '">'
    + options.map(([v, label, count]) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + (count !== undefined ? ' (' + n(count) + ')' : '') + '</option>').join('') + '</select></label>';
  function pfListChips() {
    const s = pf.l, all = s.data.listings, by = f => all.filter(f).length, tags = new Map(), held = s.tag; s.tag = '';
    const fit = all.filter(pfListFit); s.tag = held;
    for (const x of fit) for (const t of x.tags) { const k = t.toLowerCase(), had = tags.get(k); if (had) had.n++; else tags.set(k, { name: t, n: 1 }); }
    if (held && !tags.has(held)) tags.set(held, { name: held, n: 0 });      // the tag chosen stays in its menu when the other filters leave it no listing
    const list = [...tags.entries()].sort((a, b) => b[1].n - a[1].n || a[1].name.localeCompare(b[1].name));
    const srcs = [...new Set(all.flatMap(x => x.src))];
    const set = s.tag || s.genie || s.type !== 'main' || s.src || s.pms;
    // five filters on the one line, each narrowing what the others left: the tags, Genie, the kind of unit, the source it
    // came from, and where it stands with its PMS's two switches, active and listed, in one box of their four (13 December, 7:39 pm)
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + (list.length ? pfPill('data-pflsel="tag"', menuSay('ListingsFilters', 'tag'), [['', Hx('SayAll', "All")], ...list.map(([k, t]) => [k, esc(t.name), t.n])], s.tag) : '')
      + pfPill('data-pflsel="genie"', esc(menuSay('ListingsFilters', 'genie')), menuPairs('ListingsGenieStatus', { on: by(x => !!x.genie), off: by(x => !x.genie) }), s.genie)
      + pfPill('data-pflsel="type"', esc(menuSay('ListingsFilters', 'type')), menuPairs('ListingsUnitType', { main: by(x => x.type !== 'sub'), single: by(x => x.type === 'single'), multi: by(x => x.type === 'multi'), sub: by(x => x.type === 'sub') }), s.type, 'main')
      + (srcs.length ? pfPill('data-pflsel="src"', esc(menuSay('ListingsFilters', 'src')), [['', Hx('SayAllSources', "All sources")], ...srcs.map(c => [c, esc(c), by(x => x.src.includes(c))])], s.src) : '')
      + pfPill('data-pflsel="pms"', esc(menuSay('ListingsFilters', 'pms')), menuPairs('ListingsInThePMS', { 'active-listed': by(x => pfPms(x) === 'active-listed'), 'active-unlisted': by(x => pfPms(x) === 'active-unlisted'), 'inactive-listed': by(x => pfPms(x) === 'inactive-listed'), 'inactive-unlisted': by(x => pfPms(x) === 'inactive-unlisted'), deleted: by(x => pfPms(x) === 'deleted') }), s.pms)
      + (set ? '<button type="button" class="pfchip clear" data-pflclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  // a record its PMS no longer has, with the day that was found
  const pfGone = day => day && day !== '-' ? Tx('SayDeletedInThePMS8ogl', "Deleted in the PMS, {}", pfDay(day, true)) : Tx('SayDeletedInThePMS2zr6', "Deleted in the PMS");
  function pfListRow(x) {
    const g = x.genie, via = g && g.via, meta = [x.where, [x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : '', x.guests !== null ? Tx('SayGuests4wwl', "{} guests", x.guests) : ''].filter(Boolean).join(' · '), x.price !== null ? Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur)) : ''].filter(Boolean);
    const kind = x.type === 'multi' ? '<span class="pfkind">' + icon('building') + Hx('SayMultiUnitUnits7ohd', "Multi-unit · {} units", n(x.units)) + '</span>' : x.type === 'sub' && x.parent ? '<span class="pfkind">' + icon('door-open') + Hx('SayUnitOf2cb5', "Unit of {}", esc(x.parent.t)) + '</span>' : '';
    const pms = x.gone ? '<span class="pfdot off">' + pfGone(x.gone) + '</span>' : (x.active === false ? '<span class="pfdot off">' + Hx('SayInactiveInThePMS6syx', "Inactive in the PMS") + '</span>' : '') + (x.listed === false ? '<span class="pfdot off">' + Hx('SayUnlisted', "Unlisted") + '</span>' : '');
    const say = g ? (via ? Tx('SayGenieIsOnThroughItsMultiUnit5u7w', "Genie is on through its multi-unit") : Tx('SayGenieIsOn22zq', "Genie is on{}", g.by ? Tx('SayTurnedOnBy79af', ", turned on by @{}", g.by.handle) : '')) : Tx('SayGenieIsOff', "Genie is off");
    return '<li class="pfl' + (g ? ' on' : '') + '" data-pfone="' + esc(x.h) + '">' + pfPic(x.pic, 'pfpic')
      + '<div class="pfm"><a class="pft" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a>' + (x.full ? '<small class="pffull">' + esc(x.full) + '</small>' : '')
      + '<p class="pfmeta">' + meta.map(m => '<span>' + esc(m) + '</span>').join('') + kind + pms + '</p>'
      + (x.tags.length || x.ch.length ? '<p class="pftags">' + x.ch.map(c => '<span class="pfch">' + esc(c) + '</span>').join('') + x.tags.map(t => '<button type="button" class="pftag" data-pfltag="' + esc(t.toLowerCase()) + '" aria-pressed="' + (pf.l.tag === t.toLowerCase()) + '">' + esc(t) + '</button>').join('') + '</p>' : '') + '</div>'
      + (x.gone ? '' : '<button type="button" class="pfsw" role="switch" aria-checked="' + !!g + '" data-pfgenie="' + esc(x.h) + '"' + (via || !pf.l.data.can ? ' disabled' : '') + ' title="' + esc(say) + '" aria-label="' + esc(Tx('SayGenieFor2pwj', "Genie for {}", x.t || x.h) + ': ' + say) + '"><i></i><span>' + Hx('SayGenie', "Genie") + '</span></button>') + '</li>';
  }
  function pfListDraw() {
    const s = pf.l; if (!s.data || !$('pflist')) return;
    const shown = s.data.listings.filter(pfListFit), on = shown.filter(x => x.genie && !x.genie.via).length, off = shown.filter(x => !x.genie && !x.gone).length;
    // the line of filters is drawn again where it stood: as far along as it was moved, and with the menu just used still held
    const line = $('pflchips').querySelector('.fline'), left = line ? line.scrollLeft : 0, held = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pflsel : '';
    $('pflchips').innerHTML = pfListChips();
    const now = $('pflchips').querySelector('.fline'); if (now) now.scrollLeft = left;
    if (held) { const again = $('pflchips').querySelector('[data-pflsel="' + held + '"]'); if (again) again.focus({ preventScroll: true }); }
    const all = s.data.listings.filter(x => !x.gone), live = all.filter(x => x.genie).length;
    if ($('pflsum')) $('pflsum').innerHTML = Hx('SayGenieOnOf9per', "Genie on {} of {}", '<b>' + n(live) + '</b>', n(all.length));
    $('pflist').innerHTML = '<div class="pfbulk"><span>' + Hx('SayListingsShown9mv1', "{} listings shown", '<b>' + n(shown.length) + '</b>') + (shown.length ? ' · ' + Hx('SayGenieOnFor51zq', "Genie on for {}", n(shown.length - off)) : '') + '</span>'
      + (shown.length && s.data.can ? '<button type="button" class="btn small" data-pfbulk="on"' + (off ? '' : ' disabled') + '>' + icon('wand-magic-sparkles') + '<span>' + Hx('SayTurnGenieOnFor48ly', "Turn Genie on for {}", n(off)) + '</span></button>'
        + '<button type="button" class="btn small line" data-pfbulk="off"' + (on ? '' : ' disabled') + '><span>' + Hx('SayTurnGenieOffFor60v7', "Turn Genie off for {}", n(on)) + '</span></button>' : '') + '</div>'
      + (shown.length ? '<ul class="pfls">' + shown.map(pfListRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No listing fits these filters") + '</b></div>');
  }
  async function pfGenie(handles, on, busy) {
    if (!handles.length) return;
    if (!on && !(await sure(handles.length === 1 ? Tx('SayTurnGenieOffForThisListing3x4j', "Turn Genie off for this listing?") : Tx('SayTurnGenieOffForListings8o67', "Turn Genie off for {} listings?", n(handles.length)), Tx('SayTurnOff', "Turn off"), Tx('SayGenieStopsWorkingOnUntilItIsTurnedOnAgain6ath', "Genie stops working on {} until it is turned on again.", handles.length === 1 ? Tx('SayIt0208', "it") : Tx('SayThem5n8j', "them"))))) return;
    if (on && handles.length > 1 && !(await sure(Tx('SayTurnGenieOnForListings40vn', "Turn Genie on for {} listings?", n(handles.length)), Tx('SayTurnOn', "Turn on")))) return;
    if (busy) busy.disabled = true;
    const r = await post('/api/listings/genie', { on, listings: handles, confirmed: !on }).catch(() => null);
    if (!r || !r.ok) { if (busy) busy.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayGenieIsOnFor3oby', "Genie is on for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 listing") : Tx('SayListings8f6b', "{} listings", n(r.changed))) : Tx('SayGenieIsOffFor7hhn', "Genie is off for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 listing") : Tx('SayListings8f6b', "{} listings", n(r.changed))));
    const again = await ask('/api/listings');
    if (again && again.listings) { pf.l.data = again; pfListDraw(); }
  }
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.pflsel; if (!k || !pf.l.data) return; pf.l[k] = e.target.value; pfListDraw(); });
  document.addEventListener('input', e => {
    if (e.target.id === 'pflq') { pf.l.q = e.target.value; clearTimeout(pf.l.timer); pf.l.timer = setTimeout(pfListDraw, 120); }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pfltag],[data-pflclear],[data-pfgenie],[data-pfbulk]');
    if (!t || !pf.l.data) return;
    const s = pf.l, d = t.dataset;
    if (d.pfltag !== undefined) s.tag = s.tag === d.pfltag ? '' : d.pfltag;      // a tag on a listing's row sets the Tags filter to it; pressed again, it is let go
    else if (d.pflclear !== undefined) Object.assign(s, { tag: '', type: 'main', genie: '', src: '', pms: '' });
    else if (d.pfgenie !== undefined) { const x = s.data.listings.find(y => y.h === d.pfgenie); if (x) pfGenie([x.h], !x.genie, t); return; }
    else if (d.pfbulk !== undefined) { const on = d.pfbulk === 'on', list = s.data.listings.filter(pfListFit).filter(x => !x.gone && (on ? !x.genie : x.genie && !x.genie.via)).map(x => x.h); pfGenie(list, on, t); return; }
    pfListDraw();
  });

  /* People */
  const pfKindName = k => W(k) || k;
  views.people = async () => {
    document.title = W('People') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get(pfPeopleUrl(0));
    if (r && r.loading) return pfLoading('People', 'people', r);
    if (!r || r.none) return pfNone('People');
    pfPeopleTake(r, false, 0);
    ready = () => { const i = $('pfpq'); if (i) i.value = pf.p.q; };
    return appHead('People') + '<div class="pf"><div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="pfpq" class="field" placeholder="' + Hx('SaySearchByNameEmailOrPhone2ivn', "Search by name, email or phone") + '" aria-label="' + Hx('SaySearchThePeople', "Search the people") + '" autocomplete="off"></div>'
      + '<div id="pfpchips">' + pfPeopleChips() + '</div></div><div id="pfplist">' + pfPeopleList() + '</div></div>';
  };
  const pfPeopleUrl = skip => '/api/people?q=' + encodeURIComponent(pf.p.q) + '&kind=' + encodeURIComponent(pf.p.kind) + '&genie=' + encodeURIComponent(pf.p.genie) + '&source=' + encodeURIComponent(pf.p.source) + '&skip=' + skip;
  const pfPeopleTake = (r, more, skip) => Object.assign(pf.p, { rows: more ? [...pf.p.rows, ...r.rows] : r.rows, total: r.total, more: r.more, kinds: r.kinds, skip, sources: r.sources || [], gn: r.genie || { on: 0, off: 0 }, bulk: r.bulk || { on: 0, off: 0 }, can: !!r.can });
  /* Genie for people (Shervin, 13 December 2026, 7:38 pm): team users, home owners and vendors are switched on or off for
     Genie, one at a time on their row or everyone the search and filters show at once; a guest is on by being one. Under
     the search, a filter by Genie and one by the connection that brought each person in. Each row says what the person is
     tied to: their bookings, the listings they own or stayed at, and those listings' tags. */
  const PFP_GENIE = () => (Object.fromEntries(['auto', 'on', 'off'].map(k => [k, menuSay('PeopleGenieStates', k)])));
  function pfPeopleChips() {
    const s = pf.p, all = s.kinds.reduce((t, k) => t + k.n, 0), chip = (k, label, count) => '<button type="button" class="pfchip" data-pfpkind="' + esc(k) + '" aria-pressed="' + (s.kind === k) + '">' + label + ' <i>' + n(count) + '</i></button>';
    return '<div class="pfchips" role="group" aria-label="' + Hx('SayKindOfPerson', "Kind of person") + '">' + chip('', Hx('SayEveryone', "Everyone"), all) + inOrder('People', s.kinds, k => k.kind).map(k => chip(k.kind, pic(k.kind, PF_KIND[k.kind] || 'user') + esc(pfKindName(k.kind)), k.n)).join('') + '</div>'
      + '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + pfPill('data-pfpsel="genie"', esc(menuSay('PeopleFilters', 'genie')), menuPairs('PeopleGenieStatus', { on: s.gn.on, off: s.gn.off }), s.genie)
      + (s.sources.length > 1 || s.source ? pfPill('data-pfpsel="source"', esc(menuSay('PeopleFilters', 'source')), [['', Hx('SayEveryConnection', "Every connection")], ...s.sources.map(c => [c.handle, esc(c.name), c.n])], s.source) : '')
      + (s.genie || s.source ? '<button type="button" class="pfchip clear" data-pfpclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  const pfFace = (name, pic) => pic ? '<img class="pfface" src="' + esc(pic) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="pfface" aria-hidden="true">' + esc((String(name || '?').trim()[0] || '?').toUpperCase()) + '</span>';
  function pfPeopleList() {
    const s = pf.p;
    if (!s.rows.length) return '<div class="empty"><b>' + (s.q || s.genie || s.source ? Hx('SayNobodyFitsThatSearch', "Nobody fits that search") : Hx('SayNobodyHereYet', "Nobody here yet")) + '</b></div>';
    const says = PFP_GENIE();
    const bulk = s.can && (s.bulk.on || s.bulk.off) ? '<span class="pfpbulk">' + '<button type="button" class="btn small" data-pfpbulk="on"' + (s.bulk.on ? '' : ' disabled') + '>' + pic('GenieUserActivated', 'user-check') + '<span>' + Hx('SayTurnGenieOnFor48ly', "Turn Genie on for {}", n(s.bulk.on)) + '</span></button>'
      + '<button type="button" class="btn small line" data-pfpbulk="off"' + (s.bulk.off ? '' : ' disabled') + '><span>' + Hx('SayTurnGenieOffFor60v7', "Turn Genie off for {}", n(s.bulk.off)) + '</span></button></span>' : '';
    const ties = x => [x.n ? Tx('SayBookings1nhn', "{} bookings", n(x.n)) : '', x.ls ? (x.ls === 1 ? Tx('Say1Listing25u1', "1 listing") : Tx('SayListings8f6b', "{} listings", n(x.ls))) : ''].filter(Boolean).join(' · ');
    const row = x => { const t = ties(x);
      return '<li class="pfpl' + (x.g === 'on' || x.g === 'auto' ? ' on' : '') + '"><button type="button" class="pfp" data-pfperson="' + esc(x.h) + '">' + pfFace(x.name, x.pic)
        + '<span class="pfm"><b>' + esc(x.name || Tx('SayNoName', "No name")) + '</b><small>' + esc(x.sub || x.where || '') + '</small>'
        + (t || x.tags.length ? '<small class="pfties">' + esc(t) + x.tags.map(g => '<span class="pftag">' + esc(g) + '</span>').join('') + '</small>' : '') + '</span>'
        + '<span class="pfkind">' + pic(x.k, PF_KIND[x.k] || 'user') + esc(pfKindName(x.k)) + '</span>' + (x.n ? '<span class="pfnum" title="' + Hx('SayBookings', "Bookings") + '">' + icon('calendar') + n(x.n) + '</span>' : '') + '</button>'
        + (x.g === 'on' || x.g === 'off' ? (s.can ? '<button type="button" class="pfsw" role="switch" aria-checked="' + (x.g === 'on') + '" data-pfpgenie="' + esc(x.h) + '" title="' + esc(says[x.g]) + '" aria-label="' + esc(Tx('SayGenieFor2pwj', "Genie for {}", x.name || x.h) + ': ' + says[x.g]) + '"><i></i><span>' + Hx('SayGenie', "Genie") + '</span></button>' : '<span class="pfgen">' + esc(says[x.g]) + '</span>')
          : x.g === 'auto' ? '<span class="pfgen on" title="' + esc(says.auto) + '">' + icon('check') + Hx('SayGuest', "Guest") + '</span>' : '<span class="pfgen"></span>') + '</li>'; };
    return '<div class="pfbulk"><span>' + Hx('SayPeople4zq0', "{} people", '<b>' + n(s.total) + '</b>') + '</span>' + bulk + '</div><ul class="pfps">' + s.rows.map(row).join('') + '</ul>'
      + (s.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfpmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '');
  }
  async function pfPeopleGenie(body, count, on, busy) {
    if (!count) return;
    if (!on && !(await sure(count === 1 ? Tx('SayTurnGenieOffForThisPerson2brc', "Turn Genie off for this person?") : Tx('SayTurnGenieOffForPeople0amw', "Turn Genie off for {} people?", n(count)), Tx('SayTurnOff', "Turn off"), Tx('SayTheyAreNoLongerEnrolledInGenieUntilItIsTurne78fb', "They are no longer enrolled in Genie until it is turned on again.")))) return;
    if (on && count > 1 && !(await sure(Tx('SayTurnGenieOnForPeople82v2', "Turn Genie on for {} people?", n(count)), Tx('SayTurnOn', "Turn on")))) return;
    if (busy) busy.disabled = true;
    const r = await post('/api/people/genie', { on, confirmed: !on, ...body }).catch(() => null);
    if (!r || !r.ok) { if (busy) busy.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayGenieIsOnFor3oby', "Genie is on for {}", r.changed === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(r.changed))) : Tx('SayGenieIsOffFor7hhn', "Genie is off for {}", r.changed === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(r.changed))));
    if ($('pfplist')) pfPeopleLoad(false);
    return r;
  }
  async function pfPeopleLoad(more) {
    const s = pf.p, seq = ++s.seq, skip = more ? s.skip + 60 : 0, r = await ask(pfPeopleUrl(skip));
    if (seq !== s.seq || !r || !$('pfplist')) return;
    if (r.loading) { setTimeout(() => { if (seq === s.seq) pfPeopleLoad(more); }, 1200); return; }
    pfPeopleTake(r, more, skip);
    const line = $('pfpchips').querySelector('.fline'), left = line ? line.scrollLeft : 0;
    $('pfpchips').innerHTML = pfPeopleChips(); $('pfplist').innerHTML = pfPeopleList();
    const now = $('pfpchips').querySelector('.fline'); if (now) now.scrollLeft = left;
  }
  // one person in a window: what they are, then their bookings, the tasks given to them and the listings they own
  async function pfPersonOpen(h) {
    dialog(Tx('SayOpening961o', "Opening…"), '', '<p class="hint">' + Hx('SayOpeningWhatYourConnectionsHoldOnThisPerson0zfe', "Opening what your connections hold on this person…") + '</p>');
    dlgApp('People');      // its app's window, wherever it was opened from (a search result, another window)
    const r = await ask('/api/people/one?person=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.person) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatPersonCouldNotBeOpened9ztd', "That person could not be opened.")) + '</p>');
    const p = r.person, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>';
    const open = t => !/finish|cancel/i.test(t.state), tasks = r.tasks.slice().sort((a, b) => (open(b) - open(a)) || (open(a) ? String(a.due || '9').localeCompare(String(b.due || '9')) : String(b.due).localeCompare(String(a.due))));
    dialog(p.name || Tx('SayNoName', "No name"), '', pfX() + '<div class="pfwho">' + pfFace(p.name, p.pic) + '<div><span class="pfkind">' + pic(p.k, PF_KIND[p.k] || 'user') + esc(pfKindName(p.k)) + '</span><small class="dim">' + esc(p.src.join(', ')) + '</small></div></div>'
      + '<p class="pfbtns">' + pfEditBtn(p.h) + '</p>'
      // the parts are the ledger's (@PersonSections, menus.js), in the order of its followers; what the person's profile holds stands after the listings
      + menuCells('PersonSections', { genie: p.g ? sec(esc(menuSay('PersonSections', 'genie')), p.g === 'auto' ? '<p class="hint">' + Hx('SayOnAsAGuestEveryGuestOfAGenieListingIsEnrolle715o', "On, as a guest: every guest of a Genie listing is enrolled.") + '</p>'
        : '<p class="pfgline"><button type="button" class="pfsw" role="switch" aria-checked="' + (p.g === 'on') + '" data-pfpgenie="' + esc(p.h) + '" data-in="1"><i></i><span>' + (p.g === 'on' ? Hx('SayOnGenie2rd9', "On Genie") : Hx('SayNotOnGenie31xk', "Not on Genie")) + '</span></button>'
          + (p.g === 'on' && p.gby ? '<small class="dim">' + Hx('SayTurnedOnBy7tcx', "Turned on by @{}", esc(p.gby.handle)) + (p.gat ? ' · ' + esc(ago(p.gat)) : '') + '</small>' : '') + '</p>') : '',
        listings: (r.listings && r.listings.length ? sec(esc(menuSay('PersonSections', 'listings')), '<ul class="pftk">' + r.listings.map(x => '<li><a href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a><small class="dim">' + esc([x.how === 'owns' ? Tx('SayOwnsIt', "Owns it") : Tx('SayStayedThere', "Stayed there"), x.where].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ul>'
        + (r.tags && r.tags.length ? '<p class="pftags">' + r.tags.map(g => '<span class="pftag">' + esc(g) + '</span>').join('') + '</p>' : '')) : '') + pfFields(r.fields),
        bookings: p.k === 'Guests' || r.stays.length || !r.staysReady ? sec(esc(menuSay('PersonSections', 'bookings')), !r.staysReady ? '<p class="hint">' + Hx('SayTheBookingsAreStillBeingOpenedOpenThisPerson1jsr', "The bookings are still being opened. Open this person again in a moment.") + '</p>' : r.stays.length ? '<ul class="pfrs mini">' + r.stays.map(b => pfResRow(b, true)).join('') + '</ul>' : '<p class="hint">' + Hx('SayNoBookings2tr9', "No bookings.") + '</p>') : '',
        tasks: tasks.length || p.k === 'TeamUsers' || p.k === 'Vendors' ? sec(esc(menuSay('PersonSections', 'tasks')), tasks.length ? '<ul class="pftk">' + tasks.map(t => '<li><a href="' + esc(urlOf('tasks') + '?task=' + encodeURIComponent(t.hashtag)) + '">' + esc(t.title || '#' + t.hashtag) + '</a><small class="dim">' + esc([W(t.state), t.due ? pfDay(t.due.slice(0, 10)) : '', t.workspace].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ul>'
        : '<p class="hint">' + Hx('SayNoTaskNamesThemTasksAPMSKeepsShowHereOnceIts8xzl', "No task names them. Tasks a PMS keeps show here once its tasks are brought in.") + '</p>') : '',
        owns: r.owns.length && !(r.listings && r.listings.length) ? sec(esc(menuSay('PersonSections', 'owns')), '<ul class="pftk">' + r.owns.map(x => '<li><a href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a><small class="dim">' + esc(x.where) + '</small></li>').join('') + '</ul>') : '' }));
  }
  const pfFields = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt>' + esc(f.name) + '</dt><dd>' + (f.type === 'url' && /^https:\/\//.test(f.value) ? '<a href="' + esc(f.value) + '" target="_blank" rel="noopener noreferrer">' + esc(f.value.replace(/^https:\/\/(www\.)?/, '').slice(0, 60)) + '</a>' : esc(f.value)) + '</dd>').join('') + '</dl>' : '';
  document.addEventListener('input', e => {
    if (e.target.id === 'pfpq') { pf.p.q = e.target.value; clearTimeout(pf.p.timer); pf.p.timer = setTimeout(() => pfPeopleLoad(false), 220); }
  });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.pfpsel; if (!k) return; pf.p[k] = e.target.value; pfPeopleLoad(false); });
  document.addEventListener('click', async e => {
    const sw = e.target.closest('[data-pfpgenie]'), bulk = e.target.closest('[data-pfpbulk]'), clear = e.target.closest('[data-pfpclear]');
    if (clear) { Object.assign(pf.p, { genie: '', source: '' }); return pfPeopleLoad(false); }
    if (bulk) { const on = bulk.dataset.pfpbulk === 'on'; return pfPeopleGenie({ filter: { q: pf.p.q, kind: pf.p.kind, genie: pf.p.genie, source: pf.p.source } }, on ? pf.p.bulk.on : pf.p.bulk.off, on, bulk); }
    if (sw) { e.preventDefault(); e.stopPropagation(); const on = sw.getAttribute('aria-checked') !== 'true', r = await pfPeopleGenie({ people: [sw.dataset.pfpgenie] }, 1, on, sw);
      if (r && sw.dataset.in) { sw.disabled = false; sw.setAttribute('aria-checked', String(on)); const t = sw.querySelector('span'); if (t) t.textContent = on ? Tx('SayOnGenie2rd9', "On Genie") : Tx('SayNotOnGenie31xk', "Not on Genie"); } return; }
  });
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-pfpkind]'), more = e.target.closest('[data-pfpmore]'), one = e.target.closest('[data-pfperson]');
    if (k) { pf.p.kind = k.dataset.pfpkind; return pfPeopleLoad(false); }
    if (more) { more.disabled = true; return pfPeopleLoad(true); }
    if (one) return pfPersonOpen(one.dataset.pfperson);
  });

