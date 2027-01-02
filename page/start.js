// https://mench.com/@2738 MENCH
/* Mench web app: reads and writes Mench through the server's API.
   Addresses, as Mench's own @URLStructure lays them down:
              /            the home of the site you are on (@Home)
              /@handle     one entity; ?tab= picks an entry of Mench's entity menu by its handle, as in ?tab=Followers
              /hashtag     one intent; opening it enters discovery mode, where its author's sequence decides what comes next
              /apphandle   an app: an entity Mench lists under @apps, at the address its handle spells, as in /stats,
                           /search, /history. What it opens on stands behind it as Mench calls it, in every app alike: an
                           entity with its @ (/context/@handle), an intent by its hashtag (/documents/hashtag), or both
                           (/tasks/@handle/hashtag). appOn writes such an address and onOf reads it. /history/123 is one
                           interaction, shown whole. An app's address takes precedence over a hashtag of the same name.
   No page has an address of its own making: APP_VIEWS says which entity of Mench each page of this code stands for,
   and the address is that entity's handle, read from Mench each time.
   Every page is an app, the three above too: the home page is @Home, an entity's page is @Profile and an intent's page is @Intent,
   and so are the windows that write an intent or an entity (@New, @Editor, @NewEntity, @EntityEditor). The page tells the
   server which app is in front with everything it asks (appNow), so each interaction written says the app it came through, and
   every arrival at a page or a window is written as a view of its app. */
  'use strict';
  const SITE = window.MENCH_SITE || { name: 'Mench', handle: 'MENCH' };
  let ME = null;                                           // the signed-in member, or null
  /* The back arrow at the top of a page: "It should basically do the same as the browser's back." Every entry this page
     writes in the tab's history says how many of the site's own pages lie behind it (mDepth), whoever writes it, so the
     arrow knows whether going back stays on the site. It used to ask how the visit began (document.referrer), which never
     changes inside the site: after a visit that began from a bookmark, a typed address or another site, the arrow led
     home from every page instead of back. */
  const DEPTH = 'mDepth', depthNow = () => { const s = history.state; return s && typeof s === 'object' ? Number(s[DEPTH]) || 0 : 0; };
  { const push = history.pushState.bind(history), swap = history.replaceState.bind(history), keep = st => st && typeof st === 'object' ? st : {};
    const plain = u => typeof u === 'string' ? u.replace(/%40/g, '@') : u;                                     // an address says @ and never %40, whoever wrote the link that led here
    history.pushState = (st, t, u) => push({ ...keep(st), [DEPTH]: depthNow() + 1 }, t, plain(u));      // one page further in
    history.replaceState = (st, t, u) => swap({ ...keep(st), [DEPTH]: depthNow() }, t, plain(u));       // the same page, under another address
    if (!(history.state && typeof history.state === 'object' && DEPTH in history.state) || /%40/.test(location.href)) swap({ [DEPTH]: 0, ...keep(history.state) }, '', plain(location.href)); }      // the first page of this load (a reload keeps what it had)
  // What things are called. A part of this page that stands for an entity on Mench (an app, a menu entry, a button)
  // shows that entity's own name and cover. They arrive with the page and are read again whenever Mench changes (MENCH_MARK: as it was when the page was sent).
  let LEGEND = window.MENCH_WORDS || { words: {} }; LEGEND.mark = window.MENCH_MARK || '';
  // What an app's own parts alone name comes at the beginning of its code (told in pageparts.js): its words, its menus. What the page knows already stays: it may have read it anew since
  const tell = own => { for (const k of Object.keys(own)) LEGEND[k] = { ...own[k], ...LEGEND[k] }; };
  const word = handle => (LEGEND.words || {})[String(handle).toLowerCase()] || menuNode(handle);      // (an entry of a menu is named by its tree, below)
  // Which of three this window is: 'phone', 'tablet' or 'wide'. The sheet says it, at the widths Mench has for the first two (@WidthOfAPhone, @WidthOfATablet: apps/3898679.sizes.js)
  const screenIs = () => getComputedStyle(document.documentElement).getPropertyValue('--screen').trim(), onPhone = () => screenIs() === 'phone';
  const W = handle => (word(handle) || {}).name || handle;   // the name Mench gives it; its handle when Mench does not have it
  const ofItself = handle => (word(handle) || {}).about || '';      // what it says of itself: the first line of its description. Of a name written out here, since the page is told it of no other
  // A menu of several levels is a tree of entities on Mench (apps/7748583.js). LEGEND.tree holds each tree whole, as Mench
  // has it now. menuKids(key) is what stands under one of its entries, in the order of that entry's followers: [{ k, id,
  // handle, name, cover, about, kids }], where `k` is the handle the entry was born with, in lower case, for an entry this
  // code knows (so the code says what a press on it does, whatever it is called today), and '' for an entity somebody placed
  // there on Mench since. Nothing of a menu is typed here: its names, its icons, its order and what it holds are
  // Mench's.
  let treeFrom = null, treeAt = new Map();                  // the entries of the trees by their `k`, found again when Mench was read again
  // (a menu of one level comes in as few words as say it, apps/7748583.js wire: { h, n, c, s: [[key, name, { c, a, h, s }]], o }; opened here into the same shape)
  const menuOpen = (k, t) => { if (t.kids) return t;
    const entry = ([key, name, m = {}], cover) => { const c = m.c || cover; return { k: '', key, id: 0, handle: m.h || '', name, cover: c, about: m.a || '', kids: (m.s || []).map(x => entry(x, c)) }; };
    return { k, id: 0, handle: t.h, name: t.n, cover: t.c, about: '', kids: (t.s || []).map(e => entry(e, t.c)), off: (t.o || []).map(e => entry(e, t.c)) }; };
  const menuNode = key => {
    if (treeFrom !== LEGEND.tree) { treeFrom = LEGEND.tree; treeAt = new Map(); const walk = n => { if (n.k && !treeAt.has(n.k)) treeAt.set(n.k, n); (n.kids || []).forEach(walk); }; Object.entries(treeFrom || {}).forEach(([k, t]) => walk(menuOpen(k, t))); }
    return treeAt.get(String(key).toLowerCase()) || null;
  };
  const menuKids = key => (menuNode(key) || {}).kids || [];
  const longest = handle => (LEGEND.most || {})[String(handle).toLowerCase()] || '';      // how long what somebody types may be, and what else a page goes by: a number of Mench, by the handle it was born with, written out here since the page is told it of no other. The server goes by the same one, so a field takes no more than is kept
  const decides = longest;      // the same, where a part decides by one: from which rating on a score is good, how many lines stand before a list folds
  // (a page the server of before a deploy sent, read by this script: it was told in another way, so all of it is asked for once, now)
  if (!LEGEND.mark) fetch('/api/legend?menus=1', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(l => { if (l && l.tree && !LEGEND.mark) { LEGEND = l; saidIn(); } }).catch(() => {});
  // The choices of a menu of one level (a row of tabs, the choices of a filter, the orders of a list), in Mench's order:
  // each { key, name, cover, about, handle }. `key` is what this code calls the choice (apps/7748583.js says it once, where the
  // entry is declared), so the code decides by the key and says the name. An entity somebody placed under the menu on
  // Mench since has no key and is left out here: a press on it could mean nothing.
  const menuChoices = list => menuKids(list).filter(e => e.key !== undefined);
  // The same choices as this page's lists take them: [key, name (safe for HTML), what the code adds to it (a count)].
  // `vals`: for a name with a {} in it, what goes there, by key.
  const menuFill = (name, vals) => { let i = 0; return vals ? name.replace(/\{\}/g, () => i < vals.length ? '' + vals[i++] : '') : name; };
  const menuPairs = (list, more = {}, vals = {}) => menuChoices(list).map(e => [e.key, menuFill(esc(e.name), vals[e.key]), more[e.key]]);
  // The name of one choice, as plain text: a state, a kind, a role. One taken out of its list on Mench keeps its name
  // here (menu.off), since something may still be in that state.
  const menuEntry = (list, key) => { const n = menuNode(list); return n ? [...(n.kids || []), ...(n.off || [])].find(x => x.key === String(key)) || null : null; };
  const menuSay = (list, key, ...vals) => { const e = menuEntry(list, key); return e ? menuFill(e.name, vals) : ''; };
  const menuRich = s => esc(s).replace(/&lt;(\/?)(b|i|em|strong|code|kbd|small)&gt;/g, '<$1$2>');      // a name or a description with those few tags kept, safe for HTML
  // The choices as the options of a select; the headings of a table; and one row of it, its cells ({ key: html }) in the
  // order of its headings. Sort the followers of the list and the columns move with it.
  const menuOpts = (list, now = '', vals = {}) => menuPairs(list, {}, vals).map(([k, name]) => '<option value="' + esc(k) + '"' + (String(now) === k ? ' selected' : '') + '>' + name + '</option>').join('');
  const menuHeads = (list, cls = {}, vals = {}) => menuPairs(list, {}, vals).map(([k, name]) => '<th scope="col"' + (cls[k] ? ' class="' + cls[k] + '"' : '') + '>' + name + '</th>').join('');
  const menuCells = (list, cells) => menuChoices(list).map(e => cells[e.key] === undefined ? '' : cells[e.key]).join('');
  const menuHolds = (n, key) => !!n && (n.kids || []).some(k => k.k === String(key).toLowerCase());      // whether an entry holds a list the code knows
  // What the page says in its own words. Every such text is also an entity on Mench, born with the text as its name
  // and listed under @Words (apps/3901966.js; the server writes the entities it finds in this file at its start). The page shows
  // the name Mench gives that entity today, so renaming it there renames it here. {} is where a value goes, {space} where the
  // name of that entity goes. The calls
  // are written by a tool: write the text plainly and run `node tools/words.js --write`. On a merge conflict in this
  // file, keep your own line and run it again.
  //   Tx: a place that takes plain text.   Hx: inside HTML, escaped.   Mx: inside HTML, escaped, with <b>, <i>, <code>… kept.
  // They are plain functions on purpose: a text written before Mench's words are read still gets its own.
  const SAID = new Map();                                    // what has been shown: the handle of a text's entity → what it says now
  function saidAs(handle, text) { let L; try { L = LEGEND; } catch (e) { L = window.MENCH_WORDS; } L = L || {}; const now = (L.said || {})[handle], name = meant(typeof now === 'string' && now ? now : text, L.terms || {}); try { SAID.set(handle, name); } catch (e) { /* before the page has begun */ } return name; }
  // What Mench calls a thing stands in a text in braces, "Nobody else is in this {space}", and is said as its own entity is called
  // today (apps/7780728.js). LEGEND.terms holds the words that are no longer as this code has them: { space: 'project' }.
  function meant(text, now) { return text.indexOf('{') < 0 ? text : text.replace(/\{(@?[A-Za-z][A-Za-z0-9 .'’&+-]*|\[[A-Z][A-Za-z ]*\])\}/g, (all, key, at) => { const w = now[key]; return w === undefined ? key.replace(/^\[|\]$/g, '') : /^[A-Z]/.test(key) && /^[a-z]/.test(w) && /(?:^|[.!?:]\s+)$/.test(text.slice(0, at)) ? w[0].toUpperCase() + w.slice(1) : w; }); }
  function Tx(handle, text) { const a = arguments, name = saidAs(handle, text); let i = 2; return name.indexOf('{}') < 0 ? name : name.replace(/\{\}/g, () => i < a.length ? '' + a[i++] : ''); }
  function saidSafe(s) { return s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
  function Hx(handle, text) { const a = arguments, parts = saidAs(handle, text).split('{}'); let out = saidSafe(parts[0]); for (let k = 1; k < parts.length; k++) out += (k + 1 < a.length ? '' + a[k + 1] : '') + saidSafe(parts[k]); return out; }
  function Mx(handle, text) { const a = arguments, parts = saidAs(handle, text).split('{}'), safe = s => saidSafe(s).replace(/&#60;(\/?)(b|i|em|strong|code|u|kbd|small|mark|sup|sub)&#62;/g, '<$1$2>'); let out = safe(parts[0]); for (let k = 1; k < parts.length; k++) out += (k + 1 < a.length ? '' + a[k + 1] : '') + safe(parts[k]); return out; }
  const H = handle => (word(handle) || {}).handle || handle; // the handle it goes by on Mench today, for an address that names it
  // The pages of this code that are apps, and the entity of Mench each stands for (a key of the legend's words). A page's
  // address is "/" and that entity's handle, as Mench spells it today: rename the handle and the address follows.
  // What this reader was given (rights.js): a key action, by the handle it was born with, and an app that needs a superpower, by its own. What they were given with a yes first is offered to them as well: what they press waits for that yes (apps/10957.asks.js)
  // (mayAll: every one of them, an administrator; asked only for what would let somebody take more than they were given)
  const mayAll = () => !!ME && !!ME.admin, given = action => mayAll() || (!!ME && [...(ME.powers || []), ...(ME.first || [])].includes(action.toLowerCase())), opensTo = app => !app.gated || mayAll() || (!!ME && (ME.opens || []).includes(app.gated));
  const views = {};                                        // every screen, by the name this code calls it: each is written in its app's own part (apps/<id>.page.js)
  const APP_VIEWS = { story: 'Story', asitwas: 'AsItWas', daybyday: 'DayByDay', factcheck: 'FactCheck', join: 'Join', earn: 'Earn', guestlist: 'GuestList', context: 'Context', linkmap: 'LinkMap', chromeext: 'ChromeExtension', loginas: 'LoginAs', superpowers: 'Superpowers', agreements: 'Agreements', invoices: 'PayPalInvoice', drive: 'Drive', forms: 'Forms', presentation: 'presentation', slide: 'slide', discover: 'tree', treemap: 'TreeMap', spaces: 'Workspaces', api: 'API', agents: 'AllAIAgents', testcases: 'TestCases', genietests: 'GenieTests', loops: 'Loops', backgroundview: 'BackgroundView', firststeps: 'FirstSteps', calendar: 'calendar', tasks: 'tasks', operations: 'Operations', inventory: 'Inventory', financials: 'Financials', cashflow: 'CashFlow', pacereport: 'PaceReport', reconciliation: 'Reconciliation', geniehome: 'GenieHome', hostreports: 'HostReports', explore: 'Search', feed: 'feed', stats: 'stats', apps: 'apps', history: 'history', login: 'login', sheet: 'sheet', doc: 'doc', suggest: 'WhoToFollow', messages: 'Messages', atwork: 'AtWork', entitydupes: 'SourceDuplicates', usage: 'AIUsage', pms: 'PMSImporter', allmodels: 'AllModels', fork: 'fork', listings: 'Listings', people: 'People', reservations: 'Reservations', channels: 'Channels', listingchannels: 'ListingChannels', multicalendar: 'MultiCalendar', payroll: 'Payroll', expenses: 'Expenses', customagents: 'CustomAgents', knowledgesources: 'KnowledgeSources', distill: 'Distill', modelarena: 'ModelArena', shareresults: 'ShareResults', contextserver: 'ContextServer', domains: 'Domains', unassign: 'Unassign', skills: 'Skill', genieai: 'GenieAI', geniescorecard: 'GenieScorecard', gueststay: 'YourStay', homecodes: 'HomeCodes', upsells: 'Upsells', guestcare: 'GuestCare', alerts: 'Alerts', access: 'Access', owners: 'Owners', licenses: 'Licenses', today: 'Today', taskmapper: 'TaskMapper', dayplan: 'DayPlan', workload: 'Workload', goals: 'Goals', businessmodel: 'BusinessModel', directrentals: 'DirectRentals', homefile: 'HomeFile', listingstudio: 'ListingStudio', geniebilling: 'GenieBilling', vault: 'Credentials', aichats: 'AIChats', mydata: 'MyData' };
  const PAGES = Object.keys(APP_VIEWS);                    // the apps this page draws itself. The server answers for the next two, and the last are parts of an app whose row of tabs they stand in: none of these has an address of its own
  const PART_VIEWS = { mapping: 'Mapping', listingeditor: 'ListingEditor', listingtags: 'ListingsByTag' }; Object.assign(APP_VIEWS, { logout: 'logout', json: 'JSON' }, PART_VIEWS);
  const appPath = view => '/' + String(H(APP_VIEWS[view])).toLowerCase();
  /* An app that is a tab of another. Which are, and in which order, Mench says: the row of tabs of an app is a menu (LEGEND.tabs.rows, from ROWS in apps/7748583.js), and an app whose entity stands in it is a tab of that
     app. Place another there and it has its tab, take one out and it is an app by itself. It opens at that app's address with its own handle after it (/listings?tab=licenses), and the address it had by itself leads there, with
     whatever it was opened on (route, page/shell.js). Over it stand that app's name and the row of its tabs (appHead).
     An app that is nothing but its tabs, being none of them itself, opens as the first of them (firstOf), which needs no word in its address: /operations is what is to be fixed, /operations/@Crew?tab=payroll the payroll of a space.
     A tab may stand in several rows: Log Expense is in Operations and in Financials, and Payroll in People too. The address says in which one the reader is, and a link keeps them there; from any other page it leads
     into the one their left menu has, else into the first of them, where the address it had by itself leads too.
     One listed under @TabsThatStandAlone is an app by itself as well (ALONE): Calendar holds every date at its own address, and in Tasks the tasks alone. A link to it keeps the reader where they are, in the one or in the other;
     from any other page it leads into the app of its tab where their left menu has that and not the app itself (menuApps, the apps in it: menuDraw, page/shell.js). `overOf` says which app a view stands in here, or ''.
     A tab, a part of the app itself too, goes on opening by a handle it had before (WERE, which the server reads from Mench), so no link that was given to somebody breaks with a rename.
     One under @TabsWhileThereAreAny is there only while it has something to show, which what it counts says: a number, 0 too, or none at all (page/menucount.js). It is always there for whoever has the key action that its link names (WHILE_ANY).
     A choice that is no view is a part of the app itself: a kind of person, in People. The first of these opens at the app's address, wherever it stands in the row (Projects, an app, stands before
     it there), and each other with its handle after it (/people?tab=guests), and `partAt` says which is open. The tabs of Marketplace are all parts of one page, which counts what each holds (WHOLE).

     How an app opens is Mench's to say as well, by the list it stands on (LISTS in apps/6287.js). A page is one column beside the menu. FULL: all that the menu leaves of the window is its own. WIDE: a list with a menu of its own
     beside it. BESIDE: its tabs stand on the line of its name (appHead, page/renderers.js). SHEETS: a sheet, for which the menu folds to its pictures. STAYS: its page stays the page it is, whichever entity or intent it is opened on, since that is another part of its list. CURRENT: it is not read again whenever
     Mench changes (page/current.js), because its own filters and switches do that, or somebody types on it. BARE: no menu stands beside it, for whoever is not signed in or opens it by a link of their own (menuDraw, page/shell.js). */
  const TABS = {}, TAB_OF = {}, ALONE = new Set(), WHOLE = new Set(), WHILE_ANY = new Map(), WERE = new Map(), FULL = new Set(), WIDE = new Set(), BESIDE = new Set(), SHEETS = new Set(), STAYS = new Set(), CURRENT = new Set(), BARE = new Set();      // app → its menu of tabs; tab → the apps it stands in; the tabs that are apps by themselves too; the apps whose tabs are all parts of one page; the tabs there only while they have a number, or are the one open; and a handle of before → the tab that had it
  const viewOf = key => APP_VIEWS[key] ? key : Object.keys(APP_VIEWS).find(v => APP_VIEWS[v].toLowerCase() === String(key).toLowerCase()) || key;      // (an app somebody placed in a row has the handle it was born with for a key)
  const tabsOf = app => menuChoices(TABS[app]).map(e => ({ ...e, key: viewOf(e.key) })).filter(e => e.key === app || WHOLE.has(app) || !TABS[e.key]), partsOf = app => tabsOf(app).filter(e => WHOLE.has(app) || !APP_VIEWS[e.key]);      // a tab that is no view is a part of the app itself; every tab of Marketplace and of Skills is. An app with a row of its own is a tab of none
  // read from what Mench lists, as the page starts and whenever that was read anew
  function tabsIn() {
    const t = LEGEND.tabs || {}, sets = (set, list) => { set.clear(); for (const b of list || []) set.add(viewOf(b)); }; for (const o of [TABS, TAB_OF]) for (const k of Object.keys(o)) delete o[k];
    for (const [app, menu] of Object.entries(t.rows || {})) TABS[viewOf(app)] = menu; sets(ALONE, t.alone); sets(WHOLE, t.whole); sets(FULL, t.full); sets(WIDE, t.wide); sets(BESIDE, t.beside); sets(SHEETS, t.sheets); sets(STAYS, t.stays); sets(CURRENT, t.current); sets(BARE, t.bare); WHILE_ANY.clear(); for (const b of t.any || []) WHILE_ANY.set(viewOf(b), (t.sees || {})[b] || ''); WERE.clear(); for (const [h, b] of Object.entries(t.were || {})) WERE.set(h, viewOf(b));
    for (const app of Object.keys(TABS)) for (const { key } of tabsOf(app)) if (APP_VIEWS[key] && !TABS[key]) (TAB_OF[key] = TAB_OF[key] || []).push(app);
  }
  const firstOf = app => { const all = tabsOf(app); return all.length && all.every(e => APP_VIEWS[e.key] && e.key !== app) ? all[0].key : ''; }, urlOf = view => appOn(view); let menuApps = new Set();
  const standsIn = view => TAB_OF[view] || [];      // the apps a view is a tab of
  const overOf = view => { const here = v => '/' + location.pathname.toLowerCase().split('/')[1] === appPath(v), has = v => menuApps.has(APP_VIEWS[v].toLowerCase()), all = standsIn(view), over = all.find(here) || all.find(has) || all[0];
    return !over || (ALONE.has(view) && !here(over) && (here(view) || has(view) || !has(over))) ? '' : over; };
  /* The address of an app opened on something, made the same way for every app: `on` is '@Handle', a hashtag, or a list of both, and stands behind the app as it is
     called, or, of a tab, behind the app it stands in (a connector, in Marketplace). `more`: what else was chosen, { field: value }, after a ?, the empty ones left out. onOf reads it back, from
     what route (page/shell.js) hands a page */
  const plainly = v => encodeURIComponent(String(v)).replace(/%(40|2F|3A|2C)/g, decodeURIComponent);      // as an address may hold it: @ / : and , stand in one as they are
  const appOn = (view, on, more = {}) => { const over = overOf(view), of = [].concat(on || []).filter(Boolean), tab = !over || firstOf(over) === view || (WHOLE.has(over) && of.length) ? '' : appPath(view).slice(1), fields = Object.entries({ tab, ...more }).filter(([, v]) => v || v === 0).map(([k, v]) => k + '=' + plainly(v)).join('&');
    return appPath(over || view) + of.map(x => '/' + plainly(String(x).replace(/^#/, ''))).join('') + (fields ? '?' + fields : ''); };
  const onOf = arg => { const at = String(arg || '').split('/').filter(Boolean), entity = at.find(x => x[0] === '@') || ''; return { entity: entity.slice(1), intent: at.find(x => x[0] !== '@') || '' }; };
  const partUrl = (view, e) => urlOf(view) + (e.key === partsOf(view)[0].key ? '' : '?tab=' + e.handle.toLowerCase());
  const partAt = view => { const all = partsOf(view), at = (new URLSearchParams(location.search).get('tab') || '').toLowerCase(); return (all.find(e => e.handle.toLowerCase() === at) || all.find(e => e.key === WERE.get(at)) || all[0] || {}).key || ''; };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* An app that has no code of its own: an intent on Mench says what its page shows (apps/7938657.js on the server). It is a view like any other, by the handle its entity was born with, and a tab of the app in whose
     row of tabs that entity stands. They are taken in as the page starts, and again whenever what Mench lists was read anew */
  const SAID_APPS = new Set();
  function saidIn() { for (const { born, law } of LEGEND.saidApps || []) if (!SAID_APPS.has(born)) { SAID_APPS.add(born); APP_VIEWS[born] = born; PAGES.push(born); views[born] = on => late(law ? 'lawApp' : 'saidApp', born, on); } tabsIn(); }      // (law: the law of a place, apps/9347229.page.js, which opens on a place or a city as well)
  saidIn();
  /* The app in front.
     A page is an app: the three whose address is not their app's handle are named here, a view that is a part of an app (PART_VIEWS) is that app, and the rest are in APP_VIEWS, each by the
     handle its entity was born with. A window that writes an intent or an entity is an app too, and while one is open it is the
     one in front (its dialog says which: data-app). The server is told with every request (x-mench-app), and writes it on
     each interaction the request leads to. It is an intent of where a thing was done, and never opens anything. */
  const PAGE_APPS = { home: 'home', entity: 'Profile', intent: 'Post' };      // (an app is found by its handle whatever the case: @Home)
  const onAnIntent = view => /\{intent\}/.test(((LEGEND.appsOnIntent || {})[String(H(APP_VIEWS[view] || '')).toLowerCase()] || {}).to || '');      // an app that opens on an intent, which stands behind its address (/sheet/hashtag)
  let appPage = '';                                         // the app of the page on screen, set as each page starts to load
  const appOf = view => PAGE_APPS[view] || APP_VIEWS[(PART_VIEWS[view] && standsIn(view)[0]) || view] || '';
  const appNow = () => { const open = document.querySelectorAll('dialog[open][data-app]'); for (let i = open.length - 1; i >= 0; i--) if (open[i].dataset.app) return open[i].dataset.app; return appPage; };
  const asked = extra => { const h = { ...extra }, app = appNow(); if (app) h['x-mench-app'] = app; return h; };
  const wroteLast = { at: 0 };                              // when something was written here last
  // What whoever presses sees, in words, for whoever is to say yes to it: what was pressed and in which window or on which line, and what the fields there say. Only somebody who was given something with a yes first sends it along (x-mench-saw)
  const saw = { says: '' }, yesFirst = () => !!ME && (!!ME.first || Object.values(ME.at || {}).some(x => Object.values(x).includes('first')));
  const sawOf = el => {
    const said = t => String(t || '').replace(/\s+/g, ' ').trim(), box = el.closest('dialog, form, article, tr, li, section') || el, over = box.querySelector('h2'), label = x => x.closest('label') || (x.id && box.querySelector('label[for="' + CSS.escape(x.id) + '"]')), ticks = x => x.type === 'checkbox' || x.type === 'radio';
    const fields = [...box.querySelectorAll('input:not([type=hidden]):not([type=password]):not([type=file]), select, textarea')].filter(x => !ticks(x) || x.checked).map(x => { const l = label(x), to = ticks(x) ? '' : said(x.tagName === 'SELECT' ? (x.selectedOptions[0] || {}).text : x.value); return !ticks(x) && !to ? '' : [said(l ? (l.querySelector('span, b') || l).textContent : x.getAttribute('aria-label') || x.placeholder), to].filter(Boolean).join(': '); });
    const rows = box.tagName === 'TR' ? [] : [...box.querySelectorAll('tr')].filter(r => r.cells.length > 1 && r.cells[0].tagName === 'TH').map(r => said(r.cells[0].textContent) + ': ' + said([...r.cells].slice(1).map(c => c.textContent).join(' ')));      // (what a window shows before it does it)
    return [[said(el.getAttribute('aria-label') || el.textContent || el.value).slice(0, 80), said((over || box).textContent).slice(0, 160)].filter((t, i, all) => t && all.indexOf(t) === i).join(' · '), ...fields.filter(Boolean), ...rows].join('\n').slice(0, 600).replace(/[\uD800-\uDBFF]$/, '');
  };
  for (const kind of ['click', 'submit', 'change']) document.addEventListener(kind, e => { const el = (kind === 'submit' && e.submitter) || (e.target.closest && e.target.closest('button, a, [role=button], input, select, textarea')); if (el && yesFirst()) saw.says = sawOf(el); }, true);
  // What the last press was refused for, where there is a way on from it: to what waits for a yes, or to asking for the superpower that is missing. Wherever the refusal is said (toast, sayIn) that stands beside it: [where it leads or what it does, what it is called, its icon]
  const refusal = { says: '' }, wayOn = text => (!text || refusal.says !== text ? null : refusal.waits ? ['/' + refusal.waits, Tx('SayOpenIt', "Open it"), 'clock'] : [() => late('supAsk', refusal.lacks), Tx('SayAskForIt', "Ask for it"), 'lock']);
  // Whatever is written on a page may change a number of the left menu: they are asked for at once (page/menucount.js), but where the answer says that it changed none (STILL, server.js)
  // What is sent has a name of its own. Where no answer came, by a broken connection or an update of the site, the same thing sent again goes by the same name: the server does it once and gives the answer it had (once.js)
  const unheard = new Map();
  const post = async (path, body, how) => {
    const words = JSON.stringify(body || {}), what = path + ' ' + words, sent = unheard.get(what) || { name: [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(36).padStart(2, '0')).join(''), n: 0 };
    sent.n++; unheard.delete(what); unheard.set(what, sent); if (unheard.size > 40) unheard.delete(unheard.keys().next().value);
    const got = await fetch(path, { method: 'POST', headers: asked({ 'content-type': 'application/json', 'x-mench-once': sent.name + '.' + sent.n, ...(yesFirst() ? { 'x-mench-saw': encodeURIComponent((how && how.saw) || saw.says) } : {}) }), body: words, ...how }), r = await got.json(); codeSaid(got); if (r && r.error && (r.lacks || r.waits)) Object.assign(refusal, { says: r.error, lacks: r.lacks, waits: r.waits });
    unheard.delete(what); if (!got.headers.get('x-mench-still')) { wroteLast.at = Date.now(); setTimeout(menuNums); } return r;      // (the numbers of the left menu are asked for once whoever wrote this knows that it was written)
  };
  /* What a member keeps for themselves (apps/5736774.keeps.js) is with them on every device. The page has it at once; the server is told a moment after the last
     change, or as the page is left. `say`: a choice that did not get there is told */
  const keeping = new Map();
  function keepTell(what, how) {
    const k = keeping.get(what); if (!k) return; keeping.delete(what); clearTimeout(k.soon);
    const no = r => { if (k.say) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); };
    post('/api/keep', { what, value: k.value }, how).then(r => { if (!r || !r.ok) no(r); }, () => no());
  }
  function keepSoon(what, value, ms = 1200, say = false) {
    if (!ME) return; ME.kept = { ...(ME.kept || {}), [what]: value }; clearTimeout((keeping.get(what) || {}).soon);
    keeping.set(what, { value, say, soon: setTimeout(() => keepTell(what), ms) });
  }
  addEventListener('pagehide', () => { for (const what of [...keeping.keys()]) keepTell(what, { keepalive: true }); });
  // what this browser alone still keeps of a member, from before it went with them: handed over once, and never to somebody an administrator is signed in as
  const carried = key => { if (!ME || ME.loginAs) return null; const v = stored(key); if (v !== null) store(key, null); return v; };
  // What a person types to look for something is in no address: the host writes every address down with all that follows its ?,
  // a phone number or an email as well. A question that carries typed words (q=, find=, name=, look=) sends all of that in a
  // header instead, which no log keeps; the server puts it back before anything reads the address (server.js, x-asked). The
  // words looked for on a page stand in its address after a #, which no browser sends: #q=beach house (typedTo writes them there,
  // typedAt reads them; page/narrow.js does both for every page with a search box or filters).
  const question = path => { const i = path.indexOf('?'); return i > 0 && /[?&](q|find|name|look)=[^&]/.test(path) ? [path.slice(0, i), { 'x-asked': path.slice(i + 1) }] : [path, {}]; };
  const typedAt = (k = 'q') => { const m = new RegExp('[#&]' + k + '=([^&]*)').exec(location.hash); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }, typedTo = words => words ? '#q=' + plainly(words) : '';
  // An app was loaded: a page arrived at, or a window opened. Written as the member's view of it, each time (View App); what
  // it opened on (an intent, an entity) is a view of that too, once a visit, but not where an administrator is signed in as somebody: they did not open it. A visitor's loads are not written: a view has a viewer.
  const appLoaded = (app, on) => { if (ME && app) post('/api/seen', { ...((!ME.loginAs && on && { ...on, ...(isPin(on) ? { pin: true } : {}) }) || {}), app, load: true }).catch(() => {}); };
  // whether what a page opened on is pinned in the left menu of whoever reads: its number there counts from this opening on (apps/7950527.js)
  const isPin = on => { const bare = x => String(x || '').replace(/^[@#]/, '').toLowerCase(), list = (ME && ME.menu && ME.menu.list) || (typeof SITE === 'object' && SITE && SITE.menu && SITE.menu.list) || []; return list.some(x => x.pin && (on.intent ? x.pin === 'intent' && bare(x.hashtag) === bare(on.intent) : x.pin === 'entity' && bare(x.handle) === bare(on.entity))); };
  let heard = null;                                        // while a view is being read: what the server answered, so two readings can be compared
  // The mark of what each address answered last, as the server gives it with the answer: what a page that waits says it shows (page/current.js, which hears of each that is another)
  const marks = new Map(), marked = (path, r) => { const tag = (r.headers && r.headers.get('etag')) || '', was = marks.get(path); marks.delete(path); marks.set(path, tag); if (marks.size > 60) marks.delete(marks.keys().next().value); if (was !== tag) waitAnew(path); };
  const readText = async path => {                         // ('null': there is no such thing)
    const [to, typed] = question(path), r = await fetch(to, { headers: asked({ accept: 'application/json', ...typed }) });
    if (!r.ok && r.status !== 404) { const no = await r.json().catch(() => ({})); throw Object.assign(new Error(no.error || Tx('SayTheServerDidNotAnswer', "The server did not answer")), { lacks: no.lacks }); }
    const text = r.ok ? await r.text() : 'null'; marked(path, r); codeSaid(r); if (heard) heard.push(path + ' ' + text); return text;
  };
  const get = async path => JSON.parse(await readText(path));
  /* A page that stays open hears of an update of the site and takes it by itself. Every answer of the server names the code it runs (x-mench-code), and the page knows the code it was
     sent with (MENCH_CODE). Once the two have differed for a while, so that the update is live for good and no longer one server of two, the page loads whole at the next step that leaves
     it anyway: a press that goes to another page (go, page/current.js), or coming back to a tab that was left. Never under a window that is open or a field somebody is writing in,
     where what was typed would be lost. A page that is loaded again always gets the newest: it is never kept by a browser, and every file it names has a version in its address. */
  const update = { since: 0, left: 0 }, UPDATED = 60000, AWAY = 30000;
  const codeSaid = r => { const c = r && r.headers && r.headers.get('x-mench-code'); if (!c || !window.MENCH_CODE) return; if (c === window.MENCH_CODE) update.since = 0; else if (!update.since) update.since = Date.now(); };
  const typing = () => { const a = document.activeElement; return !!document.querySelector('dialog[open]') || !!(a && (a.isContentEditable || /^(TEXTAREA|INPUT)$/.test(a.tagName)) && String(a.value || a.textContent || '').trim()); };
  const updateWaits = () => !!update.since && Date.now() - update.since > UPDATED && !typing();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { update.left = Date.now(); return; } if (update.left && Date.now() - update.left > AWAY && updateWaits()) location.reload(); });
  // The address a profile is read at, from the page's own address (views.entity) or from a link's. (soon: without the numbers that take long to count, which the page asks for once it is drawn)
  const entityPath = (handle, sp) => '/api/entity/' + encodeURIComponent(handle) + '?tab=' + encodeURIComponent(sp.get('tab') || '') + (/^(\d+|all)$/.test(sp.get('type') || '') ? '&type=' + sp.get('type') : '') + '&soon=1';
  // A profile asked early: as the pointer comes to rest on a link to one, or a finger touches it, so the page that opens
  // a moment later has its answer already, or has it on the way. Taken once, within ten seconds, for that very address;
  // otherwise the page asks as ever. Never on a connection that asks to save data.
  const early = new Map();
  const earlyGet = (path, app) => fetch(path, { headers: { accept: 'application/json', 'x-mench-app': app } }).then(async r => ({ status: r.status, ok: r.ok, text: await r.text() })).catch(() => null);
  const earlyAsk = (path, app = 'Profile') => {
    if (early.has(path) || (navigator.connection && navigator.connection.saveData)) return;
    if (early.size > 8) early.clear();
    early.set(path, { at: Date.now(), answer: earlyGet(path, app) });
  };
  // the answer asked early, as get() would give it (null: no such entity), or undefined when there is none to take
  const earlyTake = async path => {
    const e = early.get(path); early.delete(path);
    if (!e || Date.now() - e.at > 10000) return undefined;
    const got = await e.answer;
    if (!got || (!got.ok && got.status !== 404)) return undefined;
    if (got.status === 404) { if (heard) heard.push(path + ' 404'); return null; }
    if (heard) heard.push(path + ' ' + got.text);
    return JSON.parse(got.text);
  };
  /* The tree a walk goes through (GET /api/discover) is asked early too, and may wait five minutes for its walk: by the head of the page, where the address opens one (earlyOf in server.js, which asks for the covers of a home page the same way), and by a page whose button
     starts one (walkSoon), with the code that shows it. So the walk is there as the button is pressed. walkTake gives it: null, there is no such tree; undefined, it could not be read. `on`: what the link of a form says it is about, ['@Home', '@Reservation'] */
  const walkAt = (tag, on = []) => '/api/discover/' + encodeURIComponent(String(tag).toLowerCase()) + (on.length ? '?on=' + on.join(',') : ''); if (window.MENCH_WALK) early.set(window.MENCH_WALK.path, { at: Date.now(), answer: window.MENCH_WALK.answer });
  const walkSoon = tag => setTimeout(() => { const path = walkAt(tag), had = early.get(path); if (document.hidden) return; if (had && Date.now() - had.at > 5000) early.delete(path); earlyAsk(path, Tx('SaySlide', "Slide")); bring('slideLook', true).catch(() => { /* it comes as it is asked for */ }); }, 200);
  const walkTake = async (tag, on) => { const path = walkAt(tag, on), e = early.get(path); early.delete(path); const r = (e && Date.now() - e.at < 300000 && await e.answer) || await earlyGet(path, Tx('SaySlide', "Slide")); return !r || (!r.ok && r.status !== 404) ? undefined : r.ok ? JSON.parse(r.text) : null; };
  const earlyOf = a => {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return '';
    let url; try { url = new URL(a.href, location.href); } catch (e) { return ''; }
    if (url.origin !== location.origin) return '';
    let p = ''; try { p = decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, ''); } catch (e) { return ''; }
    return p.startsWith('@') && p.length > 1 && url.pathname + url.search !== location.pathname + location.search ? entityPath(p.slice(1), url.searchParams) : '';
  };
  let earlyWait = 0;
  document.addEventListener('mouseover', e => {
    const a = e.target.closest && e.target.closest('a[href]'), path = earlyOf(a);
    clearTimeout(earlyWait);
    if (path) earlyWait = setTimeout(() => { if (a.matches(':hover')) earlyAsk(path); }, 80);      // resting on it, not passing over it
  });
  document.addEventListener('touchstart', e => { const path = earlyOf(e.target.closest && e.target.closest('a[href]')); if (path) earlyAsk(path); }, { passive: true });
  const ask = async path => { try { const [to, typed] = question(path), r = await fetch(to, { headers: asked({ accept: 'application/json', ...typed }) }), got = r.ok ? await r.json() : null; if (got) marked(path, r); return got; } catch (e) { return null; } };   // a plain question that is never part of a view's reading
  const n = x => Number(x || 0).toLocaleString();

  let ready = null;                                         // what a view wants done once its HTML is on the page
  let live = 0;                                             // the timer of a page that reads itself again; stopped on every navigation
  /* What an app's page asks of the page around it, said by the app as its code comes (page/bring.js), since the shared code names no app's own: `beats`, what a page that reads itself again (live) does each time,
     and at once when it is looked at again; `leaving`, what is done as a page is left or drawn again; `holds`, whether something of the app is in hand now (a menu that is open), so the page is not drawn again under it;
     `backs`, what is closed by the way back; `overs`, what is read again, as soon as something on Mench changed, of a window that stands over the page (`shows`: the addresses it is made of, page/current.js) */
  const beats = new Map(), leaving = [], holds = [], backs = [], overs = [], beat = () => { const again = beats.get(route()[0]); if (again) again(); };
