// App 6287 on mench.com: Apps, the App Store (@apps), and what Skills lists (apps/7704290.js).
/* What Mench can do is said by one link (`does`), and one thing may do several:

     connector   it connects a service outside Mench: an entity Mench lists under @ConnectorGroups (apps/3900164.js)
     agent       the same, to a leading AI model, which answers and acts for its member (apps/3467947.js): a connector that Mench lists under @AgentApps, by itself or by its group
     view        it shows something of Mench: an entity Mench lists under @apps, that this code draws, with what it says of itself there and how it stands
     skill       it is something Mench knows how to do: an intent that references @Skill (apps/7704290.js)
     loop        it does its work again and again, by itself: an intent that references @Loops (apps/3904406.run.js)

   An agent, a connector and a view are apps, and stand in Apps. An app is an entity (`handle`), which has a picture, a name and a page here that says the same facts of each: `store` lists them for one reader, and
   `one` says all there is to say of one. A skill and a loop are intents (`tag`), and stand in Skills: shown as intents are, by their title and what they say, with those they lead to, each opening on its own
   page, where it is read and changed. `known` lists those.
   What Mench is, in full: https://mench.com/about */
'use strict';
const mench = require('../interactions');
const born = require('../born'), listOrder = require('../listorder'), pub = require('../publish'), { made } = require('../memory');
const { MENTION, NEXT, FOLLOW, BLOCK, ENTITY } = require('../ids');
const { INPUTS_NOTHING, INPUTS_ENTITY, INPUTS_INTENT, INPUTS_TWO_INTENTS, INPUTS_BOTH, INPUTS_EITHER } = require('../ids');
const Sx = require('../say');
const { opens, refused, may, mayAll } = require('../rights'), { MENUS, KEYS, ROWS, WHOLE } = require('./7748583');
const { for$, isRef, leftOut } = require('../listed'), code = require('./6287.code');

