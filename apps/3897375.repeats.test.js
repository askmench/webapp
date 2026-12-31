// https://mench.com/@3897375 Tasks
// A task that repeats (apps/3897375.repeats.js): on which day it comes again, and, on a scratch database, what the next one takes along. What Mench is, in full: https://mench.com/about
// Run: node apps/3897375.repeats.test.js
'use strict';
const assert = require('assert'), make = require('./3897375.repeats'), mench = require('../interactions'), { rule, nextDay, dates } = make, is = assert.deepStrictEqual; let passed = 0; const ok = () => passed++;

// what a line says: numbers alone, each in its range; words, and numbers out of it, say nothing
is(rule('week', '4 1'), { way: 'week', of: [1, 4] }); is(rule('week', '1, 1'), { way: 'week', of: [1] }); is([rule('week', '7'), rule('month', '0 32'), rule('after', '0'), rule('week', ''), rule('year', '1')], [null, null, null, null, null]); is(rule('after', '30 40'), { way: 'after', of: [30] }); ok();
// 4 January 2027 is a Monday
const monday = rule('week', '1'), first = rule('month', '1'), thirty = rule('after', '30');
is([nextDay(monday, '2027-01-04', '2027-01-02'), nextDay(monday, '2027-01-04', '2027-01-04'), nextDay(monday, '2027-01-04', '2027-01-06'), nextDay(monday, '2027-01-04', '2027-01-25'), nextDay(monday, '', '2026-12-31')],
  ['2027-01-11', '2027-01-11', '2027-01-11', '2027-02-01', '2027-01-04']); ok();      // done early, that day, late, three weeks late (what was missed does not pile up), and with no day before
is([nextDay(rule('week', '1 4'), '2027-01-04', '2027-01-04'), nextDay(rule('week', '0 1 2 3 4 5 6'), '2027-01-04', '2027-01-04')], ['2027-01-07', '2027-01-05']); ok();
is([nextDay(first, '2027-01-01', '2027-01-01'), nextDay(first, '', '2026-12-31'), nextDay(rule('month', '31'), '2027-01-31', '2027-02-01'), nextDay(rule('month', '29 31'), '2028-02-01', '2028-02-01'), nextDay(rule('month', '1 15'), '2027-01-01', '2027-01-02')], ['2027-02-01', '2027-01-01', '2027-02-28', '2028-02-29', '2027-01-15']); ok();
is([nextDay(thirty, '2027-01-04', '2027-01-06'), nextDay(rule('after', '1'), '', '2027-02-28')], ['2027-02-05', '2027-03-01']); ok();
// its hours stay, and what it may be started after moves along
is(dates(monday, { due: '2027-01-04 17:00', start: '2027-01-03 09:00' }, '2027-01-04'), { due: '2027-01-11 17:00', start: '2027-01-10 09:00' }); is(dates(thirty, {}, '2027-01-04'), { due: '2027-02-03', start: '' }); is(dates(monday, { start: '2027-01-04' }, '2027-01-04'), { due: '', start: '2027-01-11' }); ok();

(async () => {
  // its line in the words of a task: written under the due date, changed, and taken out
  const rows = { 1: { id: 1, handle: 'EveryWeek', name: 'Week' }, 2: { id: 2, handle: 'EveryMonth', name: 'Month' }, 3: { id: 3, handle: 'DaysAfter', name: 'After' } }, was = mench.entities; mench.entities = async (q, w) => w.id.map(id => rows[id]).filter(Boolean);
  const refOf = l => { const m = /^@([A-Za-z0-9]+)/.exec(l); return m ? { handle: m[1].toLowerCase() } : null; }, R = make({ q: null, made: async (k, f) => f(), idsOf: async () => ({ repeatsondaysoftheweek: 1, repeatsondaysofthemonth: 2, repeatsdaysafteritisdone: 3 }) });
  is(await R.put(['Mop', '', '@ToDo', '@Due 2027-01-04', '@Team'], { way: 'week', of: [1] }, 'Due', refOf), ['Mop', '', '@ToDo', '@Due 2027-01-04', '@EveryWeek 1', '@Team']);
  is(await R.put(['Mop', '@EveryWeek 1'], { way: 'after', of: 30 }, 'Due', refOf), ['Mop', '@DaysAfter 30']); is(await R.put(['Mop', '@EveryWeek 1'], '', 'Due', refOf), ['Mop']); is(await R.put(['Mop'], { way: 'never', of: 1 }, 'Due', refOf), null); ok();
  is(R.told([{ entity_in: 9, value: '1' }, { entity_in: 2, value: '1' }], await R.ways()), { way: 'month', of: [1] }); is(R.told([{ entity_in: 1, value: 'often' }], await R.ways()), undefined); ok();
  mench.entities = was; console.log('a task that repeats: ' + passed + ' checks passed');
})().catch(e => { console.error(e); process.exit(1); });
