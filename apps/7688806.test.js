// apps/7688806.js: which links are taken back before a merge, where a merged entity's id leads, and (with a scratch PostgreSQL
// database named in MENCH_TEST_PG, e.g. "postgres:///mench_merge") a whole merge through the real write path.
'use strict';
const assert = require('assert');
const make = require('./7688806');
const { plan, mergedInto, codeNames } = make;
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const L = (id, type, creator, entity_in, entity_out, intent_in = null, intent_out = null, value = null) => ({ id, type, creator, entity_in, entity_out, intent_in, intent_out, value });

t('a link between the two is taken back; one the kept entity has already is not doubled', () => {
  const A = 11, B = 10;
  const aLinks = [L(20, 5, 3, 9, A), L(22, 6, 13, A, 13), L(23, 6, A, 13, A), L(30, 6, B, A, B), L(31, 5, 3, A, 40, null, null, 'her dog')];
  const bLinks = [L(19, 5, 3, 9, B), L(30, 6, B, A, B), L(21, 6, 12, B, 12)];
  const p = plan(A, B, aLinks, bLinks);
  assert.deepStrictEqual(p.between, [30], 'B followed A: it would be B following itself');
  assert.deepStrictEqual(p.twice, [20], 'both under @Guests: once is enough');
  assert.deepStrictEqual(p.replaces, [30, 20]);
});
t('as many copies as the one that had most; views are never taken back', () => {
  const A = 2, B = 1, VIEW = 70;
  const aLinks = [L(5, 4, 9, A, null, 100), L(6, 4, 9, A, null, 100), L(7, 4, 9, A, null, 100), L(8, VIEW, 9, A, null, 100), L(9, 3, 9, 50, A, null, null, 'x')];
  const bLinks = [L(1, 4, 9, B, null, 100), L(2, 4, 9, B, null, 100), L(3, VIEW, 9, B, null, 100), L(4, 3, 9, 50, B, null, null, 'y')];
  const p = plan(A, B, aLinks, bLinks, new Set([VIEW]));
  assert.deepStrictEqual(p.twice, [7, 6], 'three against two: two of the merged entity\'s go, the newest first');
  assert.deepStrictEqual(p.between, []);
  assert.ok(!p.replaces.includes(8), 'a view stays');
  assert.ok(!p.replaces.includes(9), 'a different value is a different link');
});
t('the writer counts: the same link written by the merged entity and by the kept one is one', () => {
  const A = 2, B = 1;
  const p = plan(A, B, [L(5, 6, A, 30, A)], [L(4, 6, B, 30, B)]);
  assert.deepStrictEqual(p.twice, [5]);
});
t('the code\'s own names: an entity born with one is not merged away', () => {
  const names = codeNames();
  assert.ok(names.has('websitelogo') && names.has('saysoftwo') && names.has('superpowerofideation'));
  assert.ok(!names.has('sab7f4ca996a32a'));
});

const waits = [(async () => {
  // where an id leads: followed to the live entity, two merges on
  const interactions = [{ id: 100, into: 101 }, { id: 101, into: 102 }], live = new Set([102, 7]);
  const q = async (sql, args) => {
    if (/FROM mench\.interactions c JOIN mench\.interactions c2/.test(sql)) return interactions.filter(c => args[0].includes(c.id)).map(c => ({ id: c.id, into: c.into }));
    if (/SELECT id FROM mench\.active_entities/.test(sql)) return args[0].filter(id => live.has(id)).map(id => ({ id }));
    throw new Error(sql);
  };
  const into = await mergedInto(q, [100, 101, 55]);
  assert.deepStrictEqual([...into], [[100, 102], [101, 102]]);
  n++;
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('merge: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for the whole merge)')); });

