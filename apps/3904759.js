// The left menus of Mench: what each holds, whose it is, and who may change it. What Mench is, in full: https://mench.com/about
//
// A menu is one entity on Mench. What stands under it, in the order of its numbers, is the menu: apps, intents and entities
// in one list, and after them its widgets. Nothing else adds to it or takes from it.
//
//     @LeftMenu              everyone's menu
//     @SiteLeftMenus     ->  a site's menu
//     @SpaceLeftMenus    ->  a space's menu on one site: it follows the space
//     the site           ->  each of those two: where it is used
//     @PersonalLeftMenus ->  what a member pinned and sorted on one site: they wrote it, and the link names the site (`@2738`)
//     @LeftMenuFrame     ->  the parts that stand around every menu (FRAME), each with the app that stands there under it
//     @PhoneBar          ->  the bar at the foot of a phone, in its order: @LeftMenu, which is the entries of whoever's menu it is, and of those parts the profile and the big button
//
// An app of a menu is placed under it, as anything is placed under a list. An intent or an entity is pinned there, by a link of the type
// @Pin, as a site pins an intent on its home. In a member's own everything is pinned, an app too, but for its widgets: a member pins
// anything, and that places nothing anywhere. A pin of theirs is on no list of what it is on, and their menu in no list of what they made (`unlisted`).
//
// A widget is a few lines of something, after the entries of the menu. Which there are is @LeftMenuWidgets': any entity that stands under it, and any
// intent whose words reference it, written by whoever the site works by (what each shows: apps/7661211.js). A menu turns one on by placing it, or
// pinning it where it is an intent, and off by a Block. That it is meant as a widget, the link says by naming @LeftMenuWidgets: so an app can be both, an
// entry of the menu and a widget under it, and the numbers say where things stand and nothing else.
//
// What such a link says besides, it says by naming an entity by its number, never by a word:
//
//     an app                 the intent or the entity is opened by it: Documents with #about, Tasks with one space (apps/3904759.pins.js). With none, on its own page
//     @LeftMenuSorted        in a member's own: it is the menu's underneath, and stands where they put it
//     @LeftMenuWidgets       it is no entry but a widget, on, or off where the link is a Block
//
// What is out of a menu, though the one underneath has it, is blocked from it: a Block from the menu to a widget, or in a member's own to an entry.
//
// An intent stands in a menu once, whichever app opens it; an entity once by itself and once with each app that opens it, since
// Tasks with a space and that space's page are two things.
//
// Which menu somebody has on a site: the closest, whole. Their space's, or that of the space above it; the site's; everyone's. A
// menu with no entry under it says nothing of the entries, and a widget a menu does not name is as the next one has it.
//
// And over it, what they changed themselves, for whoever was given their own menu to change (@MayChangeTheirWholeMenu, rights.js).
// What anybody else once changed is kept and not followed, and counts again when they may. A member's own menu is no copy: it holds what they pinned, where
// they put things and what they took out, so an entry the site adds or drops later reaches them as well. One they pinned stays whatever the site does; with
// no number it comes last, before their profile.
//
// The menu of a space is had by the people in it. In several spaces they have the menus of all, joined, the
// first space's on top; where one of those spaces stands above another, the one under counts, which is closer to them. Whoever
// runs a space keeps the menu they would have without it, and what the space's adds comes after: a manager who gives the
// cleaners four entries is not left with four.
//
// An entry is an app with a view, something of its own to open: a connector, a skill or a loop alone stands in no menu, and an app that
// became a tab of another is that other. Who is shown an entry is Mench's to say as well: a visitor none that it keeps for members
// (@ForSignedInMembersOnly), nobody one under a superpower they were not given (rights.js), and nobody an intent they may not open.
// Everyone's own list is not held to the superpower (@apps itself sits under one).
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const born = require('../born');
const { made } = require('../memory'), { opens: given, shut: lacks } = require('../rights');
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const spaces = require('../spaces'), terms = require('./7780728'), { calledBy } = require('./7697939');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE, FOLLOW, BLOCK, PIN, PIN_ENTITY, LISTED_INTENT: LISTED, ENTITY, MENTION, APPS, EMAIL, PHONE } = require('../ids'), { onList } = require('../listed');
const numbers = require('../numbers'), MAY = require('../numbers')({ entries: 'EntriesInALeftMenu', pins: 'PinsOfAMember' });      // apps in one menu; intents and entities in one
// The key action (rights.js) each menu takes: a member's own, that of a space they run, that of a site they run, and any of them, whoever has it
const STEPS = { own: 'MayChangeTheirWholeMenu', space: 'MayChangeTheirSpacesMenu', site: 'MayChangeTheirSitesMenu', any: 'MayChangeMenus' };
const UPDATE = require('../named')({ changed: 'ChangedByAnUpdate' });      // (apps/6287.updates.js)
const N = Number, LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
// The intents of a menu (entity_in), as SQL: one that is pinned to it, and one it leaves out. A Block is between two entities, so such an intent stands on that list for the menu (listed.js)
const INTENTS = l => `${l}.intent_out IS NOT NULL AND ${l}.intent_in IS NULL AND ((${l}.entity_type = ${PIN} AND ${l}.entity_out IS NULL) OR (${onList(l, BLOCK)}))`;

const LIST = 'LeftMenu', WIDGETS = 'LeftMenuWidgets', KINDS = { site: 'SiteLeftMenus', space: 'SpaceLeftMenus', own: 'PersonalLeftMenus' }, WIDGETS_FROM = 1000;      // (the place of the first widget: behind every entry, so that whoever opens the menu on Mench finds them last)
// what a link of a menu says beside the app that opens it, by an entity: it only says where an entry of the menu underneath stands (`sorted`), or it is a widget (`foot`)
const SORTED = 'LeftMenuSorted'; require('../named')({ sorted: SORTED, foot: WIDGETS });      // (one that a person types as the value of a link is kept by its number so, and not as a word that says nothing here: apps/31912.js)
const marks = async run => { const at = await born.idsOf(run, [SORTED, WIDGETS]).catch(() => ({})); return { sorted: N(at[SORTED.toLowerCase()]) || 0, foot: N(at[WIDGETS.toLowerCase()]) || 0 }; };
const numOf = r => r.num === null || r.num === undefined ? null : N(r.num), namedIn = l => [...String(l.value || '').matchAll(/@(\d{1,18})(?!\d)/g)].map(m => N(m[1]));
// whether a link of a menu is a widget's: it says so
const isWidgets = (l, { foot }) => !!foot && namedIn(l).includes(foot);
/* The parts around every menu, each a place that holds one app: the member's own profile, shown under their own name; the big button, for a
   member (New) and for a visitor (Log in); the second button (New Entity), for every member who may open its app; and what folds the menu */
const FRAME = { profile: 'LeftMenuFrameProfile', button: 'LeftMenuFrameButton', visitor: 'LeftMenuFrameVisitorsButton', admin: 'LeftMenuFrameSecondButton', fold: 'LeftMenuFrameFold' };

/* ---------- everyone's menu, its frame, and the widgets there are ---------- */
// What stands in the bar at the foot of a phone, in its order: 'menu' (the entries), 'profile' and 'button', as the page calls them (menuDraw, page/shell.js). One that is not under @PhoneBar is not in the bar, and on a Mench without that list they stand as they do here
const IN_BAR = { menu: LIST, profile: FRAME.profile, button: FRAME.button };
const bar = q => made('the bar of a phone', async () => { const at = await born.idsOf(q, ['PhoneBar', ...Object.values(IN_BAR)]), id = h => N(at[h.toLowerCase()]) || 0, parts = new Map(Object.entries(IN_BAR).map(([k, h]) => [id(h), k])); parts.delete(0);
  return id('PhoneBar') ? [...new Set((await under$(q, [id('PhoneBar')])).map(r => parts.get(N(r.id))).filter(Boolean))] : Object.keys(IN_BAR); });
const FACE = `u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about`;
// what stands under a few lists, in their order, each with where it stands (`at`)
const under$ = async (q, ids) => (ids.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: ids, entity_type: INCLUDE, alone: true }, FACE + ', l.entity_in AS at, l.num, l.value', listOrder.UNDER('l')) : []);
/* The widgets that are entities, in the order they are drawn: { id, key: what the window calls it, born, handle, name, one (its name where it counts a single one: AI Chat), cover, about,
   lines: how many it shows, where the link that places it says so, on: whether everyone's menu has it }. The ones that are intents are asked for apart (`placed`), since who may read one is never kept */
