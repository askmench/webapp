// The tree builder (apps/44335.js): which lines of an intent are its parts, how they are set, the tree as the builder has it, and a
// whole draft written as one or not at all. Run: node apps/44335.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), build = require('./44335');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
const isForm = n => /^(singlechoice|number|6684)$/i.test(n);

test('the parts of an intent are the hashtags its words give a line of their own, and what it asks is a line by itself', () => {
  const x = build.read('Where to?\nSee #Other in a sentence.\n@SingleChoice\n#Beach\n  #City  \n@Ann', isForm);
  assert.deepStrictEqual([x.parts.map(p => p.name), x.form.name], [['Beach', 'City'], 'SingleChoice']);
});
test('setting the parts and what is asked moves those lines and no other', () => {
  const text = 'Where to?\n\n#Beach\nThen:\n#City\n';
  assert.strictEqual(build.rebuild(text, { parts: ['City', 'Beach', 'Hills'], form: '' }, isForm), 'Where to?\n\n#City\nThen:\n#Beach\n#Hills');
  assert.strictEqual(build.rebuild(text, { parts: ['City'], form: 'Number' }, isForm), 'Where to?\n\n@Number\n#City\nThen:');
  assert.strictEqual(build.rebuild('Only words', { parts: ['A'], form: 'SingleChoice' }, isForm), 'Only words\n@SingleChoice\n#A');
  assert.strictEqual(build.rebuild('Pick.\n@SingleChoice\n#A\nSee #A again.', { parts: [], form: '' }, isForm), 'Pick.\nSee #A again.');
  assert.strictEqual(build.rebuild('Words\n#A', { parts: ['A'], form: '' }, isForm), 'Words\n#A');
});
test('a new part is its words, what it asks, and its parts under them', () => {
  assert.strictEqual(build.compose({ words: 'Beach\n', form: 'Number', parts: ['Sun'], kept: ['~@Ann'] }), 'Beach\n@Number\n#Sun\n~@Ann');
});

