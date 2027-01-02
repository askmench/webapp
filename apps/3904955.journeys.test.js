// Tests for apps/3904955.journeys.js: what people do here, gone through from end to end. Run: node apps/3904955.journeys.test.js
'use strict';
const assert = require('assert');
const { RUN, trial, newcomer } = require('./3904955.journeys');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
// a pool of one connection that writes down what it is asked
function pool({ broken = () => false } = {}) { const asked = [], out = []; let busy = false;
  return { asked, out, connect: async () => ({ query: async sql => { assert.ok(!busy, 'one question at a time'); busy = true; await new Promise(r => setImmediate(r)); busy = false; asked.push(sql); if (broken(sql)) throw new Error('no'); return { rows: [{ n: asked.length }] }; }, release: bad => out.push(bad) }) }; }

(async () => {
  await test('a trial is one change, taken back whatever is done in it: a change of its own is inside it', async () => {
    const p = pool(), got = await trial(p, async T => { const c = await T.pool.connect(); await c.query('BEGIN'); await c.query('INSERT 1'); await c.query('COMMIT'); c.release(); await c.query('BEGIN'); await c.query('ROLLBACK'); return (await T.q('SELECT 1'))[0].n > 0; });
    assert.strictEqual(got, true); assert.deepStrictEqual(p.asked.filter(s => !/^SET/.test(s)), ['BEGIN', 'SAVEPOINT a_trial', 'INSERT 1', 'RELEASE SAVEPOINT a_trial', 'SAVEPOINT a_trial', 'ROLLBACK TO SAVEPOINT a_trial', 'SELECT 1', 'ROLLBACK']);
    assert.ok(p.asked[1].includes('statement_timeout') && p.asked[2].includes('lock_timeout')); assert.deepStrictEqual(p.out, [undefined]); assert.ok(!p.asked.includes('COMMIT'));
  });
  await test('it is taken back when what is tried breaks, or takes too long, and questions asked at once wait for each other', async () => {
    const p = pool(); await assert.rejects(trial(p, async T => { await Promise.all([T.q('A'), T.q('B'), T.q('C')]); throw new Error('it broke'); }), /it broke/); assert.strictEqual(p.asked[p.asked.length - 1], 'ROLLBACK'); assert.deepStrictEqual(p.asked.slice(3, 6), ['A', 'B', 'C']);
    const late = pool(); let after; await assert.rejects(trial(late, T => new Promise(() => { after = () => T.q('LATE'); }), { most: 20 }), /longer than/); assert.strictEqual(late.asked[late.asked.length - 1], 'ROLLBACK'); await assert.rejects(after(), /over/); assert.ok(!late.asked.includes('LATE'));
  });
  await test('a connection that could not take it back is closed, and never used again', async () => { const p = pool({ broken: s => s === 'ROLLBACK' }); await trial(p, async () => 1); assert.deepStrictEqual(p.out, [true]); });

  // a site that answers as it should. `over` changes one part
  const site = over => { let t = 0; const x = { now: () => (t += 40), left: [], site: async () => ({ id: 1, handle: 'MENCH', name: 'Mench' }), app: async () => ({ id: 5, handle: 'TestCases' }), contact: async () => 'owner@example.com', q: async () => x.left,
    trial: async work => work({ pool: {}, q: async sql => (/FROM mench\.active_entities/.test(sql) ? [{ id: 9, handle: 'TrialMember', name: 'Trial Member' }] : [{ hashtag: 'ATrial', refs: x.refs ?? 1 }]) }),
    reach: { never: 'as it is', wentOut: 'for everybody else' }, signIn: ({ sendEmail, DEV, reach }) => { assert.strictEqual(DEV, false, 'no code is printed'); assert.strictEqual(reach.never, 'as it is'); assert.strictEqual(typeof reach.wentOut, 'function', 'what is handed to the trial went to nobody, and Mench is not told that it did'); return { loginStart: async (s, { contact }) => { if (!x.mute) sendEmail(contact, 'Your code', 'It is 123456, good for 10 minutes'); return { ok: true, ticket: 'slip' }; }, signup: async () => (x.shut ? { ok: false, error: 'closed' } : { ok: true, handle: 'TrialMember', cookie: 'c' }),
      loginVerify: async (s, { contact, code, ticket }) => (code !== '123456' && !x.careless ? { ok: false } : x.forgets && ticket ? { ok: false } : contact === 'owner@example.com' ? { ok: true, cookie: 'mench_session=1; Path=/' } : { ok: true, fresh: true, ticket: 'pass' }) }; },
    get: async (path, o) => { assert.deepStrictEqual([path, o.cookie], ['/api/me', 'mench_session=1']); return { status: 200, data: { entity: x.nobody ? null : { id: 1, handle: 'Shervin' } } }; },
    pub: { publish: async (p, q, w) => { assert.ok(w.text.includes('@TestCases') && w.me.id === 9); if (x.silent) throw new Error('Mench is busy'); return { id: 12 }; } },
    desk: () => ({ create: async (s, by, b) => { assert.deepStrictEqual([by.id, b.people], [1, ['TrialMember']]); return { hashtag: 'ATask' }; }, setState: async (s, who) => { assert.strictEqual(who.id, 9); return x.stuck ? { ok: false, error: 'not yours' } : (x.did = true, { ok: true, state: 'Finished' }); },
      list: async (s, who) => { assert.strictEqual(who.id, 9); return { tasks: x.unseen ? [] : [{ hashtag: 'ATask', done: !!x.did && !x.lingers }] }; } }), ...over }; return x; };
  const me = { id: 1, handle: 'Shervin' };
  await test('signing in: passes when a code is made and taken, and fails for each thing that can be wrong with it', async () => {
    const ok = await RUN.TestSignIn(site(), { me }); assert.ok(ok.ok && /ms$/.test(ok.figure), ok.says);
    for (const [over, says] of [[{ mute: true }, /No code was sent/], [{ careless: true }, /A wrong code was taken/], [{ forgets: true }, /refused/], [{ nobody: true }, /did not know who came/]]) { const r = await RUN.TestSignIn(site(over), { me }); assert.ok(!r.ok && says.test(r.says), r.says); }
    assert.ok((await RUN.TestSignIn(site({ contact: async () => null }), { me })).ok, 'nobody to try it with is no failure');
  });
  await test('somebody new: joins, publishes, is given a task and finishes it, once for the three cases', async () => {
    let times = 0; const x = site(), was = x.trial; x.trial = w => { times++; return was(w); }; const m = { me };
    for (const c of ['TestJoin', 'TestPublish', 'TestTaskDone']) { const r = await RUN[c](x, m); assert.ok(r.ok && r.figure, c + ': ' + r.says); } assert.strictEqual(times, 1);
  });
  await test('what stops them fails the case it stopped, says why, and the ones after it say they were not reached', async () => {
    const say = async over => { const m = { me }, x = site(over); return Object.fromEntries(await Promise.all(['TestJoin', 'TestPublish', 'TestTaskDone'].map(async c => [c, await RUN[c](x, m)]))); };
    const a = await say({ shut: true }); assert.ok(!a.TestJoin.ok && /closed/.test(a.TestJoin.says) && !a.TestPublish.ok && /Not reached/.test(a.TestPublish.says));
    const b = await say({ silent: true }); assert.ok(b.TestJoin.ok && /Mench is busy/.test(b.TestPublish.says) && /Not reached/.test(b.TestTaskDone.says));
    const c = await say({ refs: 0 }); assert.ok(/without its reference/.test(c.TestPublish.says)); const d = await say({ stuck: true }); assert.ok(d.TestPublish.ok && /not yours/.test(d.TestTaskDone.says));
    assert.ok(/not in the tasks/.test((await say({ unseen: true })).TestTaskDone.says)); assert.ok(/still open in their tasks/.test((await say({ lingers: true })).TestTaskDone.says), 'as finished tasks stayed in My tasks due until 22 December');
    const left = await newcomer(Object.assign(site(), { left: [{}] })); assert.ok(/not taken back/.test(left.stopped), 'a trial that stays on Mench is the worst of all');
  });
  await test('an AI that is asked: counted from what came, and failing when most did not', async () => {
    const say = (came, missed) => RUN.TestAIAnswers({ answered: async () => ({ came, missed: missed.map(kind => ({ kind })) }) });
    assert.ok((await say([], [])).ok); assert.ok(/^2 of the 2 answers asked for in the last day came$/.test((await say([null, null], [])).says), 'a loop\'s intent is older than its answers: they are counted, and not timed'); const ok = await say([4, 9, 30, null], ['credit', 'error']); assert.ok(ok.ok && ok.figure === '4 of 6' && /within 9.0 s/.test(ok.says) && /1 because the maker's credit was used up, 1 for another reason/.test(ok.says), ok.says);
    assert.ok(!(await say([4], ['error', 'error', 'error'])).ok); assert.ok((await say([], ['key', 'key'])).ok, 'two are too few to say');
  });
  await test("a guest's message: how long after it was written it was here", async () => {
    const now = 1766000000, say = rows => RUN.TestGuestMessages({ now: () => now * 1000 + 247, guests: async () => ({ at: 3, list: 4 }), q: async (sql, args) => { assert.deepStrictEqual([args[0], args[2]], [3, 4]); assert.ok(Number.isInteger(args[1])); return rows.map(([ago, wait]) => ({ sent: now - ago, came: now - ago + wait })); } });
    const ok = await say([[7200, 8], [6000, 9], [90000, 4000], [3000, 700]]); assert.ok(ok.ok && ok.figure === '9.0 s' && /2 took more than 10 minutes/.test(ok.says), ok.says);
    assert.ok(!(await say([[7200, 900], [6000, 1200], [3000, 700], [1000, 5]])).ok); assert.ok((await say([])).ok); assert.ok((await RUN.TestGuestMessages({ now: () => 1, guests: async () => ({ at: 0, list: 0 }) })).ok);
  });
  console.log('journeys: ' + passed + ' tests passed');
})();
