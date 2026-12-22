// The ledger's two pulses (pulse.js). Shervin, 21 December 2026, 11:06 am: "We're not making database calls for loading
// menu items because ... those should all be on cache and just updated once in a while." The first pulse moves with every
// chain; the second, `names`, only with a chain a name or a list can change with. What is checked here is the second:
// when it moves, when it stays, and that nothing is kept for longer than the ceiling. Which chains the database counts
// was tried on a real PostgreSQL holding a copy of the ledger (every chain of a user and every link between two users
// moved it, no post, reply or view did); the question itself is read below as it is asked.
// Run: node pulse.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const make = require('./pulse');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }));

// a stand-in for the database and the clock: each reading answers the next row of `rows` (the last one again once they ran out)
const world = (rows, opt = {}) => { const w = { asked: [], t: 1e6, i: 0 };
  w.p = make({ q: async (sql, args) => { w.asked.push([sql, args]); const r = rows[Math.min(w.i++, rows.length - 1)]; if (r instanceof Error) throw r; return [r]; }, now: () => w.t, ...opt });
  w.read = async (ms = 1500) => { w.t += ms; return { v: await w.p.pulse(), names: await w.p.names() }; };
  return w; };
const R = (last, writes, names = null) => ({ last: String(last), writes: String(writes), names: names === null ? null : String(names) });

test('the first reading moves both, and says which chain was the newest', async () => {
  const w = world([R(100, 7)]), a = await w.read();
  assert.strictEqual(a.v, '100.7'); assert.strictEqual(a.names, '100/1');
  assert.deepStrictEqual(w.asked[0][1], ['9223372036854775807', [44176, 3459270, 14067], 20000], 'the first reading looks at chains, though there is nothing to compare them with yet');
});

test('a post, a reply or a view moves the first pulse and leaves the second where it was', async () => {
  const w = world([R(100, 7), R(105, 12), R(109, 13)]), a = await w.read(), b = await w.read(), c = await w.read();
  assert.deepStrictEqual([a.v, b.v, c.v], ['100.7', '105.12', '109.13']);
  assert.deepStrictEqual([b.names, c.names], [a.names, a.names]);
  assert.strictEqual(w.asked[1][1][0], '100', 'the new chains are not those written since the reading before'); assert.strictEqual(w.asked[2][1][0], '105');
});

test('a chain of a user, or a link between two users, moves the second pulse', async () => {
  const w = world([R(100, 7), R(105, 12, 103), R(106, 13), R(110, 14, 110)]), a = await w.read(), b = await w.read(), c = await w.read(), d = await w.read();
  assert.strictEqual(b.names, '103/2'); assert.notStrictEqual(b.names, a.names);
  assert.strictEqual(c.names, b.names); assert.strictEqual(d.names, '110/3');
});

test('the database is asked once a second at the most, and at once after a write of the server\'s own', async () => {
  const w = world([R(100, 7), R(101, 8, 101)]);
  await w.read(); await w.read(200); await w.read(300);
  assert.strictEqual(w.asked.length, 1);
  w.p.beat.at = 0;                                           // what the server does after it wrote a chain itself
  const b = await w.read(1);
  assert.strictEqual(w.asked.length, 2); assert.strictEqual(b.names, '101/2');
});

test('several readers at the same moment share one question', async () => {
  const w = world([R(100, 7)]); w.t += 5000;
  const all = await Promise.all([w.p.pulse(), w.p.names(), w.p.pulse(), w.p.names()]);
  assert.strictEqual(w.asked.length, 1); assert.deepStrictEqual(all, ['100.7', '100/1', '100.7', '100/1']);
});

test('while the first pulse moves, the second moves at least once within the ceiling; a still ledger moves nothing', async () => {
  const w = world([R(100, 7), R(101, 8), R(102, 9), R(102, 9), R(103, 10), R(104, 11)], { ceiling: 60000 }), a = await w.read();
  const b = await w.read(30000); assert.strictEqual(b.names, a.names, 'it moved before the ceiling with no chain to move it');
  const c = await w.read(40000); assert.notStrictEqual(c.names, a.names, 'a change made without a chain would be kept for ever');
  const d = await w.read(20000); assert.strictEqual(d.names, c.names, 'it moved though the ledger stood still');
  const e = await w.read(1500); assert.strictEqual(e.names, c.names, 'the ceiling is not counted from the last time it moved');
  const f = await w.read(90000); assert.notStrictEqual(f.names, e.names);
});

test('more new chains than are looked at count as moved, and so does a ledger that lost chains', async () => {
  const w = world([R(100, 7), R(50000, 9), R(49000, 9)], { far: 20000 }), a = await w.read(), b = await w.read(), c = await w.read();
  assert.notStrictEqual(b.names, a.names); assert.notStrictEqual(c.names, b.names);
  assert.strictEqual(w.asked[0][1][2], 20000);
});

