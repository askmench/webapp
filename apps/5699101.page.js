  /* People. Its tabs are the kinds of person (@PeopleTabs, page/start.js), and it opens on the first of them. Each says how many of its kind the search and
     the filters leave, so whoever looks for somebody sees in which of them they are. Before them stands Projects, an app by itself that is drawn here whole
     (views.spaces, apps/5734145.page.js): the same people, by the project they are in. */
  const pfKindName = k => W(k) || k;
  views.people = async () => {
    document.title = W('People') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const long = $('pfplist') && pf.p.kind === partAt('people') ? pf.p.rows.length : 0;      // (drawn again, as once somebody in it was changed, a list that was lengthened stays as long)
    pf.p.kind = partAt('people'); pf.p.seq++; if (pf.p.kind === 'Leads') return plPage();      // (apps/5699101.page.leads.js: they are no records of a PMS)
    const r = await get(pfPeopleUrl(0, long)); if (r && r.none) for (const k of r.kinds) partNums[k.kind] = k.n;
    if (r && r.loading) return pfLoading('People', 'people', r);
    if (!r || r.none) return pfNone('People');
    pfPeopleTake(r, false, Math.max(0, Math.ceil(r.rows.length / 60) * 60 - 60)); return pfPeopleFrame(pfPeopleFilters(), pfPeopleList());
  };
  // what every tab stands in: the search, the line of filters under it, and the list
  function pfPeopleFrame(line, list) {
    ready = () => { const i = $('pfpq'); if (i) i.value = pf.p.q; plFills(); };
    return appHead('People') + '<div class="pf"><div class="pfbarq"><div class="tfind pffind">' + icon('search') + '<input type="search" id="pfpq" class="field" placeholder="' + Hx('SaySearchByNameEmailOrPhone2ivn', "Search by name, email or phone") + '" aria-label="' + Hx('SaySearchThePeople', "Search the people") + '" autocomplete="off"></div>'
      + '<div id="pfpline">' + line + '</div></div><div id="pfplist">' + list + '</div></div>';
  }
  // What narrows a tab stands in its address (page/narrow.js). Whether Genie is on for them is chosen in each tab by itself, and begins as the server said it the first time (`first`)
  const pfpLeads = () => partAt('people') === 'Leads';
  narrows('people', { in: pf.p, redraw: () => pfPeopleLoad(false), keys: { q: {},
    genie: { get: () => pf.p.views[partAt('people')] || '', set: v => { pf.p.views[partAt('people')] = v; }, base: () => pf.p.first[partAt('people')], wide: 'all', when: () => PFP_SWITCHED.includes(partAt('people')), is: v => ['all', 'on', 'off'].includes(v), says: v => menuSay('PeopleFilters', 'genie') + ': ' + menuSay('PeopleGenieStatus', v) },
    source: { when: () => PFP_BROUGHT.includes(partAt('people')) || (!!pf.p.source && !pfpLeads()), says: v => menuSay('PeopleFilters', 'source') + ': ' + ((pf.p.sources.find(c => c.handle === v) || {}).name || v) },
    kind: { get: () => pl.kind, set: v => { pl.kind = v; }, when: pfpLeads, is: v => !!menuEntry('LeadKinds', v), says: v => plKind(v) },
    stage: { get: () => pl.stage, set: v => { pl.stage = v; }, base: 'open', wide: 'all', when: pfpLeads, is: v => !!(menuEntry('LeadsShown', v) || menuEntry('LeadStages', v)), says: v => Tx('SayStage', "Stage") + ': ' + (menuSay('LeadsShown', v) || menuSay('LeadStages', v)) } } });
  const pfPeopleUrl = (skip, upto = 0) => '/api/people?q=' + encodeURIComponent(pf.p.q) + '&kind=' + encodeURIComponent(pf.p.kind) + '&views=' + encodeURIComponent(pfPeopleViews()) + '&source=' + encodeURIComponent(pf.p.source) + '&skip=' + skip + (upto > 60 ? '&upto=' + upto : '');
  const pfPeopleViews = () => Object.entries(pf.p.views).map(([k, v]) => k + ':' + v).join(',');
  // (which of a tab's people are shown is the server's to say the first time; from then on it stays as it was, whatever is switched)
  const pfPeopleTake = (r, more, skip) => { for (const k of r.kinds) partNums[k.kind] = k.n;
    Object.assign(pf.p, { rows: more ? [...pf.p.rows, ...r.rows] : r.rows, total: r.total, more: r.more, skip, sources: r.sources || [], gn: r.genie || { on: 0, off: 0 }, view: r.view || '', bulk: r.bulk || { on: 0, off: 0 }, can: !!r.can }); if (PFP_SWITCHED.includes(pf.p.kind)) { if (!pf.p.views[pf.p.kind]) pf.p.first[pf.p.kind] = r.view || 'all'; pf.p.views[pf.p.kind] = r.view || 'all'; } };
  // how many each tab holds, where Projects is the one that is open and nobody read the people yet (partsDrawn, page/menucount.js), or Leads: asked for past the last of them, so none of them is sent
  async function pfPeopleNums(tries = 0) {
    const r = await ask(pfPeopleUrl(1e6)); if (r && r.loading && tries < 20) { await new Promise(done => setTimeout(done, 1500)); return pfPeopleNums(tries + 1); }
    if (!r) throw new Error('not answered'); for (const k of r.kinds || []) partNums[k.kind] = k.n;
  }
  /* Genie for people: team entities and home owners are switched on or off for Genie, one at a time on their row or
     everyone the search and filters show at once; a guest follows the listing they booked. Under the search, which of them are
     shown (those Genie is on for, to begin with, where there are several: apps/3900176.js peopleFit) and a filter by the connection that brought each person in. Each row says what the person is tied to: their bookings, the listings
     they own or stayed at, and those listings' tags. */
  const PFP_SWITCHED = ['TeamUsers', 'HomeOwners'], PFP_BROUGHT = [...PFP_SWITCHED, 'Guests'];      // (PFP_BROUGHT: whom connections bring in. Anybody else a member adds)
  const PFP_GENIE = () => (Object.fromEntries(['auto', 'on', 'off'].map(k => [k, menuSay('PeopleGenieStates', k)])));
  function pfPeopleFilters() {
    const s = pf.p;
    return '<div class="fline" role="group" aria-label="' + Hx('SayFilters', "Filters") + '">'
      + (PFP_SWITCHED.includes(s.kind) ? '<span class="pfview" role="group" aria-label="' + esc(menuSay('PeopleFilters', 'genie')) + '">' + menuPairs('PeopleGenieStatus', { '': s.gn.on + s.gn.off, on: s.gn.on, off: s.gn.off }).map(([k, name, many]) => '<button type="button" class="pfchip" data-pfpview="' + (k || 'all') + '" aria-pressed="' + (s.view === k) + '">' + name + ' <i>' + n(many) + '</i></button>').join('') + '</span>' : '')
      + ((PFP_BROUGHT.includes(s.kind) && s.sources.length > 1) || s.source ? pfPill('data-pfpsel="source"', esc(menuSay('PeopleFilters', 'source')), [['', Hx('SayEveryConnection', "Every {connection}")], ...s.sources.map(c => [c.handle, esc(c.name), c.n])], s.source) : '')
      + (s.source ? '<button type="button" class="pfchip clear" data-pfpclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '') + '</div>';
  }
  // somebody's photo, the emoji or the icon they stand with, or the first letter of their name
  const pfFace = (name, cover) => /^https:\/\//.test(cover || '') ? '<img class="pfface" src="' + esc(cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="pfface" aria-hidden="true">' + (cover ? coverIcon(cover, 'user') : esc((String(name || '?').trim()[0] || '?').toUpperCase())) + '</span>';
  // whoever may change somebody's entity opens its editor from here: by the pen beside its handle on their row, and in their window. Once it is saved the list is read again, with what is new
  const pfMayEdit = h => given('MayChangeEntities') || (!!ME && low(h) === low(ME.handle));
  const pfPen = h => !pfMayEdit(h) ? '' : '<button type="button" class="pfpen" data-pfedit="' + esc(h) + '" aria-haspopup="dialog" title="' + Hx('SayEdit3e9f', "Edit @{}", esc(h)) + '" aria-label="' + Hx('SayEdit3e9f', "Edit @{}", esc(h)) + '">' + coverIcon(entryOf('entity', 'editEntity').cover, 'pen') + '</button>';
  // the lines of a list in the window: the first of them, and the rest once they are asked for
  const pfLines = (lines, first = 6) => '<ul class="pftk">' + lines.slice(0, first).join('') + '</ul>' + (lines.length > first ? '<details class="pffold"><summary>' + Hx('SayMore4ihj', "{} more", n(lines.length - first)) + '</summary><ul class="pftk">' + lines.slice(first).join('') + '</ul></details>' : '');
  // what a teammate logs in with, for whoever may read it, and the spaces they are in, each with their role
  function pfAccount(a) {
    const lock = '<span class="pflock" title="' + Hx('SayAPrivateValueShownToYouBecauseYouMayReadIt0jjg', "{A private value}, shown to you because you may read it") + '">' + icon('lock') + '</span> ', line = (name, says) => '<dt>' + name + '</dt><dd>' + says + '</dd>';
    return '<dl class="pfdl">' + line(Hx('SayProfile', "{Profile}"), '<a href="/@' + esc(a.h) + '">@' + esc(a.h) + '</a>') + (a.email ? line(Hx('SayEmailAddress', "Email address"), lock + esc(a.email)) : '') + (a.phone ? line(Hx('SayPhoneNumber', "Phone number"), lock + esc(a.phone)) : '')
      + (a.places.length ? line(Hx('SaySpaces', "{Spaces}"), a.places.map(x => '<span class="pfplace">' + esc(x.name) + ' <small class="dim">' + esc(menuSay('TeamRoles', x.role)) + '</small></span>').join('')) : '') + '</dl>';
  }
  // somebody who works with them and has no account yet is given one from Users, in the window of Projects (apps/5734145.page.teammate.js)
  const pfMate = () => pf.p.kind === 'TeamUsers' && given('MayAddTeammates') ? '<button type="button" class="btn small" data-pfmate>' + icon('user-plus') + '<span>' + Hx('SayNewTeammate', "New {teammate}") + '</span></button>' : plTabBtns(pf.p.kind);      // (anybody else is added as who they are already: apps/5699101.page.leads.js)
  function pfPeopleList() {
    const s = pf.p;
    if (!s.rows.length) { const there = s.q || s.source ? menuChoices(TABS.people).filter(e => partNums[e.key] > 0) : [];      // the tabs where somebody fits it
      const none = nothingFits('people', there.length ? '<span class="pfthere">' + Hx('SayFoundInAnotherTab0seq', "Found in another tab:") + there.map(e => '<a data-keep class="btn small line" href="' + partUrl('people', e) + '">' + esc(e.name) + ' <i>' + n(partNums[e.key]) + '</i></a>').join('') + '</span>' : '');
      return none ? none + '<p class="pfmore">' + pfMate() + '</p>' : '<div class="empty"><b>' + Hx('SayNobodyHereYet', "Nobody here yet") + '</b>' + pfMate() + '</div>'; }
    const says = PFP_GENIE();
    const bulk = s.can && (s.bulk.on || s.bulk.off) ? '<span class="pfpbulk">' + '<button type="button" class="btn small" data-pfpbulk="on"' + (s.bulk.on ? '' : ' disabled') + '>' + pic('GenieUserActivated', 'user-check') + '<span>' + Hx('SayTurnGenieOnFor48ly', "Turn {Genie} on for {}", n(s.bulk.on)) + '</span></button>'
      + '<button type="button" class="btn small line" data-pfpbulk="off"' + (s.bulk.off ? '' : ' disabled') + '><span>' + Hx('SayTurnGenieOffFor60v7', "Turn {Genie} off for {}", n(s.bulk.off)) + '</span></button></span>' : '';
    const ties = x => [x.n ? (x.n === 1 ? Tx('Say1Reservation63da', "1 {reservation}") : Tx('SayReservations8a6i', "{} {reservations}", n(x.n))) : '', x.ls ? (x.ls === 1 ? Tx('Say1Listing25u1', "1 {listing}") : Tx('SayListings8f6b', "{} {listings}", n(x.ls))) : ''].filter(Boolean).join(' · ');
    // (a press anywhere on a row opens the person, but for what does something else there: their handle, its pen, and Genie's switch)
    const row = x => { const t = ties(x), sub = esc(x.sub || x.where || '');
      return '<li class="pfpl' + (x.g === 'on' || x.g === 'auto' ? ' on' : '') + '"><div class="pfp">' + pfFace(x.name, x.cover)
        + '<span class="pfm"><b><button type="button" class="pfopen" aria-haspopup="dialog" data-pfperson="' + esc(x.h) + '">' + esc(x.name || Tx('SayNoName', "No name")) + '</button></b><small>' + (x.at ? sub.replace('@' + x.at, h => h + pfPen(x.at)) : sub) + '</small>'
        + (t || x.tags.length ? '<small class="pfties">' + esc(t) + x.tags.map(g => '<span class="pftag">' + esc(g) + '</span>').join('') + '</small>' : '') + '</span>'
        + (x.n ? '<span class="pfnum" title="' + Hx('SayReservations', "{Reservations}") + '">' + icon('calendar') + n(x.n) + '</span>' : '') + '</div>'
        + (x.g === 'on' || x.g === 'off' ? (s.can ? '<button type="button" class="pfsw" role="switch" aria-checked="' + (x.g === 'on') + '" data-pfpgenie="' + esc(x.h) + '" title="' + esc(says[x.g]) + '" aria-label="' + esc(Tx('SayGenieFor2pwj', "{Genie} for {}", x.name || x.h) + ': ' + says[x.g]) + '"><i></i><span>' + Hx('SayGenie', "{Genie}") + '</span></button>' : '<span class="pfgen">' + esc(says[x.g]) + '</span>')
          : x.g === 'auto' ? '<span class="pfgen on" title="' + esc(says.auto) + '">' + icon('check') + Hx('SayGuest', "{Guest}") + '</span>' : '<span class="pfgen"></span>') + '</li>'; };
    return '<div class="pfbulk"><span>' + (s.total === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", '<b>' + n(s.total) + '</b>')) + '</span>' + bulk + pfMate() + '</div><ul class="pfps">' + s.rows.map(row).join('') + '</ul>'
      + (s.more ? '<p class="pfmore"><button type="button" class="btn small line" data-pfpmore>' + Hx('SayShowMore', "Show more") + '</button></p>' : '');
  }
  async function pfPeopleGenie(body, count, on, b) {      // b: what was pressed, the switch of one or the button for all that are shown
    if (!count) return;
    if (!on && !(await sure(count === 1 ? Tx('SayTurnGenieOffForThisPerson2brc', "Turn {Genie} off for this person?") : Tx('SayTurnGenieOffForPeople0amw', "Turn {Genie} off for {} people?", n(count)), Tx('SayTurnOff', "Turn off"), Tx('SayTheyAreNoLongerEnrolledInGenieUntilItIsTurne78fb', "They are no longer enrolled in {Genie} until it is turned on again.")))) return;
    if (on && count > 1 && !(await sure(Tx('SayTurnGenieOnForPeople82v2', "Turn {Genie} on for {} people?", n(count)), Tx('SayTurnOn', "Turn on")))) return;
    const said = k => (on ? Tx('SayGenieIsOnFor3oby', "{Genie} is on for {}", k === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(k))) : Tx('SayGenieIsOffFor7hhn', "{Genie} is off for {}", k === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(k))));
    const c = { stays: true, to: '/api/people/genie', body: { on, confirmed: !on, ...body }, yes: r => { toast(said(r.changed)); if ($('pfplist')) pfPeopleLoad(false); } };
    if (b.getAttribute('role') === 'switch') return void flipTell(b, { ...c, beside: () => { const t = b.dataset.in && b.querySelector('span'); if (t) t.textContent = standsAs(b) ? Tx('SayOnGenie2rd9', "On {Genie}") : Tx('SayNotOnGenie31xk', "Not on {Genie}"); } });
    const all = [...document.querySelectorAll('#pfplist [data-pfpgenie]')].filter(x => standsAs(x) !== on); goneTell(b, { ...c, beside: is => { for (const x of all) standTo(x, is === on); } });
  }
  async function pfPeopleLoad(more) {
    if (pf.p.kind === 'Leads') { if (!more) plOthers(); return plLoad(more); }
    const s = pf.p, seq = ++s.seq, skip = more ? s.skip + 60 : 0, r = await ask(pfPeopleUrl(skip));
    if (seq !== s.seq || !r || !$('pfplist')) return;
    if (r.loading) { setTimeout(() => { if (seq === s.seq) pfPeopleLoad(more); }, 1200); return; }
    pfPeopleTake(r, more, skip);
    const at = $('pfpline'), left = at.firstChild.scrollLeft;
    at.innerHTML = pfPeopleFilters(); at.firstChild.scrollLeft = left; $('pfplist').innerHTML = pfPeopleList(); menuPaint(); plFills();
  }
  // one person in a window: what they are, then their bookings, the tasks given to them and the listings they own
  pfPersonOpen = windowOnce(pfPersonOpen);                  // read before its window opens (page/onewindow.js)
  async function pfPersonOpen(h) {
    const r = await ask('/api/people/one?person=' + encodeURIComponent(h));
    if (!r || !r.ok || !r.person) return dialog(Tx('SayNotFound', "Not found"), '', '<p class="hint">' + esc((r && r.error) || Tx('SayThatPersonCouldNotBeOpened9ztd', "That person could not be opened.")) + '</p>');
    if (r.person.lead) return void setTimeout(() => plOpen(r.person.lead));      // whom a member won: all that is known of them stands in their lead. Its window is read by itself, once this one is done (page/onewindow.js)
    const p = r.person, at = r.account ? r.account.h : p.h, sec = (title, body) => '<section class="pfsec"><h3>' + title + '</h3>' + body + '</section>';
    const open = t => !t.done, tasks = r.tasks.slice().sort((a, b) => (open(b) - open(a)) || (open(a) ? String(a.due || '9').localeCompare(String(b.due || '9')) : String(b.due).localeCompare(String(a.due))));
    dialog(p.name || Tx('SayNoName', "No name"), '', pfX() + '<div class="pfwho">' + pfFace(p.name, p.cover) + '<div><span class="pfkind">' + pic(p.k, PF_KIND[p.k] || 'user') + esc(pfKindName(p.k)) + '</span><small class="dim">' + esc(p.src.join(', ')) + '</small></div></div>'
      + (pfMayEdit(at) ? '<p class="pfbtns">' + pfEditBtn(at) + '</p>' : '')      // (their own entity, where they have an account, and not what a PMS brought in of them)
      // the parts are Mench's (@PersonSections, apps/7748583.js), in the order of its followers; what the person's profile holds stands after the listings
      + menuCells('PersonSections', { account: r.account ? sec(esc(menuSay('PersonSections', 'account')), pfAccount(r.account)) : '', pay: r.account ? '<section class="pfsec" id="prbox" data-prbox="' + esc(r.account.h) + '" hidden></section>' : '', genie: p.g ? sec(esc(menuSay('PersonSections', 'genie')), p.g === 'auto' ? '<p class="hint">' + Hx('SayOnAsAGuestEveryGuestOfAGenieListingIsEnrolle715o', "On, as {a guest}: every {guest} of {a Genie} {listing} is enrolled.") + '</p>'
        : p.g === 'away' ? '<p class="hint">' + Hx('SayOffGenieIsOnForNoListingThisGuestBookedSoItD0p4w', "Off: {Genie} is on for no {listing} this {guest} booked, so it does not write to them.") + '</p>'
        : '<p class="pfgline"><button type="button" class="pfsw" role="switch" aria-checked="' + (p.g === 'on') + '" data-pfpgenie="' + esc(p.h) + '" data-in="1"><i></i><span>' + (p.g === 'on' ? Hx('SayOnGenie2rd9', "On {Genie}") : Hx('SayNotOnGenie31xk', "Not on {Genie}")) + '</span></button>'
          + (p.g === 'on' && p.gby ? '<small class="dim">' + Hx('SayTurnedOnBy7tcx', "Turned on by @{}", esc(p.gby.handle)) + (p.gat ? ' · ' + esc(ago(p.gat)) : '') + '</small>' : '') + '</p>') : '',
        listings: (r.listings && r.listings.length ? sec(esc(menuSay('PersonSections', 'listings')), pfLines(r.listings.map(x => '<li><a href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a><small class="dim">' + esc([x.how === 'owns' ? Tx('SayOwnsIt', "Owns it") : x.how === 'cleans' ? Tx('SayCleansIt', "Cleans it") : Tx('SayStayedThere', "Stayed there"), x.where].filter(Boolean).join(' · ')) + '</small></li>'))
        + (r.tags && r.tags.length ? '<p class="pftags">' + r.tags.map(g => '<span class="pftag">' + esc(g) + '</span>').join('') + '</p>' : '')) : '') + pfFields(r.fields),
        bookings: p.k === 'Guests' || r.stays.length || !r.staysReady ? sec(esc(menuSay('PersonSections', 'bookings')), !r.staysReady ? '<p class="hint">' + Hx('SayTheReservationsAreStillBeingOpenedOpenThisPe6t27', "The {reservations} are still being opened. Open this person again in a moment.") + '</p>' : r.stays.length ? '<ul class="pfrs mini">' + r.stays.map(b => pfResRow(b, true)).join('') + '</ul>' : '<p class="hint">' + Hx('SayNoReservations3iz5', "No {reservations}.") + '</p>') : '',
        tasks: tasks.length || p.k === 'TeamUsers' ? sec(esc(menuSay('PersonSections', 'tasks')), tasks.length ? pfLines(tasks.map(t => '<li><a href="' + esc(appOn('tasks', t.hashtag)) + '">' + esc(t.title || '#' + t.hashtag) + '</a><small class="dim">' + esc([W(t.state), t.due ? pfDay(t.due.slice(0, 10)) : '', t.space].filter(Boolean).join(' · ')) + '</small></li>'))
        : '<p class="hint">' + (p.own ? Hx('SayNoTaskNamesThem3zy0', "No {task} names them.") : Hx('SayNoTaskNamesThemTasksAPMSKeepsShowHereOnceIts8xzl', "No {task} names them. {Tasks} {a PMS} keeps show here once its {tasks} are brought in.")) + '</p>') : '',
        owns: r.owns.length && !(r.listings && r.listings.length) ? sec(esc(menuSay('PersonSections', 'owns')), '<ul class="pftk">' + r.owns.map(x => '<li><a href="/@' + esc(x.h) + '" data-pfone="' + esc(x.h) + '">' + esc(x.t || '@' + x.h) + '</a><small class="dim">' + esc(x.where) + '</small></li>').join('') + '</ul>') : '' }));
    dlgApp('People');      // its app's window, wherever it was opened from (a search result, another window)
    if (r.account) late('prBox', r.account.h);      // what they are paid (apps/7687070.page.person.js)
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'pfpq') { pf.p.q = e.target.value; clearTimeout(pf.p.timer); pf.p.timer = setTimeout(() => pfPeopleLoad(false), 220); }
  });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.pfpsel; if (!k) return; pf.p[k] = e.target.value; pfPeopleLoad(false); });
  document.addEventListener('click', async e => {
    const sw = e.target.closest('[data-pfpgenie]'), bulk = e.target.closest('[data-pfpbulk]'), clear = e.target.closest('[data-pfpclear]'), view = e.target.closest('[data-pfpview]');
    if (view) { pf.p.views[pf.p.kind] = view.dataset.pfpview; return pfPeopleLoad(false); }
    if (clear) { pf.p.source = ''; return pfPeopleLoad(false); }
    if (bulk) { const on = bulk.dataset.pfpbulk === 'on'; return pfPeopleGenie({ filter: { q: pf.p.q, kind: pf.p.kind, views: pfPeopleViews(), source: pf.p.source } }, on ? pf.p.bulk.on : pf.p.bulk.off, on, bulk); }
    if (sw) { e.preventDefault(); e.stopPropagation(); return pfPeopleGenie({ people: [sw.dataset.pfpgenie] }, 1, sw.getAttribute('aria-checked') !== 'true', sw); }
  });
  document.addEventListener('click', e => {
    const more = e.target.closest('[data-pfpmore]'), one = e.target.closest('[data-pfperson]'), mate = e.target.closest('[data-pfmate]');
    if (mate) return void late('newTeammate', { typed: pf.p.rows.length ? '' : pf.p.q, done: () => { if ($('pfplist')) pfPeopleLoad(false); } });
    if (more) { more.disabled = true; return pfPeopleLoad(true); }
    if (one) return pfPersonOpen(one.dataset.pfperson);
  });
  // as a spreadsheet: everybody of the tab that is open who fits what it is narrowed to (page/astable.js)
  asTable.people = () => { const of = k => menuSay('LeadFields', k), part = (x, is) => String(x.sub || '').split(' · ').find(is) || '', mail = s => /^\S+@\S+\.\S+$/.test(s), phone = s => /^\+?[\d\s().-]{7,}$/.test(s), is = partAt('people');
    if (is === 'Leads') return !pl.rows.length ? [] : [{ name: W('Leads'), rows: say => late('everyLine', plUrl, say), cols: [...menuPairs('LeadFields').map(([k]) => [of(k), x => k === 'next' ? { day: x.next } : x[k]]), [W('LeadKinds'), x => plKind(x.kind)], [W('LeadStages'), x => menuSay('LeadStages', x.stage)]] }];
    return !pf.p.rows.length || pf.p.kind !== is ? [] : [{ name: pfKindName(is), rows: say => late('everyLine', pfPeopleUrl, say), cols: [[of('name'), x => x.name], [of('email'), x => part(x, mail)], [of('phone'), x => part(x, phone)], [Tx('SayAboutThem', "About them"), x => String(x.sub || '').split(' · ').filter(s => !mail(s) && !phone(s)).join(' · ')], [of('place'), x => x.where],
      [W('Reservations'), x => x.n], [W('Listings'), x => x.ls], [menuSay('ListingsFilters', 'tag'), x => x.tags], [menuSay('PeopleFilters', 'source'), x => x.src]] }]; };