// A whole merge on a scratch database: db/schema.sql, a few entities, intents and links, then apps/7688806.js as the server runs it.
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path');
  const pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const N = Number, ENTITY = 12274, INTENT = 12273, REMOVAL = 44395, INCLUDE = 4230;
    const add = async (creator, type, o = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8, p_num => $9) AS id`,
      [creator, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.num ?? null]))[0].id);
    const entity = (h, by = ENTITY) => add(by, ENTITY, { v: '@' + h + '\nx\n' + h + '\nabout ' + h });
    const typed = async (h, kind) => { const id = await entity(h); await add(ENTITY, INCLUDE, { ui: kind, uo: id }); return id; };      // a type of link: an entity under one of the four kinds
    const FOLLOWS = 32292, MENTION = await typed('Mention', 13550), FOLLOW = await typed('Follow', FOLLOWS), VIEW = await typed('ViewUser', 31777);
    const Guests = await entity('Guests'), ana = await entity('ana'), anna = await add(ENTITY, ENTITY, { v: '@anna\n🌷\nAnna\n' }), bo = await entity('bo'), cy = await entity('cy'), boss = await entity('boss');
    const dog = await add(anna, ENTITY, { v: '@annasdog\nD\nDog\n' });
    const born = require('../born'); born.forget();
    const review = await add(anna, INTENT, { v: '#AnnaReview\nLoved it' });
    const intent = await add(bo, INTENT, { v: '#BoNote\nWelcome @' + anna });
    await add(bo, MENTION, { pi: intent, ui: anna, num: 0 });
    await add(ENTITY, INCLUDE, { ui: Guests, uo: ana, num: 1 }); await add(ENTITY, INCLUDE, { ui: Guests, uo: anna, num: 2 });
    await add(bo, FOLLOW, { ui: ana, uo: bo }); await add(cy, FOLLOW, { ui: anna, uo: cy }); await add(ana, FOLLOW, { ui: anna, uo: ana });
    await add(cy, VIEW, { ui: anna, uo: cy }); await add(cy, VIEW, { ui: ana, uo: cy });
    await add(anna, INCLUDE, { ui: anna, uo: dog, v: 'her dog' });
    // what is said of two entities: a rate of @bo and of @cy with @anna, one of @cy with @ana already, and an intent on a list with her
    const Rate = await entity('Rate'), Kept = await entity('Kept'), LIST = 3112531; for (const f of [Rate, Kept]) await add(ENTITY, INCLUDE, { ui: await born.idOf(q, 'SaysOfTwo') || await entity('SaysOfTwo'), uo: f });
    await add(cy, INCLUDE, { ui: Rate, uo: bo, num: anna, v: '30' }); await add(cy, INCLUDE, { ui: Rate, uo: cy, num: anna, v: '20' }); await add(cy, INCLUDE, { ui: Rate, uo: cy, num: ana, v: '25' }); await add(bo, LIST, { ui: bo, uo: Kept, pi: intent, num: anna });
    class Say extends Error {} class Refuse extends Say {}
    const pub = { Say, types: async () => ({ kinds: [{ key: 'views', types: [{ id: VIEW }] }] }) };
    const m = make({ pool, q, pub, Refuse, born, ENTITY, REMOVAL, holdsAll: async id => id === boss, superAdmin: async who => !!who.admin });
    const site = { id: ENTITY }, me = { id: ana, admin: true }, other = { id: bo, admin: true };

    // what the window shows
    const pv = await m.preview(site, other, 'anna', 'ana');
    assert.strictEqual(pv.refused, undefined, pv.refused);
    assert.deepStrictEqual([pv.from.handle, pv.into.handle, pv.from.intents, pv.from.made, pv.between, pv.twice], ['anna', 'ana', 1, 1, 1, 1]);
    assert.strictEqual((await m.preview(site, other, 'anna', '')).into, undefined, 'the window opens with the entity to merge away alone');
    // refused: not an administrator, itself, oneself, into a superpower holder, a type
    await assert.rejects(m.preview(site, { id: bo }, 'anna', 'ana'), e => e instanceof Refuse);
    assert.match((await m.preview(site, other, 'anna', 'anna')).refused, /not merged into itself/);
    assert.match((await m.preview(site, me, 'ana', 'anna')).refused, /You are not merged away/);
    assert.match((await m.preview(site, other, 'anna', 'boss')).refused, /superpower of Ideation/);
    assert.match((await m.preview(site, other, 'boss', 'ana')).refused, /superpower of Ideation/);
    assert.match((await m.preview(site, other, 'Follow', 'ana')).refused, /type of link/);
    await assert.rejects(m.merge(site, other, 'anna', { into: 'ana', confirmed: false }), e => e instanceof Say);

    // the merge, keeping @anna's picture
    const done = await m.merge(site, other, 'anna', { into: 'ana', keep: { cover: 'from' }, confirmed: true });
    assert.deepStrictEqual([done.into, done.intents, done.made, done.between, done.twice], ['ana', 1, 1, 1, 1]);
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.active_entities WHERE id = $1`, [anna]))[0].n * 1, 0, '@anna ended');
    const [k] = await q(`SELECT handle, cover, name, stats FROM mench.active_entities WHERE id = $1`, [ana]);
    assert.deepStrictEqual([k.handle, k.cover, k.name], ['ana', '🌷', 'ana'], 'her picture, his name');
    assert.strictEqual((await q(`SELECT entity_creator AS creator FROM mench.active_intents WHERE id = $1`, [review]))[0].creator * 1, ana, 'her intent is @ana\'s');
    assert.strictEqual((await q(`SELECT entity_creator AS creator FROM mench.active_entities WHERE id = $1`, [dog]))[0].creator * 1, ana, 'the entity she made is @ana\'s');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.active_links WHERE $1 IN (entity_creator, entity_in, entity_out)`, [anna]))[0].n * 1, 0, 'no link names @anna');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.active_links WHERE entity_in = $1 AND entity_out = $1`, [ana]))[0].n * 1, 0, 'no link of @ana to herself');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2`, [Guests, ana]))[0].n * 1, 1, 'under @Guests once');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.active_links WHERE entity_type = $1 AND entity_in = $2 AND entity_out = $3`, [VIEW, ana, cy]))[0].n * 1, 2, 'both views stay');
    assert.deepStrictEqual(k.stats, { [FOLLOW]: 2, [INCLUDE]: 1, [VIEW]: 2 }, 'counted on @ana: two followers, her dog, two views');
    // what named @anna by its number names @ana, by whoever said it; what was said of @ana already stands
    const said = async f => (await q(`SELECT entity_in::int AS i, entity_out::int AS o, entity_creator::int AS c, num::int AS n, value AS v FROM mench.active_links WHERE (entity_in = $1 OR entity_out = $1) AND num IS NOT NULL ORDER BY entity_in, entity_out`, [f])).map(r => [r.i, r.o, r.c, r.n, r.v]);
    assert.deepStrictEqual(await said(Rate), [[Rate, bo, cy, ana, '30'], [Rate, cy, cy, ana, '25']]); assert.deepStrictEqual(await said(Kept), [[bo, Kept, bo, ana, null]]);
    // its handle and its id lead to @ana
    assert.deepStrictEqual([...await m.mergedInto([anna])], [[anna, ana]]);
    const publish = require('../publish');
    const names = await publish.lookup(q, ['Welcome @' + anna]);
    assert.strictEqual(publish.named('Welcome @' + anna, names), 'Welcome @ana', 'an intent that named @anna names @ana');
    // once merged, never again
    assert.ok((await m.preview(site, other, 'cy', 'ana')).into, 'another merge into @ana can be planned');
    assert.strictEqual(await m.preview(site, other, 'anna', 'ana'), null, '@anna is no entity any more');
    // no interaction names @anna any more; a follow of her is taken back, and her dog's link changed, as @ana's
    await assert.rejects(add(bo, FOLLOW, { ui: anna, uo: bo }), new RegExp('entity ' + anna + ' does not exist'));
    const link = async (type, ui, uo) => N((await q(`SELECT id FROM mench.active_links WHERE entity_type = $1 AND entity_in = $2 AND entity_out = $3`, [type, ui, uo]))[0].id), counted = async () => (await q(`SELECT stats FROM mench.active_entities WHERE id = $1`, [ana]))[0].stats;
    await add(cy, REMOVAL, { replaces: await link(FOLLOW, ana, cy) }); assert.deepStrictEqual(await counted(), { [FOLLOW]: 1, [INCLUDE]: 1, [VIEW]: 2 });
    await add(ana, INCLUDE, { ui: ana, uo: dog, v: 'our dog', replaces: await link(INCLUDE, ana, dog) }); assert.deepStrictEqual((await q(`SELECT value FROM mench.active_links WHERE entity_out = $1`, [dog])).map(r => r.value), ['our dog']);
    // the caches come back the same from the interactions
    const snap = async () => JSON.stringify(await q(`SELECT (SELECT json_agg(u ORDER BY id) FROM mench.active_entities u) AS u, (SELECT json_agg(p ORDER BY id) FROM mench.active_intents p) AS p, (SELECT json_agg(l ORDER BY id) FROM mench.active_links l) AS l`));
    const before = await snap();
    await q('SELECT mench.rebuild()');
    assert.strictEqual(await snap(), before, 'a rebuild comes to the same');
    // a merge is never undone: with its interaction removed the entity merged away is as gone as before, and its id still leads to the one kept
    const [{ id: was }] = await q(`SELECT id FROM mench.interactions WHERE entity_in = $1 AND entity_out = $2 AND replaces IS NOT NULL ORDER BY id DESC LIMIT 1`, [anna, ana]);
    await add(ana, REMOVAL, { replaces: N(was) }); assert.strictEqual(await snap(), before); assert.deepStrictEqual([...await m.mergedInto([anna])], [[anna, ana]]);
    await q('SELECT mench.rebuild()'); assert.strictEqual(await snap(), before);
    // two entities that share an email, one merged into the other as an app of the site asks for it (Duplicate Contacts,
    // apps/7704966.js): the kept entity holds the email once; a member who holds the superpower is refused, by name
    const EMAIL = await entity('EmailAddress'), dee = await entity('dee'), dee2 = await add(ENTITY, ENTITY, { v: '@dee2\n\nDee\nthe same Dee' });
    await add(ENTITY, INCLUDE, { ui: EMAIL, uo: dee, v: 'Dee@Example.com' }); await add(dee2, INCLUDE, { ui: EMAIL, uo: dee2, v: ' dee@example.com ' });
    await add(bo, FOLLOW, { ui: dee, uo: bo });
    const mg = make({ pool, q, pub, Refuse, born, ENTITY, REMOVAL, holdsAll: async id => id === boss, superAdmin: async who => !!who.admin, uniqueFields: async () => new Set([EMAIL]) });
    await assert.rejects(mg.into(site, { ...other, admin: false }, 'dee2', 'dee'), e => e instanceof Refuse, 'only an administrator');
    const r = await mg.into(site, other, 'dee2', 'dee');
    assert.strictEqual(r.into, 'dee');
    await assert.rejects(mg.into(site, other, 'boss', 'cy'), e => e instanceof Say && /superpower of Ideation/.test(e.message), 'a superpower holder is named, not merged');
    const emails = await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2`, [EMAIL, dee]);
    assert.deepStrictEqual(emails.map(x => x.value), ['Dee@Example.com'], 'one email, the first written');
    assert.strictEqual((await q(`SELECT bio FROM mench.active_entities WHERE id = $1`, [dee]))[0].bio, 'about dee', 'the kept entity keeps its own details where it has them');
    n++;
  } finally { await pool.end(); }
}