const widgets = q => made('the widgets', async () => {
  const at = await born.idsOf(q, [WIDGETS, LIST]), hold = N(at[WIDGETS.toLowerCase()]) || 0; if (!hold) return [];
  const rows = await under$(q, [hold]), has = new Set((await mench.links(q, { entity_in: N(at[LIST.toLowerCase()]) || 0, entity_type: INCLUDE, alone: true }, 'entity_out, num, value')).filter(r => isWidgets(r, { foot: hold })).map(r => N(r.entity_out)));
  return rows.map(r => ({ id: N(r.id), key: '@' + r.handle, born: r.born, handle: r.handle, name: r.name, one: r.name.replace(/\S+$/, terms.one), cover: r.cover, about: r.about, lines: numbers.numberOf(r.value) || 0, on: has.has(N(r.id)) })); });
/* The menu as Mench lists it, in its order: [{ id, born, handle, name, cover, about, says, members, gated }]: everyone's entries, then the frame, then the widgets. `says`: what part it is
   of the page ({} is an entry). `members`: placed under @ForSignedInMembersOnly. `gated`: the handle it was born with, where it is placed under a superpower (rights.js opens). */
async function list(q) {
  const at = await born.idsOf(q, [LIST, WIDGETS, 'RequireMemberApps', ...Object.values(FRAME)]), id = h => N(at[h.toLowerCase()]) || 0; if (!id(LIST)) return [];
  const every = await widgets(q), parts = new Map(Object.entries(FRAME).map(([k, h]) => [id(h), k])), rows = await under$(q, [id(LIST), ...parts.keys()].filter(Boolean)), seen = new Set(), ids = [...new Set([...rows, ...every].map(r => N(r.id)))];
  const held = ids.length ? await mench.links(q, { with: { u: 'entity_in' }, entity_out: ids, entity_type: INCLUDE, alone: true, if: `(l.entity_in = :need OR ${born.BORN('u')} LIKE 'superpowerof%')`, given: { need: id('RequireMemberApps') } }, 'l.entity_in, l.entity_out') : [], is = (r, need) => held.some(l => N(l.entity_out) === N(r.id) && (N(l.entity_in) === id('RequireMemberApps')) === need);
  const one = (r, says) => ({ id: N(r.id), born: r.born || String(r.handle).toLowerCase(), handle: r.handle, name: r.name, cover: r.cover, about: r.about, says, members: is(r, true), gated: is(r, false) ? r.born || String(r.handle).toLowerCase() : '' });
  const frame = [...parts].flatMap(([p, k]) => rows.filter(r => p && N(r.at) === p).slice(0, 1).map(r => one(r, k === 'visitor' || k === 'admin' ? { button: true, [k]: true } : { [k]: true }))), entries = rows.filter(r => N(r.at) === id(LIST) && !isWidgets(r, { foot: id(WIDGETS) }) && !frame.some(f => f.id === N(r.id)) && !seen.has(N(r.id)) && seen.add(N(r.id)));      // (what stands around the menu is no entry of it)
  return [...entries.map(r => one(r, {})), ...frame, ...every.map(w => one(w, { foot: true }))];
}
// The widgets as somebody has them: everyone's, with what each menu says over them, the closest last. `layers`: [Map(widget → { on, num })]
function layered(every, layers) {
  const at = new Map(every.map((w, i) => [w.id, { w: { ...w }, num: WIDGETS_FROM + i, i }]));
  for (const l of layers) for (const [id, s] of l || []) { const x = at.get(id); if (x) { x.w.on = s.on; if (s.num !== null) x.num = s.num; } }
  return [...at.values()].sort((a, b) => a.num - b.num || a.i - b.i).map(x => x.w);
}

/* ---------- what can stand in one ---------- */
// every app Mench lists, by its number, with the handle it was born with: what stands under @apps, and in the groups of @ConnectorGroups. A person placed there is none
const listed = q => made('every app, by its number', async () => {
  const under = lists => mench.entities(q, { if: `u.id IN (SELECT l.entity_out FROM mench.active_links l WHERE l.entity_in = ANY(:lists::bigint[]) AND l.entity_type = :include AND ${LIVE('l')}) AND NOT EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_out = u.id AND c.entity_in = ANY(:x::bigint[]) AND ${LIVE('c')})`, given: { lists, include: INCLUDE, x: [EMAIL, PHONE] } }, `u.id, ${born.BORN('u')} AS born, u.handle`);
  const groups = N(await born.idOf(q, 'ConnectorGroups').catch(() => 0));
  return new Map((await under([APPS, ...(groups ? await under([groups]) : []).map(r => N(r.id))])).map(r => [N(r.id), { born: r.born, handle: r.handle }])); });
/* Which of these are apps with no view: entities (`kind`) Mench lists as apps, and intents that are a skill (they reference @Skill, or @Skills as they once did) or a loop (they
   reference @Loops with when it runs). None of them stands in a menu as the entity or the intent it is. Everything else is no app, and can: an update of the site that changed Skills
   or Loops names them too (apps/6287.updates.js), and is neither. `view`: whether one has a view, by the handle it was born with (server.js hasView). */
async function viewless(q, kind, ids, view) {
  if (!ids.length) return new Set();
  if (kind === 'entity') { const all = await listed(q); return new Set(ids.map(N).filter(id => all.has(id) && !view(all.get(id).born))); }
  const at = await born.idsOf(q, ['Skill', 'Skills', 'Loops']);
  return new Set((await mench.links(q, { intent_in: ids.map(N), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `(l.entity_in = ANY(:skills) OR (l.entity_in = :loops AND coalesce(l.value, '') <> '')) AND NOT ${UPDATE.at("coalesce(l.value, '')", 'changed')}`, given: { skills: [at.skill, at.skills].filter(Boolean).map(N), loops: N(at.loops) || 0 } }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)));
}
// The same of the words of an intent, as they are kept: whether they make it a skill or a loop
const viewlessWords = q => made('the marks of a skill and of a loop', async () => { const at = await born.idsOf(q, ['Skill', 'Skills', 'Loops']), skills = [at.skill, at.skills].filter(Boolean).map(N).join('|');
  const none = '(?![ \\t]+' + UPDATE.changed + '(?![A-Za-z0-9]))', is = new RegExp((skills ? '@(?:' + skills + ')(?![A-Za-z0-9])' + none : '(?!)') + (at.loops ? '|(?:^|\\n)[ \\t]*@' + N(at.loops) + none + '[ \\t]+\\S' : '')); return body => is.test(String(body || '')); });

/* ---------- a menu as Mench keeps it ----------
   One entry of a menu: { link, what: 'app' | 'entity' | 'intent', of, by: the app that opens it or 0, num, says: '' | 'place' | 'out', foot: it is a widget, and no entry } */
const valueOf = (r, m) => [r.by, r.says === 'place' && m.sorted, r.foot && m.foot].filter(Boolean).map(id => '@' + N(id)).join(' ') || null;
const entryOf = (l, m) => { const named = namedIn(l), intent = !!l.intent_out, out = N(l.type) === (intent ? LISTED : BLOCK), foot = isWidgets(l, m);
  return { link: N(l.id), what: intent ? 'intent' : N(l.type) === PIN_ENTITY || (out && !foot) ? 'entity' : 'app', of: N(intent ? l.intent_out : l.entity_out), by: named.find(id => id !== m.sorted && id !== m.foot) || 0, num: numOf(l), says: out ? 'out' : m.sorted && named.includes(m.sorted) ? 'place' : '', ...(foot ? { foot } : {}) }; };
// whether two are the same entry: an intent whichever app opens it, an entity with the same app
const same = (a, b) => a.of === b.of && (a.what === 'intent') === (b.what === 'intent') && (a.what === 'intent' || (a.by || 0) === (b.by || 0));
const joined = lists => { const out = []; for (const l of lists) for (const r of l) if (!out.some(x => same(x, r))) out.push(r); return out; };
const inPlace = l => l.map((r, i) => ({ r, i })).sort((a, b) => (a.r.num ?? 1e9) - (b.r.num ?? 1e9) || a.i - b.i).map(x => x.r);

