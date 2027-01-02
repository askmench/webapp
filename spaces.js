// https://mench.com/@5734145 Projects
'use strict';
/* Spaces: who is in one, and what that opens. The one rule, which every screen and every check goes by.

     a space        an entity placed under @Spaces (Spaces), or that a connection imports for. One can stand under another, five levels deep:
                   it is placed under it as a member is, and the value of that link references @SubTeam
     in a space     placed under it by somebody who runs it. Asking to join is a link too, and its value says so (ROLE): it opens nothing. On
                   a space that is also a site, thousands are placed by signing up there: in the space is who is said to be, by
                   a value that says a member or an administrator, and whoever made the site. A fact is no place in it: who was
                   born in Vancouver stands under it by a link that says so (apps/5736774.facts.js), and reads nothing for that
     opens         a member opens the spaces they are in and every space under those, down to one that is closed (@ClosedSpaces):
                   its connections, its tasks, everything kept to it
     runs          its administrators (the value says so), and whoever runs a space above it, down to one that is closed. Who may
                   run every space is a key action (@MayRunEverySpace, rights.js): a site's administrators, and whoever was given it. A space with no administrator of its own is run by whoever made it, who can
                   step down (said to be a member) or leave (blocked from it) once somebody runs a space above it: no space is without one

   Where somebody is placed is told to few (UNTOLD): who is in a space to whoever opens it or runs it, and who is on any other list, such as who is single, who
   came in 2022 or who has an account at all, to whoever made that list or runs a space it stands under. Of either to everybody where whoever runs it says so
   (@SpacesThatShowTheirPeople), and to nobody else, on its own page or on theirs. What somebody follows is theirs to show, and is no place in it.

   Who reads an intent kept to a space:

     whoever opens the space
     and whoever it speaks to: the people of the spaces under it, and on a site's space everyone who signed up there. Not where the
                   intent references @OnlyThisSpace or a kind of intent placed under that entity (a task, a skill)
     and no more than who runs the space, where it references a kind placed under @OnlyWhoRunsTheSpace (what payroll writes), or that entity itself: what two people of a space
                   write to each other, which whoever runs it reads beside them (apps/3541686.chats.js). Of some of these kinds whoever opens the space and was given the work with them reads as
                   well (LENT): who runs a payroll without running the space, who approves what was spent, who pays what is owed for Genie
     and nobody who only signed up on its site, where it references @OnlyItsPeople: what is written in the group of a space, read by its people, those of the spaces under
                   it and whoever opens it from above

   The shape of the spaces (which there are, which stands under which, who is in each) is held in memory and read again whenever
   Mench has moved, once a second at the most (apps/4341.pulse.js, the first pulse: it says who may read what). Where a reader is
   placed is read from Mench in the question itself, once for a question, however many intents it goes through: walked for every intent, one count of a much named member's intents would run for up to an hour.

   What Mench is, in full: https://mench.com/about */
const mench = require('./interactions');
const listOrder = require('./listorder');      // the one order of a list on Mench, as its followers are shown

const { INCLUDE: IN, BLOCK, FOLLOW } = require('./ids'), limits = require('./limits');
// what the link that places somebody in a space says of them (named.js): that they run it, that they are in it, or that they ask to be. Whoever made it and left it is blocked from it
// (listed.js), and was once placed in it as out, which is read of the past alone (ran)
const ROLE = require('./named')({ admin: 'TeamRolesAdministrator', member: 'TeamRolesMember', join: 'ActionAsksToJoin', out: 'ActionTakenOut' }, { was: { admin: 'admin', member: 'member', join: 'join', out: 'out' } });
const GOES = require('./numbers')({ deep: 'LevelsOfSpaces' });
const N = Number;
const asSpace = (ids = held.ids) => '@' + (N(ids.subteam) || 0);      // the value of the link that puts a space under another
// The kinds of intent placed under the entities that say an intent goes no further. Mench's list is what counts; these
// stand for one that holds nothing yet, as in the first seconds of a Mench that is given it: a payroll is never an ordinary intent
const KEEPS = { OnlyThisTeam: ['todo', 'Skill'], OnlyWhoRunsTheTeam: ['Payroll', 'PayrollAdjustment', 'PayrollExpense', 'GenieInvoice'], OnlyItsPeople: [] };
// the key actions that open a kind of these to whoever was given one, for everywhere or for this space, and opens the space (rights.js)
const LENT = { Payroll: ['MayRunPayrolls'], PayrollAdjustment: ['MayRunPayrolls'], PayrollExpense: ['MayRunPayrolls', 'MayApproveExpenses'], GenieInvoice: ['MayPayGenieBill'] };
const BORN = ['Workspaces', 'Facts', 'SubTeam', 'PMSCompanyOf', 'PMSConnections', 'ClosedTeams', 'ArchivedTasks', 'SpacesThatShowTheirPeople', 'ListsOfPeople', 'WhoRunsReadsMessages', ...Object.entries(KEEPS).flat(2)];
const BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const list = ids => `'{${[...ids].map(N).filter(Boolean).join(',')}}'::bigint[]`;
const pairs = rows => rows.map(([a, b]) => `(${N(a)}::bigint, ${N(b)}::bigint)`).join(', ');

