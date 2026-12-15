// merge.js: which links are taken back before a merge, where a merged user's id leads, and (with a scratch PostgreSQL
// database named in MENCH_TEST_PG, e.g. "postgres:///mench_merge") a whole merge through the real write path.
'use strict';
const assert = require('assert');
const make = require('./merge');
const { plan, mergedInto, codeNames } = make;
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const L = (id, type, creator, user_in, user_out, post_in = null, post_out = null, value = null) => ({ id, type, creator, user_in, user_out, post_in, post_out, value });

t('a link between the two is taken back; one the kept user has already is not doubled', () => {
  const A = 11, B = 10;
  const aLinks = [L(20, 5, 3, 9, A), L(22, 6, 13, A, 13), L(23, 6, A, 13, A), L(30, 6, B, A, B), L(31, 5, 3, A, 40, null, null, 'her dog')];
  const bLinks = [L(19, 5, 3, 9, B), L(30, 6, B, A, B), L(21, 6, 12, B, 12)];
  const p = plan(A, B, aLinks, bLinks);
  assert.deepStrictEqual(p.between, [30], 'B followed A: it would be B following itself');
  assert.deepStrictEqual(p.twice, [20], 'both under @Guests: once is enough');
  assert.deepStrictEqual(p.voids, [30, 20]);
});
t('as many copies as the one that had most; views are never taken back', () => {
  const A = 2, B = 1, VIEW = 70;
  const aLinks = [L(5, 4, 9, A, null, 100), L(6, 4, 9, A, null, 100), L(7, 4, 9, A, null, 100), L(8, VIEW, 9, A, null, 100), L(9, 3, 9, 50, A, null, null, 'x')];
  const bLinks = [L(1, 4, 9, B, null, 100), L(2, 4, 9, B, null, 100), L(3, VIEW, 9, B, null, 100), L(4, 3, 9, 50, B, null, null, 'y')];
  const p = plan(A, B, aLinks, bLinks, new Set([VIEW]));
  assert.deepStrictEqual(p.twice, [7, 6], 'three against two: two of the merged user\'s go, the newest first');
  assert.deepStrictEqual(p.between, []);
  assert.ok(!p.voids.includes(8), 'a view stays');
  assert.ok(!p.voids.includes(9), 'a different value is a different link');
});
t('the writer counts: the same link written by the merged user and by the kept one is one', () => {
  const A = 2, B = 1;
  const p = plan(A, B, [L(5, 6, A, 30, A)], [L(4, 6, B, 30, B)]);
  assert.deepStrictEqual(p.twice, [5]);
});
t('the code\'s own names: a user born with one is not merged away', () => {
  const names = codeNames();
  assert.ok(names.has('shervin') && names.has('mergedinto') && names.has('superpowerofideation'));
  assert.ok(!names.has('sab7f4ca996a32a'));
});

const waits = [(async () => {
  // where an id leads: followed to the live user, two merges on
  const chains = [{ id: 100, into: 101 }, { id: 101, into: 102 }], live = new Set([102, 7]);
  const q = async (sql, args) => {
    if (/FROM mench\.chains m JOIN mench\.chains v/.test(sql)) return chains.filter(c => args[0].includes(c.id)).map(c => ({ id: c.id, into: c.into }));
    if (/SELECT id FROM mench\.users/.test(sql)) return args[0].filter(id => live.has(id)).map(id => ({ id }));
    throw new Error(sql);
  };
  const into = await mergedInto(q, [100, 101, 55]);
  assert.deepStrictEqual([...into], [[100, 102], [101, 102]]);
  n++;
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('merge: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for the whole merge)')); });

