'use strict';
// A signature as the ledger keeps it (apps/7660434.js): what is taken, what is refused, and what is read back.
const assert = require('assert');
const { compose, parse, isSigned, DRAWN_MOST } = require('./7660434');
let n = 0; const test = (name, fn) => { fn(); n++; };
const path = 'M20 100L40 60L60 120L80 50L100 130L140 90L200 110M350 80L420 80L480 100';

test('a written name, agreed to, is kept as the name, its spaces set right', () => {
  assert.deepStrictEqual(compose({ value: '  Ada   Lovelace ', agree: true }), { v: 'Ada Lovelace' });
  assert.deepStrictEqual(compose({ value: 'José Ñandú', agree: true }), { v: 'José Ñandú' });
  assert.deepStrictEqual(compose({ value: '山田 太郎', agree: true }), { v: '山田 太郎' });
});
test('nothing is a signature without the terms agreed to, and only a plain yes agrees', () => {
  for (const agree of [undefined, false, 'true', 1, 'yes', {}]) assert.ok(compose({ value: 'Ada Lovelace', agree }).bad, String(agree));
  assert.ok(compose(null).bad); assert.ok(compose({}).bad);
});
test('a name is asked for: not nothing, not digits alone, not markup, not too long', () => {
  for (const value of ['', '   ', '12345', '<b>Ada</b>', 'A'.repeat(121)]) assert.ok(compose({ value, agree: true }).bad, value);
});
test('a drawn signature is the name and the pen strokes on a second line', () => {
  assert.deepStrictEqual(compose({ value: 'Ada Lovelace', agree: true, drawn: path }), { v: 'Ada Lovelace\n' + path });
});
test('a drawing is pen strokes on the sheet and nothing else', () => {
  for (const drawn of ['M10 10L20 20<script>', 'hello', 'M10 10', 'M10 10L20 20L30 30', 'L10 10L20 20L30 30L40 40L50 50L60 60L70 70L80 80', 'M10 10L20 20L900 20L30 30L40 40L50 50L60 60L70 70L80 80', 'M10 10L20 300L30 30L40 40L50 50L60 60L70 70L80 80', 'M1 1' + 'L10 10'.repeat(DRAWN_MOST)])
    assert.ok(compose({ value: 'Ada Lovelace', agree: true, drawn }).bad, drawn.slice(0, 40));
});
test('what is kept reads back as the name and the drawing', () => {
  assert.deepStrictEqual(parse('Ada Lovelace'), { name: 'Ada Lovelace', drawn: '' });
  assert.deepStrictEqual(parse('Ada Lovelace\n' + path), { name: 'Ada Lovelace', drawn: path });
  assert.deepStrictEqual(parse('Ada Lovelace\nnot a drawing'), { name: 'Ada Lovelace', drawn: '' });
  assert.deepStrictEqual(parse(''), { name: '', drawn: '' });
  assert.ok(isSigned('Ada')); assert.ok(!isSigned('')); assert.ok(!isSigned(null));
});
const { wayOf } = require('./7660434');
const P = (hashtag, next = [], more = {}) => ({ hashtag, title: hashtag, text: 'words', files: [], next, ...more });
const tree = () => ({ root: 'A', intents: { A: P('A', ['Q', 'N', 'Z'], { input: 'sign' }), Q: P('Q', ['Yes', 'No'], { input: 'single', options: [{ hashtag: 'Yes' }, { hashtag: 'No' }] }), Yes: P('Yes', ['Rules']), No: P('No', [], { text: '' }), Rules: P('Rules'), N: P('N', [], { input: 'text' }), Z: P('Z') } });
test('an agreement is whole once it is signed and gone through to the end of the way the answers lead', () => {
  const w = tree(); w.done = {};
  assert.deepStrictEqual(wayOf(w), { signed: false, complete: false, steps: [] });
  w.done = { A: { value: 'Ada Lovelace' } };
  assert.deepStrictEqual(wayOf(w), { signed: true, complete: false, steps: ['A'] });
  w.done = { A: { value: 'Ada Lovelace' }, Q: { picks: ['Yes'] }, Yes: {}, Rules: {}, N: { skipped: true } };
  assert.deepStrictEqual(wayOf(w), { signed: true, complete: false, steps: ['A', 'Q', 'Yes', 'Rules', 'N'] });
  w.done.Z = {};
  assert.deepStrictEqual(wayOf(w), { signed: true, complete: true, steps: ['A', 'Q', 'Yes', 'Rules', 'N', 'Z'] });
});
test('a choice leads only to what was picked, and a bare picked answer is passed through', () => {
  const w = tree(); w.done = { A: { value: 'Ada Lovelace' }, Q: { picks: ['No'] }, N: { value: 'late' }, Z: {} };
  assert.deepStrictEqual(wayOf(w), { signed: true, complete: true, steps: ['A', 'Q', 'No', 'N', 'Z'] });
  w.done.Q = { picks: [] };
  assert.strictEqual(wayOf(w).complete, false);
});
test('one intent that asks for a signature is whole when signed; a second signature further on has to be given too', () => {
  assert.deepStrictEqual(wayOf({ root: 'A', intents: { A: P('A', [], { input: 'sign' }) }, done: { A: { value: 'Ada' } } }), { signed: true, complete: true, steps: ['A'] });
  const two = { root: 'A', intents: { A: P('A', ['B'], { input: 'sign' }), B: P('B', [], { input: 'sign' }) }, done: { A: { value: 'Ada' }, B: {} } };
  assert.strictEqual(wayOf(two).complete, false); two.done.B = { value: 'Ada' }; assert.strictEqual(wayOf(two).complete, true);
  assert.deepStrictEqual(wayOf(null), { signed: false, complete: false, steps: [] });
});
// The number beside Drive: agreements of somebody else's that name the member, that they may open, and have not signed
(async () => {
  let asked = ''; const a = require('./7660434')({ pool: null, pub: { Say: class extends Error {} }, LIMITS: [7], OPEN: 'OPEN($L)', GRANTED: (p, me) => 'GRANTED(' + p + ',' + me + ')', TITLE: x => x,
    q: async (sql, args) => { if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return args[0].map((h, i) => ({ id: 900 + i, born: h.slice(1), live: true })); asked = sql.replace(/\s+/g, ' '); return [{ n: 2 }]; } });
  assert.strictEqual(await a.toSign({ id: 5 }), 2); assert.match(asked, /p\.creator <> \$1 AND NOT EXISTS \(SELECT 1 FROM mench\.links l WHERE l\.intent_in = p\.id AND l\.entity_in = \$1/); assert.match(asked, /OPEN\(\$2\)\) OR GRANTED\(p,5\)/);
  assert.strictEqual(await a.toSign(null), 0); n++;
  console.log('agreements: ' + n + ' tests passed');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
