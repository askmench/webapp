// Unassign (apps/7703989.js): "reservations that are explicitly assigned to the parent of multi-units ... put them in the
// unassigned, mapping them to unassigned ... create a new task ... assigned to the administrator of that team to deal with
// that unassigned."
const assert = require('assert'), { writes } = require('../tools/standin');
const make = require('./7703989');
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; }));

class Say extends Error {}
const LIST = 900, TODO = 901, DUE = 902, ME = { id: 1, handle: 'Shervin' };
const multi = { id: 50, h: 'MultiElz', t: 'VASUIT @ 12EX', units: 6 };
const B = (id, state, more = {}) => ({ id, h: 'Res' + id, guest: 'Guest ' + id, code: 'HM' + id, in: '2026-12-20', out: '2026-12-23', status: state === 'cancelled' ? 'canceled' : 'confirmed', channel: 'Airbnb', state, day: '2026-12-15', keepers: [10], multi, unit: state === 'assigned' ? { id: 51, h: 'R201', t: 'VASUIT R201-12EX' } : null, ...more });
function world({ parked = [], also = [], listed = [], tasksHad = {}, states = {}, reread = { read: 0, changed: 0, gone: [] }, holds = true, roles = [{ id: 1, handle: 'Shervin', role: 'admin' }, { id: 7, handle: 'Milo', role: 'member' }], above = null } = {}) {
  const appended = [], made = [], said = [], set = [];
  const q = async (sql, args) => {
    if (/SELECT id, entity_out FROM mench.active_links l WHERE l\.entity_in = \$1 AND l\.entity_type = \d+/.test(sql)) return listed.map(([id, link]) => ({ id: link, entity_out: id }));
    if (/DISTINCT ON \(l.entity_in\)/.test(sql)) return Object.entries(tasksHad).filter(([b]) => args[0].includes(Number(b))).map(([b, h]) => ({ booking: b, hashtag: h }));
    if (/SELECT id, handle FROM mench.active_entities u WHERE u\.id = ANY/.test(sql)) return [{ id: LIST, handle: 'Unassigned' }, { id: DUE, handle: 'DueDate' }];
    return [];
  };
  const client = { query: async (sql, args) => { return { rows: writes(sql, args, c => appended.push({ type: c.type, a: c.replaces || c.entity_in, b: c.entity_out })) || [] }; }, release: () => {} };
  const pool = { connect: async () => client };
  const portfolio = { parked: async (me, o) => ({ rows: parked, also: new Map(also.map(x => [x.id, x]).concat((o.also || []).filter(id => !also.some(x => x.id === id)).map(id => [id, { id, state: 'gone' }]))) }), keepersOf: async () => [10] };
  const spacesApp = { mine: async () => [{ id: 500, handle: 'SuperhostManagement', name: 'Superhost Management', up: above ? 501 : 0, members: roles, connections: [{ id: 10, kin: [] }] }, ...(above ? [{ id: 501, handle: 'Superhost', name: 'Superhost', up: 0, members: above, connections: [] }] : [])] };
  const pms = { reread: async () => reread, listingPages: async () => new Map(parked.map(x => [x.id, { url: 'https://app.guesty.com/reservations/g' + x.id + '/summary', pms: 'Guesty' }])) };
  const tasks = { one: async (site, me, tag) => ({ hashtag: tag, state: states[tag] || 'Pending' }), create: async (site, me, body) => { made.push(body); return { hashtag: 'Task' + made.length }; },
    comment: async (site, me, body) => { said.push(body); }, setState: async (site, me, body) => { set.push(body); } };
  const born = { idsOf: async () => ({ unassigned: LIST, todo: TODO, duedate: DUE, loops: 903 }), idOf: async () => 0 };
  const a = make({ q, pool, pub: { Say }, pms, spacesApp, portfolio, tasks, born, bosses: async () => [1], can: async () => holds });
  return { a, appended, made, said, set };
}
const SITE = { id: 1 };

