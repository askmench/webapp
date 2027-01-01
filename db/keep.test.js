// The database kept as db/schema.sql has it (db/keep.js). Run: node db/keep.test.js      What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { keep, tidy, parts, SAYS } = require('./keep');
(async () => {
  const want = parts(), names = want.functions.map(f => f.name);
  assert.deepStrictEqual(names, ['interactions_guard', 'interactions_app', 'words', 'name_of', 'who_is', 'by_name', 'by_number', 'renamed', 'bump', 'count_link', 'rests', 'project', 'recount', 'kinded', 'joins', 'typed', 'carried', 'strays', 'types_carried', 'append_via', 'append', 'append_at', 'takedown_via', 'takedown', 'tree', 'replay', 'compare', 'rebuild'], 'every function of the schema');
  assert.ok(want.functions.every(f => f.sql.startsWith('CREATE OR REPLACE FUNCTION mench.' + f.name + '(') && /\$\w*\$$/.test(f.sql) && !f.body.includes('$$')));
  assert.ok(want.indexes.length > 20 && want.indexes.every(i => /^CREATE (UNIQUE )?INDEX CONCURRENTLY IF NOT EXISTS \w+ ON mench\.(interactions|active_entities|active_intents|active_links) /.test(i.sql) && !i.sql.includes('--') && i.sql.split("'").length % 2 === 1), 'each to its end, over a semicolon inside a text');
  // the indexes made by pg_trgm are made too, where the database offers it; and a question looks for words as the index holds them, else it is not used
  const like = parts(undefined, 'ext').indexes.filter(i => i.sql.includes('gin_trgm_ops')); assert.deepStrictEqual(like.map(i => i.name), ['active_entities_handle_like', 'active_entities_name_like', 'active_intents_hashtag_like', 'active_links_value_like']);
  assert.ok(like.every(i => i.sql.includes('"ext".gin_trgm_ops') && !i.sql.includes("''::") && !i.sql.includes('%I'))); assert.ok(like[3].sql.endsWith(' WHERE ' + SAYS('l').replace(/l\./g, '')), like[3].sql);
  // a database that has all of it but one function as it was, one index that is not there and one whose making was cut off
  const asked = [], said = [], client = { release() {}, query: async sql => { asked.push(sql);
    if (/pg_try_advisory_lock/.test(sql)) return { rows: [{ mine: true }] };
    if (/FROM pg_proc/.test(sql)) return { rows: want.functions.map(f => ({ name: f.name, body: ['rebuild', 'words'].includes(f.name) ? 'as it was' : f.body })) };
    if (/FROM pg_index/.test(sql)) return { rows: [...want.indexes.filter(i => i.name !== 'active_links_by').map(i => ({ name: i.name, whole: i.name !== 'active_links_dated' })), { name: 'interactions_size', whole: true }, { name: 'active_links_by_ccnew', whole: false }, { name: 'interactions_pkey', whole: true }] };
    return { rows: [] }; } }, pool = { connect: async () => client };
  assert.deepStrictEqual(await keep(pool, l => said.push(l)), { functions: ['rebuild'], indexes: ['active_links_by', 'active_links_dated'] }, 'mench.words is never set again');
  // whatever it makes takes the minutes it takes, and its connection goes back with the limit every question has (server.js)
  assert.deepStrictEqual([asked[0], asked[asked.length - 1]], ['SET statement_timeout = 0', 'RESET statement_timeout']);
  assert.deepStrictEqual(asked.filter(s => !/^(SELECT|SET|RESET)/.test(s)).map(s => s.split(/ ON |\(/)[0]), ['CREATE OR REPLACE FUNCTION mench.rebuild', 'CREATE INDEX CONCURRENTLY IF NOT EXISTS active_links_by', 'DROP INDEX CONCURRENTLY IF EXISTS mench.active_links_dated', 'CREATE INDEX CONCURRENTLY IF NOT EXISTS active_links_dated',
    'DROP INDEX CONCURRENTLY IF EXISTS mench.interactions_size', 'DROP INDEX CONCURRENTLY IF EXISTS mench.active_links_by_ccnew']);      // what the schema had once, and what a making again that was cut off left
  assert.strictEqual(said.length, 5);
  // made again: the largest first, one that cannot be is said and passed over, and what they weigh is asked before and after
  let round = 0; const did = [], log$ = [], c2 = { release() {}, query: async sql => { did.push(sql); if (/pg_stat_all_indexes/.test(sql)) return { rows: round++ ? [{ name: 'a', bytes: 10 }, { name: 'b', bytes: 5 }] : [{ name: 'a', bytes: 100 }, { name: 'b', bytes: 50 }] }; if (/mench\.b$/.test(sql)) throw new Error('no room'); return { rows: [] }; } };
  assert.deepStrictEqual(await tidy({ connect: async () => c2 }, l => log$.push(l)), { n: 1, before: 150, after: 15 }); assert.deepStrictEqual(did.filter(s => /^REINDEX/.test(s)), ['REINDEX INDEX CONCURRENTLY mench.a', 'REINDEX INDEX CONCURRENTLY mench.b']); assert.match(log$[0], /b was not made again: no room/);
  console.log('keep: 1 test passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
