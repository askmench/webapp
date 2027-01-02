// Tests for apps/3900164.again.js: a reading that its app turned away is begun again by itself. Run: node apps/3900164.again.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), test = require('node:test'), AGAIN = require('./3900164.again');
const MIN = 60000, stand = (times = 3) => { const w = { timers: [], due: [], said: [] }; w.a = AGAIN({ after: () => 5 * MIN, times: () => times, again: (conn, births, how) => w.due.push([conn.id, births.join(' '), how]), self: b => b === 'PMSAccount', timer: (f, ms) => { w.timers.push({ f, ms }); return {}; }, log: m => w.said.push(m) }); return w; };
const run = (state, ...kinds) => ({ state, kinds: kinds.map(k => ({ born: k.split(':')[0], state: k.split(':')[1] || 'failed' })) }), conn = { id: 7 };

test('a first import its app turned away for being asked too often is begun again after some minutes, with the kinds it had not read', () => {
  const w = stand(); assert.strictEqual(w.a.ended(conn, run('failed', 'PMSAccount:done', 'PMSEmails', 'PhoneBook:waiting'), '', 'busy'), 5 * MIN); assert.deepStrictEqual(w.due, [], 'not before its time');
  w.timers[0].f(); assert.deepStrictEqual(w.due, [[7, 'PMSEmails PhoneBook', '']]); assert.ok(/connection 7 is read again in 5 minutes, 1 of 3 times, since its app said it is asked too often: PMSEmails, PhoneBook/.test(w.said[0]));
});
test('each time in a row it waits that much longer, and after so many times it is left to the clock', () => {
  const w = stand(), failed = () => w.a.ended(conn, run('failed', 'PMSEmails'), 'sync', 'network');
  assert.deepStrictEqual([failed(), failed(), failed(), failed()], [5 * MIN, 10 * MIN, 15 * MIN, 0]); assert.strictEqual(w.a.row(7), 0, 'and the row begins anew');
  assert.strictEqual(failed(), 5 * MIN); for (const t of w.timers.slice(0, 3)) t.f(); assert.deepStrictEqual(w.due, [], 'a wait that a later reading overtook makes nothing due'); w.timers[3].f(); assert.deepStrictEqual(w.due, [[7, 'PMSEmails', 'sync']]);
});
test('a reading that went well ends the row, and what waited for it is not read again', () => {
  const w = stand(); w.a.ended(conn, run('failed', 'PMSEmails'), '', 'busy'); w.a.ended(conn, run('done', 'PMSEmails:done'), 'sync', ''); w.timers[0].f(); assert.deepStrictEqual([w.due, w.a.row(7)], [[], 0]);
});
test('nothing is begun again that waiting does not repair, nor a proof, nor what a loop started, nor where all was read', () => {
  const w = stand(), f = run('failed', 'PMSEmails');
  assert.deepStrictEqual([w.a.ended(conn, f, '', 'pair'), w.a.ended(conn, f, '', 'refused'), w.a.ended(conn, f, '', ''), w.a.ended(conn, f, 'proof', 'busy'), w.a.ended(conn, f, 'loop', 'busy'), w.a.ended(conn, run('stopped', 'PMSEmails:stopped'), '', 'busy'), w.a.ended(conn, run('failed', 'PMSAccount', 'PMSEmails:done'), '', 'busy')], [0, 0, 0, 0, 0, 0, 0]);
  assert.deepStrictEqual([w.timers.length, w.said.length], [0, 0]);
});
test('each connection has a row of its own', () => {
  const w = stand(1); assert.deepStrictEqual([w.a.ended({ id: 1 }, run('failed', 'Listings'), 'update', 'busy'), w.a.ended({ id: 2 }, run('failed', 'Listings'), 'update', 'busy'), w.a.ended({ id: 1 }, run('failed', 'Listings'), 'update', 'busy')], [5 * MIN, 5 * MIN, 0]);
});