// What the server hands over at its start (use): how to ask the database, who may run every space (the site's administrators, `admins`, and
// whoever was given it, `bosses`), who was given a key action (`holders`; 0 is everybody) and who for one space alone (`local`), which lists hold the members of Mench, and the pulse of Mench
const EMPTY = { ids: {}, bosses: new Set(), folks: [], open: [], byId: new Map(), tops: [], sites: [], down: [], up: [], runs: [], made: [], makers: [], kept: [], own: [], folk: [], facts: [], lent: new Map(), local: new Map(), marks: { kept: '', own: '', folk: '' } };
let held = EMPTY, at = null, reading = null;
const signed = { at: null, by: new Map() };                    // who signed up on a site (signedUp, below)
const has = { q: null, idsOf: async () => ({}), admins: new Set(), bosses: async () => [], holders: async () => [], local: async () => [], members: async () => [], domains: 0, pulse: async () => '', keep: null, here: () => null };
const use = given => { Object.assign(has, given); held = EMPTY; at = null; signed.at = null; };
const overall = (p = held) => new Set([...has.admins, ...p.bosses]);      // who runs every space

/* ---------- in SQL ---------- */
// `x` is a space: a column, or an id. The database is handed the spaces, which are few: asked to look each one up it would take
// a question about who reads thirty intents for one about millions of rows, and go through every intent kept to anybody
const IS_SPACE = x => `${x} = ANY(${list(held.byId.keys())})`;
// A site: the entity a domain is served as, now or ever (one whose domain was taken away still holds everyone who signed up there)
const IS_SITE = x => N(has.domains) ? `(EXISTS (SELECT 1 FROM mench.active_links sd WHERE sd.entity_in = ${N(has.domains)} AND sd.entity_out = ${x} AND sd.value ~ '[.]')
    OR EXISTS (SELECT 1 FROM mench.interactions sc WHERE sc.entity_out = ${x} AND sc.entity_in = ${N(has.domains)} AND sc.entity_type = ${IN} AND sc.value ~ '[.]'))` : 'false';
/* The entities a member is in, as SQL for a set of ids: the spaces, and any other entity they are placed under. `w` is the member:
   an id, or the place of a parameter ('$2'). What somebody writes about themselves counts only on a space they made, or where a
   site administrator wrote it. */
const NO_FACT = (a, facts = held.facts) => (facts.length ? ` AND coalesce(${a}.value, '') <> ALL('{${facts.join(',')}}'::text[])` : '');
const IS_IN = a => `(${ROLE.is(a + '.value', 'join')}) IS NOT TRUE${NO_FACT(a)}`;             // a link that puts somebody in an entity: not one that asks to join, and no fact that names it
const PLACED = w => `SELECT gm.entity_in AS id FROM mench.active_links gm WHERE gm.entity_type = ${IN} AND gm.entity_out = ${w} AND gm.entity_in IS NOT NULL AND ${IS_IN('gm')} AND ${BARE('gm')}
    AND (gm.entity_creator <> gm.entity_out OR gm.entity_creator = ANY(${list(overall())}) OR NOT ${IS_SPACE('gm.entity_in')}${held.made.length ? ` OR gm.entity_in IN (SELECT mt.id FROM (VALUES ${pairs(held.made)}) mt(id, who) WHERE mt.who = ${w})` : ''})`
  + (held.sites.length ? ` AND (gm.entity_in <> ALL(${list(held.sites)}) OR ${ROLE.is('gm.value', 'member', 'admin')})` : '')
  + (held.makers.length ? ` UNION ALL SELECT mk.id FROM (VALUES ${pairs(held.makers)}) mk(id, who) WHERE mk.who = ${w}` : '');
// what they open: those, and the spaces under them
const OPENS = w => !held.down.length ? `(${PLACED(w)})` : `(WITH gd AS MATERIALIZED (${PLACED(w)}) SELECT id FROM gd UNION ALL SELECT gk.b FROM gd JOIN (VALUES ${pairs(held.down)}) gk(a, b) ON gk.a = gd.id)`;
// the spaces an intent of which speaks to them, though they do not open it: those above theirs (ABOVE), and the sites they signed up on (SIGNED)
const ABOVE = w => (held.up.length ? `SELECT gu.b FROM (${PLACED(w)}) gd JOIN (VALUES ${pairs(held.up)}) gu(a, b) ON gu.a = gd.id` : ''),
  SIGNED = w => (held.sites.length ? `SELECT gs.entity_in FROM mench.active_links gs WHERE gs.entity_type = ${IN} AND gs.entity_out = ${w} AND gs.entity_in = ANY(${list(held.sites)}) AND ${IS_IN('gs')} AND ${BARE('gs')}` : '');
const SPEAKS = w => [ABOVE(w), SIGNED(w)].filter(Boolean).join(' UNION ALL ');
/* What a member is in, asked where an intent says who must not read it: the entities they are placed under, the spaces above those, and the sites they
   signed up on. Not the spaces they only open from above: an intent that leaves out the cleaners is read by whoever runs them. */
