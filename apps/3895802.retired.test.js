// The AI models their makers shut down, and who answers in their place (apps/3895802.retired.js). Run: node apps/3895802.retired.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), born = require('../born'), retirement = require('./3895802.retired'), replying = require('./3467924.replies'), featuresOf = require('./3895805');
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]);
const { over, dayOf, today } = retirement, DAY = today(), AT = { retiredon: 1, replacedby: 2, othermodelids: 3 };
const known = rows => new Map(rows.map(([id, day, next = 0, also = '']) => [id, { day, next, also }]));

// a Mench that holds these links, [field, model, value], and what is written on it
function world(links, handles = {}) {
  const w = { links: links.map(([entity_in, entity_out, value], i) => ({ id: 100 + i, type: 4230, entity_in, entity_out, value })), wrote: [] };
  const run = async (sql, args) => writes(sql, args, c => { w.wrote.push([c.site, c.by, c.type, c.entity_in, c.entity_out, c.value, c.replaces || null]); return 900; }) || w.links.filter(fits(sql, args)).reverse().slice(0, 1);
  const q = async (sql, args) => /AS h FROM mench\.active_entities/.test(sql) ? args[0].filter(h => handles[h]).map(h => ({ id: handles[h], h })) : /FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql) ? [{ handle: 'M' + args[0], name: 'Model ' + args[0] }] : w.links.filter(fits(sql, args));
  return Object.assign(w, { of: retirement({ q, write: work => work(run) }) });
}

test('a model is retired from its day on, and answered by the one that took its place, and that one\'s by whoever took its own', () => {
  const of = known([[10, '2026-12-11', 20], [11, '2027-01-14', 21], [12, '2026-10-23'], [20, '2026-12-25', 30], [40, '', 41], [50, '2026-01-01', 51], [51, '2026-02-01', 50]]);
  assert.deepStrictEqual([...over(of, '2026-12-25')], [[10, 30], [12, 0], [20, 30], [50, 0], [51, 0]]);
  assert.deepStrictEqual([...over(of, '2026-12-10')], [[12, 0], [50, 0], [51, 0]], 'the day before it answers as ever');
  assert.deepStrictEqual(['2026-12-11', ' 2026-12-11T10:00:00Z', 'soon', '', null].map(dayOf), ['2026-12-11', '2026-12-11', '', '', '']);
});
test('it is read from Mench, the model in its place by its number or by its handle', async () => {
  const w = world([[1, 10, '2026-12-11'], [2, 10, '@20'], [1, 11, '2027-01-14'], [2, 11, '@GPT6Luna'], [3, 12, 'gemini-nano-banana-2']], { gpt6luna: 21 }), all = await w.of.all();
  assert.deepStrictEqual([...all], [[10, { day: '2026-12-11', next: 20, also: '' }], [11, { day: '2027-01-14', next: 21, also: '' }], [12, { day: '', next: 0, also: 'gemini-nano-banana-2' }]]);
  assert.deepStrictEqual([...await w.of.also([{ id: 12, model: 'Gemini-3.1-flash-image' }, { id: 10, model: 'gpt-5' }])], [['gemini-3.1-flash-image', 'gemini-nano-banana-2']]);
  assert.deepStrictEqual([await w.of.said(10), await w.of.said(12)], [{ day: '2026-12-11', over: DAY >= '2026-12-11' || undefined, next: { handle: 'M20', name: 'Model 20' } }, null]);
});
test('the day a maker gives is written once, as whoever looked; one its list has no more ends today where the maker does not know it', async () => {
  const rows = [10, 11, 12, 13, 14, 15].map(id => ({ id, handle: 'M' + id, name: 'Model ' + id, model: 'm-' + id })), w = world([[1, 11, '2099-01-14'], [1, 13, '2098-01-01']]), asked = [];
  const list = { offered: [{ id: 'm-10', last: '2099-04-01' }, { id: 'm-11', last: '2099-01-14' }, { id: 'm-12' }, { id: 'm-13', last: '2099-01-01' }], still: id => id === 'm-14', gone: async id => { asked.push(id); return true; } };
  assert.deepStrictEqual((await w.of.ends({ id: 7 }, { id: 8 }, rows, list)).map(e => [e.model, e.day]), [['m-10', '2099-04-01'], ['m-13', '2099-01-01'], ['m-15', DAY]]);
  assert.deepStrictEqual(asked, ['m-15'], 'only one the list has no more is asked for'); assert.deepStrictEqual(w.wrote, [[7, 8, 4230, 1, 10, '2099-04-01', null], [7, 8, 4230, 1, 13, '2099-01-01', 101], [7, 8, 4230, 1, 15, DAY, null]], 'a day that moved takes the place of the one before');
  const quiet = world([]); assert.deepStrictEqual(await quiet.of.ends({ id: 7 }, { id: 8 }, rows, { ...list, offered: [], days: true }), [], 'a list that says the day of each ends none without one'); assert.strictEqual(quiet.wrote.length, 0);
  assert.deepStrictEqual(await quiet.of.ends({ id: 7 }, { id: 8 }, rows, { ...list, offered: [], gone: async () => false }), [], 'nor one its maker still knows');
});
test('a reply to what a retired model wrote is asked of the one in its place, and whoever chose it in their AI Settings is answered by that one', async () => {
  assert.deepStrictEqual(replying.plans([10], [{ id: 10, handle: 'Old', name: 'Old', app: 4, kind: 'chat', model: 'm-20', listed: true, as: 20 }]), [{ id: 10, handle: 'Old', name: 'Old', app: 4, kind: 'chat', model: 'm-20', listed: true, how: 'version', as: 20 }]);
  const app = { id: 4, handle: 'Maker', name: 'Maker', service: {} };
  const features = featuresOf({ q: async () => [], idsOf: async () => ({}), write: async () => {}, add: async () => {}, apps: async () => [app], connections: async () => [{ id: 5, app: 4 }], versions: async () => [{ id: 30, handle: 'First', name: 'First', model: 'm-30' }, { id: 20, handle: 'New', name: 'New', model: 'm-20', was: [10] }], REMOVAL: 0, Say: Error, Refuse: Error });
  const got = await features.resolve({ id: 1 }, 10); assert.deepStrictEqual([got.model, got.handle, got.how], ['m-20', 'New', 'chosen']);
});
(async () => {
  const was = born.idsOf; born.idsOf = async () => AT;
  for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n' + (e.stack || e)); process.exitCode = 1; } }
  born.idsOf = was; console.log('retired models: ' + passed + ' tests passed');
})();
