  /* Listings */
  views.listings = async () => {
    document.title = W('Listings') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/listings');
    if (r && r.loading) return pfLoading('Listings', 'listings', r);
    if (!r || r.none || !r.listings.length) return pfNone('Listings');
    pf.l.data = r;
    // The first time the app is opened: the listings Genie is on for, where there is one; only when it is on for none,
    // the ones it is off for. What the member chooses after that stays as they chose it.
    if (!pf.l.opened) { pf.l.opened = true; pf.l.genie = r.listings.some(x => x.genie) ? 'on' : 'off'; }
    ready = () => { pfListDraw(); const i = $('pflq'); if (i) i.value = pf.l.q; };
    return appHead('Listings', '<span class="pfsum" id="pflsum"></span>') + '<div class="pf"><div class="pfbarq">' + '<div class="tfind pffind">' + icon('search') + '<input type="search" id="pflq" class="field" placeholder="' + Hx('SaySearchByNameCityOrTag1u1v', "Search by name, city or tag") + '" aria-label="' + Hx('SaySearchTheListings', "Search the {listings}") + '" autocomplete="off"></div>'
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
    // active in its PMS, and listed on its channels: the two switches a PMS keeps on a listing. One the PMS did not say counts as
    // off one filter for both: "active-listed", "active-unlisted", "inactive-listed" or "inactive-unlisted" what its PMS has
    // deleted is shown only where it is asked for
    if (s.pms ? s.pms !== pfPms(x) : !!x.gone) return false;
    if (s.tag && !pfListHas(x, s.tag)) return false;
    const q = s.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (q.length) { const hay = [x.t, x.full, x.where, x.ptype, x.parent && x.parent.t, ...x.tags, ...x.ch].join(' ').toLowerCase(); if (!q.every(w => hay.includes(w))) return false; }
    return true;
  }
  /* One line of filters: each is its name with a menu that drops down from it, one choice at a time, and it shows what it
     is set to. Where they do not all fit the line is moved left and right. A filter that narrows anything stands out.
     `options`: [value, words, how many]; `base`: the value that narrows nothing. */
  // where a listing stands with its PMS's two switches, active and listed: one of four. One the PMS did not say counts as off
  const pfPms = x => x.gone ? 'deleted' : (x.active === true ? 'active' : 'inactive') + '-' + (x.listed === true ? 'listed' : 'unlisted');
  function pfListChips() {
    const s = pf.l, all = s.data.listings, by = f => all.filter(f).length, tags = new Map(), held = s.tag; s.tag = '';
    const fit = all.filter(pfListFit); s.tag = held;
    for (const x of fit) for (const t of x.tags) { const k = t.toLowerCase(), had = tags.get(k); if (had) had.n++; else tags.set(k, { name: t, n: 1 }); }
    if (held && !tags.has(held)) tags.set(held, { name: held, n: 0 });      // the tag chosen stays in its menu when the other filters leave it no listing
    const list = [...tags.entries()].sort((a, b) => b[1].n - a[1].n || a[1].name.localeCompare(b[1].name));
    const srcs = [...new Set(all.flatMap(x => x.src))];
    const set = s.tag || s.genie || s.type !== 'main' || s.src || s.pms;
    // five filters on the one line, each narrowing what the others left: the tags, Genie, the kind of unit, the source it came
    // from, and where it stands with its PMS's two switches, active and listed, in one box of their four
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + (list.length ? pfPill('data-pflsel="tag"', esc(menuSay('ListingsFilters', 'tag')), [['', Hx('SayAll', "All")], ...list.map(([k, t]) => [k, esc(t.name), t.n])], s.tag) : '')
      + pfPill('data-pflsel="genie"', esc(menuSay('ListingsFilters', 'genie')), menuPairs('ListingsGenieStatus', { on: by(x => !!x.genie), off: by(x => !x.genie) }), s.genie)
      + pfPill('data-pflsel="type"', esc(menuSay('ListingsFilters', 'type')), menuPairs('ListingsUnitType', { main: by(x => x.type !== 'sub'), single: by(x => x.type === 'single'), multi: by(x => x.type === 'multi'), sub: by(x => x.type === 'sub') }), s.type, 'main')
      + (srcs.length ? pfPill('data-pflsel="src"', esc(menuSay('ListingsFilters', 'src')), [['', Hx('SayAllEntities', "All {entities}")], ...srcs.map(c => [c, esc(c), by(x => x.src.includes(c))])], s.src) : '')
      + pfPill('data-pflsel="pms"', esc(menuSay('ListingsFilters', 'pms')), menuPairs('ListingsInThePMS', { 'active-listed': by(x => pfPms(x) === 'active-listed'), 'active-unlisted': by(x => pfPms(x) === 'active-unlisted'), 'inactive-listed': by(x => pfPms(x) === 'inactive-listed'), 'inactive-unlisted': by(x => pfPms(x) === 'inactive-unlisted'), deleted: by(x => pfPms(x) === 'deleted') }), s.pms)
      + (set ? '<button type="button" class="pfchip clear" data-pflclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  function pfListRow(x) {
    const g = x.genie, via = g && g.via, meta = [x.where, [x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : '', x.guests !== null ? Tx('SayGuests4wwl', "{} {guests}", x.guests) : ''].filter(Boolean).join(' · '), x.price !== null ? Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur)) : ''].filter(Boolean);
    const kind = x.type === 'multi' ? '<span class="pfkind">' + icon('building') + Hx('SayMultiUnitUnits7ohd', "{Multi-unit} · {} units", n(x.units)) + '</span>' : x.type === 'sub' && x.parent ? '<span class="pfkind">' + icon('door-open') + Hx('SayUnitOf2cb5', "Unit of {}", esc(x.parent.t)) + '</span>' : '';
    const pms = x.gone ? '<span class="pfdot off">' + esc(pfGone(x.gone)) + '</span>' : (x.active === false ? '<span class="pfdot off">' + Hx('SayInactiveInThePMS6syx', "Inactive in the {PMS}") + '</span>' : '') + (x.listed === false ? '<span class="pfdot off">' + Hx('SayUnlisted', "Unlisted") + '</span>' : '');
    const say = g ? (via ? Tx('SayGenieIsOnThroughItsMultiUnit5u7w', "{Genie} is on through its {multi-unit}") : Tx('SayGenieIsOn22zq', "{Genie} is on{}", g.by ? Tx('SayTurnedOnBy79af', ", turned on by @{}", g.by.handle) : '')) : Tx('SayGenieIsOff', "{Genie} is off");
    return '<li class="pfl' + (g ? ' on' : '') + '" data-pfone="' + esc(x.h) + '">' + pfPic(x.pic, 'pfpic')
      + '<div class="pfm"><a class="pft" href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a>' + (x.full ? '<small class="pffull">' + esc(x.full) + '</small>' : '')
      + '<p class="pfmeta">' + meta.map(m => '<span>' + esc(m) + '</span>').join('') + kind + pms + '</p>'
      + (x.tags.length || x.ch.length ? '<p class="pftags">' + x.ch.map(c => '<span class="pfch">' + esc(c) + '</span>').join('') + x.tags.map(t => '<button type="button" class="pftag" data-pfltag="' + esc(t.toLowerCase()) + '" aria-pressed="' + (pf.l.tag === t.toLowerCase()) + '">' + esc(t) + '</button>').join('') + '</p>' : '') + '</div>'
      + (x.gone ? '' : '<button type="button" class="pfsw" role="switch" aria-checked="' + !!g + '" data-pfgenie="' + esc(x.h) + '"' + (via || !pf.l.data.can ? ' disabled' : '') + ' title="' + esc(say) + '" aria-label="' + esc(Tx('SayGenieFor2pwj', "{Genie} for {}", x.t || x.h) + ': ' + say) + '"><i></i><span>' + Hx('SayGenie', "{Genie}") + '</span></button>') + '</li>';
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
    if ($('pflsum')) $('pflsum').innerHTML = Hx('SayGenieOnOf9per', "{Genie} on {} of {}", '<b>' + n(live) + '</b>', n(all.length));
    $('pflist').innerHTML = '<div class="pfbulk"><span>' + Hx('SayListingsShown9mv1', "{} {listings} shown", '<b>' + n(shown.length) + '</b>') + (shown.length ? ' · ' + Hx('SayGenieOnFor51zq', "{Genie} on for {}", n(shown.length - off)) : '') + '</span>'
      + (shown.length && s.data.can ? '<button type="button" class="btn small" data-pfbulk="on"' + (off ? '' : ' disabled') + '>' + icon('wand-magic-sparkles') + '<span>' + Hx('SayTurnGenieOnFor48ly', "Turn {Genie} on for {}", n(off)) + '</span></button>'
        + '<button type="button" class="btn small line" data-pfbulk="off"' + (on ? '' : ' disabled') + '><span>' + Hx('SayTurnGenieOffFor60v7', "Turn {Genie} off for {}", n(on)) + '</span></button>' : '') + '</div>'
      + (shown.length ? '<ul class="pfls">' + shown.map(pfListRow).join('') + '</ul>' : '<div class="empty"><b>' + Hx('SayNoListingFitsTheseFilters', "No {listing} fits these filters") + '</b></div>');
  }
  async function pfGenie(handles, on, busy) {
    if (!handles.length) return;
    if (!on && !(await sure(handles.length === 1 ? Tx('SayTurnGenieOffForThisListing3x4j', "Turn {Genie} off for this {listing}?") : Tx('SayTurnGenieOffForListings8o67', "Turn {Genie} off for {} {listings}?", n(handles.length)), Tx('SayTurnOff', "Turn off"), Tx('SayGenieStopsWorkingOnUntilItIsTurnedOnAgain6ath', "{Genie} stops working on {} until it is turned on again.", handles.length === 1 ? Tx('SayIt0208', "it") : Tx('SayThem5n8j', "them"))))) return;
    if (on && handles.length > 1 && !(await sure(Tx('SayTurnGenieOnForListings40vn', "Turn {Genie} on for {} {listings}?", n(handles.length)), Tx('SayTurnOn', "Turn on")))) return;
    if (busy) busy.disabled = true;
    const r = await post('/api/listings/genie', { on, listings: handles, confirmed: !on }).catch(() => null);
    if (!r || !r.ok) { if (busy) busy.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayGenieIsOnFor3oby', "{Genie} is on for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 {listing}") : Tx('SayListings8f6b', "{} {listings}", n(r.changed))) : Tx('SayGenieIsOffFor7hhn', "{Genie} is off for {}", r.changed === 1 ? Tx('Say1Listing25u1', "1 {listing}") : Tx('SayListings8f6b', "{} {listings}", n(r.changed))));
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
  pfListingOpen = windowOnce(pfListingOpen);                // read before its window opens (page/onewindow.js)
  async function pfListingOpen(h) {
    let r = await ask('/api/listings/one?listing=' + encodeURIComponent(h));
    for (let turn = 0; r && r.loading && turn < 40; turn++) { await new Promise(go => setTimeout(go, 1500)); r = await ask('/api/listings/one?listing=' + encodeURIComponent(h)); }      // the server is still reading them all
    if (!r || !r.ok || !r.listing) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatListingCouldNotBeOpened4pow', "That {listing} could not be opened.")) + '</p>');
    const pfAgo$ = t => { const a = ago(t); return a === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", a); };
    const act = (on, name, says) => '<li><span class="pfon' + (on ? ' on' : '') + '">' + icon(on ? 'circle-check' : 'circle-xmark') + '</span><b>' + name + '</b><span>' + says + '</span></li>';
    const x = r.listing, g = x.genie, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>', yn = v => v === true || v === false ? esc(menuSay('YesOrNo', v ? 'yes' : 'no')) : '–';
    const rows = menuPairs('ListingFacts', { where: esc(x.where), kind: x.type === 'multi' ? Hx('SayMultiUnitUnits7ohd', "{Multi-unit} · {} units", n(x.units)) : x.type === 'sub' && x.parent ? Hx('SayUnitOf2cb5', "Unit of {}", '<button type="button" class="pflink" data-pfone="' + esc(x.parent.h) + '">' + esc(x.parent.t) + '</button>') : esc(x.ptype), active: yn(x.active), listed: yn(x.listed), genie: g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its {multi-unit}") : Hx('SayOn', "On")) : Hx('SayOff', "Off"), sleeps: [x.guests !== null ? Tx('SayGuests4wwl', "{} {guests}", x.guests) : '', x.beds !== null ? Tx('SayBd3l67', "{} bd", x.beds) : '', x.baths !== null ? Tx('SayBa0gvp', "{} ba", x.baths) : ''].filter(Boolean).map(esc).join(' · '), price: x.price !== null ? esc(Tx('SayANight0z88', "{} a night", pfMoney(x.price, x.cur))) : '', channels: esc(x.ch.join(', ')), tags: esc(x.tags.join(', ')), source: esc(x.src.join(', ')) }).map(k => [k[1], k[2]]).filter(k => k[1]);
    dialog(x.t || '@' + x.h, '', pfX() + '<div class="pfwho">' + pfPic(x.pic, 'pfpic') + '<div>' + (x.full ? '<b>' + esc(x.full) + '</b>' : '') + '<small class="dim">@' + esc(x.h) + '</small></div></div>'
      + (x.gone ? '<p class="hint">' + icon('trash') + '<b>' + esc(pfGone(x.gone)) + '</b> ' + '<span>' + Hx('SayItKeepsEverythingItHeldAndIsLeftOutOfEveryLi991d', "It keeps everything it held, and is left out of every list.") + '</span></p>' : '')
      + '<p class="pfbtns"><a class="btn small" href="/@' + esc(x.h) + '">' + icon('arrow-up-right-from-square') + '<span>' + Hx('SayOpenTheListingsEntity3mc6', "Open the {listing}'s {entity}") + '</span></a>' + pfEditBtn(x.h)
      + '<button type="button" class="btn small line" data-pfonebook="' + esc(x.h) + '" data-name="' + esc(x.t) + '">' + icon('calendar') + '<span>' + Hx('SayItsReservations', "Its {reservations}") + '</span></button></p>'
      + '<dl class="pfdl">' + rows.map(k => '<dt>' + k[0] + '</dt><dd>' + k[1] + '</dd>').join('') + '</dl>'
      + sec(Hx('SayActivatedOn', "Activated on"), '<ul class="pfact">' + act(!!g, Hx('SayGenie', "{Genie}"), g ? (g.via ? Hx('SayOnThroughItsMultiUnit17g9', "On, through its {multi-unit}") : Hx('SayOn', "On")) + (g.by ? ' · ' + esc(g.by.name) : '') + (g.at ? ' · ' + esc(pfAgo$(g.at)) : '') : Hx('SayOff', "Off"))
        + (r.activated || []).map(c => act(c.on, esc(c.name) + (c.app && c.app !== c.name ? ' <small class="dim">' + esc(c.app) + '</small>' : ''),
          !c.has ? Hx('SayThisListingIsNotOnIt', "This {listing} is not on it") : [c.sync !== null ? (c.sync ? Hx('SaySendingPrices', "Sending prices") : Hx('SayNotSendingPrices', "Not sending prices")) : '', c.active !== null ? (c.active ? Hx('SayActive', "Active") : Hx('SayInactive', "Inactive")) : '', c.listed !== null ? (c.listed ? Hx('SayListed', "Listed") : Hx('SayNotListed', "Not listed")) : '',
            c.sync === null && c.active === null ? Hx('SayOnIt', "On it") : '', c.at ? Hx('SayRecorded5lwn', "recorded {}", esc(pfAgo$(c.at))) : ''].filter(Boolean).join(' · '))).join('') + '</ul>')
      + (r.units.length ? sec(Hx('SayItsUnits', "Its units"), '<ul class="pftk">' + r.units.map(u => '<li><button type="button" class="pflink" data-pfone="' + esc(u.h) + '">' + esc(u.t || '@' + u.h) + '</button><small class="dim">' + (u.active === false ? Hx('SayInactiveInThePMS6syx', "Inactive in the {PMS}") : '') + '</small></li>').join('') + '</ul>') : '')
      + (r.fields.length ? sec(Hx('SayEverythingItsProfileHolds', "Everything its {profile} holds"), pfFields(r.fields)) : ''));
    dlgApp('Listings');      // its app's window, wherever it was opened from (a search result, another window)
  }
  document.addEventListener('click', e => {                    // before the page's own links: a listing named anywhere opens its window
    const one = e.target.closest('[data-pfone]'), book = e.target.closest('[data-pfonebook]');
    if (book) { e.preventDefault(); e.stopPropagation(); Object.assign(pf.r, { view: 'list', q: '', sort: '', f: { listing: { h: book.dataset.pfonebook, name: book.dataset.name || '' } }, keep: true }); const d = book.closest('dialog'); if (d && d.close) d.close(); if (route()[0] === 'reservations') { pf.r.keep = false; return pfResRedraw(); } return go(urlOf('reservations')); }
    if (!one || e.metaKey || e.ctrlKey || (one.matches('li') && e.target.closest('button, a:not([data-pfone]), input, select'))) return;
    e.preventDefault(); e.stopPropagation(); pfListingOpen(one.dataset.pfone);
  }, true);
