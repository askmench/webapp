// The work a report of a home is made from (apps/7938657.from.js), on a real database: the task somebody sends from, the cleaning of a stay, and who did it. Run: MENCH_TEST_PG=… node --test apps/7938657.from.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), ID = require('../ids');

if (process.env.MENCH_TEST_PG) test('on a real database: a task is one the member may open, a stay\'s work is its cleaning before whatever else follows it, and none that was cancelled', async () => {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: process.env.MENCH_TEST_PG.split(/\s+/)[0], max: 3, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}, born = require('../born');
  const add = async (by, type, c) => N((await q(`SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_value => $7) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.v || null]))[0].id);
  const entity = async (h, under = []) => { U[h] = await add(1, ID.ENTITY, { v: '@' + h + '\n\n' + h }); for (const u of under) await add(1, ID.INCLUDE, { ui: U[u], uo: U[h] }); return U[h]; };
  // an intent with what it names, and whom it is given to
  const task = async (tag, names, to = []) => { const id = P[tag] = await add(U.Ann, ID.INTENT, { v: '#' + tag + '\n' + tag + '\n' + names.map(n => '@' + U[n]).join('\n') }); for (const n of names) await add(U.Ann, ID.MENTION, { ui: U[n], pi: id }); for (const n of to) await add(U.Ann, ID.ENTITY_INCLUDE, { ui: U[n], pi: id }); return id; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '..', 'db/schema.sql'), 'utf8')); born.forget(); require('../memory').forget && require('../memory').forget();
    for (const h of ['Ann', 'Dana', 'todo', 'StartAfter', 'Reservations', 'Cancelled', 'WorkThatFollowsAStay', 'Home1']) await entity(h); await entity('Inspection', ['WorkThatFollowsAStay']); await entity('Stay1', ['Reservations']); await entity('Stay2', ['Reservations']);
    await task('Clean1', ['Home1', 'Stay1', 'todo', 'StartAfter'], ['Dana']); await task('Inspect1', ['Home1', 'Stay1', 'todo', 'StartAfter', 'Inspection']); await task('Fix1', ['Home1', 'Stay1', 'todo']); await task('Note1', ['Home1', 'Stay1']);
    const gone = await task('Clean2', ['Home1', 'Stay2', 'todo', 'StartAfter']); await add(U.Ann, ID.LISTED_INTENT, { pi: gone, po: gone, uo: U.Cancelled });
    const from = require('./7938657.from')({ q, born, opens: me => (me.id === U.Ann ? 'true' : 'false') }), ann = { id: U.Ann }, dana = { id: U.Dana };
    assert.deepStrictEqual(await from.cleaning(U.Stay1), { id: P.Clean1, tag: 'Clean1' }, 'the cleaning, though the inspection was written after it'); assert.deepStrictEqual([await from.cleaning(U.Stay2), await from.cleaning(0)], [null, null]);
    const t = await from.task(ann, '#fix1'); assert.deepStrictEqual([t.id, t.tag, t.stay, t.about.includes(U.Home1)], [P.Fix1, 'Fix1', 'Stay1', true]);
    assert.deepStrictEqual([await from.task(dana, 'Fix1'), await from.task(ann, 'Note1'), await from.task(ann, 'No such'), await from.task(null, 'Fix1')], [null, null, null, null], 'none they may not open, none that is no task');
    assert.deepStrictEqual(await from.urgent(0), [], 'nothing while Mench does not say what cannot wait'); await entity('FixRequest'); await entity('CleaningReview'); await entity('ReportsThatCannotWait'); born.forget();
    const today = P.Today = await add(U.Ann, ID.INTENT, { v: '#Today\nToday\n@' + U.ReportsThatCannotWait }); await add(U.Ann, ID.MENTION, { ui: U.ReportsThatCannotWait, pi: today }); const later = await add(U.Ann, ID.INTENT, { v: '#Later\nAt the next checkout' });
    const report = async (tag, when) => { const id = await add(U.Ann, ID.INTENT, { v: '#' + tag + '\nFix request: R201: ' + tag + '\n\n@' + U.Home1 + '\n#' + when }); for (const n of ['Home1', 'FixRequest']) await add(U.Ann, ID.MENTION, { ui: U[n], pi: id }); await add(U.Ann, ID.NEXT, { pi: id, po: when }); return id; };
    await report('Leak', today); await report('Paint', later); const found = await from.urgent(0); assert.deepStrictEqual(found.map(x => [x.tag, x.title, x.why, x.names.sort()]), [['Leak', 'Fix request: R201: Leak', 'Today', ['FixRequest', 'Home1']]]); assert.deepStrictEqual(await from.urgent(Date.now() + 60000), [], 'none from before');
    // any form: a review of a cleaning with an answer that says so, which is no report. Two such answers on one are one
    const dirty = await add(U.Ann, ID.INTENT, { v: '#OneStar\n1 · Not cleaned\n@' + U.ReportsThatCannotWait }); await add(U.Ann, ID.MENTION, { ui: U.ReportsThatCannotWait, pi: dirty });
    const review = await add(U.Ann, ID.INTENT, { v: '#Review1\nReview the cleaner: R201\n\n@' + U.Home1 + '\n#' + dirty + '\n#' + today }); for (const n of ['Home1', 'CleaningReview']) await add(U.Ann, ID.MENTION, { ui: U[n], pi: review }); await add(U.Ann, ID.NEXT, { pi: review, po: dirty }); await add(U.Ann, ID.NEXT, { pi: review, po: today });
    assert.deepStrictEqual((await from.urgent(0)).map(x => [x.tag, x.names.sort().join()]), [['Leak', 'FixRequest,Home1'], ['Review1', 'CleaningReview,Home1']]);
  } finally { await pool.end(); }
});
