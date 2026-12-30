// The two readings of all of Mench (db/measure.js). Run: node db/measure.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { compare, measure } = require('./measure');
(async () => {
  const asked = [], run = async sql => { asked.push(sql); return /mench\.compare/.test(sql) ? [{ cache: 'entities', held: '5', same: '5', lacks: '0', extra: '0', differ: '0' }] : /count\(\*\) AS n FROM mench\.interactions$/.test(sql) ? [{ n: '9' }] : /pg_stat_statements s/.test(sql) ? Promise.reject(new Error('it is not there')) : [{ name: '@A', n: '12', bytes: '3.5', at: '2026-12-22' }]; };
  assert.deepStrictEqual(await compare(run), { rows: [{ cache: 'entities', held: 5, same: 5, lacks: 0, extra: 0, differ: 0 }], interactions: 9 });
  assert.deepStrictEqual([asked[0], asked[asked.length - 1]], ['BEGIN ISOLATION LEVEL REPEATABLE READ', 'ROLLBACK'], 'read at one moment, and nothing is kept of it');
  asked.length = 0; const m = await measure(run);
  assert.deepStrictEqual(m.types, [{ name: '@A', n: 12, bytes: 3.5, at: '2026-12-22' }]); assert.strictEqual(m.slowest, 'it is not there', 'what the database does not count is said, and the rest stands');
  assert.ok(asked.every(s => /^(SELECT|WITH|CREATE EXTENSION IF NOT EXISTS pg_stat_statements$)/.test(s)), 'it changes nothing on Mench');
  console.log('measure: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
