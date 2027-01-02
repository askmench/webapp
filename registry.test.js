// Writing on Mench what the code needs (registry.js), and what waits to be written (tray.js): nothing is written twice,
// nothing where Mench ever held it, and a database that is away is waited for. Run: node registry.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
process.env.REGISTRY_WAIT_MS = '1';
const assert = require('assert'), { writes } = require('./tools/standin'), registry = require('./registry'), born = require('./born'), tray = require('./tray'), { MENCH } = require('./ids');
let passed = 0; const waiting = [];
const test = (name, fn) => waiting.push([name, fn]);
const OWNER = 1, ENTITY = 12274, INCLUDE = 4230;

// a Mench that holds entities by the handles they were born with, and links [parent, child]
function world(held = {}, linked = [], fail = 0) {
  const w = { held: { ...held }, linked: linked.map(x => x.join(':')), left: [], wrote: [], locks: 0, undone: 0, next: 1000, fail };
  const answer = (sql, args = []) => {
    if (w.fail > 0) { w.fail--; throw Object.assign(new Error('Connection terminated unexpectedly'), { code: '57P01' }); }
    if (/^SELECT DISTINCT substr\(n\.line, 2\) AS handle/.test(sql)) return args[0].map(h => h.slice(1)).filter(h => w.held[h]).map(handle => ({ handle }));
    if (/^SELECT c\.entity_in \|\| ':'/.test(sql)) return [...w.linked.map(k => ({ k, last: 900, live: true })), ...w.left].filter(r => args[1].map(String).includes(r.k.split(':')[0]) && args[2].map(String).includes(r.k.split(':')[1]));
    if (/advisory/.test(sql)) { w.locks++; return []; }
    if (/^SELECT entity_creator AS creator FROM mench\.active_entities/.test(sql)) return args[0] === MENCH ? [{ creator: OWNER }] : [];      // (the owner: who wrote the entity of the home site)
    if (sql === 'ROLLBACK') { w.undone++; return []; }
    const wrote = writes(sql, args, c => { w.wrote.push(Object.values(c)); if (c.type === ENTITY) { if (!c.replaces) w.held[c.value.split('\n')[0].slice(1).toLowerCase()] = w.next + 1; } else w.linked.push(c.entity_in + ':' + c.entity_out); return ++w.next; }); if (wrote) return wrote;
    if (/AS born/.test(sql)) return (args.find(Array.isArray) || []).map(h => String(h).replace(/^@/, '').toLowerCase()).filter(h => w.held[h]).map(h => ({ born: h, id: w.held[h], live: true }));
    return [];
  };
  const query = async (sql, args) => ({ rows: answer(sql, args) });
  w.pool = { query, connect: async () => ({ query, release() {} }) };
  born.forget(); return w;
}
const want = { entities: [{ handle: 'NewList', name: 'New list', cover: 'far fa-list', bio: 'What it is.', under: [['Menus', 3]] }, { handle: 'NewEntry', name: 'New entry', cover: 'far fa-star', under: [['NewList', 1, 'first']] }], links: [['Menus', 'OldEntry', 9]] };

