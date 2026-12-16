// Tests for registry.place: a user is placed under a list once, as whoever asked; what the ledger took back stays taken
// back, unless the pair names the day the link was asked for again.
// Run: node registry.place.test.js   (on a real PostgreSQL with the ledger's schema it was tried by hand: see the README)
'use strict';
const assert = require('assert');
const registry = require('./registry');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a stand-in for the ledger: its users by handle, and the links that place one user under another, each with the time
// it was written and whether it was taken back since. It answers the two questions place() asks, and takes what it appends
function ledger({ users, links = [] }) {
  const state = { links: links.map(l => ({ ...l, time: new Date(l.time) })), written: [], asked: [], locked: 0 };
  const run = async (sql, args) => {
    state.asked.push([sql, args]);
    if (/mench\.append/.test(sql)) { const [domain, creator, type, list, user] = args; state.written.push({ domain, creator, type, list, user }); state.links.push({ list, user, time: new Date(), gone: false }); return [{}]; }
    if (/FROM mench\.users u WHERE/.test(sql)) { const id = users[String(args[0]).toLowerCase()]; return id ? [{ id, handle: String(args[0]) }] : []; }
    if (/FROM mench\.chains c WHERE c\.type = \$3/.test(sql)) { assert.strictEqual(args[2], 4230); const since = args[3] ? new Date(args[3]) : null;
      return state.links.some(l => l.list === args[0] && l.user === args[1] && (!since || l.time >= since)) ? [{}] : []; }
    if (/FROM mench\.links l WHERE l\.type = \$3/.test(sql)) return state.links.some(l => l.list === args[0] && l.user === args[1] && !l.gone) ? [{}] : [];
    return [];
  };
  const pool = { query: async (sql, args) => ({ rows: await run(sql, args) }),
    connect: async () => ({ query: async (sql, args) => { if (/pg_advisory/.test(sql)) state.locked++; return { rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) ? [] : await run(sql, args) }; }, release() {} }) };
  return { state, pool };
}
const U = { plapps: 10, plhidden: 11, plloginas: 31, plshervin: 1 };

(async () => {
  await test('a link the ledger never held is written once, as the one named', async () => {
    const L = ledger({ users: U });
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs: [['PlHidden', 'PlLoginAs', 'PlShervin']] }), [['PlHidden', 'PlLoginAs']]);
    assert.deepStrictEqual(L.state.written, [{ domain: 2, creator: 1, type: 4230, list: 11, user: 31 }]);
    assert.strictEqual(L.state.locked, 1, 'under the ledger\'s one writer lock');
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs: [['PlHidden', 'PlLoginAs', 'PlShervin']] }), [], 'a second start writes nothing');
    assert.strictEqual(L.state.locked, 1, 'and locks nothing');
  });
  await test('a link the ledger took back stays taken back', async () => {
    const L = ledger({ users: U, links: [{ list: 10, user: 31, time: '2021-08-19', gone: true }] });
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs: [['PlApps', 'PlLoginAs', 'PlShervin']] }), []);
    assert.deepStrictEqual(L.state.written, []);
    const ever = L.state.asked.find(([sql]) => /FROM mench\.chains c WHERE c\.type = \$3/.test(sql));
    assert.strictEqual(ever[1][3], null, 'with no day named, every link ever written counts');
  });
  await test('named with the day it was asked for again, it is written once more, and only once', async () => {
    const L = ledger({ users: U, links: [{ list: 10, user: 31, time: '2021-08-19', gone: true }] });
    const pairs = [['PlApps', 'PlLoginAs', 'PlShervin', '2026-12-13']];
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs }), [['PlApps', 'PlLoginAs']]);
    assert.deepStrictEqual(L.state.written, [{ domain: 2, creator: 1, type: 4230, list: 10, user: 31 }]);
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs }), [], 'the next start finds the link written since that day');
    L.state.links[1].gone = true;                            // he takes it back afterwards
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs }), [], 'and what is unlinked after that day stays unlinked');
    assert.strictEqual(L.state.written.length, 1);
  });
  await test('a link still there from before that day is not written twice', async () => {
    const L = ledger({ users: U, links: [{ list: 10, user: 31, time: '2021-08-19', gone: false }] });
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs: [['PlApps', 'PlLoginAs', 'PlShervin', '2026-12-13']] }), []);
    assert.deepStrictEqual(L.state.written, []);
  });
  await test('a list or a user the ledger does not hold is said, and nothing is written', async () => {
    const L = ledger({ users: U }), lines = [];
    assert.deepStrictEqual(await registry.place(L.pool, { domain: 2, creator: 2, pairs: [['PlNoSuchList', 'PlLoginAs', 'PlShervin'], ['PlApps', 'PlNobody', 'PlShervin']], log: l => lines.push(l) }), []);
    assert.deepStrictEqual(lines, ['@PlLoginAs was not placed under @PlNoSuchList: no such list', '@PlNobody was not placed under @PlApps: no such user']);
  });
  await test('Login As is listed under @apps again as a hidden app that asks for nothing, and is no longer taken off @apps', async () => {
    const of = h => registry.PLACE.filter(p => p[1] === h).map(p => p[0] + (p[3] ? ' since ' + p[3] : ''));
    assert.deepStrictEqual(of('LoginAs'), ['apps since 2026-12-13', 'HiddenApp', 'InputsNothing', 'RequireMemberApps']);
    assert.ok(!registry.UNLIST.some(([list, handles]) => list === 'apps' && handles.includes('LoginAs')), 'the list of 7 December no longer names it');
    assert.deepStrictEqual(registry.MOVE, [['RequiredSourceInput', 'InputsNothing', ['LoginAs'], 'Shervin']]);
  });
  console.log(passed + ' registry.place tests passed');
})();
