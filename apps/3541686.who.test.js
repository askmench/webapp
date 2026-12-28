// Tests for apps/3541686.who.js: who writes or calls at a number answered on Mench, and what they may be told. Run: node apps/3541686.who.test.js
'use strict';
const assert = require('assert'), test = require('node:test');
const Who = require('./3541686.who');
const home = (t, live = true) => ({ h: 'L' + t.length, t, live });
const stay = more => ({ h: 'S1', guest: 'Ana Lopez', code: 'HMABC12345', said: false, by: 'phone', in: '2026-12-27', out: '2026-12-30', booked: true, phase: 'during', listing: home('Sea View'), ...more });

test('what in a message may be the code of a booking: a word with a digit in it, with its marks or without', () => {
  assert.deepStrictEqual(Who.codesIn('Hi, my code is HMABC12345, Lopez. We arrive at 5 pm. GY-7a1b, 4123456789'), ['HMABC12345', 'GY-7a1b', '4123456789']);
  assert.deepStrictEqual(Who.codesIn('no code at all, only words'), []);
});
test('three steps: nobody knows them, their number is a guest\'s, or they gave the code of their booking', () => {
  assert.deepStrictEqual(Who.tell({}), { step: 'unknown', name: '', stays: [], stay: null, several: [], other: '', away: false });
  const number = Who.tell({ stays: [stay()], said: 'hi' }); assert.strictEqual(number.step, 'number'); assert.strictEqual(number.name, 'Ana Lopez'); assert.strictEqual(number.stay.h, 'S1');
  assert.strictEqual(Who.tell({ stays: [stay({ said: true })], said: 'it is HMABC12345' }).step, 'proved');
});
test('from a number nobody knows, a code alone proves nothing: the last name on the booking goes with it', () => {
  const theirs = stay({ by: 'code', said: true });
  assert.strictEqual(Who.tell({ stays: [theirs], said: 'HMABC12345' }).step, 'unknown'); assert.strictEqual(Who.tell({ stays: [theirs], said: 'HMABC12345, Ana' }).step, 'unknown', 'a first name is no last name');
  const at = Who.tell({ stays: [theirs], said: 'HMABC12345 lópez' }); assert.strictEqual(at.step, 'proved', 'accents and capitals make no difference'); assert.strictEqual(at.stay.h, 'S1');
  assert.strictEqual(Who.tell({ stays: [stay({ by: 'code', said: true, guest: 'Ana L.' })], said: 'HMABC12345 ana' }).step, 'proved', 'a booking site that gives an initial alone: the first name');
});
test('one number on the bookings of two people: asked which of them it is, and told nothing of either before', () => {
  const both = [stay(), stay({ h: 'S2', guest: 'Luis Vega', listing: home('Loft') })], at = Who.tell({ stays: both, said: 'when can I check in?' });
  assert.deepStrictEqual([at.step, at.several, at.stay, at.stays], ['unknown', ['Ana', 'Luis'], null, []]);
  const luis = Who.tell({ stays: both, said: 'this is Luis' }); assert.deepStrictEqual([luis.step, luis.name, luis.stays.map(s => s.h)], ['number', 'Luis Vega', ['S2']], 'and of his stay alone');
  assert.deepStrictEqual(Who.tell({ stays: [stay(), stay({ h: 'S3', in: '2027-02-01', out: '2027-02-05' })], said: 'hi' }).stays.length, 2, 'two stays of one guest are theirs both');
});
test('a name on WhatsApp that is not the one on the booking is asked about first', () => {
  const at = Who.tell({ stays: [stay()], said: 'hi', called: 'Bob' }); assert.deepStrictEqual([at.step, at.other, at.stay], ['unknown', 'Bob', null]);
  assert.strictEqual(Who.tell({ stays: [stay()], said: 'hi', called: 'Ana 🌸' }).step, 'number'); assert.strictEqual(Who.tell({ stays: [stay()], said: 'hi', called: '🌸' }).step, 'number', 'a picture is no other name');
  assert.strictEqual(Who.tell({ stays: [stay()], said: 'it is Ana Lopez', called: 'Bob' }).step, 'number');
});
test('a stay in a home Genie is not on for is known of and told of to nobody', () => {
  const at = Who.tell({ stays: [stay({ said: true, listing: home('Cabin', false) })], said: 'HMABC12345' }); assert.deepStrictEqual([at.step, at.away, at.stays], ['unknown', true, []]);
});
test('asked of the connections of its space alone, with the number where it is one, and with no code on a call', async () => {
  const asked = [], who = Who({ staysBy: async (me, at) => { asked.push(at); return []; }, realPhone: p => /^\+1/.test(p) }), conns = new Set([7]);
  await who.look({ me: { id: 1 }, conns, phone: '+16045550111', said: 'HMABC12345' }); await who.look({ me: { id: 1 }, conns, phone: 'anonymous', said: 'HMABC12345', call: true });
  assert.deepStrictEqual(asked, [{ phone: '+16045550111', codes: ['HMABC12345'], conns }, { phone: '', codes: [], conns }]);
  assert.strictEqual((await who.look({ me: { id: 1 }, conns: new Set(), phone: '+16045550111', said: '' })).step, 'unknown'); assert.strictEqual(asked.length, 2, 'a space with no homes knows no guest');
  assert.strictEqual(await Who({ staysBy: async () => null, realPhone: () => true }).look({ me: { id: 1 }, conns, phone: '+1', said: '' }), null, 'while the bookings are being read, nobody is said to be unknown');
});
