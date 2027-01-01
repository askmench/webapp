// Who may make an intent a skill, a loop or a form (apps/10957.made.js). Run: node apps/10957.made.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), made = require('./10957.made'), { marksOf } = made;
const K = { goal: [1], rule: [2, 22], loop: [3], skill: [4, 5] }, START = 9;

test('a skill, a rule, a loop and a form are told by what stands on a line of its own, and a form by what it references', () => {
  const of = body => marksOf(body, K, START).sort();
  assert.deepStrictEqual([of('Late checkout\n\nUntil 1 pm.\n@4'), of('Never\n@22'), of('Look\n@3 0 9 * * *'), of('Look\n@3\n@77'), of('Report an issue\n@9')], [['skill'], ['rule'], ['loop'], ['loop'], ['form']]);
  assert.deepStrictEqual([of('See what @4 and @3 do'), of('A goal\n@1'), of('Half of it\n@4 50'), of('Just words'), of(''), of('x\n@90'), of('a@9 b')], [[], [], [], [], [], [], []], 'an app that is named in a sentence makes nothing of it, and a goal is for everybody');
  assert.deepStrictEqual(of('All\n@4\n@9\n@3 * * * * *'), ['form', 'loop'], 'a loop says what it does as a skill does');
});

const world = ({ given = {}, people = [1, 2], stood = {}, teaches = [] } = {}) => {
  const asked = [], q = async (sql, args) => { asked.push(sql); return /active_intents/.test(sql) ? Object.entries(stood).filter(([id]) => args.flat().map(Number).includes(Number(id))).map(([, body]) => ({ body })) : []; };
  return { asked, m: made({ q, born: { idOf: async () => START }, kinds: async () => K, can: async (id, action) => (given[id] || []).includes(action), people: async ids => new Set(ids.filter(id => people.includes(id))), teaches: async (id, places) => places.some(p => teaches.includes(id + ':' + p)) }) };
};
test('each is for whoever was given it, by themselves or through what acts for them, and nothing is asked of other words', async () => {
  const { m } = world({ given: { 1: ['MayWriteSkills'] } }), no = async (me, body, edit) => m.refusal(null, { me, body, edit });
  for (const me of [{ id: 1 }, { id: 1, viaKey: true }, { id: 1, viaLoop: true }]) assert.deepStrictEqual([await no(me, 'x\n@4'), await no(me, 'x\n@2')], ['', '']);
  for (const body of ['x\n@4', 'x\n@2', 'x\n@3 0 9 * * *', 'x\n@9']) assert.match(await no({ id: 2 }, body), /Only members who were given that may do it/);
  assert.match(await no({ id: 1 }, 'x\n@4\n@3 0 9 * * *'), /Only members/, 'a skill that runs by itself is a loop'); assert.strictEqual(await no({ id: 2 }, 'See what @4 does'), '');
});
test('a skill that is kept to a space is written by whoever says there what Genie tells, and nothing else is', async () => {
  const { m } = world({ teaches: ['2:60'] }), no = async body => m.refusal(null, { me: { id: 2 }, body });
  assert.deepStrictEqual([await no('Late checkout\n@4\n;@60'), await no('Never\n@22\n;@60')], ['', '']); for (const body of ['Late checkout\n@4\n;@61', 'Late checkout\n@4', 'Late checkout\n@4\n@60', 'Look\n@3 0 9 * * *\n;@60', 'Form\n@9\n;@60']) assert.match(await no(body), /Only members/, body);
});
test('what an intent was already it stays, and what no person writes is not asked', async () => {
  const { m } = world({ stood: { 70: 'Old\n@4', 71: 'Plain words' } }), no = async (me, body, edit) => m.refusal(null, { me, body, edit });
  assert.strictEqual(await no({ id: 2 }, 'New words\n@5', 70), '', 'who wrote a skill before changes its words'); assert.match(await no({ id: 2 }, 'New words\n@5', 71), /Only members/); assert.match(await no({ id: 2 }, 'New words\n@5\n@3 0 9 * * *', 70), /Only members/, 'and does not make a loop of it');
  assert.strictEqual(await no({ id: 500 }, 'Proposed\n@4'), '', 'an AI model that wrote it for somebody: it is theirs once they say yes'); assert.strictEqual(await no(null, 'x\n@4'), '');
});
test('a text that is being typed is read for it only where it references one of them', async () => {
  const { m } = world(); assert.deepStrictEqual([await m.near([{ sign: '@', id: 4 }]), await m.near([{ sign: '@', id: 9 }]), await m.near([{ sign: '@', id: 77 }, { sign: '#', id: 4 }]), await m.near([])], [true, true, false, false]);
});