t('a booking parked on a multi-unit is placed under @Unassigned, and its space\'s administrator is given a task for it', async () => {
  const w = world({ parked: [B(101, 'parked')] }), r = await w.a.check(SITE, ME, { loop: 'FindUnassignedReservations' });
  assert.deepStrictEqual(w.appended, [{ type: 4230, a: LIST, b: 101 }]);
  assert.strictEqual(w.made.length, 1);
  const lines = w.made[0].text.split('\n');
  assert.strictEqual(lines[0], 'Assign Guest 101 to a unit of VASUIT @​ 12EX'.replace('@​ ', '@ '));
  assert.match(w.made[0].text, /Give it a unit in Guesty/);
  assert.ok(lines.includes('https://app.guesty.com/reservations/g101/summary'));
  for (const l of ['@Res101', '@MultiElz', '@Unassigned', '@DueDate 2026-12-20', '+@Shervin', '+#FindUnassignedReservations']) assert.ok(lines.includes(l), l);
  // due on the day the stay begins, and once that has passed on the day it is at that home: here it is the 21st already, and there still the 20th
  const begun = world({ parked: [B(102, 'parked', { in: '2026-12-19', day: '2026-12-21' }), B(103, 'parked', { in: '2026-12-19', day: '2026-12-20' })] }); await begun.a.check(SITE, ME, { loop: 'FindUnassignedReservations' });
  assert.deepStrictEqual(begun.made.map(x => /@DueDate (\S+)/.exec(x.text)[1]), ['2026-12-21', '2026-12-20']);
  assert.ok(!lines.includes('+@Milo'), 'a member who is no administrator is not given it');
  assert.strictEqual(w.made[0].private, true);
  assert.deepStrictEqual(r.tasks.map(x => x.to), [['Shervin']]);
});
t('one that stands on a listing where bookings wait is to find a home, and is no unit of anything', async () => {
  const room = { id: 60, h: 'Wait1', t: 'WAIT-01', waits: true }, w = world({ parked: [B(101, 'parked', { multi: room })], also: [B(102, 'ended', { multi: room })], listed: [[102, 7002]], tasksHad: { 102: 'Task2' } });
  await w.a.check(SITE, ME); const said = w.made[0].text;
  assert.strictEqual(said.split('\n')[0], 'Find a home for Guest 101'); assert.match(said, /stands on WAIT-01, where reservations wait for a home\. Move it to a home in Guesty/); assert.ok(!/undefined|unit/.test(said), said);
  assert.ok(said.split('\n').includes('@Wait1')); assert.match(w.said[0].text, /never moved to a home/);
});
t('one still parked, with its task open, is asked for once', async () => {
  const w = world({ parked: [B(101, 'parked')], listed: [[101, 7001]], tasksHad: { 101: 'Task9' } });
  await w.a.check(SITE, ME);
  assert.strictEqual(w.appended.length, 0); assert.strictEqual(w.made.length, 0);
});
t('one whose task was finished but is parked again is asked for again', async () => {
  const w = world({ parked: [B(101, 'parked')], listed: [[101, 7001]], tasksHad: { 101: 'Task9' }, states: { Task9: 'Finished' } });
  await w.a.check(SITE, ME);
  assert.strictEqual(w.made.length, 1);
});
t('given a unit since: taken off the list, and its task finished, saying where it went', async () => {
  const w = world({ also: [B(101, 'assigned')], listed: [[101, 7001]], tasksHad: { 101: 'Task9' } }), r = await w.a.check(SITE, ME);
  assert.deepStrictEqual(w.appended, [{ type: 44395, a: 7001, b: undefined }], 'the link that placed it is removed');
  assert.match(w.said[0].text, /^Assigned: it is on VASUIT R201-12EX now/);
  assert.deepStrictEqual(w.set, [{ task: 'Task9', state: 'Finished' }]);
  assert.strictEqual(r.taken[0].state, 'assigned');
});
t('cancelled, or its stay over while parked: taken off, and its task cancelled with why', async () => {
  const w = world({ also: [B(101, 'cancelled'), B(102, 'ended')], listed: [[101, 7001], [102, 7002]], tasksHad: { 101: 'Task1', 102: 'Task2' } });
  await w.a.check(SITE, ME);
  assert.strictEqual(w.appended.length, 2);
  assert.deepStrictEqual(w.set.map(s => s.state), ['Cancelled', 'Cancelled']);
  assert.match(w.said[0].text, /canceled now/); assert.match(w.said[1].text, /stay ended on 2026-12-23/);
});
t('a task already closed is left as it is', async () => {
  const w = world({ also: [B(101, 'assigned')], listed: [[101, 7001]], tasksHad: { 101: 'Task9' }, states: { Task9: 'Cancelled' } });
  await w.a.check(SITE, ME);
  assert.strictEqual(w.set.length, 0); assert.strictEqual(w.said.length, 0);
});
t('one on the list that this member does not read is not theirs to take off', async () => {
  const w = world({ listed: [[777, 7007]] });
  const r = await w.a.check(SITE, ME);
  assert.strictEqual(w.appended.length, 0); assert.strictEqual(r.taken.length, 0);
});
t('read again from Guesty and no longer there: not placed; on the list, taken off and its task cancelled', async () => {
  const w = world({ parked: [B(101, 'parked'), B(102, 'parked')], listed: [[102, 7002]], tasksHad: { 102: 'Task2' }, reread: { read: 1, changed: 0, gone: [101, 102] } });
  const r = await w.a.check(SITE, ME);
  assert.strictEqual(r.placed.length, 0); assert.strictEqual(r.taken.length, 1); assert.strictEqual(w.made.length, 0);
  assert.match(w.said[0].text, /no longer brought in/); assert.deepStrictEqual(w.set, [{ task: 'Task2', state: 'Cancelled' }]);
});
t('a space that names no administrator: the site\'s administrators among its members', async () => {
  const w = world({ parked: [B(101, 'parked')], roles: [{ id: 1, handle: 'Shervin', role: 'member' }, { id: 7, handle: 'Milo', role: 'member' }] });
  await w.a.check(SITE, ME);
  assert.ok(w.made[0].text.split('\n').includes('+@Shervin')); assert.ok(!w.made[0].text.includes('+@Milo'));
});
t('a space that names no administrator under one that does: whoever runs the space above it', async () => {
  const w = world({ parked: [B(101, 'parked')], roles: [{ id: 7, handle: 'Milo', role: 'member' }], above: [{ id: 9, handle: 'Maya', role: 'admin' }, { id: 1, handle: 'Shervin', role: 'member' }] });
  await w.a.check(SITE, ME);
  assert.ok(w.made[0].text.split('\n').includes('+@Maya')); assert.ok(!/\+@(Amir|Shervin)/.test(w.made[0].text));
});
t('a guest\'s name from the PMS names nobody in the task', async () => {
  const w = world({ parked: [B(101, 'parked', { guest: 'Ana @Dana #vip' })] });
  await w.a.check(SITE, ME);
  assert.match(w.made[0].text.split('\n')[0], /^Assign Ana @​Dana #​vip to a unit of/);
});
t('the check is for whoever was given it', async () => {
  const r = await world({ parked: [B(101, 'parked')], holds: false }).a.check(SITE, ME);
  assert.match(r.trouble[0], /given that/);
});
t('a loop\'s run says what was placed, taken off, made and closed', async () => {
  const w = world({ parked: [B(101, 'parked')], also: [B(102, 'assigned')], listed: [[102, 7002]], tasksHad: { 102: 'Task2' } });
  const r = await w.a.loopRun(SITE, ME, { hashtag: 'FindUnassignedReservations' });
  assert.strictEqual(r.found.length, 4);
  assert.match(r.found[0], /Reservations with no home yet, placed under @Unassigned: HM101/);
  assert.match(r.found[1], /HM102 \(assigned\)/);
});

t('the page and the number on its tab hold what is parked at this moment, listed or not yet, and nothing that was given a unit since', async () => {
  const of = o => world(o).a, B1 = (id, state) => ({ ...B(id, state), keepers: [10] });
  const a = of({ parked: [B1(101, 'parked'), B1(102, 'parked')], also: [B1(101, 'parked'), B1(103, 'assigned')], listed: [[101, 7001], [103, 7003]] }), r = await a.page(ME);
  assert.deepStrictEqual([r.rows.map(x => x.code), r.waiting.map(x => x.code), await a.count(ME)], [['HM101'], ['HM102'], 2]);
  assert.strictEqual(await of({ parked: [{ ...B1(104, 'parked'), keepers: [99] }] }).count(ME), 0); assert.strictEqual(await of({}).count(ME), 0);
});

// when a loop that keeps the list ran last, asked of a Mench: of the loops that name it alone, and never of another loop or of what else was seen of one
if (process.env.MENCH_TEST_PG) t('the page says when the list was last looked through, whichever of its loops did it', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), { ENTITY, INTENT, INCLUDE, MENTION, LISTED_INTENT } = require('../ids'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    for (const [type, under] of [[MENTION, 13550]]) { await q('SELECT mench.append($1, $1, $1, p_value => $2, p_id => $3)', [ENTITY, '@T' + type + '\nx\nA type', type]); await q('SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_id => $5)', [ENTITY, INCLUDE, under, type, type * 100]); }
    await q("SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))");
    const home = Number((await q('SELECT id FROM mench.active_entities ORDER BY id LIMIT 1'))[0].id), add = async (type, o) => Number((await q('SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7) AS id', [home, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null]))[0].id);
    const U = {}; for (const h of ['Unassigned', 'Loops', 'LoopRun', 'LoopViewKinds', 'LoopFound', 'Elsewhere']) U[h] = await add(ENTITY, { v: '@' + h + '\nx\n' + h }); await add(INCLUDE, { ui: U.LoopViewKinds, uo: U.LoopFound });
    const loop = async (tag, ...of) => { const p = await add(INTENT, { v: '#' + tag + '\nA loop' }); for (const u of of) await add(MENTION, { ui: u, pi: p }); return p; }, keeps = await loop('KeepsIt', U.Unassigned, U.Loops), also = await loop('KeepsItToo', U.Unassigned, U.Loops), other = await loop('Other', U.Loops), plain = await loop('NoLoop', U.Unassigned);
    const a = make({ q, pool, pub: { Say }, pms: {}, spacesApp: {}, tasks: {}, portfolio: { parked: async () => null, keepersOf: async () => [10] }, born: { idsOf: async () => ({ unassigned: U.Unassigned, loops: U.Loops }), idOf: async (q, h) => U[h] || 0 }, bosses: async () => [], can: async () => false }), said = async () => (await a.page(ME)).checked, at = async id => (await q('SELECT time FROM mench.interactions WHERE id = $1', [id]))[0].time;
    const ran = (p, as) => add(LISTED_INTENT, { uo: as, po: p }); assert.strictEqual(await said(), undefined); await ran(other, U.LoopRun); await ran(plain, U.LoopRun); await ran(keeps, U.Elsewhere); assert.strictEqual(await said(), undefined);
    const first = await ran(keeps, U.LoopRun); await ran(other, U.LoopFound); assert.deepStrictEqual(await said(), await at(first)); const last = await ran(also, U.LoopFound); assert.deepStrictEqual(await said(), await at(last));
  } finally { await pool.end(); }
});

Promise.all(waiting).then(() => console.log('unassign: ' + passed + ' passed'));
