// App 6287 on mench.com: Marketplace (@Marketplace, born @apps), with the skills and the loops (apps/7704290.js, apps/3904406.run.js).
/* What Mench can do is said by one link (`does`), and one thing may do several:

     connector   it connects a service outside Mench: an entity Mench lists in one of the groups under @ConnectorGroups, which are its categories (apps/3900164.js). The AI agents, which answer and act for their member, are
                 one of those (apps/3467947.js)
     view        an app: it shows something of Mench: an entity Mench lists under @apps, that this code draws, with what it says of itself there and how it stands
     skill       it is something Mench knows how to do: an intent that references @Skill (apps/7704290.js)
     loop        a kind of skill, which does its work again and again, by itself: an intent that references @Loops (apps/3904406.run.js)
     agent       it does a kind of work for whoever asks it, with the connectors, the views and the skills its own intents name: an entity in one of the groups under @AgentGroups, or one a member made for themselves (apps/7694826.js)

   In this code a connector, a view and an agent are all called apps; a reader is told that a view is one. An app is an entity (`handle`), which has a picture, a name and a page here that says the same facts of each: `store` lists them for one reader, with how many skills each has
   (`skills`) and which category it stands in (`group`), and `one` says all there is to say of one. A skill and a loop are intents (`tag`): shown as intents are, by their title and what they say, with those they lead to, each
   opening on its own page, where it is read and changed. `known` lists those of the reader's spaces and those Mench works by, and `skillsOf` some of the skills of the apps, of which there may be a hundred thousand.
   What Mench is, in full: https://mench.com/about */
'use strict';
const mench = require('../interactions');
const born = require('../born'), listOrder = require('../listorder'), pub = require('../publish'), { made, forget } = require('../memory'), { whoHad } = require('./31912.refnames');
const { MENTION, NEXT, FOLLOW, BLOCK, ENTITY, SEEN_APP } = require('../ids'), LATELY = require('../numbers')({ days: 'DaysAViewIsInUse' });
const { INPUTS_NOTHING, INPUTS_ENTITY, INPUTS_INTENT, INPUTS_TWO_INTENTS, INPUTS_BOTH, INPUTS_EITHER } = require('../ids');
const Sx = require('../say');
const { opens, shutApp, may, mayAll } = require('../rights'), { MENUS, KEYS, ROWS, WHOLE } = require('./7748583');
const { for$, isRef, leftOut } = require('../listed'), code = require('./6287.code'), pageparts = require('../pageparts'), fits = require('./12761238');

