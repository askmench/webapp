// The clock of loops (apps/3904406.loopclock.js): a loop runs once, a run that was missed is made up, and a run that was cut off is
// found so and run again. Run: node apps/3904406.loopclock.test.js
// The ledger here is a list of views that voids as the ledger does; the database is a stand-in that locks as PostgreSQL
// does, by connection; a server is a clock with claims of its own, and a server that stops loses its connection.
'use strict';
const assert = require('assert');
const { EventEmitter } = require('events');
const claimsOf = require('../claims'), clockOf = require('./3904406.loopclock'), cron = require('./3904406.cron'), loops = require('./3904406');

function database() {
  const locks = new Map(); let n = 0;
  const open = () => { const id = ++n, c = new EventEmitter();
    const drop = () => { for (const [k, v] of locks) if (v === id) locks.delete(k); };
    c.query = async (sql, [name]) => {
      if (c.dead) throw new Error('the connection is closed');
      if (/pg_try_advisory_lock/.test(sql)) { const by = locks.get(name); if (by && by !== id) return { rows: [{ got: false }] }; locks.set(name, id); return { rows: [{ got: true }] }; }
      if (/pg_advisory_unlock/.test(sql)) { if (locks.get(name) === id) locks.delete(name); return { rows: [{}] }; }
      throw new Error('not a statement of claims.js: ' + sql);
    };
    c.end = async () => { c.dead = true; drop(); c.emit('end'); };
    c.die = () => { c.dead = true; drop(); c.emit('error', new Error('terminating connection')); };
    return c; };
  return { locks, open };
}
// the views of loops, as the ledger keeps them: one that replaces another voids it
function ledger() {
  const views = []; let id = 100;
  const live = post => views.filter(v => v.post === post && !v.voided);
  const isCut = v => String(v.value || '').startsWith(loops.CUT);
  return { views,
    write(post, num, value, voids) { if (voids) { const old = views.find(v => v.id === voids); assert.ok(old && !old.voided, 'a view is replaced once'); old.voided = true; } views.push({ id: ++id, post, num, value: value || null }); return id; },
    lastOf: async posts => new Map(posts.map(p => [p, live(p).filter(v => !isCut(v)).sort((a, b) => b.id - a.id)[0]]).filter(x => x[1]).map(([p, v]) => [p, { id: v.id, num: v.num, value: v.value }])),
    cutsOf: async (loop, num) => live(loop.post).filter(v => v.num === num && isCut(v)).length,
    of: post => live(post).map(v => v.num + ': ' + (v.value || '(blank)')) };
}
const MIN = 60000, T0 = Date.UTC(2026, 11, 12, 8, 58), M0 = T0 / MIN;      // 08:58 UTC: two minutes before nine
const LOOPS = () => [{ post: 1, hashtag: 'Morning', spec: cron.parse('0 9 * * *'), creator: 7, version: 11 }, { post: 2, hashtag: 'Hourly', spec: cron.parse('30 * * * *'), creator: 7, version: 12 }];
// A world: one ledger, one database, one clock on the wall. server() is a server of it: a clock of loops with claims of
// its own. Its runs do what loopRun does: nothing if a view of that minute stands, else "Under way: started" at once,
// the work, and the view of its end in place of the first.
function world({ list = LOOPS() } = {}) {
  // (each loop's post was written a minute before the test begins: nothing from before that is owed)
  const L = ledger(), db = database(), w = { now: T0, L, db, list, paused: new Set(), floors: new Map(list.map(l => [l.post, M0 - 1])), logs: [] };
  w.at = minute => { w.now = minute * MIN + 5000; };
  w.server = (name, { slow = false } = {}) => {
    const s = { name, began: [], ended: [], gates: [], dead: false, stop: false, client: null };
    const claims = claimsOf({ open: async () => (s.client = db.open()) });
    s.claims = claims;
    s.clock = clockOf({ now: () => w.now, log: line => w.logs.push(name + ' ' + line), claims, cron, loops, open: 190, stopping: () => s.stop,
      loopsOf: async () => w.list, lastOf: L.lastOf, pausedOf: async () => w.paused, floorOf: async loop => { w.floored = (w.floored || 0) + 1; return w.floors.get(loop.post) || 0; }, cutsOf: L.cutsOf,
      writeCut: async (loop, view, value) => { L.write(loop.post, view.num, value, view.id); },
      run: async (loop, minute, { done }) => {
        const last = (await L.lastOf([loop.post])).get(loop.post);
        if (last && last.num >= minute) return null;
        const first = L.write(loop.post, minute, loops.STARTED);
        s.began.push(loop.hashtag + ' ' + (minute - M0));
        if (slow) await new Promise(go => s.gates.push(go));       // the work: ends when the test lets it
        if (s.dead) return new Promise(() => {});                  // a server that stopped writes nothing more
        L.write(loop.post, minute, s.says || null, first);
        s.ended.push(loop.hashtag + ' ' + (minute - M0));
        return { open: false };
      } });
    // the server stops, as a deploy stops it: whatever it was doing is never ended, and its claims are free
    s.die = () => { s.dead = true; if (s.client) s.client.die(); for (const go of s.gates.splice(0)) go(); };
    s.look = async () => { const said = await s.clock.due(); return said; };
    s.settle = async () => { await s.clock.idle(); return s.clock.due(); };      // what the runs that have ended came to
    return s;
  };
  return w;
}
const tick = () => new Promise(done => setImmediate(done));
const until = async ok => { for (let i = 0; i < 200 && !ok(); i++) await tick(); assert.ok(ok(), 'it did not come to pass'); };

