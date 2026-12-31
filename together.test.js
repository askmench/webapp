// One change, all of it or none (together.js), and no other file that makes one by hand. Run: node together.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), together = require('./together');
(async () => {
  const pool = fail => { const said = []; return { said, connect: async () => ({ query: async (sql, args) => { said.push(sql + (args ? ' ' + args.join() : '')); if (fail && fail.test(sql)) throw new Error('refused'); return { rows: [{ sql }] }; }, release: () => said.push('released') }) }; };
  const LOCK = 'SELECT pg_advisory_xact_lock(64167)', a = pool();
  assert.strictEqual(await together(a, async run => (await run('one', [1, 2]))[0].sql), 'one', 'what the work gives back, and the rows of what it asks');
  assert.deepStrictEqual(a.said, ['BEGIN', LOCK, 'one 1,2', 'COMMIT', 'released'], 'under the writer lock from its first question');
  const b = pool(/two/); await assert.rejects(together(b, async run => { await run('one'); await run('two'); }), /refused/);
  assert.deepStrictEqual(b.said, ['BEGIN', LOCK, 'one', 'two', 'ROLLBACK', 'released'], 'taken back whole');
  const c = pool(/COMMIT|ROLLBACK/); await assert.rejects(together(c, async () => 1), /refused/); assert.strictEqual(c.said[c.said.length - 1], 'released', 'the connection goes back whatever happens');
  // the lock is taken here and in the database's own functions, and nowhere else (but where a table is renamed, which lets everybody pass rather than wait: db/rename.js)
  const by = []; for (const dir of ['.', 'apps', 'db', 'engine']) for (const f of fs.readdirSync(path.join(__dirname, dir))) if (/\.js$/.test(f) && !/\.test\.js$/.test(f) && fs.readFileSync(path.join(__dirname, dir, f), 'utf8').includes('pg_advisory_xact_lock(64167)')) by.push(path.join(dir, f));
  assert.deepStrictEqual(by.filter(f => f !== path.join('db', 'rename.js')), ['together.js'], 'write with together(pool, async run => …)');
  console.log('together: one change, all of it or none');
})().catch(e => { console.error(e); process.exit(1); });
