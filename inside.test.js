// node inside.test.js: which of the intents inside an intent show, and how open
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const inside = require('./inside');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const tree = (page, only, other) => ({ notesinside: { kids: [['page', page], ['only', only], ['else', other]].map(([key, c]) => ({ key, kids: [{ key: c }] })) } });

(async () => {
  await test('the rule is the ledger\'s: each place holds the choice that counts there', () => {
    assert.deepStrictEqual(inside.ruleOf(tree('closed', 'closed', 'open')), { page: 'closed', only: 'closed', else: 'open' });
    assert.deepStrictEqual(inside.ruleOf({}), { page: 'open', only: 'open', else: 'closed' }, 'where the ledger does not say');
    assert.deepStrictEqual(inside.ruleOf({ notesinside: { kids: [{ key: 'page', kids: [] }, { key: 'somewhere', kids: [{ key: 'open' }] }] } }), { page: 'open', only: 'open', else: 'closed' });
  });
  await test('open where it is read, a line each where it is passed by, and a walk one step at a time', () => {
    const rule = inside.ruleOf(tree('open', 'open', 'closed'));
    assert.deepStrictEqual(['page', 'only', 'else', 'anywhere'].map(p => inside.howOf(p, {}, rule)), ['open', 'open', 'closed', 'closed']);
    assert.deepStrictEqual(['page', 'else'].map(p => inside.howOf(p, { starts: true }, rule)), ['steps', 'steps']);
    assert.strictEqual(inside.howOf('else', { said: 'open' }, rule), 'open'); assert.strictEqual(inside.howOf('page', { said: 'closed' }, rule), 'closed');
    assert.strictEqual(inside.howOf('else', { said: 'open', starts: true }, rule), 'open', 'an intent\'s writer has the last word, for a walk too');
  });

  // a ledger of made-up rows: intent 1 leads on to 2 … 9, intent 2 to 3 and back to 1; 9 is kept from this reader; 3 is by somebody else; 4 is a title alone
  const by = id => (id === 3 ? 200 : 100), leads = { 1: [2, 3, 4, 5, 6, 7, 8, 9], 2: [3, 1] };
  const make = (me, rule = tree('open', 'open', 'closed'), said = {}) => { const asked = [];
    const it = inside({ pub: { TITLE_PLAIN: () => 'the_title', lookup: async () => ({ un: new Map([[200, { handle: 'Ana', name: 'Ana' }]]) }), named: t => t }, legend: async () => ({ tree: rule }), idsOf: async () => ({ notesopen: 11, notesclosed: 12 }), T: { next: 4228, mention: 31835, startEntity: 4235 }, LIMITS: [], OPEN: 'true', CARD: 'p.*', TITLE: x => x, isAdmin: m => !!m.admin, reader: () => me,
      q: async (sql, args) => {
        if (/^SELECT intent_in, entity_in/.test(sql)) return Object.entries(said).flatMap(([id, us]) => us.map(u => ({ intent_in: id, entity_in: u })));
        if (/^SELECT l\.intent_in, l\.intent_out/.test(sql)) return args[0].flatMap(id => (leads[id] || []).map(x => ({ intent_in: id, intent_out: x })));
        if (/ AS bare/.test(sql)) assert.ok(/the_title AS body/.test(sql), 'the title of one with a limit is read too: who may read it is asked after (readFor)');
        asked.push(args[0]); return args[0].map(id => ({ id, hashtag: 'N' + id, body: 'Title ' + id, creator: by(Number(id)), bare: Number(id) === 4 })); },
      readFor: async rows => ({ bodies: new Map(rows.map(r => [String(r.id), Number(r.id) === 9 ? null : r.body])) }),
      present: async (rows, o) => { asked.push(['present', o.embeds, o.deep, rows.length]); return rows.map(r => (Number(r.id) === 9 ? { id: 9, hashtag: 'N9', closed: true, title: 'secret' } : { id: Number(r.id), hashtag: r.hashtag, title: 'T', text: 'words', time: 'now', author: { id: by(Number(r.id)) }, opens: 'closed', embeds: [] })); } });
    return { it, asked, of: async (ids, place, deep) => it.of(ids.map(id => ({ id, creator: by(id) })), place, await it.marks(ids), deep) }; };
  await test('passed by, an intent shows five lines and says how many more; another\'s says whose it is', async () => {
    const x = (await make({ id: 1 }).of([1], 'else')).get('1');
    assert.deepStrictEqual([x.how, x.more, x.list.map(e => e.hashtag)], ['closed', 3, ['N2', 'N3', 'N4', 'N5', 'N6']]);
    assert.deepStrictEqual(x.list[0], { id: 2, hashtag: 'N2', title: 'Title 2' }, 'a line is a title and nothing of its words');
    assert.strictEqual(x.list[1].author.handle, 'Ana'); assert.strictEqual(x.list[2].bare, true, 'with nothing under its title there is nothing to open');
  });
  await test('on its own page every one is sent with its words, each with its own intents as lines', async () => {
    const m = make({ id: 1 }), x = (await m.of([1], 'page')).get('1');
    assert.deepStrictEqual([x.how, x.more, x.list.length], ['open', 0, 8]); assert.ok(m.asked.some(a => a[0] === 'present' && a[1] === 'else' && a[2] === 1));
    assert.deepStrictEqual(x.list[7], { id: 9, hashtag: 'N9', closed: true }, 'one its reader may not open comes with its hashtag alone');
    assert.deepStrictEqual((await make({ id: 1 }).of([1], 'lines')).get('1').list[7], { id: 9, hashtag: 'N9', closed: true });
  });
  await test('opened where it stands it gives all of its lines, and with Expand all their words', async () => {
    assert.deepStrictEqual([(await make({ id: 1 }).of([1], 'lines')).get('1')].map(x => [x.how, x.list.length, x.more]), [['closed', 8, 0]]);
    assert.strictEqual((await make({ id: 1 }).of([1], 'all')).get('1').list.filter(e => e.text).length, 7);
  });
  await test('a walk tells a reader how many steps it has, and shows them to its writer and to an administrator alone', async () => {
    const said = { 1: [4235] }, reader = (await make({ id: 5 }, undefined, said).of([1], 'page')).get('1'), writer = (await make({ id: 100 }, undefined, said).of([1], 'page')).get('1');
    assert.deepStrictEqual([reader.how, reader.steps, reader.list], ['steps', 8, []]); assert.deepStrictEqual([writer.how, writer.list.length, writer.list[0].title], ['steps', 8, 'Title 2']);
    assert.strictEqual((await make({ id: 5, admin: true }, undefined, said).of([1], 'else')).get('1').list.length, 8); assert.strictEqual((await make(null, undefined, said).of([1], 'else')).get('1').list.length, 0);
  });
  await test('what its writer says of it holds everywhere, the last word said', async () => {
    assert.strictEqual((await make({ id: 1 }, undefined, { 1: [11] }).of([1], 'else')).get('1').how, 'open'); assert.strictEqual((await make({ id: 1 }, undefined, { 1: [11, 12] }).of([1], 'page')).get('1').how, 'closed');
    assert.strictEqual((await make({ id: 1 }, undefined, { 1: [4235, 11] }).of([1], 'page')).get('1').how, 'open');
  });
  await test('intents that say open and lead to one another are sent two deep, and no further', async () => { assert.strictEqual((await make({ id: 1 }, undefined, { 2: [11] }).of([2], 'else', 2)).get('2').how, 'closed'); });
  await test('one rule: the page draws what the server says, and decides nothing by itself', () => {
    const server = ['server.js', 'apps/5736771.js', 'apps/5736774.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('');
    assert.ok(/embeds: counts\[now\.id\] === 1 \? 'only' : 'else'/.test(server));
    assert.ok(!/embeds: true/.test(server), 'every view says where it is');
  });
  if (!process.exitCode) console.log('inside: ' + passed + ' tests passed');
})();
