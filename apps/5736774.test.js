// Tests for the page of an entity: what the server lists on it (apps/5736774.js) and how it shows (apps/5736774.page.js, page/profilelists.js).
// Run: node apps/5736774.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js'), own = read('apps/5736774.js'), lists = read('page/profilelists.js');
let n = 0; const all = [], test = (name, fn) => all.push([name, fn]);

/* They were on it, as links of a kind (@SubSpace) that stood in neither of Mench's two lists of what an entity's page
   shows, and nothing said that a kind was left out */
const cut = (from, to) => { const a = server.indexOf(from), b = server.indexOf(to, a); assert.ok(a > 0 && b > a, from + ' is not in server.js'); return server.slice(a, b); };
const sides = ({ listed, follows, hidden }) => new Function('under', 'pub', 'q', 'hiddenTypes', 'social', 'LEGEND',
  cut('const sideTypes = async', 'async function countsOf(') + 'return { sideTypes, followTypes };')(
  async id => (listed[id] || []).map(x => ({ id: x })), { types: async () => ({ kinds: [{ key: 'views', types: [{ id: 90 }] }, { key: 'follows', types: follows.map(id => ({ id })) }] }) }, null, async () => new Set(hidden),
  { TYPE: { follow: 2, mute: 3, block: 4, seenEntity: 5, listedEntity: 6 } }, { followers: 'down', followings: 'up' });
test('every kind of link between two entities is on the page of both, whether Mench lists it there or not, but the ones it hides', async () => {
  const { sideTypes, followTypes } = sides({ listed: { up: [1, 2, 8], down: [1, 2, 3, 4, 5, 6, 8] }, follows: [1, 2, 3, 4, 5, 6, 7, 8, 9], hidden: [3, 4, 5, 6, 8, 9] });
  assert.deepStrictEqual(await sideTypes('up'), [1, 2, 8, 7], 'the ones listed, then 7, which nobody listed; 8 is hidden and listed, so its member sees it; 9 is hidden and not listed');
  assert.deepStrictEqual(await sideTypes('down'), [1, 2, 3, 4, 8, 7], 'and no impression, listed or not');
  assert.deepStrictEqual([await followTypes(false), await followTypes(true)], [[2], [1, 2, 8, 7]], 'the counts, the search and the order by hand go by the same kinds');
});
test('both lists of the page are made of it, and nothing else reads what Mench lists there', () => {
  for (const [side, shape] of [['followings', 'up'], ['followers', 'down']])
  assert.strictEqual((server + own).split('under(LEGEND.follow').length - 1, 0, 'a list of kinds is read past sideTypes');
});
test('a line says the place its link holds, and administrators are led to the kinds of link the page leaves out', () => {
  const page = new Function('W', 'n', 'esc', 'pic', 'Hx', 'urlOf', lists.slice(lists.indexOf('  const placeOf = '), lists.indexOf('\n  const relRow = ')) + '\n' + lists.slice(lists.indexOf('  const restOf = '), lists.indexOf('  // A list is drawn by what it is made of:')) + '\nreturn { placeOf, restOf };')(
    k => ({ interactionnumber: 'Interaction Number' })[k], String, String, () => '', (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), p => '/' + p);
  assert.strictEqual(page.placeOf({ num: 3000 }), '<span class="dim">Interaction Number 3000</span>'); assert.strictEqual(page.placeOf({ num: -1 }).includes('Interaction Number -1'), true, 'one put before the first stands below zero'); assert.strictEqual(page.placeOf({}), '');
  const rest = page.restOf({ handle: 'Ops', shape: 'down', rest: [{ id: 7, name: 'Invited', count: 2 }] }); assert.ok(rest.includes('/history?up=Ops&type=7&state=live') && rest.includes('>Invited</a> 2'), rest);
  assert.ok(page.restOf({ handle: 'Ops', shape: 'up', rest: [{ id: 7, name: 'Invited', count: 2 }] }).includes('/history?down=Ops&')); assert.strictEqual(page.restOf({ handle: 'Ops', shape: 'down' }) + page.restOf({ handle: 'Ops', shape: 'down', rest: [] }), '');
});
test('a value that is one entity, by its number, is said by the handle it has today, and every other value as it was typed', async () => {
  const a = own.indexOf('    const tied = '), b = own.indexOf("\n    if (['entities', 'up'", a); assert.ok(a > 0 && b > a);
  const say = async (shape, values) => { const out = { rows: values.map(value => ({ value })) }; await new Function('k', 'out', 'lookup', 'named', 'return (async () => {' + own.slice(a, b) + '})()')({ shape }, out, async texts => texts.map(t => t.slice(1)), (t, names) => names.includes(t.slice(1)) ? '@MirrorPricing' : t); return out.rows.map(r => r.value); };
  assert.deepStrictEqual(await say('up', ['@123', 'Flat @5450', '', undefined, '@Ana', '12']), ['@MirrorPricing', 'Flat @5450', '', undefined, '@Ana', '12']); assert.deepStrictEqual(await say('views', ['@123']), ['@123']);
});
test('the line that says what a link is stands in a row on every page: no app names a box of its own the same', () => {
  // the box of Context must not wear that line's class: it once stood the line in a column on every page of an entity
  const css = require('../pageparts').styles(); assert.strictEqual((css.match(/^\.ctx \{/gm) || []).length, 1); assert.ok(!/class="ctx"/.test(read('apps/7723776.page.js')));
});
(async () => { for (const [name, fn] of all) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } }
  console.log(process.exitCode ? 'the page of an entity: some tests failed' : 'the page of an entity: ' + n + ' tests passed'); })();