test('what Mench lacks is written once, as its owner, each entity under its parents and every link after them', async () => {
  const w = world({ menus: 50, oldentry: 51 }), n = await registry.write(w.pool, { domain: 7, ...want });
  assert.deepStrictEqual(n, { entities: 2, links: 3, changes: 0 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, ENTITY, '@NewList\nfar fa-list\nNew list\nWhat it is.'], [7, OWNER, INCLUDE, 50, 1001, 3], [7, OWNER, ENTITY, '@NewEntry\nfar fa-star\nNew entry'], [7, OWNER, INCLUDE, 1001, 1003, 1, 'first'], [7, OWNER, INCLUDE, 50, 51, 9]]);
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, ...want }), { entities: 0, links: 0, changes: 0 }); assert.strictEqual(w.locks, 1, 'Mench was locked with nothing to write');
});
test('asked only whether Mench holds all of it, it says where something is missing, and writes nothing', async () => {
  const w = world({ menus: 50, oldentry: 51 }); assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, dry: true, ...want }), { entities: 0, links: 0, changes: 0, missing: true }); assert.deepStrictEqual([w.wrote, w.locks], [[], 0]);
  for (const one of [{ entities: [want.entities[0]] }, { links: want.links }]) assert.strictEqual((await registry.write(w.pool, { domain: 7, dry: true, ...one })).missing, true);
  await registry.write(w.pool, { domain: 7, ...want }); const wrote = w.wrote.length;
  for (const one of [want, { entities: [want.entities[1]] }, { links: want.links }]) assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, dry: true, ...one }), { entities: 0, links: 0, changes: 0 }); assert.strictEqual(w.wrote.length, wrote);
});
test('an entity laid before the one it stands under is placed there as well, once that is written', async () => {
  const w = world({ menus: 50 }), said = [], n = await registry.write(w.pool, { domain: 7, entities: [want.entities[1], want.entities[0]], log: m => said.push(m) });
  assert.deepStrictEqual([n, said], [{ entities: 2, links: 2, changes: 0 }, []]); assert.deepStrictEqual(w.wrote.pop(), [7, OWNER, INCLUDE, 1002, 1001, 1, 'first']);
});
test('what a link says may be an entity, by the handle it was born with', async () => {
  const w = world({ menus: 50, oldentry: 51, kind: 52 }); await registry.write(w.pool, { domain: 7, links: [['Menus', 'OldEntry', 9, '@@Kind']] }); assert.deepStrictEqual(w.wrote, [[7, OWNER, INCLUDE, 50, 51, 9, '@52']]);
  // of a new entity as well, and one that is written further down the list; where nobody ever had that handle nothing is written in its place, and that is said
  const v = world({ menus: 50, kind: 52 }), said = [], e = (handle, says) => ({ handle, name: handle, cover: '', under: [['Menus', 1, says]] }); await registry.write(v.pool, { domain: 7, entities: [e('One', '@@Kind'), e('Two', '@@Three'), e('Three', undefined), e('Four', '@@Nobody')], log: m => said.push(m) });
  assert.deepStrictEqual(v.wrote.filter(x => x[2] === INCLUDE).map(x => x.slice(4)), [[1001, 1, '@52'], [1004, 1], [1003, 1, '@1004']]); assert.deepStrictEqual(said, ['@Four was not placed under @Menus: Mench holds no @Nobody, which its link is to name']);
});
test('a handle Mench ever held, and a placement it ever held, are not written again', async () => {
  const w = world({ menus: 50, oldentry: 51, newlist: 60 }, [[50, 51]]), n = await registry.write(w.pool, { domain: 7, ...want });
  assert.deepStrictEqual(n, { entities: 1, links: 1, changes: 0 }); assert.strictEqual(w.wrote[1][3], 60);
});
test('a handle that another entity goes by is not written, and that is said', async () => {
  const w = world({ menus: 50, oldentry: 51 }), was = w.pool.query, said = [], query = async (sql, args) => /^SELECT DISTINCT substr\(n\.line, 2\) AS handle/.test(sql) ? { rows: [...(await was(sql, args)).rows, { handle: 'newlist' }] } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  await registry.write(w.pool, { domain: 7, entities: [want.entities[0]], log: m => said.push(m) }); assert.deepStrictEqual([w.wrote.length, said.length], [0, 1]); assert.match(said[0], /@NewList was not written: another entity goes by that handle/);
});
test('a parent Mench does not hold is said, and the rest is written', async () => {
  const w = world({ oldentry: 51 }), said = [], n = await registry.write(w.pool, { domain: 7, ...want, log: m => said.push(m) });
  assert.deepStrictEqual(n, { entities: 2, links: 1, changes: 0 }); assert.strictEqual(said.length, 2); assert.ok(/@NewList was not placed under @Menus/.test(said[0]), said[0]);
});
test('a description that a change of the code makes untrue is said anew, once, and only where the entity still says it', async () => {
  const w = world({ aifeatures: 70, threadmemory: 71 }), held = [{ id: 70, version: 700, handle: 'AIFeatures', name: 'AI Features', cover: 'far fa-wand', bio: 'What your AI does. Each is on. It costs you.' }, { id: 71, version: 710, handle: 'ThreadMemory', name: 'Thread Memory', cover: '', bio: 'Somebody wrote this anew.' }];
  const was = w.pool.query, query = async (sql, args) => /^SELECT id, version, handle, name/.test(sql) ? { rows: held.filter(u => args[0].includes(u.id)).map(u => ({ ...u })) } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  const changes = [{ handle: 'AIFeatures', was: 'Each is on.', now: 'None is on until you turn it on.' }, { handle: 'ThreadMemory', was: 'written by your Default AI', now: 'written by whoever you choose' }];
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, changes }), { entities: 0, links: 0, changes: 1 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, ENTITY, 70, '@AIFeatures\nfar fa-wand\nAI Features\nWhat your AI does. None is on until you turn it on. It costs you.', 700]], 'a new version of the one entity, which names the version it replaces');
  held[0].bio = 'What your AI does. None is on until you turn it on. It costs you.'; const locks = w.locks;
  const n = w.wrote.length; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: [{ handle: 'AIFeatures', was: 'AI Features', now: 'What AI does by itself' }] })).changes, 1); assert.strictEqual(w.wrote[n][4].split('\n')[2], 'What AI does by itself', 'a name is said anew the same way'); w.wrote.length = n; w.locks = locks;
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, changes }), { entities: 0, links: 0, changes: 0 }); assert.strictEqual(w.locks, locks, 'Mench was locked with nothing to write');
  const more = [{ handle: 'AIFeatures', was: 'It costs you.', now: 'It costs you. You see how much.' }]; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: more })).changes, 1);
  held[0].bio = 'It costs you. You see how much.'; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: more })).changes, 0, 'a sentence added after another is added once');
  held[0].bio = 'It costs you. Ask first. It costs you.'; await registry.write(w.pool, { domain: 7, changes: more }); assert.strictEqual(w.wrote.at(-1)[4].split('\n')[3], 'It costs you. You see how much. Ask first. It costs you.', 'and after the first, where that one stands twice'); held[0].bio = 'It costs you. You see how much.';
  // ...and once as well where a later change of the same words says what was added anew
  const then = [...more, { handle: 'AIFeatures', was: 'You see how much.', now: 'You are told.' }], at = w.wrote.length; assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: then })).changes, 1); held[0].bio = w.wrote[at][4].split('\n')[3]; assert.strictEqual(held[0].bio, 'It costs you. You are told.'); assert.strictEqual((await registry.write(w.pool, { domain: 7, changes: then })).changes, 0); held[0].bio = 'It costs you. You see how much.';
  // ...and not at all where it stands there worded a little differently: as somebody put it better since, or as a word in it was called when it was laid
  const long = [{ handle: 'AIFeatures', was: 'It costs you.', now: 'It costs you. Each answer says what it cost, in the currency the member chose in the settings of their own models.' }], says = async bio => { held[0].bio = bio; const k = w.wrote.length, { changes: n } = await registry.write(w.pool, { domain: 7, changes: long }); return n ? w.wrote[k][4].split('\n')[3] : 'as it is'; };
  assert.deepStrictEqual([await says('It costs you. Each answer says what it cost, in the currency the user chose in the settings of their own models.'), await says('It costs you. Each answer says at once what it cost, in the currency the member chose in the settings of their models.'), await says('It costs you. Each answer says what it took.')], ['as it is', 'as it is', long[0].now + ' Each answer says what it took.']); held[0].bio = 'It costs you. You see how much.';
  // the handle it goes by from then on comes with the words, where nobody has it
  const free = { taken: '' }, named = async (sql, args) => /SELECT (handle|hashtag) AS h /.test(sql) ? { rows: free.taken && args.flat().includes(free.taken) && /entities/.test(sql) ? [{ h: 'WhatAIDoes' }] : [] } : query(sql, args), told = []; w.pool.query = named; w.pool.connect = async () => ({ query: named, release() {} });
  const to = { domain: 7, changes: [{ handle: 'AIFeatures', was: 'AI Features', now: 'What AI Does', to: 'WhatAIDoes' }], log: m => told.push(m) }; await registry.write(w.pool, to); assert.strictEqual(w.wrote.at(-1)[4], '@WhatAIDoes\nfar fa-wand\nWhat AI Does\nIt costs you. You see how much.');
  free.taken = 'whataidoes'; await registry.write(w.pool, to); assert.strictEqual(w.wrote.at(-1)[4].split('\n')[0], '@AIFeatures'); assert.match(told.join(), /@AIFeatures keeps its handle: @WhatAIDoes is taken/);
  free.taken = ''; const alone = { domain: 7, changes: [{ handle: 'AIFeatures', to: 'WhatAIDoes' }] }; await registry.write(w.pool, alone); assert.strictEqual(w.wrote.at(-1)[4], '@WhatAIDoes\nfar fa-wand\nAI Features\nIt costs you. You see how much.', 'the handle alone');
  held[0].handle = 'WhatAIDoes'; assert.strictEqual((await registry.write(w.pool, alone)).changes, 0, 'and once'); held[0].handle = 'ChosenByHim'; assert.strictEqual((await registry.write(w.pool, alone)).changes, 0, 'one that somebody gave another handle since keeps it');
});
test('a handle that one gives up goes to another in the same start, whichever of the two is said first; and one whose new handle stays taken keeps its own', async () => {
  const held = [{ id: 80, version: 800, handle: 'Interfaces', name: 'Interfaces', cover: 'far fa-window', bio: 'Pages.' }, { id: 81, version: 810, handle: 'apps', name: 'Apps', cover: 'far fa-grid', bio: 'All of it.' }, { id: 82, version: 820, handle: 'Third', name: 'Third', cover: '', bio: '' }];
  const w = world({ appviews: 80, apps: 81, third: 82 }), was = w.pool.query, said = [], query = async (sql, args) => /^SELECT id, version, handle, name/.test(sql) ? { rows: held.filter(u => args[0].includes(u.id)).map(u => ({ ...u })) } : /SELECT handle AS h /.test(sql) ? { rows: [...held.map(u => u.handle), 'Taken'].filter(h => args[0].includes(h.toLowerCase())).map(h => ({ h })) } : /SELECT hashtag AS h /.test(sql) ? { rows: [] } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  const n = await registry.write(w.pool, { domain: 7, changes: [{ handle: 'AppViews', was: 'Interfaces\nPages.', now: 'Apps\nPages.', to: 'Apps' }, { handle: 'apps', was: 'Apps\nAll', now: 'Marketplace\nAll', to: 'Marketplace' }, { handle: 'Third', to: 'Taken' }], log: m => said.push(m) });
  assert.strictEqual(n.changes, 3); assert.deepStrictEqual(w.wrote.map(x => x[4]), ['@Marketplace\nfar fa-grid\nMarketplace\nAll of it.', '@Apps\nfar fa-window\nApps\nPages.', '@Third\n\nThird']); assert.deepStrictEqual(said, ['@Third keeps its handle: @Taken is taken']);
});
test('one that is to stand at another place of a list is moved there once: where somebody moved it since, it stays', async () => {
  const w = world({ tabs: 90, first: 91, second: 92 }), at = { 91: 1, 92: 2 }, was = w.pool.query, query = async (sql, args) => /^SELECT id, value FROM mench\.active_links/.test(sql) ? { rows: args[0] === 90 && at[args[1]] === args[2] ? [{ id: 900 + args[1], value: args[1] === 91 ? 'said' : null }] : [] } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  const moved = [['Tabs', 'Second', 2, 1], ['Tabs', 'First', 1, 2], ['Tabs', 'NobodyKnows', 1, 2]]; assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, moved }), { entities: 0, links: 2, changes: 0 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, INCLUDE, 90, 92, 1, 992], [7, OWNER, INCLUDE, 90, 91, 2, 'said', 991]], 'the same link at its new place, in place of the one there was'); Object.assign(at, { 91: 2, 92: 1 }); const { locks } = w; assert.strictEqual((await registry.write(w.pool, { domain: 7, moved })).links, 0); at[92] = 5; assert.strictEqual((await registry.write(w.pool, { domain: 7, moved })).links, 0); assert.strictEqual(w.locks, locks);
});
test('a link that is to say something else says it once, where it stands and what it is of staying as they are', async () => {
  const w = world({ list: 90, kind: 91, every: 92 }), at = { num: null, value: null, id: 900 }, was = w.pool.query, query = async (sql, args) => /^SELECT id, value FROM mench\.active_links/.test(sql) ? { rows: args[0] === 90 && args[1] === 91 ? [{ id: at.id, value: at.value }] : [] } : was(sql, args); w.pool.query = query; w.pool.connect = async () => ({ query, release() {} });
  const moved = [['List', 'Kind', null, null, '@@Every']]; assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, moved }), { entities: 0, links: 1, changes: 0 }); assert.deepStrictEqual(w.wrote, [[7, OWNER, INCLUDE, 90, 91, '@92', 900]]);
  Object.assign(at, { value: '@92', id: 1001 }); assert.strictEqual((await registry.write(w.pool, { domain: 7, moved })).links, 0, 'it says it already'); assert.strictEqual((await registry.write(w.pool, { domain: 7, moved: [['List', 'Kind', null, null, '@@NobodyKnows']] })).links, 0, 'and nothing that Mench does not hold'); assert.strictEqual(w.wrote.length, 1);
});
test('two that a change takes apart are parted once: where one was placed under the other again, it stays', async () => {
  const BLOCK = require('./ids').BLOCK, w = world({ kept: 80, slide: 81, menus: 50 }), of = { links: [{ id: 900 }], interactions: [{ id: 900 }], gone: [] }, was = w.pool.query, asks = async (sql, args) => /^SELECT id FROM mench\.active_links/.test(sql) ? { rows: args[0] === 80 && args[1] === 81 ? of.links : [] } : /c\.replaces = ANY/.test(sql) ? { rows: of.gone.filter(x => args[0].includes(x)).map(x => ({ id: x + 1 })) } : /^SELECT id FROM mench\.interactions/.test(sql) ? { rows: of.interactions } : was(sql, args);
  w.pool.query = asks; w.pool.connect = async () => ({ query: asks, release() {} }); const apart = [['Kept', 'Slide'], ['Menus', 'Slide'], ['Kept', 'NobodyKnows']];
  assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, apart }), { entities: 0, links: 1, changes: 0 }); assert.deepStrictEqual(w.wrote.at(-1).slice(-1), [900], 'the link is taken back, and nothing else'); const n = w.wrote.length;
  Object.assign(of, { links: [], gone: [900] }); assert.strictEqual((await registry.write(w.pool, { domain: 7, apart })).links, 0);
  Object.assign(of, { links: [{ id: 950 }], interactions: [{ id: 900 }, { id: 950 }] }); assert.strictEqual((await registry.write(w.pool, { domain: 7, apart })).links, 0, 'somebody placed it there again'); assert.strictEqual(w.wrote.length, n);
  const seen = []; w.pool.query = async (sql, args) => { if (/^SELECT id FROM mench\.active_links/.test(sql)) seen.push(sql); return asks(sql, args); }; await registry.write(w.pool, { domain: 7, apart: [['Kept', 'Slide', BLOCK]] }); assert.ok(seen.length && seen.every(s => s.includes('l.entity_type = ' + BLOCK)), 'a link of another type, where one is named');
});
test('one that was taken out of a list and merged into another that stands in it is taken out once: the other stays', async () => {
  const at = { kept: 80, old: 81, slide: 82 }, w = world(at), links = { 81: [{ id: 900 }], 82: [{ id: 901 }] }, was = w.pool.query, asks = async (sql, args) => /^SELECT id FROM mench\.active_links/.test(sql) ? { rows: args[0] === 80 ? links[args[1]] || [] : [] } : /c\.replaces = ANY/.test(sql) ? { rows: [] } : /^SELECT id FROM mench\.interactions/.test(sql) ? { rows: links[args[1]] || [] } : was(sql, args);
  w.pool.query = asks; w.pool.connect = async () => ({ query: asks, release() {} }); const lays = { domain: 7, apart: [['Kept', 'Old']], merged: [['Old', 'Slide']] };
  assert.strictEqual((await registry.write(w.pool, lays)).links, 1); assert.deepStrictEqual(w.wrote.at(-1).slice(-1), [900]); const n = w.wrote.length; w.held.old = 82; require('./born').forget();
  assert.strictEqual((await registry.write(w.pool, lays)).links, 0, 'the other one was taken out at the next start'); assert.strictEqual(w.wrote.length, n);
});
test('an entity Mench holds is named after another once, by a Follow that says so', async () => {
  const FOLLOW = require('./ids').FOLLOW, w = world({ history: 80, orders: 81, namedafter: 82 }), was = w.pool.query, had = [], asks = async (sql, args) => /^SELECT id FROM mench\.interactions/.test(sql) ? { rows: had.filter(x => args.includes(x[0]) && args.includes(x[1])).map(() => ({ id: 1 })) } : was(sql, args); w.pool.query = asks; w.pool.connect = async () => ({ query: asks, release() {} });
  const named = [['History', 'Orders'], ['History', 'NobodyKnows']]; assert.deepStrictEqual(await registry.write(w.pool, { domain: 7, named }), { entities: 0, links: 1, changes: 0 });
  assert.deepStrictEqual(w.wrote, [[7, OWNER, FOLLOW, 80, 81, '@82']]); had.push([80, 81]); const locks = w.locks; assert.strictEqual((await registry.write(w.pool, { domain: 7, named })).links, 0, 'and once, whatever became of it'); assert.strictEqual(w.locks, locks);
});
test('two that are one from now on are merged once, each named by its birth or by its number', async () => {
  const w = world({ older: 90, newer: 91 }), live = { 90: 'WhatItWas', 91: 'Newer', 95: 'Fifth' }, asks = async (sql, args) => /^SELECT id, handle FROM mench\.active_entities/.test(sql) ? args[0].filter(id => live[id]).map(id => ({ id, handle: live[id] })) : (await w.pool.query(sql, args)).rows, done = [];
  const merge = async (from, into) => { done.push([from, into]); delete live[90]; }, pairs = [['Older', 'Newer'], ['NobodyKnows', 'Newer'], ['Newer', 'Newer']];
  assert.strictEqual(await registry.join(asks, pairs, merge), 1); assert.deepStrictEqual(done, [['WhatItWas', 'Newer']], 'by the handles they go by today'); assert.strictEqual(await registry.join(asks, pairs, merge), 0, 'and once');
  assert.strictEqual(await registry.join(asks, [[95, 'Newer'], [90, 91]], merge), 1, 'one that is named by its number, and one that is gone'); assert.deepStrictEqual(done.at(-1), ['Fifth', 'Newer']);
  const said = []; live[90] = 'WhatItWas'; assert.strictEqual(await registry.join(asks, [['Older', 'Newer'], [95, 'Newer']], async (from, into) => { if (from === 'WhatItWas') throw new Error('it may not be'); return merge(from, into); }, line => said.push(line)), 1, 'the next is done'); assert.deepStrictEqual(said, ['@WhatItWas was not merged into @Newer: it may not be']);
});
test('what comes back to a list it had left is placed there again, once, and only where it is said to be', async () => {
  const left = [{ k: '50:51', last: 400, live: false }], of = async (since, more = []) => { const w = world({ menus: 50, oldentry: 51 }); w.left = [...left, ...more]; const n = await registry.write(w.pool, { domain: 7, links: [['Menus', 'OldEntry', 1, null, undefined, since]] }); return [n.links, w.wrote.length, w.locks]; };
  assert.deepStrictEqual(await of(), [0, 0, 0], 'whoever took it away is heard'); assert.deepStrictEqual(await of(700), [1, 1, 1]); assert.deepStrictEqual(await of(300), [0, 0, 0], 'it was placed and taken away after that');
  const w = world({ menus: 50, oldentry: 51 }, [[50, 51]]); assert.strictEqual((await registry.write(w.pool, { domain: 7, links: [['Menus', 'OldEntry', 1, null, undefined, 1000]] })).links, 0, 'one that stands there is not placed twice');
});
test('a database that is away is waited for; any other trouble takes everything back', async () => {
  const w = world({ menus: 50, oldentry: 51 }, [], 2), said = []; assert.strictEqual((await registry.write(w.pool, { domain: 7, ...want, log: m => said.push(m) })).entities, 2); assert.strictEqual(said.length, 1);
  const x = world({ menus: 50, oldentry: 51 }); x.pool.connect = async () => ({ query: async sql => { if (/mench\.append/.test(sql)) throw new Error('refused'); return x.pool.query(sql, [[]]); }, release() {} });
  await assert.rejects(() => registry.write(x.pool, { domain: 7, ...want }), /refused/); assert.strictEqual(x.undone, 1);
});
test('a text said again is asked for among the entities that are there, and what is said no more leaves a hundred at a time, all of it or none', async () => {
  const w = world({ menus: 50, oldentry: 51 }), asked = []; const query = w.pool.query; w.pool.query = async (sql, args) => { asked.push(sql); return query(sql, args); };
  await registry.write(w.pool, { domain: 7, ...want, again: true }); assert.ok(asked.some(x => /^SELECT DISTINCT substr\(n\.line, 2\) AS handle/.test(x) && /JOIN mench\.active_entities u ON u\.id = c\.entity_in/.test(x)), 'a handle whose entity is gone counts as held');
  const turns = [[{ version: 9, links: [7, 8] }, { version: 12, links: [11] }], []], wrote = [], which = { domain: 7, creator: 7, named: '^Say', root: 50, keep: [3] };
  const go = refuse => { let turn = 0; const run = async (sql, args) => { if (/^WITH lists/.test(sql)) return { rows: turns[turn] || [] }; const gone = [], rows = writes(sql, args, c => { if (refuse) throw new Error('refused'); return gone.push(c.replaces); }); if (rows) { wrote.push(gone); turn++; } if (sql === 'ROLLBACK') wrote.push('back'); return { rows: rows || [] }; };
    return registry.leave({ query: run, connect: async () => ({ query: run, release() {} }) }, which); };
  assert.strictEqual(await go(), 2); assert.deepStrictEqual(wrote, [[7, 8, 9, 11, 12]], 'its links first, then itself'); await assert.rejects(() => go(true), /refused/); assert.strictEqual(wrote[1], 'back');
});
test('what waits to be written is whole: every entity has a handle, a name and a picture, and no handle is there twice', () => {
  const all = [...tray.entities, ...Object.entries(tray.texts).map(([handle, name]) => ({ handle, name, cover: 'far fa-text' }))], seen = new Set();
  for (const u of all) { assert.ok(/^[A-Za-z0-9]{1,55}$/.test(u.handle), u.handle); assert.ok(u.name && u.cover, '@' + u.handle + ' has no name or picture'); assert.ok(!seen.has(u.handle.toLowerCase()), '@' + u.handle + ' twice'); seen.add(u.handle.toLowerCase()); }
  for (const h of Object.keys(tray.waits)) assert.ok(!seen.has(h.toLowerCase()), '@' + h + ' is said to wait, and would be written');
  // and where a link says something by it, Mench does not lack it (named.js): the check of a new Mench and Test Cases would fail until somebody said yes
  const named = require('./named'), was = tray.waits; named({ one: 'AsksSomebodyFirst', two: 'IsNowhere' }); tray.waits = { ...was, AsksSomebodyFirst: 'the owner' }; try { const lacks = named.state().missing; assert.deepStrictEqual([lacks.includes('AsksSomebodyFirst'), lacks.includes('IsNowhere')], [false, true]); } finally { tray.waits = was; }
});
test('what stands in braces is a word with "a" or "an" at the most: "the" stands before them, or nothing on Mench is found by it', () => {
  assert.deepStrictEqual(require('./apps/7780728').keysIn(JSON.stringify(tray)).filter(k => /^the /i.test(k)), []);
});
test('a change names an entity or an intent with one sign: with two it is no reference, and a reader sees both', () => {
  const twice = c => /(^|[^@#\w])(@@|##)[A-Za-z]/.test(String(c.now || ''));
  assert.deepStrictEqual(tray.changes.filter(twice).map(c => c.handle || '#' + c.intent), [], 'write @Handle or #Hashtag in a change (tray.js)');
  assert.deepStrictEqual(['for the days @@DaysAProposalWaits says', 'for the days @DaysAProposalWaits says', 'its own (##Title)', '## Title'].map(now => twice({ now })), [true, false, true, false]);
});
test('a change of words that another change adds stands below it: above it, they would be added again at every start', () => {
  const plain = t => String(t || '').replace(/[{}]/g, ''), of = c => String(c.handle || c.intent).toLowerCase(), all = tray.changes.filter(c => c.was && c.now), adds = c => plain(c.now).includes(plain(c.was));
  const wrong = list => list.flatMap((a, i) => (adds(a) ? list.slice(0, i).filter(b => of(b) === of(a) && plain(a.now).includes(plain(b.was)) && !plain(a.was).includes(plain(b.was))).map(b => of(b) + ': ' + b.was) : []));
  const one = { handle: 'One', was: 'It is.', now: 'It is. It costs {a coin}.' }, two = { handle: 'One', was: 'It costs a coin.', now: 'It is free.' }; assert.deepStrictEqual([wrong([one, two]), wrong([two, one])], [[], ['one: It costs a coin.']]);
  assert.deepStrictEqual(wrong(all), []);
});
test('no new type of link is laid from the code: only whoever made the four kinds adds one, by hand', async () => {
  assert.deepStrictEqual(registry.newTypes(tray), [], 'say it with a type there is, and with the entity the link names (#KeepTheTypesOfLinkFew)');
  assert.deepStrictEqual(registry.newTypes({ entities: [{ handle: 'Waved', under: [['apps'], ['Views', 3]] }, { handle: 'Field', under: [['links']] }], links: [['4486', 'Echoed']] }), ['Waved', 'Echoed']);
  await assert.rejects(registry.write({}, { domain: 1, links: [['Ideas', 'Echoed']] }), /a new type of link is not laid from here: Echoed/);
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } } console.log('registry: ' + passed + ' tests passed'); })();