// the widgets among what stands in a menu: Map(id → { link, intent, on, num }); and a menu with some entries more, each where it belongs
const turned$ = rows => new Map(rows.filter(r => r.foot).map(r => [r.of, { link: r.link, intent: r.what === 'intent' || undefined, on: r.says !== 'out', num: r.num }]).reverse());
const withMore = (m, more) => ({ ...m, rows: [...m.rows, ...more.filter(r => !r.foot)], widgets: new Map([...m.widgets, ...turned$(more)]) });
// What stands under some menus: Map(menu → { rows, in order, widgets, twice: the links of what stands there a second time }). The intents are asked for apart, since who may read one is never kept
async function under(run, ids) {
  const out = new Map(ids.map(id => [id, { rows: [], widgets: new Map(), twice: [] }])); if (!ids.length) return out;
  const says = await marks(run);
  for (const l of await mench.links(run, { entity_in: ids, entity_type: [INCLUDE, PIN_ENTITY, BLOCK], entity_out: mench.SOME, alone: true }, 'l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.num, l.value', listOrder.UNDER('l'))) {
    const m = out.get(N(l.entity_in)), r = entryOf(l, says);
    if (r.foot ? m.widgets.has(r.of) : m.rows.some(x => same(x, r))) m.twice.push(r.link);
    else if (r.foot) m.widgets.set(r.of, turned$([r]).get(r.of));
    else m.rows.push(r);
  }
  return out;
}
// the intents in one menu, as links: for who writes it
const intentsUnder = async (run, id) => { const says = await marks(run); return (await mench.links(run, { entity_in: id, if: INTENTS('l') }, 'l.id, l.entity_type AS type, l.intent_out, l.num, l.value', listOrder.LEADS('l'))).map(l => entryOf(l, says)); };
// Every menu a site has, for all there and for its spaces: { site: a menu or null, spaces: Map(space → a menu) }, a menu being
// { entity: { id, handle, name }, rows, widgets }, and a space's saying which `space`. Of two for the same (two sites merged into one), the one saved last
async function onSite(run, siteId) {
  const ids = await born.idsOf(run, [KINDS.site, KINDS.space]), kinds = [ids[KINDS.site.toLowerCase()], ids[KINDS.space.toLowerCase()]].map(x => N(x) || 0), out = { kinds, site: null, spaces: new Map() };
  if (!siteId || !kinds.some(Boolean)) return out;
  const found = await run(`SELECT u.id, u.handle, u.name, k.entity_in AS kind, ARRAY(SELECT f.entity_out FROM mench.active_links f WHERE f.entity_in = u.id AND f.entity_type = $4 AND f.entity_out IS NOT NULL AND ${LIVE('f')} ORDER BY f.id) AS spaces
    FROM mench.active_links k JOIN mench.active_links s ON s.entity_in = $1 AND s.entity_out = k.entity_out AND s.entity_type = $3 AND ${LIVE('s')} JOIN mench.active_entities u ON u.id = k.entity_out
    WHERE k.entity_in = ANY($2::bigint[]) AND k.entity_type = $3 AND ${LIVE('k')} ORDER BY (SELECT max(e.id) FROM mench.active_links e WHERE e.entity_in = u.id) DESC NULLS LAST, u.id`, [N(siteId), kinds.filter(Boolean), INCLUDE, FOLLOW]);
  const held = await under(run, found.map(u => N(u.id)));
  for (const u of found) { const m = { entity: { id: N(u.id), handle: u.handle, name: u.name || u.handle }, ...held.get(N(u.id)) };
    if (N(u.kind) === kinds[0]) out.site = out.site || m; else for (const t of (u.spaces || []).map(N)) if (!out.spaces.has(t)) out.spaces.set(t, { ...m, space: t }); }
  return out;
}
// A member's own menu on a site: { kind, entity, rows, widgets }, entity null where they never changed theirs. Of two (accounts that were merged), the one saved last
async function ofMember(run, siteId, memberId) {
  const kind = N(await born.idOf(run, KINDS.own).catch(() => 0)) || 0, [u] = !kind ? [] : await mench.links(run, { with: { u: 'entity_out' }, entity_in: kind, entity_type: INCLUDE, value: '@' + N(siteId), alone: true, 'u.entity_creator': N(memberId) }, 'u.id, u.handle, u.name', '(SELECT max(e.id) FROM mench.active_links e WHERE e.entity_in = u.id) DESC NULLS LAST, u.id', 1);
  return { kind, entity: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null, ...(u ? (await under(run, [N(u.id)])).get(N(u.id)) : { rows: [], widgets: new Map() }) };
}
// Not a member's own menu, and not a pin of one, in the words of a query: for the lists of what somebody made, wrote and was linked by.
// `own`: the id of @PersonalLeftMenus. `entity`: the column of an entity; `link`: the name of a link
const unlisted = own => ({ entity: col => (own ? ` AND NOT EXISTS (SELECT 1 FROM mench.active_links mk WHERE mk.entity_in = ${N(own)} AND mk.entity_out = ${col} AND mk.entity_type = ${INCLUDE})` : ''),
  link: l => (own ? ` AND NOT ((${l}.entity_type IN (${PIN}, ${PIN_ENTITY}, ${BLOCK}) OR (${onList(l, BLOCK)})) AND EXISTS (SELECT 1 FROM mench.active_links mk WHERE mk.entity_in = ${N(own)} AND mk.entity_out = ${l}.entity_in AND mk.entity_type = ${INCLUDE}))` : '') });
