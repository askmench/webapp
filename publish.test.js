// Names in a text (publish.js): a reference reads by the name it has today, by the entity it was merged into, or by the last
// name it had when it was removed since. Run: node publish.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { lookup, named } = require('./publish');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
let asked = 0;
const q = async (sql, args) => { asked++; const ids = args[0].map(Number);
  if (/^SELECT id, hashtag/.test(sql)) return ids.filter(id => id === 20).map(id => ({ id, hashtag: 'Welcome' }));
  if (/^SELECT id, handle/.test(sql)) return ids.filter(id => id === 10).map(id => ({ id, handle: 'Ann', name: 'Ann', cover: '' }));
  if (/c\.entity_in AS id, substr/.test(sql)) { assert.ok(/c\.entity_type = 12274 /.test(sql)); return ids.filter(id => id === 11).map(id => ({ id, name: 'BobWas' })); }
  if (/c\.intent_in AS id, substr/.test(sql)) { assert.ok(/c\.entity_type = 12273 /.test(sql)); return ids.filter(id => id === 21).map(id => ({ id, name: 'OldNote' })); }
  return []; };

test('a removed entity or intent says its last name, and one Mench never held stays a number', async () => {
  const text = 'Ask @10, @11 and @12\n#20\n#21\n;@11 a value\nmail a@11.com', names = await lookup(q, [text]), seen = new Set();
  assert.strictEqual(named(text, names, seen), 'Ask @Ann, @BobWas and @12\n#Welcome\n#OldNote\n;@BobWas a value\nmail a@11.com');
  assert.deepStrictEqual([...seen], ['@Ann', '#Welcome'], 'what was removed is not a reference any more');
});
test('a text to edit keeps the id of what was removed, so that saving it makes nothing new', async () => {
  const text = '@11 and #21', { pn, un } = await lookup(q, [text]); assert.strictEqual(named(text, { pn, un }), text);
});
test('what was found to be gone is not looked for again for a while', async () => {
  const before = asked; await lookup(q, ['@11 #21 @12']); assert.strictEqual(asked - before, 2);
});
test('a sign changed on Mench: what was written with the one before goes on meaning what it meant, unless another type wears it now', async () => {
  const { types } = require('./publish'), { MENTIONS, IDEAS, INCLUDES_ANY, MENTION, REPLY } = require('./ids'), row = (kind, id, cover) => ({ kind, id, handle: 'H' + id, name: 'H' + id, cover, bio: '' });
  const t = await types(async (sql, args) => /AS place/.test(sql) ? [] : /AS kind/.test(sql) ? [row(MENTIONS, INCLUDES_ANY, '~@'), row(MENTIONS, MENTION, '@'), row(MENTIONS, 7, '*@'), row(IDEAS, REPLY, '+#'), row(IDEAS, 8, 'far fa-eye')]
    : (assert.ok(/ORDER BY c\.id DESC/.test(sql) && !args[0].includes(8), 'a type that wears a picture is written by no sign'), [{ id: INCLUDES_ANY, cover: '~@' }, { id: INCLUDES_ANY, cover: ';@' }, { id: 7, cover: '~@' }, { id: 7, cover: ';@' }, { id: MENTION, cover: 'far fa-at' }, { id: REPLY, cover: '+@' }, { id: REPLY, cover: 'x#' }]));
  assert.deepStrictEqual([...t.ref['@']].map(([prefix, x]) => [prefix, x.id]), [['~', INCLUDES_ANY], ['', MENTION], ['*', 7], [';', INCLUDES_ANY]]);
  assert.deepStrictEqual([[...t.ref['#']].map(([prefix, x]) => [prefix, x.id]), t.byId.get(INCLUDES_ANY).prefix, t.refIds.length], [[['+', REPLY], ['=', REPLY]], '~', 4], 'and it is written with the sign of today');
});
test('a name nobody goes by today leads to whoever had it last, and a hashtag nobody ever had still makes a new intent', async () => {
  const { parse } = require('./publish'), { MENTIONS, IDEAS, MENTION, NEXT } = require('./ids'), row = (kind, id, cover) => ({ kind, id, handle: 'H' + id, name: 'H' + id, cover, bio: '' }); let looked = 0;
  const world = async (sql, args) => /AS place/.test(sql) ? [] : /AS kind/.test(sql) ? [row(MENTIONS, MENTION, '@'), row(IDEAS, NEXT, '#')] : /AS id, split_part/.test(sql) ? []
    : /AS name FROM mench\.interactions c WHERE/.test(sql) ? (looked++, assert.deepStrictEqual(args[0], ['@teams', '@nobody', '#oldplan', '#newthing']), [{ id: 5, entity_in: 10, name: '@teams' }, { id: 9, entity_in: 12, name: '@teams' }, { id: 7, entity_in: 30, name: '@teams' }, { id: 8, intent_in: 21, name: '#oldplan' }])
    : /FROM mench\.active_entities/.test(sql) && /lower\(handle\)/.test(sql) ? (args[0].includes('ann') ? [{ id: 1, handle: 'Ann', name: 'Ann', cover: '' }] : args[1].map(Number).filter(id => id === 12).map(id => ({ id, handle: 'Projects', name: 'Projects', cover: '' })))
    : /FROM mench\.active_intents/.test(sql) && /lower\(p\.hashtag\)/.test(sql) ? args[1].map(Number).filter(id => id === 21).map(id => ({ id, hashtag: 'NewPlan', creator: 1, title: 'New plan' })) : [];
  const p = await parse(world, 'Ask @Ann\n@Teams 5\n@Nobody\n#OldPlan\n#NewThing');
  assert.deepStrictEqual(p.refs.map(r => [r.sign, r.node ? r.node.handle || r.node.hashtag : null, !!r.creates, r.value]), [['@', 'Ann', false, null], ['@', 'Projects', false, '5'], ['#', 'NewPlan', false, null], ['#', null, true, null]]); assert.deepStrictEqual([p.lost, looked], [['Nobody'], 1]);
});
if (process.env.MENCH_TEST_PG) test('on a Mench: a line whose value changed is one interaction, a line that moved or stayed as before, and one that is gone is taken back', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), run = async (sql, args) => (await pool.query(sql, args)).rows, { writeOne } = require('./publish');
  try {
    await run('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await run(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const E = async (h, id = null, mark = '') => Number((await run(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id), type = async (h, id, kind, mark) => { await E(h, id, mark); await run(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); };
    await type('Mention', 31835, 13550, '@'); await type('LeadsTo', 4228, 4486, '#'); const ann = await E('Ann'), due = await E('Due'), cost = await E('Cost'), tag = await E('Tag'), me = { id: ann, admin: true }, site = { id: ann };
    const made = await writeOne(run, { site, me, text: 'A task\n@Due 2026-12-25\n@Cost 10\n@Tag red\n@Tag blue\n\nWords.' }); assert.strictEqual(made.interactions, 5);
    const links = async () => (await run(`SELECT l.entity_in::int AS e, l.num::int AS n, l.value AS v, (SELECT t.value FROM mench.interactions t WHERE t.id = c.replaces) AS was FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.intent_in = $1 ORDER BY l.num`, [made.id])).map(x => [x.e, x.n, x.v, x.was]);
    // the day changes, the cost is gone, and one tag stands before the other: the words, one new link in place of the old, one taken back, and one that says its new place
    const next = await writeOne(run, { site, me, edit: made.id, text: 'A task\n@Due 2026-12-31\n@Tag blue\n@Tag red\n\nWords.' }); assert.strictEqual(next.interactions, 4);
    assert.deepStrictEqual(await links(), [[due, 1, '2026-12-31', '2026-12-25'], [tag, 2, 'blue', 'blue'], [tag, 3, 'red', null]]); assert.deepStrictEqual(next.added, { entities: [], intents: [] });
    assert.deepStrictEqual((await run('SELECT * FROM mench.compare()')).filter(r => Number(r.held) !== Number(r.same)), []);
  } finally { await run('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
if (process.env.MENCH_TEST_PG) test('on a real database: an intent with a limit is named, and offered while # is typed, to whoever may read it and to nobody else', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), run = async (sql, args) => (await pool.query(sql, args)).rows, pub = require('./publish'), { GRANT, INCLUDES_ANY, MENTION, NEXT } = require('./ids');
  const reads = (me, a) => `(NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = ${a}.id AND x.entity_type = ${INCLUDES_ANY}) OR ${a}.entity_creator = ${me.id} OR EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = ${a}.id AND x.entity_type IN (${GRANT}, ${INCLUDES_ANY}) AND x.entity_in = ${me.id}))`;
  try {
    await run('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await run(fs.readFileSync(path.join(__dirname, 'db', f), 'utf8'));
    const E = async (h, id = null, mark = '') => Number((await run(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id), type = async (h, id, kind, mark) => { await E(h, id, mark); await run(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); };
    await type('Mention', MENTION, 13550, '@'); await type('IncludesAny', INCLUDES_ANY, 13550, ';@'); await type('AdminEntity', GRANT, 13550, '_@'); await type('LeadsTo', NEXT, 4486, '#'); pub.limitWith({ limits: [INCLUDES_ANY], reads });
    const [ben, ana, cy] = [await E('Ben'), await E('Ana'), await E('Cy')].map(id => ({ id })), write = (me, text) => pub.writeOne(run, { site: { id: ben.id }, me, text });
    await E('Crew'); await write(ben, 'Kitchen for everyone'); const shut = await write(ben, `Kitchen of the crew\n;@Crew\n_@Ana`), later = await write(ben, 'Kitchen plans of the crew\n;@Crew\n_@Ana'); assert.match(shut.hashtag, /^S[0-9a-f]{14}$/);
    for (const [text, sent] of [['For a few\n;@Crew', 'sent'], ['For a few\n@Crew', 'not written']]) assert.strictEqual(await pub.publish(pool, run, { site: { id: ben.id }, me: ben, text, language: 'en', closed: true }).then(() => 'sent', e => (e instanceof pub.Say ? 'not written' : e.message)), sent, 'a message that names nobody it is kept to is not written');
    const list = async (me, word) => (await pub.suggest(run, '#', word, me, { reads: me ? reads(me, 'p') : reads({ id: 0 }, 'p'), names: [GRANT, INCLUDES_ANY] })).map(x => x.title);
    assert.deepStrictEqual([await list(ana, 'kitchen'), await list(ben, 'kitchen'), await list(cy, 'kitchen'), await list(null, 'kitchen')], [['Kitchen for everyone', 'Kitchen plans of the crew', 'Kitchen of the crew'], ['Kitchen for everyone', 'Kitchen plans of the crew', 'Kitchen of the crew'], ['Kitchen for everyone'], ['Kitchen for everyone']], 'by its words: the open one first, then those that are theirs to read, the newest first');
    assert.deepStrictEqual([await list(ana, shut.hashtag), await list(cy, shut.hashtag)], [['Kitchen of the crew'], []], 'and by its hashtag');
    const title = async me => (await run(`SELECT ${pub.TITLE('p.body', me)} AS title FROM mench.active_intents p WHERE p.id = $1`, [later.id]))[0].title; assert.deepStrictEqual([await title(ana), await title(ben), await title(cy), await title()], ['Kitchen plans of the crew', 'Kitchen plans of the crew', null, null]);
  } finally { pub.limitWith(null); await run('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('publish: ' + passed + ' tests passed'); })();
