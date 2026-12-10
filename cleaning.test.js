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
t('the task names every area, its workspace, who it is given to and its terms', () => {
  const lines = c.task().split('\n');
  assert.deepStrictEqual(lines.filter(l => /^#/.test(l)), c.AREAS.map(a => '#' + a[0]));
  for (const l of ['@CleanVancouver', '_@Shervin', '@FixedPayoutCAD 90', '@EstimatedMinutes ' + c.minutes]) assert.ok(lines.includes(l), l);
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
console.log('cleaning: ' + n + ' tests passed');
