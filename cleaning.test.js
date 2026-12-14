// The studio cleaning template (cleaning.js): three levels, every hashtag one the ledger takes, every area named by the task
'use strict';
const assert = require('assert');
const c = require('./cleaning');
let n = 0;
const t = (name, f) => { f(); n++; };

t('every hashtag is one the ledger takes, and none is used twice', () => {
  const all = [c.TASK, ...c.AREAS.flatMap(a => [a[0], ...a[4].map(i => i[0])])];
  for (const h of all) assert.ok(/^[A-Za-z0-9]{1,55}$/.test(h) && /[A-Za-z]/.test(h), h);
  assert.strictEqual(new Set(all.map(h => h.toLowerCase())).size, all.length);
});
t('items come before the area that names them, and every area before the task', () => {
  const ps = c.posts(), at = new Map(ps.map((p, i) => [p.hashtag, i]));
  for (const [area, , , , items] of c.AREAS) for (const [i] of items) assert.ok(at.get(i) < at.get(area), i + ' before ' + area);
  assert.strictEqual(ps.length, c.AREAS.length + c.AREAS.reduce((s, a) => s + a[4].length, 0));
});
t('an area names its items in order, on lines of their own, and its minutes', () => {
  for (const p of c.posts().filter(p => c.AREAS.some(a => a[0] === p.hashtag))) {
    const a = c.AREAS.find(x => x[0] === p.hashtag), lines = p.text.split('\n');
    assert.deepStrictEqual(lines.filter(l => /^#/.test(l)), a[4].map(i => '#' + i[0]));
    assert.ok(lines.includes('@EstimatedMinutes ' + a[2]));
  }
});
t('the task names every area, its workspace and its terms, and never its own writer with _@', () => {
  const lines = c.task().split('\n');
  assert.deepStrictEqual(lines.filter(l => /^#/.test(l)), c.AREAS.map(a => '#' + a[0]));
  for (const l of ['@CleanVancouver', '@FixedPayoutCAD 90', '@EstimatedMinutes ' + c.minutes]) assert.ok(lines.includes(l), l);
  assert.ok(!lines.some(l => l.startsWith('_@')), 'its writer is its admin already');
  assert.strictEqual(c.minutes, 150);
  assert.ok(!lines.some(l => /@FixedPayoutUSD/.test(l)), 'one currency only');
});
t('a term goes by the handle it has today', () => {
  const text = c.task(h => h === 'EstimatedMinutes' ? 'Minutes' : h);
  assert.ok(text.includes('@Minutes 150') && !text.includes('@EstimatedMinutes'));
});
t('the terms are users under @TaskTerms, in order', () => {
  assert.deepStrictEqual(c.SPEC.place.map(p => p[1]), ['FixedPayoutCAD', 'FixedPayoutUSD', 'EstimatedMinutes']);
  assert.ok(c.SPEC.place.every(p => p[0] === 'TaskTerms'));
});
t('every area and item is a to-do done again from every start; the task itself is not', () => {
  assert.deepStrictEqual(c.TODO, ['todo', 'ViewPerStart']);
  for (const p of c.posts()) { const lines = p.text.split('\n'); assert.ok(lines.includes('@todo') && lines.includes('@ViewPerStart'), p.hashtag); }
  const lines = c.task().split('\n');
  assert.ok(!lines.includes('@ViewPerStart'), 'the task is the start: a new one each cleaning');
});
t('the task says the areas check themselves off, and no longer that they are checked by hand', () => {
  const text = c.task();
  assert.ok(text.includes(c.SAID[1]) && !text.includes(c.SAID[0]));
});
t('the handles @todo and @ViewPerStart go by today are the ones written', () => {
  const p = c.posts(h => h === 'todo' ? 'ToDo' : h)[0].text;
  assert.ok(p.includes('@ToDo') && !/^@todo$/m.test(p));
});
console.log('cleaning: ' + n + ' tests passed');
