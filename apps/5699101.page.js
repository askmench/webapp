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
