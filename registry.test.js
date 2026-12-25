// Writing on the ledger what the code needs (registry.js), and what waits to be written (tray.js): nothing is written twice,
// nothing where the ledger ever held it, and a database that is away is waited for. Run: node registry.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
process.env.REGISTRY_WAIT_MS = '1';
const assert = require('assert'), registry = require('./registry'), born = require('./born'), tray = require('./tray');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
const OWNER = 1, ENTITY = 12274, INCLUDE = 4230;

// a ledger that holds entities by the handles they were born with, and links [parent, child]
function ledger(held = {}, linked = [], fail = 0) {
  const w = { held: { shervin: OWNER, ...held }, linked: linked.map(x => x.join(':')), wrote: [], locks: 0, undone: 0, next: 1000, fail };
  const answer = (sql, args = []) => {
    if (w.fail > 0) { w.fail--; throw Object.assign(new Error('Connection terminated unexpectedly'), { code: '57P01' }); }
    if (/^SELECT DISTINCT lower/.test(sql)) return args[0].map(h => h.slice(1)).filter(h => w.held[h]).map(handle => ({ handle }));
    if (/^SELECT DISTINCT entity_in/.test(sql)) return w.linked.filter(k => args[1].map(String).includes(k.split(':')[0]) && args[2].map(String).includes(k.split(':')[1])).map(k => ({ k }));
    if (/advisory/.test(sql)) { w.locks++; return []; }
    if (sql === 'ROLLBACK') { w.undone++; return []; }
    if (/mench\.append/.test(sql)) { w.wrote.push(args); if (args[2] === ENTITY && typeof args[3] === 'string') { const h = args[3].split('\n')[0].slice(1).toLowerCase(); w.held[h] = ++w.next; return [{ id: w.next }]; } w.linked.push(args[3] + ':' + args[4]); return [{ id: ++w.next }]; }
    if (/AS born/.test(sql)) return (args.find(Array.isArray) || []).map(h => String(h).replace(/^@/, '').toLowerCase()).filter(h => w.held[h]).map(h => ({ born: h, id: w.held[h], live: true }));
    return [];
  };
  const query = async (sql, args) => ({ rows: answer(sql, args) });
  w.pool = { query, connect: async () => ({ query, release() {} }) };
  born.forget(); return w;
}
const want = { entities: [{ handle: 'NewList', name: 'New list', cover: 'far fa-list', bio: 'What it is.', under: [['Menus', 3]] }, { handle: 'NewEntry', name: 'New entry', cover: 'far fa-star', under: [['NewList', 1, 'first']] }], links: [['Menus', 'OldEntry', 9]] };

