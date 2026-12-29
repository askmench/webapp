  /* Apps, the App Store (apps/6287.js): what connects a service to Mench and what shows something of it. Each is an entity, and stands here as a square, with its own picture and name. What Mench knows how to do and
     what runs by itself are intents, and have an app of their own, Skills (apps/7704290.page.js), whose page is made of the same shelf.

     A shelf: one search over everything an app lists, and a tab for each part of it (@AppsTabs, @SkillsTabs), with how many that holds, or, while something is typed, how many of them fit. What is typed holds from
     tab to tab, and back from what was opened. What is an app's own of its shelf it says itself:
       app, menu           its view, and its row of tabs. Its list is read at /api/ and that view (`data`, when it was read, and for whom)
       seen                the parts somebody who is not signed in is shown, and `quiet`, the one with no line over it
       fits, counted       whether something stands in a part (with these words typed), and whether its number counts it
       within, sort        whether something is among what the part is narrowed to, and in which order they stand where nothing is typed
       says, body, bar, over    what is said of a part, what stands under its search, what narrows it and what the search is called, and what else stands over it

     Apps opens on every app. Its other tabs are each function by itself (the agents, which connect a leading AI model, before the other connectors), then the apps that are in use (Active) and, while there are any, those that ask for their member (Needs Attention). A square opens the view it
     is, or the page of its connector here (/apps/@Handle), which the small i of any square leads to: the same facts of each (@AppFacts), and what there is to do with it. */
  const ST = { agent: 'agent', connector: 'pms', view: 'views', skill: 'skills', loop: 'loops' };      // each thing something can do, by the tab of those that do it
  const stCn = part => part === 'pms' || part === 'agent', stLinks = x => x.does.some(d => stCn(ST[d]));      // an agent is a connector too: it is connected, and stands, as they do
  const st = { shelf: null, part: '', q: '', group: '', space: '', listing: '', tag: '', open: new Set(), again: 0 };      // the shelf in front, and what the reader chose in it; open: the intents that stand open on those under them
  const stKey = x => x.tag ? '#' + x.tag : '@' + x.handle, stOn = x => appOn('apps', '@' + x.handle), stName = x => x.name || stKey(x);
  const stOne = d => (d === 'agent' ? Tx('SayAgent', "{Agent}") : d === 'connector' ? Tx('SayConnector', "{Connector}") : d === 'view' ? Tx('SayView', "{View}") : d === 'skill' ? Tx('SaySkill', "{Skill}") : Tx('SayLoop', "{Loop}"));      // what something that does this is called: what its tab is, said of one
  async function stRead(shelf) {
    const r = await get('/api/' + shelf.app), group = new Map((r.groups || []).map(g => [g.handle, g.name])); r.all = r.apps || r.intents || [];
    for (const x of r.all) x.find = low([x.name, x.handle, x.tag, x.about, x.from, group.get(x.group), ...x.does.map(stOne)].filter(Boolean).join(' '));
    Object.assign(shelf, { data: r, at: Date.now(), who: ME ? ME.id : 0 }); if (shelf === stApps) appShelf = new Map(r.all.map(x => [low(x.handle), x])); return r;
  }
  // What stands in a part and fits what is typed, and, `narrowed`, what the part is narrowed to
  const stWords = () => low(st.q).trim().split(/\s+/).filter(Boolean);
  function stOf(part, narrowed = true, shelf = st.shelf) { const words = stWords(), all = shelf.data.all.filter(x => shelf.fits(x, part, words) && words.every(w => x.find.includes(w))); return narrowed ? all.filter(x => shelf.within(x, part)) : all; }
  // In the order they are looked for: where something is typed, what is typed first in the name first (what is not here yet comes after what is found as well and works); else as the shelf has it
  function stSort(list, part, shelf = st.shelf) {
    const words = stWords(), says = x => low(stName(x)), rank = x => says(x).startsWith(words[0]) ? 0 : says(x).split(/[^\p{L}\p{N}]+/u).some(w => w.startsWith(words[0])) ? 1 : words.every(w => says(x).includes(w)) ? 2 : 3;
    return !words.length ? shelf.sort(list, part) : list.map((x, i) => [rank(x) * 2 + (stNotYet(x) ? 1 : 0), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([,, x]) => x);
  }
  const stByName = (a, b) => stName(a).localeCompare(stName(b), undefined, { sensitivity: 'base' });
  const stSec = (title, count, body, { to = '', line = '' } = {}) => '<section class="stsec"><h2 class="sec"><span>' + (to ? '<a href="' + esc(to) + '">' + title + '</a>' : title) + '</span><b>' + n(count) + '</b></h2>' + (line ? '<p class="hint pad">' + line + '</p>' : '') + body + '</section>';
  const stCount = (shelf = st.shelf) => { for (const e of menuChoices(shelf.menu)) partNums[e.key] = stOf(e.key, false, shelf).filter(x => shelf.counted(x, e.key)).length; };
  // What narrows a part, beside its search: a choice of each list, with how many it holds
  const stPick = (what, label, every, opts) => opts.length < 1 ? '' : '<label class="cnpick"><select data-stpick="' + what + '" aria-label="' + label + '"><option value="">' + every + '</option>' + opts.map(([v, name, k]) => '<option value="' + esc(v) + '"' + (v === st[what] ? ' selected' : '') + '>' + esc(name) + (k === undefined ? '' : ' (' + n(k) + ')') + '</option>').join('') + '</select>' + icon('chevron-down') + '</label>';
  function stBar(part) {
    const { picks, say } = st.shelf.bar(part);
    return '<div class="cnbar' + (picks.split('<select').length > 2 ? ' many' : '') + '"><label class="appqin">' + pic('Search', 'search') + '<input id="appq" type="search" placeholder="' + say + '" aria-label="' + say + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label>' + picks + '</div>';
  }
  // What stands under the search. Where something is typed and nothing of the part fits, the tabs in which something would
  function stBody(part) {
    const list = stSort(stOf(part), part); if (!stWords().length || list.length) return st.shelf.body(part, list);
    const else$ = menuChoices(st.shelf.menu).filter(e => e.key !== part && e.key !== 'apps' && partNums[e.key]);
    return '<div class="appnone dim"><p>' + (st.shelf === stApps ? Hx('SayNoAppIsCalledThat381n', "No {app} is called that.") : Hx('SayNothingHereIsCalledThat8u56', "Nothing here is called that.")) + '</p>' + (part === 'apps' ? '' : '<p class="stelse">' + else$.map(e => '<a class="btn small line" data-keep href="' + esc(partUrl(st.shelf.app, e)) + '">' + esc(e.name) + ' <i>' + n(partNums[e.key]) + '</i></a>').join('') + '</p>') + '</div>';
  }
  // The page as it stands, drawn again under its search: what is typed or chosen, or what the shelf holds, changed
  function stDraw() { const at = $('stbody'); if (!at || !st.shelf || !st.shelf.data) return; stCount(); at.innerHTML = stBody(st.part) + stShort(); menuPaint(); }
  const stShort = () => (st.shelf.data.short ? '<p class="hint pad">' + icon('circle-info') + ' ' + Hx('SaySomeOfThisCouldNotBeReadJustNow5rsg', "Some of this could not be read just now.") + ' <button type="button" class="u" data-stagain>' + Hx('SayReadAgain', "Read again") + '</button></p>' : '');
  const stBehind = () => { if (!stApps.data || stApps.who !== (ME ? ME.id : 0)) stRead(stApps).then(() => { stCount(stApps); menuPaint(); }, () => {}); };      // read behind another page of Apps: what its tabs count, and whoever goes on to them finds it here
  const stAnew = async () => { const { shelf } = st, who = shelf.who; await stRead(shelf).catch(() => null); if (st.shelf === shelf && shelf.who === who && $('stbody')) stDraw(); };
  // What the reader had typed, chosen and opened, and how far down they were, goes with the entry of the tab's history they leave: coming back they find it, and arriving anew they do not
  const ST_KEPT = ['q', 'group', 'space', 'listing', 'tag', 'more'], stKeep = () => history.replaceState({ ...history.state, st: { ...Object.fromEntries(ST_KEPT.map(k => [k, st[k]])), open: [...st.open], y: window.scrollY } }, '');
  async function stPage(shelf, part) {
    const tab = menuEntry(shelf.menu, part) || { name: W(APP_VIEWS[shelf.app]), about: '' }, asks = new URLSearchParams(location.search), kept = (history.state || {}).st, within = [shelf.app, ...tabsOf(shelf.app).map(e => e.key)].includes(drawnPage.split('/')[0]);
    document.title = (part === shelf.quiet ? W(APP_VIEWS[shelf.app]) : tab.name) + ' | ' + SITE.name;
    if (!ME && !shelf.seen.includes(part)) return signInFirst();
    if (kept) Object.assign(st, kept, { open: new Set(kept.open) }); else if (!within) Object.assign(st, Object.fromEntries(ST_KEPT.map(k => [k, ''])), { open: new Set() });      // from tab to tab what was typed holds
    const held = !!shelf.data && shelf.who === (ME ? ME.id : 0), old = Date.now() - shelf.at; Object.assign(st, { shelf, part });
    if (!held) await stRead(shelf);
    const its = { extra: '', over: '', under: '', ready: () => {}, ...await shelf.over(part, asks) }; stCount();
    ready = () => {
      const b = $('appq'), d = $('dlg'); if (b) { b.value = st.q; if (!(d && d.open) && document.activeElement === document.body && matchMedia('(hover: hover)').matches) b.focus({ preventScroll: true }); }      // (not on a phone, where its keyboard would cover the page)
      if (kept) window.scrollTo(0, kept.y);
      if (held && old > 5000) stAnew();                      // what was read before is shown at once, and read again behind it
      clearTimeout(st.again); if (shelf.data.loading) st.again = setTimeout(() => { if ($('stbody') && !st.q) stAnew(); }, 5000);      // the listings the skills are for are still being read
      its.ready();
      if (appsOpen) { const want = appShelf.get(low(H(appsOpen))); appsOpen = ''; if (want && want.open) { history.replaceState(null, '', urlOf('apps')); if (want.inputs) appAsk(want); else appEnter(want); } }      // its address had nothing to open on: the page is this one, asking for it
    };
    return appHead(APP_VIEWS[shelf.app], part === shelf.quiet ? '' : '<p class="stsay">' + shelf.says({ ...tab, key: part }) + '</p>' + its.extra) + its.over + stBar(part) + its.under + '<div id="stbody">' + stBody(part) + stShort() + '</div>';
  }
  /* ---------- the shelf of Apps ---------- */
  // The ones everybody is shown: not a hidden one, nor one that is not live yet, which an administrator finds among the views; and leaving is an app for a member only
  const stOpen = x => !x.hidden && (x.status === undefined || x.status === 'live') && (!!ME || low(x.handle) !== low(H('logout')));
  const stStands = x => x.n || x.bad ? 'connected' : !x.works ? 'request' : x.own ? 'signin' : 'ready';      // where a connector stands (@ConnectorStands): connected, spoken to by a connector of its own, signed in to at the app itself, or not here yet
  const stNotYet = x => stLinks(x) && x.does.length === 1 && stStands(x) === 'request';      // nobody has built it yet
  const stInMenu = x => x.does.includes('view') && [...menuApps].some(b => low(H(b)) === low(x.handle));      // a view that stands in the reader's left menu
  const stInUse = x => (x.n || 0) > (x.bad || 0);              // a connector with a connection that works (`bad`: how many ask for their member: a sign-in to finish, a key refused, a reading that failed)
  /* A square: its picture, with how it stands in the corner, its name, and what it does where that is not said already by what it stands under */
  const stPic = x => coverIcon(x.cover, '') || avatar({ cover: x.cover, name: x.name });
  const stMark = x => { const at = (kind, inner, say) => '<span class="appbd ' + kind + '" title="' + say + '" aria-label="' + say + '">' + inner + '</span>';
    return x.bad ? at('no', '!', Hx('SayAConnectionToItNeedsYou', "{A connection} to it needs you")) : x.n ? at('yes', x.n > 1 ? n(x.n) : icon('check'), x.n > 1 ? Hx('SayConnections8lre', "{} {connections}", n(x.n)) : Hx('SayConnected', "Connected")) : x.stand === 'approved' ? at('', icon('clock'), Hx('SayApprovedBeingBuilt1iry', "Approved, being built")) : ''; };
  function stTile(x, part = 'apps') {
    const view = x.does.includes('view') && !stCn(part), to = !view ? stOn(x) : x.href || (x.open ? '/@' + x.handle : ''), asks = view && x.open && (x.inputs || !x.href), say = part === 'apps' || x.does.length > 1 ? x.does.map(stOne).join(' · ') : '';
    const later = stNotYet(x) ? (x.stand === 'approved' ? Tx('SayApprovedBeingBuilt1iry', "Approved, being built") : Tx('SayNotHereYet', "Not here yet")) : '', flags = stApps.data && stApps.data.admin && view ? [x.power ? Tx('SayNeeds6mqw', "Needs {}", x.power) : '', x.scheduled ? Tx('SayRunsOnASchedule', "Runs on a schedule") : ''].filter(Boolean).join(' · ') : '';
    const inside = '<span class="appic">' + stPic(x) + '</span>' + stMark(x) + '<b>' + esc(stName(x)) + '</b>' + (later || say ? '<small>' + esc(later || say) + '</small>' : ''), more = (asks ? ' data-appgo="' + esc(x.handle) + '"' : '') + (flags ? ' title="' + esc(flags) + '"' : '');
    return '<div class="appx' + (later ? ' notyet' : '') + '">' + (to ? '<a class="app" href="' + esc(to) + '" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</a>' : '<div class="app off" tabindex="0" data-glance="' + esc(stKey(x)) + '"' + more + '>' + inside + '</div>')
      + '<a class="appi' + (view ? ' on' : '') + '" href="' + esc(stOn(x)) + '" title="' + Hx('SayAbout6ryy', "About {}", esc(stName(x))) + '" aria-label="' + Hx('SayAbout6ryy', "About {}", esc(stName(x))) + '">' + icon('circle-info') + '</a></div>';
  }
  const stSquares = (list, part) => '<div class="shelf">' + list.map(x => stTile(x, part)).join('') + '</div>';
  const stApps = { app: 'apps', menu: 'AppsTabs', seen: ['apps', 'views'], quiet: 'apps', data: null, at: 0, who: 0,
    // (a connector nobody built yet is off the shelf: it is found by its name, or shown by a press)
    fits: (x, part, words) => (words.length || st.more || !stNotYet(x)) && (stOpen(x) || (part === 'views' && stApps.data.admin && !x.hidden)) && (part === 'apps' || (part === 'active' ? stInUse(x) || stInMenu(x) : part === 'attention' ? !!x.bad : x.does.some(d => ST[d] === part))),
    counted: x => stOpen(x),
    within: (x, part) => part !== 'pms' || !st.group || x.group === st.group,
    sort: (list, part) => { if (!stCn(part)) return list; const at = x => ['connected', 'ready', 'signin', 'request'].indexOf(stStands(x)); return [...list].sort((a, b) => !!b.bad - !!a.bad || at(a) - at(b) || stByName(a, b)); },
    says: e => esc(String(e.about || '').split('\n')[0]),
    bar: part => ({ say: part === 'agent' ? Hx('SaySearchAgents', "Search {agents}") : part === 'pms' ? Hx('SaySearchConnectors', "Search {connectors}") : part === 'views' ? Hx('SaySearchViews', "Search {views}") : Hx('SaySearchAllApps', "Search all {apps}"),
      picks: part !== 'pms' ? '' : stPick('group', Hx('SayShowWhichConnectors', "Show which {connectors}"), Hx('SayAllConnectors44cw', "All {Connectors}"), stApps.data.groups.map(g => [g.handle, g.name, stApps.data.all.filter(x => stOpen(x) && x.group === g.handle && x.does.includes('connector') && (st.more || !stNotYet(x))).length]).filter(o => o[2])) }),
    over: async (part, asks) => {
      if (part === 'apps') return { over: installBox() }; if (part === 'active' || part === 'attention') return { extra: (await late('cnOver', asks)).extra }; if (!stCn(part)) return {};
      const g = part === 'pms' && stApps.data.groups.find(x => low(x.handle) === low(asks.get('group'))); if (g) { st.group = g.handle; history.replaceState(history.state, '', urlOf('pms')); }
      return late('cnOver', asks); },
    body: stShown };
  // What Apps shows under its search: what fits, best first, or each part of the tab under its own title
  function stShown(part, list) {
    const r = stApps.data, tabs = menuChoices('AppsTabs'), whole = (title, of, more) => !of.length ? '' : stSec(title, of.length, stSquares(of, part), more);
    if (stWords().length) return stSquares(list, part);
    if (stCn(part)) { const off = r.all.filter(x => stNotYet(x) && x.does.some(d => ST[d] === part) && (part !== 'pms' || !st.group || x.group === st.group)).length; return menuChoices('ConnectorStands').map(e => whole(esc(e.name), list.filter(x => stStands(x) === e.key), { line: esc(e.about) })).join('') + (!off || st.more ? '' : '<p class="stlater"><span>' + (st.group ? Hx('SayMoreOfTheseAreNotHereYetSearchForOneAndOnePr6xv0', "{} more of these are not here yet. Search for one, and one press asks for it.", n(off)) : Hx('SayNotHereSearchForItByItsNameWhatNobodyHasBuil441e', "Not here? Search for it by its name. What nobody has built yet is one press to ask for.")) + '</span> <button type="button" class="btn small line" data-stmore>' + Hx('SayShowAll3ddl', "Show all {}", n(off)) + '</button></p>') || empty(Tx('SayNotReadyYet', "Not ready yet"), Tx('SayMenchDoesNotHoldThisAppsListsYetTheyAreWritt8lhv', "{Mench} does not hold this app's lists yet. They are written when the server next starts.")); }
    if (part === 'attention') return list.length ? stSquares(list, part) : empty(Tx('SayNothingNeedsYou', "Nothing needs you"), Tx('SayEachConnectionYouMadeWorks2lcf', "Each {connection} you made works."));
    if (part === 'active') return whole(Hx('SayConnected', "Connected"), list.filter(stInUse)) + whole(Hx('SayInYourLeftMenu', "In your {left menu}"), list.filter(x => !stInUse(x))) || empty(Tx('SayNothingInUseYet', "Nothing in use yet"), Tx('SayConnectAnAppOrAddAViewToYourLeftMenuAndItIsH53hj', "Connect {an app}, or add {a view} to your {left menu}, and it is here."));
    const top = list.filter(x => x.featured && stOpen(x)).sort((a, b) => a.featured - b.featured), first = !top.length ? '' : stSec(esc(W('FeaturedApps')), top.length, stSquares(top, 'views'));
    if (part === 'views') {                                  // an administrator sees where each stands: the groups are the ledger's (@AppStoreGroups), each with the first line of its description
      const rest = list.filter(x => !top.includes(x)), hidden = r.all.filter(x => x.hidden).length;
      return (r.admin ? '<p class="hint pad">' + icon('lock') + ' ' + Hx('SayMembersSeeTheLiveViewsOnlyAreHiddenBlockedFr8hgs', "{Members} see the live {views} only. {} are hidden, blocked from {}.", n(hidden), '<a class="u" href="/@' + esc(H('apps')) + '?tab=' + esc(H('Followers')) + '&type=' + r.blocks + '">@' + esc(H('apps')) + '</a>') + '</p>' : '') + first
        + (r.admin ? menuChoices('AppStoreGroups').map(e => whole(esc(e.name), rest.filter(x => x.status === e.key), { line: esc(e.about) })).join('') : whole(Hx('SayMoreViews', "More {views}"), rest));
    }
    // every app: the featured ones, then each function in turn. What does several things stands under the first of them; the apps signed in to at the app itself and those not here yet are in their tab
    const seen = new Set(top);
    return (first + tabs.filter(e => Object.values(ST).includes(e.key)).map(e => { const all = stOf(e.key).filter(stOpen), mine = stSort(all.filter(x => !seen.has(x) && (!stCn(e.key) || !['request', 'signin'].includes(stStands(x)))), e.key); for (const x of mine) seen.add(x);
      return !all.length ? '' : stSec(esc(e.name), all.length, (mine.length ? stSquares(mine, e.key) : '') + (mine.length < all.length && ME ? '<p class="stmore"><a class="btn small line" href="' + esc(partUrl('apps', e)) + '">' + Hx('SaySeeAll1hy0', "See all {}", n(all.length)) + '</a></p>' : ''), { to: ME ? partUrl('apps', e) : '', line: stApps.says(e) }); }).join(''))
      || empty(Tx('SayNoAppsYet', "No {apps} yet"), Tx('SayAppsWillBeListedHereAsTheyOpen1pvy', "{Apps} will be listed here as they open."));
  }
  // (a link to the AI models among the connectors leads to the agents, where they stand)
  const stPart = () => { const part = partAt('apps'), to = part === 'pms' && location.hash === '#aimodels' && menuEntry('AppsTabs', 'agent'); if (to) history.replaceState(history.state, '', partUrl('apps', to)); return to ? 'agent' : part; };
  views.apps = arg => (arg ? stApp(arg) : stPage(stApps, stPart()));
  /* ---------- the page of a connector or a view ---------- */
  const onApp = () => route()[0] === 'apps' && !!route()[1];      // whether the page in front is one: what changes it draws it again
  const stTo = x => x.href || (x.tab ? '/' + low(x.handle) : '');      // where a view opens by itself; one that is a tab of another app has an address too, which leads to its tab
  // Its facts, one after another as the ledger lists them (@AppFacts), each where there is something to say
  function stFacts(r) {
    const x = r.app, ref = (h, name) => '<a href="/@' + esc(h) + '" data-glance="@' + esc(h) + '">' + esc(name) + '</a>', view = x.does.includes('view'), to = view ? stTo(x) || (/^\//.test(x.open || '') ? x.open.replace(/\{\w+\}/g, '…') : '') : stOn(x);
    const said = { does: x.does.map(d => esc(stOne(d))).join(', '), group: r.group ? '<a href="' + esc(x.does.includes('agent') ? partUrl('apps', menuEntry('AppsTabs', 'agent')) : urlOf('pms') + '&group=' + plainly(r.group.handle)) + '">' + esc(r.group.name) + '</a>' : '', address: to ? (view && !stTo(x) ? '<span>' + esc(location.host + to) + '</span>' : '<a href="' + esc(to) + '">' + esc(location.host + to) + '</a>') : '',
      takes: !x.inputs ? '' : x.inputs === 'intent|entity' ? Hx('SayAnIntentOrAnEntity', "{An intent} or {an entity}") : x.inputs === 'intent' ? Hx('SayAnIntent', "{An intent}") : x.inputs === 'entity' ? Hx('SayAnEntity', "{An entity}") : Hx('SayAnIntentAndAnEntity', "{An intent} and {an entity}"),
      who: r.open.kind === 'power' ? Hx('SayWhoeverWasGiven7ay9', "Whoever was given {}", esc(r.open.name)) : r.open.kind === 'members' ? Hx('SayMembers', "{Members}") : Hx('SayEveryone', "Everyone"),
      by: r.by ? ref(r.by.handle, r.by.name) : '', since: r.since ? esc(new Date(r.since).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })) : '', ledger: ref(x.handle, '@' + x.handle) };
    return '<dl class="apxl">' + menuChoices('AppFacts').filter(e => said[e.key]).map(e => '<div><dt>' + esc(e.name) + '</dt><dd>' + said[e.key] + '</dd></div>').join('') + '</dl>';
  }
  async function stApp(arg) {
    const asked = onOf(arg).entity; if (ME && low(asked) === low(H('PMSConnections'))) return late('cnEvery');
    const r = await get('/api/apps/' + plainly('@' + asked)); if (r && r.signin) return signInFirst();
    document.title = W('apps') + ' | ' + SITE.name;
    if (!r || !r.ok) return appHead('apps') + '<div class="empty">' + icon('grid') + '<b>' + Hx('SayThatIsNoAppYouCanOpenHere', "That is no {app} you can open here") + '</b><a class="btn line small" href="/@' + esc(asked) + '">' + Hx('SayOpen3uj6', "Open {}", esc('@' + asked)) + '</a></div>';
    const x = r.app, does = k => x.does.includes(k), go = [], parts = [], start = [], sec = (title, body, count) => body && parts.push('<section class="apxs">' + (title ? '<h2 class="sec"><span>' + title + '</span>' + (count ? '<b>' + n(count) + '</b>' : '') + '</h2>' : '') + body + '</section>');
    if (stLinks(x)) appPage = 'PMSImporter'; document.title = stName(x) + ' | ' + SITE.name;      // (what is done with a connection is written as done in Connectors)
    if (does('view') && (x.href || x.open || x.tab)) { appShelf.set(low(x.handle), x); go.push('<a class="btn" href="' + esc(stTo(x) || '/@' + x.handle) + '"' + (x.open && (x.inputs || !x.href) ? ' data-appgo="' + esc(x.handle) + '"' : '') + '>' + Hx('SayOpen', "Open") + '</a>'); }
    if (stLinks(x)) await late('cnApp', r, go, sec, start);
    if (r.says) sec(Hx('SayWhatItDoes', "What it does"), '<div class="text apxt">' + rich(r.says.text, r.says.known, r.says.files, 'home').html + '</div>');
    if (r.with && r.with.length) sec(Hx('SaySkillsAndLoopsThatUseIt', "{Skills} and {loops} that use it"), await late('skLines', r.with, true), r.with.length);
    sec(Hx('SayDetails', "Details"), stFacts(r));
    ready = () => { for (const f of start) f(); stBehind(); };
    return appHead('apps') + '<article class="apx"><header class="apxh"><span class="appic">' + stPic(x) + '</span><div><h1>' + esc(stName(x)) + '</h1><p class="apxc">' + x.does.map(d => { const e = menuEntry('AppsTabs', ST[d]); return '<a href="' + esc(partUrl('apps', e)) + '">' + coverIcon(e.cover, 'grid') + '<span>' + esc(stOne(d)) + '</span></a>'; }).join('') + '</p></div>'
      + (go.length ? '<p class="apxgo">' + go.join('') + '</p>' : '') + '</header>' + (x.about ? '<div class="apxa">' + rich(x.about, []).html + '</div>' : '') + parts.join('') + '</article>';
  }
  document.addEventListener('input', e => { if (e.target.id === 'appq') { st.q = e.target.value; stDraw(); } });
  document.addEventListener('change', e => { const pick = e.target.closest && e.target.closest('[data-stpick]'); if (!pick) return; st[pick.dataset.stpick] = pick.value; if (pick.dataset.stpick === 'space') { st.listing = ''; const bar = document.querySelector('#main .cnbar'); if (bar) { bar.outerHTML = stBar(st.part); $('appq').value = st.q; } } stDraw(); });
  document.addEventListener('keydown', e => {                // Enter opens the first that fits, Escape empties the box
    if (e.target.id !== 'appq') return;
    if (e.key === 'Enter') { const first = st.q.trim() && document.querySelector('#stbody a.app, #stbody a.stla'); if (first) { e.preventDefault(); first.click(); } }
    else if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = st.q = ''; stDraw(); }
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-stagain]')) stAnew();
    else if (e.target.closest('[data-stmore]')) { st.more = true; stDraw(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('#stbody a')) stKeep(); }, true);
  // a picture that does not load (a maker's icon is fetched from the maker's own address): its first letter stands in, as for an app with no picture
  document.addEventListener('error', e => { const t = e.target, at = t && t.tagName === 'IMG' && t.classList.contains('cvi') ? t.closest('.app, .apxh') : null; if (!at) return; const b = at.querySelector('b, h1'); t.outerHTML = avatar({ cover: '', name: b ? b.textContent : '' }); }, true);
  /* ---------- an app that works on an intent or an entity asks for it first ----------
     The ledger says what each app takes (@AppInputs): an entity, an intent, both, or either. Opening such an app from its square
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.intent ? ain.got.intent.hashtag : '', u = ain.got.entity ? ain.got.entity.handle : '';
    const to = String(x.open).replace('{intent}', plainly(p)).replace('{entity}', plainly(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return treeMap({ name: x.name, cover: x.cover }, p);
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    // the windows that write an intent or an entity are apps: each opens as its window, over the page
    if (to === 'new:intent') return composer();
    if (to === 'new:entity') return newEntity(null);
    if (to.startsWith('edit:@')) return act('editEntity', { k: 'entity', entity: u, own: !!ME && ME.handle.toLowerCase() === u.toLowerCase() });
    if (to.startsWith('edit:')) return composer({ edit: p });
    go(to);
  }
  function appAsk(x) {
    ain = { turn: 0, got: {} };
    const either = x.inputs === 'intent|entity', kinds = either ? ['any'] : [...new Set(x.inputs.split(' '))];
    const label = k => k === 'any' ? Tx('SayAnIntentOrAnEntity', "{An intent} or {an entity}") : k === 'intent' ? Tx('SayAnIntent', "{An intent}") : Tx('SayAnEntity', "{An entity}"), hint = k => k === 'any' ? Tx('SayTypeATitleAHashtagANameOrAnHandle87j5', "Type a title, a #{hashtag}, a name or an @{handle}") : k === 'intent' ? Tx('SayTypeItsTitleOrItsHashtag7pxs', "Type its title or its #{hashtag}") : Tx('SayTypeANameOrAnHandle5p3b', "Type a name or an @{handle}");
    const d = dialog(x.name, coverIcon(x.cover, 'cube'), '<p class="say">' + esc(x.about || '') + '</p>'
      + kinds.map(k => '<div class="ainf" data-aink="' + k + '">' + fl('ain_' + k, label(k), '<input class="field" id="ain_' + k + '" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(hint(k)) + '" data-ainq="' + k + '">')
        + '<div class="ainres" role="listbox" aria-label="' + esc(label(k)) + '"></div></div>').join('')
      + (x.ai ? '<p class="hint">' + Hx('SayYourQuestionOpensAsAReplyToThatIntentWithRef1uso', "Your question opens as {a reply} to that {intent}, with @{} referenced.", esc(x.handle)) + ' <a class="u" href="/@' + esc(x.handle) + '" data-ainprofile>' + Hx('SayConnectOrManage17gi', "Connect or manage @{}", esc(x.handle)) + '</a></p>' : '')
      + dlgEnd(Tx('SayOpen3uj6', "Open {}", x.name)), { appin: x.handle });
    d.querySelector('button[type=submit]').disabled = true;
  }
  const ainRow = (kind, x) => kind === 'entity' ? '<button type="button" role="option" data-ainpick="entity" data-v="' + esc(x.handle) + '" data-n="' + esc(x.name || x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name || x.handle) + '</b><small>@' + esc(x.handle) + '</small></span></button>'
    : '<button type="button" role="option" data-ainpick="intent" data-v="' + esc(x.hashtag) + '" data-n="' + esc(x.title || '#' + x.hashtag) + '"><span class="av sq">#</span><span><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>#' + esc(x.hashtag) + '</small></span></button>';
  document.addEventListener('input', async e => {
    const box = e.target.closest('[data-ainq]'); if (!box) return;
    const wrap = box.closest('.ainf'), res = wrap.querySelector('.ainres'), k = box.dataset.ainq, text = box.value.trim(), mine = ++ain.turn;
    delete ain.got[k === 'any' ? (ain.got.intent ? 'intent' : 'entity') : k]; wrap.classList.remove('has'); ainReady();
    if (text.replace(/^[@#]/, '').length < 2) { res.innerHTML = ''; return; }
    let r = null; try { r = await get('/api/search?q=' + encodeURIComponent(text)); } catch (err) { /* nothing found */ }
    if (mine !== ain.turn || !res.isConnected) return;
    const entities = k === 'intent' ? [] : ((r && r.entities) || []).slice(0, 5), intents = k === 'entity' ? [] : ((r && r.intents) || []).slice(0, 5);
    res.innerHTML = entities.map(u => ainRow('entity', u)).join('') + intents.map(p => ainRow('intent', p)).join('') || '<p class="dim">' + Hx('SayNothingByThatName5h6z', "Nothing by that name.") + '</p>';
  });
  function ainReady() {
    const f = document.querySelector('#dlg form[data-appin]'); if (!f) return;
    const x = appShelf.get(f.dataset.appin.toLowerCase()), need = x.inputs === 'intent|entity' ? [] : [...new Set(x.inputs.split(' '))];
    f.querySelector('button[type=submit]').disabled = x.inputs === 'intent|entity' ? !(ain.got.intent || ain.got.entity) : !need.every(k => ain.got[k]);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-appgo]'), pick = e.target.closest('[data-ainpick]');
    if (t) { const x = appShelf.get(t.dataset.appgo.toLowerCase()); if (x) { e.preventDefault(); e.stopPropagation(); if (x.inputs) appAsk(x); else if (!ME) go(loginFor()); else appEnter(x); } return; }      // (an app that asks for nothing opens at once: a window that writes)
    if (e.target.closest('[data-ainprofile]')) { const d = $('dlg'); if (d) d.close(); return; }
    if (!pick) return;
    e.preventDefault();
    const wrap = pick.closest('.ainf'), box = wrap.querySelector('[data-ainq]'), kind = pick.dataset.ainpick;
    if (wrap.dataset.aink === 'any') { delete ain.got.intent; delete ain.got.entity; }
    ain.got[kind] = kind === 'intent' ? { hashtag: pick.dataset.v } : { handle: pick.dataset.v };
    box.value = (kind === 'intent' ? '#' : '@') + pick.dataset.v; wrap.classList.add('has');
    wrap.querySelector('.ainres').innerHTML = '<p class="ainok">' + icon('check') + ' ' + esc(pick.dataset.n) + '</p>';
    ainReady();
    const next = [...document.querySelectorAll('#dlg .ainf:not(.has) [data-ainq]')][0]; (next || document.querySelector('#dlg button[type=submit]')).focus();
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('#dlg form[data-appin]')) return;
    e.preventDefault();
    const x = appShelf.get(f.dataset.appin.toLowerCase()); if (x && !f.querySelector('button[type=submit]').disabled) appEnter(x);
  });
  /* ---------- The site kept as an app ----------
     The server says what the app is called and shows (sharecard.js, /manifest.webmanifest). A browser that can install it
     says so by an event, kept here until somebody presses Install. An iPhone and an iPad say nothing and do it from their
     Share menu, so there the line says how. It is one line at the top of the Apps page, and there is none where the site
     is open as an app already. */
  let installAsk = null;
  const installLine = () => asAnApp() ? '' : installAsk ? icon('mobile-screen') + '<span>' + Hx('SayKeepOnThisDeviceAsAnApp1wiv', "Keep {} on this device as an app.", esc(SITE.name)) + '</span><button type="button" class="btn" data-install>' + Hx('SayInstall', "Install") + '</button>'
    : onApple() ? icon('mobile-screen') + '<span>' + Mx('SayKeepOnThisDeviceAsAnAppPressShareThenAddToHo5pos', "Keep {} on this device as an app: press <b>Share</b>, then <b>Add to Home Screen</b>.", esc(SITE.name)) + '</span>' : '';
  const installBox = () => '<div class="instl" id="instl"' + (installLine() ? '' : ' hidden') + '>' + installLine() + '</div>';
  const installDraw = () => { const b = $('instl'); if (b) { b.innerHTML = installLine(); b.hidden = !b.innerHTML; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAsk = e; installDraw(); });
  addEventListener('appinstalled', () => { installAsk = null; installDraw(); });
  document.addEventListener('click', async e => { if (!installAsk || !e.target.closest('[data-install]')) return; const ask = installAsk; installAsk = null; try { await ask.prompt(); await ask.userChoice; } catch (x) { /* the browser no longer offers it */ } installDraw(); });
