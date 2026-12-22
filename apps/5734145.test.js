// Tests for Teams: its server side (apps/5734145.js) and its page (apps/5734145.page.js). Run: node apps/5734145.test.js
// Who is in a team and what that opens is teams.test.js. With a scratch PostgreSQL database named in MENCH_TEST_PG, what is
// written is written on a real ledger too.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const teams = require('../teams'), make = require('./5734145');
const page = ['', '.move', '.team'].map(x => fs.readFileSync(path.join(__dirname, '5734145.page' + x + '.js'), 'utf8')).join('\n'), main = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
// The tree as the page keeps it (its own functions, cut out of it), over a list the server sent
const tree$ = seen => new Function('wsSeen', page.slice(page.indexOf('  const teamsList = '), page.indexOf('  /* ---------- what is changed: here at once')) + '\nreturn { teamsList, teamsBy, teamsAbove, teamsNext, teamsPut, teamsCount, teamsMoves, teamsFits, teamsSits };')(seen);
let n = 0; const list = [], test = (name, fn) => list.push([name, fn]);
class Refuse extends Error {} class Say extends Error {}

/* A company: Ops, Canada under it, Cleaning under that; HR under Ops, closed to it; USA beside them. boss administers the site,
   fay runs Ops, eve runs Canada, gil runs HR, uma runs USA; cal is in Ops, dee only in Cleaning; lou is in nothing. */
const P = { boss: 99, fay: 51, eve: 52, gil: 53, uma: 54, cal: 55, dee: 56, lou: 57 }, T = { Ops: 1, Canada: 2, Cleaning: 3, HR: 4, USA: 5 };
const company = () => teams.stub([
  { id: 1, handle: 'Ops', people: { 51: 'admin', 55: 'member' }, place: { id: 1, num: 0 } },
  { id: 2, handle: 'Canada', up: 1, hung: { id: 201, num: 1000 }, people: { 52: 'admin' } },
  { id: 3, handle: 'Cleaning', up: 2, hung: { id: 202, num: 1000 }, people: { 56: 'member' }, asking: [57] },
  { id: 4, handle: 'HR', up: 1, hung: { id: 203, num: 2000 }, closed: true, people: { 53: 'admin' } },
  { id: 5, handle: 'USA', people: { 54: 'admin' }, place: { id: 5, num: 0 } }], { admins: [99] });
/* The app over a ledger that says who somebody is, keeps what is written, and knows nothing else */
function app(more = {}) {
  company(); const wrote = [], ids = { workspaces: 900, workspace: 901, subteam: 902, teamorder: 903, closedteams: 904, archivedtasks: 905, projectcurrency: 906, projectlanguage: 907 };
  let last = 5000;
  const run = async (sql, args = []) => {
    if (/mench\.append\(/.test(sql)) { wrote.push({ by: args[1], type: args[2], from: args[3], to: args[4], num: args[5], value: args[6], voids: args[7] }); return [{ id: ++last }]; }
    if (/FROM mench\.users WHERE lower\(handle\) = lower\(\$1\)/.test(sql)) { const at = Object.entries({ ...P, ...T }).find(([h]) => h.toLowerCase() === String(args[0]).toLowerCase()); return at ? [{ id: at[1], handle: at[0], name: at[0], creator: 99 }] : []; }
    if (/SELECT name, cover, bio FROM mench\.users/.test(sql)) return [{ name: 'Team', cover: '', bio: '' }];
    if (/u\.name LIMIT/.test(sql)) return [{ id: 77, handle: 'CAD', name: 'Canadian dollar', cover: '' }];
    if (/^SELECT id FROM mench\.users WHERE lower\(handle\) = 'currency'/.test(sql)) return [{ id: 76 }];
    if (/^SELECT id, user_out FROM mench\.links WHERE type = \$1 AND user_out = ANY/.test(sql) && args[0] === ids.subteam) return args[1].filter(id => (teams.held().byId.get(id) || {}).up).map(id => ({ id: 4100 + id, user_out: id }));
    if (/^SELECT id FROM mench\.links WHERE user_in = \$1 AND user_out = \$2/.test(sql) && args[0] === ids.closedteams) return [{ id: 4200 }];
    if (/^SELECT id, value FROM mench\.links/.test(sql)) return [{ id: 4000, value: args[1] === P.lou ? 'join' : 'member' }];
    return []; };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await run(sql, args) }), release() {} }) };
  return { wrote, ...make({ pool, q: run, pub: { Say, LANGUAGES: 0 }, Refuse, idsOf: async () => ids, freeHandle: async (_, name) => name.replace(/\W/g, ''), admins: new Set([99]), isMember: async id => Object.values(P).includes(id), ...more }) };
}