const WITHIN = w => [`SELECT id FROM (${PLACED(w)}) gw`, SPEAKS(w)].filter(Boolean).join(' UNION ALL ');
// what they run, as far as an intent of payroll asks: whoever runs every space all of them, anyone else the ones the picture says
const RUNS = w => `(SELECT gn.b FROM (VALUES ${pairs(held.runs.length ? held.runs : [[0, 0]])}) gn(a, b) WHERE gn.a = ${w})`;
const NAMES = (intent, ids) => `EXISTS (SELECT 1 FROM mench.active_links gx WHERE gx.intent_in = ${intent}.id AND gx.entity_in = ANY(${list(ids)}) AND gx.entity_out IS NULL AND gx.intent_out IS NULL)`;
/* The four lists of entities a question of who may read needs of one member: asked as part of every such question they are most of what it costs the database, a dozen times for one page. A request
   that only reads has them worked out once, as it begins (`ready`), by the same words, out of the memory (memory.js), which lets go of them as soon as somebody is placed in anything or taken out of it;
   `known` gives them to the questions of that request, for ten seconds and no longer. Whoever has none of them (a job of the server, a request that writes, another member) asks the whole question. */
const LISTS = { opens: OPENS, above: ABOVE, signed: SIGNED, within: WITHIN };
async function ready(id) {
  const here = has.here(), w = N(id); if (!here || !w) return; await now();
  const [r] = await (has.keep || has.q)(`SELECT ${Object.entries(LISTS).map(([k, of]) => `ARRAY(${of('$1::bigint') || 'SELECT 0::bigint WHERE false'}) AS ${k}`).join(', ')}`, [w]);
  here.set(w, { at: Date.now(), ...Object.fromEntries(Object.keys(LISTS).map(k => [k, [...new Set(r[k].map(N))]])) });
}
const known = id => { const here = has.here(), r = here && here.get(N(id)); return r && Date.now() - r.at < 10000 ? r : null; };
// one of the four in a question: the ids, where they are known, or what gives them; '' for one that holds nothing
const among = (col, w, id, k) => { const of = known(id); if (of) return of[k].length ? `${col} = ANY(${list(of[k])})` : ''; const ask = LISTS[k](w); return ask && `${col} IN (${ask})`; };
/* Whether the entity in `col`, which the intent `intent` is kept to, lets the member `w` read it, as SQL for true or false. `id`: the member's number, where `w` is the place of a parameter. */
const READS = (col, intent, w, id = N(w)) => {
  const far = [...held.kept, ...held.own], but = ids => (ids.length ? ` AND NOT ${NAMES(intent, ids)}` : ''), any = (is, more) => is && `(${is}${more})`;
  const lent = held.own.filter(k => [id, 0].some(x => (held.lent.get(N(x)) || []).includes(k))), opens = (kinds, where) => (kinds.length ? ` OR (${where}${NAMES(intent, kinds)} AND NOT ${NAMES(intent, held.own.filter(k => !kinds.includes(k)))})` : '');
  const also = opens(lent, '') + [...(held.local.get(N(id)) || [])].map(([space, kinds]) => opens([...new Set([...lent, ...kinds])], `${col} = ANY(${list([space, ...under$(held, space)])}) AND `)).join('');
  const runs = held.own.length ? ` AND (NOT ${NAMES(intent, held.own)} OR NOT ${IS_SPACE(col)} OR ${w} = ANY(${list(overall())}) OR ${col} IN ${RUNS(w)}${also})` : '';
  return `(${[any(among(col, w, id, 'opens'), runs), any(among(col, w, id, 'above'), but(far)), any(among(col, w, id, 'signed'), but([...far, ...held.folk]))].filter(Boolean).join(' OR ') || 'false'})`; };

/* What a reply to this intent says beside its readers, where the intent goes no further than its space, or than who runs it: the
   reply is not the task or the payroll the intent is, so by its limits alone it would speak to the spaces under. '@OnlyThisSpace',
   '@OnlyWhoRunsTheSpace', '@OnlyItsPeople', or '' (readers.js for what people write, apps/3467924.js for what an AI does). `run` asks the database. */
