// The harness (harness.js): what it asks the ledger to hold, and what an answer says of a choice made for its member
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const harness = require('./harness'), route = require('./route');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const DECIMAL = 4319, SINGLE = 33331, PROFILES = 42145, FORM = 42179;
const spec = harness.spec(), by = new Map(spec.users.map(u => [u.handle, u]));
const under = (u, parent) => u.under.find(x => x[0] === parent);

test('everything is a user: @Auto under @AIApps, a profile, its five fields and their options', () => {
  assert.strictEqual(spec.users.length, 14);
  assert.strictEqual(new Set(spec.users.map(u => u.handle.toLowerCase())).size, 14, 'no handle twice');
  for (const u of spec.users) { assert.ok(/^[A-Za-z][A-Za-z0-9]{1,30}$/.test(u.handle), u.handle); assert.ok(u.name && u.bio && /^fa[rsb] fa-[a-z-]+$/.test(u.cover), u.handle + ' has a name, a cover and what it is'); }
  assert.ok(under(by.get('Auto'), 'AIApps'), '@Auto is an AI app');
  assert.ok(under(by.get('AIHarness'), PROFILES), 'the profile is a dynamic profile');
  for (const id of harness.MEMBERS) assert.ok(spec.place.some(p => p[0] === 'AIHarness' && p[1] === id), 'the profile is for the members placed under ' + id);
});
test('the fields are dynamic profile fields, in order: a choice is one choice, a budget is a decimal with a hint', () => {
  harness.ORDER.forEach((h, i) => { const f = by.get(h); assert.ok(f, h); assert.deepStrictEqual(under(f, 'AIHarness'), ['AIHarness', i + 1]); assert.ok(under(f, FORM), h + ' is an input field'); });
  for (const [h, , , , options] of harness.CHOICES) {
    assert.ok(under(by.get(h), SINGLE), h + ' takes one answer');
    options.forEach(([o], i) => assert.deepStrictEqual(by.get(o).under, [[h, i + 1]], o + ' is an option of ' + h));
  }
  for (const [h, , , , hint] of harness.NUMBERS) { assert.ok(!under(by.get(h), SINGLE)); assert.ok(spec.place.some(p => p[0] === DECIMAL && p[1] === h && p[3] === hint && /US dollars/.test(hint)), h + ' is a decimal whose empty box says what to type'); }
});
test('no field reads like a credential, which profiles.js would lock', () => {
  const src = fs.readFileSync(path.join(__dirname, 'profiles.js'), 'utf8'), m = /const SECRETISH = (\/.+?\/i);/.exec(src);
  assert.ok(m, 'profiles.js still says what reads like a credential');
  const secretish = eval(m[1]);
  for (const u of spec.users) assert.ok(!secretish.test(u.name + ' ' + u.handle), u.handle + ' would be locked');
});
test('what ai.js looks up by birth handle is what the ledger is asked to hold', () => {
  for (const h of Object.values(harness.BORN)) assert.ok(spec.users.some(u => u.handle.toLowerCase() === h), h);
});
test('Balanced says on the ledger the shares the rules keep', () => {
  const bio = by.get('RouteBalanced').bio;
  for (const [w, word] of [['light', 'light'], ['standard', 'standard'], ['heavy', 'heavy']]) assert.ok(new RegExp(Math.round(route.SHARE[w] * 100) + '%[^.]*' + word).test(bio), w + ': ' + bio);
});
test('what an answer says holds nothing a post would read as a reference, and fits a line', () => {
  const pick = { policy: 'balanced', share: 0.85, among: 4, within: 2, cost: 0.01234, kept: ['web'], priced: true };
  const lines = [
    harness.autoSays(pick, { weight: 'standard', why: '' }, 'Claude @Opus #5.5', 0, 'Balanced'),
    harness.autoSays({ ...pick, within: 1, kept: [] }, { weight: 'heavy', why: 'tree' }, 'Claude Fable 5.2', 9, 'Balanced'),
    harness.autoSays({ ...pick, among: 1, within: 1, kept: [] }, { weight: 'light', why: 'short' }, 'Grok 4.7', 0, 'Balanced'),
    harness.autoSays({ ...pick, policy: 'lowest', cost: null }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Lowest Cost'),
    harness.autoSays({ ...pick, policy: 'best' }, { weight: 'heavy', why: 'code' }, 'Claude Fable 5.2', 0, 'Best Quality'),
    harness.autoSays({ ...pick, priced: false, cost: null }, { weight: 'light', why: 'short' }, 'Muse Spark', 0, 'Balanced'),
    harness.fellSays('Gemini 4 @Carbon', 'credit', 'Claude Opus 5.5'), harness.fellSays('Grok 4.7', '', 'Claude Opus 5.5'),
    harness.overSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'Claude Haiku 5.5'), harness.nearSays('month', 21.5, 25)];
  for (const l of lines) { assert.ok(l && !/[@#\n]/.test(l) && l.length <= 400, l); }
  assert.ok(/^Balanced: Claude Opus 5\.5 is the lowest cost of the 2 models that score at least 85% of the best, among the 4 your keys offer\. The post is of standard weight\. Kept to the models that can do what the post needs: searches the web\. About US\$0\.012 for this answer\.$/.test(lines[0]), lines[0]);
  assert.ok(/is the one model of the 4 your keys offer that scores at least 85% of the best\. The post is heavy: it starts a tree of 9 posts\./.test(lines[1]), lines[1]);
  assert.ok(/^Balanced: Grok 4\.7 is the one model your keys offer\./.test(lines[2]), lines[2]);
  assert.ok(/^Lowest Cost: Gemini 4 Carbon is the lowest cost of the 4 models your keys offer\.( Kept[^.]*\.)?$/.test(lines[3]), lines[3]);
  assert.ok(/was out of credit, so Claude Opus 5\.5 answered in its place\.$/.test(lines[6]) && /^Grok 4\.7 did not answer, so/.test(lines[7]), lines[6] + ' | ' + lines[7]);
  assert.strictEqual(lines[8], 'US$2.61 of US$2.50 spent in the last 24 hours: answered by Claude Haiku 5.5, the lowest cost model your keys offer.');
  assert.strictEqual(lines[9], '86% spent: US$21.50 of US$25.00 in the last 30 days.');
  const told = harness.spentSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'AI Harness');
  assert.ok(/^Your AI budget is spent: US\$2\.61 of US\$2\.50 in the last 24 hours\./.test(told) && /under AI Harness in your profile$/.test(told), told);
});
test('money reads to the cent, and finer under a cent', () => {
  assert.strictEqual(harness.money(12.345), 'US$12.35'); assert.strictEqual(harness.money(1), 'US$1.00');
  assert.strictEqual(harness.money(0.0123), 'US$0.012'); assert.strictEqual(harness.money(0.00042), 'US$0.00042');
});
if (!process.exitCode) console.log('harness: ' + passed + ' tests passed');
