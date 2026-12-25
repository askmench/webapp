// Notifications (apps/3898351.js): each thing told once, by the first chain that made it. Its question to the ledger is one
// statement of SQL, tried on a real one before it is pushed; here a stand-in gives its rows, and what is made of them is tested.
'use strict';
const assert = require('assert');
const make = require('./3898351');
require('../spaces').stub();      // (a ledger with no spaces: who is in one is spaces.test.js)
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const me = { id: 1, handle: 'Shervin' }, asked = [];
function world({ rows = [], seen = 0, firsts = {} }) {
  asked.length = 0;
  const q = async (sql, args) => {
    if (/^WITH named AS/.test(sql)) { asked.push(sql); const since = args.find((a, i) => i > 3 && typeof a === 'number' && args[i - 1] === 3453406); return rows.filter(r => r.id > (since || 0)).map(r => ({ mine: null, who: null, ws: null, n: null, ...r })); }
    if (/^WITH RECURSIVE back/.test(sql)) return args[0].filter(id => firsts[id]).map(id => ({ last: id, first: firsts[id] }));
    if (/max\(id\) AS id FROM mench\.links WHERE type/.test(sql)) return [{ id: seen || null }];
    if (/max\(id\) AS id FROM mench\.links/.test(sql)) return [{ id: 900 }];
    if (/FROM mench\.intents p WHERE p\.id = ANY/.test(sql)) return args[0].map(id => ({ id }));
    if (/SELECT id, time FROM mench\.chains/.test(sql)) return args[0].map(id => ({ id, time: 't' + id }));
    return [];
  };
  return make({ q, pool: {}, LIMITS: [27984], OPEN: 'open($L)', GRANTED: () => 'granted', CARD: 'p.id', present: async list => list.map(p => ({ id: p.id, hashtag: 'N' + p.id, title: 'Intent ' + p.id })), social: { TYPE: { seenEntity: 9 }, hidden: async () => new Set() },
    born: { idOf: async (_, h) => ({ Notifications: 50, todo: 60, Finished: 71, Cancelled: 72 })[h] || 0 }, messageSql: async () => ({ sql: 'WITH msgs AS (SELECT 1)', args: [1, 2, 3] }), messageEntities: async ids => new Map(ids.map(i => [i, { id: i, handle: 'U' + i, name: i === 71 ? 'Finished' : 'Member ' + i }])), noise: async () => '' });
}
(async () => {
  await test('the tasks nobody has taken are told of in the spaces they are in, and in every space under those they run', async () => {
    const spaces = require('../spaces'), told = async people => { spaces.stub([{ id: 21, handle: 'Top', people: people.top || {} }, { id: 22, handle: 'Mid', up: 21, people: people.mid || {} }, { id: 23, handle: 'Leaf', up: 22, people: {} }, { id: 24, handle: 'Shut', up: 21, closed: true, people: {} }]);
      let args; const w = make({ q: async (sql, a) => { if (/^WITH named AS/.test(sql)) args = a; return []; }, pool: {}, LIMITS: [], OPEN: 'true', GRANTED: () => 'true', CARD: 'p.id', present: async () => [], social: { TYPE: { seenEntity: 9 }, hidden: async () => new Set() },
        born: { idOf: async (_, h) => ({ Notifications: 50, todo: 60 })[h] || 0 }, messageSql: async () => ({ sql: 'WITH msgs AS (SELECT 1)', args: [1, 2, 3] }), messageEntities: async () => new Map() }); await w.list(null, me); return args[11]; };
    assert.deepStrictEqual(await told({ top: { 1: 'admin' } }), [21, 22, 23], 'whoever runs the top one, all but the closed one'); assert.deepStrictEqual(await told({ top: { 1: 'member' } }), [21], 'a member opens those under it, and is not told of each');
    assert.deepStrictEqual(await told({ mid: { 1: 'admin' } }), [22, 23]); spaces.stub();
  });
  await test('a name that only moved in its intent, and one a merge carried over, is told where it was first told, and is not new again', async () => {
    const w = world({ seen: 500, firsts: { 800: 400, 700: 650 }, rows: [{ id: 800, kind: 'mention', by: 2, intent: 10 }, { id: 750, kind: 'mention', by: 2, intent: 11 }, { id: 700, kind: 'mention', by: 2, intent: 12 }] });
    const got = await w.list(null, me); assert.deepStrictEqual(got.items.map(x => [x.id, x.fresh, x.intent.hashtag]), [['750', true, 'N11'], ['650', true, 'N12'], ['400', false, 'N10']]); assert.strictEqual(got.unread, 2);
    assert.strictEqual((await w.count(me)).unread, 2, 'and the bell counts the same');
  });
  await test('a task they wrote that somebody else closed says what it was set to, by the name the state has today', async () => {
    const w = world({ rows: [{ id: 800, kind: 'closed', by: 2, intent: 10, ws: 71 }] }), [x] = (await w.list(null, me)).items;
    assert.deepStrictEqual([x.kind, x.state, x.by.handle, x.intent.title, x.ws], ['closed', 'Finished', 'U2', 'Intent 10', undefined]);
  });
  await test('a task handed on says whom it is with, a date that moved says the date, a space says what they are in it', async () => {
    const w = world({ seen: 500, firsts: { 900: 100, 850: 100, 800: 100 }, rows: [{ id: 900, kind: 'moved', by: 2, intent: 10, said: '2026-12-30 16:00' }, { id: 850, kind: 'placed', by: 2, ws: 7, said: 'admin' }, { id: 700, kind: 'handed', by: 2, intent: 11, ws: 3 }] });
    const got = await w.list(null, me); assert.deepStrictEqual(got.items.map(x => [x.id, x.kind, x.day || x.role || x.to.handle, x.ws && x.ws.handle]), [['900', 'moved', '2026-12-30 16:00', undefined], ['850', 'placed', 'admin', 'U7'], ['700', 'handed', 'U3', undefined]]);
    assert.strictEqual(got.unread, 3, 'a date and a place in a space are told by the chain that says them now, not by the first one before it');
  });
  await test('what is asked of the ledger: a reply that also names them is one line, and whoever does a task is told of its comments', async () => {
    const w = world({ rows: [] }); await w.list(null, me); const sql = asked[0];
    assert.ok(/WHERE NOT \(EXISTS \(SELECT 1 FROM answered an WHERE an\.intent = n\.intent\) OR EXISTS \(SELECT 1 FROM mench\.links nx/.test(sql)); assert.ok(/UNION SELECT l\.id, l\.intent_in, r\.creator, l\.intent_out FROM mench\.links g/.test(sql)); for (const kind of ['closed', 'handed', 'moved', 'placed']) assert.ok(sql.includes("'" + kind + "'"), kind);
    for (const m of require('../given').TYPES()) assert.ok(sql.includes(String(m)), 'both marks that give a task');
  });
  console.log(process.exitCode ? 'notifications: some tests failed' : 'notifications: ' + passed + ' tests passed');
})();
