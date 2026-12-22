// Unassign (apps/7703989.js; Shervin, 16 December 2026, 1:48 am): "reservations that are explicitly assigned to the parent of
// multi-units ... put them in the unassigned, mapping them to unassigned ... create a new task ... assigned to the
// administrator of that team to deal with that unassigned."
const assert = require('assert');
const make = require('./7703989');
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; }));

class Say extends Error {}
const LIST = 900, TODO = 901, DUE = 902, ME = { id: 1, handle: 'Shervin' };
const multi = { id: 50, h: 'MultiElz', t: 'VASUIT @ 5658ELZ', units: 6 };
const B = (id, state, more = {}) => ({ id, h: 'Res' + id, guest: 'Guest ' + id, code: 'HM' + id, in: '2026-12-20', out: '2026-12-23', status: state === 'cancelled' ? 'canceled' : 'confirmed', channel: 'Airbnb', state, keepers: [10], multi, unit: state === 'assigned' ? { id: 51, h: 'R201', t: 'VASUIT R201-5658ELZ' } : null, ...more });
function world({ parked = [], also = [], listed = [], tasksHad = {}, states = {}, reread = { read: 0, changed: 0, gone: [] }, holds = true, roles = [{ id: 1, handle: 'Shervin', role: 'admin' }, { id: 7, handle: 'Amir', role: 'member' }], above = null } = {}) {
  const appended = [], made = [], said = [], set = [];
  const q = async (sql, args) => {
    if (/SELECT id, user_out FROM mench.links WHERE user_in = \$1 AND type = \$2/.test(sql)) return listed.map(([id, link]) => ({ id: link, user_out: id }));
    if (/DISTINCT ON \(b.user_in\)/.test(sql)) return Object.entries(tasksHad).filter(([b]) => args[2].includes(Number(b))).map(([b, h]) => ({ booking: b, hashtag: h }));
    if (/SELECT id, handle FROM mench.users WHERE id = ANY/.test(sql)) return [{ id: LIST, handle: 'Unassigned' }, { id: DUE, handle: 'DueDate' }];
    return [];
  };
  const client = { query: async (sql, args) => { if (/mench.append/.test(sql)) appended.push({ type: args[2], a: args[3], b: args[4] }); return { rows: [] }; }, release: () => {} };
  const pool = { connect: async () => client };
  const portfolio = { parked: async (me, o) => ({ rows: parked, also: new Map(also.map(x => [x.id, x]).concat((o.also || []).filter(id => !also.some(x => x.id === id)).map(id => [id, { id, state: 'gone' }]))) }), keepersOf: async () => [10] };
  const teamsApp = { mine: async () => [{ id: 500, handle: 'SuperhostManagement', name: 'Superhost Management', up: above ? 501 : 0, members: roles, connections: [{ id: 10, kin: [] }] }, ...(above ? [{ id: 501, handle: 'Superhost', name: 'Superhost', up: 0, members: above, connections: [] }] : [])] };
  const pms = { reread: async () => reread, listingPages: async () => new Map(parked.map(x => [x.id, { url: 'https://app.guesty.com/reservations/g' + x.id + '/summary', pms: 'Guesty' }])) };
  const tasks = { one: async (site, me, tag) => ({ hashtag: tag, state: states[tag] || 'Pending' }), create: async (site, me, body) => { made.push(body); return { hashtag: 'Task' + made.length }; },
    comment: async (site, me, body) => { said.push(body); }, setState: async (site, me, body) => { set.push(body); } };
  const born = { idsOf: async () => ({ unassigned: LIST, todo: TODO, duedate: DUE, loops: 903 }), idOf: async () => 0 };
  const a = make({ q, pool, pub: { Say }, pms, teamsApp, portfolio, tasks, born, admins: new Set([1]), holds: async () => holds });
  return { a, appended, made, said, set };
}
const SITE = { id: 1 };

