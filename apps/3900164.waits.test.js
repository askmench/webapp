// The calls that wait as a server stops, as Mench holds them (3900164.waits.js). Run: node --test apps/3900164.waits.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), { said, heard } = require('./3900164.waits');
const KINDS = new Map([[301, 'Reservations'], [302, 'Conversations']]);

test('a call is said in words anybody can read, and the server that follows has it as it was', () => {
  const call = { born: 'Reservations', id: '66f0a1', hint: { code: 'HM2QX' }, event: 'reservation.updated', tries: 2, gone: true }; assert.strictEqual(said(301, call), '@301 66f0a1\nevent: reservation.updated\ntries: 2\ngone: true\nhint.code: HM2QX'); assert.deepStrictEqual(heard(KINDS, said(301, call)), call);
  // one with no number of its own, known by what the call said of it, whatever stands in that
  const talk = { born: 'Conversations', id: '', hint: { reservation: 'r1', said: { meta: { guest: { fullName: 'Ann\nLee', phones: ['7'] } } } }, event: '', tries: 0, beside: true }; assert.strictEqual(said(302, talk).split('\n')[0], '@302'); assert.deepStrictEqual(heard(KINDS, said(302, talk)), talk);
  assert.strictEqual(said(301, { born: 'Reservations', id: '5', hint: { code: undefined } }), '@301 5'); assert.deepStrictEqual(heard(KINDS, said(301, { born: 'Reservations', id: '5' })), { born: 'Reservations', id: '5', hint: {}, event: '', tries: 0 });
});
test('what is no call says nothing', () => {
  assert.deepStrictEqual([null, 'words', '@999 5', '{"a":1}'].map(v => heard(KINDS, v)), [null, null, null, null]);
});
