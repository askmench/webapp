// The database kept as db/schema.sql has it (db/keep.js). Run: node db/keep.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { keep, parts } = require('./keep');
(async () => {
  const want = parts(), names = want.functions.map(f => f.name);
  assert.deepStrictEqual(names, ['chains_guard', 'chains_app', 'bump', 'count_link', 'project', 'recount', 'append_via', 'append', 'takedown', 'tree', 'replay', 'compare', 'rebuild'], 'every function of the schema, and mench.words left alone');
  assert.ok(want.functions.every(f => f.sql.startsWith('CREATE OR REPLACE FUNCTION mench.' + f.name + '(') && f.sql.endsWith('$$') && !f.body.includes('$$')));
  assert.ok(want.indexes.length > 20 && want.indexes.every(i => /^CREATE (UNIQUE )?INDEX CONCURRENTLY IF NOT EXISTS \w+ ON mench\.(chains|users|posts|links) /.test(i.sql) && !i.sql.includes('--')));
  // a database that has all of it but one function as it was, and one index
  const asked = [], said = [], pool = { query: async sql => { asked.push(sql);
    if (/FROM pg_proc/.test(sql)) return { rows: want.functions.map(f => ({ name: f.name, body: f.name === 'rebuild' ? 'as it was' : f.body })) };
    if (/FROM pg_index/.test(sql)) return { rows: want.indexes.filter(i => i.name !== 'links_by').map(i => ({ name: i.name })) };
    return { rows: [] }; } };
  assert.deepStrictEqual(await keep(pool, l => said.push(l)), { functions: ['rebuild'], indexes: ['links_by'] });
  assert.strictEqual(asked.length, 4); assert.strictEqual(said.length, 2);
  console.log('keep: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