if (process.env.MENCH_TEST_PG) test('on a Mench: the tree as its builder has it, a draft written as one, and nothing written where any of it cannot be', async () => {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG, max: 2 }), run = async (sql, args) => (await pool.query(sql, args)).rows;
  const pub = require('../publish'), mench = require('../interactions');
  try {
    await run('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await run(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const E = async (h, id = null, mark = '') => Number((await run(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]))[0].id);
    const type = async (h, id, kind, mark) => { await E(h, id, mark); await run(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]); };
    await type('Mention', 31835, 13550, '@'); await type('LeadsTo', 4228, 4486, '#'); await E('SingleChoice', 6684);
    const ann = await E('Ann'), me = { id: ann, admin: true }, site = { id: ann };
    const root = await pub.writeOne(run, { site, me, text: 'A trip\n@SingleChoice\n#Beach\n#City\n\nBring what #Elsewhere says.' });
    const stored = async tag => (await mench.intents(run, { named: tag }, 'p.id, p.hashtag, p.version, p.entity_creator AS creator, p.body'))[0];
    const typed = async tag => { const p = await stored(tag); return p && pub.named(p.body, await pub.lookup(run, [p.body])).replace(/^\n+/, ''); };
    const tree = async () => { const out = [], add = async (tag, depth, parent) => { const p = await stored(tag), next = (await mench.links(run, { intent_in: p.id, entity_type: 4228, entity_in: mench.NONE, entity_out: mench.NONE }, 'intent_out', 'num')).map(l => l.intent_out);
      const tags = []; for (const id of next) tags.push((await mench.intents(run, { id }, 'p.hashtag'))[0].hashtag);
      out.push({ id: Number(p.id), hashtag: p.hashtag, parent, depth, title: (await typed(tag)).split('\n')[0], text: await typed(tag), next: tags, author: { handle: 'Ann' } }); for (const h of tags) await add(h, depth + 1, p.hashtag); };
      await add(root.hashtag, 0, null); return { root: root.hashtag, count: out.length, intents: out }; };
    const at = build({ q: run, pub, idsOf: async () => ({}), tree, bodiesFor: async rows => new Map(rows.map(r => [String(r.id), r.body])), within: async () => [],
      forms: async () => [{ id: 6684, handle: 'SingleChoice', name: 'Single choice', cover: '' }], asks: { 6684: 'single' },
      source: async (s, tag, who) => { const p = await stored(tag); return p && Number(p.creator) === who.id ? { id: Number(p.id), hashtag: p.hashtag, text: await typed(tag) } : null; },
      write: (s, who, checks, work) => pub.publishTogether(pool, (one, inside) => work(async (text, o = {}) => ({ ...await one({ site: s, me: who, text, hashtag: o.hashtag, edit: o.edit || null }), edit: o.edit || null }), inside)) });

    const page = await at.page(site, me, root.hashtag), first = page.intents[0];
    assert.deepStrictEqual([first.parts, first.form, first.others, first.may, page.intents.length], [['Beach', 'City'], 'SingleChoice', ['Elsewhere'], true, 4]);
    const draft = { changes: [{ hashtag: root.hashtag, v: first.v, was: first.parts, parts: ['City', { new: '*1' }, 'Beach'], form: 'SingleChoice' }],
      made: { '*1': { words: 'Mountains', form: '', parts: [{ new: '*2' }] }, '*2': { words: 'Boots', form: '', parts: [] } } };
    const count = async () => Number((await run('SELECT count(*) AS n FROM mench.interactions'))[0].n);

    const before = await count(), long = JSON.parse(JSON.stringify(draft)); long.made['*1'].words = 'x'.repeat(100000);
    await assert.rejects(at.publish(site, me, long), /too long/);
    assert.strictEqual(await count(), before, 'the part under it, written first, is not there either');

    const done = await at.publish(site, me, draft);
    assert.deepStrictEqual([done.made.length, done.changed], [2, [root.hashtag]]);
    const [boots, mountains] = done.made;
    assert.strictEqual(await typed(root.hashtag), 'A trip\n@SingleChoice\n#City\n#' + mountains + '\n#Beach\n\nBring what #Elsewhere says.');
    assert.strictEqual(await typed(mountains), 'Mountains\n#' + boots);
    assert.deepStrictEqual((await at.page(site, me, root.hashtag)).intents[0].parts, ['City', mountains, 'Beach']);
    await assert.rejects(at.publish(site, me, draft), /changed since you opened the tree/);
    assert.deepStrictEqual(await at.publish(site, me, { changes: [], made: {} }), { ok: true, interactions: 0, made: [], changed: [] });
    await assert.rejects(at.publish(site, me, { changes: [], made: { '*1': { words: 'Led to by nothing', parts: [] } } }), /not readable/);

    // a tree that is new from its first intent on: read by everybody, or by whoever wrote it alone
    const fresh = { top: '*1', changes: [], made: { '*1': { words: 'Which camera?', form: 'SingleChoice', parts: [{ new: '*2' }, 'Beach'] }, '*2': { words: 'A small one', form: '', parts: [] } } }, all = await at.publish(site, me, fresh), mine = await at.publish(site, me, { ...fresh, only: true });
    assert.deepStrictEqual([await typed(all.root), all.made.length, all.changed, all.root === all.made[1]], ['Which camera?\n@SingleChoice\n#' + all.made[0] + '\n#Beach', 2, [], true]); assert.deepStrictEqual(await Promise.all([mine.root, mine.made[0]].map(async h => /\n;@Ann$/.test(await typed(h)))), [true, true], 'each of it is kept to them');
    await assert.rejects(at.publish(site, me, { ...fresh, top: '*3' }), /not readable/); await assert.rejects(at.publish(site, me, { ...fresh, made: { ...fresh.made, '*2': { words: 'Goes round', form: '', parts: [{ new: '*1' }] } } }), /not readable/);
    assert.deepStrictEqual(await at.begin(), { ok: true, root: '*1', count: 0, forms: (await at.known()).list, most: page.most, intents: [] });
    assert.deepStrictEqual((await run('SELECT * FROM mench.compare()')).filter(r => Number(r.held) !== Number(r.same)), []);
  } finally { await run('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
});

(async () => {
  for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } }
  console.log('tree builder: ' + passed + ' tests passed');
})();
