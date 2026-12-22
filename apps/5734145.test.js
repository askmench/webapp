// Tests for Teams: its server side (apps/5734145.js) and its page (apps/5734145.page.js). Run: node apps/5734145.test.js
// Who is in a team and what that opens is teams.test.js. With a scratch PostgreSQL database named in MENCH_TEST_PG, what is
// written is written on a real ledger too.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const teams = require('../teams'), make = require('./5734145');
const page = fs.readFileSync(path.join(__dirname, '5734145.page.js'), 'utf8'), main = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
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
    if (/^SELECT id FROM mench\.links WHERE type = \$1 AND user_out = \$2/.test(sql) && args[0] === ids.subteam) return [{ id: 4100 }];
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
    ['move', { workspace: 'Canada', under: '' }, 'boss fay'], ['move', { workspace: 'Cleaning', under: 'Ops' }, 'boss fay'], ['move', { workspace: 'Cleaning', under: 'USA' }, 'boss'], ['move', { workspace: 'USA', under: 'Ops' }, 'boss'], ['sort', { workspace: 'Canada' }, 'boss eve fay'],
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
  const types = async who => { const a = app(); await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'sort', workspace: 'Canada' }); return [...new Set(a.wrote.map(w => w.type))]; };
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
test('a place in a list is a number between its neighbours, and all are numbered again only when there is no room', () => {
  const { seat } = make, at = (nums, i) => { const s = seat(nums.map((num, k) => ({ id: k, num })), i); return [s.num, s.moved.map(x => x.num)]; };
  assert.deepStrictEqual([at([], 0), at([1000], 1), at([1000], 0), at([1000, 2000], 1)], [[1000, []], [2000, []], [-1, []], [1500, []]]);
  assert.deepStrictEqual(at([1, 2], 1), [2000, [1000, 3000]], 'no room between the two');
  assert.deepStrictEqual(at([0, 0], 1), [2000, [1000, 3000]], 'those never sorted are numbered the first time one is');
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
test('the page moves a team only where the server would', () => {
  const src = /const teamsMoves = [^\n]+\n\s+const teamsFits = [^\n]+;\n/.exec(page)[0].replace(/^\s*\/\/[^\n]*\n/gm, ''), fits = new Function('wsSeen', 'teamsBy', 'teamsUnder', src + 'return teamsFits;');
  const all = [{ id: 1, runs: true, under: 0, level: 1, below: 2 }, { id: 2, runs: true, under: 1, level: 2, below: 1 }, { id: 3, runs: true, under: 2, level: 3, below: 0 }, { id: 4, under: 0, level: 1, below: 1 }, { id: 5, runs: true, under: 0, level: 1, below: 0 }, { id: 6, runs: true, under: 4, level: 2, below: 0 }];
  const by = id => all.find(x => x.id === id) || null, under = (w, top) => { for (let x = by(w.under); x; x = by(x.under)) if (x.id === top.id) return true; return false; }, f = fits({ deepest: 3, list: all }, by, under), ok = (w, to) => !!f(by(w), to ? by(to) : null);
  assert.deepStrictEqual([ok(1, 3), ok(1, 1), ok(5, 4), ok(4, 5), ok(5, 3), ok(3, 2), ok(5, 0)], Array(7).fill(false), 'under one of its own, itself, one they do not run, one not theirs to move, too deep, where it is');
  assert.deepStrictEqual([ok(6, 0), ok(6, 5)], [false, false], 'who runs a subteam alone does not take it out of the team above');
  assert.deepStrictEqual([ok(5, 2), ok(3, 0), ok(3, 5)], [true, true, true]);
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
    await act('ada', { do: 'move', workspace: 'Canada', under: 'Company' }); await act('ada', { do: 'move', workspace: 'USA', under: 'Company', before: 'Canada' }); await act('ada', { do: 'move', workspace: 'Night', under: 'Canada' });
    is(await tree('ada'), 'Company 3\n  USA 1\n  Canada 3\n    Night 2', 'put before a team, and each counting everyone under it once');
    await act('ada', { do: 'sort', workspace: 'Canada', before: 'USA' }); is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1');
    is([await tree('bo'), await tree('cy')], ['Canada 3\n  Night 2', 'Night 2']);
    // each member's own order of the teams at the top of their list
    await act('bo', { do: 'new', name: 'Mine' }); await act('bo', { do: 'new', name: 'Yours' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Yours 1', 'Mine 1', 'Canada 3'], 'the newest first until they are sorted');
    await act('bo', { do: 'sort', workspace: 'Yours' }); await act('bo', { do: 'sort', workspace: 'Canada', before: 'Mine' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Canada 3', 'Mine 1', 'Yours 1']);
    is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1', 'and nobody else\'s');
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
  } finally { await pool.end(); }
}
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('teams: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a ledger)'));
})().catch(e => { console.error(e); process.exit(1); });