test('a type that only says something was seen or run is told to the database, and one more can join them', async () => {
  const w = world([R(100, 7), R(101, 8)]);
  await w.read(); assert.strictEqual(w.p.hush(555), 4); w.p.hush(555); w.p.hush(0); w.p.hush('x');
  await w.read();
  assert.deepStrictEqual(w.asked[1][1][1], [44176, 3459270, 14067, 555]);
  const social = fs.readFileSync(path.join(__dirname, 'social.js'), 'utf8');
  for (const [key, id] of [['seenUser', 44176], ['listedUser', 3459270], ['seenApp', 14067]]) assert.ok(new RegExp('\\b' + key + ': ' + id + '\\b').test(social), key + ' is no longer written with type ' + id + ' (social.js): the second pulse would move with every view');
});

test('a database that does not answer leaves both pulses as they were, and is asked again', async () => {
  const w = world([R(100, 7), new Error('away'), R(101, 8, 101)]), a = await w.read(), b = await w.read(), c = await w.read();
  assert.deepStrictEqual(b, a); assert.strictEqual(c.names, '101/2');
  const off = make({ q: async () => { throw new Error('never asked'); }, on: () => false });
  assert.strictEqual(await off.pulse(), '0'); assert.strictEqual(await off.names(), '0');
});

test('the question counts a chain of a user or between two users, a chain that takes one back, and no chain with a post in it', () => {
  const sql = make.ASK.replace(/\s+/g, ' ');
  // (in a greatest() the database cannot tell how few chains are new, and reads the whole ledger beside them: 22 December 2026)
  assert.ok(sql.includes('c.id > $1::bigint AND c.id > tip.last - $3::bigint') && !/greatest\(/i.test(sql), 'every chain of the ledger is looked at, not the new ones');
  assert.ok(sql.includes('c.post_in IS NULL AND c.post_out IS NULL AND c.type <> ALL($2::bigint[])'), 'a chain with a post in it, or a view, moves the second pulse');
  assert.ok(sql.includes('LEFT JOIN mench.chains v ON v.id = c.voids') && sql.includes('v.post_in IS NULL AND v.post_out IS NULL AND v.type <> ALL($2::bigint[])'), 'a chain that takes back a post\'s link or a view moves the second pulse');
  assert.ok(sql.includes('c.voids IS NULL OR c.user_in IS NOT NULL OR c.user_out IS NOT NULL'), 'a link written again with another number (a list sorted) is not counted');
  assert.ok(/SELECT id FROM mench\.chains ORDER BY id DESC LIMIT 1/.test(sql) && /pg_stat_get_tuples_inserted/.test(sql), 'the first pulse is no longer the newest chain and the rows written');
});

test('the server keeps its names, menus and lists by the second pulse, and a page is told their mark', () => {
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), current = fs.readFileSync(path.join(__dirname, 'page', 'current.js'), 'utf8');
  assert.ok(server.includes("const { beat, pulse, names, hush: namesHush } = require('./pulse')({ q: (sql, args) => q(sql, args), on: () => !!pool });"));
  assert.ok(/async function legend\(\) \{\s+const key = await names\(\);\s+if \(legendMemo\.data && legendMemo\.key === key\) return legendMemo\.data;\s+if \(legendMemo\.busy && legendMemo\.busyKey === key\) return legendMemo\.busy;/.test(server), 'the names and lists are read again with every chain, or by everyone who asks at once');
  assert.ok(/const key = await names\(\);[^\n]*\n  if \(SAYS\.key === key\) return SAYS\.said;/.test(server), 'what the site says in its own words is read again with every chain');
  assert.ok(server.includes("data.mark = crypto.createHash('sha256').update(text).digest('base64url').slice(0, 12);"), 'a reading of the names and lists carries no mark');
  assert.ok(server.includes("if (url === '/api/pulse') return json(res, 200, { v: beat.v, l: pool && state.ledger ? ((await legend().catch(() => null)) || {}).mark || '' : '' });"), 'the pulse no longer repeats the mark');
  assert.ok(current.includes("const named = !!p.l && p.l !== LEDGER.mark;") && current.includes("named || p.l === undefined ? ask('/api/legend?menus=1') : null"), 'an open page reads the names and lists again whenever anything is written');
  // what must not be kept by the second pulse: who may read what
  for (const fn of ['hiddenTypes', 'privateFields', 'gates', 'passHosts']) { const i = server.indexOf('async function ' + fn + '('); assert.ok(i > 0 && /await pulse\(\)/.test(server.slice(i, i + 400)), fn + ' is no longer read with every chain'); }
});

Promise.all(waiting).then(() => console.log('pulse: ' + passed + ' tests passed'));
