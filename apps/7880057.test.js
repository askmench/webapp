'use strict';
const { SAID } = require('./3895805.tally');      // what stands beside whoever asked
// The entity behind a name (apps/7880057.js). Run: node apps/7880057.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_scratch") names are looked up and made on a real database; it is emptied.
// What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path');
const T = require('./7880057');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  await test('a name is the same whatever its case, its spacing and its maker, and one in other letters is its own', () => {
    assert.strictEqual(T.same('Open AI'), T.same('openai')); assert.strictEqual(T.same('سام  لی'), 'سام لی'); assert.notStrictEqual(T.same('Pixel 9 Pro XL'), T.same('Pixel 9 Pro'));
    assert.deepStrictEqual(T.waysOf({ name: 'Apple iPhone 16', maker: 'Apple' }), ['Apple iPhone 16', 'iPhone 16']); assert.deepStrictEqual(T.waysOf({ name: 'iPhone 16', maker: 'Apple' }), ['iPhone 16', 'Apple iPhone 16']);
    assert.deepStrictEqual(T.waysOf({ name: 'Google', maker: 'Google' }), ['Google']); assert.deepStrictEqual(T.waysOf({ name: '@#', maker: 'Apple' }).filter(x => x === '@#'), []);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('things: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to look names up on a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}, read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['db/schema.sql', 'db/first.sql']) await q(read(f)); require('../born').forget();
    const interaction = async (type, c = {}) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7, p_replaces => $8, p_num => $9, p_id => $10) AS id`, [c.by || U.Ann || 12274, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.v ?? null, c.replaces || null, c.num || null, c.id || null]))[0].id);
    const entity = async (h, name = h, under = [], c = {}) => { U[h] = await interaction(12274, { v: '@' + h + '\nfar fa-x\n' + name, ...c }); for (const [p, v] of under) await interaction(4230, { ui: U[p], uo: U[h], v }); return U[h]; };
    await interaction(12274, { v: '@Mention\n\nMention', id: 31835 }); await interaction(4230, { ui: 13550, uo: 31835 }); await interaction(12274, { v: '@ActiveMembers\n\nActive Members', id: 4430 });
    await entity('Ann', 'Ann'); await interaction(4230, { ui: 4430, uo: U.Ann });
    await entity('EntityKinds', 'Kinds of Entity'); await entity('Person', 'Person', [['EntityKinds', 'by hand']]); await entity('Thing', 'Thing'); await entity('Word', 'Word', [['EntityKinds', 'own']]); await interaction(4230, { ui: U.EntityKinds, uo: U.Thing, num: 1 }); await entity('Place', 'Place'); await interaction(4230, { ui: U.EntityKinds, uo: U.Place, num: 9 });
    await entity('Google', 'Google'); await entity('OpenAI', 'Open AI'); await entity('Canon', 'Canon', [['Thing', null]]); await entity('IPhone16', 'iPhone 16'); await entity('Claude', 'Claude'); await interaction(4230, { ui: 4430, uo: U.Claude }); await entity('Calendar', 'Calendar'); await entity('Setting', 'Auto'); await entity('Photo', 'Kiwi'); await entity('Gpt', 'GPT'); await entity('S00000000000001', 'Blue Heron');
    const intent = async (tag, ...names) => { P[tag] = await interaction(12273, { v: '#' + tag + '\n' + tag }); for (const h of names) await interaction(31835, { ui: U[h], pi: P[tag] }); return P[tag]; };
    await intent('Ask', 'Google', 'Claude');
    const things = T({ q, quiet: u => ` AND ${u}.handle <> 'Hidden'`, page: u => `(${u}.bio ~ '^https://[^/]+/.')`, imported: h => /^S\d{14}$/.test(h), parts: async ids => new Set(ids.filter(id => [U.Calendar, U.Gpt].includes(id))), files: async ids => new Set(ids.filter(id => id === U.Photo)), freeHandle: async (run, want) => { let h = want.replace(/[^A-Za-z0-9]/g, ''), n = 0; while ((await run(`SELECT 1 AS n FROM mench.active_entities WHERE lower(handle) = lower($1)`, [h + (n || '')])).length) n++; return h + (n || ''); } });
    const me = { id: U.Ann }, by = U.Gpt, how = { by, me, asked: [P.Ask], never: new Set([U.Setting]), fine: async ids => new Set(ids.filter(id => id === U.Gpt)) }, settle = (names, o = {}) => things.settle(q, { id: 1 }, { ...how, ...o, names: names.map(x => (typeof x === 'string' ? { name: x } : x)) }), short = l => l.map(x => x && (x.made ? '+' : '') + x.handle);

    await test('a name is found by its letters, without its maker, and by what the intent itself names; nobody else has a second entity made', async () => {
      assert.deepStrictEqual(short(await settle(['google', 'OPENAI', { name: 'Apple iPhone 16', maker: 'Apple' }, { name: 'The search company', handle: 'Google' }])), ['Google', 'OpenAI', 'IPhone16', 'Google']);
      const hits = await things.found([{ name: 'Google' }, { name: 'Claude' }, { name: 'Blue Heron' }, { name: 'Nobody Knows' }], { me, asked: [P.Ask] }); assert.deepStrictEqual(hits.map(h => h.map(u => [u.handle, u.named, u.person])), [[['Google', true, false]], [['Claude', true, true]], [], []], 'what a connection brought in is not found by its name');
    });
    await test('somebody, a part of the site and a setting are not referenced, nor made again; an AI model is referenced, and a photo of that name is no hit', async () => {
      assert.deepStrictEqual(short(await settle(['Claude', 'Calendar', 'Auto', 'GPT', 'Kiwi'])), [null, null, null, 'Gpt', '+Kiwi']);
      assert.deepStrictEqual(short(await settle([{ name: 'Claude' }, 'Ann'], { people: 'named' })), ['Claude', '+Ann1'], 'in a ranking somebody the intent names is ranked, and another of the same name is not taken for a member');
      assert.deepStrictEqual(short(await settle([{ name: 'Someone New', kind: 'person' }])), [null], 'and no person is made');
    });
    await test('a new one is made once, under what it is, with its line; a word is not the thing of that name', async () => {
      const made = await settle([{ name: 'Polar Dock', kind: 'place', is: 'A quay @the lake' }, 'polar  dock', { name: 'Canon', kind: 'Word', is: 'A body of rules' }, { name: 'Lumen', kind: 'word' }, { name: 'Lumen' }]); assert.deepStrictEqual(short(made), ['+PolarDock', 'PolarDock', '+WordCanon', '+Lumen', '+Lumen1']);
      const [u] = await q(`SELECT u.entity_creator AS creator, u.name, u.cover, u.bio, (SELECT p.handle FROM mench.active_links l JOIN mench.active_entities p ON p.id = l.entity_in WHERE l.entity_out = u.id AND l.entity_type = 4230) AS under FROM mench.active_entities u WHERE u.id = $1`, [made[0].id]); assert.deepStrictEqual({ ...u, creator: N(u.creator) }, { creator: by, name: 'Polar Dock', cover: 'far fa-x', bio: 'A quay the lake', under: 'Place' });
      assert.deepStrictEqual(short(await settle([{ name: 'Polar Dock' }, { name: 'Canon', kind: 'word' }, 'Canon', { name: 'lumen', kind: 'word' }])), ['PolarDock', 'WordCanon', 'Canon', 'Lumen'], 'and found again');
      assert.deepStrictEqual(short(await settle(['Quiet Company', { name: 'Only Asked', find: true }], { make: false })), [null, null], 'what only some may read makes none'); assert.deepStrictEqual(short(await settle([{ name: 'Only Asked', find: true }])), [null]);
    });
    await test('a page inside a website is not the thing of its name, but where the intent names it or it stands under a kind; the website goes by its name', async () => {
      for (const [h, name, at] of [['ParkingStays', 'Parking', 'https://stays.example/help/parking'], ['Stays', 'Harbour Stays', 'https://stays.example/'], ['KeysStays', 'Keys', 'https://stays.example/help/keys']]) U[h] = await interaction(12274, { v: '@' + h + '\nfar fa-globe\n' + name + '\n' + at }); await intent('AskKeys', 'KeysStays');
      assert.deepStrictEqual(short(await settle(['Parking', 'Harbour Stays'])), ['+Parking', 'Stays']); assert.deepStrictEqual(short(await settle(['Keys'], { asked: [P.AskKeys] })), ['KeysStays']); await interaction(4230, { ui: U.Place, uo: U.KeysStays }); assert.deepStrictEqual(short(await settle(['Keys'])), ['KeysStays']);
    });
    await test('a name an entity had before still finds it: renamed, or merged into another', async () => {
      const [g] = await q(`SELECT version FROM mench.active_entities WHERE id = $1`, [U.Google]); await interaction(12274, { ui: U.Google, replaces: N(g.version), v: '@Alphabet\n\nAlphabet' }); await entity('ChatbotArena', 'Chatbot Arena'); await entity('ArenaAI', 'Arena'); await interaction(12274, { v: '@MergedInto\n\nMerged Into' }).then(id => { U.MergedInto = id; }); await interaction(4230, { ui: 32292, uo: U.MergedInto, by: 12274 });
      const [c] = await q(`SELECT version FROM mench.active_entities WHERE id = $1`, [U.ChatbotArena]); await interaction(U.MergedInto, { ui: U.ChatbotArena, uo: U.ArenaAI, replaces: N(c.version) });
      assert.deepStrictEqual(short(await settle(['Google', 'Chatbot Arena'])), ['Alphabet', 'ArenaAI']);
    });
    await test('what goes by another name too is found by it, where nothing is called so, and no second one is made', async () => {
      await entity('AlsoCalled', 'Also Called'); await entity('NewYork', 'New York City', [['Place', null], ['AlsoCalled', 'NYC'], ['AlsoCalled', 'The Big Apple'], ['AlsoCalled', 'Canon']]); require('../born').forget();
      assert.deepStrictEqual(short(await settle(['nyc', 'the  big apple', 'Canon'])), ['NewYork', 'NewYork', 'Canon'], 'what is called so itself comes first'); assert.deepStrictEqual((await things.found([{ name: 'NYC' }, { name: 'Big Apple' }], { me })).map(h => h.map(u => u.handle)), [['NewYork'], []]);
    });
    await test('what a model made and no person has used is known by those who ask for the menu under @, whose lines come as a set', async () => {
      const says = new Set([SAID.asked]), last = async () => (await q(`SELECT u.handle FROM mench.active_entities u WHERE ${await things.unused('u', says)}`)).map(u => u.handle);
      const [one] = await settle(['Fresh Kettle']); assert.ok((await last()).includes(one.handle)); await intent('Used', 'Canon'); await interaction(31835, { ui: one.id, pi: P.Used }); assert.ok(!(await last()).includes(one.handle), 'an intent of a person names it');
    });
    await test('so many are made in an hour, and it is said', async () => { const list = await settle(Array.from({ length: T.MOST.hour + 5 }, (_, i) => 'Item ' + i + 'x').slice(0, 60)); assert.ok(!list.full); for (let i = 1; i < 3; i++) Object.assign(list, { last: await settle(Array.from({ length: 60 }, (_, k) => 'Item ' + (i * 60 + k) + 'x')) }); assert.ok(list.last.full && list.last.includes(null)); });
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
