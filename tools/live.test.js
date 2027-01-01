// https://mench.com/@5700030 Render
// What many push goes live together (live.js): `live` moves up to main a quarter of an hour after it last did, at once in a quiet hour, and nothing waits while the site runs another branch or none.
// Run: node tools/live.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { live } = require('./live'), MIN = 60, T0 = Date.parse('2026-01-01T00:00:00Z') / 1000;
// GitHub, whose `live` moved `ago` seconds before; `then`: what happens by itself at a second; `fails`: how often it does not answer
async function on({ ago, main = 'b', at = 'a', runs = 'live', then = {}, fails = 0 }) {
  const heads = { main, live: at }, slept = [], moves = []; let clock = 0, moved = -ago;
  const ask = async (path, ...more) => {
    if (fails-- > 0) throw new Error('HTTP 502'); const [, b] = /^git\/refs?\/heads\/(\w+)$/.exec(path) || [];
    if (more.length) { assert.deepStrictEqual([b, more.slice(0, 3)], ['live', ['-X', 'PATCH', '-f']]); heads.live = more[3].slice(4); moved = clock; moves.push([clock, heads.live]); return '{}'; }
    return JSON.stringify(b ? { object: { sha: heads[b] } } : [{ timestamp: new Date((T0 + moved) * 1000).toISOString() }]);
  };
  const sleep = async s => { slept.push(s); for (let i = 0; i < s; i++) { clock++; const f = then[clock]; if (f) f(heads, () => { moved = clock; }); } };
  return { ok: await live({ ask, runs: async () => runs, now: () => T0 + clock, sleep, say: () => {} }), moves, slept };
}
(async () => {
  assert.deepStrictEqual(await on({ ago: 40 * MIN }), { ok: true, moves: [[0, 'b']], slept: [] }, 'in a quiet hour a push goes live at once');
  assert.deepStrictEqual(await on({ ago: 5 * MIN, then: { 300: h => { h.main = 'c'; }, 590: h => { h.main = 'd'; } } }), { ok: true, moves: [[600, 'd']], slept: [600] }, 'what comes while it waits goes along, and the site restarts once');
  assert.deepStrictEqual(await on({ ago: 5 * MIN, runs: 'main' }), { ok: true, moves: [[0, 'b']], slept: [] }, 'while the host builds main, live only goes along');
  assert.deepStrictEqual(await on({ ago: 5 * MIN, runs: '' }), { ok: true, moves: [[0, 'b']], slept: [] }, 'nothing waits while the site does not answer');
  assert.deepStrictEqual(await on({ ago: 5 * MIN, at: 'b' }), { ok: true, moves: [], slept: [] }, 'what is live already is not moved');
  assert.deepStrictEqual(await on({ ago: 5 * MIN, then: { 100: (h, now) => { h.live = h.main; now(); }, 200: h => { h.main = 'c'; } } }), { ok: true, moves: [[1000, 'c']], slept: [600, 400] }, 'moved by hand meanwhile, the time begins anew');
  assert.deepStrictEqual(await on({ ago: 40 * MIN, fails: 2 }), { ok: true, moves: [[60, 'b']], slept: [30, 30] }, 'GitHub is asked again'); assert.strictEqual((await on({ ago: 40 * MIN, fails: 99 })).ok, false);
  console.log('live: 8 tests passed');
})().catch(e => { console.error(e); process.exit(1); });
