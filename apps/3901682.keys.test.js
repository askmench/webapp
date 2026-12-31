// Tests for apps/3901682.keys.js: the day a member's key was last used, as Mench keeps it. Run: node apps/3901682.keys.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin');
const born = require('../born'), zones = require('../zones'), { INCLUDE, REMOVAL } = require('../ids');
const T = { apikeys: 11, keylastused: 12 }, HOME = 2, ME = { id: 5 }; let day = '2026-12-31';
born.idsOf = async (q, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), T[h.toLowerCase()]])); born.idOf = async (q, h) => T[h.toLowerCase()] || null; zones.today = async () => day;
// a Mench of links alone; each server that starts on it has nothing in its memory
const L = { links: [], n: 100, written: 0 };
const q = async (sql, a = []) => writes(sql, a, c => { L.written++; if (c.replaces) L.links = L.links.filter(l => l.id !== c.replaces); if (c.type !== REMOVAL) L.links.push({ entity_in: null, entity_out: null, intent_in: null, intent_out: null, num: null, value: null, ...c, id: ++L.n, creator: c.by, time: '2026-12-31T01:00:00Z' }); return L.n; })
  || (/FROM mench\.active_links/.test(sql) ? L.links.filter(fits(sql, a, 'l')).map(l => ({ ...l, member: l.entity_out })) : []);
const server = () => require('./3901682.keys')({ ADMINS: new Set(), byWhom: async () => [], HOME: { id: HOME, host: 'mench.example' }, keys: async () => ({ index: Buffer.alloc(32, 7) }), made: (name, make) => make, mayEdit: () => true, q, quiet: String, tickets: new Map(), state: {} });
const soon = () => new Promise(r => setTimeout(r, 5)), days = () => L.links.filter(l => l.entity_in === T.keylastused).map(l => [l.creator, l.type, l.entity_out, String(l.num), l.value]);
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.message)); process.exitCode = 1; } };
console.log = (was => (...a) => /^\[(api|agents)\]/.test(String(a[0])) ? undefined : was(...a))(console.log);

(async () => {
  let one = server(), key, other;
  await test('a key nobody used says no day', async () => {
    key = await one.keyMake({ id: HOME }, ME, { name: 'My script', may: 'read' }); other = await one.keyMake({ id: HOME }, ME, { name: 'Another', may: 'read' });
    assert.deepStrictEqual(days(), []); assert.deepStrictEqual((await one.keyList(ME)).keys.map(k => k.used), [undefined, undefined]);
  });
  await test('the day of its use is written once, as its member, however often it is used', async () => {
    await Promise.all(Array.from({ length: 20 }, () => one.keyOwner(key.key))); await soon(); for (let i = 0; i < 5; i++) await one.keyOwner(key.key); await soon();
    assert.deepStrictEqual(days(), [[ME.id, INCLUDE, ME.id, key.id, '2026-12-31']]); assert.ok(!(await one.keyOwner('mench_' + 'x'.repeat(43)))); await soon(); assert.strictEqual(days().length, 1, 'a key nobody made is written nowhere');
    assert.match(String((await one.keyList(ME)).keys.find(k => k.id === key.id).used), /^\d{4}-\d\d-\d\dT/, 'the server that saw it knows the minute');
  });
  await test('the next server says the day, writes nothing on the same one, and the next day takes the place of the last', async () => {
    one = server(); assert.deepStrictEqual((await one.keyList(ME)).keys.map(k => [k.name, k.used]).sort(), [['Another', undefined], ['My script', '2026-12-31']]);
    const n = L.written; await one.keyOwner(key.key); await soon(); assert.strictEqual(L.written, n);
    day = '2027-01-01'; await one.keyOwner(key.key); await soon(); assert.strictEqual(L.written, n + 1); assert.deepStrictEqual(days(), [[ME.id, INCLUDE, ME.id, key.id, '2027-01-01']]);
  });
  await test('a key that is revoked takes its day along, and no other', async () => {
    await one.keyOwner(other.key); await soon(); assert.strictEqual(days().length, 2); await one.keyDrop({ id: HOME }, ME, key.id);
    assert.deepStrictEqual(days().map(d => d[3]), [other.id]); assert.strictEqual(await one.keyOwner(key.key), null);
  });
  await test('where Mench has no such field yet, a key works and nothing is written', async () => {
    const was = T.keylastused; T.keylastused = 0; one = server(); const n = L.written; assert.ok(await one.keyOwner(other.key)); await soon(); assert.strictEqual(L.written, n); assert.strictEqual((await one.keyList(ME)).keys.length, 1); T.keylastused = was;
  });
  process.stdout.write('keys: ' + passed + ' tests passed\n');
})();
