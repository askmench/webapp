// https://mench.com/@4341 Interactions
// What somebody writes goes ahead of what is brought in (together.js). Run: node together.polite.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), together = require('./together');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// a database that lets one writer in at a time, in the order they came, as the lock of Mench does
function database() {
  let lock = Promise.resolve(); const log = [];
  return { log, connect: async () => { let open = () => {}; return { query: async sql => { if (sql.includes('pg_advisory_xact_lock')) { const before = lock; lock = new Promise(r => { open = r; }); await before; } if (sql === 'COMMIT' || sql === 'ROLLBACK') open(); return { rows: [] }; }, release() {} }; } };
}
test('a person waits for one piece of what is brought in, and not for all that stand in line', async () => {
  const db = database(), done = []; let late = false; together.polite({ late: () => late, aside: () => 2000 });
  const piece = name => { late = true; const p = together(db, async () => { await sleep(40); done.push(name); }); late = false; return p; }, person = name => together(db, async () => { await sleep(5); done.push(name); });
  const all = [piece('piece 1'), piece('piece 2'), piece('piece 3')]; await sleep(10); all.push(person('Ann')); await sleep(5); all.push(person('Bob')); await Promise.all(all);
  assert.deepStrictEqual(done, ['piece 1', 'Ann', 'Bob', 'piece 2', 'piece 3']); assert.deepStrictEqual(together.standing(), { people: 0, stepped: 1 });
});
test('what is brought in steps aside no longer than it may, and a change that fails holds nobody up', async () => {
  const db = database(), done = []; let late = false; together.polite({ late: () => late, aside: () => 30 });
  const slow = together(db, async () => { await sleep(120); done.push('a person who takes long'); }); await sleep(5); late = true; const p = together(db, async () => { done.push('piece'); }); late = false;
  await assert.rejects(together(db, async () => { throw new Error('no'); }), /no/); await Promise.all([slow, p]); assert.deepStrictEqual(done, ['a person who takes long', 'piece']);
  late = true; await assert.rejects(together(db, async () => { throw new Error('no piece'); }), /no piece/); await together(db, async () => { done.push('the next piece'); }); late = false; assert.strictEqual(done[2], 'the next piece'); assert.strictEqual(together.standing().people, 0);
});
