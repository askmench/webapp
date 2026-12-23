'use strict';
/* Teams: who is in one, and what that opens. The one rule, which every screen and every check goes by (Shervin, 22 December
   2026, 1:28 pm: "Rework how belonging to a team works, as one rule that all of Mench follows ... Put the rule in one place,
   and make every screen and permission check use it").

     a team        a source placed under @Workspaces (Teams), or under @workspace (the teams Tasks made for itself, teams like
                   the others since that day), or that a connection imports for. One can stand under another, five levels deep:
                   a link of the type @SubTeam from the team above to the one under it
     in a team     placed under it by somebody who runs it. Asking to join is a link too, its value `join`: it opens nothing. On
                   a team that is also a site, thousands are placed by signing up there: in the team is who is said to be, by
                   the value `member` or `admin`, and whoever made the site
     opens         a member opens the teams they are in and every team under those, down to one that is closed (@ClosedTeams):
                   its connections, its tasks, everything kept to it
     runs          its administrators (the value `admin`), and whoever runs a team above it, down to one that is closed. A site
                   administrator runs every team. A team with no administrator of its own is run by whoever made it, who can
                   step down (the value `member`) or leave (`out`) once somebody runs a team above it: no team is without one

   Who reads a note kept to a team:

     whoever opens the team
     and whoever it speaks to: the people of the teams under it, and on a site's team everyone who signed up there. Not where the
                   note references @OnlyThisTeam or a kind of note placed under that source (a task, a skill)
     and no more than who runs the team, where it references a kind placed under @OnlyWhoRunsTheTeam (what payroll writes)

   The shape of the teams (which there are, which stands under which, who is in each) is held in memory and read again whenever
   the ledger has moved, once a second at the most (pulse.js, the first pulse: it says who may read what). Where a reader is
   placed is read from the ledger in the question itself, once for a question, however many notes it goes through: from 18 to
   22 December 2026 the tree was walked for every note, and one count of a much named member's notes ran for up to an hour.

   What Mench is, in full: https://mench.com/about */
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown

