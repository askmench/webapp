// Background jobs (apps/6172865.js): every turn is counted and said, a failure is known, and a job that is one server's is one server's.
'use strict';
const assert = require('assert');
const jobsOf = require('./6172865');

let passed = 0;
const test = async (name, f) => { await f(); passed++; };
// a clock that is moved by hand, claims that are a shared set, a log and a ledger that are lists
const world = () => { const w = { t: 1e12, lines: [], kept: [], paused: new Set(), locks: new Set() };
  w.claimsFor = () => { const mine = new Set(); return { take: async n => { if (w.locks.has(n)) return false; w.locks.add(n); mine.add(n); return true; }, free: async n => { if (mine.delete(n)) w.locks.delete(n); } }; };
  w.make = (more = {}) => jobsOf({ now: () => w.t, log: l => w.lines.push(l), claims: w.claimsFor(), paused: async () => w.paused, record: async (j, e, by) => { w.kept.push([j.key, e.state, e.said, by ? by.handle : null]); }, beat: 0, ...more });
  return w; };

(async () => {
  await test('a turn that did something is said in the log with how long it took, and one with nothing to do is only counted', async () => {
    const w = world(), jobs = w.make(); let n = 0;
    jobs.add({ key: 'JobLoops', every: 20000, run: async () => { w.t += 40; return ++n === 2 ? 'ran #Morning' : ''; } });
    jobs.start();
    await jobs.turn('JobLoops'); await jobs.turn('JobLoops'); await jobs.turn('JobLoops'); await jobs.turn('JobLoops');
    assert.deepStrictEqual(w.lines, ['[jobs] JobLoops: ran #Morning (40 ms)']);
    const [j] = await jobs.list();
    assert.deepStrictEqual(j.counts, { turns: 4, did: 1, none: 3, failed: 0, row: 0, passed: 0, elsewhere: 0 });
    assert.deepStrictEqual(j.log.map(e => [e.state, e.n || 1]), [['none', 2], ['did', 1], ['none', 1]], 'the quiet turns one after the other are one line');
    assert.strictEqual(j.lastDid.said, 'ran #Morning'); assert.strictEqual(j.state, 'ok');
    assert.deepStrictEqual(w.kept, [], 'and nothing of it is written on the ledger');
  });
  await test('a failure is said once, kept on the ledger once, called failing after three, and the turn that works again is said and kept', async () => {
    const w = world(), jobs = w.make(); let bad = true;
    jobs.add({ key: 'JobAIBatches', every: 60000, run: async () => { if (bad) throw new Error('the service at ops@example.com did not answer'); return ''; } });
    jobs.start();
    for (let i = 0; i < 12; i++) await jobs.turn('JobAIBatches');
    assert.strictEqual(w.lines.length, 2, 'the first, and the tenth in a row');
    assert.ok(/failed after 0 ms: the service at \[address\] did not answer/.test(w.lines[0]), w.lines[0]); assert.ok(/failed 10 times in a row/.test(w.lines[1]));
    assert.deepStrictEqual(w.kept, [['JobAIBatches', 'failed', 'the service at [address] did not answer', null]]);
    assert.strictEqual((await jobs.list())[0].state, 'failing');
    bad = false; await jobs.turn('JobAIBatches');
    assert.ok(/works again, after 12 turns that failed/.test(w.lines[2]));
    assert.deepStrictEqual(w.kept[1], ['JobAIBatches', 'none', 'works again, after 12 turns that failed', null]);
    assert.strictEqual((await jobs.list())[0].state, 'ok');
  });
  await test('a job that is one server\'s at a time: the second server passes its turn over, and has it once the first is done', async () => {
    const w = world(), a = w.make(), b = w.make(); let going = 0, most = 0, release;
    const work = async () => { most = Math.max(most, ++going); await new Promise(r => { release = r; }); going--; return 'answered 1 batch'; };
    a.add({ key: 'JobAIBatches', every: 60000, single: true, run: work }); b.add({ key: 'JobAIBatches', every: 60000, single: true, run: work });
    const first = a.turn('JobAIBatches'); await new Promise(r => setImmediate(r));
    assert.strictEqual((await b.turn('JobAIBatches')).state, 'elsewhere');
    release(); assert.strictEqual((await first).state, 'did'); assert.strictEqual(most, 1);
    const second = b.turn('JobAIBatches'); await new Promise(r => setImmediate(r)); release();
    assert.strictEqual((await second).state, 'did');
    assert.strictEqual((await b.list())[0].counts.elsewhere, 1);
  });
  await test('a turn that comes while the last is still going is passed over, and one that goes on far too long is called stuck', async () => {
    const w = world(), jobs = w.make(); let release;
    jobs.add({ key: 'JobLoops', every: 20000, run: () => new Promise(r => { release = r; }) });
    jobs.start();
    const long = jobs.turn('JobLoops'); await new Promise(r => setImmediate(r));
    assert.strictEqual((await jobs.turn('JobLoops')).state, 'busy');
    assert.strictEqual((await jobs.list())[0].state, 'running');
    w.t += 1801000; assert.strictEqual((await jobs.list())[0].state, 'stuck');
    release(''); await long; assert.strictEqual((await jobs.list())[0].counts.passed, 1);
  });
  await test('a paused job is passed over on its times, still runs by hand, and a run by hand is kept on the ledger with who ran it', async () => {
    const w = world(), jobs = w.make(); let n = 0;
    jobs.add({ key: 'JobTestCases', every: 900000, run: async () => { n++; return '112 of 112 pass'; } });
    jobs.add({ key: 'JobAdministrators', every: 60000, fixed: true, run: async () => { n += 100; return ''; } });
    w.paused.add('JobTestCases'); w.paused.add('JobAdministrators');
    assert.strictEqual((await jobs.turn('JobTestCases')).state, 'paused'); await jobs.turn('JobTestCases'); assert.strictEqual(n, 0);
    await jobs.turn('JobAdministrators'); assert.strictEqual(n, 100, 'a job that is not paused from here runs whatever the ledger says');
    const e = await jobs.run('JobTestCases', { id: 1, handle: 'Shervin' });
    assert.strictEqual(e.state, 'did'); assert.strictEqual(e.by, 'Shervin'); assert.strictEqual(n, 101);
    assert.deepStrictEqual(w.kept, [['JobTestCases', 'did', '112 of 112 pass', 'Shervin']]);
    const [j] = await jobs.list(); assert.deepStrictEqual(j.can, { run: true, pause: true });
    assert.deepStrictEqual(j.log.map(x => [x.state, x.n || 1]), [['did', 1], ['paused', 2]]);
    assert.deepStrictEqual((await jobs.list())[1].can, { run: true, pause: false });
  });
  await test('what a job asks to be kept is kept; the rest of what it does is not', async () => {
    const w = world(), jobs = w.make(); let keep = false;
    jobs.add({ key: 'JobTestCases', every: 900000, run: async () => ({ said: '110 of 112 pass', keep }) });
    await jobs.turn('JobTestCases'); keep = true; await jobs.turn('JobTestCases');
    assert.deepStrictEqual(w.kept, [['JobTestCases', 'did', '110 of 112 pass', null]]);
  });
  await test('a job whose time came and went without a turn is late; one another module keeps says how it stands itself', async () => {
    const w = world(), jobs = w.make();
    jobs.add({ key: 'JobLoops', every: 20000, run: async () => '' });
    jobs.add({ key: 'JobConnections', kept: 'Connectors', reads: async () => ({ every: 300000, turned: w.t - 100000, busy: true, said: '2 imports under way' }) });
    jobs.add({ key: 'JobServerStart', once: true });
    assert.strictEqual((await jobs.list())[0].state, 'waiting', 'not set going yet: the server is still starting');
    jobs.start(['JobServerStart']); assert.strictEqual((await jobs.list())[0].state, 'waiting', 'setting some jobs going leaves the others waiting');
    jobs.start(); jobs.stop(); jobs.start(); jobs.start();    // the timers are set once and can be taken down (they are not waited for here)
    await jobs.turn('JobLoops'); w.t += 30000; let l = await jobs.list();
    assert.strictEqual(l[0].state, 'ok'); assert.strictEqual(l[0].next, new Date(w.t - 30000 + 20000).toISOString());
    assert.deepStrictEqual([l[1].state, l[1].every, l[1].last.said, l[1].can.run], ['running', 300000, '2 imports under way', false]);
    w.t += 120000; l = await jobs.list(); assert.strictEqual(l[0].state, 'late');
    await jobs.said('JobServerStart', 'started on code 138fe90 in 96 s', { ms: 96000 });
    assert.ok(w.lines.some(x => x === '[jobs] JobServerStart: started on code 138fe90 in 96 s (1.6 min)') || w.lines.some(x => /JobServerStart: started on code 138fe90/.test(x)));
    assert.deepStrictEqual(w.kept[0], ['JobServerStart', 'did', 'started on code 138fe90 in 96 s', null]);
    assert.strictEqual((await jobs.run('JobServerStart', { id: 1, handle: 'Shervin' })), null, 'what happens once is not run by hand');
    jobs.stop();
  });
  await test('how often a job has its turn is the ledger\'s to say: set at the start, set again where it changed, and a job with no number waits', async () => {
    const w = world(), says = new Map([['JobLoops', 20000], ['JobTestCases', 900000], ['JobHomePages', 500], ['JobConnections', 300000]]), told = [], jobs = w.make({ pace: async () => says }), of = async k => (await jobs.list()).find(j => j.key === k);
    for (const key of ['JobLoops', 'JobTestCases', 'JobHomePages', 'JobInvoices']) jobs.add({ key, run: async () => '' }); jobs.add({ key: 'JobConnections', kept: 'Connectors', paced: ms => told.push(ms), reads: async () => ({}) });
    jobs.start(['JobHomePages']); assert.strictEqual((await of('JobHomePages')).state, 'waiting', 'the ledger was not read yet');
    await jobs.paced(); assert.deepStrictEqual([(await of('JobHomePages')).every, (await of('JobHomePages')).state, (await of('JobLoops')).state], [2000, 'ok', 'waiting'], 'never more often than every two seconds');
    jobs.start(); assert.deepStrictEqual([(await of('JobLoops')).every, (await of('JobLoops')).state, (await of('JobInvoices')).every, (await of('JobInvoices')).state, told], [20000, 'ok', 0, 'waiting', [300000]]);
    assert.strictEqual((await of('JobTestCases')).next, new Date(w.t + 180000).toISOString(), 'the first turn of a job that has its turn seldom comes soon'); assert.strictEqual((await of('JobLoops')).next, new Date(w.t + 20000).toISOString());
    says.set('JobLoops', 60000); says.delete('JobTestCases'); await jobs.paced(); assert.deepStrictEqual([(await of('JobLoops')).every, (await of('JobTestCases')).state], [60000, 'waiting']);
    assert.deepStrictEqual(w.lines, ['[jobs] JobLoops has its turn every 1 min from now on, in place of every 20 s', '[jobs] JobTestCases has no pace on the ledger, and waits']);
    jobs.stop();
  });
  await test('when the claim cannot be asked for, the turn is not begun, and that is said', async () => {
    const w = world(), jobs = w.make({ claims: { take: async () => { throw new Error('too many connections'); }, free: async () => {} } }); let ran = 0;
    jobs.add({ key: 'JobGenieBilling', every: 3600000, single: true, run: async () => { ran++; return ''; } });
    assert.strictEqual((await jobs.turn('JobGenieBilling')).state, 'unbegun'); assert.strictEqual(ran, 0);
    assert.ok(/was not begun: too many connections/.test(w.lines[0]));
  });
  console.log('jobs: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
