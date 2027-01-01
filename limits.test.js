// What a type of link does to who may read an intent, as Mench says it (limits.js). Run: node limits.test.js      What Mench is: https://mench.com/about
// Without a database: what is read of the three lists, and what stands in for a Mench that says nothing. With a scratch PostgreSQL database named in MENCH_TEST_PG: that the database lets nobody say
// otherwise what a type does while a link of it stands, but what the code lays.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('./ids'), limits = require('./limits'), named = require('./named'), { LIMITS } = limits;
const EIGHT = [ID.INCLUDES_ANY, ID.INCLUDES_ALL, ID.EXCLUDES_ANY, ID.EXCLUDES_ALL, ID.VIEWED_ANY, ID.VIEWED_ALL, ID.UNVIEWED_ANY, ID.UNVIEWED_ALL], sorted = l => [...l].sort((a, b) => a - b);
const every = named({ x: 'AllOfThem' }).x, on = (list, ...types) => types.map(t => (Array.isArray(t) ? { list, type: t[0], value: t[1] } : { list, type: t, value: null }));
const SAID = [...on(ID.ENTITY_FILTERS, ID.INCLUDES_ANY, [ID.INCLUDES_ALL, every], ID.EXCLUDES_ANY, [ID.EXCLUDES_ALL, every]), ...on(ID.INTENT_FILTERS, ID.VIEWED_ANY, [ID.VIEWED_ALL, every], ID.UNVIEWED_ANY, [ID.UNVIEWED_ALL, every]), ...on(ID.EXCLUSIONS, ID.EXCLUDES_ANY, ID.EXCLUDES_ALL, ID.UNVIEWED_ANY, ID.UNVIEWED_ALL)];
let n = 0; const test = async (name, f) => { try { await f(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
(async () => {
  await test('what the lists of Mench say of the eight is what stands in for them', () => {
    assert.deepStrictEqual(sorted(LIMITS), sorted(EIGHT)); const read = limits.read(SAID); assert.deepStrictEqual([...read].sort((a, b) => a[0] - b[0]), [...limits.HELD()].sort((a, b) => a[0] - b[0]));
    assert.deepStrictEqual(EIGHT.map(limits.does), ['entity', 'entity all', 'entity out', 'entity out all', 'intent', 'intent all', 'intent out', 'intent out all']); assert.strictEqual(limits.does(ID.MENTION), '');
    assert.deepStrictEqual([limits.is('l.entity_type', { by: 'entity', out: false, all: true }), limits.is('l.entity_type', { by: 'entity', out: false, all: false }, [7]), limits.is('l.entity_type', { by: 'intent', out: true, all: true })], ['l.entity_type = ' + ID.INCLUDES_ALL, `l.entity_type IN (7, ${ID.INCLUDES_ANY})`, 'l.entity_type = ' + ID.UNVIEWED_ALL]);
  });
  await test('a type that is new on a list closes, lets in or keeps out, in the one list everybody was handed; a Mench that says nothing goes by the eight', () => {
    const held = LIMITS; assert.strictEqual(limits.read([]), null); assert.strictEqual(limits.read(on(ID.EXCLUSIONS, 9)), null, 'one that keeps out and closes nothing says nothing');
    const more = [...SAID, ...on(ID.ENTITY_FILTERS, 9, [10, every]), ...on(ID.EXCLUSIONS, 9)]; assert.deepStrictEqual(limits.use(limits.read(more)), { closes: 10, out: 5, all: 5 });
    assert.ok(held === limits.LIMITS && held.includes(9) && held.includes(10)); assert.deepStrictEqual([limits.does(9), limits.does('10'), limits.is('x', { by: 'entity', out: true, all: false })], ['entity out', 'entity all', `x IN (${ID.EXCLUDES_ANY}, 9)`]);
    limits.use(limits.HELD()); assert.deepStrictEqual(sorted(held), sorted(EIGHT)); limits.use(new Map()); assert.strictEqual(limits.is('x', { all: true }), 'x IN (0)', 'none is no link, and no fault in a question'); limits.use(limits.HELD());
  });
  await test('they are asked of Mench in one question', async () => {
    const asked = [], q = async (sql, args) => { asked.push([sql, args]); return SAID; }; assert.deepStrictEqual(await limits.look(q), { closes: 8, out: 4, all: 4 });
    assert.strictEqual(asked.length, 1); assert.match(asked[0][0], /FROM mench\.active_links l WHERE l\.entity_in = ANY\(\$1::bigint\[\]\) AND l\.entity_type = 4230 AND l\.entity_out IS NOT NULL AND l\.intent_in IS NULL AND l\.intent_out IS NULL/); assert.deepStrictEqual(asked[0][1], [[ID.ENTITY_FILTERS, ID.INTENT_FILTERS, ID.EXCLUSIONS, ID.INTENT_FORMS]]);
    assert.deepStrictEqual(limits.viewed(), [ID.SEEN_INTENT, ID.WENT, ID.CHOOSE, ID.SKIP, ID.START], 'what means that somebody viewed an intent, where Mench says nothing of it');
    await limits.look(async () => [...SAID, ...on(ID.INTENT_FORMS, ID.WENT, 77)]); assert.deepStrictEqual([limits.viewed(), sorted(LIMITS)], [[ID.SEEN_INTENT, ID.WENT, 77], sorted(EIGHT)], 'and where it does'); await limits.look(q); assert.strictEqual(limits.viewed().length, 5);
  });
  await test('whom an intent is for, and whom it leaves out', async () => {
    const rows = [[1, ID.INCLUDES_ANY, 5], [1, ID.INCLUDES_ALL, 6], [1, ID.EXCLUDES_ANY, 7], [2, ID.EXCLUDES_ALL, 8]].map(([intent_in, type, entity_in]) => ({ intent_in: String(intent_in), type: String(type), entity_in: String(entity_in) })), asked = [], q = async (sql, args) => { asked.push([sql.includes(`'{${[ID.INCLUDES_ANY, ID.INCLUDES_ALL, ID.EXCLUDES_ANY, ID.EXCLUDES_ALL]}}'`), args]); return rows; };
    const { kept, not } = await limits.whom(q, [1, 2, 3]); assert.deepStrictEqual([[...kept], [...not]], [[[1, [5, 6]]], [[1, [7]], [2, [8]]]]); assert.deepStrictEqual(asked, [[true, [[1, 2, 3]]]]);
    assert.deepStrictEqual((await limits.whom(async () => assert.fail('nothing is asked of none'), [])).kept.size, 0); assert.deepStrictEqual(limits.lets(), [ID.INCLUDES_ANY, ID.INCLUDES_ALL]);
  });
  await test('the lock on the page has a sentence for each thing a type can do', () => {
    const src = fs.readFileSync(path.join(__dirname, 'page/intents.js'), 'utf8'), say = src.slice(src.indexOf('const say = {'), src.indexOf("return say[(LEGEND.limits")); assert.deepStrictEqual([...say.matchAll(/(?:[{,]\s*)(?:'([a-z ]+)'|([a-z]+)): Tx\(/g)].map(m => m[1] || m[2]).sort(), EIGHT.map(limits.does).sort());
  });
  await test('who may read is asked of what a type does, and of no type by its number', () => {
    const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), at = src.indexOf('const LEFT_OUT ='), rule = src.slice(at, src.indexOf('const READABLE =', at)); assert.ok(rule.length > 500 && !/ID\.|NAMED/.test(rule), 'LEFT_OUT, NOT_YET and GRANTED');
    const sql = fs.readFileSync(path.join(__dirname, 'db/schema.sql'), 'utf8'); assert.strictEqual(sql.split(`(${[ID.ENTITY_FILTERS, ID.INTENT_FILTERS, ID.EXCLUSIONS].join(', ')})`).length, 3, 'the lists the database keeps');
  });
  const url = process.env.MENCH_TEST_PG; if (url) await test('what a type does is not said otherwise while a link of it stands, whoever says it, but by what the code lays', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 1 }), q = async (sql, args) => (await pool.query(sql, args)).rows, S = ID.ENTITY, N = Number;
    try {
      await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
      const add = async (type, o = {}) => N((await q('SELECT mench.append($1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_num => $6, p_value => $7, p_replaces => $8, p_id => $9) AS id', [S, type, o.a ?? null, o.b ?? null, o.c ?? null, o.num ?? null, o.v ?? null, o.was ?? null, o.id ?? null]))[0].id), entity = (id, h) => add(ID.ENTITY, { id, v: '@' + h + '\n\n' + h });
      const no = async (type, o) => { const [{ n }] = await q('SELECT count(*) AS n FROM mench.interactions'); await assert.rejects(add(type, o), e => e.code === 'MT005'); assert.deepStrictEqual(await q('SELECT count(*) AS n FROM mench.interactions'), [{ n }]); };
      for (const [id, h] of [[ID.ENTITY_FILTERS, 'EntityFilters2'], [ID.INTENT_FILTERS, 'IntentFilters'], [ID.EXCLUSIONS, 'ListExclusions'], [ID.INCLUDES_ALL, 'IncludesAll'], [ID.EXCLUDES_ANY, 'ExcludesAny'], [ID.MENTION, 'Mention']]) await entity(id, h); const group = await entity(null, 'Group'), word = await entity(null, 'AllOfThem');
      for (const t of [ID.INCLUDES_ALL, ID.EXCLUDES_ANY, ID.MENTION]) await add(ID.INCLUDE, { a: ID.MENTIONS, b: t });
      // while no link of a type stands, what it does is said as anybody likes
      const p = await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.INCLUDES_ALL }), out = await add(ID.INCLUDE, { a: ID.EXCLUSIONS, b: ID.EXCLUDES_ANY }); await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.EXCLUDES_ANY }); const now = await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.INCLUDES_ALL, v: '@' + word, was: p });
      const intent = await add(ID.INTENT, { v: '#Kept\nkept' }), link = await add(ID.INCLUDES_ALL, { a: group, c: intent }); await add(ID.EXCLUDES_ANY, { a: group, c: intent });
      // and from its first link on it stays: not taken off, not put on another, not said to ask for less, nor through another change of the same link
      await no(ID.REMOVAL, { was: now }); await no(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.INCLUDES_ALL, was: now }); await no(ID.INCLUDE, { a: ID.EXCLUSIONS, b: ID.INCLUDES_ALL }); await no(ID.REMOVAL, { was: out }); await no(ID.INCLUDE, { a: group, b: ID.INCLUDES_ALL, was: now }); await add(ID.MENTION, { a: group, c: intent }); await no(ID.INCLUDE, { a: ID.INTENT_FILTERS, b: ID.MENTION });
      // its place among the others says nothing of that, and an entity that is no type may stand there
      const third = await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.INCLUDES_ALL, v: '@' + word, num: 3, was: now }); await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: group });
      // the code may (registry.js), and so may anybody once the last link of it is taken back
      await q('BEGIN'); await q(`SET LOCAL mench.lays = 'on'`); const laid = await add(ID.INCLUDE, { a: ID.ENTITY_FILTERS, b: ID.INCLUDES_ALL, was: third }); await q('COMMIT'); await no(ID.REMOVAL, { was: laid }); await add(ID.REMOVAL, { was: link }); await add(ID.REMOVAL, { was: laid });
    } finally { await pool.end(); }
  });
  console.log('limits: ' + n + ' tests passed' + (url ? '' : ' (without a database)'));
})();
