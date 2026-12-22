// Entries that join a list after all it holds, and texts that leave the ledger once nothing says them (registry.js: join,
// retireTexts, seed with `again`). Shervin, 22 December 2026, 1:07 am: "make sure every object or entity is represented as a
// user on the chain"; asked the day before whether to number the dropdowns and to take the texts nothing says off: "Yes".
// Run: node registry.join.test.js        What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), registry = require('./registry');
let passed = 0; const waiting = [], test = (name, fn) => waiting.push([name, fn]);
// a stand-in for the ledger: links [{ id, num, user_in, user_out, type }], users [{ id, version, handle }], and what is written
const ledger = ({ links = [], users = [], ever = [] }) => { const wrote = [];
  const query = async (sql, a = []) => { const s = String(sql);
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(s) || /advisory/.test(s)) return { rows: [] };
    if (/SELECT mench\.append/.test(s)) { wrote.push({ sql: s, a }); return { rows: [{ id: 9000 + wrote.length }] }; }
    if (/SELECT DISTINCT user_out FROM mench\.chains/.test(s)) return { rows: [...new Set([...ever, ...links.filter(l => l.user_in === a[1]).map(l => l.user_out)])].filter(x => a[2].includes(x)).map(user_out => ({ user_out })) };
    if (/SELECT 1 FROM mench\.users WHERE id/.test(s)) return { rows: users.some(u => u.id === a[0]) ? [{ ok: 1 }] : [] };
    if (/FROM mench\.links l WHERE l\.user_in = \$1/.test(s)) return { rows: links.filter(l => l.user_in === a[0]).sort((x, y) => (x.num || 1e9) - (y.num || 1e9) || y.id - x.id) };
    if (/FROM mench\.links WHERE user_in = \$1 OR user_out = \$1/.test(s)) return { rows: links.filter(l => l.user_in === a[0] || l.user_out === a[0]) };
    if (/SELECT u\.id, u\.version, u\.handle/.test(s)) return { rows: users.filter(u => a[0].includes(u.handle.toLowerCase())) };
    if (/min\(u\.id\) AS id/.test(s)) return { rows: users.filter(u => a[0].includes(u.handle.toLowerCase())).map(u => ({ id: u.id, born: u.handle.toLowerCase() })) };
    if (/SELECT id FROM mench\.users u WHERE/.test(s)) return { rows: users.filter(u => u.handle.toLowerCase() === String(a[0]).toLowerCase()) };
    return { rows: [] }; };
  return { pool: { query, connect: async () => ({ query, release() {} }) }, wrote }; };
const I = 4230, L = (id, num, user_in, user_out, type = I) => ({ id, num, user_in, user_out, type, post_in: null, post_out: null, value: null });

test('new entries stand after everything a list holds: what had no number is given the one it stands at first, and nothing else is written again', async () => {
  const l = ledger({ users: [{ id: 500, handle: 'TheList' }, { id: 1, handle: 'Shervin' }, { id: 77, handle: 'NewOne' }], links: [L(11, 3, 500, 21), L(12, 5, 500, 22), L(13, null, 500, 23), L(14, null, 500, 24)] });
  const made = await registry.join(l.pool, { domain: 2738, creator: 2738, lists: [[500, ['NewOne'], 'Shervin']], ids: {} });
  assert.deepStrictEqual(made, [[500, 1]]);
  const put = l.wrote.map(w => [w.a[1], w.a[4], w.a[5], w.a[7] || null]);              // who, which, its number, the link it replaces
  assert.deepStrictEqual(put, [[1, 24, 6, 14], [1, 23, 7, 13], [1, 77, 8, null]]);      // (the newest of the unnumbered stood first)
});
test('an entry the ledger ever held in that list is not put back, and a start with nothing to add writes nothing', async () => {
  const l = ledger({ users: [{ id: 500, handle: 'TheList' }, { id: 1, handle: 'Shervin' }, { id: 78, handle: 'TakenOut' }], links: [L(11, null, 500, 21)], ever: [78] });
  assert.deepStrictEqual(await registry.join(l.pool, { domain: 2738, creator: 2738, lists: [[500, ['TakenOut'], 'Shervin']], ids: {} }), []);
  assert.strictEqual(l.wrote.length, 0);
});
test('the entries that join are the six the code added to the dropdowns, each a user this code or the ledger has', () => {
  const all = [...new Set(registry.JOIN.flatMap(x => x[1]))].sort();
  assert.deepStrictEqual(all, ['Block', 'MassEditor', 'Mute', 'ReportPost', 'ReportUser', 'SortFollowers', 'Subscribe']);
  for (const h of ['MassEditor', 'SortFollowers']) assert.ok(registry.WANT.some(w => w.handle === h && w.by === 'Shervin'), h);
  for (const [, , by] of registry.JOIN) assert.strictEqual(by, 'Shervin');
});
test('a text nothing says leaves with the links of its lists, as him; one that something else is linked to stays', async () => {
  const l = ledger({ users: [{ id: 1, version: 1, handle: 'Shervin' }, { id: 60, version: 60, handle: 'SayOld' }, { id: 61, version: 65, handle: 'SayUsed' }], links: [L(100, 4, 900, 60), L(101, 5, 900, 61), L(102, null, 61, 3)] });
  const gone = await registry.retireTexts(l.pool, { domain: 2738, creator: 2738, handles: ['SayOld', 'SayUsed'], under: [900] });
  assert.deepStrictEqual(gone, ['SayOld']);
  assert.deepStrictEqual(l.wrote.map(w => [w.a[1], w.a[2], w.a[3]]), [[1, 44395, 100], [1, 44395, 60]]);
  assert.deepStrictEqual(await registry.retireTexts(ledger({ users: [] }).pool, { domain: 1, creator: 1, handles: ['SayOld'], under: [900] }), []);
});
test('the texts that left are forty-three, none of them is said by the site, and one said again is written again', () => {
  const words = require('./words'), now = new Set(words.want(words.sources(__dirname)).words.map(w => w.handle.toLowerCase()));
  assert.strictEqual(new Set(words.GONE).size, 43); assert.ok(words.GONE.every(h => /^Say[A-Za-z0-9]+$/.test(h)));
  const server = require('fs').readFileSync(require('path').join(__dirname, 'server.js'), 'utf8');
  assert.ok(/want: back, again: true/.test(server) && /handles: wording\.GONE\.filter\(h => !saidStill\.has\(h\.toLowerCase\(\)\)\)/.test(server), 'a text said again would leave the ledger');
  assert.ok(now.size > 5000);
});
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } } console.log('registry.join: ' + passed + ' tests passed'); })();
