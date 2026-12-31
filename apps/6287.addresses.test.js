// Where an address leads that an app had before (hadAddress in apps/6287.js). Run: node apps/6287.addresses.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), store = require('./6287'), born = require('../born'), { MENUS } = require('./7748583'), { ENTITY } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a Mench of a few entities: [its number, every handle it had, the last one last], each named after the one before it; and what stands under what: [the list, what it lists, what the link says]
const HOME = 6287, ENTITIES = [[HOME, 'apps', 'Marketplace'], [10, 'Workspaces', 'Teams', 'Projects'], [11, 'doc', 'Documents'], [12, 'messages', 'Messages'], [13, 'Notifications'], [14, 'Context'], [15, 'ContextHub'], [16, 'AppViews', 'Apps'], [17, 'Ann', 'Anna'], [18, 'Supplies'], [19, 'StockCount'], [30, 'AppsThatBecameAnother'], [31, 'AppsTabs'], [32, 'Gone', 'GoneNow']];
const UNDER = [[HOME, 10], [HOME, 11], [HOME, 12], [HOME, 14], [30, 13, '@12'], [30, 15, '@14'], [31, 16]], MERGED = new Map([[19, 10]]), now = id => ENTITIES.find(e => e[0] === id).slice(-1)[0], first = id => ENTITIES.find(e => e[0] === id)[1].toLowerCase();
const live = ENTITIES.map(e => e[0]).filter(id => !MERGED.has(id) && id !== 32), row = id => ({ id, handle: now(id), born: first(id), name: now(id), app: id === HOME || UNDER.some(([at, x]) => at === HOME && x === id) });
const q = async (sql, args = []) => {
  if (/AS born, c\.id/.test(sql)) return args[0].map(h => h.slice(1)).flatMap(b => live.filter(id => first(id) === b).map(id => ({ id, born: b, live: true })));
  if (/lower\(left\(split_part\(c\.value/.test(sql)) { const want = args.find(Array.isArray) && args.filter(Array.isArray).find(a => String(a[0]).startsWith('@')); return ENTITIES.flatMap(([id, ...names]) => names.map((h, i) => ({ id: i * 100 + ENTITIES.findIndex(e => e[0] === id), entity_in: id, intent_in: null, name: '@' + h.toLowerCase() }))).filter(r => want.includes(r.name)); }
  if (/c\.entity_out AS into/.test(sql)) return [...MERGED].filter(([id]) => args.some(a => Array.isArray(a) && a.map(Number).includes(id))).map(([id, into]) => ({ id, into }));
  if (/^SELECT id FROM mench\.active_entities/.test(sql.trim())) return args.flat().filter(id => live.includes(Number(id))).map(id => ({ id }));
  if (/ AS app FROM mench\.active_entities/.test(sql.replace(/\s+/g, ' '))) return args.map(Number).filter(id => id !== HOME || args.filter(x => Number(x) === HOME).length > 1).filter(id => live.includes(id)).slice(0, 1).map(row);
  if (/l\.entity_in AS at/.test(sql)) return UNDER.filter(([at]) => args[0].map(Number).includes(at)).map(([at, id, value = null]) => ({ ...row(id), at, value }));
  return []; };
(async () => {
  born.forget(); assert.strictEqual(MENUS.AppsTabs.views, 'AppViews'); assert.ok(ENTITY);
  const { hadAddress, lookApps } = store({ APPS_HOME: HOME, EMAIL: 1, PHONE: 2, ai: { apps: async () => [] }, q }); await lookApps(); const to = async (...names) => Promise.all(names.map(hadAddress));
  await test('an app that was renamed is found by every name it had, in any spelling, and one merged into another by its own', async () => { assert.deepStrictEqual(await to('workspaces', 'Teams', 'DOC', 'stockcount'), ['Projects', 'Projects', 'Documents', 'Projects']); });
  await test('an app that is in another now leads to the one its link names', async () => { assert.deepStrictEqual(await to('notifications', 'contexthub'), ['Messages', 'Context']); });
  await test('a part of an app leads to that app, though what it is called was the name of the app itself once', async () => { assert.deepStrictEqual(await to('apps'), ['Marketplace']); });
  await test('nothing leads to an address that is the app\'s own already, and what is no app leads nowhere', async () => { assert.deepStrictEqual(await to('projects', 'marketplace', 'messages', 'ann', 'anna', 'supplies', 'gone', 'nobody', ''), ['', '', '', '', '', '', '', '', '']); });
  console.log('addresses of before: ' + passed + ' tests passed');
})();
