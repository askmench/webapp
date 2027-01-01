'use strict';
const assert = require('assert'), timed = require('./6172865.timed');
(async () => {
  // a clock of its own: two questions side by side count once, and what is still on its way counts up to now
  let t = 1000; const took = timed(() => t);
  const one = took.asks('SELECT 1', []); t += 10; const two = took.asks('SELECT mench.append(1)', []); t += 20; one(); t += 5; two(); t += 100; const three = took.asks('SELECT 3', []); t += 7;
  const said = took.says().split(', q');
  assert.match(said[0], /^whole;dur=142, server;dur=\d+;desc="itself", database;dur=42;desc="3 questions"$/);
  assert.ok(/^1;dur=30;desc="apps\/6172865\.timed\.test\.js:\d+, 0 ms in"$/.test(said[1]), said[1]); assert.ok(/^2;dur=25;desc="apps\/6172865\.timed\.test\.js:\d+, 10 ms in"$/.test(said[2]), said[2]);
  three(); assert.ok(/q3;dur=7;/.test(took.says()));
  // a line that asks again and again is said with how often, and how long in all
  { let c = 0; const again = timed(() => c); for (let i = 0; i < 3; i++) { const x = again.asks('SELECT ' + i, []); c += 4; x(); } assert.ok(/l1;dur=12;desc="apps\/6172865\.timed\.test\.js:\d+, 3 times"$/.test(again.says()), again.says()); }
  // the plan of the longest goes to the log without the text it was asked about, and a question that writes is never asked again
  const log = [], asked = []; await took.plan(async sql => { asked.push(sql); return [{ 'QUERY PLAN': "Index Cond: (value = 'ann@example.com'::text)" }]; }, l => log.push(l));
  assert.deepStrictEqual(asked, ['EXPLAIN (ANALYZE, BUFFERS) SELECT 1']); assert.ok(log[0].endsWith("[plan] Index Cond: (value = '…'::text)"), log[0]);
  const writes = timed(() => t), w = writes.asks('SELECT mench.append(1)', []); t += 5; w(); await writes.plan(async () => assert.fail('a writing is never asked again'), () => {});
  // where the server computed meanwhile, by the function; nothing is watched where it was not asked for. It computes for 60 ms of its own time, and not of the clock's, which goes on
  // while a busy machine has something else to do; and it is watched again where nobody came to look meanwhile. A timer calls it, so that it is never made a part of who calls it, and keeps its name
  { const busy = function countsForAWhile() { let x = 0; const from = process.cpuUsage(); while (process.cpuUsage(from).user < 60000) for (let i = 0; i < 1e6; i++) x += Math.sqrt(i); return x; };
    const watched = async () => { /** @type {string[]} */ const lines = [], seen = timed(Date.now, 'code'); setTimeout(busy, 20); await new Promise(done => setTimeout(done, 25)); await seen.code(l => lines.push(l)); return lines; };
    let lines = await watched(); for (let i = 0; i < 9 && !lines.every(l => /countsForAWhile/.test(l)); i++) lines = await watched();
    assert.ok(lines.length === 2 && /^\[code\] by themselves: .*countsForAWhile (apps\/)?6172865\.timed\.test\.js:/.test(lines[0]) && /with all they called: .*countsForAWhile/.test(lines[1]), lines.join('\n')); await timed().code(() => assert.fail('nobody asked')); }
  console.log('timed: what took the time of a page, by the line that asks, and the plan of the longest');
})();