async function stops(run, intent) {
  return !held.kept.length && !held.own.length && !held.folk.length ? '' : stopOf(await mench.links(run, { intent_in: intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.entity_type AS type, l.entity_in'));
}
// the same from what an intent references, for one that is being written: [{ type, entity_in }]
const LETS = /** @type {const} */ ({ by: 'entity', out: false });      // the references that let in who is in an entity (limits.js)
const stopOf = refs => { const p = held, names = ids => refs.some(r => ids.includes(N(r.entity_in)));
  return !refs.some(r => limits.of(LETS).includes(N(r.type)) && p.byId.has(N(r.entity_in))) ? '' : names(p.own) ? p.marks.own : names(p.kept) ? p.marks.kept : names(p.folk) ? p.marks.folk : ''; };
/* How far an intent goes that references these entities: 0 to everyone its space speaks to, 1 to its people and not to who signed up on its site, 2 no further than its space
   (a task, a skill), 3 to who runs it alone (payroll) */
const farOf = about => { const { kept, own, folk } = held, names = ids => about.some(id => ids.includes(N(id))); return names(own) ? 3 : names(kept) ? 2 : names(folk) ? 1 : 0; };
const farAt = line => { const { marks } = held; return !line ? 0 : line === marks.own ? 3 : line === marks.kept ? 2 : line === marks.folk ? 1 : 0; };      // the same of the line stopOf gives

/* ---------- the shape, held in memory ---------- */
/* { byId: Map(id → a space), tops: the spaces under none, in their order, ... }. A space:
     { id, handle, name, cover, creator, on (the site it was started on), site, closed, archived, shows (everybody is told who is in it), place (its place on the list of spaces), up (the space above, 0),
       hung (the link that puts it there, and its number), kids: [ids, in order],
       people: Map(member → 'admin' | 'member'), others: [entities placed in it that have no account], asking: [members who asked to join] } */
async function read() {
  const { q } = has, ids = await has.idsOf(q, BORN), bosses = new Set((await has.bosses()).map(N)), all = overall({ bosses });
  const [listed, said$, open$, who$] = await Promise.all([ids.workspaces, ids.facts, ids.spacesthatshowtheirpeople, ids.listsofpeople].map(id => mench.links(q, { entity_in: id || 0, entity_type: IN, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id, l.num, l.id AS link'))), facts = said$.map(r => '@' + r.id), open = [...new Set(open$.map(r => N(r.id)))];      // (facts: what the value of a link says that is one. open: what everybody is told who is in. who: the lists that only somebody stands on)
  const for$ = ids.pmscompanyof ? await mench.links(q, { entity_in: ids.pmscompanyof, entity_type: IN, alone: true, if: 'l.num <> l.entity_creator' }, 'DISTINCT l.num AS id') : [];
  const every = [...new Set([...listed, ...for$].map(r => N(r.id)).filter(Boolean))], byId = new Map();
  for (const u of every.length ? await mench.entities(q, { id: every, given: { x: ids.closedteams || 0, x2: ids.archivedtasks || 0 } }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator, (SELECT b.entity_domain FROM mench.interactions b WHERE b.id = u.id) AS begun, ${IS_SITE('u.id')} AS site, EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_in = :x AND c.entity_out = u.id AND c.entity_type = ${IN} AND ${BARE('c')}) AS closed, EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_in = :x2 AND a.entity_out = u.id AND a.entity_type = ${IN} AND ${BARE('a')}) AS archived`) : [])
    byId.set(N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, creator: N(u.creator), on: N(u.begun) || 0, site: u.site === true, closed: u.closed === true, archived: u.archived === true, shows: open.includes(N(u.id)), place: null, up: 0, hung: null, kids: [], people: new Map(), others: [], asking: [] });
  for (const r of listed) { const t = byId.get(N(r.id)); if (t && (!t.place || listOrder.under([t.place, { id: N(r.link), num: N(r.num) || 0 }])[0] !== t.place)) t.place = { id: N(r.link), num: N(r.num) || 0 }; }
  const known = [...byId.keys()], sites = known.filter(id => byId.get(id).site);

  // which stands under which: the newest link stands, and whatever would close a ring is read as standing at the top
  const under = new Map();
  if (known.length) for (const l of await mench.links(q, { entity_out: known, entity_type: IN, value: asSpace(ids), entity_in: known, alone: true }, 'l.id, l.entity_in, l.entity_out, l.num', 'l.id')) {
    const a = N(l.entity_in), b = N(l.entity_out); if (a !== b && byId.has(a)) under.set(b, { up: a, id: N(l.id), num: N(l.num) || 0 }); }
  for (const id of [...under.keys()]) { const seen = new Set([id]); for (let x = under.get(id); x; x = under.get(x.up)) { if (seen.has(x.up)) { under.delete(id); break; } seen.add(x.up); } }
  for (const [id, x] of under) Object.assign(byId.get(id), { up: x.up, hung: { id: x.id, num: x.num } });
  const order = (rows, of) => listOrder.under(rows.map(t => ({ ...(of(t) || { id: t.id, num: 0 }), t }))).map(x => x.t);
  for (const t of byId.values()) t.kids = order([...byId.values()].filter(k => k.up === t.id), k => k.hung).map(k => k.id);
  const tops = order([...byId.values()].filter(t => !t.up), t => t.place).map(t => t.id);

  // who is in each (PLACED says the same of one member): on a site, only who is said to be
  const members = await has.members(), stepped = new Set();      // stepped: the spaces whose maker said they no longer run it
  if (known.length) for (const m of await mench.links(q, { entity_in: known, entity_type: [IN, BLOCK], entity_out: mench.SOME, alone: true, given: { sites, members, brought: ids.pmsconnections || 0 }, if: `l.value IS DISTINCT FROM '${asSpace(ids)}'${NO_FACT('l', facts)} AND (l.entity_type = ${BLOCK} OR l.entity_in <> ALL(:sites::bigint[]) OR ${ROLE.is('l.value')})
        AND NOT EXISTS (SELECT 1 FROM mench.active_links cx WHERE cx.entity_in = :brought AND cx.entity_out = l.entity_out AND cx.entity_type = ${IN} AND ${BARE('cx')})` }, `l.entity_in AS space, l.entity_out AS who, l.entity_type = ${BLOCK} AS out, l.value, l.entity_creator AS creator, EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_out = l.entity_out AND a.entity_in = ANY(:members::bigint[]) AND a.entity_type = ${IN} AND ${BARE('a')}) AS person`, 'l.id')) {
    const t = byId.get(N(m.space)), who = N(m.who), by = N(m.creator), role = m.out ? 'out' : ROLE.of(m.value); if (who === t.id) continue;
    if (role === 'member' || role === 'out') { if (who === t.creator) stepped.add(t.id); if (role === 'out') continue; }
    if (role === 'join') { if (!t.asking.includes(who)) t.asking.push(who); continue; }
    if (by === who && who !== t.creator && !all.has(who)) continue;
    if (!m.person) { if (!t.others.includes(who)) t.others.push(who); continue; }
    if (role === 'admin' || !t.people.has(who)) t.people.set(who, role === 'admin' ? 'admin' : 'member'); }
  // a space with no administrator of its own is its maker's, while they have an account, unless they stepped down and somebody
  // runs a space above it. From the top down, since that is what a space under another is asked
  const makers = [], alive = new Set((await mench.links(q, { entity_out: [...new Set([...byId.values()].map(t => t.creator))], entity_in: members, entity_type: IN, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)));
  const own = t => [...t.people.values()].includes('admin'), run = t => own(t) || (!!t.up && !t.closed && run(byId.get(t.up)));
  for (const t of [...byId.values()].sort((a, b) => above$({ byId }, a.id).length - above$({ byId }, b.id).length)) {
    if (!own(t) && alive.has(t.creator) && !(stepped.has(t.id) && run(t))) { if (!t.people.has(t.creator)) makers.push([t.id, t.creator]); t.people = new Map([[t.creator, 'admin'], ...[...t.people].filter(([id]) => id !== t.creator)]); }
    t.asking = t.asking.filter(id => !t.people.has(id)); }

  // what is placed under the entities that say an intent goes no further
  const kinds = new Map(), says = [ids.onlythisteam, ids.onlywhorunstheteam, ids.onlyitspeople].map(N).filter(Boolean);
  for (const r of await mench.links(q, { entity_in: says, entity_type: IN, entity_out: mench.SOME, alone: true }, 'l.entity_in, l.entity_out'))
    kinds.set(N(r.entity_in), [...(kinds.get(N(r.entity_in)) || []), N(r.entity_out)]);
  // (marks: how an intent references each of them, by the handles they have today)
  const said = h => { const id = N(ids[h.toLowerCase()]) || 0; return [id, ...(kinds.get(id) || KEEPS[h].map(k => N(ids[k.toLowerCase()])))].filter(Boolean); }, named = new Map((await mench.entities(q, { id: says }, 'id, handle')).map(u => [N(u.id), '@' + u.handle]));
  const lent = new Map(), local = new Map(); for (const [kind, acts] of Object.entries(LENT)) { const id = N(ids[kind.toLowerCase()]); if (id) for (const act of acts) { for (const who of await has.holders(act)) lent.set(N(who), [...new Set([...(lent.get(N(who)) || []), id])]);
    for (const { who, space } of await has.local(act, { byId, bosses })) { const at = local.get(N(who)) || new Map(); local.set(N(who), at.set(N(space), [...new Set([...(at.get(N(space)) || []), id])])); } } }
  return whole({ ids, bosses, lent, local, folks: [...new Set([...members, ...who$.map(r => r.id)].map(N))], open, byId, tops, sites, makers, facts, kept: said('OnlyThisTeam'), own: said('OnlyWhoRunsTheTeam'), folk: said('OnlyItsPeople'), marks: { kept: named.get(N(ids.onlythisteam)) || '', own: named.get(N(ids.onlywhorunstheteam)) || '', folk: named.get(N(ids.onlyitspeople)) || '' } });
}
// which space opens which, which are above which, and who runs which, as pairs: what a question to Mench is asked with
function whole(p) {
  Object.assign(p, { down: [], up: [], runs: [], made: [] });
  for (const t of p.byId.values()) { if (t.creator) p.made.push([t.id, t.creator]); for (const b of under$(p, t.id)) p.down.push([t.id, b]); for (const a of above$(p, t.id)) p.up.push([t.id, a]);
    for (const [who, role] of t.people) if (role === 'admin') for (const b of [t.id, ...under$(p, t.id)]) p.runs.push([who, b]); }
  return p;
}
/* In a test of another file, which has no database: the spaces as it says them, in place of Mench's.
   [{ id, handle, name, up, creator, on, site, closed, archived, shows, people: { member: 'admin' | 'member' }, asking: [], others: [], signed: [] }] */
function stub(list = [], { admins = [], folks = [], open = [], kept = [], own = [], folk = [], lent = new Map(), local = new Map(), ids = {}, marks = { kept: '@OnlyThisSpace', own: '@OnlyWhoRunsTheSpace', folk: '@OnlyItsPeople' } } = {}) {
  const byId = new Map(list.map(t => [t.id, { name: t.handle, cover: '', creator: 0, on: 0, site: false, closed: false, archived: false, shows: false, place: null, up: 0, hung: null, asking: [], others: [], ...t, kids: list.filter(k => k.up === t.id).map(k => k.id), people: new Map(Object.entries(t.people || {}).map(([id, role]) => [N(id), role])) }]));
  has.admins = new Set(admins); has.q = async () => []; has.pulse = async () => 'stub'; at = ['stub', ...admins].join(); signed.at = at; signed.by = new Map(list.map(t => [t.id, new Set(t.signed || [])]));
  held = whole({ ids, bosses: new Set(), lent, local, folks, open: [...open, ...list.filter(t => t.shows).map(t => t.id)], byId, tops: list.filter(t => !t.up).map(t => t.id), sites: list.filter(t => t.site).map(t => t.id), makers: [], facts: [], kept, own, folk, marks });
  return held;
}
// the spaces under one, down to a closed one (`all`: past those too, closed ones among them), and the spaces above one, nearest first
const under$ = (p, id, all = false) => { const t = p.byId.get(N(id)); return !t ? [] : t.kids.flatMap(k => !all && p.byId.get(k).closed ? [] : [k, ...under$(p, k, all)]); };
const above$ = (p, id) => { const out = []; for (let t = p.byId.get(N(id)); t && t.up; t = p.byId.get(t.up)) out.push(t.up); return out; };

// The shape as it stands now: read again when Mench has moved since
async function now() {
  const v = [await has.pulse(), ...has.admins].join(), stands = () => at !== null && at === v;      // (who administers the site is part of the shape)
  if (stands()) return held;
  if (reading) { await reading; if (stands()) return held; }      // (it is being read: right for whoever came meanwhile, unless Mench has moved since that was begun)
  if (!reading) { const began$ = Date.now(); console.log('[probe] ' + began$ + ' shape read begins v=' + String(v).slice(0, 24) + ' at=' + String(at).slice(0, 24)); reading = read().then(p => { held = p; at = v; console.log('[probe] ' + Date.now() + ' shape read ends v=' + String(v).slice(0, 24) + ' took=' + (Date.now() - began$) + ' bosses=' + [...p.bosses].join(',')); }).finally(() => { reading = null; }); }
  await reading;
  return held;
}
const under = (p, id, all) => under$(p, id, all), above = (p, id) => above$(p, id);
const height = (p, id) => { const t = p.byId.get(N(id)); return !t ? 0 : 1 + Math.max(0, ...t.kids.map(k => height(p, k))); };
const level = (p, id) => 1 + above$(p, id).length;

/* How a member stands: { in: Map(space → 'admin' | 'member'), opens: Set, runs: Set, shut: Set, boss }. `shut` are the closed spaces
   under what they open: they see such a space's name and how many are in it, and nothing else of it. `boss`: they may run every space.
   `stand` is the same from a shape already read, for whoever is inside a change to Mench and must not wait for another reading. */
const of = async me => stand(await now(), N(me && me.id));
function stand(p, id) {
  const mine = new Map(), opens = new Set(), runs = new Set(), shut = new Set(), boss = !!id && (has.admins.has(id) || p.bosses.has(id));
  if (id) for (const t of p.byId.values()) { const role = t.people.get(id); if (!role) continue; mine.set(t.id, role);
    for (const b of [t.id, ...under$(p, t.id)]) { opens.add(b); if (role === 'admin') runs.add(b); } }
  for (const o of opens) for (const k of p.byId.get(o).kids) if (!opens.has(k)) shut.add(k);
  if (boss) for (const t of p.byId.keys()) runs.add(t);
  return { in: mine, opens, runs, shut, boss };
}
/* Whose place a reader is not told of. UNTOLD(a, id)  in SQL: the link `a` places somebody, in a space this reader neither opens nor runs, or on another list that they did not make and that stands under no space they run,
   and nobody who runs it said that everybody may know. SOMEBODY(a): it places somebody, who has an account, or stands on a list that only people stand on (@ListsOfPeople), such as those with a first name: a guest who was brought along has no account. Their own place is no secret to them. `id`: the reader,
   or several who all read it, 0 for a visitor. (Of a shape already read: ask `now` first) */
const SOMEBODY = a => (held.folks.length ? `EXISTS (SELECT 1 FROM mench.active_links ut WHERE ut.entity_out = ${a}.entity_out AND ut.entity_in = ANY(${list(held.folks)}) AND ut.entity_type = ${IN} AND ${BARE('ut')})` : 'false');
const knows = (p, id) => { const how = stand(p, N(id)); return new Set([...p.open, ...[...p.byId.keys()].filter(t => how.opens.has(t) || how.runs.has(t))]); };
const UNTOLD = (a, id = 0) => { if (Array.isArray(id)) return `(${id.length ? id.map(x => UNTOLD(a, x)).join(' OR ') : UNTOLD(a)})`;
  const me = N(id), runs = me ? stand(held, me).runs : new Set(), its = !me ? '' : ` AND NOT (NOT ${IS_SPACE(a + '.entity_in')} AND (EXISTS (SELECT 1 FROM mench.active_entities um WHERE um.id = ${a}.entity_in AND um.entity_creator = ${me})${!runs.size ? '' : `
      OR EXISTS (SELECT 1 FROM mench.active_links us WHERE us.entity_out = ${a}.entity_in AND us.entity_in = ANY(${list(runs)}) AND us.entity_type = ${IN} AND ${BARE('us')})`}))`;
  return `(${a}.entity_type <> ${FOLLOW} AND ${a}.entity_in <> ALL(${list(knows(held, me))}) AND ${a}.entity_out <> ${me} AND ${BARE(a)}
    AND ${SOMEBODY(a)}${its})`; };
// the same of somebody and what they stand or stood in, which may be no link any more: those of `at` of which this reader is not told it (apps/12759919.js)
const untold = async (who, at, id) => new Set(at.length ? (await has.q(`SELECT v.entity_in AS id FROM (SELECT unnest($1::bigint[]) AS entity_in, $2::bigint AS entity_out, ${IN}::bigint AS entity_type, NULL::bigint AS intent_in, NULL::bigint AS intent_out) v WHERE ${UNTOLD('v', id)}`, [at.map(N), N(who)])).map(r => N(r.id)) : []);
// a space by its handle, or its id
const find = (p, h) => { const want = String(h || '').replace(/^@/, '').trim().toLowerCase(); return !want ? null : [...p.byId.values()].find(t => t.handle.toLowerCase() === want) || p.byId.get(N(want)) || null; };
// who runs a space, themselves: its administrators, those of the spaces above it (a closed space has none above), and whoever runs them all
const runners = (p, id, every = true) => { const out = every ? overall(p) : new Set(); for (let t = p.byId.get(N(id)); t; t = t.closed ? null : p.byId.get(t.up)) for (const [who, role] of t.people) if (role === 'admin') out.add(who); return out; };
// Who answers for a space: the administrators of the nearest one, from it upwards, that has any (above a closed one there is nobody). `who`: for what this member asks of it, those above every
// space they administer themselves: nobody where there is none, and then they answer for it alone
const heads = (p, id, who = 0) => { const line = []; for (let t = p.byId.get(N(id)); t; t = t.closed ? null : p.byId.get(t.up)) line.push([...t.people].filter(([, role]) => role === 'admin').map(([x]) => x));
  return line.slice(line.findLastIndex(l => l.includes(N(who))) + 1).find(l => l.length) || []; };
// The one of these spaces (a Set) that is nearest to a space: itself, then the first under it, then the same of the space above it, up to the top. 0 where none is
const nearest = (p, id, among) => { for (let t = p.byId.get(N(id)); t; t = p.byId.get(t.up)) { const got = [t.id, ...under$(p, t.id, true)].find(x => among.has(x)); if (got) return got; } return 0; };
/* Did somebody run this space when they wrote something for it? Its runners today, whoever made it until they stepped down or
   left, and whoever was one of its administrators, or of a space above it, at the time: a payroll or an instruction that an
   administrator wrote is the space's, and stands after they have left; one they write or change after leaving is not. An interaction's
   id says when it was written. Answers (who, interaction) → true or false; ask it of an intent's `version`, so that a change counts as of its own day. */
const ran = async id => (await ranEach([id])).get(N(id)) || (() => false);
// the same of several spaces, in one question: Map(space → as above), each of these that is one
async function ranEach(ids) {
  const p = await now(), all = [...new Set(ids.map(N))].map(id => p.byId.get(id)).filter(Boolean), out = new Map(); if (!all.length) return out;
  const line = new Map(all.map(t => [t.id, new Set([t.id, ...(t.closed ? [] : above$(p, t.id))])]));
  const spans = await mench.several(has.q, [['interactions', { entity_in: [...new Set([...line.values()].flatMap(x => [...x]))], entity_type: IN, entity_out: mench.SOME, alone: true, if: ROLE.is('c.value', 'admin') }, 'c.entity_in AS at, c.entity_out AS who, c.id AS a, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS b'],
    ['entities', { id: all.map(t => t.id) }, `u.id, u.entity_creator, 0, (SELECT min(s.id) FROM mench.interactions s WHERE s.entity_in = u.id AND s.entity_out = u.entity_creator AND (s.entity_type = ${BLOCK} OR (s.entity_type = ${IN} AND ${ROLE.is('s.value', 'member', 'out')})) AND ${BARE('s')})`]]);
  for (const t of all) { const today = runners(p, t.id), its = spans.filter(x => (N(x.a) ? line.get(t.id).has(N(x.at)) : N(x.at) === t.id));      // (a: 0 for whoever made it, which counts for that space and for none under it)
    out.set(t.id, (who, interaction) => today.has(N(who)) || its.some(x => N(x.who) === N(who) && N(x.a) < N(interaction) && (!x.b || N(x.b) > N(interaction)))); }
  return out;
}
/* The spaces of a member: the ones they open, and those above them, since a space follows what the spaces above it set. [{ id, handle, name, cover, runs, opens, above: [ids, nearest first] }] */
async function told(me) {
  const p = await now(), how = stand(p, N(me && me.id)), out = new Map();
  const put = id => { const t = p.byId.get(id); if (!out.has(id)) out.set(id, { id, handle: t.handle, name: t.name, cover: t.cover, runs: how.runs.has(id), opens: how.opens.has(id), above: above$(p, id) }); };
  for (const id of how.opens) { put(id); above$(p, id).forEach(put); }
  return [...out.values()];
}
/* Who opens a space without a place in it: placed in a space above it, up to a closed one. Map(member → the nearest such space) */
const over = (p, id) => { const out = new Map(); for (let t = p.byId.get(N(id)); t && t.up && !t.closed;) { t = p.byId.get(t.up); for (const who of t.people.keys()) if (!out.has(who)) out.set(who, t.id); } return out; };
/* Where somebody is placed under a space, at every level: [{ id, role, shut }]. Whoever is in the space opens all of these from
   there, but the ones that are closed to it (`shut`) */
const placed = (p, id, who) => { const opens = new Set(under$(p, id)); return under$(p, id, true).filter(b => p.byId.get(b).people.has(N(who))).map(b => ({ id: b, role: p.byId.get(b).people.get(N(who)), shut: !opens.has(b) })); };
// everyone in a space and in the spaces under it, closed ones too, each once: what a space counts
const everyone = (p, id) => { const out = new Map(); for (const t of [id, ...under$(p, id, true)]) for (const who of p.byId.get(N(t)).people.keys()) if (!out.has(who)) out.set(who, N(t)); return out; };

/* ---------- whom a member has to do with there ---------- */
/* The spaces whose group a member is in (apps/3541686.own.js): those they open, and those above where they are placed, which speak to them. An array, theirs first */
const groups = (p, id) => { const how = stand(p, N(id)); return [...new Set([...how.opens, ...[...how.in.keys()].flatMap(t => above$(p, t))])]; };
/* The spaces two members have in common, as whoever writes to the other goes by it: the highest ones both are placed in themselves; where there is none, the nearest that
   holds both, each at some level of it. In the order of the spaces. What is put away counts for nothing. [ids] */
function common(p, a, b) {
  const at = who => [...p.byId.values()].filter(t => !t.archived && t.people.has(N(who))).map(t => t.id), x = at(a), y = at(b), both = x.filter(t => y.includes(t)), line = t => [t, ...above$(p, t)];
  if (both.length) return sorted$(p, both.filter(t => !above$(p, t).some(u => both.includes(u))));
  const near = new Set(x.flatMap(t => y.map(u => line(t).find(v => line(u).includes(v))).filter(Boolean)));
  return sorted$(p, [...near].filter(t => !p.byId.get(t).archived && ![...near].some(u => u !== t && above$(p, u).includes(t))));
}
// spaces in the order they are listed: each before those under it
const order$ = p => { const out = [], walk = id => { out.push(id); p.byId.get(id).kids.forEach(walk); }; p.tops.forEach(walk); return out; };
const sorted$ = (p, ids) => (ids.length < 2 ? ids : order$(p).filter(id => ids.includes(id)));
// The same for a message from the one to the other, which whoever runs that space reads beside the two: none until Mench holds @WhoRunsReadsMessages, and the mark that says it on a message
const beside = (p, a, b) => (N(p.ids.whorunsreadsmessages) && p.marks.own ? common(p, a, b) : []);
/* A member's teammates: whoever is placed in a space they open, and who answers for the ones they are placed in. Map(member → the spaces they are placed in, of those) */
function mates(p, id, among = null) {
  const how = stand(p, N(id)), out = new Map(), put = (who, t) => { if (who === N(id)) return; const had = out.get(who); if (!had) out.set(who, [t]); else if (!had.includes(t)) had.push(t); };
  for (const t of sorted$(p, [...how.opens])) if (!p.byId.get(t).archived && (!among || among.has(t))) for (const who of p.byId.get(t).people.keys()) put(who, t);
  if (!among) for (const t of how.in.keys()) if (!p.byId.get(t).archived) for (const who of heads(p, t)) put(who, t);
  return out;
}

/* Who signed up on the sites among these spaces: Map(site → Set of members). Thousands for some, so they are read when a number asks for them */
async function signedUp(ids) {
  const p = await now(); if (signed.at !== at) { signed.at = at; signed.by = new Map(); }
  const want = ids.map(N).filter(id => p.byId.has(id) && p.byId.get(id).site), missing = want.filter(id => !signed.by.has(id));
  if (missing.length) { for (const id of missing) signed.by.set(id, new Set());
    for (const r of await mench.links(has.q, { entity_in: missing, entity_type: IN, entity_out: mench.SOME, alone: true, if: `${IS_IN('l')} AND EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_out = l.entity_out AND a.entity_in = ANY(:x::bigint[]) AND a.entity_type = ${IN} AND ${BARE('a')})`, given: { x: await has.members() } }, 'l.entity_in AS site, l.entity_out AS who')) signed.by.get(N(r.site)).add(N(r.who)); }
  return new Map(want.map(id => [id, signed.by.get(id)]));
}
/* The members who can read an intent kept to these spaces, as READS answers for each of them: Map(member → how: 'in' (placed in one of
   them), 'above' (in a space above), 'under' (only in a space under), 'signed' (signed up on its site)). `only`: the intent goes no further than its space; `folk`: no further than its people. */
async function readers(ids, { only = false, folk = false } = {}) {
  const p = await now(), out = new Map(), take = (from, how) => { for (const who of from) if (!out.has(who)) out.set(who, how); }, all = [...new Set(ids.map(N))].filter(id => p.byId.has(id));
  for (const id of all) take(p.byId.get(id).people.keys(), 'in');
  for (const id of all) for (let t = p.byId.get(id); t.up && !t.closed; t = p.byId.get(t.up)) take(p.byId.get(t.up).people.keys(), 'above');
  if (only) return out;
  for (const id of all) for (const b of under$(p, id, true)) take(p.byId.get(b).people.keys(), 'under');
  if (!folk) for (const who of (await signedUp(all)).values()) take(who, 'signed');
  return out;
}

/* Whom an entity stands for: a space, the people it lists, its own and those of the spaces under it, and who signed up on its site (the spaces above may open an intent
   kept to it, and are none of its people); any other entity, itself and who is placed under it. WITHIN asks it of one member, as SQL */
async function standsFor(id, only = false) {
  if ((await now()).byId.has(N(id))) return new Set([...await readers([id], { only })].filter(([, how]) => how !== 'above').map(([x]) => x));
  return new Set([N(id), ...(await mench.links(has.q, { entity_type: IN, entity_in: id, entity_out: mench.SOME, alone: true, if: IS_IN('l') }, 'l.entity_out')).map(r => N(r.entity_out))]);
}

module.exports = { IN, ROLE, get DEEPEST() { return GOES.deep; }, asSpace, BORN, KEEPS, use, now, of, stand, untold, SOMEBODY, UNTOLD, find, runners, heads, nearest, ran, ranEach, told, under, above, height, level, everyone, over, placed, readers, signedUp, standsFor, groups, common, beside, mates, order: order$, IS_IN, READS, WITHIN, among, ready, known, stops, stopOf, farOf, farAt, OPENS, held: () => held, stub };
