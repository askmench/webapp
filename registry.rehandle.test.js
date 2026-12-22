// Tests for registry.rehandle: a user born under a handle of its own takes the handle it was meant to have, once, where it is free.
// Run: node registry.rehandle.test.js
'use strict';
const assert = require('assert');
const registry = require('./registry');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a stand-in for the ledger: its users and posts, and the chains it is asked to append
function ledger(users, posts = []) {
  const state = { users: users.map(u => ({ ...u })), posts, chains: [] };
  const run = async (sql, args) => {
    if (/mench\.append/.test(sql)) { const [domain, creator, type, user_in, voids, value] = args; state.chains.push({ domain, creator, type, user_in, voids, value });
      const u = state.users.find(x => x.id === user_in); u.handle = /^@(\S+)/.exec(value)[1]; u.version++; return [{}]; }
    if (/UNION ALL/.test(sql)) return [...state.users.filter(u => u.handle.toLowerCase() === args[0].toLowerCase() && u.handle !== args[1]), ...state.posts.filter(h => h.toLowerCase() === args[0].toLowerCase())].slice(0, 1);
    if (/lower\(handle\) = lower\(\$1\)/.test(sql)) return state.users.filter(u => u.handle.toLowerCase() === args[0].toLowerCase());
    if (/WHERE handle = \$1/.test(sql)) return state.users.filter(u => u.handle === args[0]);
    return [];
  };
  const pool = { query: async (sql, args) => ({ rows: await run(sql, args) }), connect: async () => ({ query: async (sql, args) => ({ rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) ? [] : await run(sql, args) }), release() {} }) };
  return { state, pool };
}
const APP = { id: 9, version: 90, handle: 'ListingChannels', name: 'Channels', cover: 'far fa-tower-broadcast', bio: 'The channels.\nSecond line.' }, SHERVIN = { id: 1, version: 1, handle: 'Shervin', name: 'Shervin' };

(async () => {
  await test('the moves asked for: the Channels app, Workspaces to Projects, and AI Usage to AI Settings', () => assert.deepStrictEqual(registry.REHANDLE.slice(0, 3), [['ListingChannels', 'Channels', 'Shervin'], ['Workspaces', 'Projects', 'Shervin'], ['AIUsage', 'AISettings', 'Shervin']]));
  await test('a handle that differs in its capitals alone is respelled, once, though it is held by the same user', async () => {
    const L = ledger([{ ...APP, handle: 'Github', name: 'GitHub' }, SHERVIN]), moves = [['Github', 'GitHub', 'Shervin']];
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2, moves }), [['Github', 'GitHub']]);
    assert.strictEqual(L.state.users[0].handle, 'GitHub');
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2, moves }), []);
    const H = ledger([{ ...APP, handle: 'Github', name: 'GitHub' }, SHERVIN], ['github']);
    assert.deepStrictEqual(await registry.rehandle(H.pool, { domain: 2, creator: 2, moves }), [], 'a note holds the name');
  });
  await test('it takes the handle where it is free, as a new version over the old, written as @Shervin', async () => {
    const L = ledger([APP, SHERVIN, { id: 5, version: 5, handle: 'Ratings', name: 'Ratings' }]);
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2 }), [['ListingChannels', 'Channels']]);
    assert.deepStrictEqual(L.state.chains, [{ domain: 2, creator: 1, type: 12274, user_in: 9, voids: 90, value: '@Channels\nfar fa-tower-broadcast\nChannels\nThe channels.\nSecond line.' }]);
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2 }), [], 'once: it no longer carries the handle it was born with');
  });
  await test('a user that holds the handle keeps it, and nothing is written', async () => {
    const L = ledger([APP, SHERVIN, { id: 5, version: 5, handle: 'channels', name: 'The kind' }]);
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2 }), []); assert.strictEqual(L.state.chains.length, 0);
  });
  await test('a post of that name keeps it too: an address and a hashtag are one namespace', async () => {
    const L = ledger([APP, SHERVIN], ['Channels']);
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2 }), []); assert.strictEqual(L.state.chains.length, 0);
  });
  await test('renamed by hand since, it is left as it is; and a ledger without it is left alone', async () => {
    const L = ledger([{ ...APP, handle: 'Exposure' }, SHERVIN]);
    assert.deepStrictEqual(await registry.rehandle(L.pool, { domain: 2, creator: 2 }), []);
    assert.deepStrictEqual(await registry.rehandle(ledger([SHERVIN]).pool, { domain: 2, creator: 2 }), []);
  });
  await test('without @Shervin on the ledger it is written by the site', async () => {
    const L = ledger([APP]); await registry.rehandle(L.pool, { domain: 2, creator: 2 });
    assert.strictEqual(L.state.chains[0].creator, 2);
  });
  console.log('registry.rehandle: ' + passed + ' tests passed');
})();