let passed = 0;
const test = async (name, f) => { try { await f(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
(async () => {
  await test('a loop runs when its minute comes, once, and not again in that minute or the next', async () => {
    const w = world(), a = w.server('a');
    assert.strictEqual(await a.look(), ''); await a.clock.idle();
    assert.deepStrictEqual(a.began, [], 'two minutes before nine, nothing is owed');
    w.at(M0 + 2); await a.look(); assert.strictEqual(await a.settle(), 'ran #Morning in 0 ms');
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': (blank)'], 'its first view, under way, was replaced by how it ended');
    w.now += 20000; await a.look(); await a.clock.idle();
    w.at(M0 + 3); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, ['Morning 2']);
    assert.deepStrictEqual(a.claims.mine(), [], 'its claim is free once it has ended');
  });

  await test('two servers side by side: the loop is run by one of them', async () => {
    const w = world(), a = w.server('a', { slow: true }), b = w.server('b');
    w.at(M0 + 2);
    await a.look(); await until(() => a.began.length === 1);
    await b.look(); await b.clock.idle();                      // a is at it: its claim is held
    assert.deepStrictEqual(b.began, []);
    w.at(M0 + 3); await b.look(); await b.clock.idle();
    assert.deepStrictEqual(b.began, [], 'a minute on, the run is still under way on a, and is left alone');
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': ' + loops.STARTED]);
    a.gates.shift()(); assert.strictEqual(await a.settle(), 'ran #Morning in 60.0 s', 'and says how long the run took');
    w.at(M0 + 4); await b.look(); await b.clock.idle(); await a.look(); await a.clock.idle();
    assert.deepStrictEqual([a.began, b.began], [['Morning 2'], []]);
    assert.strictEqual(w.L.views.filter(v => !v.voided).length, 1, 'one view of one run');
  });

  await test('a run no server made is made up by the first server that looks, once, and says which minute it was for', async () => {
    const w = world(), a = w.server('a');
    w.at(M0 + 47);                                             // the server comes up at 09:45: nine o'clock went by with none running
    await a.look(); assert.strictEqual(await a.settle(), 'made up #Morning for ' + clockOf.at(M0 + 2) + ' in 0 ms; made up #Hourly for ' + clockOf.at(M0 + 32) + ' in 0 ms');
    assert.deepStrictEqual(a.began, ['Morning 2', 'Hourly 32'], 'each for the minute it was owed, the latest its schedule names');
    assert.deepStrictEqual(a.clock.counts(), { cut: 0, madeUp: 2 });
    w.at(M0 + 48); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began.length, 2, 'made up once');
    // a day and more without a server: only the latest minute is owed, and nothing from before the last day
    const old = world({ list: [LOOPS()[1]] }), c = old.server('c');
    old.at(M0 + 60 * 30); await c.look(); await c.clock.idle();
    assert.deepStrictEqual(c.began, ['Hourly ' + (60 * 30 - 28)], 'the half hour just gone, and not the twenty-nine before it');
  });

  await test('nothing is owed from before the post was last written, or from before the loop was set going again', async () => {
    const w = world(), a = w.server('a');
    w.floors.set(1, M0 + 10);                                  // written (or resumed) at 09:08: nine o'clock was not its to run
    w.at(M0 + 20); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, []);
    w.paused.add(2); w.at(M0 + 32); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, [], 'a paused loop is passed over when its minute comes');
    w.paused.delete(2); w.floors.set(2, M0 + 40); w.at(M0 + 41); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, [], 'and set going again, it does not run for what it skipped');
    w.at(M0 + 92); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, ['Hourly 92']);
  });

  await test('a run cut off by a deploy is found so, said on the loop, and run again by the next server', async () => {
    const w = world(), a = w.server('a', { slow: true }), b = w.server('b');
    w.at(M0 + 2); await a.look(); await until(() => a.began.length === 1);
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': ' + loops.STARTED]);
    a.die();                                                   // the deploy stops the old server in the middle of the run
    w.at(M0 + 3); await b.look(); const said = await b.settle();
    assert.strictEqual(said, 'ran #Morning again after it was cut off in 0 ms');
    assert.deepStrictEqual(b.began, ['Morning 2'], 'run again for the minute it was owed');
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': ' + loops.cutOff(), (M0 + 2) + ': (blank)'], 'the unfinished view was replaced by what became of it, and the run that followed left its own');
    assert.ok(w.logs.some(l => /^b \[loops\] #Morning: its run of .* was cut off, the server running it stopped: run again now$/.test(l)), w.logs.join('\n'));
    assert.deepStrictEqual(b.clock.counts(), { cut: 1, madeUp: 0 });
    w.at(M0 + 4); await b.look(); await b.clock.idle();
    assert.deepStrictEqual(b.began, ['Morning 2'], 'and not a third time');
    assert.ok(loops.isCut(loops.cutOff()) && loops.read(loops.cutOff()).state === 'trouble');
  });

  await test('a run that is cut off every time is run again twice, then left until its next time, and says so', async () => {
    const w = world({ list: [LOOPS()[0]] }), servers = [];
    const cutAt = async minute => { const s = w.server('s' + servers.length, { slow: true }); servers.push(s); w.at(minute); await s.look(); await until(() => s.began.length === 1); s.die(); return s; };
    await cutAt(M0 + 2); await cutAt(M0 + 3); await cutAt(M0 + 4);      // begun three times, and its server stopped each time
    const last = w.server('last');
    w.at(M0 + 5); await last.look();
    assert.strictEqual(await last.settle(), 'left #Morning after it was cut off 3 times');
    assert.deepStrictEqual(last.began, [], 'not begun a fourth time');
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': ' + loops.cutOff(), (M0 + 2) + ': ' + loops.cutOff(), (M0 + 2) + ': ' + loops.leftCut(3)]);
    assert.strictEqual(loops.read(loops.leftCut(3)).state, 'trouble');
    w.at(M0 + 6); await last.look(); await last.clock.idle();
    assert.deepStrictEqual(last.began, [], 'what it was left with is the view of that minute: nothing more is owed for it');
    w.at(M0 + 2 + 24 * 60); await last.look(); await last.clock.idle();
    assert.deepStrictEqual(last.began, ['Morning ' + (2 + 24 * 60)], 'it runs again when its time next comes');
  });

  await test('a run cut off while its connections were being updated is closed with what it had done, and is not made again', async () => {
    const w = world({ list: [LOOPS()[0]] }), b = w.server('b');
    // the server before this one asked @Claude, began two updates, said so, and stopped: its view is under way, its claim is free
    w.L.write(1, M0 + 2, 'Under way: asked @Claude; updating @GuestyCanada @GuestyUSA');
    w.at(M0 + 3); await b.look();
    assert.strictEqual(await b.settle(), 'closed #Morning, cut off after it had done its part');
    assert.deepStrictEqual(b.began, [], 'the AI apps are not asked a second time');
    assert.deepStrictEqual(w.L.of(1), [(M0 + 2) + ': asked @Claude. Not done: @GuestyCanada @GuestyUSA: the server stopped while they were being updated (a deploy or a restart), so how that ended was not seen here. The update is taken up again by itself']);
    assert.deepStrictEqual([loops.read(w.L.of(1)[0].slice(String(M0 + 2).length + 2)).state, loops.isCut(loops.cutLate('Under way: updating @X'))], ['found', false], 'it is how that minute ended: nothing more is owed for it');
    assert.strictEqual(loops.cutLate('Under way: updating @GuestyCanada'), 'Not done: @GuestyCanada: the server stopped while it was being updated (a deploy or a restart), so how that ended was not seen here. The update is taken up again by itself');
    assert.ok(w.logs.some(l => /#Morning: its run of .* was cut off after its first part was done.*not run again/.test(l)));
    // a run whose email had gone out says so at once (loopRun): cut off after that, nobody is written to twice
    const sent = loops.soFar({ asked: ['Claude'], did: ['emailed 7 members of @SuperpowerOfIdeation: This week on Mench'] });
    assert.strictEqual(sent, 'Under way: asked @Claude; emailed 7 members of @SuperpowerOfIdeation: This week on Mench');
    assert.deepStrictEqual([loops.read(sent).state, loops.isStarted(sent), loops.isStarted(loops.STARTED)], ['open', false, true]);
    assert.strictEqual(loops.cutLate(sent), 'asked @Claude; emailed 7 members of @SuperpowerOfIdeation: This week on Mench. Not done: the server stopped before this run had ended (a deploy or a restart). What it had done is not done a second time');
    w.at(M0 + 4); await b.look(); await b.clock.idle();
    assert.deepStrictEqual(b.began, []); assert.strictEqual(w.L.of(1).length, 1);
    w.at(M0 + 2 + 24 * 60); await b.look(); await b.clock.idle();
    assert.deepStrictEqual(b.began, ['Morning ' + (2 + 24 * 60)], 'it runs again when its time next comes');
  });

  await test('a run that goes on after it returns keeps its claim until it says it has ended, and is not taken for cut off', async () => {
    const w = world({ list: [LOOPS()[0]] }), a = w.server('a'), b = w.server('b');
    let done = null;
    const run = clockOf({ now: () => w.now, claims: a.claims, cron, loops, loopsOf: async () => w.list, lastOf: w.L.lastOf, cutsOf: w.L.cutsOf, writeCut: async () => { throw new Error('not cut off'); },
      run: async (loop, minute, o) => { done = o.done; w.L.write(loop.post, minute, 'Under way: updating @GuestyCanada'); return { open: true }; } });
    w.at(M0 + 2); await run.due(); await run.idle();
    assert.deepStrictEqual(a.claims.mine(), ['mench-loop-1'], 'the claim is kept: a connection is still being updated');
    w.at(M0 + 3); await run.due(); await run.idle(); await b.look(); await b.clock.idle();
    assert.deepStrictEqual(b.began, []); assert.strictEqual(w.L.of(1).length, 1, 'neither server takes it for cut off while its claim is held');
    done(); await tick();
    assert.deepStrictEqual(a.claims.mine(), []);
    // and a view that has said "under way" for longer than a run can last is a leftover, not a run to make again
    const old = world({ list: [LOOPS()[1]] }), c = old.server('c');
    old.L.write(2, M0 + 32 - 600, 'Under way: updating @GuestyCanada');
    old.at(M0 + 32); await c.look(); assert.strictEqual(await c.settle(), 'ran #Hourly in 0 ms');
  });

  await test('a run that takes long holds up neither the next look nor a loop whose minute comes meanwhile, and is not begun twice', async () => {
    const w = world(), a = w.server('a', { slow: true });
    w.at(M0 + 2); assert.strictEqual(await a.look(), '', 'the look returns at once: the run goes on by itself');
    await until(() => a.began.length === 1);
    assert.deepStrictEqual(a.clock.runs().map(r => [r.hashtag, r.began > 0]), [['Morning', true]]);
    // (each says which post it is the run of: a server that stops tells by it whose answers the run made again will ask, server.js)
    assert.deepStrictEqual(a.clock.runs().map(r => r.post), [1]);
    w.at(M0 + 32); await a.look(); await until(() => a.began.length === 2);
    assert.deepStrictEqual(a.began, ['Morning 2', 'Hourly 32'], 'half an hour on, the other loop runs though the first has not ended');
    assert.strictEqual(a.clock.looked(), w.now, 'and Test Cases is told the loops were looked at');
    w.at(M0 + 33); await a.look(); await tick(); await tick();
    assert.deepStrictEqual(a.began.length, 2, 'the loop still running is passed over');
    a.gates.shift()(); a.gates.shift()();
    assert.strictEqual(await a.settle(), 'ran #Morning in 31 min; ran #Hourly in 60.0 s');
    assert.deepStrictEqual(a.clock.runs(), []);
  });

  await test('the loops of one look run one after the other, and a server asked to stop begins nothing more', async () => {
    const both = [{ post: 1, hashtag: 'First', spec: cron.parse('0 9 * * *'), creator: 7, version: 11 }, { post: 2, hashtag: 'Second', spec: cron.parse('0 9 * * *'), creator: 7, version: 12 }];
    const w = world({ list: both }), a = w.server('a', { slow: true }), b = w.server('b');
    w.at(M0 + 2); await a.look(); await until(() => a.began.length === 1);
    await tick(); await tick();
    assert.deepStrictEqual(a.began, ['First 2'], 'the second waits for the first');
    assert.deepStrictEqual(a.clock.runs().map(r => [r.hashtag, r.began > 0]), [['First', true], ['Second', false]]);
    a.stop = true;                                             // SIGTERM: the deploy has a new server up
    a.gates.shift()(); await a.clock.idle();
    assert.deepStrictEqual([a.began, a.ended], [['First 2'], ['First 2']], 'the run under way was let end; the one that waited was not begun');
    assert.strictEqual(await a.look(), 'ran #First in 0 ms'); assert.deepStrictEqual(a.clock.runs(), []);
    w.at(M0 + 3); await b.look(); assert.strictEqual(await b.settle(), 'made up #Second for ' + clockOf.at(M0 + 2) + ' in 0 ms');
    assert.deepStrictEqual(b.began, ['Second 2'], 'the next server finds it owed, and makes it');
  });

  await test('a database that cannot be asked for a claim means the run is not made unclaimed: it is found owed again at the next look', async () => {
    const w = world({ list: [LOOPS()[0]] }), a = w.server('a');
    let down = true; const take = a.claims.take;
    a.claims.take = async name => { if (down) throw new Error('the database is not answering'); return take(name); };
    w.at(M0 + 2); await a.look(); await a.clock.idle();
    assert.deepStrictEqual(a.began, []); assert.ok(w.logs.some(l => /#Morning: the database is not answering/.test(l)));
    down = false; w.at(M0 + 3); await a.look(); assert.strictEqual(await a.settle(), 'made up #Morning for ' + clockOf.at(M0 + 2) + ' in 0 ms');
  });

  console.log('loopclock: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