t('a booking parked on a multi-unit is placed under @Unassigned, and its project\'s administrator is given a task for it', async () => {
  const w = world({ parked: [B(101, 'parked')] }), r = await w.a.check(SITE, ME, { loop: 'FindUnassignedReservations' });
  assert.deepStrictEqual(w.appended, [{ type: 4230, a: LIST, b: 101 }]);
  assert.strictEqual(w.made.length, 1);
  const lines = w.made[0].text.split('\n');
  assert.strictEqual(lines[0], 'Assign Guest 101 to a unit of VASUIT @​ 5658ELZ'.replace('@​ ', '@ '));
  assert.match(w.made[0].text, /Give it a unit in Guesty/);
  assert.ok(lines.includes('https://app.guesty.com/reservations/g101/summary'));
  // (the task is due on the check-in, or today once the check-in has passed: said as the app says it, so this holds on any day it is run.
  //  Until 21 December 2026 the day was typed here as the check-in, and the test failed from the day after it)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver' }).format(new Date()), due = '2026-12-20' > today ? '2026-12-20' : today;
  for (const l of ['@Res101', '@MultiElz', '@Unassigned', '@DueDate ' + due, '_@Shervin', '+#FindUnassignedReservations']) assert.ok(lines.includes(l), l);
  // and a stay that begins later is due on the day it begins
  const later = world({ parked: [B(102, 'parked', { in: '2099-03-04', out: '2099-03-07' })] }); await later.a.check(SITE, ME, { loop: 'FindUnassignedReservations' });
  assert.ok(later.made[0].text.split('\n').includes('@DueDate 2099-03-04'), 'a stay that begins later is not due on its check-in');
  assert.ok(!lines.includes('_@Amir'), 'a member who is no administrator is not given it');
  assert.strictEqual(w.made[0].private, true);
  assert.deepStrictEqual(r.tasks.map(x => x.to), [['Shervin']]);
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
  assert.deepStrictEqual(w.appended, [{ type: 44395, a: 7001, b: undefined }], 'the link that placed it is voided');
  assert.match(w.said[0].text, /^Assigned: it is on VASUIT R201-5658ELZ now/);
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
t('a project that names no administrator: the site\'s administrators among its members', async () => {
  const w = world({ parked: [B(101, 'parked')], roles: [{ id: 1, handle: 'Shervin', role: 'member' }, { id: 7, handle: 'Amir', role: 'member' }] });
  await w.a.check(SITE, ME);
  assert.ok(w.made[0].text.split('\n').includes('_@Shervin')); assert.ok(!w.made[0].text.includes('_@Amir'));
});
t('a team that names no administrator under one that does: whoever runs the team above it', async () => {
  const w = world({ parked: [B(101, 'parked')], roles: [{ id: 7, handle: 'Amir', role: 'member' }], above: [{ id: 9, handle: 'Maya', role: 'admin' }, { id: 1, handle: 'Shervin', role: 'member' }] });
  await w.a.check(SITE, ME);
  assert.ok(w.made[0].text.split('\n').includes('_@Maya')); assert.ok(!/_@(Amir|Shervin)/.test(w.made[0].text));
});
t('a guest\'s name from the PMS names nobody in the task', async () => {
  const w = world({ parked: [B(101, 'parked', { guest: 'Ana @Nadine #vip' })] });
  await w.a.check(SITE, ME);
  assert.match(w.made[0].text.split('\n')[0], /^Assign Ana @​Nadine #​vip to a unit of/);
});
t('the check is for holders of Ideation', async () => {
  const r = await world({ parked: [B(101, 'parked')], holds: false }).a.check(SITE, ME);
  assert.match(r.trouble[0], /Ideation/);
});
t('a loop\'s run says what was placed, taken off, made and closed', async () => {
  const w = world({ parked: [B(101, 'parked')], also: [B(102, 'assigned')], listed: [[102, 7002]], tasksHad: { 102: 'Task2' } });
  const r = await w.a.loopRun(SITE, ME, { hashtag: 'FindUnassignedReservations' });
  assert.strictEqual(r.found.length, 4);
  assert.match(r.found[0], /1 reservation parked on a multi-unit placed under @Unassigned: HM101/);
  assert.match(r.found[1], /HM102 \(assigned\)/);
});

Promise.all(waiting).then(() => console.log('unassign: ' + passed + ' passed'));
