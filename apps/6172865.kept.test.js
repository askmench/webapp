// The loops Mench keeps for itself (apps/6172865.kept.js), read and written as any loop is (apps/3904406.run.js), where MENCH_TEST_PG names a scratch database.
// Run: node apps/6172865.kept.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), mench = require('../ledger'), { ENTITY, INTENT, MENTION, INCLUDE, MENTIONS, VIEWS, FOLLOWS } = require('../ids');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  const url = process.env.MENCH_TEST_PG; if (!url) return console.log('own loops: no MENCH_TEST_PG, nothing was tried on a ledger');
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
  await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.chains_id_seq', 50000)`);
  const HOME = { id: 1 }, write = (by, type, c) => mench.write(q, 1, by, type, c), at = { Mention: MENTION };
  await q(`SELECT mench.append(1, 1, $1, p_id => $2, p_value => E'@Mention\\n\\nMention')`, [ENTITY, MENTION]); await write(ENTITY, INCLUDE, { entity_in: MENTIONS, entity_out: MENTION });
  for (const h of ['Loops', 'BackgroundJobs', 'LoopRun', 'LoopPaused', 'JobRun', 'LoopViewsFound', 'LoopViewsTrouble', 'JobLoops', 'JobSweep', 'JobStart', 'Ada']) at[h] = N(await write(1, ENTITY, { value: '@' + h + '\nfar fa-x\nThe ' + h }));
  for (const [kind, type] of [[VIEWS, 'LoopRun'], [FOLLOWS, 'JobRun'], [FOLLOWS, 'LoopPaused']]) await write(ENTITY, INCLUDE, { entity_in: kind, entity_out: at[type] });
  for (const [i, h] of ['JobSweep', 'JobLoops', 'JobStart'].entries()) await write(1, INCLUDE, { entity_in: at.BackgroundJobs, entity_out: at[h], num: i + 1 });
  const loop = async (by, tag, often, work) => { const id = N(await write(by, INTENT, { value: '#' + tag + '\nTitle of ' + tag })); at[tag] = id; at[tag + 'Line'] = await write(by, MENTION, { intent_in: id, entity_in: at.Loops, value: often }); if (work) await write(by, MENTION, { intent_in: id, entity_in: at[work] }); return id; };
  await loop(1, 'RunThem', '20', 'JobLoops'); await loop(at.Ada, 'MineToo', '5', 'JobSweep'); await loop(1, 'AtAStart', '0', 'JobStart'); await loop(1, 'EveryMorning', '0 9 * * *', 'JobSweep');

  let t = Date.now(); const ran = [], turns = { keys: () => ['JobLoops', 'JobSweep', 'JobStart'], run: async (key, by) => { ran.push([key, by.handle]); return key === 'JobStart' ? null : { state: 'did', said: 'swept' }; },
    list: async () => ['JobLoops', 'JobSweep', 'JobStart'].map(key => ({ key, state: 'ok', every: 20000, can: { run: key !== 'JobStart', pause: key === 'JobLoops' } })) };
  const made = async (name, make) => make(), run = require('./3904406.run')({ q, pool, made, HOME, beat: {}, quiet: String, claims: { has: () => false }, stopping: {}, state: {}, mayIntent: () => true, named: s => s, lookup: async () => ({}), bodiesFor: async rows => new Map(rows.map(r => [String(r.id), r.body])), ai: { apps: async () => [], notebooks: { loopBooks: async () => new Map() } }, ours: () => own });
  const own = require('./6172865.kept')({ q, home: () => 1, made, jobs: () => turns, loops: () => run, now: () => t }), boss = { id: at.Ada, handle: 'Ada', admin: true }, member = { id: at.Ada, handle: 'Ada' }, later = () => { t += 60000; };
  try {
    await test('a loop of Mench\'s own says how many seconds lie between two of its runs, and which work it is; nobody else\'s does, and one with the times of a member\'s loop is none', async () => {
      assert.deepStrictEqual((await own.all()).map(x => [x.key, x.hashtag, x.every]), [['JobLoops', 'RunThem', 20000], ['JobStart', 'AtAStart', 0]]);
      assert.deepStrictEqual([...await own.pace()], [['JobLoops', 20000]], 'what is done at a start has no pace');
      assert.deepStrictEqual((await run.loopNamed()).map(l => [l.hashtag, l.why]).sort(), [['AtAStart', 'ours'], ['EveryMorning', ''], ['MineToo', ''], ['RunThem', 'ours']]);
    });
    await test('its number is changed on the ledger, and followed', async () => {
      await write(1, MENTION, { intent_in: at.RunThem, entity_in: at.Loops, value: '45', voids: at.RunThemLine }); assert.strictEqual((await own.pace()).get('JobLoops'), 20000, 'asked again a quarter of a minute later');
      later(); assert.strictEqual((await own.pace()).get('JobLoops'), 45000);
    });
    await test('a turn worth keeping is a run of the loop, by Loops or by who started it, and what was kept before is read with it', async () => {
      await write(1, at.JobRun, { entity_in: at.JobLoops, entity_out: 1, num: 5, value: 'Not done: it was away' });
      await own.record({ key: 'JobLoops' }, { at: t, state: 'did', said: 'ran #Morning' }, null); await own.record({ key: 'JobLoops' }, { at: t, state: 'failed', said: 'no answer' }, { id: at.Ada });
      assert.deepStrictEqual((await own.runs('JobLoops')).map(r => [r.state, r.said]), [['trouble', 'no answer'], ['found', 'ran #Morning'], ['trouble', 'it was away']]);
      assert.deepStrictEqual((await own.runs('JobLoops', 1)).length, 1); assert.deepStrictEqual(await own.runs('JobSweep'), [], 'a work that is no loop has none');
      const seen = await run.loopViewsOf(boss, '#runthem', '', ''); assert.deepStrictEqual(seen.views.map(v => [v.state, v.hand, v.by.handle]), [['trouble', true, 'Ada'], ['found', false, 'Loops']]); assert.strictEqual(seen.count.all, 2);
    });
    await test('whoever may run them pauses one, runs one now and sees them among the loops; a member is told that it is not among theirs', async () => {
      assert.deepStrictEqual(await run.loopPause(HOME, boss, { hashtag: 'RunThem' }), { ok: true, paused: true }); assert.deepStrictEqual([...(await own.paused()).keys()], ['JobLoops']);
      assert.deepStrictEqual((await own.list()).map(l => [l.key, l.hashtag, l.state, l.name]), [['JobSweep', '', 'ok', 'The JobSweep'], ['JobLoops', 'RunThem', 'paused', 'The JobLoops'], ['JobStart', 'AtAStart', 'ok', 'The JobStart']], 'in the order the ledger gives their works');
      await run.loopPause(HOME, boss, { hashtag: 'RunThem', pause: false }); assert.strictEqual((await own.paused()).size, 0);
      await assert.rejects(run.loopPause(HOME, boss, { hashtag: 'AtAStart' }), /not paused from here/); await assert.rejects(run.loopNow(boss, { hashtag: 'AtAStart' }), /not run from here/);
      assert.deepStrictEqual(await run.loopNow(boss, { hashtag: '#RunThem' }), { ok: true, asked: [], said: 'swept', state: 'found' }); assert.deepStrictEqual(ran.pop(), ['JobLoops', 'Ada']);
      const [page] = (await run.loopsOf(boss, 'RunThem')).loops; assert.deepStrictEqual([page.ours, page.name, page.count.all], [true, 'Title of RunThem', 2]);
      await assert.rejects(run.loopPause(HOME, member, { hashtag: 'RunThem' }), /not found among yours/); assert.deepStrictEqual((await run.loopsOf(member, 'RunThem')).loops, []);
    });
    await test('its line may say a number where one of them is edited, and nowhere else', async () => {
      await run.loopCheck(boss, 'Run them\n\n@Loops 30', at.RunThem);
      await assert.rejects(run.loopCheck(boss, 'Mine\n\n@Loops 30', at.MineToo), /five cron fields/); await assert.rejects(run.loopCheck(boss, 'New\n\n@Loops 30', null), /five cron fields/); await assert.rejects(run.loopCheck(boss, 'Run them\n\n@Loops soon', at.RunThem), /five cron fields/);
    });
  } finally { await pool.end(); }
  console.log(process.exitCode ? 'own loops: some tests failed' : 'own loops: ' + passed + ' tests passed');
})();