module.exports = ({ APPS_HOME, EMAIL, PHONE, ai, q, parts = null, said = null }) => {      // parts: what the other functions of an app are read from; said: the apps whose page is said on Mench (apps/7938657.js)
  // An app that is hidden from everybody but an administrator is blocked from @apps, as whatever a list leaves out is: `u` names the app
  const HIDDEN = `EXISTS (SELECT 1 FROM mench.links x WHERE ${leftOut('x', APPS_HOME)} AND x.entity_out = u.id)`;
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
  /* The apps that are tabs of another, under the apps they stand in: whatever stands in the row of tabs of an app on Mench (ROWS, apps/7748583.js). The first of them stands for a tab in the App Store and in every menu, and the
     address a tab had by itself leads to it (what a tab of Apps or of Skills is opened on is no tab: a connector's page in Apps, or the intent's own). One under @TabsThatStandAlone (Calendar) is an app of its own here all the same.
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
    const under = id => `EXISTS (SELECT 1 FROM mench.links x WHERE x.entity_in = ${Number(id) || 0} AND x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL)`;
    const rows = await mench.entities(q, { id: [...of.keys(), ...Object.keys(ROWS).map(b => Number(lists[b]))].filter(Boolean) }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, ${under(lists.requirememberapps)} AS members, ${HIDDEN} AS hidden, EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated`, 'lower(u.name)'), handleOf = b => (rows.find(r => Number(r.id) === Number(lists[b])) || {}).handle;
    return new Map(rows.filter(r => of.has(Number(r.id)) && !r.hidden && isOpen(of.get(Number(r.id)))).map(r => { const b = of.get(Number(r.id)), { intent, entity } = stand.on, at = to => (to ? spelled(to, b, handleOf) : undefined);
      return [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: { intent: at(intent.has(b) && (APP_OPEN[b] || ON.intent(b))), entity: at(entity.has(b) && ON.entity(b)) }, needs: intent.get(b) || 0, only: b === 'sheet' ? 'sheet' : kinds.get(entity.get(b)) || '', asks: howOf(b) === 'inside', members: !!r.members, gated: r.gated ? b : '' }]; }));
  });
  // Where each live app a reference can name is loaded, by the handle the app has today: { to, app: what it is called, gated }. An app that opens
  // on an intent is loaded with the intent that names it ({intent}), any other at its own page. The page draws this as a second link beside the
  // reference (page/intents.js): the reference itself leads to the entity, as every other does. Left out: an intent's own page,
  // which is where the reader is, and the pages that sign in and out. `gated`: it needs a superpower, said by the handle it was born with (rights.js opens).
  const NO_LOAD = new Set(['login', 'logout']);
  async function appsOnIntent() {
    const at = drawn().filter(b => isOpen(b) && !NO_LOAD.has(b)).map(b => [b, /^\/[^:{]+\{intent\}/.test(APP_OPEN[b] || '') ? APP_OPEN[b] : hasPage(b) ? '/' + b : '']).filter(([, to]) => to);
    const ids = await born.idsOf(q, [...at.map(([b]) => b), ...Object.keys(ROWS), 'AppReads']), idOf = b => Number(ids[b] || ids[b.toLowerCase()]) || 0;
    const rows = await mench.entities(q, { id: [...at.map(([b]) => b), ...Object.keys(ROWS)].map(idOf).filter(Boolean) }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated`), handleOf = b => (rows.find(x => Number(x.id) === idOf(b)) || {}).handle;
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
  /* What this code draws, by the handle an app was born with. `page`: a page at the app's own handle, in the App Store and in any menu, or
     a tab of the app in whose row of tabs it stands. `inside`: a window, or a page of the intent or the entity it is opened
     on, and the home page. What an app is, its description on Mench says */
  const DRAWN = {
    page: 'chromeextension loginas mydata aichats credentials recentlycreated fork allmodels listings people reservations workspaces customfields ' +
      'today geniehome taskmapper genieai domains operations financials contextserver shareresults modelarena distill knowledgesources superpowers customagents ' +
      'context duplicatecontacts channels backgroundview testcases api allaiagents firststeps feed aiusage ' +
      'whotofollow login logout stats apps search saved moderation history sourceduplicates messages tasks calendar paypalinvoice agreements ' +
      'drive listingchannels licenses homefile listingstudio directrentals multicalendar unassign expenses inventory payroll reconciliation pacereport hostreports geniebilling geniescorecard yourstay upsells pmsimporter skill loops',
    inside: 'post profile newidea newsource ideaeditor sourceeditor home media json doc up community tree slide treemap sheet forms presentation' };
  const SCREENS = new Map(Object.entries(DRAWN).flatMap(([how, list]) => list.split(' ').map(b => [b, how])));
  // An app this code draws nothing of has a page all the same where an intent on Mench says what it shows (apps/7938657.js), a tab where its entity stands among the tabs of another
  const howOf = b => { const how = SCREENS.get(b) || (sayings().has(b) ? 'page' : undefined); return how === 'page' && overOf(b) ? 'tab' : how; }, drawn = () => [...SCREENS.keys(), ...[...sayings().keys()].filter(b => !SCREENS.has(b))];
  /* Whether an app is open is Mench's to say as well. One this code draws is live, unless it was placed in another group of @AppStoreGroups (ready to build, waiting, to retire):
     then it is closed to everyone, with all it does, until it is taken out of there. One under a superpower is open to whoever was given it (rights.js). What this code draws nothing
     of, and stands in no group, is no app of this Mench. Read when an interaction changes any of it, and kept: every menu asks */
  const GROUPS = new Map(Object.entries(MENUS.AppStoreGroups).filter(([k]) => k !== '_').map(([k, b]) => [b.toLowerCase(), k]));
  // what else Mench says of an app by listing it: the tabs that are apps by themselves too, those that are there only while they have something (or for whoever has the key action their link names), the apps an intent that names them begins (its button Start
  // opens the app, where it leads nowhere further), and those that open on an intent or on an entity
  const LISTS = { alone: 'TabsThatStandAlone', any: 'TabsWhileThereAreAny', begins: 'AppsAnIntentBegins', intent: 'AppsThatOpenOnAnIntent', entity: 'AppsThatOpenOnAnEntity' };
  const typed = app => Object.keys(KEYS[ROWS[app].toLowerCase()] || {});
  let stand = { group: new Map(), gated: new Set(), tabs: tabsOf(Object.keys(ROWS).map(app => [app, typed(app)])), were: new Map(), alone: new Set(), any: new Map(), begins: new Set(), on: { intent: new Map(), entity: new Map() } };
  const lookApps = async () => { stand = await made('where each app stands', async () => {
    const ids = await born.idsOf(q, [...GROUPS.keys(), ...Object.values(ROWS), ...Object.values(LISTS)]), idOf = h => Number(ids[h.toLowerCase()]) || 0, keyOf = new Map([...GROUPS].filter(([b]) => ids[b]).map(([b, k]) => [Number(ids[b]), k])), powers = (await mench.entities(q, { if: `${born.BORN('u')} LIKE 'superpowerof%'` }, 'u.id')).map(r => Number(r.id));
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...new Set([...keyOf.keys(), ...powers, ...[...Object.values(ROWS), ...Object.values(LISTS)].map(idOf)])].filter(Boolean), type: pub.INCLUDE, alone: true }, `${born.BORN('u')} AS born, u.id, l.entity_in AS at, l.value`, listOrder.UNDER('l'));
    const under = h => rows.filter(r => idOf(h) && Number(r.at) === idOf(h)), names = h => new Set(under(h).map(r => r.born)), takes = h => new Map(under(h).map(r => [r.born, isRef(r.value) ? Number(String(r.value).slice(1)) : 0]));
    const tabs = tabsOf(Object.keys(ROWS).map(app => [app, idOf(ROWS[app]) ? under(ROWS[app]).map(r => r.born) : typed(app)])), inRows = new Set(Object.values(ROWS).map(idOf)), bornAs = new Map(rows.filter(r => inRows.has(Number(r.at)) && tabs.has(r.born)).map(r => [Number(r.id), r.born])), OLD = "lower(substr(split_part(c.value, E'\\n', 1), 2))";
    // every handle a tab had before, and has no more: a link that was given to somebody opens it by that one (page/start.js, WERE)
    const were = bornAs.size ? await mench.interactions(q, { with: { u: 'entity_in' }, entity_in: [...bornAs.keys()], type: ENTITY, if: OLD + ' <> lower(u.handle)' }, `DISTINCT ${OLD} AS handle, c.entity_in AS id`) : [];
    const any = takes(LISTS.any), seers = [...any.values()].filter(Boolean), keys = new Map((seers.length ? await mench.entities(q, { id: seers }, `u.id, ${born.BORN('u')} AS born`) : []).map(r => [Number(r.id), r.born]));
    return { group: new Map(rows.filter(r => keyOf.has(Number(r.at))).map(r => [r.born, keyOf.get(Number(r.at))])), gated: new Set(rows.filter(r => powers.includes(Number(r.at))).map(r => r.born)),
      tabs, were: new Map(were.map(r => [r.handle, bornAs.get(Number(r.id))]).filter(([h, b]) => h && b && h !== b)), alone: names(LISTS.alone), any: new Map([...any].map(([b, id]) => [b, keys.get(id) || ''])), begins: names(LISTS.begins), on: { intent: takes(LISTS.intent), entity: takes(LISTS.entity) } }; }); };
  /** what the page is told of it, with every other name: the menu of tabs of each app, those whose tabs are parts of one page (`whole`), and which tabs stand alone or only while they have something (`sees`: the key action that sees one
      always), and which tab a handle of before was (`were`). A tab that is no app goes by the word this code has for it */
  const keyed = b => Object.values(ROWS).map(menu => (KEYS[menu.toLowerCase()] || {})[b]).find(Boolean) || b;
  const tabsNow = () => ({ rows: ROWS, whole: WHOLE, alone: [...stand.alone], any: [...stand.any.keys()].map(keyed), sees: Object.fromEntries([...stand.any].filter(x => x[1]).map(([b, by]) => [keyed(b), by])), were: Object.fromEntries(stand.were) });
  const isOpen = b => (stand.group.get(b) || 'live') === 'live';
  // why an app is shut to somebody, in words, or ''. Whoever is not signed in is told to sign in, where they come to
  const shutTo = (me, b) => (!b ? '' : !isOpen(b) ? Sx('SayThisAppIsClosedForNow', "This {app} is closed for now") : me && stand.gated.has(b) && !opens(me, b) ? refused() : '');
  // whether this code draws a page for an app, by the handle it was born with; `alone`: one of its own, which a menu can lead to, and no tab of another app
  const hasPage = (b, alone) => (howOf(b) === 'page' || (!alone && howOf(b) === 'tab')) && isOpen(b);
  // Every app Mench lists under @apps that is no connector, each with where it stands here: what Apps and the left menus choose from
  async function views() {
    // an app and the lists it is under are known by the handles they were born with, so a renamed app keeps its page and its place
    const rows = await q(`SELECT u.id, u.handle, ${born.BORN('u')} AS born, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL) AS groups,
        ARRAY(SELECT g.name FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powers,
        ARRAY(SELECT x.entity_in FROM mench.links x WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS ids,
        ${HIDDEN} AS hidden, EXISTS (SELECT 1 FROM mench.links x JOIN mench.links gx ON gx.entity_out = x.entity_in AND gx.entity_in = $3 AND gx.type = ${pub.INCLUDE} AND gx.intent_in IS NULL AND gx.intent_out IS NULL
          WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS connector
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = ${pub.INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.id <> $1      -- placed under @apps: another kind of link is not
        AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.entity_out = u.id AND c.entity_in = ANY($2))         -- a person listed under @apps is not an app
      ORDER BY lower(u.name)`, [APPS_HOME, [EMAIL, PHONE], (await born.idOf(q, 'ConnectorGroups')) || 0]);
    const talks = new Map((await ai.apps()).map(a => [a.id, a]));                       // the AI apps: live where this code can speak to them, or need no key of their own
    // Apps and connectors are apart. An app that needs a connection to something outside Mench is a connector, and is in
    // Connectors alone, not in the App Store: an AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok:
    // Connectors lists them under AI Models), and any app placed in one of Connectors' groups. What works on Mench itself
    // (stats, sheets, messages, All AI Agents, which asks the member's own connections) stays an app. Its page and its place
    // on Mench are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    const fid = await born.idOf(q, 'FeaturedApps'), featured = new Map(fid ? (await mench.links(q, { entity_in: fid, type: pub.INCLUDE, alone: true }, 'entity_out', listOrder.UNDER(''))).map((x, i) => [Number(x.entity_out), i + 1]) : []);
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no intent)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), how = howOf(r.born), paged = how === 'page', speaks = !!bot && !!(bot.service || bot.all || bot.every || bot.makes),
        status = stand.group.get(r.born) || (how || speaks ? 'live' : ''), live = status === 'live', power = (r.powers || [])[0] || '';      // the superpower it needs, by the name Mench gives it today
      // a page's address is the handle of its app, as Mench spells it today
      return { id: Number(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, status, href: !live ? '' : r.born === 'home' ? '/' : paged ? '/' + r.handle.toLowerCase() : bot ? '/@' + r.handle : '', power, ai: !!bot || undefined, tab: (live && how === 'tab') || undefined,      // tab: a part of another app, which its address leads to
        hidden: r.hidden === true, members: r.groups.includes('requirememberapps'), featured: featured.get(Number(r.id)) || 0, scheduled: r.groups.includes('cronjobs'),      // featured: its place on @FeaturedApps, from 1
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {intent} or {entity} in it, or what the page does with them
        open: !live || paged ? '' : bot ? 'ask:{intent}' : spelled(APP_OPEN[r.born] || '', r.born, () => r.handle) }; })
      .map(a => ({ ...a, inputs: a.open ? ['intent', 'entity'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    return apps.filter(a => a.status && !connectors.has(a.id));
  }
  // The same for one reader. Members see the ones that are live, and one under a superpower who was given it (rights.js). Whoever may place any entity, and so an app in a group of the store, sees every group: it is the list of what is left to bring over
  async function apps(site, me) {
    const admin = may(me, 'MayPlaceEntities'), any = may(me, 'MayOpenLimitedIntents'), all = await views(), shut = new Set(); for (const a of all) { const d = !any && sayings().get(a.born); if (d && d.limits && !(await said.opens(a.born, me))) shut.add(a.id); }      // one whose page is kept to some is listed for them alone
    const real = all.filter(a => !shut.has(a.id));
    return { admin, apps: real.filter(a => (admin || (a.status === 'live' && (a.href || a.open) && !a.hidden)) && (!a.power || opens(me, a.born))).map(({ born: _, members: __, ...a }) => a) };
  }
  /* ---------- everything Mench can do ---------- */
  const DOES = ['agent', 'connector', 'view', 'skill', 'loop'], low = v => String(v || '').toLowerCase(), few = (v, most) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
  const listed = a => !a.hidden && (a.status === undefined || a.status === 'live');      // what Apps lists for everyone: one that is hidden or not live yet is told an administrator alone
  const inPlace = a => !a.waits && (!a.does.includes('loop') || (a.ok && !a.paused));      // of what Skills lists: a skill in force, and a loop that runs at its times
  // The connectors and the agents: which of them is an agent, Mench says (`agent`, of a group and of one app). The AI models stand in a group of their own: what Mench lists there and is no AI model is none of them
  const connectors = (services, models) => { const g = ((services && services.groups) || []).find(x => x.models), of = new Set((models || []).map(m => m.id)), leads = new Set(((services && services.groups) || []).filter(x => x.agent).map(x => x.handle)), is = agent => [agent ? 'agent' : 'connector'];
    return [...(models || []).map(m => ({ ...m, does: is(!g || g.agent), model: true, group: g ? g.handle : undefined })), ...((services && services.list) || []).filter(p => !of.has(p.id) && !(g && p.group === g.handle)).map(({ acts, skill, adapter, agent, ...p }) => ({ ...p, does: is(agent || leads.has(p.group)) }))]; };
  // `edits`: this member may change it, as its writer or as an administrator; what a connection brought in is changed where it came from
  const asSkill = me => s => ({ does: ['skill'], tag: s.tag, name: s.name || '', about: few(s.when || s.how, 200), in: s.in, core: s.core, waits: s.waits, every: s.every, listings: s.listings, tags: s.tags.length ? s.tags : undefined, under: s.under, place: s.place, from: s.by.connection, edits: s.mine || (may(me, 'MayChangeIntents') && !s.by.connection) || undefined,
    ...(s.waits ? { when: s.when, how: s.how, by: s.by, mine: s.mine, time: s.time, version: s.version } : {}) });      // (one that waits for a yes is read whole where it is given)
  const asLoop = me => l => ({ does: ['loop'], tag: l.tag, name: l.name || '', about: few(l.about, 200), says: l.says, cron: l.cron, often: l.often, next: l.next, last: l.last, paused: l.paused, state: l.state, stands: l.stands, ours: l.ours, every: l.every, ok: l.ok, limited: l.limited, edits: (!l.limited && (l.mine || mayAll(me))) || undefined });
  // One app for each entity and each intent, with everything it does
  const joined = lists => { const by = new Map(); for (const a of lists.flat()) { const key = a.tag ? '#' + low(a.tag) : '@' + low(a.handle), had = by.get(key); by.set(key, had ? { ...had, ...a, about: had.about || a.about, does: DOES.filter(d => had.does.includes(d) || a.does.includes(d)) } : a); } return [...by.values()]; };
  // What each kind gives is read by itself: where one cannot be read just now the other is listed, and `short` says which is missing
  const reading = () => { const short = new Set(); return { short, from: (does, work) => Promise.resolve().then(work).catch(e => { console.error('[apps] the ' + does + 's could not be read: ' + (e && e.message)); short.add(does); return null; }) }; };
  // GET /api/apps: every app this reader has (a tab of another app is no app beside it), and the groups the page narrows the connectors by
  async function store(site, me) {
    const here = me && !me.viaKey ? me : null, { short, from } = reading();
    const [own, services, models] = await Promise.all([apps(site, me), from('connector', () => parts.services(me)), from('connector', () => parts.models(here))]);
    return { ok: true, admin: own.admin, blocks: own.admin ? BLOCK : undefined, connects: !!(services && services.may), short: short.size ? [...short] : undefined, groups: (services && services.groups) || [],
      apps: joined([own.apps.filter(a => a.status !== 'live' || a.href || a.open).map(a => ({ ...a, does: ['view'] })), connectors(services, models)]) };
  }
  // GET /api/skills: what Mench knows how to do and what runs by itself, as far as this reader reads it, those that wait for a yes among them, and what the page narrows the skills by: their spaces, listings and tags
  async function known(site, me) {
    if (!me) return { signin: true };
    const here = !me.viaKey ? me : null, { short, from } = reading(), [skills, loops] = await Promise.all([here ? from('skill', () => parts.skills(here)) : null, from('loop', () => parts.loops(me))]), k = skills || {};
    return { ok: true, short: short.size ? [...short] : undefined, loading: k.loading || undefined, spaces: k.spaces || [], listings: k.listings || [], tags: k.tags || [], kind: k.kind || undefined, intents: joined([(k.skills || []).map(asSkill(me)), (loops || []).map(asLoop(me))]) };
  }
  const count = async (site, me) => (await store(site, me)).apps.filter(listed).length, knows = async (site, me) => (await known(site, me)).intents.filter(inPlace).length;
  // What a view does, in full: the intent about it among those that say what each app does (#SeeWhatEachAppDoes, in its groups). One that names several apps is about the last, on the lines that wire it
  const saidOf = async id => { const root = (await born.intentsOf(q, ['SeeWhatEachAppDoes'])).get('seewhateachappdoes'); if (!root) return null;
    const rows = await q(`WITH of AS (SELECT a.intent_out AS id FROM mench.links a WHERE a.type = $2 AND a.intent_out IS NOT NULL AND (a.intent_in = $1 OR a.intent_in IN (SELECT b.intent_out FROM mench.links b WHERE b.intent_in = $1 AND b.type = $2 AND b.intent_out IS NOT NULL)))
      SELECT m.intent_in AS id, (SELECT array_agg(x.entity_in ORDER BY x.num NULLS LAST, x.id) FROM mench.links x WHERE x.intent_in = m.intent_in AND x.type = $4 AND x.entity_in IS NOT NULL AND x.intent_out IS NULL AND x.entity_out IS NULL) AS refs
      FROM mench.links m WHERE m.entity_in = $3 AND m.type = $4 AND m.intent_out IS NULL AND m.entity_out IS NULL AND m.intent_in IN (SELECT id FROM of) ORDER BY m.intent_in`, [root, NEXT, id, MENTION]);
    const best = rows.find(r => Number((r.refs || []).at(-1)) === Number(id)) || rows.find(r => (r.refs || []).length === 1); return best ? parts.reads(Number(best.id)) : null; };
  /* GET /api/apps/@Handle: one entity's app. `app` is what `store` lists of it, whole; then the same of every one: who made it (`by`), since when, who may open it (`open`), and the skills and loops
     whose intents reference it (`with`). And what it does: `says` of a view, `connections` or `model` of a connector, with `acts`, what an AI model can do through it; and `code`, the files that are its own */
  async function one(site, me, asked, req) {
    const here = me && !me.viaKey ? me : null, key = low(String(asked || '').trim().replace(/^@/, '')); if (!/^[a-z0-9_]{1,60}$/.test(key)) return null;
    const { from } = reading(), [own, services, models, knows] = await Promise.all([apps(site, me), from('connector', () => parts.services(me, key)), from('connector', () => parts.models(here)), here ? from('skill', () => parts.skills(here)) : null]);
    const view = own.apps.find(a => low(a.handle) === key), link = connectors(services, models).find(a => low(a.handle) === key), app = joined([view ? [{ ...view, does: ['view'] }] : [], link ? [link] : []])[0]; if (!app) return me ? null : { signin: true };
    const service = link && !link.model ? services.list.find(p => p.id === link.id) : null, lists = await born.idsOf(q, ['RequireMemberApps']);
    const [[u], says, again, connections, model] = await Promise.all([
      mench.entities(q, { with: { u2: 'creator' }, id: app.id, given: { x: Number(lists.requirememberapps) || 0 } }, `coalesce(u.bio, '') AS about, u2.handle, coalesce(nullif(u2.name, ''), u2.handle) AS name, (SELECT c.time FROM mench.interactions c WHERE c.id = u.id) AS since, EXISTS (SELECT 1 FROM mench.links x WHERE x.entity_in = :x AND x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS members`),
      view ? saidOf(app.id).catch(() => null) : null, me ? from('loop', () => parts.loops(me, app.id)) : null, service ? parts.connections(site, me, service.handle, req) : undefined, link && link.model ? parts.model(here, req, link.handle) : undefined]);
    const g = link && ((services && services.groups) || []).find(x => x.handle === link.group), at = '@' + app.handle, can = service && service.acts ? parts.acts(service.adapter) : [];      // can: what an AI model can do through it, each told by an intent of its own
    return { ok: true, app: { ...app, about: u ? u.about : app.about }, by: u ? { handle: u.handle, name: u.name } : undefined, since: u ? u.since : undefined, open: view && view.power ? { kind: 'power', name: view.power } : { kind: link || (u && u.members) ? 'members' : 'everyone' },
      with: joined([((knows && knows.skills) || []).filter(s => (s.tags || []).includes(at) && !can.some(a => a.tag === s.tag)).map(asSkill(me)), (again || []).map(asLoop(me))]), group: g ? { handle: g.handle, name: g.name } : undefined, says: says || undefined, connects: service ? !!services.may : undefined, connections, model, acts: service && service.acts ? can : undefined, code: code.of(app.id).filter(f => !/\.test\./.test(f)).map(f => ({ file: f, to: code.address(f) })) };
  }
  // the app a tab stands in, by the handles both were born with; and where an app that this code draws is opened, by the handles Mench gives today
  const placeOf = (b, handleOf, on = '') => spelled('/' + b + on, b, handleOf);
  // the apps the page draws something of: not one that is a row of tabs, or nothing but the address of a tab of an entity's page (Community, Up), and not the two the server answers itself
  const screens = () => [...SCREENS.keys()].filter(b => !ROWS[b] && !/\?tab=/.test(APP_OPEN[b] || '') && !['logout', 'json'].includes(b));
  return { appsOnIntent, opensOn, drawn, screens, howOf, hasPage, overOf, placeOf, shutTo, lookApps, tabsNow, views, apps, store, known, one, count, knows };
};
