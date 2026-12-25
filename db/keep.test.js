// The database kept as db/schema.sql has it (db/keep.js). Run: node db/keep.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { keep, parts } = require('./keep');
(async () => {
  const want = parts(), names = want.functions.map(f => f.name);
  assert.deepStrictEqual(names, ['chains_guard', 'chains_app', 'words', 'bump', 'count_link', 'project', 'recount', 'kinded', 'typed', 'carried', 'types_carried', 'append_via', 'append', 'takedown', 'tree', 'replay', 'compare', 'rebuild'], 'every function of the schema');
  assert.ok(want.functions.every(f => f.sql.startsWith('CREATE OR REPLACE FUNCTION mench.' + f.name + '(') && /\$\w*\$$/.test(f.sql) && !f.body.includes('$$')));
  assert.ok(want.indexes.length > 20 && want.indexes.every(i => /^CREATE (UNIQUE )?INDEX CONCURRENTLY IF NOT EXISTS \w+ ON mench\.(chains|entities|intents|links) /.test(i.sql) && !i.sql.includes('--')));
  // a database that has all of it but one function as it was, one index that is not there and one whose making was cut off
  const asked = [], said = [], client = { release() {}, query: async sql => { asked.push(sql);
    if (/pg_try_advisory_lock/.test(sql)) return { rows: [{ mine: true }] };
    if (/FROM pg_proc/.test(sql)) return { rows: want.functions.map(f => ({ name: f.name, body: ['rebuild', 'words'].includes(f.name) ? 'as it was' : f.body })) };
    if (/FROM pg_index/.test(sql)) return { rows: want.indexes.filter(i => i.name !== 'links_by').map(i => ({ name: i.name, whole: i.name !== 'links_dated' })) };
    return { rows: [] }; } }, pool = { connect: async () => client };
  assert.deepStrictEqual(await keep(pool, l => said.push(l)), { functions: ['rebuild'], indexes: ['links_by', 'links_dated'] }, 'mench.words is never set again');
  // whatever it makes takes the minutes it takes, and its connection goes back with the limit every question has (server.js)
  assert.deepStrictEqual([asked[0], asked[asked.length - 1]], ['SET statement_timeout = 0', 'RESET statement_timeout']);
  assert.deepStrictEqual(asked.filter(s => !/^(SELECT|SET|RESET)/.test(s)).map(s => s.split(/ ON |\(/)[0]), ['CREATE OR REPLACE FUNCTION mench.rebuild', 'CREATE INDEX CONCURRENTLY IF NOT EXISTS links_by', 'DROP INDEX CONCURRENTLY IF EXISTS mench.links_dated', 'CREATE INDEX CONCURRENTLY IF NOT EXISTS links_dated']);
  assert.strictEqual(said.length, 3);
  console.log('keep: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
