// The ledger's pulse (pulse.js): when it moves, how seldom the database is asked, and what of the new chains is told to
// what the server remembers (memory.js). Run: node pulse.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./pulse');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
// a stand-in for the database and the clock: each reading answers the next row of `rows` (the last one again once they ran out)
const world = (rows, opt = {}) => { const w = { asked: [], told: [], t: 1e6, i: 0 };
  w.p = make({ q: async (sql, args) => { w.asked.push([sql, JSON.parse(JSON.stringify(args))]); const r = rows[Math.min(w.i++, rows.length - 1)]; if (r instanceof Error) throw r; return [r]; }, changed: c => w.told.push(c), now: () => w.t, ...opt });
  w.read = async (ms = 1500) => { w.t += ms; return w.p.pulse(); };
  return w; };
const R = (last, moved = last, about = null) => ({ last: String(last), moved: moved === null ? null : String(moved), about });

test('it says which chain was the newest, and tells nothing at the first reading', async () => {
  const w = world([R(100, null)]); assert.strictEqual(await w.read(), '100'); assert.deepStrictEqual(w.told, []); assert.deepStrictEqual(w.asked[0][1], ['9223372036854775807', [44176, 3459270, 14067]]);
});
test('an intent or a reply moves it, a view does not, and neither tells anything', async () => {
  const w = world([R(100), R(105, 103), R(109, null), R(110, 110)]); await w.read(); assert.strictEqual(await w.read(), '103'); assert.strictEqual(await w.read(), '103', 'a view moved it'); assert.strictEqual(await w.read(), '110');
  assert.deepStrictEqual(w.told, []); assert.strictEqual(w.asked[2][1][0], '105', 'the new chains are not those written since the reading before'); assert.ok(make.ASK.includes('c.type <> 1309378'), 'View Intent is not left out');
});
test('an entity written, a link between two made, and one taken back are told', async () => {
  const w = world([R(100), R(110, 110, [[5, null, '@tasks', 5, null], [900, 5, null, null, null], [null, null, null, 900, 7]])]); await w.read(); await w.read();
  assert.deepStrictEqual(w.told, [[[5, null, '@tasks'], [5, null, null], [900, 5, null], [900, 7, null]]]);
});
test('more new chains than are looked at, or told one by one, and a ledger that lost chains, say that everything may have changed', async () => {
  const w = world([R(100), R(50000), R(49000), R(49001, 49001, Array.from({ length: 4001 }, () => [5, null, '@x', null, null]))]); for (let i = 0; i < 4; i++) await w.read(); assert.deepStrictEqual(w.told, [null, null, null]);
});
test('the database is asked once a second at the most, at once after a write of the server\'s own, and once for several readers', async () => {
  const w = world([R(100), R(101)]); await w.read(); await w.read(200); await w.read(300); assert.strictEqual(w.asked.length, 1);
  w.p.beat.at = 0; await Promise.all([w.read(1), w.p.pulse(), w.p.pulse()]); assert.strictEqual(w.asked.length, 2);
});
test('a type that only says something was seen or run is told to the database, and one more can join them', async () => {
  const w = world([R(100)]); await w.read(); assert.strictEqual(w.p.hush(555), 4); w.p.hush(555); w.p.hush(0); w.p.hush('x'); await w.read(); assert.deepStrictEqual(w.asked[1][1][1], [44176, 3459270, 14067, 555]);
  const social = fs.readFileSync(path.join(__dirname, 'social.js'), 'utf8');
  for (const [key, name] of [['seenEntity', 'SEEN_ENTITY'], ['listedEntity', 'LISTED_ENTITY'], ['seenApp', 'SEEN_APP']]) assert.ok(social.includes(key + ': ID.' + name), key + ' is no longer written with the type ' + name);
});
test('a database that does not answer leaves it as it was, and is asked again; before there is one it is not asked', async () => {
  const w = world([R(100), new Error('away'), R(101)]); await w.read(); assert.strictEqual(await w.read(), '100'); assert.strictEqual(await w.read(), '101');
  const off = world([R(1)], { on: () => false }); assert.strictEqual(await off.read(), '0'); assert.strictEqual(off.asked.length, 0);
});
test('a server begins to listen before it reads or writes anything at its start: what it writes itself is told as well', () => {
  const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), start = src.slice(src.indexOf('async function start() {')), at = start.indexOf('await pulse();');
  assert.ok(at > 0 && ['await keys();', 'await engine.start(', 'await registry.write(', 'await seedWords()'].every(x => start.indexOf(x) > at));
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('pulse: ' + passed + ' tests passed'); })();