test('who may do what: every action, for each kind of person, and nothing is written for who may not', async () => {
  // Shervin, 22 December 2026, 1:28 pm: "Show me the result as a table: each role, each action, and whether it applies to subteams. Then build it."
  const may = [
    ['new', { name: 'New one', under: 'Canada' }, 'boss eve fay'], ['add', { workspace: 'Canada', member: 'lou' }, 'boss eve fay'], ['role', { workspace: 'Cleaning', member: 'dee', role: 'admin' }, 'boss eve fay'],
    ['letin', { workspace: 'Cleaning', member: 'lou' }, 'boss eve fay'], ['decline', { workspace: 'Cleaning', member: 'lou', confirmed: true }, 'boss eve fay'], ['remove', { workspace: 'Cleaning', member: 'dee', confirmed: true }, 'boss dee eve fay'],
    ['settings', { workspace: 'Canada', currency: 'CAD' }, 'boss eve fay'], ['archive', { workspace: 'Canada' }, 'boss eve fay'], ['duplicate', { workspace: 'Canada' }, 'boss eve fay'], ['delete', { workspace: 'Canada', confirmed: true }, 'boss eve fay'],
    // who runs the team it leaves, and the one it joins: a subteam's own administrator does not take it out of the company
    ['move', { workspace: 'Canada', under: '', confirmed: true }, 'boss fay'], ['move', { workspace: 'Cleaning', under: 'Ops' }, 'boss fay'], ['move', { workspace: 'Cleaning', under: 'USA' }, 'boss'], ['move', { workspace: 'USA', under: 'Ops' }, 'boss'],
    // sorted among the teams it stands with: by who runs the team above, and at the top of one's own list by whose list it is
    ['move', { workspace: 'Canada', before: '' }, 'boss eve fay'], ['move', { workspace: 'Ops', before: '' }, 'cal fay'], ['move', { steps: [{ workspace: 'Canada', under: 'Ops', before: '' }, { workspace: 'USA', under: 'Ops', before: 'Canada' }] }, 'boss'],
    // closing takes an administrator placed in the team itself; and nobody above a closed team does anything in it
    ['close', { workspace: 'Canada' }, 'boss eve'], ['open', { workspace: 'HR' }, 'boss gil'], ['add', { workspace: 'HR', member: 'lou' }, 'boss gil'], ['settings', { workspace: 'HR', currency: 'CAD' }, 'boss gil'],
    // one's own to do, whoever one is
    ['leave', { workspace: 'Cleaning', confirmed: true }, 'dee'], ['leave', { workspace: 'Ops', confirmed: true }, 'cal'], ['join', { workspace: 'USA' }, 'boss cal dee eve fay gil lou uma'], ['new', { name: 'Of my own' }, 'boss cal dee eve fay gil lou uma']];
  for (const [what, body, who] of may) {
    const did = [];
    for (const [handle, id] of Object.entries(P)) { const a = app(), r = await a.act({ id: 1 }, { id, handle }, { do: what, ...body }).catch(e => e); if (r instanceof Error) { assert.ok(r instanceof Refuse || r instanceof Say, r.stack); assert.strictEqual(a.wrote.length, 0, what + ': something was written for ' + handle + ', who may not'); } else if (!r.already) { did.push(handle); assert.ok(a.wrote.length && a.wrote.every(w => w.by === id), what + ': written as somebody else than ' + handle); } else if (what === 'join') did.push(handle); }
    assert.strictEqual(did.sort().join(' '), who, what + ' ' + JSON.stringify(body));
  }
});
// Shervin, 22 December 2026, 2:05 pm: "The choice comes back, on each connection's own line in Connectors"
test('the teams of a connection are chosen on its own line in Connectors, and a team it leaves is asked about first', () => {
  const at = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), card = at('3900164.page.js'), win = at('3900164.page.connections.js');
  assert.ok(card.includes('const pmsTeams = c =>') && card.includes(': pmsTeams(c) + pmsCfLine(c)'), 'a connection\'s line does not show its teams');
  assert.ok(win.includes("{ do: 'place', connection: f.dataset.pmsteamsform, teams }") && win.includes('if (r && r.leaves && r.leaves.length)') && win.includes('await send({ confirmed: true })'));
  const server = at('3900164.js'), act = server.slice(server.indexOf("if (body.do === 'place') {"), server.indexOf("const on = body.do === 'share'"));
  assert.ok(act.length > 500 && act.indexOf('body.confirmed !== true) return { ok: false, leaves }') < act.indexOf('await write('), 'it is taken out of a team before that is asked about');
  assert.ok(act.includes('await mine(me, body.connection)') && act.includes('!opens.has(t.id)'), 'by who made it, into teams they belong to');
});
test('the teams under a team stand in one order for everyone; the ones at the top of a list, in each member\'s own', async () => {
  const types = async who => { const a = app(); await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'move', workspace: 'Canada', before: '' }); return [...new Set(a.wrote.map(w => w.type))]; };
  assert.deepStrictEqual([await types('fay'), await types('eve')], [[902], [903]], 'eve opens nothing above Canada: she sorts her own list, and nobody else\'s');
});
test('nobody in a team above does anything in a closed team, and somebody always runs a team', async () => {
  const says = async (who, body) => { const r = await app().act({ id: 1 }, { id: P[who], handle: who }, body).catch(e => e); return r instanceof Error ? r.message : 'done'; };
  assert.match(await says('uma', { do: 'leave', workspace: 'USA', confirmed: true }), /somebody has to run USA/);
  assert.match(await says('uma', { do: 'role', workspace: 'USA', member: 'uma', role: 'member' }), /somebody has to run USA/);
  assert.strictEqual(await says('eve', { do: 'leave', workspace: 'Canada', confirmed: true }), 'done', 'Canada is run from Ops, so eve may leave it');
  assert.match(await says('gil', { do: 'leave', workspace: 'HR', confirmed: true }), /somebody has to run HR/, 'nobody above runs a closed team');
  assert.match(await says('dee', { do: 'leave', workspace: 'Cleaning' }), /Confirm first/);
  assert.match(await says('fay', { do: 'move', workspace: 'Cleaning', under: '' }), /Give Cleaning an administrator first/, 'at the top nobody would run it');
});
test('a team goes under no team of its own, and no deeper than five', async () => {
  const says = async (body) => { const r = await app().act({ id: 1 }, { id: 99, handle: 'boss' }, { do: 'move', ...body }).catch(e => e); return r instanceof Error ? r.message : r.already ? 'there already' : 'done'; };
  assert.match(await says({ workspace: 'Ops', under: 'Cleaning' }), /under itself or a team under it/); assert.match(await says({ workspace: 'Ops', under: 'Ops' }), /under itself/);
  assert.strictEqual(await says({ workspace: 'Canada', under: 'Ops' }), 'there already');
  const deep = Array.from({ length: 5 }, (_, i) => ({ id: 21 + i, handle: 'L' + (i + 1), up: i ? 20 + i : 0, hung: i ? { id: 300 + i, num: 1000 } : null, people: { 51: 'admin' } }));
  const a = app(); teams.stub([...deep, { id: 31, handle: 'Two', people: { 51: 'admin' } }, { id: 32, handle: 'Under', up: 31, hung: { id: 310, num: 1000 }, people: {} }], { admins: [99] });
  const at = async (workspace, under) => { const r = await a.act({ id: 1 }, { id: 51, handle: 'fay' }, { do: 'move', workspace, under }).catch(e => e); return r instanceof Error ? r.message : 'done'; };
  assert.match(await at('Two', 'L5'), /5 levels/); assert.match(await at('Two', 'L4'), /5 levels/); assert.strictEqual(await at('Two', 'L3'), 'done');
});
test('a place in a list is a number between its neighbours, and they are numbered again only when there is no room', () => {
  const at = (nums, i) => { const s = make.seat(nums, i); return [s.num, s.nums]; };
  assert.deepStrictEqual([at([], 0), at([1000], 1), at([1000], 0), at([1000, 2000], 1)], [[1000, []], [2000, [1000]], [-1, [1000]], [1500, [1000, 2000]]]);
  assert.deepStrictEqual(at([1, 2], 1), [2000, [1000, 3000]], 'no room between the two');
  assert.deepStrictEqual([at([0, 0], 1), at([0, 0], 0), at([5, 0, 0], 1)], [[2000, [1000, 0]], [1000, [0, 0]], [1005, [5, 0, 0]]], 'those with no number stand after the ones that have one: only the ones before its place need one');
});
test('several teams go together or not at all, and nobody gives a team up without being asked', async () => {
  const go = async (who, body) => { const a = app(), r = await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'move', ...body }).catch(e => e); return [r instanceof Error ? r.message : r, a.wrote]; };
  const [no, none] = await go('fay', { steps: [{ workspace: 'Cleaning', under: 'Ops' }, { workspace: 'USA', under: 'Ops' }] }); assert.match(no, /Only an administrator of USA/); assert.strictEqual(none.length, 0, 'the first was written though the second may not be');
  const [ask, kept] = await go('fay', { workspace: 'Canada', under: '' }); assert.deepStrictEqual([ask.ok, kept.length], [false, 0]); assert.match(ask.ask, /Canada is run by its own administrators alone. You no longer open it/, 'fay is not in Canada: at the top it is out of her hands');
  const [yes, wrote] = await go('fay', { workspace: 'Canada', under: '', confirmed: true }); assert.strictEqual(yes.ok, true); assert.deepStrictEqual(wrote.map(w => [w.type, w.voids]), [[44395, 4102]], 'the one link that put it under Ops is taken back, and nothing else is written');
  // each step stands on the ones before it: two put one before the other
  const [, two] = await go('fay', { steps: [{ workspace: 'Cleaning', under: 'Ops', before: 'HR' }, { workspace: 'Canada', before: 'HR' }] }); assert.deepStrictEqual(two.map(w => [w.from, w.to, w.num]), [[1, 2, 1750], [1, 3, 1500]], 'HR stands at 2000, Canada stood at 1000: Cleaning between them, then Canada between Cleaning and HR');
});
test('what the page is sent: a tree in its order, a closed team with nothing but its name and its count, and no team that is not theirs', async () => {
  const a = app({ staff: async (me, ids) => new Map(ids.map(id => [id, id === 2 ? [801, 802] : id === 3 ? [802, 803] : []])) }), of = async who => (await a.list({ id: P[who], handle: who })).list;
  const cal = await of('cal');
  assert.deepStrictEqual(cal.map(w => [w.handle, w.depth, w.level, w.members, w.staff, w.runs || false, w.shut || false]), [['Ops', 0, 1, 5, 3, false, false], ['Canada', 1, 2, 2, 3, false, false], ['Cleaning', 2, 3, 1, 2, false, false], ['HR', 1, 2, 1, undefined, false, true]]);
  assert.ok(cal.every(w => w.id && Number.isInteger(w.under) && !('asking' in w)), 'the page draws the tree by ids, and only who runs a team is told who asks');
  assert.deepStrictEqual((await of('dee')).map(w => [w.handle, w.depth, w.level, w.under]), [['Cleaning', 0, 3, 0]], 'who is only in a subteam sees that team, at the top of their list');
  assert.deepStrictEqual((await of('fay')).map(w => [w.handle, w.runs || false, w.asking]), [['Ops', true, undefined], ['Canada', true, undefined], ['Cleaning', true, 1], ['HR', false, undefined]]);
  await assert.rejects(a.one({ id: P.cal, handle: 'cal' }, 'HR'), /do not belong/); await assert.rejects(a.one({ id: P.dee, handle: 'dee' }, 'Canada'), /do not belong/);
});
// Shervin, 22 December 2026, 1:28 pm: "What the number counts. It has to be the people who can open the note"
test('a team says who a note kept to it reaches: everyone who can open the note, whoever administers the site too, each once and by where they stand', async () => {
  const a = app(), got = (await a.list({ id: P.eve, handle: 'eve' }, { reads: true })).list.map(w => [w.handle, w.reach, w.used]);
  assert.deepStrictEqual(got, [['Canada', { n: 5, in: 1, under: 1, above: 2, signed: 0, site: 1 }, 0], ['Cleaning', { n: 5, in: 1, under: 0, above: 3, signed: 0, site: 1 }, 0]]);
  assert.deepStrictEqual(await a.reach({ id: P.eve, handle: 'eve' }, ['Canada'], { only: true }), { ok: true, n: 4, in: 1, under: 0, above: 2, signed: 0, site: 1 }, 'no further than the team: whoever opens it');
  assert.deepStrictEqual(await a.reach({ id: P.fay, handle: 'fay' }, ['Ops', 'Cleaning']), { ok: true, n: 6, in: 3, under: 1, above: 1, signed: 0, site: 1 }, 'two teams: each person once (eve is under one and above the other)');
  assert.deepStrictEqual(await a.reach({ id: P.eve, handle: 'eve' }, ['USA']), { ok: true, n: 0, in: 0, under: 0, above: 0, signed: 0, site: 0 }, 'a team that is not theirs says nothing');
  assert.deepStrictEqual((await a.list({ id: P.lou, handle: 'lou' }, { find: 'cana' })).found.map(t => t.handle), ['Canada']);
});
test('the page moves a team only where the server would, and keeps its own tree', () => {
  const all = [{ id: 1, runs: true, under: 0, level: 1, below: 2, depth: 0 }, { id: 2, runs: true, under: 1, level: 2, below: 1, depth: 1 }, { id: 3, runs: true, under: 2, level: 3, below: 0, depth: 2 }, { id: 4, under: 0, level: 1, below: 1, depth: 0 }, { id: 6, runs: true, under: 4, level: 2, below: 0, depth: 1 }, { id: 5, runs: true, under: 0, level: 1, below: 0, depth: 0 }];
  const seen = { deepest: 3, list: all }, t = tree$(seen), ok = (w, to) => !!t.teamsFits(t.teamsBy(w), to ? t.teamsBy(to) : null), sits = (w, to) => !!t.teamsSits(t.teamsBy(w), to ? t.teamsBy(to) : null);
  assert.deepStrictEqual([ok(1, 3), ok(1, 1), ok(5, 4), ok(4, 5), ok(5, 3), ok(3, 2), ok(5, 0)], Array(7).fill(false), 'under one of its own, itself, one they do not run, one not theirs to move, too deep, where it is');
  assert.deepStrictEqual([ok(6, 0), ok(6, 5)], [false, false], 'who runs a subteam alone does not take it out of the team above');
  assert.deepStrictEqual([ok(5, 2), ok(3, 0), ok(3, 5)], [true, true, true]);
  assert.deepStrictEqual([sits(4, 0), sits(6, 4), sits(3, 2)], [true, false, true], 'a member sorts the top of their own list; under a team, who runs it does');
  const says = () => seen.list.map(w => [w.id, w.under, w.depth, w.level, w.kids, w.below].join(':')).join(' ');
  t.teamsPut(t.teamsBy(2), t.teamsBy(5), null); assert.strictEqual(says(), '1:0:0:1:0:0 4:0:0:1:1:1 6:4:1:2:0:0 5:0:0:1:1:2 2:5:1:2:1:1 3:2:2:3:0:0', 'a team takes the ones under it along');
  t.teamsPut(t.teamsBy(5), null, t.teamsBy(1)); t.teamsPut(t.teamsBy(3), null, t.teamsBy(4)); assert.strictEqual(says(), '5:0:0:1:1:1 2:5:1:2:0:0 1:0:0:1:0:0 3:0:0:1:0:0 4:0:0:1:1:1 6:4:1:2:0:0');
  assert.strictEqual(t.teamsNext(t.teamsBy(5)).id, 1); assert.strictEqual(t.teamsNext(t.teamsBy(6)), null);
});
test('what is pressed in Teams shows before the server has answered, and what is refused is read again', () => {
  // Shervin, 22 December 2026, 1:28 pm: "Every press waits for the server to send the whole list again ... It should respond at once and save in the background"
  for (const f of ['teamsGo', 'teamsMake', 'teamsShelve', 'teamsDrop']) { const at = page.search(new RegExp('function ' + f + '\\(')), body = page.slice(at, page.indexOf('\n  }\n', at)), draws = body.indexOf('teamsDraw()'), sends = body.indexOf('teamsSave('); assert.ok(at > 0 && draws > 0 && sends > draws, f + ' sends before it shows'); }
  const save = page.slice(page.indexOf('function teamsSave('), page.indexOf("window.addEventListener('beforeunload'")); assert.ok(save.includes('if (k <= ws.drop) return null;') && save.includes("await ask('/api/teams')") && save.includes('list: true'));
  assert.ok(!/render\(\)/.test(page), 'a press draws the whole page again');
  const now = fs.readFileSync(path.join(__dirname, '..', 'page', 'current.js'), 'utf8'); assert.ok(now.includes("name === 'workspaces' && teamsDraw()") && now.includes("name !== 'workspaces' && document.activeElement"), 'an open page of Teams takes what others change without losing what is typed in it');
});
test('every address of Teams asks this file, and nothing of it is left in Connectors or in Tasks', () => {
  for (const f of ['3900164.js', '3897375.js']) { const src = fs.readFileSync(path.join(__dirname, f), 'utf8'); for (const gone of ['WITH RECURSIVE', 'function newWorkspace', 'function workspaceDo', 'BELONGS']) assert.ok(!src.includes(gone) || (gone === 'WITH RECURSIVE' && !/WITH RECURSIVE t[ud]\b/.test(src)), f + ' works out who is in a team by itself again: ' + gone); }
  assert.ok(!/['"]\/api\/tasks\/(workspace|member)/.test(main + page), 'Tasks has an address of its own for teams again');
});

/* On a real ledger: a company made, sorted, moved, closed and left, each step by who does it, and read again as the page is */
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
    const IN = teams.IN, USER = 12274; await q(`SELECT setval('mench.chains_id_seq', 50000)`);
    for (const [id, h] of [[1, 'Site'], [USER, 'User'], [IN, 'Include'], [44395, 'Void']]) await q(`INSERT INTO mench.users(id, version, creator, handle, name) VALUES ($1, $1, 1, $2::text, $2::text)`, [id, h]);
    const add = async (by, type, c = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`, [1, by, type, c.in ?? null, c.out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
    const user = async (handle, by) => { const id = await add(by, USER, { value: '@' + handle + '\n\n' + handle }); return id; };
    const L = {}; for (const h of ['Workspaces', 'workspace', 'SubTeam', 'TeamOrder', 'ClosedTeams', 'ArchivedTasks', 'ProjectCurrency', 'ProjectLanguage', 'PMSCompanyOf', 'PMSConnections', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'Active']) L[h.toLowerCase()] = await user(h, 1);
    const who = {}; for (const h of ['ada', 'bo', 'cy', 'di']) { const id = await user(h, 1); who[h] = { id, handle: h }; await add(id, IN, { in: L.active, out: id }); }
    let beat = 0; const born = async (_, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), L[h.toLowerCase()] || 0]));
    teams.use({ q, idsOf: born, admins: new Set(), members: async () => [L.active], domains: 0, pulse: async () => String(beat) });
    const a = make({ pool, q, pub: { Say, LANGUAGES: 0 }, Refuse, idsOf: born, freeHandle: async (_, name) => name.replace(/\W/g, ''), isMember: async id => Object.values(who).some(w => w.id === id), moved: () => { beat++; } });
    const act = (m, body) => a.act({ id: 1 }, who[m], body), no = async (m, body, why) => assert.rejects(act(m, body), why), tree = async m => (await a.list(who[m])).list.map(w => '  '.repeat(w.depth) + w.handle + (w.shut ? ' (closed)' : '') + ' ' + w.members).join('\n');
    const is = (x, y, why) => { assert.deepStrictEqual(x, y, why); n++; };

    for (const name of ['Company', 'Canada', 'USA', 'Night']) await act('ada', { do: 'new', name });
    await act('ada', { do: 'add', workspace: 'Canada', member: 'bo', role: 'admin' }); await act('ada', { do: 'add', workspace: 'Night', member: '@cy' });
    is((await a.brief(who.bo)).map(t => [t.handle, t.runs, t.role]), [['Canada', true, 'admin']]);
    is((await a.one(who.bo, 'Canada')).members.map(m => m.handle + ' ' + m.role), ['ada admin', 'bo admin'], 'whoever made it goes on running it when somebody else is made an administrator');
    const put = await act('ada', { do: 'move', workspace: 'Canada', under: 'Company' }); is([put.gained, put.lost], [0, 0], 'who is only in Canada gains nothing by it, and whoever runs both had it'); await act('ada', { do: 'move', workspace: 'USA', under: 'Company', before: 'Canada' }); await act('ada', { do: 'move', workspace: 'Night', under: 'Canada' });
    is(await tree('ada'), 'Company 3\n  USA 1\n  Canada 3\n    Night 2', 'put before a team, and each counting everyone under it once');
    await act('ada', { do: 'move', workspace: 'Canada', before: 'USA' }); is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1');
    is([await tree('bo'), await tree('cy')], ['Canada 3\n  Night 2', 'Night 2']);
    // each member's own order of the teams at the top of their list
    await act('bo', { do: 'new', name: 'Mine' }); await act('bo', { do: 'new', name: 'Yours' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Yours 1', 'Mine 1', 'Canada 3'], 'the newest first until they are sorted');
    await act('bo', { do: 'move', workspace: 'Yours', before: '' }); await act('bo', { do: 'move', workspace: 'Canada', before: 'Mine' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Canada 3', 'Mine 1', 'Yours 1']);
    is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1', 'and nobody else\'s');
    await act('bo', { do: 'new', name: 'Newest' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Newest 1', 'Canada 3', 'Mine 1', 'Yours 1'], 'a new team stands first, in a list that was sorted too'); await act('bo', { do: 'delete', workspace: 'Newest', confirmed: true });
    // asking to join opens nothing until it is answered
    await act('di', { do: 'join', workspace: 'Night' }); is([await tree('di'), (await a.list(who.di)).asked.map(t => t.handle), (await a.list(who.bo)).list.find(w => w.handle === 'Night').asking], ['', ['Night'], 1]);
    await no('cy', { do: 'letin', workspace: 'Night', member: 'di' }, Refuse); await act('bo', { do: 'letin', workspace: 'Night', member: 'di' }); is([await tree('di'), (await a.list(who.di)).asked], ['Night 3', []]);
    // closed to the teams above: its name and its count, and nothing else
    await no('bo', { do: 'close', workspace: 'Night' }, /placed in Night itself/); await act('ada', { do: 'close', workspace: 'Canada' });
    is(await tree('ada'), 'Company 4\n  Canada 4\n    Night 3\n  USA 1', 'who is placed in a closed team opens it all the same');
    await act('ada', { do: 'leave', workspace: 'Canada', confirmed: true }); is(await tree('ada'), 'Company 4\n  Canada (closed) 4\n  USA 1'); await assert.rejects(a.one(who.ada, 'Canada'), /do not belong/);
    await no('ada', { do: 'move', workspace: 'Night', under: 'USA' }, /Only who runs Canada/); await act('bo', { do: 'open', workspace: 'Canada' }); is(await tree('ada'), 'Company 4\n  Canada 4\n    Night 3\n  USA 1');
    // whoever made a team leaves it for good, while somebody runs it from above
    is((await a.one(who.bo, 'Canada')).members.map(m => m.handle), ['bo'], 'ada made Canada, left it, and is not put back');
    // taken out of the company, a team is its own again; and deleted, the teams under it go up to where it stood
    await no('bo', { do: 'move', workspace: 'Canada', under: '' }, /Only who runs Company/); await act('ada', { do: 'delete', workspace: 'Canada', confirmed: true }); is(await tree('ada'), 'Company 3\n  Night 3\n  USA 1');
    // what somebody wrote while they ran a team is the team's after they left; what they write afterwards is not
    await act('ada', { do: 'add', workspace: 'USA', member: 'cy', role: 'admin' }); const before = await add(who.cy.id, IN, { in: L.active, out: who.cy.id }); await act('ada', { do: 'remove', workspace: 'USA', member: 'cy', confirmed: true }); const after = await add(who.cy.id, IN, { in: L.active, out: who.cy.id });
    const ran = await teams.ran(teams.find(await teams.now(), 'USA').id); is([ran(who.cy.id, before), ran(who.cy.id, after), ran(who.di.id, before), ran(who.ada.id, after)], [true, false, false, true]);
    // a source made a team
    const old = await user('OldCrew', who.di.id); await add(who.di.id, IN, { in: old, out: who.cy.id });
    const asks = await act('di', { do: 'adopt', user: '@OldCrew' }); is([asks.ok, /already holds 1/.test(asks.ask)], [false, true]); await no('cy', { do: 'adopt', user: 'OldCrew' }, Refuse); await no('di', { do: 'adopt', user: 'cy' }, /A member is not made a team/);
    await act('di', { do: 'adopt', user: 'OldCrew', confirmed: true }); is(await tree('cy'), 'OldCrew 2\nNight 3');
    /* Forty teams and a few hundred moves by three people, chosen by chance: after each, the tree each of them has on their page
       (moved there by the page's own functions, before the server is asked) is the one the server then answers; and every move
       the page would not offer is refused, with nothing changed */
    let seed = 7; const dice = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % k; }, some = l => l[dice(l.length)];
    for (let i = 0; i < 34; i++) await act(some(['ada', 'ada', 'bo', 'cy']), { do: 'new', name: 'T' + i }); const everyone = (await a.list(who.ada)).list.filter(w => w.runs && !w.under); await act('ada', { do: 'add', workspace: some(everyone).handle, member: 'bo', role: 'admin' }); await act('ada', { do: 'add', workspace: some(everyone).handle, member: 'cy' });
    const shape = l => l.map(w => [w.handle, w.under, w.depth, w.level, w.kids, w.below, !!w.runs].join(':')).join('\n'); let went = 0, refused = 0;
    for (let i = 0; i < 260; i++) {
      const m = some(['ada', 'ada', 'ada', 'bo', 'cy']), r = await a.list(who[m]), seen = { deepest: r.deepest, list: r.list.map(w => ({ ...w })) }, t = tree$(seen), w = some(seen.list), to = dice(4) ? some(seen.list) : null, kids = seen.list.filter(x => x.under === (to ? to.id : 0) && x !== w), before = dice(3) ? some(kids) || null : null;
      const stays = w.under === (to ? to.id : 0), can = t.teamsSits(w, to), had = shape(r.list), body = { do: 'move', steps: [{ workspace: w.handle, ...(stays ? {} : { under: to ? to.handle : '' }), before: before ? before.handle : '' }] };
      const got = await act(m, { ...body, confirmed: true }).catch(e => e), after = await a.list(who[m]);
      if (!can) { assert.ok(got instanceof Refuse || got instanceof Say, 'step ' + i + ': ' + m + ' did what the page does not offer: ' + JSON.stringify(body)); assert.strictEqual(shape(after.list), had); refused++; continue; }
      assert.ok(got.ok, 'step ' + i + ': ' + m + ' was refused what the page offers: ' + JSON.stringify(body) + ' ' + (got.stack || '')); t.teamsPut(w, to, before); went++;
      if (after.list.some(x => x.id === w.id)) assert.strictEqual(shape(seen.list.map(x => ({ ...x, runs: (after.list.find(y => y.id === x.id) || {}).runs }))), shape(after.list), 'step ' + i + ': the page and the server part ways: ' + JSON.stringify(body)); }
    is([went > 60, refused > 30], [true, true], went + ' moved, ' + refused + ' refused');
  } finally { await pool.end(); }
}
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('teams: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a ledger)'));
})().catch(e => { console.error(e); process.exit(1); });
