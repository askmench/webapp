// Claims (apps/6172865.claims.js): what one server is doing is taken by no other, and is free the moment its server stops.
// The database here is a stand-in that locks as PostgreSQL does: by connection, and twice over for the same connection.
'use strict';
const assert = require('assert');
const { EventEmitter } = require('events');
const claims = require('./6172865.claims');

function database() {
  const locks = new Map(); let n = 0;
  const open = async () => {
    const id = ++n, c = new EventEmitter();
    const drop = () => { for (const [k, v] of locks) if (v === id) locks.delete(k); };
    c.query = async (sql, [name]) => {
      if (c.dead) throw new Error('the connection is closed');
      // a connection takes one question at a time: one sent before the last was answered is counted, and must never happen
      if (c.asking) open.overlaps = (open.overlaps || 0) + 1;
      c.asking = true; try { await new Promise(done => setImmediate(done)); } finally { c.asking = false; }
      if (/pg_try_advisory_lock/.test(sql)) { const by = locks.get(name); if (by && by !== id) return { rows: [{ got: false }] }; locks.set(name, id); return { rows: [{ got: true }] }; }
      if (/pg_advisory_unlock/.test(sql)) { if (locks.get(name) === id) locks.delete(name); return { rows: [{}] }; }
      throw new Error('not a statement of apps/6172865.claims.js: ' + sql);
    };
    c.end = async () => { c.dead = true; drop(); c.emit('end'); };
    c.die = () => { c.dead = true; drop(); c.emit('error', new Error('terminating connection')); };      // the server stops, or the database drops the connection
    open.last = c; open.opened = n;
    return c;
  };
  return { locks, open };
}

let passed = 0;
const test = async (name, f) => { await f(); passed++; };
(async () => {
  await test('one server has a name, the other is told it is taken, and it is free again once the work is over', async () => {
    const db = database(), a = claims({ open: db.open }), b = claims({ open: db.open });
    assert.strictEqual(await a.take('loop-1'), true);
    assert.strictEqual(await b.take('loop-1'), false);
    assert.strictEqual(await b.take('loop-2'), true, 'another name is not held up');
    assert.strictEqual(await a.free('loop-1'), true);
    assert.strictEqual(await b.take('loop-1'), true);
  });
  await test('a server does not take twice what it already holds, though the database would give it', async () => {
    const db = database(), a = claims({ open: db.open });
    assert.strictEqual(await a.take('x'), true);
    assert.strictEqual(await a.take('x'), false);
    const both = await Promise.all([a.take('y'), a.take('y')]);
    assert.deepStrictEqual(both.sort(), [false, true], 'asked for at the same moment, it is given once');
    assert.deepStrictEqual(a.mine().sort(), ['x', 'y']);
  });
  await test('every claim of a server is on one connection', async () => {
    const db = database(), a = claims({ open: db.open });
    await Promise.all(['p', 'q', 'r'].map(n => a.take(n)));
    assert.strictEqual(db.open.opened, 1);
  });
  await test('a server that stops lets everything go: what it held is open to the next', async () => {
    const db = database(), a = claims({ open: db.open }), b = claims({ open: db.open });
    await a.take('loop-9'); const mine = db.open.last;
    assert.strictEqual(await b.take('loop-9'), false);
    mine.die();
    assert.strictEqual(await b.take('loop-9'), true);
  });
  await test('when its connection is lost a server goes on: it keeps what it was doing to itself, frees it quietly, and claims anew on a new connection', async () => {
    const db = database(), said = [], a = claims({ open: db.open, log: l => said.push(l) });
    await a.take('long-run'); db.open.last.die();
    assert.strictEqual(said.length, 1);
    assert.strictEqual(a.has('long-run'), true, 'the work is still going here');
    assert.strictEqual(await a.take('long-run'), false, 'so it is not begun again here');
    assert.strictEqual(await a.take('other'), true, 'and a new connection is opened for the next claim');
    assert.strictEqual(db.open.opened, 2);
    assert.strictEqual(await a.free('long-run'), true);
    assert.strictEqual(a.has('long-run'), false);
  });
  await test('when the database cannot be asked, nothing is taken and nothing is left held', async () => {
    const a = claims({ open: async () => { throw new Error('too many connections'); } });
    await assert.rejects(() => a.take('z'), /too many connections/);
    assert.strictEqual(a.has('z'), false);
  });
  await test('freeing what is not held does nothing', async () => {
    const db = database(), a = claims({ open: db.open });
    assert.strictEqual(await a.free('never'), false);
    assert.strictEqual(db.open.opened, undefined, 'and opens no connection');
  });
  await test('two jobs whose time comes in the same moment: their questions go to the connection one after the other', async () => {
    const db = database(), a = claims({ open: db.open });
    const got = await Promise.all([a.take('job-1'), a.take('job-2'), a.take('loop-7'), a.take('job-1')]);
    assert.deepStrictEqual(got, [true, true, true, false]);
    await Promise.all([a.free('job-1'), a.take('job-3'), a.free('job-2'), a.free('loop-7'), a.take('job-4')]);
    assert.deepStrictEqual(a.mine().sort(), ['job-3', 'job-4']);
    assert.strictEqual(db.open.overlaps || 0, 0, 'a question was sent while another was still being answered');
    assert.strictEqual(db.open.opened, 1, 'on one connection');
    // a question that fails does not hold up the ones behind it
    const c = db.open.last, ask = c.query; let failed = false;
    c.query = async (sql, args) => { if (!failed) { failed = true; throw new Error('could not be asked'); } return ask(sql, args); };
    const two = await Promise.allSettled([a.take('x'), a.take('y')]);
    assert.deepStrictEqual(two.map(r => r.status), ['rejected', 'fulfilled']); assert.strictEqual(two[1].value, true);
    assert.deepStrictEqual(a.mine().sort(), ['job-3', 'job-4', 'y'], 'what could not be asked for is not held');
  });
  console.log('claims: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
