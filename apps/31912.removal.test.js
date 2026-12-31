// Deleting an entity or an intent opens nothing (apps/31912.js, publish.js, readers.js): what was closed to it stays closed, through every change of its words, until
// whoever wrote it says who reads it. On a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/31912.removal.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ID = require('../ids'), pub = require('../publish'), born = require('../born'), N = Number;
const { ENTITY, INTENT, INCLUDE, INCLUDES_ANY, VIEWED_ANY, MENTION, NEXT, MENTIONS, IDEAS } = ID, LIMITS = [INCLUDES_ANY, VIEWED_ANY];
const OPEN = 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($L))';

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); if (born.forget) born.forget();
    const add = async (by, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_id => $8) AS id`, [by, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.id ?? null]))[0].id);
    const entity = (h, id, mark = '') => add(ENTITY, ENTITY, { v: '@' + h + '\n' + mark + '\n' + h, id }), type = async (h, id, kind, mark) => { await entity(h, id, mark); await add(ENTITY, INCLUDE, { ui: kind, uo: id }); };
    await type('Mention', MENTION, MENTIONS, '@'); await type('IncludesAny', INCLUDES_ANY, MENTIONS, ';@'); await type('LeadsTo', NEXT, IDEAS, '#'); await type('ViewedAny', VIEWED_ANY, IDEAS, ';#');
    const boss = await entity('Boss'), ann = await entity('Ann'), bob = await entity('Bob'), team = await entity('Team'), me = { id: ann, handle: 'Ann' }, admin = { id: boss, handle: 'Boss', admin: true }, site = { id: ENTITY };
    pub.limitWith({ limits: LIMITS }); await pub.types(q, true).catch(() => {});
    const manage = require('./31912')({ pool, q, pub, limits: LIMITS, under: async () => [], legend: async () => ({}), freeHandle: async () => 'x' });
    const readers = require('../readers')({ q, pub, LIMITS, OPEN, GRANTED: () => 'false', realPeople: async () => ({ human: new Set() }) });
    const write = (text, who = me, edit) => pub.publish(pool, q, { site, me: who, text, edit }), open = async id => (await q(`SELECT ${OPEN.replace('$L', '$2')} AS open FROM mench.active_intents p WHERE p.id = $1`, [id, LIMITS]))[0].open, words = async id => (await q(`SELECT body FROM mench.active_intents WHERE id = $1`, [id]))[0].body;
    const same = async () => assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), [], 'the caches are what the interactions say');

    /* ---- a message to somebody, and the work of a space: who it was for is deleted ---- */
    const message = (await write('A word between us\n;@Bob')).id, work = (await write('What to clean\n;@Team\n;@Bob')).id, said = (await write('Thanks to @Bob')).id;
    const about = await manage.removalOf(admin, 'entity', '@Bob'); assert.deepStrictEqual([about.may, about.links, about.closed], [true, 1, 2], 'the window says how many stay closed, and does not count them as taken back');
    await manage.removeEntity(site, admin, bob, { confirm: '@Bob' }); assert.deepStrictEqual([await open(message), await open(work), await open(said)], [false, false, true]);
    assert.strictEqual((await q(`SELECT 1 FROM mench.active_entities WHERE id = $1`, [bob])).length, 0); assert.strictEqual((await q(`SELECT 1 FROM mench.active_links WHERE entity_in = $1 AND entity_type = $2`, [bob, MENTION])).length, 0); await same();

    /* ---- its words are changed: by whoever wrote it, by the site itself, by a program that leaves out who reads it ---- */
    assert.strictEqual(await words(message), 'A word between us\n;@' + bob); const seen = await pub.preview(q, 'A word between us, again\n;@' + bob, me, message);
    assert.deepStrictEqual([seen.limited, seen.removes.length, seen.problems.length], [true, 0, 1]); assert.match(seen.problems[0], /is gone/);
    await write('A word between us, again\n;@' + bob, me, message); assert.strictEqual(await open(message), false, 'it stays closed'); assert.strictEqual(await words(message), 'A word between us, again\n;@' + bob);
    assert.deepStrictEqual(await readers.still(message, 'Only the words'), [';@' + bob], 'who it was for is said by number'); assert.deepStrictEqual(await readers.still(message, 'The words\n;@' + bob), [], 'and not twice');
    await write('What to clean, all of it #Kettle\n;@Team\n;@' + bob, me, work); assert.strictEqual(await open(work), false);
    const inner = async tag => (await q(`SELECT id FROM mench.active_intents WHERE hashtag = $1`, [tag]))[0].id;
    pub.editWith({ within: readers.within }); await write('A word between us, with #SomethingNew\n;@' + bob, me, message); assert.strictEqual(await open(await inner('SomethingNew')), false, 'what is begun inside it is no more open than it is'); assert.strictEqual(await open(message), false); await same();

    /* ---- a copy of it, or a version brought back, would be open: it is not taken ---- */
    await assert.rejects(write('A copy of it\n;@' + bob), e => e instanceof pub.Say && /is gone/.test(e.message)); const moved = (await write('For the team\n;@Team')).id;
    await assert.rejects(write('For somebody who left\n;@' + bob, me, moved), e => e instanceof pub.Say && /is gone/.test(e.message)); assert.strictEqual(await open(moved), false);

    /* ---- whoever wrote it says who reads it: somebody else, or everybody ---- */
    await write('A word between us\n;@Team', me, message); assert.strictEqual(await open(message), false); assert.deepStrictEqual((await q(`SELECT entity_in::int AS e FROM mench.active_links WHERE intent_in = $1 AND entity_type = $2`, [message, INCLUDES_ANY])).map(r => r.e), [team]);
    await write('What to clean, for everybody', me, work); assert.strictEqual(await open(work), true); await same();

    /* ---- one for whoever saw another intent, which is deleted ---- */
    const first = await write('First this'), then = (await write('Then this\n;#' + first.hashtag)).id; assert.strictEqual(await open(then), false);
    assert.deepStrictEqual([(await manage.removalOf(me, 'intent', first.hashtag)).closed], [1]); await manage.removeIntent(site, me, first.id, { confirm: '#' + first.hashtag }); assert.strictEqual(await open(then), false);
    await write('Then this, still\n;#' + first.id, me, then); assert.strictEqual(await open(then), false); await same();
    // an intent goes with what says who reads it
    await manage.removeIntent(site, me, then, { confirm: '#' + (await q(`SELECT hashtag FROM mench.active_intents WHERE id = $1`, [then]))[0].hashtag }); assert.strictEqual((await q(`SELECT 1 FROM mench.active_links WHERE intent_in = $1`, [then])).length, 0); await same();
    /* ---- what a deletion opened before it left such a link standing is found ---- */
    const cat = await entity('Cat'), letter = await write('To the cat\n;@Cat'), plain = await write('About @Cat, for everybody'); assert.deepStrictEqual(await readers.opened(), []);
    for (const l of await q(`SELECT id FROM mench.active_links WHERE entity_in = $1`, [cat])) await q(`SELECT mench.append(12274, $1, ${ID.REMOVAL}, p_replaces => $2)`, [boss, l.id]); assert.deepStrictEqual(await readers.opened(), [], 'whoever it was for is there still, so somebody meant it');
    await q(`SELECT mench.append(12274, $1, ${ID.REMOVAL}, p_replaces => $2)`, [boss, cat]); assert.deepStrictEqual([await open(letter.id), await open(plain.id)], [true, true]); assert.deepStrictEqual(await readers.opened(), [letter.hashtag]);
    console.log('manage.removal: all passed');
  } finally { pub.editWith({ within: null }); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
if (process.env.MENCH_TEST_PG) whole(process.env.MENCH_TEST_PG).catch(e => { console.error(e && e.stack || e); process.exit(1); }); else console.log('manage.removal: not run (MENCH_TEST_PG names no database)');