test('what the ledger lacks is written once, as its owner, each entity under its parents and every link after them', async () => {
  const w = ledger({ menus: 50, oldentry: 51 }), n = await registry.write(w.pool, { domain: 7, ...want });
  assert.deepStrictEqual(n, { entities: 2, links: 3, changes: 0 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, ENTITY, '@NewList\nfar fa-list\nNew list\nWhat it is.'], [7, OWNER, INCLUDE, 50, 1001, 3, null], [7, OWNER, ENTITY, '@NewEntry\nfar fa-star\nNew entry'], [7, OWNER, INCLUDE, 1001, 1003, 1, 'first'], [7, OWNER, INCLUDE, 50, 51, 9, null]]);
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, ...want }), { entities: 0, links: 0, changes: 0 }); assert.strictEqual(w.locks, 1, 'the ledger was locked with nothing to write');
});
test('an entity that names whose it is is written as theirs, with where it stands, and the others as the site', async () => {
  const w = ledger({ menus: 50 }), entities = [{ handle: 'OfTheSite', name: 'a', cover: '', under: [['Menus', 1]] }, { by: 'Shervin', handle: 'OfHis', name: 'b', cover: '', under: [['Menus', 2]] }];
  await registry.write(w.pool, { domain: 7, creator: 7, by: '', entities });
  assert.deepStrictEqual(w.wrote.map(x => x[1]), [7, 7, OWNER, OWNER]);
});
test('a handle the ledger ever held, and a placement it ever held, are not written again', async () => {
  const w = ledger({ menus: 50, oldentry: 51, newlist: 60 }, [[50, 51]]), n = await registry.write(w.pool, { domain: 7, ...want });
  assert.deepStrictEqual(n, { entities: 1, links: 1, changes: 0 }); assert.strictEqual(w.wrote[1][3], 60);
});
test('a parent the ledger does not hold is said, and the rest is written', async () => {
  const w = ledger({ oldentry: 51 }), said = [], n = await registry.write(w.pool, { domain: 7, ...want, log: m => said.push(m) });
  assert.deepStrictEqual(n, { entities: 2, links: 1, changes: 0 }); assert.strictEqual(said.length, 2); assert.ok(/@NewList was not placed under @Menus/.test(said[0]), said[0]);
});
test('a description that a change of the code makes untrue is said anew, once, and only where the entity still says it', async () => {
  const w = ledger({ aifeatures: 70, threadmemory: 71 }), held = [{ id: 70, version: 700, handle: 'AIFeatures', name: 'AI Features', cover: 'far fa-wand', bio: 'What your AI does. Each is on. It costs you.' }, { id: 71, version: 710, handle: 'ThreadMemory', name: 'Thread Memory', cover: '', bio: 'Somebody wrote this anew.' }];
  const was = w.pool.query, query = async (sql, args) => /^SELECT id, version, handle, name/.test(sql) ? { rows: held.filter(u => args[0].includes(u.id)).map(u => ({ ...u })) } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  const changes = [{ handle: 'AIFeatures', was: 'Each is on.', now: 'None is on until you turn it on.' }, { handle: 'ThreadMemory', was: 'written by your Default AI', now: 'written by whoever you choose' }];
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, changes }), { entities: 0, links: 0, changes: 1 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, ENTITY, 70, 700, '@AIFeatures\nfar fa-wand\nAI Features\nWhat your AI does. None is on until you turn it on. It costs you.']], 'a new version of the one entity, which names the version it replaces');
  held[0].bio = 'What your AI does. None is on until you turn it on. It costs you.'; const locks = w.locks;
  const n = w.wrote.length; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: [{ handle: 'AIFeatures', was: 'AI Features', now: 'What AI does by itself' }] })).changes, 1); assert.strictEqual(w.wrote[n][5].split('\n')[2], 'What AI does by itself', 'a name is said anew the same way'); w.wrote.length = n; w.locks = locks;
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, changes }), { entities: 0, links: 0, changes: 0 }); assert.strictEqual(w.locks, locks, 'the ledger was locked with nothing to write');
  const more = [{ handle: 'AIFeatures', was: 'It costs you.', now: 'It costs you. You see how much.' }]; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: more })).changes, 1);
  held[0].bio = 'It costs you. You see how much.'; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: more })).changes, 0, 'a sentence added after another is added once');
});
test('a link that takes the place of another is written over it in one chain, once, and not where that one is gone', async () => {
  const w = ledger({ power: 50, app: 51, groups: 52 }, [[50, 51]]), links = [['Power', 'Groups', null, null, 'App']]; let there = [{ id: 77, num: '4' }];
  const ask = w.pool.query, over = async (sql, args) => /^SELECT l\.id, l\.num FROM mench\.links l/.test(sql) ? { rows: args[0] === 50 && args[1] === 51 ? there : [] } : ask(sql, args);
  w.pool = { query: over, connect: async () => ({ query: over, release() {} }) };
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, links }), { entities: 0, links: 1, changes: 0 }); assert.deepStrictEqual(w.wrote, [[7, OWNER, INCLUDE, 50, 52, '4', null, 77]]);
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, links }), { entities: 0, links: 0, changes: 0 }, 'moved twice');
  there = []; w.linked = []; w.wrote = []; assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, links }), { entities: 0, links: 0, changes: 0 }); assert.deepStrictEqual(w.wrote, [], 'what somebody took out by hand was put back');
});
test('a database that is away is waited for; any other trouble takes everything back', async () => {
  const w = ledger({ menus: 50, oldentry: 51 }, [], 2), said = []; assert.strictEqual((await registry.write(w.pool, { domain: 7, ...want, log: m => said.push(m) })).entities, 2); assert.strictEqual(said.length, 1);
  const x = ledger({ menus: 50, oldentry: 51 }); x.pool.connect = async () => ({ query: async sql => { if (/mench\.append/.test(sql)) throw new Error('refused'); return x.pool.query(sql, [[]]); }, release() {} });
  await assert.rejects(() => registry.write(x.pool, { domain: 7, ...want }), /refused/); assert.strictEqual(x.undone, 1);
});
test('a text said again is asked for among the entities that are there, and what is said no more leaves a hundred at a time, all of it or none', async () => {
  const w = ledger({ menus: 50, oldentry: 51 }), asked = []; const query = w.pool.query; w.pool.query = async (sql, args) => { asked.push(sql); return query(sql, args); };
  await registry.write(w.pool, { domain: 7, ...want, again: true }); assert.ok(asked.some(x => /^SELECT DISTINCT lower/.test(x) && /JOIN mench\.entities u ON u\.id = c\.entity_in/.test(x)), 'a handle whose entity is gone counts as held');
  const turns = [[{ version: 9, links: [7, 8] }, { version: 12, links: [11] }], []], wrote = [], which = { domain: 7, creator: 7, named: '^Say', root: 50, keep: [3] };
  const go = refuse => { let turn = 0; const run = async (sql, args) => { if (/^WITH lists/.test(sql)) return { rows: turns[turn] || [] }; if (/mench\.append/.test(sql)) { if (refuse) throw new Error('refused'); wrote.push(args); turn++; } if (sql === 'ROLLBACK') wrote.push('back'); return { rows: [] }; };
    return registry.leave({ query: run, connect: async () => ({ query: run, release() {} }) }, which); };
  assert.strictEqual(await go(), 2); assert.deepStrictEqual(wrote, [[7, 7, [7, 8, 9, 11, 12]]], 'its links first, then itself'); await assert.rejects(() => go(true), /refused/); assert.strictEqual(wrote[1], 'back');
});
test('what waits to be written is whole: every entity has a handle, a name and a picture, and no handle is there twice', () => {
  const all = [...tray.entities, ...Object.entries(tray.texts).map(([handle, name]) => ({ handle, name, cover: 'far fa-text' }))], seen = new Set();
  for (const u of all) { assert.ok(/^[A-Za-z0-9]{1,55}$/.test(u.handle), u.handle); assert.ok(u.name && u.cover, '@' + u.handle + ' has no name or picture'); assert.ok(!seen.has(u.handle.toLowerCase()), '@' + u.handle + ' twice'); seen.add(u.handle.toLowerCase()); }
});
test('a type of link that waits stands under one of the four kinds: the database refuses a link of any other', () => {
  const { KIND } = require('./publish'), kinds = [...Object.keys(KIND), ...Object.values(KIND).map(String)];
  for (const u of tray.entities) { const under = (u.under || []).map(x => String(x[0]).toLowerCase()); if (under.includes('hiddentransaction')) assert.ok(under.some(h => kinds.includes(h)), '@' + u.handle + ' is a type of link: place it under Follows, Views, Mentions or Ideas too'); }
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('registry: ' + passed + ' tests passed'); })();