// A whole merge on a scratch database: db/schema.sql, a few users, posts and links, then merge.js as the server runs it.
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path');
  const pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE');
    await q(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));
    const add = async (creator, type, o = {}) => N((await q(`SELECT mench.append(3, $1, $2, p_user_in => $3, p_user_out => $4, p_post_in => $5, p_post_out => $6, p_value => $7, p_voids => $8, p_num => $9) AS id`,
      [creator, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.voids ?? null, o.num ?? null]))[0].id);
    const N = Number;
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@users\\n@\\nUsers\\n')`);     // 1
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@posts\\n#\\nPosts\\n')`);     // 2
    await q(`SELECT mench.append(1, 1, 1, p_value => E'@MENCH\\nM\\nMench\\n')`);     // 3
    const user = (h, by = 3) => add(by, 1, { v: '@' + h + '\nx\n' + h + '\nabout ' + h });
    const MENTION = await user('Mention'), INCLUDE = await user('Include'), FOLLOW = await user('Follow'), VOID = await user('chainvoid'), VIEW = await user('ViewUser');
    await user('MergedInto');
    const Guests = await user('Guests'), ana = await user('ana'), anna = await add(3, 1, { v: '@anna\n🌷\nAnna\n' }), bo = await user('bo'), cy = await user('cy'), boss = await user('boss');
    const dog = await add(anna, 1, { v: '@annasdog\nD\nDog\n' });
    const review = await add(anna, 2, { v: '#AnnaReview\nLoved it' });
    const note = await add(bo, 2, { v: '#BoNote\nWelcome @' + anna });
    await add(bo, MENTION, { pi: note, ui: anna, num: 0 });
    await add(3, INCLUDE, { ui: Guests, uo: ana, num: 1 }); await add(3, INCLUDE, { ui: Guests, uo: anna, num: 2 });
    await add(bo, FOLLOW, { ui: ana, uo: bo }); await add(cy, FOLLOW, { ui: anna, uo: cy }); await add(ana, FOLLOW, { ui: anna, uo: ana });
    await add(cy, VIEW, { ui: anna, uo: cy }); await add(cy, VIEW, { ui: ana, uo: cy });
    await add(anna, INCLUDE, { ui: anna, uo: dog, v: 'her dog' });
    class Say extends Error {} class Refuse extends Say {}
    const pub = { Say, types: async () => ({ kinds: [{ key: 'views', types: [{ id: VIEW }] }] }) };
    const born = require('./born');
    let ready = true;
    const m = make({ pool, q, pub, Refuse, born, USER: 1, VOID, isAdmin: async id => id === boss, ready: () => ready });
    const site = { id: 3 }, me = { id: ana, admin: true }, other = { id: bo, admin: true };

    // what the window shows
    const pv = await m.preview(site, other, 'anna', 'ana');
    assert.strictEqual(pv.refused, undefined, pv.refused);
    assert.deepStrictEqual([pv.from.handle, pv.into.handle, pv.from.posts, pv.from.made, pv.between, pv.twice], ['anna', 'ana', 1, 1, 1, 1]);
    assert.strictEqual((await m.preview(site, other, 'anna', '')).into, undefined, 'the window opens with the user to merge away alone');
    // refused: not an administrator, itself, oneself, into a superpower holder, a type
    await assert.rejects(m.preview(site, { id: bo }, 'anna', 'ana'), e => e instanceof Refuse);
    assert.match((await m.preview(site, other, 'anna', 'anna')).refused, /not merged into itself/);
    assert.match((await m.preview(site, me, 'ana', 'anna')).refused, /You are not merged away/);
    assert.match((await m.preview(site, other, 'anna', 'boss')).refused, /superpower of Ideation/);
    assert.match((await m.preview(site, other, 'boss', 'ana')).refused, /superpower of Ideation/);
    assert.match((await m.preview(site, other, 'Follow', 'ana')).refused, /type of link/);
    ready = false; assert.match((await m.preview(site, other, 'anna', 'ana')).refused, /not ready/); ready = true;
    await assert.rejects(m.merge(site, other, 'anna', { into: 'ana', confirmed: false }), e => e instanceof Say);

    // the merge, keeping @anna's picture
    const done = await m.merge(site, other, 'anna', { into: 'ana', keep: { cover: 'from' }, confirmed: true });
    assert.deepStrictEqual([done.into, done.posts, done.made, done.between, done.twice], ['ana', 1, 1, 1, 1]);
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.users WHERE id = $1`, [anna]))[0].n * 1, 0, '@anna ended');
    const [k] = await q(`SELECT handle, cover, name, stats FROM mench.users WHERE id = $1`, [ana]);
    assert.deepStrictEqual([k.handle, k.cover, k.name], ['ana', '🌷', 'ana'], 'her picture, his name');
    assert.strictEqual((await q(`SELECT creator FROM mench.posts WHERE id = $1`, [review]))[0].creator * 1, ana, 'her post is @ana\'s');
    assert.strictEqual((await q(`SELECT creator FROM mench.users WHERE id = $1`, [dog]))[0].creator * 1, ana, 'the user she made is @ana\'s');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.links WHERE $1 IN (creator, user_in, user_out)`, [anna]))[0].n * 1, 0, 'no link names @anna');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.links WHERE user_in = $1 AND user_out = $1`, [ana]))[0].n * 1, 0, 'no link of @ana to herself');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.links WHERE user_in = $1 AND user_out = $2`, [Guests, ana]))[0].n * 1, 1, 'under @Guests once');
    assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3`, [VIEW, ana, cy]))[0].n * 1, 2, 'both views stay');
    assert.deepStrictEqual(k.stats, { [FOLLOW]: 2, [INCLUDE]: 1, [VIEW]: 2 }, 'counted on @ana: two followers, her dog, two views');
    // its handle and its id lead to @ana
    assert.deepStrictEqual([...await m.mergedInto([anna])], [[anna, ana]]);
    const publish = require('./publish');
    const names = await publish.lookup(q, ['Welcome @' + anna]);
    assert.strictEqual(publish.named('Welcome @' + anna, names), 'Welcome @ana', 'a post that named @anna names @ana');
    // once merged, never again
    assert.ok((await m.preview(site, other, 'cy', 'ana')).into, 'another merge into @ana can be planned');
    assert.strictEqual(await m.preview(site, other, 'anna', 'ana'), null, '@anna is no user any more');
    // the caches come back the same from the chains
    const snap = async () => JSON.stringify(await q(`SELECT (SELECT json_agg(u ORDER BY id) FROM mench.users u) AS u, (SELECT json_agg(p ORDER BY id) FROM mench.posts p) AS p, (SELECT json_agg(l ORDER BY id) FROM mench.links l) AS l`));
    const before = await snap();
    await q('SELECT mench.rebuild()');
    assert.strictEqual(await snap(), before, 'a rebuild comes to the same');
    // the users that share an email, merged group by group into the one with the most links; the kept user holds the email once
    const EMAIL = await user('EmailAddress'), dee = await user('dee'), dee2 = await add(3, 1, { v: '@dee2\n\nDee\nthe same Dee' });
    await add(3, EMAIL, { ui: EMAIL, uo: dee, v: 'Dee@Example.com' }); await add(dee2, EMAIL, { ui: EMAIL, uo: dee2, v: ' dee@example.com ' });
    await add(bo, FOLLOW, { ui: dee, uo: bo });
    const groups = [{ users: [{ id: dee, handle: 'dee' }, { id: dee2, handle: 'dee2' }] }, { users: [{ id: cy, handle: 'cy' }, { id: boss, handle: 'boss' }] }];
    const mg = make({ pool, q, pub, Refuse, born, USER: 1, VOID, isAdmin: async id => id === boss, ready: () => true, overlaps: async () => ({ groups }), uniqueFields: async () => new Set([EMAIL]) });
    await assert.rejects(mg.mergeGroups(site, other, { keeps: [dee], confirmed: false }), e => e instanceof Say);
    const r = await mg.mergeGroups(site, other, { keeps: [dee, cy, 999], confirmed: true });
    assert.deepStrictEqual([r.merged, r.refused, r.missing], [1, 1, 1]);
    assert.deepStrictEqual(r.groups.map(g => [g.kept, g.merged, g.refused.map(x => x.handle)]), [['dee', ['dee2'], []], ['cy', [], ['boss']]], 'a superpower holder is named, not merged');
    assert.match(r.groups[1].refused[0].why, /superpower of Ideation/);
    const emails = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2`, [EMAIL, dee]);
    assert.deepStrictEqual(emails.map(x => x.value), ['Dee@Example.com'], 'one email, the first written');
    assert.strictEqual((await q(`SELECT bio FROM mench.users WHERE id = $1`, [dee]))[0].bio, 'about dee', 'the kept user keeps its own details where it has them');
    // db/merge.js: set on a ledger that has it already; refused on one that holds a chain of the shape from before
    const { installMerge, merges } = require('./db/merge');
    assert.ok(await merges(q));
    assert.deepStrictEqual(await installMerge(pool), { set: true, first: false });
    await q(`CREATE OR REPLACE FUNCTION mench.project(c mench.chains) RETURNS void LANGUAGE plpgsql AS $$ BEGIN END $$`);
    assert.strictEqual((await installMerge(pool)).set, false, 'the merge chain written above is one of the shape: a ledger that had it before is left alone');
    n++;
  } finally { await pool.end(); }
}