const N = Number, IN = 4230, DEEPEST = 5;
// The kinds of note placed under the two sources that say a note goes no further. The ledger's list is what counts; these
// stand for one that holds nothing yet, as in the first seconds of a ledger that is given it: a payroll is never an ordinary note
const KEEPS = { OnlyThisTeam: ['todo', 'Skill', 'GenieInvoice'], OnlyWhoRunsTheTeam: ['Payroll', 'PayrollAdjustment', 'PayrollExpense'] };
const BORN = ['Workspaces', 'workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'ArchivedTasks', ...Object.entries(KEEPS).flat(2)];
const BARE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const list = ids => `'{${[...ids].map(N).filter(Boolean).join(',')}}'::bigint[]`;
const pairs = rows => rows.map(([a, b]) => `(${N(a)}::bigint, ${N(b)}::bigint)`).join(', ');

// What the server hands over at its start (use): how to ask the database, who administers the site, which lists hold the
// members of Mench, and the pulse of the ledger
const EMPTY = { ids: {}, byId: new Map(), tops: [], sites: [], down: [], up: [], runs: [], makers: [], kept: [], own: [], marks: { kept: '', own: '' } };
let held = EMPTY, at = null, reading = null;
const signed = { at: null, by: new Map() };                    // who signed up on a site (signedUp, below)
const has = { q: null, idsOf: async () => ({}), admins: new Set(), members: async () => [], domains: 0, pulse: async () => '' };
const use = given => { Object.assign(has, given); held = EMPTY; at = null; signed.at = null; };

/* ---------- in SQL ---------- */
// `x` is a team: a column, or an id
const LISTS = () => [held.ids.workspaces, held.ids.workspace].map(N).filter(Boolean);
const IS_TEAM = x => `(EXISTS (SELECT 1 FROM mench.links tl WHERE tl.user_out = ${x} AND tl.user_in = ANY(${list(LISTS())}) AND tl.type = ${IN} AND ${BARE('tl')})`
  + (held.ids.pmscompanyof ? ` OR EXISTS (SELECT 1 FROM mench.links tk WHERE tk.user_in = ${N(held.ids.pmscompanyof)} AND tk.num = ${x} AND tk.type = ${IN} AND tk.num <> tk.creator AND ${BARE('tk')}))` : ')');
// A site: the source a domain is served as, now or ever (one whose domain was taken away still holds everyone who signed up there)
const IS_SITE = x => N(has.domains) ? `(EXISTS (SELECT 1 FROM mench.links sd WHERE sd.user_in = ${N(has.domains)} AND sd.user_out = ${x} AND sd.value ~ '[.]')
    OR EXISTS (SELECT 1 FROM mench.chains sc WHERE sc.user_out = ${x} AND sc.user_in = ${N(has.domains)} AND sc.type = ${IN} AND sc.value ~ '[.]'))` : 'false';
/* The sources a member is in, as SQL for a set of ids: the teams, and any other source they are placed under. `w` is the member:
   an id, or the place of a parameter ('$2'). What somebody writes about themselves counts only on a team they made, or where a
   site administrator wrote it. */
const NOT_IN = a => `coalesce(${a}.value, '') NOT IN ('join', 'out')`;      // asked to join, or left
const PLACED = w => `SELECT gm.user_in AS id FROM mench.links gm WHERE gm.type = ${IN} AND gm.user_out = ${w} AND gm.user_in IS NOT NULL AND ${NOT_IN('gm')} AND ${BARE('gm')}
    AND (gm.creator <> gm.user_out OR gm.creator = ANY(${list(has.admins)}) OR NOT ${IS_TEAM('gm.user_in')} OR EXISTS (SELECT 1 FROM mench.users gt WHERE gt.id = gm.user_in AND gt.creator = gm.user_out))`
  + (held.sites.length ? ` AND (gm.user_in <> ALL(${list(held.sites)}) OR gm.value IN ('member', 'admin'))` : '')
  + (held.makers.length ? ` UNION ALL SELECT mk.id FROM (VALUES ${pairs(held.makers)}) mk(id, who) WHERE mk.who = ${w}` : '');
// what they open: those, and the teams under them
const OPENS = w => !held.down.length ? `(${PLACED(w)})` : `(WITH gd AS MATERIALIZED (${PLACED(w)}) SELECT id FROM gd UNION ALL SELECT gk.b FROM gd JOIN (VALUES ${pairs(held.down)}) gk(a, b) ON gk.a = gd.id)`;
// the teams a note of which speaks to them, though they do not open it: those above theirs, and the sites they signed up on
const SPEAKS = w => [held.up.length && `SELECT gu.b FROM (${PLACED(w)}) gd JOIN (VALUES ${pairs(held.up)}) gu(a, b) ON gu.a = gd.id`,
  held.sites.length && `SELECT gs.user_in FROM mench.links gs WHERE gs.type = ${IN} AND gs.user_out = ${w} AND gs.user_in = ANY(${list(held.sites)}) AND ${NOT_IN('gs')} AND ${BARE('gs')}`].filter(Boolean).join(' UNION ALL ');
// what they run, as far as a note of payroll asks: a site administrator every team, anyone else the ones the picture says
const RUNS = w => `(SELECT gn.b FROM (VALUES ${pairs(held.runs.length ? held.runs : [[0, 0]])}) gn(a, b) WHERE gn.a = ${w})`;
const NAMES = (note, ids) => `EXISTS (SELECT 1 FROM mench.links gx WHERE gx.post_in = ${note}.id AND gx.user_in = ANY(${list(ids)}) AND gx.user_out IS NULL AND gx.post_out IS NULL)`;
/* Whether the source in `col`, which the note `note` is kept to, lets the member `w` read it, as SQL for true or false. */
const READS = (col, note, w) => {
  const speaks = SPEAKS(w), no = [...held.kept, ...held.own], runs = held.own.length ? ` AND (NOT ${NAMES(note, held.own)} OR NOT ${IS_TEAM(col)} OR ${w} = ANY(${list(has.admins)}) OR ${col} IN ${RUNS(w)})` : '';
  return `((${col} IN ${OPENS(w)}${runs})` + (speaks ? ` OR (${col} IN (${speaks})${no.length ? ` AND NOT ${NAMES(note, no)}` : ''})` : '') + ')'; };

/* What a reply to this note says beside its readers, where the note goes no further than its team, or than who runs it: the
   reply is not the task or the payroll the note is, so by its limits alone it would speak to the teams under. '@OnlyThisTeam',
   '@OnlyWhoRunsTheTeam', or '' (readers.js for what people write, ai.js for what an AI does). `run` asks the database. */
async function stops(run, note) {
  return !held.kept.length && !held.own.length ? '' : stopOf(await run(`SELECT l.type, l.user_in FROM mench.links l WHERE l.post_in = $1 AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL`, [note]));
}
// the same from what a note references, for one that is being written: [{ type, user_in }]
const stopOf = refs => { const p = held, names = ids => refs.some(r => ids.includes(N(r.user_in)));
  return !refs.some(r => [27984, 43513].includes(N(r.type)) && p.byId.has(N(r.user_in))) ? '' : names(p.own) ? p.marks.own : names(p.kept) ? p.marks.kept : ''; };

/* ---------- the shape, held in memory ---------- */
/* { byId: Map(id → a team), tops: the teams under none, in their order, ... }. A team:
     { id, handle, name, cover, creator, site, closed, archived, place (its place on the list of teams), up (the team above, 0),
       hung (the link that puts it there, and its number), kids: [ids, in order],
       people: Map(member → 'admin' | 'member'), others: [sources placed in it that have no account], asking: [members who asked to join] } */
async function read() {
  const { q } = has, ids = await has.idsOf(q, BORN), lists = [ids.workspaces, ids.workspace].map(N).filter(Boolean);
  held = { ...held, ids };      // (IS_TEAM reads the lists from it)
  const listed = await q(`SELECT l.user_out AS id, l.num, l.id AS link FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = ${IN} AND l.user_out IS NOT NULL AND ${BARE('l')}`, [lists]);
  const for$ = ids.pmscompanyof ? await q(`SELECT DISTINCT k.num AS id FROM mench.links k WHERE k.user_in = $1 AND k.type = ${IN} AND k.num <> k.creator AND ${BARE('k')}`, [ids.pmscompanyof]) : [];
  const every = [...new Set([...listed, ...for$].map(r => N(r.id)).filter(Boolean))], byId = new Map();
  for (const u of every.length ? await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator, ${IS_SITE('u.id')} AS site,
        EXISTS (SELECT 1 FROM mench.links c WHERE c.user_in = $2 AND c.user_out = u.id AND c.type = ${IN} AND ${BARE('c')}) AS closed,
        EXISTS (SELECT 1 FROM mench.links a WHERE a.type = $3 AND a.user_out = u.id AND a.user_in IS NOT NULL AND ${BARE('a')}) AS archived
      FROM mench.users u WHERE u.id = ANY($1::bigint[])`, [every, ids.closedteams || 0, ids.archivedtasks || 0]) : [])
    byId.set(N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, creator: N(u.creator), site: u.site === true, closed: u.closed === true, archived: u.archived === true, place: null, up: 0, hung: null, kids: [], people: new Map(), others: [], asking: [] });
  for (const r of listed) { const t = byId.get(N(r.id)); if (t && (!t.place || ledgerOrder.under([t.place, { id: N(r.link), num: N(r.num) || 0 }])[0] !== t.place)) t.place = { id: N(r.link), num: N(r.num) || 0 }; }
  const known = [...byId.keys()], sites = known.filter(id => byId.get(id).site);

  // which stands under which: the newest link stands, and whatever would close a ring is read as standing at the top
  const under = new Map();
  if (ids.subteam && known.length) for (const l of await q(`SELECT l.id, l.user_in, l.user_out, l.num FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.type = $2 AND l.user_in IS NOT NULL AND ${BARE('l')} ORDER BY l.id`, [known, ids.subteam])) {
    const a = N(l.user_in), b = N(l.user_out); if (a !== b && byId.has(a)) under.set(b, { up: a, id: N(l.id), num: N(l.num) || 0 }); }
  for (const id of [...under.keys()]) { const seen = new Set([id]); for (let x = under.get(id); x; x = under.get(x.up)) { if (seen.has(x.up)) { under.delete(id); break; } seen.add(x.up); } }
  for (const [id, x] of under) Object.assign(byId.get(id), { up: x.up, hung: { id: x.id, num: x.num } });
  const order = (rows, of) => ledgerOrder.under(rows.map(t => ({ ...(of(t) || { id: t.id, num: 0 }), t }))).map(x => x.t);
  for (const t of byId.values()) t.kids = order([...byId.values()].filter(k => k.up === t.id), k => k.hung).map(k => k.id);
  const tops = order([...byId.values()].filter(t => !t.up), t => t.place).map(t => t.id);

  // who is in each (PLACED says the same of one member): on a site, only who is said to be
  const members = await has.members(), stepped = new Set();      // stepped: the teams whose maker said they no longer run it
  if (known.length) for (const m of await q(`SELECT m.user_in AS team, m.user_out AS who, m.value, m.creator, EXISTS (SELECT 1 FROM mench.links a WHERE a.user_out = m.user_out AND a.user_in = ANY($3::bigint[]) AND a.type = ${IN} AND ${BARE('a')}) AS person
      FROM mench.links m WHERE m.user_in = ANY($1::bigint[]) AND m.type = ${IN} AND m.user_out IS NOT NULL AND ${BARE('m')} AND (m.user_in <> ALL($2::bigint[]) OR m.value IN ('member', 'admin', 'join', 'out'))
        AND NOT EXISTS (SELECT 1 FROM mench.links cx WHERE cx.user_in = $4 AND cx.user_out = m.user_out AND cx.type = ${IN} AND ${BARE('cx')}) ORDER BY m.id`, [known, sites, members, ids.pmsconnections || 0])) {
    const t = byId.get(N(m.team)), who = N(m.who), by = N(m.creator); if (who === t.id) continue;
    if (m.value === 'member' || m.value === 'out') { if (who === t.creator) stepped.add(t.id); if (m.value === 'out') continue; }
    if (m.value === 'join') { if (!t.asking.includes(who)) t.asking.push(who); continue; }
    if (by === who && who !== t.creator && !has.admins.has(who)) continue;
    if (!m.person) { if (!t.others.includes(who)) t.others.push(who); continue; }
    if (m.value === 'admin' || !t.people.has(who)) t.people.set(who, m.value === 'admin' ? 'admin' : 'member'); }
  // a team with no administrator of its own is its maker's, while they have an account, unless they stepped down and somebody
  // runs a team above it. From the top down, since that is what a team under another is asked
  const makers = [], alive = new Set((await q(`SELECT DISTINCT a.user_out AS id FROM mench.links a WHERE a.user_out = ANY($1::bigint[]) AND a.user_in = ANY($2::bigint[]) AND a.type = ${IN} AND ${BARE('a')}`, [[...new Set([...byId.values()].map(t => t.creator))], members])).map(r => N(r.id)));
  const own = t => [...t.people.values()].includes('admin'), run = t => own(t) || (!!t.up && !t.closed && run(byId.get(t.up)));
  for (const t of [...byId.values()].sort((a, b) => above$({ byId }, a.id).length - above$({ byId }, b.id).length)) {
    if (!own(t) && alive.has(t.creator) && !(stepped.has(t.id) && run(t))) { if (!t.people.has(t.creator)) makers.push([t.id, t.creator]); t.people = new Map([[t.creator, 'admin'], ...[...t.people].filter(([id]) => id !== t.creator)]); }
    t.asking = t.asking.filter(id => !t.people.has(id)); }

  // what is placed under the two sources that say a note goes no further
  const kinds = new Map();
  for (const r of await q(`SELECT l.user_in, l.user_out FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = ${IN} AND l.user_out IS NOT NULL AND ${BARE('l')}`, [[ids.onlythisteam, ids.onlywhorunstheteam].map(N).filter(Boolean)]))
    kinds.set(N(r.user_in), [...(kinds.get(N(r.user_in)) || []), N(r.user_out)]);
  // (marks: how a note references each of the two, by the handles they have today)
  const said = h => { const id = N(ids[h.toLowerCase()]) || 0; return [id, ...(kinds.get(id) || KEEPS[h].map(k => N(ids[k.toLowerCase()])))].filter(Boolean); }, named = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[ids.onlythisteam, ids.onlywhorunstheteam].map(N).filter(Boolean)])).map(u => [N(u.id), '@' + u.handle]));
  return whole({ ids, byId, tops, sites, makers, kept: said('OnlyThisTeam'), own: said('OnlyWhoRunsTheTeam'), marks: { kept: named.get(N(ids.onlythisteam)) || '', own: named.get(N(ids.onlywhorunstheteam)) || '' } });
}
// which team opens which, which are above which, and who runs which, as pairs: what a question to the ledger is asked with
function whole(p) {
  Object.assign(p, { down: [], up: [], runs: [] });
  for (const t of p.byId.values()) { for (const b of under$(p, t.id)) p.down.push([t.id, b]); for (const a of above$(p, t.id)) p.up.push([t.id, a]);
    for (const [who, role] of t.people) if (role === 'admin') for (const b of [t.id, ...under$(p, t.id)]) p.runs.push([who, b]); }
  return p;
}
/* In a test of another file, which has no ledger: the teams as it says them, in place of the ledger's.
   [{ id, handle, name, up, creator, site, closed, archived, people: { member: 'admin' | 'member' }, asking: [], others: [], signed: [] }] */
function stub(list = [], { admins = [], kept = [], own = [], ids = {}, marks = { kept: '@OnlyThisTeam', own: '@OnlyWhoRunsTheTeam' } } = {}) {
  const byId = new Map(list.map(t => [t.id, { name: t.handle, cover: '', creator: 0, site: false, closed: false, archived: false, place: null, up: 0, hung: null, asking: [], others: [], ...t, kids: list.filter(k => k.up === t.id).map(k => k.id), people: new Map(Object.entries(t.people || {}).map(([id, role]) => [N(id), role])) }]));
  has.admins = new Set(admins); has.q = async () => []; at = 'stub'; has.pulse = async () => at; signed.at = at; signed.by = new Map(list.map(t => [t.id, new Set(t.signed || [])]));
  held = whole({ ids, byId, tops: list.filter(t => !t.up).map(t => t.id), sites: list.filter(t => t.site).map(t => t.id), makers: [], kept, own, marks });
  return held;
}
// the teams under one, down to a closed one (`all`: past those too, closed ones among them), and the teams above one, nearest first
const under$ = (p, id, all = false) => { const t = p.byId.get(N(id)); return !t ? [] : t.kids.flatMap(k => !all && p.byId.get(k).closed ? [] : [k, ...under$(p, k, all)]); };
const above$ = (p, id) => { const out = []; for (let t = p.byId.get(N(id)); t && t.up; t = p.byId.get(t.up)) out.push(t.up); return out; };

// The shape as it stands now: read again when the ledger has moved since
async function now() {
  const v = await has.pulse();
  if (at !== null && at === v) return held;
  if (!reading) reading = read().then(p => { held = p; at = v; }).finally(() => { reading = null; });
  await reading;
  return held;
}
const under = (p, id, all) => under$(p, id, all), above = (p, id) => above$(p, id);
const height = (p, id) => { const t = p.byId.get(N(id)); return !t ? 0 : 1 + Math.max(0, ...t.kids.map(k => height(p, k))); };
const level = (p, id) => 1 + above$(p, id).length;

/* How a member stands: { in: Map(team → 'admin' | 'member'), opens: Set, runs: Set, shut: Set, boss }. `shut` are the closed teams
   under what they open: they see such a team's name and how many are in it, and nothing else of it. `boss`: a site administrator.
   `stand` is the same from a shape already read, for whoever is inside a change to the ledger and must not wait for another reading. */
const of = async me => stand(await now(), N(me && me.id));
function stand(p, id) {
  const mine = new Map(), opens = new Set(), runs = new Set(), shut = new Set(), boss = !!id && has.admins.has(id);
  if (id) for (const t of p.byId.values()) { const role = t.people.get(id); if (!role) continue; mine.set(t.id, role);
    for (const b of [t.id, ...under$(p, t.id)]) { opens.add(b); if (role === 'admin') runs.add(b); } }
  for (const o of opens) for (const k of p.byId.get(o).kids) if (!opens.has(k)) shut.add(k);
  if (boss) for (const t of p.byId.keys()) runs.add(t);
  return { in: mine, opens, runs, shut, boss };
}
// a team by its handle, or its id
const find = (p, h) => { const want = String(h || '').replace(/^@/, '').trim().toLowerCase(); return !want ? null : [...p.byId.values()].find(t => t.handle.toLowerCase() === want) || p.byId.get(N(want)) || null; };
// who runs a team, themselves: its administrators, those of the teams above it (a closed team has none above), and the site's
const runners = (p, id) => { const out = new Set(has.admins); for (let t = p.byId.get(N(id)); t; t = t.closed ? null : p.byId.get(t.up)) for (const [who, role] of t.people) if (role === 'admin') out.add(who); return out; };
/* Did somebody run this team when they wrote something for it? Its runners today, whoever made it until they stepped down or
   left, and whoever was one of its administrators, or of a team above it, at the time: a payroll or an instruction that an
   administrator wrote is the team's, and stands after they have left; one they write or change after leaving is not. A chain's
   id says when it was written. Answers (who, chain) → true or false; ask it of a note's `version`, so that a change counts as of its own day. */
async function ran(id) {
  const p = await now(), t = p.byId.get(N(id)); if (!t) return () => false;
  const today = runners(p, id), spans = await has.q(`SELECT c.user_out AS who, c.id AS a, (SELECT min(v.id) FROM mench.chains v WHERE v.voids = c.id) AS b FROM mench.chains c
    WHERE c.user_in = ANY($1::bigint[]) AND c.type = ${IN} AND c.value = 'admin' AND c.user_out IS NOT NULL AND ${BARE('c')}
    UNION ALL SELECT $2::bigint, 0, (SELECT min(s.id) FROM mench.chains s WHERE s.user_in = $3 AND s.user_out = $2 AND s.type = ${IN} AND s.value IN ('member', 'out') AND ${BARE('s')})`, [[t.id, ...(t.closed ? [] : above$(p, t.id))], t.creator, t.id]);
  return (who, chain) => today.has(N(who)) || spans.some(x => N(x.who) === N(who) && N(x.a) < N(chain) && (!x.b || N(x.b) > N(chain)));
}
/* The teams whose notes of context an AI is told for a member (brief.js): the ones they open, and those above them, since a
   team follows what the teams above it set. [{ id, handle, name, cover, runs, opens, above: [ids, nearest first] }] */
async function told(me) {
  const p = await now(), how = stand(p, N(me && me.id)), out = new Map();
  const put = id => { const t = p.byId.get(id); if (!out.has(id)) out.set(id, { id, handle: t.handle, name: t.name, cover: t.cover, runs: how.runs.has(id), opens: how.opens.has(id), above: above$(p, id) }); };
  for (const id of how.opens) { put(id); above$(p, id).forEach(put); }
  return [...out.values()];
}
/* Who opens a team without a place in it: placed in a team above it, up to a closed one. Map(member → the nearest such team) */
const over = (p, id) => { const out = new Map(); for (let t = p.byId.get(N(id)); t && t.up && !t.closed;) { t = p.byId.get(t.up); for (const who of t.people.keys()) if (!out.has(who)) out.set(who, t.id); } return out; };
/* Where somebody is placed under a team, at every level: [{ id, role, shut }]. Whoever is in the team opens all of these from
   there, but the ones that are closed to it (`shut`) */
const placed = (p, id, who) => { const opens = new Set(under$(p, id)); return under$(p, id, true).filter(b => p.byId.get(b).people.has(N(who))).map(b => ({ id: b, role: p.byId.get(b).people.get(N(who)), shut: !opens.has(b) })); };
// everyone in a team and in the teams under it, closed ones too, each once: what a team counts
const everyone = (p, id) => { const out = new Map(); for (const t of [id, ...under$(p, id, true)]) for (const who of p.byId.get(N(t)).people.keys()) if (!out.has(who)) out.set(who, N(t)); return out; };

/* Who signed up on the sites among these teams: Map(site → Set of members). Thousands for some, so they are read when a number asks for them */
async function signedUp(ids) {
  const p = await now(); if (signed.at !== at) { signed.at = at; signed.by = new Map(); }
  const want = ids.map(N).filter(id => p.byId.has(id) && p.byId.get(id).site), missing = want.filter(id => !signed.by.has(id));
  if (missing.length) { for (const id of missing) signed.by.set(id, new Set());
    for (const r of await has.q(`SELECT m.user_in AS site, m.user_out AS who FROM mench.links m WHERE m.user_in = ANY($1::bigint[]) AND m.type = ${IN} AND m.user_out IS NOT NULL AND ${NOT_IN('m')} AND ${BARE('m')}
        AND EXISTS (SELECT 1 FROM mench.links a WHERE a.user_out = m.user_out AND a.user_in = ANY($2::bigint[]) AND a.type = ${IN} AND ${BARE('a')})`, [missing, await has.members()])) signed.by.get(N(r.site)).add(N(r.who)); }
  return new Map(want.map(id => [id, signed.by.get(id)]));
}
/* The members who can read a note kept to these teams, as READS answers for each of them: Map(member → how: 'in' (placed in one of
   them), 'above' (in a team above), 'under' (only in a team under), 'signed' (signed up on its site)). `only`: the note goes no further than its team. */
async function readers(ids, { only = false } = {}) {
  const p = await now(), out = new Map(), take = (from, how) => { for (const who of from) if (!out.has(who)) out.set(who, how); }, all = [...new Set(ids.map(N))].filter(id => p.byId.has(id));
  for (const id of all) take(p.byId.get(id).people.keys(), 'in');
  for (const id of all) for (let t = p.byId.get(id); t.up && !t.closed; t = p.byId.get(t.up)) take(p.byId.get(t.up).people.keys(), 'above');
  if (only) return out;
  for (const id of all) for (const b of under$(p, id, true)) take(p.byId.get(b).people.keys(), 'under');
  for (const who of (await signedUp(all)).values()) take(who, 'signed');
  return out;
}

module.exports = { IN, DEEPEST, BORN, KEEPS, use, now, of, stand, find, runners, ran, told, under, above, height, level, everyone, over, placed, readers, signedUp, READS, stops, stopOf, OPENS, IS_TEAM, IS_SITE, held: () => held, stub };
