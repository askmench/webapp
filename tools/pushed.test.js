// https://mench.com/@3904955 Mench Tests
// What GitHub's checks say of a push (pushed.js): both are waited for, and of one that failed the lines are read that say why. Run: node tools/pushed.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { pushed, why, LATER } = require('./pushed');
const at = s => '2026-01-01T00:00:' + s + 'Z', log = (...lines) => lines.map(l => '2026-01-01T00:00:00.1234567Z ' + l).join('\n');
// GitHub, as it answers: the runs of each check, newest first, and what a run's log says
async function on(github, sha = 'abc') {
  const said = [], asked = []; let waits = 0;
  const ask = async path => { asked.push(path); const list = /workflows\/(\w+)\.yml\/runs\?(head_sha=abc|branch=main)&/.exec(path); if (list) return JSON.stringify({ workflow_runs: github[list[1]](waits) });
    const run = /runs\/(\d+)\/jobs/.exec(path); return run ? JSON.stringify({ jobs: [{ id: Number(run[1]) * 10, conclusion: github.failed === Number(run[1]) ? 'failure' : 'success', completed_at: at('30') }] }) : github.log; };
  return { failed: await pushed(sha, { ask, say: l => said.push(l), sleep: async () => { waits++; }, tries: 5 }), said, asked, waits };
}
const run = (id, conclusion, s, status = 'completed') => ({ id, status, conclusion, created_at: at(s), html_url: 'the run ' + id });
(async () => {
  // the proof of another push, from before these tests had passed, is not taken for that of this one; nor is a later one, once there are more
  let r = await on({ tests: n => (n < 2 ? [run(1, null, '10', 'in_progress')] : [run(1, 'success', '10')]), proof: n => (n < 4 ? [run(2, 'failure', '20')] : [run(4, 'failure', '50'), run(3, 'success', '31'), run(2, 'failure', '20')]) });
  assert.deepStrictEqual([r.failed, r.said, r.waits], [[], ['ok   tests' + LATER, 'ok   proof'], 4]);
  r = await on({ tests: () => [run(1, 'success', '10')], proof: () => [run(3, 'failure', '31')], failed: 3, log: log('ok   1 a name', 'NOT  3 the order of a menu: the page is handed no such menu', 'ok   4 a picture', '##[error]Process completed with exit code 1.') });
  assert.deepStrictEqual([r.failed, r.said], [['proof'], ['ok   tests' + LATER, 'NOT  proof (failure): the run 3', '     NOT  3 the order of a menu: the page is handed no such menu']]);
  r = await on({ tests: () => [run(1, 'failure', '10')], proof: () => assert.fail('no proof begins'), failed: 1, log: log('✔ a run that could not do its work', 'FAILED: a name', '  it is another', 'ok') }); assert.deepStrictEqual([r.failed, r.said.slice(1)], [['tests'], ['     FAILED: a name', '       it is another']]);
  r = await on({ tests: () => [run(1, 'success', '10')], proof: () => [run(4, 'success', '50'), run(5, 'skipped', '40'), run(3, 'cancelled', '31')] }); assert.deepStrictEqual([r.failed, r.said], [[], ['ok   tests' + LATER, 'ok   proof']], 'one that waited for its turn while somebody else pushed is not the word on it, nor one that was skipped because the tests of somebody else failed');
  await assert.rejects(on({ tests: () => [] }), /not done with the tests yet/);
  assert.deepStrictEqual(why(log('a.js(2,18): error TS2554: Expected 0 arguments, but got 1.')), ['a.js(2,18): error TS2554: Expected 0 arguments, but got 1.']); assert.deepStrictEqual(why(log('npm notice', '##[error]The runner was lost')), ['##[error]The runner was lost']);
  console.log('pushed: 6 tests passed');
})().catch(e => { console.error(e); process.exit(1); });
