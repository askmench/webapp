// App 44403 on mench.com: a member's first tree (apps/44403.first.js). No database. Run: node apps/44403.first.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), { START, SINGLE } = require('../ids');
class Say extends Error {}
function world() {
  const wrote = []; let n = 0;
  const one = async (run, { text }) => { wrote.push(text); return { hashtag: 'Way' + ++n }; }, write = async (site, me, body, how) => { const text = await how.first('run'); wrote.push(text); return { ok: true, hashtag: 'Mine', asked: body }; };
  return { wrote, first: require('./44403.first')({ q: async () => [{ id: START, handle: 'Start' }, { id: SINGLE, handle: 'SingleChoice' }], write, one, Say }) };
}
const site = { id: 1 }, me = { id: 7, handle: 'Ana', powers: ['maymakeforms'] }, said = { asks: ' Does your bread\ncome out flat? ', one: { says: 'Yes', next: 'Let it rest.\r\nTwice as long.' }, two: { says: 'No', next: '' }, who: '0' };

test('a question, its two answers and what follows each are written as three intents, where a walk can start', async () => {
  const w = world(), r = await w.first(site, me, said);
  assert.deepStrictEqual(w.wrote, ['Yes\nLet it rest.\nTwice as long.', 'No', 'Does your bread come out flat?\n\n@Start\n@SingleChoice\n\n#Way1\n#Way2']); assert.strictEqual(r.hashtag, 'Mine'); assert.strictEqual(r.asked.public, true);
});
test('whoever was not given to make forms has their tree all the same, and it is none', async () => {
  const w = world(); await w.first(site, { ...me, powers: undefined }, said); assert.deepStrictEqual(w.wrote, ['Yes\nLet it rest.\nTwice as long.', 'No', 'Does your bread come out flat?\n\n@SingleChoice\n\n#Way1\n#Way2']);
});
test('kept to its writer, all three are', async () => {
  const w = world(), r = await w.first(site, me, { ...said, who: '1' }); assert.ok(w.wrote.length === 3 && w.wrote.every(t => /\n;@Ana$/.test(t))); assert.strictEqual(r.asked.public, false); assert.ok(/;@Ana$/.test(r.asked.text), 'and what is asked of an intent before it is written knows it');
});
test('without a question or without two different answers there is no tree', async () => {
  for (const no of [{ asks: ' ' }, { one: undefined }, { two: { says: '' } }, { two: { says: 'yes' } }]) { const w = world(); await assert.rejects(w.first(site, me, { ...said, ...no }), Say); assert.deepStrictEqual(w.wrote, []); }
});
