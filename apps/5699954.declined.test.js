// What a member declined, told to every AI model they ask (apps/5699954.declined.js). Run: node --test apps/5699954.declined.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), skills = require('../skills');
const D = require('./5699954.declined'), { facts } = require('../facts'), DAY = 86400000, at = Date.parse('2027-01-02T20:00:00Z'); skills.stub();      // (after what is tested has said which skills it reads)
const was = (n, says, more = {}) => ({ answer: 900 + n, conn: 1, n: 1, by: 7, at: at - n * DAY, says, tells: 70, tool: 'write_task', about: '', with: facts({ text: says }), changes: [], until: '', state: 'declined', said: '', rule: 0, ...more });
const rows = [was(0, 'Write the task Order soap'), was(1, 'Set the base price of Harbour House to 180', { said: 'We never go under 200' }), was(2, 'Write the task Paint the fence'), was(3, 'Write a message to Ann about towels')];

test('what has words in common with the question is told first, then what stands above it, then the last ones, and no more than may be', () => {
  const of = (...a) => D.some(rows, ...a).map(p => p.answer - 900); assert.deepStrictEqual(of('What should Harbour House cost next week?', ''), [1, 0, 2, 3]); assert.deepStrictEqual(of('And then?', 'Somebody has to paint the fence'), [2, 0, 1, 3]);
  assert.deepStrictEqual([of('Towels for the fence', '', 2).length, of('', '').length, of('', '', 0)], [2, 4, []]); assert.deepStrictEqual(D.some([], 'Towels'), []);
});

test('an answer is told them with the day and the reason, whoever proposed them, and never what may not be sent', async () => {
  const d = D({ declined: async id => (id === 5 ? rows : []), dayOf: ms => new Date(ms - 8 * 3600000).toISOString().slice(0, 10) }), says = await d.told({ id: 5, handle: 'Shelly' }, { asked: 'What should Harbour House cost?' });
  assert.ok(['Shelly', '2027-01-01', 'Set the base price of Harbour House to 180', 'We never go under 200', 'Order soap'].every(w => says.includes(w)), says); assert.ok(says.indexOf('Harbour House to 180') < says.indexOf('Order soap'));
  assert.ok(!(await d.told({ id: 5, handle: 'Shelly' }, { keep: t => !t.includes('200') })).includes('Harbour')); assert.deepStrictEqual([await d.told({ id: 6, handle: 'Bo' }), await d.told(null)], ['', '']);
});

test('just this was declined: the same done with the same things, whatever the order they are said in', async () => {
  const given = { home: 'HarbourHouse', nights: [{ from: '2027-01-20', to: '2027-01-22' }], price: 180 }, no = was(1, 'Set a price', { with: facts(given), said: 'Too low' }), d = D({ declined: async () => [no] }), me = { id: 5, handle: 'Shelly' }, ask = (w, more) => d.before(me, { tells: 70, tool: 'set_price', with: w, ...more });
  const hit = await ask({ price: 180, nights: [{ to: '2027-01-22', from: '2027-01-20' }], home: 'HarbourHouse' }); assert.ok(hit && hit.says.includes('Too low') && hit.says.includes('Shelly') && hit.key);
  assert.deepStrictEqual([await ask({ ...given, price: 200 }), await ask(given, { tells: 71 }), await d.before(null, { tells: 70, tool: '', with: given })], [null, null, null]);
  const tool = D({ declined: async () => [was(0, 'Send', { tells: 0, tool: 'send_mail', with: [] })] }); assert.ok(await tool.before(me, { tells: 0, tool: 'send_mail', with: null })); assert.strictEqual(await tool.before(me, { tells: 0, tool: 'send_text', with: null }), null);
});
