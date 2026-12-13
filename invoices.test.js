// The invoice a walk comes to: which posts are on the member's way, when the part is complete, and what its lines are.
// Run: node invoices.test.js
'use strict';
const assert = require('assert');
const make = require('./invoices');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.message)); process.exitCode = 1; } };
const INV = make({ q: async () => [], pool: null });
const SINGLE = 6684, MULTI = 7231, NUMBER = 31794, PRICE = 26562, INVOICE = 43758, DUE = 44378, MIN = 44379, NO_REFUNDS = 30615;
const post = (id, title, next = [], marks = {}, creator = 1, currency = '') => [String(id), { id: String(id), hashtag: 'P' + id, creator, title, next: next.map(String), marks: new Map(Object.entries(marks).map(([k, v]) => [Number(k), String(v)])), currency }];
// root 1 → intro 2, dues 3 (the invoice part), thanks 9.  dues 3 → which ticket 4 (single: donor 5, volunteer 6), upgrades 7 (a number), early bird 8
const tree = () => ({ root: '1', starts: ['3'], posts: new Map([
  post(1, 'Join', [2, 3, 9]), post(2, 'About'), post(9, 'Thanks'),
  post(3, 'Camp dues', [4, 7, 8], { [INVOICE]: '', [DUE]: '2027-01-15', [MIN]: '50', [NO_REFUNDS]: '' }, 1, 'CAD'),
  post(4, 'Which ticket?', [5, 6], { [SINGLE]: '' }), post(5, 'Donor ticket', [], { [PRICE]: '155' }), post(6, 'Volunteer ticket', [], { [PRICE]: '35' }),
  post(7, 'How many upgrades?', [], { [NUMBER]: '', [PRICE]: '45' }), post(8, 'Early bird', [], { [PRICE]: '-20' })]) });
const walk = (went, picks = {}, skipped = []) => ({ started: true, went: new Map(Object.entries(went)), skipped: new Set(skipped.map(String)), picks: new Map(Object.entries(picks).map(([k, v]) => [k, v.map(String)])) });
const all = () => true;

test('the way follows what was picked: the answer not picked is not on it', () => {
  const { way } = INV.wayOf(tree(), walk({ 3: '', 4: '' }, { 4: [5] }), '3');
  assert.deepStrictEqual(way.map(w => w.post.id), ['3', '4', '5', '7', '8']);
});
test('the part is not complete while a post on the way is not gone through, or a question is not answered', () => {
  const t = tree();
  assert.strictEqual(INV.wayOf(t, walk({ 3: '' }), '3').complete, false, 'the question is not answered');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '2' }, { 4: [5] }), '3').complete, false, 'the last post is not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 4: '', 7: '2', 8: '' }, { 4: [5] }), '3').complete, false, 'the post that starts the part is not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] }), '3').complete, true);
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 8: '' }, { 4: [6] }, [7]), '3').complete, true, 'a question passed is gone through');
});
test('a picked answer that asks nothing and leads nowhere is done by being picked; one that leads on is not', () => {
  const t = tree(); t.posts.get('5').next = ['10']; t.posts.set(...post(10, 'Donor wall name', [], {}));
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 7: '1', 8: '' }, { 4: [5] }), '3').complete, false, 'the donor ticket leads on, and was not gone through');
  assert.strictEqual(INV.wayOf(t, walk({ 3: '', 4: '', 5: '', 10: '', 7: '1', 8: '' }, { 4: [5] }), '3').complete, true);
});
test('the lines: a picked price once, a number times its price, a price below zero as a discount', () => {
  const t = tree(), { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] }), '3'), inv = INV.invoiceOf(t, '3', way, all);
  assert.deepStrictEqual(inv.lines.map(l => [l.name, l.qty, l.unit, l.about]), [['Donor ticket', 1, 155, 'Which ticket?'], ['How many upgrades?', 2, 45, '']]);
  assert.strictEqual(inv.discount, 20); assert.strictEqual(inv.total, 225); assert.strictEqual(inv.currency, 'CAD');
  assert.strictEqual(inv.due, '2027-01-15'); assert.strictEqual(inv.min, 50); assert.strictEqual(inv.noRefunds, true);
});
test('a number left empty, passed, or not above zero adds no line; a count is whole', () => {
  const t = tree();
  for (const [v, skipped] of [['', false], ['0', false], ['-3', false], ['', true]]) {
    const { way } = INV.wayOf(t, walk(skipped ? { 3: '', 4: '', 8: '' } : { 3: '', 4: '', 7: v, 8: '' }, { 4: [6] }, skipped ? [7] : []), '3');
    assert.deepStrictEqual(INV.invoiceOf(t, '3', way, all).lines.map(l => l.name), ['Volunteer ticket'], JSON.stringify(v));
  }
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '2.9', 8: '' }, { 4: [6] }), '3');
  assert.strictEqual(INV.invoiceOf(t, '3', way, all).lines[1].qty, 2);
});
test('a price counts only on a post written by someone who may bill for the account', () => {
  const t = tree(); t.posts.get('5').creator = 77;
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 7: '1', 8: '' }, { 4: [5] }), '3'), inv = INV.invoiceOf(t, '3', way, c => c === 1);
  assert.deepStrictEqual(inv.lines.map(l => l.name), ['How many upgrades?']); assert.strictEqual(inv.left, 1);
});
test('a discount never takes the total below zero, and a minimum is kept only below the total', () => {
  const t = tree(); t.posts.get('8').marks.set(PRICE, '-500');
  const { way } = INV.wayOf(t, walk({ 3: '', 4: '', 8: '' }, { 4: [6] }, [7]), '3'), inv = INV.invoiceOf(t, '3', way, all);
  assert.strictEqual(inv.total, 0); assert.strictEqual(inv.discount, 35); assert.strictEqual(inv.min, null);
});
test('the same answers make the same print, and other answers another', () => {
  const t = tree(), of = (w) => INV.invoiceOf(t, '3', INV.wayOf(t, w, '3').way, all).print;
  assert.strictEqual(of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })), of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })));
  assert.notStrictEqual(of(walk({ 3: '', 4: '', 7: '2', 8: '' }, { 4: [5] })), of(walk({ 3: '', 4: '', 7: '3', 8: '' }, { 4: [5] })));
});
console.log(process.exitCode ? 'invoices: some tests failed' : 'invoices: ' + passed + ' tests passed');