// The entities that keep a menu, of these kinds: what a copy of a site does not take, and what whoever made one has no say over by hand
async function entities(run, kinds = Object.values(KINDS)) {
  const ids = Object.values(await born.idsOf(run, kinds).catch(() => ({}))).map(N).filter(Boolean);
  return new Set(ids.length ? (await mench.links(run, { entity_in: ids, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)) : []);
}

/* ---------- a member's own, over the menu they would have without it ---------- */
/* What they see: `base`, the entries they are shown of the menu underneath, and `mine`, what stands under their own menu. What they took
   out is left out; what has a place stands there, counted among what they are shown; the rest goes on in the order of the menu
   underneath; and what they pinned with no place yet comes last. Each entry carries its `row`; `pins` are their pins, drawn. */
function merged(base, mine, pins) {
  const of = r => mine.find(x => same(x, r)), had = base.map(e => ({ e, r: of(e.row) })).filter(x => !x.r || x.r.says !== 'out').map(({ e, r }) => ({ e: (r && !r.says && pins.find(p => p.row === r)) || e, r }));
  const more = pins.filter(p => !base.some(e => same(e.row, p.row))).map(p => ({ e: { ...p, own: true }, r: p.row })), placed = x => !!x.r && x.r.num !== null && x.r.num !== undefined;
  const at = [...had, ...more].filter(placed).sort((a, b) => a.r.num - b.r.num || (a.r.link || 0) - (b.r.link || 0)), free = had.filter(x => !placed(x)), out = [];
  while (at.length || free.length) out.push((at.length && (at[0].r.num <= out.length + 1 || !free.length) ? at : free).shift().e);
  return [...out, ...more.filter(x => !placed(x)).sort((a, b) => (a.r.link || 0) - (b.r.link || 0)).map(x => x.e)];
}
/* What is kept of how they arranged it. `want`: every entry in its order; `base`: what they are shown of the menu underneath; `had`: what
   stood under theirs; `outs`: what they took out. While the menu's own entries stand in the order they came, only pins have a
   place, so whatever the menu gains goes where it belongs there; once those are sorted too, everything has one. */
function kept(want, base, had, outs) {
  const left = base.filter(b => !outs.some(o => same(o, b))), under = r => left.find(b => same(b, r)), order = want.map(r => left.indexOf(under(r))).filter(i => i >= 0), sorted = order.some((x, i) => i > 0 && x < order[i - 1]);
  const rows = want.flatMap((w, i) => { const b = under(w), h = had.find(x => !x.says && same(x, w)), own = !b || (b.by || 0) !== (w.by || 0) || !!h;
    return own ? [{ ...w, says: '', num: b && !sorted && !(h && h.num === i + 1) ? null : i + 1 }] : sorted ? [{ ...w, says: 'place', num: i + 1 }] : []; });
  return [...rows, ...outs.map(o => ({ ...o, says: 'out', num: null }))];
}

/* ---------- writing one ---------- */
const clean = s => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
// what the entity of a menu is called, and what it says of itself. `whose`: the space, or the member
// (it begins with words of this code, never with a name somebody chose: what an entity is born as means something in places, "superpowerof…" for one)
const titleOf = (kind, site, whose) => (kind === 'site' ? Sx('SayLeftMenuOf61ov', "{Left Menu} of {}", clean(site.name || site.handle)) : Sx('SayLeftMenuOfOn7ra2', "{Left Menu} of {} on {}", clean(whose.name || whose.handle), clean(site.host || site.name))).slice(0, 200);
const aboutOf = (kind, site, whose) => kind === 'own' ? Sx('SayWhatPinnedAndSortedInTheLeftMenuOnOverTheMen2ulo', "What @{} pinned and sorted in the {left menu} on {}, over the menu everyone has there. Changed from the cog at the foot of the menu.", whose.handle, clean(site.host || site.name))
  : kind === 'site' ? Sx('SayTheLeftMenuOfForEveryoneThereWithNoMenuClose6uue', "The {left menu} of {}, for everyone there with no menu closer to them: what stands under it, in the order of its numbers, is the menu. Changed from the cog at the foot of the menu.", clean(site.name || site.handle))
  : Sx('SayTheLeftMenuOfOnWhatStandsUnderItInTheOrderOf05za', "The {left menu} of @{} on {}: what stands under it, in the order of its numbers, is the menu. Changed from the cog at the foot of the menu.", whose.handle, clean(site.host || site.name));
// the menu as it is kept at this moment, its intents too, read inside a change to Mench: { kind: the list it stands under, entity, rows, widgets }
async function keptNow(run, kind, site, whose) {
  const at = kind === 'own' ? null : await onSite(run, site.id);
  const m = at ? { entity: null, rows: [], widgets: new Map(), ...(kind === 'site' ? at.site : at.spaces.get(N(whose.id))), kind: at.kinds[kind === 'site' ? 0 : 1] } : await ofMember(run, site.id, whose.id);
  return m.entity ? withMore(m, await intentsUnder(run, m.entity.id)) : m;
}
/* One menu, written inside the caller's own change to Mench: made the first time, and after that only what differs.
     rows     every entry in its order: [{ what, of, by, num, says }], one without `num` at its place in the list; null leaves them as they are
     states   every widget in its order: [{ id, intent, on }]; null leaves them. `every`: how each is without this menu. One is written
              here once it differs from that, and from then on
   An entry that keeps its place is left as it is, one that changes is written over its old link, one that is gone is taken back. */
async function write(run, { domain, by, kind, site, whose = null, rows = null, states = null, every = [], freeHandle, now = null }) {
  let interactions = 0; const m = await marks(run), add = (type, c) => { interactions++; return mench.write(run, N(domain), N(by), type, c); };
  now = now || await keptNow(run, kind, site, whose);
  if (!now.kind || !m.sorted || !m.foot) return { interactions: 0, entity: null };             // its list, or what its links say, is not on this Mench yet: it waits for the next start
  const base = new Map(every.map((w, i) => [w.id, { on: w.on, num: WIDGETS_FROM + i }]));
  const turned = (states || []).map((w, i) => ({ id: N(w.id), intent: !!w.intent, on: !!w.on, num: WIDGETS_FROM + i, had: now.widgets.get(N(w.id)) })).filter(w => { const was = w.had || base.get(w.id); return !was || was.on !== w.on || was.num !== w.num; });
  let entity = now.entity;
  // one entry of it, of `type` where it is an entity that stands there: what is out is blocked, and an intent that is out stands on that list for the menu
  const put = (w, out, type, how) => (w.what === 'intent' ? add(out ? LISTED : PIN, { entity_in: entity.id, entity_out: out ? BLOCK : undefined, intent_out: N(w.of), ...how }) : add(out ? BLOCK : type, { entity_in: entity.id, entity_out: N(w.of), ...how }));
  if (!entity) {
    if (!(rows && rows.length) && !turned.length) return { interactions: 0, entity: null };
    const name = titleOf(kind, site, whose), handle = await freeHandle(run, name);
    const id = await add(ENTITY, { value: mench.entityOf({ handle, cover: picture('PictureOfALeftMenu'), name, bio: aboutOf(kind, site, whose) }) });
    await add(INCLUDE, { entity_in: now.kind, entity_out: id, value: kind === 'own' ? '@' + N(site.id) : null });
    if (kind !== 'own') await add(INCLUDE, { entity_in: N(site.id), entity_out: id });
    if (kind === 'space') await add(FOLLOW, { entity_in: id, entity_out: N(whose.id) });
    entity = { id, handle, name };
  }
  const gone = [];
  if (rows) {
    const left = new Set();
    for (let i = 0; i < rows.length; i++) {
      const w = rows[i], num = w.num === undefined ? i + 1 : w.num, value = valueOf(w, m), out = w.says === 'out', was = now.rows.find(r => !left.has(r.link) && same(r, w));
      if (was) { left.add(was.link); if (was.num === num && valueOf(was, m) === value && (was.says === 'out') === out) continue; }
      await put(w, out, w.what === 'app' && kind !== 'own' ? INCLUDE : PIN_ENTITY, { num, value, replaces: was && was.link });
    }
    gone.push(...now.rows.filter(r => !left.has(r.link)).map(r => r.link), ...(now.twice || []));
  }
  for (const w of turned) await put({ what: w.intent ? 'intent' : 'app', of: w.id }, !w.on, INCLUDE, { num: w.num, value: valueOf({ foot: true }, m), replaces: w.had && w.had.link });
  return { interactions: interactions + await mench.takeBack(run, N(domain), N(by), gone), entity, made: !now.entity || undefined };
}
// Reset: everything under a menu is taken back, and its entity stays, ready for the next
const empty = async (run, { domain, by, menu }) => (menu && menu.entity ? mench.takeBack(run, N(domain), N(by), [...[...menu.rows, ...menu.widgets.values()].map(r => r.link), ...(menu.twice || [])]) : 0);
// A copy of a site (Duplicate) starts with a menu of its own that says what the original's does: were the two to share one, saving the copy's would change the original's
async function copy(run, { domain, by, from, to, freeHandle }) {
  const had = await keptNow(run, 'site', { id: from }, null); if (!had.entity) return 0;
  const states = [...had.widgets].sort((a, b) => a[1].num - b[1].num).map(([id, w]) => ({ id, intent: w.intent, on: w.on }));
  return (await write(run, { domain, by, kind: 'site', site: to, rows: inPlace(had.rows).map(({ num, ...r }) => r), states, freeHandle })).interactions;
}

/* ---------- which one somebody has ---------- */
/* The menus a member's spaces give them, as the head of this file says it. `p`: the spaces (spaces.now()); `how`: how the member
   stands in them (spaces.stand); `T`: the menus the spaces have here; `has`: what is looked for in one, its entries or its widgets.
   { base: those they have as members, in the order of the spaces; more: those of the spaces they run } */
function ofSpaces(p, how, T, has) {
  const order = [], walk = id => { order.push(id); p.byId.get(id).kids.forEach(walk); }; p.tops.forEach(walk);
  const mine = order.filter(id => how.in.has(id) && !p.byId.get(id).archived), plain = mine.filter(id => how.in.get(id) !== 'admin');
  const near = id => [id, ...spaces.above(p, id)].map(t => T.get(t)).find(m => m && has(m)), of = ids => [...new Set(ids.map(near).filter(Boolean))];
  const base = of(plain.filter(id => !plain.some(b => b !== id && spaces.above(p, b).includes(id))));
  return { base, more: of(mine.filter(id => how.in.get(id) === 'admin')).filter(m => !base.includes(m)) };
}

/* What the server hands over:
     offer()              every app a menu can hold: [{ id, born, handle, name, cover, about, href, members, gated, hidden: from Apps, offered, everyone: its place in everyone's menu, or 0, kept: to some }]
     openTo(app, me)      whether one that is kept to some is open to this reader (apps/7938657.js)
     stands()             the apps that are tabs of another, each with the one that stands for it: Map(id → id)
     intents(menus, me)   the intents in these menus that the reader may open: [{ menu, id: of the link, type, intent_out, num, value, hashtag, title, cover }]; me null: those open to everyone
                          a third, `eyes`: who looks at that reader's menu, and reads the titles of those alone that they may open themselves
     placed(me, eyes)     the intents that are widgets, and that both may open: [{ id, hashtag, title, cover, value }]
     able(w)              whether a widget has anything to show (apps/7661211.js)
     intentOf(tag, me)    one intent they may open, by its hashtag: { id, hashtag, title, cover, open }, or null
     bare(kind, ids)      which of these entities, or intents, are apps with no view (viewless)
     pins                 what an intent or an entity in a menu opens on (apps/3904759.pins.js)
     opens(me, app)  may they open an app under a superpower?     boss(me)  may they change any menu?     may(step, me)  is a step open to them (`rights`)?     runs(me, site)  do they run this site?     as(id)  a member by their number, with what they were given */
module.exports = ({ q, pool, pub, freeHandle, offer, stands = async () => new Map(), intents = async () => [], placed = async () => [], able = async () => true, intentOf = async () => null, bare: bareOf = async () => new Set(), views: viewsOf = async () => [], pins, opens: opensTo = given, openTo = async () => false, boss, may, runs = async () => false, as: member = async id => ({ id }), moved = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub, bare = h => String(h || '').trim().replace(/^[@#]/, '').toLowerCase(), byId = async () => new Map((await offer()).map(a => [a.id, a]));
  const here = site => made('the left menus of site ' + N(site.id), () => onSite(q, N(site.id)), { of: [site.id] }), mineOn = (site, me) => made('the left menu of ' + N(me.id) + ' on ' + N(site.id), () => ofMember(q, site.id, me.id), { of: [me.id] });      // (an intent pinned in one says which was saved last)
  const stand = async me => (me && me.id ? spaces.stand(await spaces.now(), N(me.id)) : null), numbered = l => l.map((r, i) => ({ ...r, num: i + 1 }));
  const everyone = async () => numbered((await offer()).filter(a => a.everyone).sort((a, b) => a.everyone - b.everyone).map(a => ({ what: 'app', of: a.id, by: 0, says: '' })));
  const SIGN_IN = () => new Say(Sx('SaySignInFirst', "Sign in first")), NOT_YET = () => new Say(Sx('SayYourOwnMenuIsNotSetUpOnThisMenchYet7rhd', "Your own menu is not set up on this {Mench} yet"));

  // the apps kept to some that are not open to this reader. For 'all' it is every one of them: what is the same for everybody says nothing of those, and whoever may open one is sent a list of their own (ofMine)
  const shutTo = async me => new Set((await Promise.all((await offer()).filter(a => a.kept).map(async a => (me && me !== 'all' && await openTo(a, me) ? 0 : a.id)))).filter(Boolean));
  // whether somebody is shown an app. `me`: null for a visitor; 'all' where the page it goes to leaves out what its reader is not shown. `shut`: shutTo
  const shows = (a, me, shut) => !shut.has(a.id) && (me === 'all' || ((!a.members || !!me) && (!a.gated || opensTo(me, a.gated))));
  /* The entries of a menu as they are drawn, in order: the apps the reader is shown, and the intents and entities among them. `row`: what each is on
     Mench; `key`: what the window calls it, "@handle", "#hashtag", and either with the app that opens it, "#about @Documents" */
  async function drawn(rows, me) {
    const apps = await byId(), shut = await shutTo(me), rest = await pins.drawn(rows.filter(r => r.what !== 'app'), me);
    // an intent that is a view of this reader's (a search of an app kept under a name, a tab of Messages) is that view: its name, under the picture of its app, and `view` says what its page is narrowed to, which the page makes its address of
    const kept = me && me !== 'all' && me.id && rows.some(r => r.what === 'intent' && !r.by) ? new Map((await viewsOf(me)).map(v => [N(v.id), v])) : new Map();
    for (const [row, e] of rest) { const v = row.what === 'intent' && !e.app ? kept.get(N(row.of)) : null; if (v) rest.set(row, { ...e, name: v.name, cover: v.cover || e.cover, view: { app: v.app, on: v.on, more: v.more, typed: v.typed } }); }
    return rows.flatMap(row => { const a = row.what === 'app' ? apps.get(row.of) : null; if (row.what !== 'app') return rest.has(row) ? [{ ...rest.get(row), row }] : [];
      return a && shows(a, me, shut) ? [{ key: '@' + a.handle, born: a.born, handle: a.handle, name: a.name, cover: a.cover, href: a.href, members: a.members || undefined, gated: a.gated || undefined, row }] : []; });
  }
  const sent = ({ key, row, self, ...e }) => e;                    // an entry as a page is sent it
  // rows as Mench has them, where an entity that is an app of the menus is that app, however it came there, and a tab of another app is that other, once
  const known = async rows => { if (!rows.some(r => r.what !== 'intent' && !r.by)) return rows; const apps = await byId(), into = await stands(); return joined([rows.map(r => { const of = into.get(r.of) || r.of; return r.what !== 'intent' && !r.by && apps.has(of) ? { ...r, of, what: 'app' } : r; })]); };
  // The menu as it is kept, for who writes it. Two entries can have become one since: an app, and one that is a tab of it now. Each link that says such an entry a second time is taken back with whatever is written, or Reset would leave it there
  const nowOf = async (run, kind, site, whose) => { const m = await keptNow(run, kind, site, whose), rows = await known(m.rows); return { ...m, rows, twice: [...(m.twice || []), ...m.rows.filter(r => !rows.some(x => x.link === r.link)).map(r => r.link)] }; };
  // these menus with their intents, each in its place, as this reader may open them: asked each time. `told`: one that says its intents already
  async function whole(menus, me, eyes = me) {
    const ids = menus.filter(m => m && m.entity && !m.told).map(m => m.entity.id), found = ids.length ? await intents(ids, me, eyes) : [], says = found.length ? await marks(q) : null;
    return Promise.all(menus.map(async m => { const own = m && m.entity && !m.told ? found.filter(n => N(n.menu) === m.entity.id).map(n => ({ ...entryOf(n, says), hashtag: n.hashtag, title: n.title, cover: n.cover || '' })) : [], all = own.length ? withMore(m, own) : m;
      return !m ? m : { ...all, rows: await known(own.length ? inPlace(all.rows) : m.rows) }; }));
  }
  // every widget there is for this reader, as everyone's menu has it: the entities, and then the intents they may open. `eyes`: who looks, where that is somebody else
  async function every(me, eyes = me) {
    const theirs = me && me !== 'all' ? await placed(me, eyes) : [], had = await widgets(q);
    return !theirs.length ? had : [...had, ...theirs.map(n => ({ id: N(n.id), intent: true, key: '#' + n.hashtag, born: '', handle: n.hashtag, name: calledBy(n.hashtag, n.title), cover: n.cover || '', about: n.title || '', lines: numbers.numberOf(n.value) || 0, on: false }))];
  }

  /* The menu somebody has on a site.
       who      { me: null for a visitor, how: how they stand in the spaces, own: may they change their own, so that what they changed of it counts, eyes: who looks, where that is
                  somebody else, looks: whose widgets, where it is another who chooses among them; short: without the widgets that are intents, where nobody is told of them }
       instead  a menu as it would be saved, to say what it does before it is written: { kind, space, rows, widgets, told: true }
     { from: 'space' | 'site' | 'everyone', rows, mine: what they changed of it, given: the spaces' menus it is made of, added: those of the spaces they run that added to it, widgets } */
  async function has(site, { me = null, how = null, own = false, eyes = undefined, looks = me, short = false }, instead = null) {
    const at = await here(site), is = k => !!instead && instead.kind === k, kept$ = is('space') ? new Map([...at.spaces, [instead.space, instead]]) : at.spaces, p = kept$.size && how ? await spaces.now() : null;
    const [S, M, ...rest] = await whole([is('site') ? instead : at.site, own && me && me !== 'all' && me.id ? await mineOn(site, me) : null, ...(p ? kept$.values() : [])], me === 'all' ? null : me, eyes), T = new Map(p ? [...kept$.keys()].map((id, i) => [id, rest[i]]) : []);
    const { base: given, more } = p ? ofSpaces(p, how, T, m => m.rows.length > 0) : { base: [], more: [] }, turned = p ? ofSpaces(p, how, T, m => m.widgets.size > 0).base : [], w = layered(short ? await widgets(q) : await every(looks, eyes), [S && S.widgets, ...turned.map(m => m.widgets).reverse(), M && M.widgets]);
    const [from, rows] = given.length ? ['space', joined(given.map(m => m.rows))] : S && S.rows.length ? ['site', S.rows] : ['everyone', await everyone()], all = joined([rows, ...more.map(m => m.rows)]);
    return { from, rows: all, mine: M ? M.rows : [], given, added: all.length > rows.length ? more : [], widgets: w };
  }
  // its entries as they are drawn, with what they changed of it over it
  async function entries(h, me) { const base = await drawn(h.rows, me); return h.mine.length ? merged(base, h.mine, await drawn(h.mine.filter(r => !r.says), me)) : base; }

  /* ---------- what a page is sent ---------- */
  // Of the site's menu, the same whoever asks: the page leaves out what its reader is not shown. No list: it is everyone's
  async function ofSite(site) {
    const h = await has(site, { me: 'all', short: true });
    return { list: h.from === 'site' ? (await drawn(h.rows, 'all')).map(sent) : undefined, foot: h.widgets.some(w => w.born === 'whotofollow' && w.on) || undefined };
  }
  // Of a member's: `list` where theirs is not the site's, each entry they pinned saying `own`, and what they may change here: `own`, their own menu; `any`, that one, the site's or a space's. `foot`: the widgets that are on for them
  async function ofMine(site, me) {
    if (!me || me.viaKey) return {};
    const r = await rights(site, me), h = await has(site, { me, how: await stand(me), own: r.own, short: true }), list = await entries(h, me), some = (await offer()).some(a => a.kept && h.rows.some(x => x.of === a.id));
    return { may: { own: r.own || undefined, any: r.own || r.site || r.spaces.size > 0 || undefined }, from: h.from, mine: h.mine.length > 0 || undefined, foot: h.widgets.filter(w => w.on).map(w => w.born), list: h.mine.length || h.from === 'space' || h.added.length || some ? list.map(sent) : undefined };
  }
  // the widgets a member has, in order, each on or off
  const widgetsOf = async (site, me) => (await has(site, { me, how: await stand(me), own: (await rights(site, me)).own })).widgets;

  /* ---------- one entry, pinned or unpinned: the extended menu of an intent or an entity ---------- */
  // an entry said in words: "@handle", "#hashtag", and either with the app that opens it, "#about @Documents". An entity that is an app of the menus is that app
  async function named(me, text, apps = null) {
    const m = /^([@#])([A-Za-z0-9_]{1,80})(?:\s+@([A-Za-z0-9_]{1,80}))?$/.exec(String(text || '').trim()), intent = !!m && m[1] === '#';
    if (!m) throw new Say(Sx('SayNameAnEntityAsHandleOrAnIntentAsHashtag59pz', "Name {an entity} as @{handle} or {an intent} as #{hashtag}"));
    const app = !intent && !m[3] ? (apps || await offer()).find(a => String(a.handle).toLowerCase() === m[2].toLowerCase()) : null; if (app && shows(app, me, await shutTo(me))) return { what: 'app', of: app.id, by: 0, app };
    const t = intent ? await intentOf(m[2].toLowerCase(), me) : (await mench.entities(q, { named: m[2] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`))[0], a = m[3] ? await pins.named(m[3], me) : null;
    if (!t) throw new Say(intent ? Sx('SayIsNotAnIntentYouCanOpen1n7p', "#{} is not {an intent} you can open", m[2]) : Sx('SayIsNotAnEntity2ht2', "@{} is not {an entity}", m[2]));
    if (m[3] && !(a && a.on[intent ? 'intent' : 'entity'])) throw new Say(Sx('SayDoesNotOpen3nho', "{} does not open {}", a ? a.name : '@' + m[3], m[1] + m[2]));
    return { what: intent ? 'intent' : 'entity', of: N(t.id), by: a ? N(a.id) : 0, opener: a, hashtag: t.hashtag, title: t.title, cover: t.cover || '', open: t.open, name: intent ? calledBy(t.hashtag, t.title) : t.name, said: intent ? '#' + t.hashtag : '@' + t.handle };
  }
  // what is put in a menu that did not stand there: an app that opens it has something to show of it, and by itself it is no app with nothing to open
  async function opens(x, me, had = []) {
    if (x.opener && !had.some(h => same(h, x) && h.by === x.by) && !(await pins.fits(x.what, x.of, me)).some(a => N(a.id) === x.by)) throw new Say(Sx('SayDoesNotOpen3nho', "{} does not open {}", x.opener.name, x.name));
    if (x.what !== 'app' && !x.by && !had.some(h => same(h, x)) && (await bareOf(x.what, [x.of])).size) throw new Say(Sx('SayHasNoPageOfItsOwnSoItCannotBeInALeftMenu5g6f', "{} has no page of its own, so it cannot be in {a left menu}", x.said));
  }
  const TOO_MANY = (x, most) => new Say(x.what === 'app' ? Sx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} {apps} at the most", most) : Sx('SayAMenuHoldsPinsAtTheMost4v9u', "A menu holds {} pins at the most", most));
  /* { add, num } or { remove }, in words, for whoever may change their own menu. What is pinned comes last, before their profile, until they sort it, or at `num`
     where it is put back. What is unpinned is out, also where the menu underneath has it. What comes back is the menu as the page draws it, and `num`, the
     place of what was unpinned. */
  async function pin(site, me, body = {}) {
    if (!me || me.viaKey) throw SIGN_IN();
    if (!(await rights(site, me)).own) throw NOT_GIVEN(me);
    const add = !!body.add, x = await named(me, add ? body.add : body.remove), h = await has(site, { me, how: await stand(me), own: true }), stands$ = (await drawn(h.rows, me)).some(e => same(e.row, x)), put = /^\d{1,3}$/.test(String(body.num ?? '')) ? N(body.num) || null : null; let was = null;
    if (add) await opens(x, me);
    const interactions = await together(pool, async run => {
      const now = await nowOf(run, 'own', site, me), had = now.rows.find(y => same(y, x)), rest = now.rows.filter(y => y !== had), kind = y => (y.what === 'app') === (x.what === 'app'), most = x.what === 'app' ? MAY.entries : MAY.pins; if (!now.kind) throw NOT_YET();
      if (add) { if ((had && !had.says) || (stands$ && (!had || had.says === 'place'))) return 0;
        if (!stands$ && rest.filter(y => !y.says && kind(y)).length >= most) throw TOO_MANY(x, most); }
      else if (had && had.says === 'out' ? true : stands$ ? false : !had || had.says) return 0;
      if (had) was = had.num;
      const one = say => [{ what: x.what, of: x.of, by: x.by, says: say, num: add ? put : null }], next = add ? (stands$ ? [] : one('')) : stands$ ? one('out') : [];
      return (await write(run, { domain: site.id, by: me.id, kind: 'own', site, whose: me, rows: [...rest, ...next], freeHandle, now })).interactions;
    });
    if (interactions) moved();
    return { ok: true, interactions, name: x.app ? x.app.name : x.name, num: add ? undefined : was, menu: await ofMine(site, me) };
  }

  /* ---------- the window that changes one (apps/7661209.page.js) ---------- */
  /* Which menus a member may change on a site: { boss, own: their own, site: true or false, spaces: Set of ids }. Whoever may take @MayChangeMenus changes any;
     and each step below it is given by itself: `own`, their own menu, what they pin in it, its order, what is out of it and its widgets; `space`, the menu of
     a space they run; `site`, that of a site they run. Whoever was given none has the menu others made. */
  async function rights(site, me) {
    if (!me || me.viaKey) return { boss: false, own: false, site: false, spaces: new Set() };
    if (await boss(me)) return { boss: true, own: true, site: true, spaces: new Set((await spaces.now()).byId.keys()) };
    return { boss: false, own: may('own', me), site: may('site', me) && await runs(me, site), spaces: may('space', me) ? (await stand(me)).runs : new Set() };
  }
  // (a menu of a space or a site they run is theirs once they were given that step, and any other once they may change them all)
  const NOT = () => new Say(Sx('SayThisMenuIsNotYoursToChange', "This menu is not yours to change")), NOT_GIVEN = (me, kind = 'own', runs = true) => new Refuse(lacks(me, STEPS[runs ? kind : 'any'], 0, kind === 'own' ? '' : Sx('SayThisMenuIsNotYoursToChange', "This menu is not yours to change")));
  // the menu that is asked for: { kind, whose: the space, menu: as it is kept, r: their rights, p: the spaces, can: the member; in a site's or a space's, as who may open any app where they may change any menu }
  async function asked(site, me, body) {
    if (!me || me.viaKey) throw SIGN_IN();
    const r = await rights(site, me), p = await spaces.now(), kind = ['site', 'space'].includes(body.of) ? body.of : 'own', whose = kind === 'space' && body.space ? spaces.find(p, body.space) : null;
    if (kind === 'own' && !r.own) throw NOT_GIVEN(me); if (kind === 'space' && !whose) throw NOT();
    if (kind === 'space' ? !r.spaces.has(whose.id) : kind === 'site' && !r.site) throw NOT_GIVEN(me, kind, kind === 'space' ? (await stand(me)).runs.has(whose.id) : await runs(me, site));
    const at = await here(site), menu = kind === 'own' ? await mineOn(site, me) : (kind === 'site' ? at.site : at.spaces.get(whose.id));
    return { kind, whose, r, p, can: kind === 'own' || !r.boss ? me : { ...me, admin: true }, menu: menu || { entity: null, rows: [], widgets: new Map() } };
  }
  // the menu underneath it, where Reset goes: { from, space: the one above whose menu it is, rows, widgets }
  async function back(site, me, { kind, whose, p }) {
    if (kind === 'own') { const h = await has(site, { me, how: await stand(me) }); return { ...h, space: h.given.length === 1 ? p.byId.get(h.given[0].space) : null }; }
    if (kind === 'site') return { from: 'everyone', rows: await everyone(), widgets: await every(me) };
    const h = await has(site, { me: { id: 0 }, looks: me, how: { in: new Map(spaces.above(p, whose.id).slice(0, 1).map(id => [id, 'member'])) } }); return { ...h, space: h.given.length ? p.byId.get(h.given[0].space) : null };
  }
  // the kinds the window lists the apps by, as Mench has them (@AppKinds), each with its apps in order
  const kinds = () => made('the kinds of apps', async () => { const id = await born.idOf(q, 'AppKinds').catch(() => 0); return !id ? [] : (await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: INCLUDE, alone: true }, `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, ARRAY(SELECT a.entity_out FROM mench.active_links a WHERE a.entity_in = u.id AND a.entity_type = ${INCLUDE} AND a.entity_out IS NOT NULL AND ${LIVE('a')} ORDER BY ${listOrder.UNDER('a')}) AS apps`, listOrder.UNDER('l'))).map(k => ({ ...k, apps: (k.apps || []).map(N) })); });
  // an entry as the window has it. `app`: the handle of the app that opens it, `in`: what that app is called, `self`: the picture of what it opens
  const one = e => ({ key: e.key, name: e.name, cover: e.cover, pin: e.pin, app: e.app, in: e.by, self: e.self, own: e.own });
  // the one the cog opens on, which names none: their own, or the first that is theirs to change
  const first$ = async (site, me) => { const r = await rights(site, me), [t] = r.own || r.site ? [] : [...treeOf(await spaces.now(), r.spaces)].map(x => x[0]); return t ? { of: 'space', space: t.handle } : { of: r.own || !r.site ? 'own' : 'site' }; };
  // What the window opens with, and turns to when another menu is chosen in it
  async function open(site, me, body = {}) {
    const at = await asked(site, me, body.of ? body : await first$(site, me)), { kind, whose, r, p, can } = at, next = await back(site, me, at), [menu] = await whole([at.menu], me), apps = await byId(), T = (await here(site)).spaces, own = kind === 'own';
    const reader = own ? me : 'all', held = e => !!e.gated && !(own ? opensTo(me, e.gated) : r.boss), said = t => ({ handle: t.handle, name: t.name, cover: t.cover, people: t.people.size }), base = await drawn(next.rows, reader);
    const list = own ? merged(base, menu.rows, await drawn(menu.rows.filter(x => !x.says), reader)) : menu.rows.length ? await drawn(menu.rows, reader) : base;
    const there = new Set(menu.rows.filter(x => x.what === 'app').map(x => x.of)), shut = await shutTo(can), mine = [...apps.values()].filter(a => there.has(a.id) || (a.offered && shows(a, can, shut))), openers = await pins.openers(can);
    const inKind = new Map([...openers.filter(a => a.asks), ...mine].map(a => [a.id, a.handle]));      // an app that only opens on something (Documents, Slide) stands in its kind too
    const window$ = e => ({ ...one(e), held: (!own && held(e)) || undefined });      // (held: in a menu of others, an app under a superpower they were not given stays where it is)
    return { ok: true, of: kind, space: whose ? { ...said(whose), mine: whose.people.get(N(me.id)) } : undefined, site: { handle: site.handle, name: site.name || site.host, host: site.host || '', cover: site.logo || '' }, saved: menu.rows.length > 0 || menu.widgets.size > 0 || undefined, entity: menu.entity ? menu.entity.handle : undefined,
      list: list.map(window$), widgets: await Promise.all(layered(next.widgets, [menu.widgets]).map(async w => ({ key: w.key, name: w.name, cover: w.cover, about: w.about, on: w.on, view: (await able(w)) ? undefined : false }))),
      back: { from: next.from, space: next.space ? next.space.name : undefined, list: base.map(window$), widgets: next.widgets.map(w => [w.key, w.on]) },
      may: { own: r.own, site: r.site, spaces: [...treeOf(p, r.spaces)].map(([t, deep]) => ({ ...said(t), deep, has: (T.has(t.id) && T.get(t.id).rows.length > 0) || undefined })) }, openers: openers.map(({ id, ...a }) => a),
      apps: mine.map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about || '', gated: a.gated || undefined, hidden: a.hidden || undefined, held: held(a) || undefined })), kinds: (await kinds()).map(k => ({ handle: k.handle, name: k.name, apps: k.apps.map(id => inKind.get(id)).filter(Boolean) })), most: MAY.entries, pinsMost: MAY.pins };
  }
  // the spaces they may give a menu, as the tree has them, each with how deep it stands there
  function* treeOf(p, ids, at = p.tops, deep = 0) { for (const id of at) { const t = p.byId.get(id), on = ids.has(id) && !t.archived; if (on) yield [t, deep]; yield* treeOf(p, ids, t.kids, on ? deep + 1 : deep); } }

  /* What was put together in the window, read back: { rows, outs: what a member took out of their own, states: every widget }.
       body.items    everything in the menu in its order, each said in words (`named`)
       body.out      what was taken out of a member's own menu, of what the menu underneath has; not said, that stays as it was
       body.widgets  every widget in its order: ["@handle" or "#hashtag", on]; one that is not said stays as it is, after the others
     `feet`: the widgets as this menu has them now. An app under a superpower stays where whoever may change any menu put it when somebody else saves, and nobody else puts one in. */
  async function wanted(me, { kind, menu, r, can }, body, feet) {
    const apps = [...(await byId()).values()], closed = await shutTo(can), rows = [], lines = x => (Array.isArray(x) ? x : []).slice(0, 200).map(t => String(t || '').trim()).filter(Boolean), gated = id => { const a = apps.find(y => y.id === id); return !!a && a.gated; };
    for (const text of lines(body.items)) {
      const shut = apps.find(a => String(a.handle).toLowerCase() === bare(text) && text[0] === '@' && !shows(a, can, closed));
      if (shut) { if (kind === 'own' || !menu.rows.some(y => y.of === shut.id)) throw new Say(Sx('SayIsNotAnAppYouCanPutInYourMenu1zpk', "@{} is not {an app} you can put in your menu", shut.handle)); continue; }
      const x = await named(can, text, apps); if (rows.some(y => same(y, x))) throw new Say(Sx('SayIsInTheMenuTwice8gpe', "{} is in the menu twice", text));
      if (x.what === 'intent' && kind === 'site' && !x.open) throw new Say(Sx('SayIsNotOpenToEveryoneSoItCannotBeInAMenuEveryo0ybm', "#{} is not open to everyone, so it cannot be in a menu everyone here has", x.hashtag));
      await opens(x, can, menu.rows); rows.push({ what: x.what, of: x.of, by: x.by, says: '', hashtag: x.hashtag, title: x.title, cover: x.cover });
    }
    if (kind !== 'own' && !r.boss) menu.rows.forEach((x, i) => { if (x.what === 'app' && gated(x.of)) rows.splice(Math.min(i, rows.length), 0, { what: 'app', of: x.of, by: 0, says: '' }); });
    const outs = kind === 'own' && !Array.isArray(body.out) ? menu.rows.filter(x => x.says === 'out' && !rows.some(y => same(y, x))) : [];
    if (kind === 'own') for (const text of lines(body.out)) { const x = await named(can, text, apps).catch(() => null); if (x && !rows.some(y => same(y, x))) outs.push({ what: x.what, of: x.of, by: x.by }); }
    const keyed = t => { const k = String(t || '').trim().toLowerCase(); return /^[@#]/.test(k) ? k : '@' + k; }, state = (w, on) => ({ id: w.id, intent: w.intent, on }), said = (Array.isArray(body.widgets) ? body.widgets : []).slice(0, 200).map(w => ({ w: feet.find(x => x.key.toLowerCase() === keyed(w && w[0])), on: !!(w && w[1]) })).filter((x, i, l) => x.w && l.findIndex(y => y.w === x.w) === i).map(x => state(x.w, x.on));
    return { rows, outs, states: !Array.isArray(body.widgets) ? null : [...said, ...feet.filter(w => !said.some(x => x.id === w.id)).map(w => state(w, w.on))] };
  }
  // what somebody puts in a menu has an end. In a member's own only what they pinned counts, and not what the menu underneath (`base`) has besides
  const few = (rows, base) => { for (const [app, most] of [[true, MAY.entries], [false, MAY.pins]]) if (rows.filter(x => (x.what === 'app') === app && !base.some(b => same(b, x))).length > most) throw TOO_MANY({ what: app ? 'app' : '' }, most); };
  /* Save; or Reset (body.reset), which takes back everything under the menu. A site's entries and a space's are written once they differ from
     the next menu's, and from then on: who only turns a widget on goes on having the next menu's entries, and what is
     added to it later. An intent whoever saves may not open stays where it was. With `try` it is looked at and nothing is written: a proposal that could not be saved is not shown (apps/3904759.told.js) */
  async function save(site, me, body = {}) {
    const at = await asked(site, me, body), { kind, whose, can } = at, own = kind === 'own', next = await back(site, me, at), [menu] = await whole([at.menu], me), want = body.reset ? null : await wanted(me, at, body, layered(next.widgets, [menu.widgets])), base = own && want ? (await drawn(next.rows, can)).map(e => e.row) : [];
    if (want) few(want.rows, base);
    if (want && !want.rows.length && (!own || want.outs.length >= base.length)) throw new Say(Sx('SayAddAtLeastOneAppToYourMenuOrRestoreTheDefaul8h4d', "Add at least one {app} to your menu, or restore the default menu"));
    if (body.try) return { ok: true };
    const by = { domain: site.id, by: me.id }, read = new Set(menu.rows.map(x => x.link));
    const done = await together(pool, async run => {
      const now = await nowOf(run, kind, site, own ? me : whose); if (!now.kind) throw NOT_YET();
      if (!want) return { interactions: await empty(run, { ...by, menu: now }), entity: now.entity };
      const alike = !now.rows.length && want.rows.length === next.rows.length && want.rows.every((x, i) => same(x, next.rows[i]) && (x.by || 0) === (next.rows[i].by || 0));
      const still = now.rows.filter(x => x.what === 'intent' && !read.has(x.link) && !want.rows.some(y => same(y, x)));      // what they are not shown
      const rows = own ? [...kept(want.rows, base, now.rows, want.outs), ...still] : alike ? null : still.reduce((l, x) => { l.splice(Math.min((x.num || 1e9) - 1, l.length), 0, { what: x.what, of: x.of, by: x.by, says: '' }); return l; }, want.rows.slice());
      return write(run, { ...by, kind, site, whose: own ? me : whose, rows, states: want.states, every: next.widgets, freeHandle, now });
    });
    moved();
    if (done.interactions) log('[menu] @' + me.handle + ' ' + (want ? (done.made ? 'made' : 'changed') : 'reset') + ' ' + (own ? 'their own left menu' : 'the left menu of ' + (kind === 'site' ? 'everyone' : '@' + whose.handle)) + ' on ' + (site.host || site.name) + (done.entity ? ' (@' + done.entity.handle + ')' : '') + ', ' + done.interactions + ' interactions');
    return { ok: true, interactions: done.interactions, entity: done.entity ? done.entity.handle : undefined, menu: own ? await ofMine(site, me) : undefined };
  }
  /* "See it as": the menu somebody would have with what stands in the window, a site's or a space's, before it is saved. body.as: "visitor", "member",
     "space:handle" (somebody in that space and in no other), or "@handle", a person: whose menu that is, is for whoever may change any to
     look at, and of whoever runs a space they are in. */
  async function seen(site, me, body = {}) {
    const at = await asked(site, me, body), next = await back(site, me, at), [menu] = await whole([at.menu], me), want = await wanted(me, at, body, layered(next.widgets, [menu.widgets])), as = String(body.as || ''), alike = !at.menu.rows.length && want.rows.length === next.rows.length && want.rows.every((x, i) => same(x, next.rows[i]));
    const instead = { kind: at.kind, space: at.whose ? at.whose.id : 0, told: true, entity: at.menu.entity, rows: alike ? [] : numbered(want.rows), widgets: new Map((want.states || []).map((w, i) => [w.id, { on: w.on, intent: w.intent, num: WIDGETS_FROM + i }])) };
    let who = { me: null }, name = '';
    if (as === 'member') who = { me: { id: 0 } };
    else if (as.startsWith('space:')) { const t = spaces.find(at.p, as.slice(6)); if (!t) throw NOT(); who = { me: { id: 0 }, how: { in: new Map([[t.id, 'member']]) } }; name = t.name; }
    else if (as !== 'visitor') {
      const [u] = await mench.entities(q, { named: bare(as) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), how = spaces.stand(at.p, N(u && u.id));
      if (!u || !(at.r.boss || N(u.id) === N(me.id) || [...how.in.keys()].some(t => at.r.spaces.has(t)))) throw new Say(Sx('SayWhoseMenuThatIsIsNotYoursToLookAt7clr', "Whose menu that is, is not yours to look at"));
      const them = await member(N(u.id)); who = { me: them, how, own: (await rights(site, them)).own }; name = u.name;
    }
    const h = await has(site, { ...who, eyes: me }, instead), of = l => [...new Set(l.map(m => (at.p.byId.get(m.space) || {}).name).filter(Boolean))];
    return { ok: true, from: h.from, mine: h.mine.length > 0 || undefined, name, given: of(h.given), added: of(h.added), list: (await entries(h, who.me)).map(one), widgets: who.me ? h.widgets.filter(w => w.on).map(w => w.key) : [] };
  }
  /* The menu somebody has, whosever it is, as an AI model they ask is told it (apps/3904759.told.js): { from, spaces: whose it is, where it is a space's, changed: they changed it themselves, list: its entries, each with what it is
     for and the handle its app was born with, by which its number is asked, more: the apps they may open that are not in it, widgets: those that are on, may: which menus they may change } */
  async function mine(site, me) {
    const r = await rights(site, me), h = await has(site, { me, how: await stand(me), own: r.own }), list = await entries(h, me), apps = await byId(), shut = await shutTo(me), p = await spaces.now(), there = new Set(list.map(e => (e.row.what === 'app' ? e.row.of : 0))), called = id => (p.byId.get(id) || {}).name;
    return { from: h.from, spaces: h.given.map(m => called(m.space)).filter(Boolean), changed: h.mine.length > 0, list: list.map(e => ({ key: e.key, name: e.name, about: (e.row.what === 'app' ? (apps.get(e.row.of) || {}).about : e.row.title) || '', href: e.href, born: e.born, app: e.by })),
      more: [...apps.values()].filter(a => a.offered && !there.has(a.id) && shows(a, me, shut)).map(a => ({ key: '@' + a.handle, name: a.name, about: a.about, href: a.href })), widgets: h.widgets.filter(w => w.on).map(w => w.name), may: { own: r.own, site: r.site, spaces: [...treeOf(p, r.spaces)].map(([t]) => ({ handle: t.handle, name: t.name })) } };
  }
  /* A site's first menu (Domains, apps/7763693.js): everyone's entries without `out`, with the apps of its kind before the last one, which is Apps.
     `begin` writes it, as its maker, inside the making of the site; `first` is the same as its maker sees it before that. */
  const start = async (add, out = []) => { const all = (await everyone()).filter(r => !out.map(N).includes(r.of)); return numbered(joined([all.slice(0, -1), add.map(id => ({ what: 'app', of: N(id), by: 0, says: '' })), all.slice(-1)])); };
  const begin = async (run, { domain, by, site, add, out = [] }) => (add.length || out.length ? (await write(run, { domain, by, kind: 'site', site, rows: await start(add, out), freeHandle })).interactions : 0);
  const first = async (add, out) => (await drawn(await start(add, out), { id: 0 })).map(sent);

  // the apps that can open an intent or an entity a member names, by their handles
  const fits = async (me, text) => { const x = await named(me, String(text || '').split(' ')[0], []); return (await pins.fits(x.what, x.of, me)).map(a => a.handle); };

  return { ofSite, ofMine, widgetsOf, rights, open, save, pin, seen, mine, fits, begin, first, has };
};
Object.assign(module.exports, { KINDS, STEPS, FRAME, WIDGETS_FROM, INTENTS, list, bar, widgets, layered, listed, viewless, viewlessWords, under, onSite, ofMember, entities, unlisted, titleOf, keptNow, write, empty, copy, ofSpaces, merged, kept, same, inPlace });