module.exports = ({ APPS_HOME, EMAIL, PHONE, ai, q, parts = null, said = null, shuts = async () => new Set() }) => {      // parts: what the other functions of an app are read from; said: the apps whose page is said on Mench (apps/7938657.js); shuts: the apps with nothing for whoever is not signed in (server.js)
  // An app that is hidden from everybody but an administrator is blocked from @apps, as whatever a list leaves out is: `u` names the app
  const HIDDEN = `EXISTS (SELECT 1 FROM mench.active_links x WHERE ${leftOut('x', APPS_HOME)} AND x.entity_out = u.id)`;
  // What an app asks for when it opens: the lists under @AppInputs, each an entity on Mench. An app under one of them is
  // opened with that: one entity, one intent, two intents, an intent and an entity, or either an intent or an entity.
  const INPUTS = { [INPUTS_NOTHING]: '', [INPUTS_ENTITY]: 'entity', [INPUTS_INTENT]: 'intent', [INPUTS_TWO_INTENTS]: 'intent intent', [INPUTS_BOTH]: 'intent entity', [INPUTS_EITHER]: 'intent|entity' };
  // An app that was given an intent or an entity has it behind its own address, called as Mench calls it: /app/Hashtag, /app/@Handle. One form for
  // every app; the page writes and reads the same (page/start.js, appOn and onOf).
  const ON = { intent: b => '/' + b + '/{intent}', entity: b => '/' + b + '/@{entity}' };
  // Which apps take one, and where the ones open that have no address of their own. {Followers} and {Followings} are the entries of a profile's menu, by the handles
  // Mench gives them. Tasks opens a task in its window over the list. Domains asks for nothing: an intent that names it leads to the maker of a site
  const APP_OPEN = { ...Object.fromEntries(['forms', 'presentation', 'slide', 'tree', 'doc', 'json', 'sheet', 'tasks', 'domains'].map(b => [b, ON.intent(b)])), treemap: 'map:{intent}', up: '/@{entity}?tab={Followings}', community: '/@{entity}?tab={Followers}',
    // every view is an app: an intent's page and an entity's page open on what they are given, and the windows that write an intent or an
    // entity open as windows (new: and edit:, see appEnter in the page's code)
    post: '/{intent}', profile: '/@{entity}', newidea: 'new:intent', newsource: 'new:entity', ideaeditor: 'edit:{intent}', sourceeditor: 'edit:@{entity}' };
  /* The apps that are tabs of another, under the apps they stand in: whatever stands in the row of tabs of an app on Mench (ROWS, apps/7748583.js). The first of them stands for a tab in Marketplace and in every menu, and the
     address a tab had by itself leads to it (what a tab of Marketplace is opened on is no tab: a connector's page there, or the intent's own). One under @TabsThatStandAlone (Calendar) is an app of its own here all the same.
     `stand` is what Mench said of them last (lookApps); before it was asked, the rows as this code names their choices */
  const sayings = () => (said ? said.now() : new Map());
  const tabOf = (app, k) => { const key = (KEYS[ROWS[app].toLowerCase()] || {})[k], b = !key || SCREENS.has(k) ? k : key.toLowerCase(); return (WHOLE.includes(app) && !key) || ROWS[b] ? '' : b; };      // the app a choice of a row opens, by the handle it was born with: '' for the app of the row itself
  const tabsOf = rows => { const out = new Map(); for (const [app, all] of rows) for (const b of all.map(k => tabOf(app, k)).filter(Boolean)) out.set(b, [...(out.get(b) || []), app]); return out; };
  // an address of this code's as the site has it now: an app's page is at the handle Mench gives the app today (`handleOf`, by the one it was born with), and a tab's at that of its app, with its own after it
  const overOf = b => (stand.alone.has(b) ? '' : (stand.tabs.get(b) || [])[0] || ''), spelled = (to, b, handleOf) => to.replace(new RegExp('^/' + b + '(?=[/?]|$)([^?]*)(?:[?](.*))?$', 'i'), (all, on, asks) => { const over = overOf(b), low = x => String(handleOf(x) || x).toLowerCase(), more = [over && !(WHOLE.includes(over) && on) ? 'tab=' + low(b) : '', asks].filter(Boolean).join('&');
    return '/' + low(over || b) + on + (more ? '?' + more : ''); });
  /* An app opened on one intent or one entity, as a left menu pins it (apps/3904759.pins.js): Documents on #about, Tasks on one space. By the handle each
     was born with, Mench says.
     @AppsThatOpenOnAnIntent and @AppsThatOpenOnAnEntity list them, and what the link that places one there names is what it takes: an intent that references that entity
     (Forms: @start), or an entity of that kind (KINDS). Named nothing, it takes any */
  const KINDS = { workspaces: 'space', members: 'person' };      // a space its reader opens; somebody who is a member (fit, server.js)
  // They are read with what Mench says of each: { id, handle, name, cover, about, on: { intent, entity }, needs: an id, only, asks: it opens on something or not at all, members, gated }
  const opensOn = () => made('the apps that open on an intent or an entity', async () => {
    const all = [...new Set([...stand.on.intent.keys(), ...stand.on.entity.keys()])].filter(b => howOf(b)), lists = await born.idsOf(q, [...all, ...Object.keys(ROWS), 'RequireMemberApps', ...Object.keys(KINDS)]), of = new Map(all.map(b => [Number(lists[b]) || 0, b]));
    const kinds = new Map(Object.entries(KINDS).map(([b, kind]) => [Number(lists[b]), kind]));
    const under = id => `EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = ${Number(id) || 0} AND x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL)`;
    const none = await shuts(), rows = await mench.entities(q, { id: [...of.keys(), ...Object.keys(ROWS).map(b => Number(lists[b]))].filter(Boolean) }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, ${under(lists.requirememberapps)} AS members, ${HIDDEN} AS hidden, EXISTS (SELECT 1 FROM mench.active_links x JOIN mench.active_entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated`, 'lower(u.name)'), handleOf = b => (rows.find(r => Number(r.id) === Number(lists[b])) || {}).handle;
    return new Map(rows.filter(r => of.has(Number(r.id)) && !r.hidden && isOpen(of.get(Number(r.id)))).map(r => { const b = of.get(Number(r.id)), { intent, entity } = stand.on, at = to => (to ? spelled(to, b, handleOf) : undefined);
      return [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: { intent: at(intent.has(b) && (APP_OPEN[b] || ON.intent(b))), entity: at(entity.has(b) && ON.entity(b)) }, needs: intent.get(b) || 0, only: b === 'sheet' ? 'sheet' : kinds.get(entity.get(b)) || '', asks: howOf(b) === 'inside', members: !!r.members || none.has(b), gated: r.gated ? b : '' }]; }));
  });
  // the window an app opens as, over whatever page is in front, or '': New and New Entity
  const windowOf = b => (/^new:/.test(APP_OPEN[b] || '') && isOpen(b) ? APP_OPEN[b] : '');
  // Where each live app a reference can name is loaded, by the handle the app has today: { to, app: what it is called, gated }. An app that opens
  // on an intent is loaded with the intent that names it ({intent}), any other at its own page. The page draws this as a second link beside the
  // reference (page/intents.js): the reference itself leads to the entity, as every other does. Left out: an intent's own page,
  // which is where the reader is, and the pages that sign in and out. `gated`: it needs a superpower, said by the handle it was born with (rights.js opens).
  const NO_LOAD = new Set(['login', 'logout']);
  async function appsOnIntent() {
    const at = drawn().filter(b => isOpen(b) && !NO_LOAD.has(b)).map(b => [b, /^\/[^:{]+\{intent\}/.test(APP_OPEN[b] || '') ? APP_OPEN[b] : hasPage(b) ? '/' + b : '']).filter(([, to]) => to);
    const ids = await born.idsOf(q, [...at.map(([b]) => b), ...Object.keys(ROWS), 'AppReads']), idOf = b => Number(ids[b] || ids[b.toLowerCase()]) || 0;
    const rows = await mench.entities(q, { id: [...at.map(([b]) => b), ...Object.keys(ROWS)].map(idOf).filter(Boolean) }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, EXISTS (SELECT 1 FROM mench.active_links x JOIN mench.active_entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated`), handleOf = b => (rows.find(x => Number(x.id) === idOf(b)) || {}).handle;
    const out = {}, opens = new Map();
    for (const [b, to] of at) {
      const r = rows.find(x => Number(x.id) === idOf(b)); if (!r) continue;
      const one = { to: spelled(to, b, handleOf), app: r.name, gated: r.gated ? b : undefined, begins: stand.begins.has(b) || undefined };
      out[String(r.handle).toLowerCase()] = one;
      if (to.includes('{')) opens.set(Number(r.id), one);
    }
    // What an app reads beside itself: an entity an app follows, the value of that Follow being @AppReads (listed.js), has that app loaded beside it too, with the
    // intent. Tasks reads the entity that makes an intent a task, so beside an intent's @ToDo that task is loaded in Tasks. Mench says
    // which: another app that follows another entity so adds one, with no change here. An app's own handle is never taken by
    // this.
    const reads = Number(ids.appreads) || 0;
    if (reads && opens.size) for (const r of await mench.links(q, { with: { u: 'entity_in' }, entity_out: [...opens.keys()], if: for$('l', FOLLOW, reads) }, 'l.entity_out AS app, u.handle', 'l.id')) {
      const k = String(r.handle).toLowerCase(); if (!out[k]) out[k] = opens.get(Number(r.app)); }
    return out;
  }
  /* What this code draws, by the handle an app was born with. `page`: a page at the app's own handle, in Marketplace and in any menu, or
     a tab of the app in whose row of tabs it stands: every page there is (APP_VIEWS in page/start.js, read by pageparts.js), and Log Out, which the server answers. `inside`: a window, or a page of the intent or the entity it is opened
     on (APP_OPEN, but for Tasks, Domains and Tree Map, which open on nothing too), the home page, and what keeps the files. What an app is, its description on Mench says */
  const INSIDE = new Set([...Object.keys(APP_OPEN).filter(b => !['tasks', 'domains', 'treemap'].includes(b)), 'home', 'media']);
  const SCREENS = new Map([...[...pageparts.pages(), 'logout'].filter(b => !INSIDE.has(b)).map(b => [b, 'page']), ...[...INSIDE].map(b => [b, 'inside'])]);
  // An app this code draws nothing of has a page all the same where an intent on Mench says what it shows (apps/7938657.js), a tab where its entity stands among the tabs of another
  const howOf = b => { const how = SCREENS.get(b) || (sayings().has(b) ? 'page' : undefined); return how === 'page' && overOf(b) ? 'tab' : how; }, drawn = () => [...SCREENS.keys(), ...[...sayings().keys()].filter(b => !SCREENS.has(b))];
  /* Whether an app is open is Mench's to say as well. One this code draws is live, unless it was placed in another group of @AppStoreGroups (ready to build, waiting, to retire):
     then it is closed to everyone, with all it does, until it is taken out of there. One under a superpower is open to whoever was given it (rights.js). What this code draws nothing
     of, and stands in no group, is no app of this Mench. Read when an interaction changes any of it, and kept: every menu asks */
  const GROUPS = new Map(Object.entries(MENUS.AppStoreGroups).filter(([k]) => k !== '_').map(([k, b]) => [b.toLowerCase(), k]));
  // what else Mench says of an app by listing it: the tabs that are apps by themselves too, those that are there only while they have something (or for whoever has the key action their link names), the apps an intent that names them begins (its button Start
  // opens the app, where it leads nowhere further), those that open on an intent or on an entity, and those that are in another app now, which their link names. How the page of an app is (FULL, WIDE, BESIDE, SHEETS, STAYS, CURRENT and BARE in page/start.js).
  // And which addresses of the API are its own (`calls`: a link for each, beside the one called as the app was born), what its page reads first where that is not the one called so (`reads`), and what it lists as a widget of a
  // left menu (`lists`, and `rows`: how that list is called in the answer. apps/7661211.js)
  const LISTS = { alone: 'TabsThatStandAlone', any: 'TabsWhileThereAreAny', begins: 'AppsAnIntentBegins', intent: 'AppsThatOpenOnAnIntent', entity: 'AppsThatOpenOnAnEntity', became: 'AppsThatBecameAnother', full: 'AppsAsWideAsTheWindow', wide: 'AppsWithAWiderPage', beside: 'AppsWithTabsBesideTheirName', sheets: 'AppsThatAreASheet', stays: 'AppsThatStayOnTheirPage', current: 'AppsThatKeepThemselvesCurrent', bare: 'PagesWithNoMenu', calls: 'AppAddresses', reads: 'AppPageReads', lists: 'AppWidgetReads', rows: 'AppWidgetLists' };
  const typed = app => Object.keys(KEYS[ROWS[app].toLowerCase()] || {});
  // how the page of each app is, and which addresses are whose: nothing before Mench is read, and in a test, which has no database, what Mench said on the day this was written. `under`: what stands on a list, [{ born, value }]
  const HELD = /\.test\.js$/.test(process.argv[1] || '') ? require('./6287.test.json') : {}, onDay = h => (Array.isArray(HELD[h]) ? HELD[h].map(b => ({ born: b })) : Object.entries(HELD[h] || {}).flatMap(([b, says]) => [says].flat().map(value => ({ born: b, value }))));
  function opening(under = onDay) {
    const all = h => new Set(under(h).map(r => r.born)); return { full: all(LISTS.full), wide: all(LISTS.wide), beside: all(LISTS.beside), sheets: all(LISTS.sheets), stays: all(LISTS.stays), current: all(LISTS.current), bare: all(LISTS.bare),
      ...Object.fromEntries(['reads', 'lists', 'rows'].map(k => [k, new Map(under(LISTS[k]).filter(r => r.value).map(r => [r.born, String(r.value).trim()]))])), calls: new Map(under(LISTS.calls).filter(r => r.value).map(r => [String(r.value).trim(), r.born])) };
  }
  let stand = { group: new Map(), gated: new Set(), tabs: tabsOf(Object.keys(ROWS).map(app => [app, typed(app)])), were: new Map(), alone: new Set(), any: new Map(), begins: new Set(), became: new Map(), on: { intent: new Map(), entity: new Map() }, ...opening() };
  const lookApps = async () => { stand = await made('where each app stands', async () => {
    const ids = await born.idsOf(q, [...GROUPS.keys(), ...Object.values(ROWS), ...Object.values(LISTS)]), idOf = h => Number(ids[h.toLowerCase()]) || 0, keyOf = new Map([...GROUPS].filter(([b]) => ids[b]).map(([b, k]) => [Number(ids[b]), k])), powers = (await mench.entities(q, { if: `${born.BORN('u')} LIKE 'superpowerof%'` }, 'u.id')).map(r => Number(r.id));
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...new Set([...keyOf.keys(), ...powers, ...[...Object.values(ROWS), ...Object.values(LISTS)].map(idOf)])].filter(Boolean), entity_type: pub.INCLUDE, alone: true }, `${born.BORN('u')} AS born, u.id, l.entity_in AS at, l.value`, listOrder.UNDER('l'));
    const under = h => rows.filter(r => idOf(h) && Number(r.at) === idOf(h)), names = h => new Set(under(h).map(r => r.born)), takes = h => new Map(under(h).map(r => [r.born, isRef(r.value) ? Number(String(r.value).slice(1)) : 0]));
    const tabs = tabsOf(Object.keys(ROWS).map(app => [app, idOf(ROWS[app]) ? under(ROWS[app]).map(r => r.born) : typed(app)])), inRows = new Set(Object.values(ROWS).map(idOf)), bornAs = new Map(rows.filter(r => inRows.has(Number(r.at)) && (tabs.has(r.born) || tabs.has(low(keyed(r.born))))).map(r => [Number(r.id), r.born])), OLD = "lower(substr(split_part(c.value, E'\\n', 1), 2))";
    // every handle a tab had before, and has no more: a link that was given to somebody opens it by that one (page/start.js, WERE). The page knows the one an app was born with; of a part of an app it is told that one too
    const were = bornAs.size ? await mench.interactions(q, { with: { u: 'entity_in' }, entity_in: [...bornAs.keys()], entity_type: ENTITY, if: OLD + ' <> lower(u.handle)' }, `DISTINCT ${OLD} AS handle, c.entity_in AS id`) : [];
    const any = takes(LISTS.any), seers = [...any.values()].filter(Boolean), keys = new Map((seers.length ? await mench.entities(q, { id: seers }, `u.id, ${born.BORN('u')} AS born`) : []).map(r => [Number(r.id), r.born]));
    return { group: new Map(rows.filter(r => keyOf.has(Number(r.at))).map(r => [r.born, keyOf.get(Number(r.at))])), gated: new Set(rows.filter(r => powers.includes(Number(r.at))).map(r => r.born)),
      tabs, were: new Map(were.map(r => [r.handle, bornAs.get(Number(r.id))]).filter(([h, b]) => h && b && (h !== b || keyed(b) !== b))), alone: names(LISTS.alone), any: new Map([...any].map(([b, id]) => [b, keys.get(id) || ''])), begins: names(LISTS.begins), became: takes(LISTS.became), on: { intent: takes(LISTS.intent), entity: takes(LISTS.entity) },
      ...opening(under) }; }); };
  /** what the page is told of it, with every other name: the menu of tabs of each app, those whose tabs are parts of one page (`whole`), and which tabs stand alone or only while they have something (`sees`: the key action that sees one
      always), and which tab a handle of before was (`were`). A tab that is no app goes by the word this code has for it */
  const keyed = b => Object.values(ROWS).map(menu => (KEYS[menu.toLowerCase()] || {})[b]).find(Boolean) || b;
  const tabsNow = () => ({ ...Object.fromEntries(['full', 'wide', 'beside', 'sheets', 'stays', 'current', 'bare'].map(k => [k, [...stand[k]].map(keyed)])), rows: ROWS, whole: WHOLE, alone: [...stand.alone], any: [...stand.any.keys()].map(keyed), sees: Object.fromEntries([...stand.any].filter(x => x[1]).map(([b, by]) => [keyed(b), by])), were: Object.fromEntries([...stand.were].map(([h, b]) => [h, keyed(b)])) });
  const isOpen = b => (stand.group.get(b) || 'live') === 'live';
  /* The app an address of the API is the doing of, by the handle it was born with: what Mench says of the address, or of its first word, else the app that was born with that word. '' for one that is no single app's.
     FREE: what every app lives by, the way in and out and to what was set wrong, what a connection's own permissions open, what a phone app begins with and its pages, each of which asks the app it is of, and the steps that go on while their app is closed: closing an app closes none of these, whatever Mench says */
  const FREE = new Set(['login', 'logout', 'me', 'apps', 'manage', 'intents', 'intent', 'entity', 'search', 'tree', 'context', 'pms', 'loginas/back', 'tasks/checkoutsync', 'tasks/checkoutsetup', 'phone/site', 'phone/store', 'phone/read', 'phone/write', 'phone/page']);
  const callOf = path => { const first = path.split('/')[0]; return (FREE.has(path) || FREE.has(first) ? [] : [stand.calls.get(path), stand.calls.get(first), first]).find(b => b && (SCREENS.has(b) || sayings().has(b))) || ''; }, readsOf = b => stand.reads.get(b) || '', listsOf = b => stand.lists.has(b) ? [stand.lists.get(b), stand.rows.get(b) || 'rows'] : null;
  // why an app is shut to somebody, in words, or ''. Whoever is not signed in is told to sign in, where they come to
  const shutTo = (me, b) => (!b ? '' : !isOpen(b) ? Sx('SayThisAppIsClosedForNow', "This {app} is closed for now") : me && stand.gated.has(b) && !opens(me, b) ? shutApp(me, b) : '');
  // whether this code draws a page for an app, by the handle it was born with; `alone`: one of its own, which a menu can lead to, and no tab of another app
  const hasPage = (b, alone) => (howOf(b) === 'page' || (!alone && howOf(b) === 'tab')) && isOpen(b);
  // Every app Mench lists under @apps that is no connector, each with where it stands here: what Marketplace and the left menus choose from
  async function views() {
    // an app and the lists it is under are known by the handles they were born with, so a renamed app keeps its page and its place
    const rows = await q(`SELECT u.id, u.handle, ${born.BORN('u')} AS born, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.active_links x JOIN mench.active_entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL) AS groups,
        ARRAY(SELECT g.name FROM mench.active_links x JOIN mench.active_entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powers,
        ARRAY(SELECT x.entity_in FROM mench.active_links x WHERE x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS ids,
        ${HIDDEN} AS hidden, EXISTS (SELECT 1 FROM mench.active_links x JOIN mench.active_links gx ON gx.entity_out = x.entity_in AND gx.entity_in = $3 AND gx.entity_type = ${pub.INCLUDE} AND gx.intent_in IS NULL AND gx.intent_out IS NULL
          WHERE x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS connector
      FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.entity_type = ${pub.INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.id <> $1      -- placed under @apps: another kind of link is not
        AND NOT EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_out = u.id AND c.entity_in = ANY($2) AND c.intent_in IS NULL AND c.intent_out IS NULL)         -- a person listed under @apps is not an app
      ORDER BY lower(u.name)`, [APPS_HOME, [EMAIL, PHONE], (await born.idOf(q, 'ConnectorGroups')) || 0]);
    const none = await shuts(), talks = new Map((await ai.apps()).map(a => [a.id, a]));                       // the AI apps: live where this code can speak to them, or need no key of their own
    // Apps and connectors are apart. An app that needs a connection to something outside Mench is a connector, and is in
    // Connectors alone, not among the apps: an AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok:
    // Connectors lists them under AI Models), and any app placed in one of Connectors' groups. What works on Mench itself
    // (stats, sheets, messages, All AI Agents, which asks the member's own connections) stays an app. Its page and its place
    // on Mench are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no intent)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), how = howOf(r.born), paged = how === 'page', speaks = !!bot && !!(bot.service || bot.all || bot.every || bot.makes),
        status = stand.group.get(r.born) || (how || speaks ? 'live' : ''), live = status === 'live', power = (r.powers || [])[0] || '';      // the superpower it needs, by the name Mench gives it today
      // a page's address is the handle of its app, as Mench spells it today
      return { id: Number(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, status, href: !live ? '' : r.born === 'home' ? '/' : paged ? '/' + r.handle.toLowerCase() : bot ? '/@' + r.handle : '', power, ai: !!bot || undefined, tab: (live && how === 'tab') || undefined,      // tab: a part of another app, which its address leads to
        hidden: r.hidden === true, members: r.groups.includes('requirememberapps') || none.has(r.born), scheduled: r.groups.includes('cronjobs'),
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {intent} or {entity} in it, or what the page does with them
        open: !live || paged ? '' : bot ? 'ask:{intent}' : spelled(APP_OPEN[r.born] || '', r.born, () => r.handle) }; })
      .map(a => ({ ...a, inputs: a.open ? ['intent', 'entity'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    return apps.filter(a => a.status && !connectors.has(a.id));
  }
  // The same for one reader. Members see the ones that are live, and one under a superpower who was given it (rights.js). Whoever may place any entity, and so an app in a group of the store, sees every group: it is the list of what is left to bring over
  async function apps(site, me) {
    const used = await opened(me), admin = may(me, 'MayPlaceEntities'), any = may(me, 'MayOpenLimitedIntents'), all = await views(), shut = new Set(); for (const a of all) { const d = sayings().get(a.born); if (any && !(d && d.waits)) continue; if (d && (d.limits || d.waits) && !(await said.opens(a.born, me))) shut.add(a.id); }      // one whose page is kept to some is listed for them alone, and so is one that waits for a yes
    const real = all.filter(a => !shut.has(a.id));
    return { admin, apps: real.filter(a => (admin || (a.status === 'live' && (a.href || a.open) && !a.hidden)) && (!a.power || opens(me, a.born))).map(({ born: b, members, ...a }) => ({ ...a, used: used.has(b) || undefined, members: members || undefined })) };
  }
  /* The views a member uses, by the handles they were born with: those they opened in the last days (@DaysAViewIsInUse). Each interaction says the app it was made through, and opening an app is an interaction of its own (View App,
     apps/3453406.js), so that says it and nothing else has to be kept. A tab is a part of the app its address leads to, which is in use with it */
  async function opened(me) {
    const at = me ? (await mench.interactions(q, { entity_type: SEEN_APP, entity_creator: me.id, if: 'c.time > now() - make_interval(days => :days)', given: { days: LATELY.days } }, 'DISTINCT c.entity_app AS app')).map(r => Number(r.app)).filter(Boolean) : [], names = at.length ? await mench.entities(q, { id: at }, `${born.BORN('u')} AS born`) : [];
    return new Set(names.flatMap(r => [r.born, overOf(r.born)]));
  }
  /* ---------- everything Mench can do ---------- */
  const DOES = ['connector', 'view', 'agent', 'skill', 'loop', 'goal', 'rule'], low = v => String(v || '').toLowerCase(), few = (v, most) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
  const opensHere = a => a.status !== 'live' || !!(a.href || a.open);      // a tab of another app is no app beside it
  const listed = a => !a.hidden && (a.status === undefined || a.status === 'live');      // what Marketplace lists for everyone: one that is hidden or not live yet is told an administrator alone
  const inPlace = a => !a.waits && !a.shared && (!a.does.includes('loop') || (a.ok && !a.paused));      // a skill in force, and a loop that runs at its times. What another member shares is in force for them alone
  const under = async of => (of.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: of, entity_type: pub.INCLUDE, alone: true }, `l.entity_in AS at, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, listOrder.UNDER('l')) : []), underBorn = async h => under([Number(await born.idOf(q, h)) || 0].filter(Boolean));
  // The categories of the views, as the kinds the Left Menu window lists the apps by (@AppKinds): { list: [{ handle, name }], of: Map(a view → the handle of its kind) }
  const viewKinds = () => made('the categories of the views', async () => {
    const kinds = await underBorn('AppKinds'), of = new Map();
    for (const k of kinds) for (const a of await under([Number(k.id)])) if (!of.has(Number(a.id))) of.set(Number(a.id), k.handle); return { list: kinds.map(k => ({ handle: k.handle, name: k.name, views: true })), of }; });
  /** GET /api/skills/of?at=Born,Born,@Handle: what is in play in what is open: an app, the app it is a tab of, each by the handle it was born with, and a part of one by the one it goes by. A skill is in play in what it references
      by itself, a rule in the app it works in, a loop in what it works on, and a goal in what it or one of its key results names: { n: how many there are, loops and goals: how many of them are those, waits: how many skills wait for
      this member's yes, agents: how many agents work with it, nums: how many numbers it goes by (apps/7885069.apps.js) }. Every page that opens asks for that, so it is kept, and handed out as it was while it is counted anew; ?now=1 counts it first, for whoever has just written one.
      With ?list=1 all of it by itself, always as it stands now: `rows`, those of the reader's own spaces first, then what is about the first thing asked for, each with whose it is (`home`); `names`, what these reference that stands
      in Marketplace, by its handle as `tags` say it; `crew`, the agents, each with what for; and `runs`, the spaces the reader runs, for which a new one may be written. For
      whoever has the key action @MayReadSkillsInPlay: for anybody else there is nothing in play. `numbers`: each number the app goes by, with what it decides, how much it is, and the link that says so, by which it is changed */
  async function inPlay(site, me, { at = '', list = '', now = '' }) {
    const said = String(at || '').split(',').slice(0, 4).filter(h => /^@?[A-Za-z0-9]{1,60}$/.test(h)); if (!may(me, 'MayReadSkillsInPlay') || me.viaKey || !said.length) return { ok: true, n: 0 };
    const byName = said.filter(h => h[0] === '@').map(h => h.slice(1)), ids = [...new Set([...await Promise.all(said.filter(h => h[0] !== '@').map(h => born.typedOf(q, h))), ...(byName.length ? await mench.entities(q, { named: byName }, 'id') : []).map(u => u.id)].map(Number).filter(Boolean))]; if (!ids.length) return { ok: true, n: 0 };
    const key = 'how many skills are in play for ' + me.id + ' in ' + ids.join(' '), read = async () => {
      const us = await mench.entities(q, { id: ids }, 'id, handle'), [r, loops, goals, crew, numbers] = await Promise.all([parts.inPlay(me, ids), parts.loops(me, us.map(u => u.handle)), parts.aims ? parts.aims(me, ids) : [], parts.working(...ids), parts.numbers ? parts.numbers(ids).catch(() => []) : []]), all = joined([r.skills.map(asSkill(me)), loops.map(asLoop(me)), goals.map(asGoal(me))]), on = all.filter(inPlace), count = k => on.filter(x => x.does.includes(k)).length || undefined;
      return { r, on, crew, numbers, tab: '@' + low((us.find(u => Number(u.id) === ids[0]) || {}).handle), out: { ok: true, n: on.length, loops: count('loop'), goals: count('goal'), agents: crew.length || undefined, waits: all.filter(x => x.waits && x.waits.some(w => w.yours && !w.no)).length || undefined, nums: numbers.length || undefined } }; };
    if (list || now) forget(key); if (!list) return made(key, async () => (await read()).out, { of: ids, behind: true });
    const { r, on, crew, numbers, tab, out } = await read(), of = new Map((r.spaces || []).map(s => [s.handle, s])), first = x => (!x.core && !x.ours && x.in && x.in.length ? 0 : (x.tags || []).some(t => low(t) === tab) ? 1 : x.core || x.ours ? 3 : 2);
    // what they name that stands in Marketplace, besides what is open: from there on it is one press to any of it
    const tags = [...new Set(on.flatMap(x => x.tags || []).filter(t => t[0] === '@').map(t => low(t.slice(1))))], named = (tags.length ? await mench.entities(q, { named: tags }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).filter(u => !ids.includes(Number(u.id))), known = named.length ? await parts.listed(named.map(u => Number(u.id))) : new Set(); if (named.length) for (const id of Object.values(await born.idsOf(q, ['Skill', 'Skills', 'Loops', 'Goals']))) known.delete(Number(id));      // (what makes one a skill, a loop or a goal is nothing it works with)
    return { ...out, numbers, names: Object.fromEntries(named.filter(u => known.has(Number(u.id))).map(u => ['@' + low(u.handle), { handle: u.handle, name: u.name, cover: u.cover }])), crew: crew.map(a => ({ handle: a.handle, name: a.name, cover: a.cover, says: a.says })), rows: on.map((x, i) => ({ x, i })).sort((a, b) => first(a.x) - first(b.x) || a.i - b.i).map(({ x }) => ({ ...x, home: x.home || (x.in && of.has(x.in[0]) ? { handle: x.in[0], name: of.get(x.in[0]).name } : undefined) })), runs: (r.spaces || []).filter(s => s.runs && !s.core).map(s => ({ handle: s.handle, name: s.name })) };
  }
  /* The industries (@AppIndustries), each with what stands under it, in its order: categories of either kind, and single apps. One goes across the tabs, so whoever works in it finds the connectors, the views, the skills and
     the loops for it together: [{ handle, name, holds: [handle] }] */
  const industries = () => made('the industries of the apps', async () => {
    const all = await underBorn('AppIndustries'), of = await under(all.map(g => Number(g.id))); return all.map(g => ({ handle: g.handle, name: g.name, holds: of.filter(x => Number(x.at) === Number(g.id)).map(x => x.handle) })); });
  // whether an app stands in a category, said in lower case: its own, or an industry that holds it or its category
  const standsIn = (a, group, trades) => low(a.group) === group || trades.some(t => low(t.handle) === group && t.holds.some(h => low(h) === low(a.group) || low(h) === low(a.handle)));
  // The connectors, each in its category. The AI models are one of those with what else Mench lists there (Claude Code), and are read by themselves, with how their keys stand
  const connectors = (services, models) => { const g = ((services && services.groups) || []).find(x => x.models), of = new Set((models || []).map(m => m.id));
    return [...(models || []).map(m => ({ ...m, does: ['connector'], model: true, group: g ? g.handle : undefined })), ...((services && services.list) || []).filter(p => !of.has(p.id)).map(({ acts, skill, adapter, ...p }) => ({ ...p, does: ['connector'] }))]; };
  // `edits`: this member may change it, as its writer, as an administrator, as whoever was given what the site works by, or since they run the space it is kept to (`ends`: where they take it out of use); what a connection brought in is changed where it came from. `every`: it is for every listing (of a loop, `every` is how many seconds pass between two runs of Mench's own)
  const asSkill = me => s => ({ does: [s.runs ? 'loop' : 'skill'], ...(s.runs ? { ...s.runs, ok: true } : {}), tag: s.tag, name: s.name || '', about: few(s.when || s.how, 200), in: s.in, core: s.core, waits: s.waits, every: s.runs ? undefined : s.every, listings: s.listings, tags: s.tags.length ? s.tags : undefined, under: s.under, place: s.place, from: s.by.connection, edits: s.mine || s.led || ((may(me, 'MayChangeIntents') || (s.core && may(me, 'MayChangeRules'))) && !s.by.connection) || undefined, ends: s.ends, version: s.ends ? s.version : undefined, shared: s.shared, took: s.took && s.took.length ? s.took : undefined, by: s.shared || (s.took && s.took.length) ? s.by : undefined,
    ...(s.waits ? { when: s.when, how: s.how, shut: s.shut, by: s.by, bot: s.bot, mine: s.mine, time: s.time, version: s.version } : {}) });      // (one that waits for a yes is read whole where it is given)
  // a goal of one of their spaces, or of their own: how far it is, how it keeps up and by when; and a pattern somebody shares, with what is to be reached in it (apps/9884069.js)
  const asGoal = me => g => ({ does: ['goal'], tag: g.tag, name: g.title, about: few(g.about, 200), in: g.in, home: g.home, limited: g.limited, far: g.far, pace: g.pace, due: g.due, done: g.done, pattern: g.pattern, joined: g.joined, reached: g.reached, skills: g.skills, shared: g.shared, by: g.shared ? g.by : undefined, results: g.pattern ? g.results : undefined, edits: g.mine || undefined });
  // a rule of theirs, of one of their spaces, of whoever runs Mench, or one somebody shares (apps/10430366.js)
  const asRule = me => r => ({ does: ['rule'], tag: r.tag, name: r.name, about: few(r.about, 200), in: r.in, home: r.home, of: r.of, limited: r.limited, shared: r.shared, took: r.took, again: r.again, by: r.by, edits: r.mine || (!r.limited && (may(me, 'MayChangeIntents') || (r.ours && may(me, 'MayChangeRules')))) || undefined });
  const asLoop = me => l => ({ does: ['loop'], tag: l.tag, name: l.name || '', about: few(l.about, 200), says: l.says, cron: l.cron, often: l.often, next: l.next, last: l.last, paused: l.paused, state: l.state, fine: l.fine, lately: l.lately, stands: l.stands, ours: l.ours, every: l.every, ok: l.ok, limited: l.limited, shared: l.shared, by: l.shared ? l.by : undefined, tags: l.tags, edits: (!l.limited && (l.mine || mayAll(me))) || undefined });
  // One app for each entity and each intent, with everything it does
  const joined = lists => { const by = new Map(); for (const a of lists.flat()) { const key = a.tag ? '#' + low(a.tag) : '@' + low(a.handle), had = by.get(key); by.set(key, had ? { ...had, ...a, about: had.about || a.about, tags: had.tags || a.tags ? [...new Set([...(had.tags || []), ...(a.tags || [])])] : undefined, does: DOES.filter(d => had.does.includes(d) || a.does.includes(d)) } : a); } return [...by.values()]; };
  // What each kind gives is read by itself: where one cannot be read just now the other is listed, and `short` says which is missing
  const reading = () => { const short = new Set(); return { short, from: (does, work) => Promise.resolve().then(work).catch(e => { console.error('[apps] the ' + does + 's could not be read: ' + (e && e.message)); short.add(does); return null; }) }; };
  // Every app this reader has (a tab of another app is no app beside it), the connectors for whoever looks: { own, services, all, kinds, trades, short }
  async function everyApp(site, me, { from, short } = reading(), only = '') {
    const [own, services, models, kinds, trades, agents, waits] = await Promise.all([apps(site, me), from('connector', () => parts.services(me, only)), from('connector', () => parts.models(me && !me.viaKey ? me : null)), viewKinds(), industries(), from('agent', () => parts.agents(me)), me && parts.waits ? parts.waits(me).catch(() => []) : []]);
    return { own, services, kinds, trades, agents: agents || { groups: [], list: [] }, short, all: joined([own.apps.filter(opensHere).map(a => ({ ...a, group: kinds.of.get(a.id), does: ['view'] })), connectors(services, models), ((agents && agents.list) || []).map(a => ({ ...a, does: ['agent'] })), waits.map(asWaiting)]) };
  }
  // One that somebody added for everybody, and that waits for a yes (apps/6287.adds.js): told to whoever added it, and to those who say it. `group` is the category it is meant for: an agent stands among its maker's own until then
  const asWaiting = w => ({ id: w.id, handle: w.handle, name: w.name, cover: w.cover, about: w.about, group: w.does === 'agent' ? undefined : w.group, does: [w.does], waits: { group: w.group, by: { handle: w.by.handle, name: w.by.name }, yours: w.yours, mine: w.mine, seen: w.seen, site: w.site || undefined, intents: w.intents, time: w.time } });
  // GET /api/apps: those apps, each with how many skills it has that everybody reads, and the categories the page narrows them by, the industries first. Whoever is not signed in is shown the apps that open to them, and told how many more there are (`behind`); one
  // that opens nothing on this site is left out (`shutOn`). A connector whose maker says what works with it is a category too, which holds those (`fits`: where that is said; apps/12761238.js)
  async function store(site, me) {
    const read = reading(), [{ own, services, kinds, trades, agents, all: every, short }, skills, gone, fit] = await Promise.all([everyApp(site, me, read), read.from('skill', () => parts.counts()), me || !parts.shutOn ? null : parts.shutOn(site).catch(() => null), fits.all(q).catch(() => new Map())]), all = gone ? every.filter(a => !gone.has(Number(a.id))) : every, few$ = a => (a.does.includes('view') ? a.about : few(a.about, a.does.includes('agent') ? 160 : 90)), behind = me ? [] : all.filter(a => a.members);
    return { ok: true, admin: own.admin, behind: behind.length || undefined, blocks: own.admin ? BLOCK : undefined, connects: !!(services && services.may), short: short.size ? [...short] : undefined, groups: [...trades, ...fits.hubs(fit, all), ...((services && services.groups) || []), ...kinds.list, ...agents.groups.map(g => ({ handle: g.handle, name: g.name, about: few(g.about, 160), agents: true }))], skills: skills ? skills.n : 0,
      apps: all.filter(a => !behind.includes(a) || a.does.length > 1).map(({ id, members, ...a }) => ({ ...a, does: !me && members ? a.does.filter(d => d !== 'view') : a.does, about: a.waits ? a.about : few$(a), skills: (skills && skills.counts.get(Number(id))) || undefined })) };
  }
  /** GET /api/skills?app=@Handle,@Other, ?q=words, ?category=Handle, ?from=50: some of the skills of the apps, those of one app or of several, of one category or of one industry, or whichever hold the words: { rows, more, n } */
  async function skillsOf(site, me, { app = '', category = '', words = '', from = 0 }) {
    const bare = v => low(String(v || '').trim().replace(/^@/, '')), at = new Set(String(app || '').split(',', 100).map(bare).filter(Boolean)), group = bare(category), { all, trades } = at.size || group ? await everyApp(site, me) : { all: [], trades: [] }, of = at.size ? all.filter(a => at.has(low(a.handle))) : group ? all.filter(a => standsIn(a, group, trades)) : null;
    const r = await parts.some({ of: of && of.map(a => Number(a.id)), words: String(words || '').slice(0, 200), from: Math.min(20000, Math.max(0, Math.floor(Number(from)) || 0)) });
    return { ok: true, n: r.n, cut: r.cut, more: r.more || undefined, rows: r.rows.map(x => ({ does: ['skill'], tag: x.tag, name: x.name, about: few(x.when || x.how, 200), apps: x.apps, effect: x.effect, edits: may(me, 'MayChangeIntents') || may(me, 'MayChangeRules') || undefined })) };
  }
  // GET /api/skills: what Mench knows how to do and what runs by itself, as far as this reader reads it, those that wait for a yes among them, with the spaces and the listings a skill can be written for. Not the skills of the apps, which are too many: skillsOf
  async function known(site, me) {
    if (!me) return { signin: true };
    const here = !me.viaKey ? me : null, { short, from } = reading(), [skills, loops, goals, rules] = await Promise.all([here ? from('skill', () => parts.skills(here)) : null, from('loop', () => parts.loops(me)), here && parts.goals ? from('goal', () => parts.goals(here)) : null, here && parts.rules ? from('rule', () => parts.rules(here)) : null]), k = skills || {};
    return { ok: true, short: short.size ? [...short] : undefined, loading: k.loading || undefined, spaces: k.spaces || [], listings: k.listings || [], tags: k.tags || [], kind: k.kind || undefined, intents: joined([(k.skills || []).map(asSkill(me)), (loops || []).map(asLoop(me)), (goals || []).map(asGoal(me)), (rules || []).map(asRule(me))]) };
  }
  /* What the left menu says beside Marketplace: how many a member uses, and how many of each kind. The connectors they are connected to, the AI models among them, whether each works or asks for them, the views they opened and the agents they
     asked lately. The skills and the loops are what is done with those, and are no part of it */
  const count = async (site, me) => { const [linked, all, agents] = await Promise.all([parts.linked(me), apps(site, me), parts.agents(me).catch(() => null)]), views = all.apps.filter(a => a.used && listed(a) && opensHere(a)).map(a => a.id), asked = ((agents && agents.list) || []).filter(a => a.used).map(a => a.id);
    return { n: new Set([...linked, ...views, ...asked]).size, made: Sx('SayAppsConnectorsAgents1sly', "{apps}: {}, {connectors}: {}, {agents}: {}", views.length, linked.size, asked.length) }; };
  // ...and beside Skills: how many they have, those of their spaces, those Mench works by and those of the apps. A loop is counted beside Loops
  const knows = async (site, me) => { const [k, all] = await Promise.all([known(site, me), parts.counts()]); return k.intents.filter(a => inPlace(a) && !a.does.includes('loop') && !a.does.includes('goal')).length + all.n; };
  /* What each view does, and what with: the intents that say it (#SeeWhatEachAppDoes, in its groups). Each is about the app it references by itself, the last one where it references several. What else it names it says what for, such as
     a connector its homes come from ("@Guesty the homes, with their prices and their calendars"): [{ id, at: that app, works: [{ id, says }] }] */
  const saidOfAll = async () => { const root = (await born.intentsOf(q, ['SeeWhatEachAppDoes'])).get('seewhateachappdoes'); if (!root) return [];
    const rows = await q(`WITH of AS (SELECT a.intent_out AS id FROM mench.active_links a WHERE a.entity_type = $2 AND a.intent_out IS NOT NULL AND (a.intent_in = $1 OR a.intent_in IN (SELECT b.intent_out FROM mench.active_links b WHERE b.intent_in = $1 AND b.entity_type = $2 AND b.intent_out IS NOT NULL)))
      SELECT m.intent_in AS id, m.entity_in AS of, coalesce(m.value, '') AS says FROM mench.active_links m WHERE m.entity_type = $3 AND m.entity_in IS NOT NULL AND m.intent_out IS NULL AND m.entity_out IS NULL AND m.intent_in IN (SELECT id FROM of) ORDER BY m.intent_in, m.num NULLS LAST, m.id`, [root, NEXT, MENTION]), out = new Map();
    for (const r of rows) { const id = Number(r.id), x = out.get(id) || out.set(id, { id, at: 0, works: [] }).get(id), says = String(r.says).trim(); if (says) x.works.push({ id: Number(r.of), says }); else x.at = Number(r.of); } return [...out.values()].map(x => ({ ...x, works: x.works.filter(w => w.id !== x.at) })); };
  /** The intent that says what an app does, by its number, or 0 @param {number} id the app's */
  const saidOf = async id => ((await saidOfAll()).find(x => x.at === Number(id)) || { id: 0 }).id;
  /* GET /api/apps/@Handle: one entity's app. `app` is what `store` lists of it, whole; then the same of every one: who made it (`by`), since when, who may open it (`open`), and the skills, the loops and the goals
     whose intents reference it (`with`). And what it does: `says` of a view, `connections` or `model` of a connector, with `acts`, what an AI model can do through it; `code`, the files that are its own; and `agents`, those that work with
     it, each with what for; `works`, what a view works with, as the intent about it says; `serves`, the views that say so of a connector, each with what for; and `fits`, the connectors it works together with (besides). Of an agent, `agent` is what it is linked to and how it stands for this reader (apps/7694826.js, one): `works`, whatever its intents name, each with what for, as what it is here */
  async function one(site, me, asked, req) {
    const here = me && !me.viaKey ? me : null, key = low(String(asked || '').trim().replace(/^@/, '')); if (!/^[a-z0-9_]{1,60}$/.test(key)) return null;
    const read = reading(), { from } = read, [{ own, services, all, kinds, agents }, skills, knows] = await Promise.all([everyApp(site, me, read, key), from('skill', () => parts.counts()), here ? from('skill', () => parts.skills(here)) : null]);
    const app = all.find(a => low(a.handle) === key), link = app && app.does.includes('connector') ? app : null, view = own.apps.find(a => low(a.handle) === key); if (!app) return me ? null : { signin: true };
    const service = link && !link.model ? services.list.find(p => p.id === link.id) : null, wired = view || link ? await saidOfAll().catch(() => []) : [], its = view ? wired.find(x => x.at === Number(app.id)) : null;
    const [[u], says, again, aims, connections, model] = await Promise.all([
      mench.entities(q, { with: { u2: 'entity_creator' }, id: app.id }, `coalesce(u.bio, '') AS about, u2.handle, coalesce(nullif(u2.name, ''), u2.handle) AS name, (SELECT c.time FROM mench.interactions c WHERE c.id = u.id) AS since`),
      its ? parts.reads(its.id).catch(() => null) : null, me ? from('loop', () => parts.loops(me, app.handle)) : null, here && parts.aims ? from('goal', () => parts.aims(here, [Number(app.id)])) : null, service ? parts.connections(site, me, service.handle, req) : undefined, link && link.model ? parts.model(here, req, link.handle) : undefined]);
    const [fit, changed, agent, working] = await Promise.all([link ? besides(me, app.id, skills) : undefined, parts.updates(app.id).catch(() => []), app.does.includes('agent') ? parts.agent(here, app.id, Number(new URL((req && req.url) || '/', 'http://x').searchParams.get('clock')) || 0, new URL((req && req.url) || '/', 'http://x').searchParams.get('for') || '') : null, parts.working(app.id).catch(() => [])]);
    // what it works with; and of a connector, the views that work with it, or with the category it stands in
    const named = agent ? agent.names : its && its.works.length ? await parts.shelved(here, its.works) : [], held = link ? await parts.holding(app.id) : new Set(), serves = link ? wired.filter(x => x.at !== Number(app.id)).map(x => ({ id: x.at, by: x.works.find(w => w.id === Number(app.id)) || x.works.find(w => held.has(w.id)) })).filter(x => x.id && x.by).map(x => ({ id: x.id, says: x.by.says })) : [];
    // what something works with that is neither a view nor an agent is a connector: read with how it stands for this reader (one page reads its own app's alone)
    const far = named.map(x => x.id).filter(id => !all.some(a => a.id === id) && !own.apps.some(a => a.id === id)), linked = far.length ? connectors(await from('connector', () => parts.services(here, new Set(far)))) : [], [works, feeds] = await Promise.all([named, serves].map(x => namedBy(x, { all: [...all, ...linked], own, agents })));
    const g = [...((services && services.groups) || []), ...kinds.list, ...agents.groups].find(x => x.handle === app.group), at = '@' + app.handle, can = service && service.acts ? parts.acts(service.adapter) : [];      // can: what an AI model can do through it, each told by an intent of its own
    return { ok: true, app: { ...app, about: u ? u.about : app.about, skills: (skills && skills.counts.get(Number(app.id))) || 0 }, by: u ? { handle: u.handle, name: u.name } : undefined, since: u ? u.since : undefined, open: view && view.power ? { kind: 'power', name: view.power } : { kind: link || agent || (view && view.members) ? 'members' : 'everyone' },
      agent: agent ? { ...agent, names: undefined, works, offered: app.waits ? { state: 'waits', group: app.waits.group } : agent.offered } : undefined, agents: working.length ? working.filter(a => a.id !== app.id).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, says: a.says })) : undefined, works: !agent && works.length ? works : undefined, serves: feeds.length ? feeds : undefined, fits: fit,
      updates: changed.length ? changed : undefined, with: joined([((knows && knows.skills) || []).filter(s => (s.tags || []).includes(at)).map(asSkill(me)), (again || []).map(asLoop(me)), (aims || []).map(asGoal(me))]), group: g ? { handle: g.handle, name: g.name } : undefined, says: says || undefined, connects: service ? !!services.may : undefined, connections, model, acts: service && service.acts ? can : undefined, code: code.of(app.id).filter(f => !/\.test\./.test(f)).map(f => ({ file: f, to: code.address(f) })) };
  }
  // What a connector works together with (apps/12761238.js), those its reader is connected to first: a dozen of them, how many there are, where its maker says so, and what Mench calls that
  async function besides(me, id, skills) {
    const fit = (await fits.all(q).catch(() => new Map())).get(Number(id)); if (!fit) return undefined;
    const [us, mine, [as]] = await Promise.all([mench.entities(q, { id: fit.with }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`), me ? parts.linked(me).catch(() => new Set()) : new Set(), mench.entities(q, { id: await born.idOf(q, 'Integrations') }, `coalesce(nullif(name, ''), handle) AS name`)]), by = new Map(us.map(u => [Number(u.id), u])), there = fit.with.filter(x => by.has(x));
    return !there.length || !as ? undefined : { name: as.name, n: there.length, page: fit.page || undefined, list: [...there.filter(x => mine.has(x)), ...there.filter(x => !mine.has(x))].slice(0, 12).map(x => ({ handle: by.get(x).handle, name: by.get(x).name, cover: by.get(x).cover, does: ['connector'], n: mine.has(x) ? 1 : undefined, skills: (skills && skills.counts.get(x)) || undefined })) };
  }
  // What an agent's intents name, as what each is here: [{ handle, name, cover, says: what for, does, to: where it opens, n: how many connections of the reader's, bad }], in the order they name them. `category`: one of the apps', or an industry, `links` where it holds connectors, `agents` where it is a group of those, with how many; `among`: an agent of one of those groups. Whatever is no app (a language, a list) is an entity
  async function namedBy(names, { all, own, agents }) {
    const rest = names.filter(x => !all.some(a => a.id === x.id) && !own.apps.some(a => a.id === x.id)).map(x => x.id), others = new Map((rest.length ? await mench.entities(q, { id: rest }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [Number(u.id), u]));
    return names.map(({ id, says, shelf, links, agents: crew, among, n }) => { const a = all.find(x => x.id === id), tab = a ? null : own.apps.find(x => x.id === id), u = a || tab || others.get(id); if (!u || (tab && !tab.tab)) return null;
      const does = a ? a.does[0] : tab ? 'view' : shelf ? 'category' : ''; return { handle: u.handle, name: u.name, cover: u.cover, says: says || undefined, does, to: does === 'view' ? u.href || '/' + low(u.handle) : does ? '' : '/@' + u.handle, n: (a && a.n) || n || undefined, links: links || undefined, agents: crew || undefined, among: among || undefined, bad: (a && a.bad) || undefined }; }).filter(Boolean);
  }
  // the app a tab stands in, by the handles both were born with; and where an app that this code draws is opened, by the handles Mench gives today
  const placeOf = (b, handleOf, on = '') => spelled('/' + b + on, b, handleOf);
  /** Where an address leads that no app has any more: the app that went by that name last, or the one that was merged into; the app that one is in now (@AppsThatBecameAnother); and of a part of an app, that app.
      Its handle, or '' where it was the address of none @param {string} name @returns {Promise<string>} */
  async function hadAddress(name) {
    const key = low(name), id = (await whoHad(q, ['@' + key])).get('@' + key); if (!id) return '';
    const one = async of => (of ? (await mench.entities(q, { id: of, given: { apps: APPS_HOME } }, `u.id, u.handle, ${born.BORN('u')} AS born, u.id = :apps OR EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = :apps AND x.entity_out = u.id AND x.entity_type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS app`))[0] : null) || null;
    let at = await one(id); if (at && stand.became.get(at.born)) at = await one(stand.became.get(at.born));
    if (at && !at.app) { const over = overOf(at.born) || overOf(low(keyed(at.born))); at = over ? await one(await born.idOf(q, over)) : null; }
    return at && low(at.handle) !== key ? at.handle : '';
  }
  // the apps the page draws something of: not one that is a row of tabs, or nothing but the address of a tab of an entity's page (Community, Up), and not the two the server answers itself
  const screens = () => [...SCREENS.keys()].filter(b => !ROWS[b] && !/\?tab=/.test(APP_OPEN[b] || '') && !['logout', 'json'].includes(b));
  return { appsOnIntent, opensOn, drawn, screens, howOf, hasPage, windowOf, overOf, placeOf, hadAddress, shutTo, callOf, readsOf, listsOf, lookApps, tabsNow, views, apps, store, known, skillsOf, inPlay, saidOf, one, count, knows };
};
