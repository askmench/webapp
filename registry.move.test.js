// Tests for registry.move: users that moved from one list to another leave the first, once, as whoever asked.
// Run: node registry.move.test.js   (on a real PostgreSQL with the ledger's schema it was tried by hand: see the README)
'use strict';
const assert = require('assert');
const registry = require('./registry');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a stand-in for the ledger: the users it holds by the handles they were born with, the placements this code would find
// to void (what MOVED answers), and what it is asked to append
function ledger({ born, moved = [] }) {
  const state = { chains: [], asked: [], locked: 0, moved: moved.slice() };
  const run = async (sql, args) => {
    state.asked.push(sql);
    if (/mench\.append/.test(sql)) { const [domain, creator, type, voids] = args; state.chains.push({ domain, creator, type, voids }); state.moved = state.moved.filter(r => r.id !== voids); return [{}]; }
    if (/SELECT min\(u\.id\) AS id/.test(sql)) return args[0].filter(h => born[h]).map(h => ({ id: born[h], born: h }));
    if (/FROM mench\.links a JOIN mench\.users u/.test(sql)) { assert.strictEqual(args[3], 4230); return state.moved.filter(r => r.from === args[0] && r.to === args[1] && args[2].includes(r.user)); }
    if (/SELECT id FROM mench\.users u WHERE/.test(sql)) return born[String(args[0]).toLowerCase()] ? [{ id: born[String(args[0]).toLowerCase()] }] : [];
    return [];
  };
  const pool = { query: async (sql, args) => ({ rows: await run(sql, args) }),
    connect: async () => ({ query: async (sql, args) => { if (/pg_advisory/.test(sql)) state.locked++; return { rows: /^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql) ? [] : await run(sql, args) }; }, release() {} }) };
  return { state, pool };
}

(async () => {
  await test('each placement under the first list is voided, by a chain of its own, as the one named', async () => {
    const L = ledger({ born: { mvapps: 10, mvcommands: 20, mvrank: 31, mvbatch: 32, mvshervin: 1 }, moved: [{ id: 501, handle: 'Rank', from: 10, to: 20, user: 31 }, { id: 502, handle: 'Batch', from: 10, to: 20, user: 32 }] });
    const lines = [], made = await registry.move(L.pool, { domain: 2, creator: 2, moves: [['MvApps', 'MvCommands', ['MvRank', 'MvBatch'], 'MvShervin']], log: l => lines.push(l) });
    assert.deepStrictEqual(made, ['Rank', 'Batch']);
    assert.deepStrictEqual(L.state.chains, [{ domain: 2, creator: 1, type: 44395, voids: 501 }, { domain: 2, creator: 1, type: 44395, voids: 502 }]);
    assert.strictEqual(L.state.locked, 1, 'under the ledger\'s one writer lock');
    assert.deepStrictEqual(lines, ['@Rank, @Batch moved from @MvApps to @MvCommands, as @MvShervin']);
  });
  await test('a second start finds nothing to move: nothing is locked and nothing is written', async () => {
    const L = ledger({ born: { mwapps: 10, mwcommands: 20, mwrank: 31, mwshervin: 1 }, moved: [] });
    assert.deepStrictEqual(await registry.move(L.pool, { domain: 2, creator: 2, moves: [['MwApps', 'MwCommands', ['MwRank'], 'MwShervin']] }), []);
    assert.strictEqual(L.state.locked, 0); assert.deepStrictEqual(L.state.chains, []);
  });
  await test('what is to move is asked of the ledger by ids: a placement older than the first time its user was ever placed under the second list', async () => {
    const L = ledger({ born: { mxapps: 10, mxcommands: 20, mxrank: 31, mxshervin: 1 }, moved: [] });
    await registry.move(L.pool, { domain: 2, creator: 2, moves: [['MxApps', 'MxCommands', ['MxRank'], 'MxShervin']] });
    const sql = L.state.asked.find(s => /FROM mench\.links a JOIN mench\.users u/.test(s));
    assert.ok(/a\.user_in = \$1/.test(sql) && /a\.user_out = ANY\(\$3::bigint\[\]\)/.test(sql) && /a\.id < \(SELECT min\(c\.id\) FROM mench\.chains c WHERE c\.type = \$4 AND c\.user_in = \$2 AND c\.user_out = a\.user_out/.test(sql), sql);
    assert.ok(/a\.post_in IS NULL AND a\.post_out IS NULL/.test(sql) && /c\.post_in IS NULL AND c\.post_out IS NULL/.test(sql), 'placements of a user under a user, never a link of a post');
  });
  await test('a list the ledger does not hold, or users it holds none of, moves nothing and asks nothing more', async () => {
    const L = ledger({ born: { myapps: 10, myrank: 31 }, moved: [{ id: 501, handle: 'Rank', from: 10, to: 20, user: 31 }] });
    assert.deepStrictEqual(await registry.move(L.pool, { domain: 2, creator: 2, moves: [['MyApps', 'MyCommands', ['MyRank'], 'MyShervin'], ['MyApps', 'MyApps', ['MyNobody'], 'MyShervin']] }), []);
    assert.deepStrictEqual(L.state.chains, []); assert.ok(!L.state.asked.some(s => /FROM mench\.links a JOIN/.test(s)));
  });
  await test('with nobody named, or one the ledger does not hold, the site writes it', async () => {
    const L = ledger({ born: { mzapps: 10, mzcommands: 20, mzrank: 31 }, moved: [{ id: 601, handle: 'Rank', from: 10, to: 20, user: 31 }] });
    assert.deepStrictEqual(await registry.move(L.pool, { domain: 2, creator: 7, moves: [['MzApps', 'MzCommands', ['MzRank'], 'MzGone']] }), ['Rank']);
    assert.deepStrictEqual(L.state.chains, [{ domain: 2, creator: 7, type: 44395, voids: 601 }]);
  });
  await test('the AI commands are what the server moves at its start', () => {
    const h = require('./harness');
    assert.deepStrictEqual(['AIApps', h.COMMANDS.handle, h.COMMANDS_FIRST, 'Shervin'], ['AIApps', 'AICommands', ['AIRanking', 'AITeam', 'AIWorkflow', 'CodeSandbox', 'Batch'], 'Shervin']);
    assert.ok(/registry\.move\(pool, \{ domain: HOME\.id, creator: HOME\.id, moves: \[\['AIApps', require\('\.\/harness'\)\.COMMANDS\.handle, require\('\.\/harness'\)\.COMMANDS_FIRST, 'Shervin'\]\]/.test(require('fs').readFileSync(require('path').join(__dirname, 'server.js'), 'utf8')));
  });
  console.log('registry.move: ' + passed + ' tests passed');
})();
