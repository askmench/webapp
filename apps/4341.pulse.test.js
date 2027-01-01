// Mench's pulse (apps/4341.pulse.js): when it moves, how seldom the database is asked, and what of the new interactions is told to
// what the server remembers (memory.js), and to what it counts for its members (apps/7950527.js). Run: node apps/4341.pulse.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG what the new interactions name is asked of a real database; it is emptied.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./4341.pulse');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
// a stand-in for the database and the clock: each reading answers the next row of `rows` (the last one again once they ran out)
const world = (rows, opt = {}) => { const w = { asked: [], told: [], t: 1e6, i: 0 };
  w.p = make({ q: async (sql, args) => { w.asked.push([sql, JSON.parse(JSON.stringify(args))]); const r = rows[Math.min(w.i++, rows.length - 1)]; if (r instanceof Error) throw r; return [r]; }, changed: c => w.told.push(c), now: () => w.t, ...opt });
  w.read = async (ms = 1500) => { w.t += ms; return w.p.pulse(); };
  return w; };
const R = (last, moved = last, about = null, names = null) => ({ last: String(last), moved: moved === null ? null : String(moved), about, names });

test('it says which interaction was the newest, and tells nothing at the first reading', async () => {
  const w = world([R(100, null)]); assert.strictEqual(await w.read(), '100'); assert.deepStrictEqual(w.told, []); assert.deepStrictEqual(w.asked[0][1], ['9223372036854775807', [44176, 3459270, 14067]]);
});
test('an intent or a reply moves it, a view does not, and neither tells anything', async () => {
  const w = world([R(100), R(105, 103), R(109, null), R(110, 110)]); await w.read(); assert.strictEqual(await w.read(), '103'); assert.strictEqual(await w.read(), '103', 'a view moved it'); assert.strictEqual(await w.read(), '110');
  assert.deepStrictEqual(w.told, []); assert.strictEqual(w.asked[2][1][0], '105', 'the new interactions are not those written since the reading before'); assert.ok(make.ASK.includes('c.entity_type <> 1309378'), 'View Intent is not left out');
});
test('an entity written, a link between two made, and one taken back are told', async () => {
  const w = world([R(100), R(110, 110, [[5, null, '@tasks', 5, null], [900, 5, null, null, null], [null, null, null, 900, 7]])]); await w.read(); await w.read();
  assert.deepStrictEqual(w.told, [[[5, null, '@tasks'], [5, null, null], [900, 5, null], [900, 7, null]]]);
});
test('more new interactions than are looked at, or told one by one, and a Mench that lost interactions, say that everything may have changed', async () => {
  const w = world([R(100), R(50000), R(49000), R(49001, 49001, Array.from({ length: 4001 }, () => [5, null, '@x', null, null]))]); for (let i = 0; i < 4; i++) await w.read(); assert.deepStrictEqual(w.told, [null, null, null]);
});
test('whom and what the new interactions name is told as numbers; where there are more than are looked at, it may be anybody and anything', async () => {
  const told = [], w = world([R(100, 100, null, ['7']), R(101, 101, null, ['7', 9]), R(102), R(50000), R(49000)], { touched: ids => told.push(ids) }); for (let i = 0; i < 5; i++) await w.read();
  assert.deepStrictEqual(told, [[7, 9], null, null], 'the first reading tells of nothing new');
});
test('the database is asked once a second at the most, at once after a write of the server\'s own, and once for several readers', async () => {
  const w = world([R(100), R(101)]); await w.read(); await w.read(200); await w.read(300); assert.strictEqual(w.asked.length, 1);
  w.p.beat.at = 0; await Promise.all([w.read(1), w.p.pulse(), w.p.pulse()]); assert.strictEqual(w.asked.length, 2);
});
test('whoever comes after a write waits for a reading that was begun after it', async () => {
  let go; const rows = [R(100), R(101), R(102)], asked = []; let i = 0; const p = make({ q: async () => { const r = rows[Math.min(i++, 2)]; asked.push(r.last); if (r.last === '101') await new Promise(f => { go = f; }); return [r]; }, now: () => t }); let t = 1e6;
  await p.pulse(); t += 2000; const first = p.pulse(); p.beat.at = 0; const later = [p.pulse(), p.told(true), p.pulse()], joined = p.told(); await new Promise(f => setImmediate(f)); go();
  assert.strictEqual(await first, '101'); assert.strictEqual(await joined, '101', 'what others write is waited for no longer than that'); assert.deepStrictEqual(await Promise.all(later), ['102', '102', '102']); assert.deepStrictEqual(asked, ['100', '101', '102'], 'one reading for all of them');
});
test('a copy asks once a second what other servers wrote, five times a second at the most what this one did, however much that is, and at once after a write of its own work', async () => {
  const w = world([R(100), R(101), R(102)]), n = () => w.asked.length; await w.p.told(); assert.strictEqual(n(), 1); w.t += 900; await w.p.told(); assert.strictEqual(n(), 1); w.t += 100; await w.p.told(); assert.strictEqual(n(), 2);
  w.t += 100; w.p.beat.at = 0; await w.p.told(); assert.strictEqual(n(), 2); await w.p.told(true); assert.strictEqual(n(), 3); w.t += 200; w.p.beat.at = 0; await w.p.told(); assert.strictEqual(n(), 4);
});
test('a type that only says something was seen is told to the database', async () => {
  const w = world([R(100)]); await w.read(); assert.deepStrictEqual(w.asked[0][1][1], [44176, 3459270, 14067]);
  const social = fs.readFileSync(path.join(__dirname, '3453406.js'), 'utf8');
  for (const [key, name] of [['seenEntity', 'SEEN_ENTITY'], ['listedEntity', 'LISTED_ENTITY'], ['seenApp', 'SEEN_APP']]) assert.ok(social.includes(key + ': ID.' + name), key + ' is no longer written with the type ' + name);
});
test('a database that does not answer leaves it as it was, and is asked again; before there is one it is not asked', async () => {
  const w = world([R(100), new Error('away'), R(101)]); await w.read(); assert.strictEqual(await w.read(), '100'); assert.strictEqual(await w.read(), '101');
  const off = world([R(1)], { on: () => false }); assert.strictEqual(await off.read(), '0'); assert.strictEqual(off.asked.length, 0);
});
test('something that is renamed while a list is being made is asked about beside the memory, which waits for the pulse: were it asked there, both would wait for good, and every page with them', async () => {
  const memory = require('../memory'), refs = require('./31912.refnames'); let last = 10, renamed = [], kept; const soon = n => new Promise(r => setTimeout(r, n));
  const q = async sql => { await soon(2); return /AS renamed/.test(sql) ? [{ last, moved: last, about: [[5, null, '@new', null, null]], renamed, names: [5], wrote: [1] }] : [{ id: 1 }]; }, p = make({ q, naming: (names, ask) => refs({ q: kept.asks }).naming(names, ask), touched: (a, b) => kept.touched(a, b), changed: x => kept.changed(x) });
  kept = memory({ q, told: () => { p.beat.at = 0; return p.told(true); } }); const list = () => kept.made('a list', async () => { await soon(5); return (await require('../interactions').entities(kept.asks, { id: 3 }, 'u.id')).length; }), answers = x => Promise.race([x, soon(3000).then(() => 'waits for good')]);
  assert.strictEqual(await answers(list()), 1); last = 11; renamed = ['@new']; kept.forget('a list'); assert.strictEqual(await answers(list()), 1); assert.strictEqual(await answers(kept.made('another', async () => 2)), 2);
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8').includes('naming: (names, ask) => refs.naming(names, ask)'), 'and so the server has it');
});
test('a server begins to listen before it reads or writes anything at its start: what it writes itself is told as well', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), start = src.slice(src.indexOf('async function start() {')), at = start.indexOf('await pulse();');
  assert.ok(at > 0 && ['await keys();', 'await engine.start(', 'await registry.write(', 'await seedWords()'].every(x => start.indexOf(x) > at));
});
// what the new interactions name, on a real database: who wrote one, who is named in one, whose intent it is about, and the same of what one takes back
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, { ENTITY, FOLLOW, INCLUDE, INTENT, MENTION, REPLY, SAVE, SEEN_INTENT, REMOVAL } = require('../ids');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    for (const [type, under] of [[SAVE, 13550], [MENTION, 13550], [FOLLOW, 32292], [REPLY, 4486], [SEEN_INTENT, 31777]]) { await q(`SELECT mench.append($1, $1, $1, p_value => $2, p_id => $3)`, [ENTITY, '@T' + type + '\nx\nA type', type]); await q(`SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_id => $5)`, [ENTITY, INCLUDE, under, type, type + 100]); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    const by = async (who, type, o = {}, on = home) => Number((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_replaces => $9) AS id`, [on, who, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null]))[0].id);
    let home = ENTITY, t = 1e6, told = [], all = [], by$ = [], looked = []; home = await by(ENTITY, ENTITY, { v: '@Site\nx\nSite' });
    const ann = await by(home, ENTITY, { v: '@Ann\nx\nAnn' }), bob = await by(home, ENTITY, { v: '@Bob\nx\nBob' }), cy = await by(home, ENTITY, { v: '@Cy\nx\nCy' }), name = new Map([[ann, 'ann'], [bob, 'bob'], [cy, 'cy']]);
    const p = make({ q, saw: ids => looked.push(...ids), touched: (names, wrote) => { all = names; by$ = wrote; told.push(...[ann, bob].filter(id => names.includes(id) || wrote.includes(id)).map(id => name.get(id))); }, now: () => t }), after = async doing => { await p.pulse(); told = []; const made = await doing(); t += 2000; await p.pulse(); return [made, told.sort().join(' ')]; };
    let r = await after(() => by(cy, INTENT, { v: '#Cys\nBy somebody nobody watches' })); assert.strictEqual(r[1], ''); r = await after(() => by(ann, INTENT, { v: '#Anns\nHers' })); assert.strictEqual(r[1], 'ann'); const hers = r[0]; assert.deepStrictEqual([all, by$], [[hers], [ann]], 'the intent itself is named, and who wrote it is said by itself');
    r = await after(() => by(cy, SAVE, { ui: cy, pi: hers })); assert.deepStrictEqual([r[1], [...all].sort((a, b) => a - b), [...by$].sort((a, b) => a - b)], ['ann', [cy, hers].sort((a, b) => a - b), [ann, cy].sort((a, b) => a - b)], 'an intent of hers was saved'); r = await after(() => by(cy, REMOVAL, { replaces: r[0] })); assert.strictEqual(r[1], 'ann', 'and is no more');
    r = await after(() => by(cy, FOLLOW, { ui: bob, uo: cy })); assert.strictEqual(r[1], 'bob', 'somebody follows him'); r = await after(() => by(cy, SEEN_INTENT, { ui: cy, pi: hers })); assert.strictEqual(r[1], '', 'a view is nobody\'s doing'); assert.deepStrictEqual(looked, [cy], 'and is told by itself');
    r = await after(async () => { const reply = await by(bob, INTENT, { v: '#Bobs\nA reply' }); return by(bob, REPLY, { pi: reply, po: hers }); }); assert.strictEqual(r[1], 'ann bob', 'he answers her');
    r = await after(async () => { const named = await by(cy, INTENT, { v: '#Names\nAsk her' }); return by(cy, MENTION, { ui: ann, pi: named }); }); assert.strictEqual(r[1], 'ann', 'she is named');
    // an import: what one member says of entities, more than a hundred things in a row, is told by what it names, and is nothing of theirs. An intent among it is, and so is what somebody else wrote meanwhile
    const places = async (from, n) => { const ids = []; for (let i = from; i < from + n; i++) ids.push(await by(ann, ENTITY, { v: '@P' + i + '\nx\nP' })); return ids; };
    r = await after(() => places(0, 100)); assert.deepStrictEqual(by$, [ann], 'a hundred are still hers'); r = await after(() => places(100, 101)); assert.deepStrictEqual([[...all].sort((a, b) => a - b), by$], [r[0], []], 'an import');
    r = await after(async () => { await places(300, 101); return by(bob, FOLLOW, { ui: cy, uo: bob }); }); assert.deepStrictEqual(by$, [bob], 'somebody else, meanwhile'); r = await after(async () => { await places(500, 101); return by(ann, INTENT, { v: '#Too\nHers too' }); }); assert.deepStrictEqual(by$, [ann], 'an intent of hers among it'); passed++;
  } finally { await pool.end(); }
}
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: what the new interactions name, on a real database\n', e); process.exitCode = 1; });
  console.log('pulse: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)')); })();
