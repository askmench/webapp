// Home: the trees a site opens on as covers (apps/14565.covers.js). On a database, where MENCH_TEST_PG names one. Run: node apps/14565.covers.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), covers = require('./14565.covers'), { remembers } = require('../tools/standin');
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]), N = Number;

test('what a cover says in a line is the first that is more than a reference, and ends with a word', () => {
  const { lineOf } = covers; assert.strictEqual(lineOf('@Video310179811c87\n\nOne question, two answers.\nAnd more.'), 'One question, two answers.'); assert.strictEqual(lineOf('@\u2060Video310179811c87\nA word'), 'A word', 'one that names nobody any more, too');
  assert.strictEqual(lineOf('  \n🎬 @Film 2:10\nWhat it is'), 'What it is'); assert.strictEqual(lineOf('@BurningMan is a gathering'), '@BurningMan is a gathering', 'a sentence that begins with one is a sentence'); assert.strictEqual(lineOf('Read @BurningMan'), 'Read @BurningMan'); assert.strictEqual(lineOf(''), '');
  const long = lineOf('Come and camp with us in Black Rock City from Sunday, August 29 to Monday, September 6, and bring everything you need to live there.'); assert.ok(long.length <= 111 && long.endsWith('…') && !/[\s,]…$/.test(long), long);
});
test('the shape of a tree is how it branches, level by level, and no more of it than tells it apart', () => {
  const { shapeOf } = covers, t = (...next) => ({ next }); assert.deepStrictEqual(shapeOf({ A: t('B', 'C'), B: t('D', 'E'), C: t('E', 'F'), D: t('A'), E: t(), F: t() }, 'A'), [[0, 0], [0, 0, 1]], 'each intent once, under the first that leads to it, and none that leads back');
  const wide = { A: t('B', 'C') }; for (const x of ['B', 'C']) { wide[x] = t(...[...Array(20)].map((_, i) => x + i)); for (let i = 0; i < 20; i++) wide[x + i] = t(); } assert.deepStrictEqual(shapeOf(wide, 'A')[1], [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], 'the last branches as the first does, where there are more than are drawn');
  const deep = Object.fromEntries([...Array(9)].map((_, i) => ['T' + i, t('T' + (i + 1))])); assert.strictEqual(shapeOf(deep, 'T0').length, 5); assert.deepStrictEqual(shapeOf({}, 'A'), []); assert.deepStrictEqual(shapeOf({ A: t('Gone') }, 'A'), [], 'what is kept to some is not there');
});
test('covers are kept until the site or one of its trees changes', async () => {
  let asked = 0; const { q, wrote, ends } = remembers(async sql => { asked++; return /active_links/.test(sql) && /entity_type = 34513|entity_type = ANY/.test(sql) && /intent_out AS intent/.test(sql) ? [{ id: '91', num: '1', intent: '7' }] : []; });
  const c = covers({ q, pool: null, cards: async ids => ids.map(id => ({ id, hashtag: 'T' + id, title: 'Tree', text: 'Words', author: { handle: 'Ann', name: '', cover: '' }, files: [] })), walk: async () => ({ intents: { T7: { next: [] } } }), look: async () => ({ items: [] }), reads: 'true', limits: [] });
  const one = await c.of({ id: 3 }); assert.deepStrictEqual(one, [{ hashtag: 'T7', title: 'Tree', line: 'Words', by: { handle: 'Ann', name: 'Ann', cover: '' }, pic: undefined, shape: [], began: undefined }]); const n = asked;
  await c.of({ id: 3 }); wrote(99); await c.of({ id: 3 }); assert.strictEqual(asked, n, 'nothing that has no part in it reads them again'); wrote(7); await c.of({ id: 3 }); assert.ok(asked > n); ends();
});
if (process.env.MENCH_TEST_PG) test('a site opens on what it pins, in the order it was given, as a stranger reads it; whoever may place any entity chooses it', () => whole(process.env.MENCH_TEST_PG));

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}, P = {}, born = require('../born');
  const add = async (by, type, c) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_num => $8) AS id', [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.v || null, c.n || null]))[0].id);
  const entity = async h => { U[h] = await add(1, ID.ENTITY, { v: '@' + h + '\n\n' + h }); }, intent = async (tag, body) => { P[tag] = await add(U.Ann, ID.INTENT, { v: '#' + tag + '\n' + body }); };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget();
    for (const h of ['Site', 'Ann', 'Bob', 'Cy', 'Crew']) await entity(h);
    for (const [tag, body] of [['Guide', 'A Guide\n@Video12 \nHow to go there'], ['First', 'Make a first one\nOne question'], ['Film', 'See it\nA film'], ['Kept', 'For the crew\nDoor codes'], ['Loose', 'Something else\nNot pinned'], ['Extra', 'Pinned once\nLong ago']]) await intent(tag, body);
    await add(1, ID.INCLUDES_ANY, { ui: U.Crew, pi: P.Kept }); for (const who of ['Ann', 'Bob']) await add(U[who], ID.START, { ui: U[who], pi: P.Guide }); await add(U.Bob, ID.START, { ui: U.Bob, po: P.Guide });
    for (const [tag, n] of [['First', 2], ['Guide', 1], ['Kept', 3], ['Extra', null]]) await add(1, ID.PIN, { ui: U.Site, po: P[tag], n });
    const reads = 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits))', limits = [ID.INCLUDES_ANY], logs = [];
    const cards = async ids => (await q('SELECT id, hashtag, body FROM mench.active_intents WHERE id = ANY($1)', [ids])).map(p => ({ id: N(p.id), hashtag: p.hashtag, title: p.body.split('\n')[0], text: p.body.split('\n').slice(1).join('\n'), limited: N(p.id) === P.Kept, closed: false, author: { handle: 'Ann', name: 'Ann', cover: '' }, files: p.hashtag === 'Film' ? [{ url: 'https://x.test/song.mp3', kind: 'audio' }, { url: 'https://x.test/film.mp4', kind: 'video', size: 9 }] : [] }));
    const make = () => covers({ q, pool, cards, walk: async (site, tag) => ({ intents: { [tag]: { next: ['Loose'] }, Loose: { next: [] } } }), look: async (site, me, typed) => ({ items: ['Kept', 'Film', 'Loose'].filter(t => t.toLowerCase().includes(typed)).map(name => ({ sign: '#', name })) }), reads, limits, log: l => logs.push(l) });
    const tags = list => list.map(c => c.hashtag), site = { id: U.Site, handle: 'Site' }, may = { id: U.Ann, powers: ['mayplaceentities'] };
    const first = await make().of(site); assert.deepStrictEqual(tags(first), ['Guide', 'First', 'Extra'], 'by the number on each pin, those with none last; and one kept to some is no cover');
    assert.deepStrictEqual(first[0], { hashtag: 'Guide', title: 'A Guide', line: 'How to go there', by: { handle: 'Ann', name: 'Ann', cover: '' }, pic: undefined, shape: [[0]], began: 2 }, 'who began it is counted once'); assert.strictEqual(first[1].began, undefined, 'nobody is a number nobody is told');
    const c = make(); await assert.rejects(c.choose(site, { id: U.Bob, powers: [] }, { order: ['Film'] }), /given that may do it/); await assert.rejects(c.choose(site, null, { order: ['Film'] })); await assert.rejects(c.find(site, { id: U.Bob, powers: [] }, 'film'), /given that may do it/);
    await assert.rejects(c.choose(site, may, { order: [] }), /at least one/); await assert.rejects(c.choose(site, may, { order: ['Film', 'Kept'] }), /#kept is not there, or is kept to some/); await assert.rejects(c.choose(site, may, { order: ['Nothing'] }), /#nothing is not there/); await assert.rejects(c.choose(site, may, { order: [...Array(13)].map((_, i) => 'T' + i) }), /No more than 12/);
    assert.deepStrictEqual(tags((await c.choose(site, may, { order: ['#Film', 'first'], off: ['Guide', 'Film'] })).covers), ['Film', 'First', 'Extra'], 'what is neither chosen nor taken off stays, behind the others');
    const pins = async () => (await q('SELECT p.hashtag, l.num, l.entity_creator AS by FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out WHERE l.entity_type = $1 AND l.entity_in = $2 ORDER BY l.num', [ID.PIN, U.Site])).map(r => r.hashtag + ' ' + N(r.num)); assert.deepStrictEqual(await pins(), ['Film 1', 'First 2', 'Kept 3', 'Extra 4'], 'one it does not show stays pinned');
    assert.strictEqual((await c.choose(site, may, { order: ['Film', 'First'] })).interactions, 0, 'the same again writes nothing'); assert.deepStrictEqual((await make().of(site))[0].pic, { url: 'https://x.test/film.mp4', kind: 'video' }, 'the picture is its first photo or film');
    assert.deepStrictEqual(await c.find(site, may, '#O'), { ok: true, found: [] }, 'not before there are two letters'); assert.deepStrictEqual((await c.find(site, may, 'Fil')).found, [{ hashtag: 'Film', title: 'See it', pic: { url: 'https://x.test/film.mp4', kind: 'video' } }]); assert.deepStrictEqual((await c.find(site, may, 'kep')).found, [], 'what is kept to some is not offered');
    assert.ok(logs.some(l => /chose 2 trees for the home page of site/.test(l)));
    // from the home site, for another site by its handle; any other site chooses for itself alone
    await entity('Camp'); await add(1, ID.PIN, { ui: U.Camp, po: P.Loose, n: 1 }); const camp = { id: U.Camp, handle: 'Camp' }, far = covers({ q, pool, cards, walk: async () => ({ intents: {} }), look: async () => ({ items: [] }), reads, limits, home: () => U.Site, named: async h => (h === 'camp' ? camp : null) });
    assert.deepStrictEqual(tags((await far.choose(site, may, { order: ['First', 'Loose'], of: '@Camp' })).covers), ['First', 'Loose'], 'the covers of the site that was named'); assert.deepStrictEqual(await pins(), ['Film 1', 'First 2', 'Kept 3', 'Extra 4'], 'and the home site keeps its own');
    await assert.rejects(far.choose(site, may, { order: ['First'], of: '@Nowhere' }), /@nowhere is not a site/); await assert.rejects(far.choose(site, { id: U.Bob, powers: [] }, { order: ['First'], of: '@Camp' }), /given that may do it/);
    assert.deepStrictEqual(tags((await far.choose(camp, may, { order: ['Loose'], of: '@Site' })).covers), ['Loose', 'First'], 'a site that is not the home site chooses its own, whatever is named'); assert.deepStrictEqual(await pins(), ['Film 1', 'First 2', 'Kept 3', 'Extra 4']);
  } finally { await pool.end(); }
}
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('covers: ' + passed + ' tests passed'); })();
