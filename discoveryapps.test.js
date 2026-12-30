// Which app a tree opens in: whose choice goes before whose, and that a closed app opens nothing (discoveryapps.js). No database. Run: node discoveryapps.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits } = require('./tools/standin'), born = require('./born'), menus = require('./menus'), { INCLUDE, PIN_ENTITY } = require('./ids'), of = require('./discoveryapps');
const LIST = 90, SLIDE = 44172, TREE = 44328, HOME = 2738, SITE = 500, BOB = 7, DANA = 8, ANN = 9;
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]);

// a ledger that holds the list with its two apps, and who stands under which
function ledger(chose = {}, { listed = [SLIDE, TREE], closed = [] } = {}) {
  born.idOf = async (q, h) => (h === 'DiscoveryApps' ? LIST : 0);
  const links = [...listed.map((u, i) => ({ type: INCLUDE, entity_in: LIST, entity_out: u, num: i + 1 })), ...Object.entries(chose).map(([who, app]) => ({ type: who === String(ANN) ? PIN_ENTITY : INCLUDE, entity_in: app, entity_out: Number(who) }))];
  const q = async (sql, args) => links.filter(fits(sql, args, 'l')).map(l => (/AS born/.test(sql) ? { id: l.entity_out, born: l.entity_out === SLIDE ? 'slide' : 'tree' } : { id: l.entity_in }));
  return of({ q, closed: b => closed.includes(b) });
}

test('where nobody chose, it is the first of the list', async () => { const l = ledger(); assert.deepStrictEqual([await l.on(SITE, HOME), await l.on(HOME, HOME), await l.of(BOB)], ['slide', 'slide', '']); });
test('a site chooses for whoever chose none, and the home site for the sites that chose none', async () => {
  const l = ledger({ [HOME]: TREE }); assert.deepStrictEqual([await l.on(HOME, HOME), await l.on(SITE, HOME)], ['tree', 'tree']);
  const m = ledger({ [HOME]: TREE, [SITE]: SLIDE }); assert.deepStrictEqual([await m.on(HOME, HOME), await m.on(SITE, HOME)], ['tree', 'slide']);
});
test('a member chooses for themselves, placed under the app or pinned there', async () => { const l = ledger({ [BOB]: TREE, [ANN]: TREE }); assert.deepStrictEqual([await l.of(BOB), await l.of(ANN), await l.of(DANA), await l.on(SITE, HOME)], ['tree', 'tree', '', 'slide']); });
test('an app that is closed opens nothing, whoever chose it', async () => {
  const l = ledger({ [BOB]: SLIDE, [SITE]: SLIDE }, { closed: ['slide'] }); assert.deepStrictEqual([await l.of(BOB), await l.on(SITE, HOME)], ['', 'tree']);
  assert.strictEqual(await ledger({}, { closed: ['slide', 'tree'] }).on(SITE, HOME), '', 'with none left, the page has its own way out');
});
test('a list that is not there chooses nothing', async () => { const l = ledger({ [BOB]: TREE }, { listed: [] }); assert.deepStrictEqual([await l.of(BOB), await l.on(SITE, HOME)], ['', '']); });
test('every app of the list has a way to show a walk, and the page asks for each at its own address', () => {
  const page = require('./pageparts').code(), looks = /const FX_LOOKS = \{([\s\S]*?)\n/.exec(page)[1], keys = Object.keys(menus.MENUS.DiscoveryApps);
  assert.deepStrictEqual(keys.sort(), ['slide', 'tree']); for (const k of keys) assert.ok(new RegExp('\\b' + k + ': \\{ view: \'(\\w+)\'').test(looks), k + ' has no look (FX_LOOKS, apps/44328.page.js)');
  for (const [, view] of looks.matchAll(/view: '(\w+)'/g)) assert.ok(new RegExp('views\\.' + view + ' = on =>').test(page), 'no page at the address of ' + view);
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('discoveryapps: ' + passed + ' tests passed'); })();
