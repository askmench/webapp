// App 6287 on mench.com: the App Store (@apps).
// Every app the ledger lists under @apps, with what each says of itself there and how it stands: live, in the making, or kept to some.
'use strict';
const born = require('../born'), ledgerOrder = require('../ledgerorder'), pub = require('../publish'), { made } = require('../memory');
const { INPUTS_NOTHING, INPUTS_ENTITY, INPUTS_INTENT, INPUTS_TWO_INTENTS, INPUTS_BOTH, INPUTS_EITHER } = require('../ids');
const Sx = require('../say');
const { opens, refused } = require('../rights'), { MENUS } = require('../menus');

module.exports = ({ APPS_HOME, EMAIL, PHONE, ai, holds, isAdmin, q }) => {
  // What an app asks for when it opens: the lists under @AppInputs, each an entity on the ledger. An app under one of them is
  // opened with that: one entity, one intent, two intents, an intent and an entity, or either an intent or an entity.
  const INPUTS = { [INPUTS_NOTHING]: '', [INPUTS_ENTITY]: 'entity', [INPUTS_INTENT]: 'intent', [INPUTS_TWO_INTENTS]: 'intent intent', [INPUTS_BOTH]: 'intent entity', [INPUTS_EITHER]: 'intent|entity' };
  // An app that was given an intent or an entity has it behind its own address, called as Mench calls it: /app/Hashtag, /app/@Handle. One form for
  // every app; the page writes and reads the same (page/start.js, appOn and onOf).
  const ON = { intent: b => '/' + b + '/{intent}', entity: b => '/' + b + '/@{entity}' };
  // Which apps take one, and where the ones open that have no address of their own. {Followers} and {Followings} are the entries of a profile's menu, by the handles the
  // ledger gives them. Tasks opens a task in its window over the list, and Loops a loop in its place. Domains asks for nothing: an intent that names it leads to the maker of a site
  const APP_OPEN = { ...Object.fromEntries(['forms', 'presentation', 'doc', 'json', 'sheet', 'tasks', 'loops', 'domains'].map(b => [b, ON.intent(b)])), tree: '/{intent}', treemap: 'map:{intent}', up: '/@{entity}?tab={Followings}', community: '/@{entity}?tab={Followers}',
    // every view is an app: an intent's page and an entity's page open on what they are given, and the windows that write an intent or an
    // entity open as windows (new: and edit:, see appEnter in the page's code)
    post: '/{intent}', profile: '/@{entity}', newidea: 'new:intent', newsource: 'new:entity', ideaeditor: 'edit:{intent}', sourceeditor: 'edit:@{entity}' };
  const BEGINS = new Set(['domains']);                        // an intent that names one and leads nowhere further is begun there: its button Start opens the app
  // an address of this code's as the site has it now: an app's page is at the handle the ledger gives the app today
  const spelled = (to, b, handle) => to.replace(new RegExp('^/' + b + '(?=[/?])', 'i'), '/' + String(handle).toLowerCase());
  /* An app opened on one intent or one entity, as a left menu pins it (pins.js): Documents on #about, Tasks on one space. By the handle each
     was born with, whether it opens on an intent (`intent`: one said above does, without a word here) and on an entity (`entity`).
       needs   what the intent references for it, by the handle that was born with, where not every intent will do
       only    'space': an entity that is a space its reader opens. 'person': one that is a member. 'sheet': an intent whose sheet they may open */
  const OPENS_ON = { doc: {}, presentation: {}, json: {}, sheet: { only: 'sheet' }, forms: { needs: 'start' }, loops: { needs: 'Loops' }, tasks: { needs: 'ToDo', entity: true, only: 'space' },
    workspaces: { entity: true, only: 'space' }, messages: { entity: true, only: 'person' }, context: { intent: true, entity: true }, history: { intent: true, entity: true } };
  // They are read with what the ledger says of each: { id, handle, name, cover, about, on: { intent, entity }, needs: an id, only, asks: it opens on something or not at all, members, gated }
  const opensOn = () => made('the apps that open on an intent or an entity', async () => {
    const lists = await born.idsOf(q, [...Object.keys(OPENS_ON), ...Object.values(OPENS_ON).map(o => o.needs).filter(Boolean), 'RequireMemberApps', 'HiddenApp', 'HiddenApps']), of = new Map(Object.keys(OPENS_ON).map(b => [Number(lists[b]) || 0, b]));
    const under = id => `EXISTS (SELECT 1 FROM mench.links x WHERE x.entity_in = ${Number(id) || 0} AND x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL)`;
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, ${under(lists.requirememberapps)} AS members, ${under(lists.hiddenapp)} OR ${under(lists.hiddenapps)} AS hidden,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
      FROM mench.entities u WHERE u.id = ANY($1::bigint[]) ORDER BY lower(u.name)`, [[...of.keys()].filter(Boolean)]);
    return new Map(rows.filter(r => !r.hidden && isOpen(of.get(Number(r.id)))).map(r => { const b = of.get(Number(r.id)), o = OPENS_ON[b], intent = o.intent ? ON.intent(b) : APP_OPEN[b], at = to => (to ? spelled(to, b, r.handle) : undefined);
      return [Number(r.id), { id: Number(r.id), handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: { intent: at(intent), entity: at(o.entity && ON.entity(b)) }, needs: o.needs ? Number(lists[o.needs.toLowerCase()]) || 0 : 0, only: o.only || '', asks: SCREENS.get(b) !== 'page', members: !!r.members, gated: r.gated ? b : '' }]; }));
  });
  // Where each live app a reference can name is loaded, by the handle the app has today: { to, app: what it is called, gated }. An app that opens
  // on an intent is loaded with the intent that names it ({intent}), any other at its own page. The page draws this as a second link beside the
  // reference (page/intents.js): the reference itself leads to the entity, as every other does. Left out: the walk and an intent's own page,
  // which are where the reader is, and the pages that sign in and out. `gated`: it needs a superpower, said by the handle it was born with (rights.js opens).
  const NO_LOAD = new Set(['login', 'logout']);
  async function appsOnIntent() {
    const at = [...SCREENS.keys()].filter(b => isOpen(b) && !NO_LOAD.has(b)).map(b => [b, /^\/[^:{]+\{intent\}/.test(APP_OPEN[b] || '') ? APP_OPEN[b] : hasPage(b) ? '/' + b : '']).filter(([, to]) => to);
    const ids = await born.idsOf(q, [...at.map(([b]) => b), 'AppReads']), idOf = b => Number(ids[b] || ids[b.toLowerCase()]) || 0;
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
      FROM mench.entities u WHERE u.id = ANY($1::bigint[])`, [at.map(([b]) => idOf(b)).filter(Boolean)]);
    const out = {}, opens = new Map();
    for (const [b, to] of at) {
      const r = rows.find(x => Number(x.id) === idOf(b)); if (!r) continue;
      const one = { to: to.includes('{') ? spelled(to, b, r.handle) : '/' + String(r.handle).toLowerCase(), app: r.name, gated: r.gated ? b : undefined, begins: BEGINS.has(b) || undefined };
      out[String(r.handle).toLowerCase()] = one;
      if (to.includes('{')) opens.set(Number(r.id), one);
    }
    // What an app reads beside itself: an entity an app holds by a link of the type @AppReads has that app loaded beside it too, with the
    // intent. Tasks reads the entity that makes an intent a task, so beside an intent's @ToDo that task is loaded in Tasks. The ledger says
    // which: a link from another app to another entity adds one, with no change here. An app's own handle is never taken by
    // this.
    const reads = Number(ids.appreads) || 0;
    if (reads && opens.size) for (const r of await q(`SELECT l.entity_in AS app, u.handle FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
        WHERE l.type = $1 AND l.entity_in = ANY($2::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [reads, [...opens.keys()]])) {
      const k = String(r.handle).toLowerCase(); if (!out[k]) out[k] = opens.get(Number(r.app)); }
    return out;
  }
  /* What this code draws, by the handle an app was born with. `page`: a page at the app's own handle, in the App Store and in any menu. `tab`: a tab of another app (TAB_OF,
     page/start.js), which its own address leads to: that app stands for it in the App Store and in every menu. `inside`: a window, or a page of the intent or the entity it is opened
     on, and the home page. What an app is, its description on the ledger says */
  const DRAWN = {
    page: 'chromeextension loginas mydata aichats credentials recentlycreated fork allmodels listings people reservations workspaces geniebilling customfields ' +
      'taskmapper skill genieai domains supplyorders contextserver shareresults modelarena distill knowledgesources superpowers customagents ' +
      'context duplicatecontacts payroll channels backgroundview testcases loops api allaiagents firststeps feed aiusage pmsimporter ' +
      'whotofollow login logout stats apps search saved moderation history sourceduplicates messages tasks notifications calendar paypalinvoice agreements ' +
      'drive',
    tab: 'listingchannels licenses directrentals multicalendar unassign',
    inside: 'post profile newidea newsource ideaeditor sourceeditor home ideation media json doc checkmy up community tree treemap sheet forms presentation' };
  const SCREENS = new Map(Object.entries(DRAWN).flatMap(([how, list]) => list.split(' ').map(b => [b, how])));
  /* Whether an app is open is the ledger's to say as well. One this code draws is live, unless it was placed in another group of @AppStoreGroups (ready to build, waiting, to retire):
     then it is closed to everyone, with all it does, until it is taken out of there. One under a superpower is open to whoever was given it (rights.js). What this code draws nothing
     of, and stands in no group, is no app of this Mench. Read when a chain changes any of it, and kept: every menu asks */
  const GROUPS = new Map(Object.entries(MENUS.AppStoreGroups).filter(([k]) => k !== '_').map(([k, b]) => [b.toLowerCase(), k]));
  let stand = { group: new Map(), gated: new Set() };
  const lookApps = async () => { stand = await made('where each app stands', async () => {
    const ids = await born.idsOf(q, [...GROUPS.keys()]), keyOf = new Map([...GROUPS].filter(([b]) => ids[b]).map(([b, k]) => [Number(ids[b]), k])), powers = (await q(`SELECT u.id FROM mench.entities u WHERE ${born.BORN('u')} LIKE 'superpowerof%'`)).map(r => Number(r.id));
    const rows = await q(`SELECT ${born.BORN('u')} AS born, x.entity_in AS at FROM mench.links x JOIN mench.entities u ON u.id = x.entity_out WHERE x.entity_in = ANY($1::bigint[]) AND x.type = $2 AND x.intent_in IS NULL AND x.intent_out IS NULL ORDER BY x.id`, [[...keyOf.keys(), ...powers], pub.INCLUDE]);
    return { group: new Map(rows.filter(r => keyOf.has(Number(r.at))).map(r => [r.born, keyOf.get(Number(r.at))])), gated: new Set(rows.filter(r => powers.includes(Number(r.at))).map(r => r.born)) }; }); };
  const isOpen = b => (stand.group.get(b) || 'live') === 'live';
  // why an app is shut to somebody, in words, or ''. Whoever is not signed in is told to sign in, where they come to
  const shutTo = (me, b) => (!b ? '' : !isOpen(b) ? Sx('SayThisAppIsClosedForNow', "This {app} is closed for now") : me && stand.gated.has(b) && !opens(me, b) ? refused() : '');
  // whether this code draws a page for an app, by the handle it was born with; `alone`: one of its own, which a menu can lead to, and no tab of another app
  const hasPage = (b, alone) => (SCREENS.get(b) === 'page' || (!alone && SCREENS.get(b) === 'tab')) && isOpen(b);
  // The apps of the old platform, read from the ledger (the entities under @apps), each with where it stands here.
  // Members see the ones that are live. The members in ADMINS see all of them: it is the list of what is left to bring over.
  async function apps(site, me) {
    const admin = !!me && isAdmin(me);
    // an app and the lists it is under are known by the handles they were born with, so a renamed app keeps its page and its place
    const rows = await q(`SELECT u.id, u.handle, ${born.BORN('u')} AS born, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\n', 1) AS about,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL) AS groups,
        ARRAY(SELECT g.name FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powers,
        ARRAY(SELECT ${born.BORN('g')} FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.intent_in IS NULL AND x.intent_out IS NULL AND ${born.BORN('g')} LIKE 'superpowerof%' ORDER BY x.id LIMIT 1) AS powerborn,
        ARRAY(SELECT x.entity_in FROM mench.links x WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS ids,
        EXISTS (SELECT 1 FROM mench.links x JOIN mench.links gx ON gx.entity_out = x.entity_in AND gx.entity_in = $3 AND gx.type = ${pub.INCLUDE} AND gx.intent_in IS NULL AND gx.intent_out IS NULL
          WHERE x.entity_out = u.id AND x.type = ${pub.INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS connector
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = ${pub.INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.id <> $1      -- placed under @apps: another kind of link (a site that blocks @apps from its menu) is not
        AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.entity_out = u.id AND c.entity_in = ANY($2))         -- a person listed under @apps is not an app
      ORDER BY lower(u.name)`, [APPS_HOME, [EMAIL, PHONE], (await born.idOf(q, 'ConnectorGroups')) || 0]);
    const talks = new Map((await ai.apps()).map(a => [a.id, a]));                       // the AI apps: live where this code can speak to them, or need no key of their own
    // Apps and connectors are apart. An app that needs a connection to something outside Mench is a connector, and is in
    // Connectors alone, not in the App Store: an AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok:
    // Connectors lists them under AI Models), and any app placed in one of Connectors' groups. What works on Mench itself
    // (stats, sheets, messages, All AI Agents, which asks the member's own connections) stays an app. Its page and its place
    // on the ledger are as they were.
    const connector = r => r.connector === true || !!(talks.get(Number(r.id)) || {}).service;
    const fid = await born.idOf(q, 'FeaturedApps'), featured = new Map(fid ? (await q(`SELECT entity_out FROM mench.links WHERE entity_in = $1 AND type = $2 AND intent_in IS NULL AND intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('')}`, [fid, pub.INCLUDE])).map((x, i) => [Number(x.entity_out), i + 1]) : []);
    // an app with a page of its own opens that page, an AI app among them (All AI Agents asks for no intent)
    const connectors = new Set(rows.filter(connector).map(r => Number(r.id)));
    const apps = rows.map(r => { const bot = talks.get(Number(r.id)), how = SCREENS.get(r.born), paged = how === 'page', speaks = !!bot && !!(bot.service || bot.all || bot.every || bot.makes),
        status = stand.group.get(r.born) || (how || speaks ? 'live' : ''), live = status === 'live', power = (r.powers || [])[0] || '', powerBorn = (r.powerborn || [])[0] || '';      // the superpower it needs, by the name the ledger gives it today
      // a page's address is the handle of its app, as the ledger spells it today
      return { id: Number(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, status, href: !live ? '' : r.born === 'home' ? '/' : paged ? '/' + r.handle.toLowerCase() : bot ? '/@' + r.handle : '', power, powerBorn, ai: !!bot || undefined,
        hidden: r.groups.some(g => /^hiddenapps?$/.test(g)), featured: featured.get(Number(r.id)) || 0, scheduled: r.groups.includes('cronjobs'),      // featured: its place on @FeaturedApps, from 1
        inputs: INPUTS[(r.ids || []).map(Number).find(id => INPUTS[id] !== undefined)] || '',
        // where the app opens once it has what it asks for: an address with {intent} or {entity} in it, or what the page does with them
        open: !live || paged ? '' : bot ? 'ask:{intent}' : APP_OPEN[r.born] || '' }; })
      .map(a => ({ ...a, inputs: a.open ? ['intent', 'entity'].filter(k => a.open.includes('{' + k + '}')).join(' ') : a.href ? '' : a.inputs }));      // what it is asked before it opens; an app that opens at its own address asks for nothing
    const real = apps.filter(a => a.status && !connectors.has(a.id)).map(({ powerBorn, ...a }) => ({ ...a, held: powerBorn === 'superpowerofideation' }));
    // An app under a superpower is an administrator's, but for the one superpower a member can hold today: Ideation, which
    // makes entities, so New Entity is in the App Store of a member who holds it
    const ideation = !admin && !!me && real.some(a => a.held && a.power) ? await holds(me.id, 'SuperpowerOfIdeation').catch(() => false) : false;
    return { admin, apps: (admin ? real : real.filter(a => a.status === 'live' && (a.href || a.open) && !a.hidden && (!a.power || (ideation && a.held) || opens(me, a.born)))).map(({ held, born: _, ...a }) => a) };
  }
  return { appsOnIntent, opensOn, SCREENS, hasPage, shutTo, lookApps, apps };
};
