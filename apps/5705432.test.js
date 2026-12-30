// @Auto's rules (apps/5705432.js): which model answers an intent is chosen by fixed tests, with no AI and no tokens
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const route = require('./5705432');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
// a member with three apps connected: prices in dollars a million tokens, scores as All Models adds them up
const C = (id, app, input, output, score, more = {}) => ({ id, app, name: id, price: input === null ? null : { input, output }, score, video: false, draws: false, films: false, web: false, ...more });
const KEYS = [C('fable', 'claude', 8, 40, 100, { web: true }), C('opus', 'claude', 4, 20, 96, { web: true }), C('sonnet', 'claude', 2, 10, 88, { web: true }), C('haiku', 'claude', 0.1, 0.5, 62, { web: true }),
  C('astra', 'gpt', 8, 40, 99, { draws: true }), C('sol', 'gpt', 2, 10, 90, { draws: true }), C('luna', 'gpt', 0.05, 0.25, 55, { draws: true }),
  C('carbon', 'gemini', 4, 20, 97, { video: true, draws: true, films: true }), C('flash', 'gemini', 0.75, 3.75, 80, { video: true, draws: true, films: true })];
const est = w => route.estimate(w, 800, 0);
test('an intent is light, standard or heavy by fixed tests', () => {
  assert.strictEqual(route.weigh({ text: 'What is the capital of Canada?' }).weight, 'light');
  assert.strictEqual(route.weigh({ text: 'Translate this into French:\n' + 'word '.repeat(200) }).weight, 'standard', 'no word makes an intent light: past 400 characters it is standard');
  assert.strictEqual(route.weigh({ text: 'x'.repeat(900) }).weight, 'standard');
  assert.strictEqual(route.weigh({ text: 'Tell me about Vancouver', files: 1 }).weight, 'standard');
  assert.strictEqual(route.weigh({ text: 'Tell me about Vancouver', thread: 2 }).weight, 'standard');
  assert.deepStrictEqual(route.weigh({ text: 'Compare these two leases and analyze the risk' }), { weight: 'light', why: 'short' }, 'no word makes an intent heavy');
  assert.deepStrictEqual(route.weigh({ text: 'Analyze the strategy, compare the roadmap and audit the contract. ' + 'x'.repeat(900) }), { weight: 'standard', why: '' });
  // what an intent references says so (the AI commands @DeepThinking and @QuickAnswer), whatever else is true of it
  assert.deepStrictEqual(route.weigh({ text: 'Which one?', deep: true }), { weight: 'heavy', why: 'deep' });
  assert.deepStrictEqual(route.weigh({ text: 'x'.repeat(9000), tree: 8, acts: true, quick: true }), { weight: 'light', why: 'quick' });
  assert.deepStrictEqual(route.weigh({ text: 'Which one?', deep: true, quick: true }), { weight: 'heavy', why: 'deep' }, 'the deeper of the two where both are referenced');
  assert.deepStrictEqual(route.weigh({ text: 'Restart it', acts: true }), { weight: 'heavy', why: 'acts' });
  assert.deepStrictEqual(route.weigh({ text: 'Go', tree: 8 }), { weight: 'heavy', why: 'tree' });
  assert.deepStrictEqual(route.weigh({ text: 'Why does this fail?\n```\nconst a = 1;\n```' }), { weight: 'heavy', why: 'code' });
  assert.strictEqual(route.weigh({ text: 'A plan for dinner' }).weight, 'light', 'one common word does not make a short intent heavy');
});
test('Balanced takes the lowest cost model within a share of the best score', () => {
  const light = route.choose(KEYS, { policy: 'balanced', weight: 'light', est: est('light') });
  assert.strictEqual(light.pick.id, 'haiku');               // 62 is within 60% of 100; luna (55) is not
  assert.strictEqual(light.share, 0.6);
  const std = route.choose(KEYS, { policy: 'balanced', weight: 'standard', est: est('standard') });
  assert.ok(['sonnet', 'sol'].includes(std.pick.id) && std.pick.rate >= 85, std.pick.id);      // the cheapest of those at 85 or more
  assert.strictEqual(std.pick.id, 'sol', 'of two at one price the better scored is taken');
  const heavy = route.choose(KEYS, { policy: 'balanced', weight: 'heavy', est: est('heavy') });
  assert.strictEqual(heavy.pick.id, 'carbon');              // 97 or more: fable, astra, carbon; carbon costs half
  assert.strictEqual(heavy.within, 3);
});
test('Lowest Cost leaves the score out, Best Quality takes the best', () => {
  assert.strictEqual(route.choose(KEYS, { policy: 'lowest', weight: 'heavy', est: est('heavy') }).pick.id, 'luna');
  assert.strictEqual(route.choose(KEYS, { policy: 'best', weight: 'light', est: est('light') }).pick.id, 'fable');
});
test('a cost is reckoned by what the last answers of a model took, and by its weight where it has none', () => {
  const rows = [[7900, 2000], [8000, 1600], [13300, 1900], [52600, 3100], [9000, 0]].map(([input, output]) => ({ model: 1, input, output })), by = route.took([...rows, { model: 2, input: 700, output: 90 }, { model: 2, input: 700, output: 90 }]);
  assert.deepStrictEqual([...by], [[1, { base: 7900, writes: 1950 }]], 'the least one read says what stands before the question; two answers say nothing yet, and one that wrote nothing is no answer');
  const book = [[8000, 400], [8000, 500], [8000, 42000], [8000, 600], [100, 9000]].map(([input, output]) => ({ model: 3, input, output })); assert.deepStrictEqual(route.took(book, 4).get(3), { base: 8000, writes: 550 }, 'one that wrote a book says nothing of the next, and only the last ones are looked at');
  const e = route.estimate('light', 8000), price = { input: 4, output: 20, per: 3 }; assert.strictEqual(e.asks, 2000);
  assert.deepStrictEqual([route.reads({ ...price, ...by.get(1) }, e), route.writes({ ...price, ...by.get(1) }, e)], [7900 + 2667, 1950]); assert.deepStrictEqual([route.reads(price, e), route.writes(price, e)], [Math.ceil(e.input * 4 / 3), e.output]);
  assert.strictEqual(route.costOf({ ...price, ...by.get(1) }, e), (10567 * 4 + 1950 * 20) / 1e6); assert.strictEqual(route.writes(by.get(1), route.estimate('heavy', 8000)), 3900, 'a heavy one writes twice what it usually does');
});
test('what only some services do narrows the choice, where one of them can', () => {
  assert.strictEqual(route.choose(KEYS, { policy: 'lowest', weight: 'standard', need: { video: true }, est: est('standard') }).pick.id, 'flash');
  assert.strictEqual(route.choose(KEYS, { policy: 'lowest', weight: 'standard', need: { web: true }, est: est('standard') }).pick.id, 'haiku');
  // the code sandbox: kept to the models whose makers have one, where the member has one of them
  const BOXED = KEYS.map(c => ({ ...c, code: c.app === 'claude' || c.app === 'gemini' }));
  const boxed = route.choose(BOXED, { policy: 'lowest', weight: 'standard', need: { code: true }, est: est('standard') });
  assert.strictEqual(boxed.pick.id, 'haiku', 'the cheapest that can run code, not the cheapest of all');
  assert.deepStrictEqual(boxed.kept, ['code']);
  assert.strictEqual(route.choose(BOXED.filter(c => c.app === 'gpt'), { policy: 'lowest', weight: 'standard', need: { code: true }, est: est('standard') }).pick.id, 'luna', 'with no model that can, the intent is still answered');
  const none = route.choose(KEYS.filter(c => c.app === 'claude'), { policy: 'lowest', weight: 'standard', need: { video: true }, est: est('standard') });
  assert.strictEqual(none.pick.id, 'haiku', 'with no service that watches video the intent is still answered');
  assert.deepStrictEqual(none.kept, []);
});
test('a model with no price is not chosen while a priced one can answer; with none priced the best listed is', () => {
  const mixed = [C('free', 'gpt', null, null, 100), C('sonnet', 'claude', 2, 10, 88)];
  assert.strictEqual(route.choose(mixed, { policy: 'best', est: est('standard') }).pick.id, 'sonnet');
  const bare = route.choose([C('a', 'x', null, null, null), C('b', 'x', null, null, 70)], { policy: 'balanced', est: est('standard') });
  assert.strictEqual(bare.pick.id, 'b'); assert.strictEqual(bare.cost, null); assert.strictEqual(bare.priced, false);
});
test('a model with no score is taken as the scored one nearest its price; nothing scored, the dearer is taken as better', () => {
  const s = route.scored([C('new', 'claude', 4, 20, null), C('opus', 'claude', 4, 20, 96), C('haiku', 'claude', 0.1, 0.5, 62)]);
  assert.strictEqual(s[0].rate, 96); assert.strictEqual(s[0].guessed, true);
  const none = route.scored([C('big', 'x', 8, 40, null), C('small', 'x', 0.1, 0.5, null)]);
  assert.ok(none[0].rate === 100 && none[1].rate < 20, JSON.stringify(none.map(x => x.rate)));
});
test('needs are said by the AI commands an intent references, never read from its words', () => {
  assert.deepStrictEqual(route.needs({ draws: true }), { video: false, draws: true, films: false, web: false });
  assert.strictEqual(route.needs({ films: true }).films, true);
  assert.strictEqual(route.needs({ web: true }).web, true);
  assert.strictEqual(route.needs({}, { videos: 1 }).video, true);
  for (const words of ['Draw a logo for my cafe', 'Make me a video of a sunrise', 'What is the latest news on rates today? https://example.com'])
    assert.deepStrictEqual(route.needs(words), { video: false, draws: false, films: false, web: false }, 'words ask for nothing: ' + words);
  assert.deepStrictEqual(route.needs(null), { video: false, draws: false, films: false, web: false });
  const src = require('fs').readFileSync(require('path').join(__dirname, '5705432.js'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  assert.ok(!/analy|strategy|summari|translate|sketch|illustrat|latest|tonight|weather/i.test(src), 'the rules hold no word a writer might use');
});
test('the cost of an answer is its tokens at the model\'s prices', () => {
  const e = route.estimate('standard', 4000, 2);
  assert.deepStrictEqual(e, { input: 1100 + 1000 + 2000, output: 900, asks: 3000, more: 1 });
  assert.strictEqual(route.costOf({ input: 2, output: 10 }, e), (4100 * 2 + 900 * 10) / 1e6);
  assert.strictEqual(route.costOf(null, e), null);
});
test('choosing asks no AI: apps/5705432.js reaches no service and no database', () => {
  const src = fs.readFileSync(path.join(__dirname, '5705432.js'), 'utf8');
  assert.ok(!/require\(|fetch\(|\.ask\(|mench\./.test(src.replace(/^\/\/.*$/gm, '').replace(/require\('\.\.\/numbers'\)/g, '')), 'apps/5705432.js reaches outside itself');
});
test('My Picks takes the model the member picked as best most often, and Balanced where nothing was picked', () => {
  const picks = new Map([['sonnet', 3], ['astra', 3], ['haiku', 1]]);
  const r = route.choose(KEYS, { policy: 'picks', weight: 'light', est: est('light'), picks, picksFor: 'Find' });
  assert.strictEqual(r.pick.id, 'astra', 'of two picked as often, the better scored');
  assert.deepStrictEqual([r.policy, r.picked.times, r.picked.of, r.picked.kind], ['picks', 3, 7, 'Find']);
  const none = route.choose(KEYS, { policy: 'picks', weight: 'light', est: est('light'), picks: new Map() });
  assert.deepStrictEqual([none.policy, none.pick.id, none.picked], ['balanced', 'haiku', undefined], 'nothing picked yet: Balanced');
  const elsewhere = route.choose(KEYS, { policy: 'picks', weight: 'heavy', est: est('heavy'), picks: { 'a-model-not-offered': 9 } });
  assert.strictEqual(elsewhere.policy, 'balanced', 'picks of models the keys no longer offer do not count');
  const video = route.choose(KEYS, { policy: 'picks', weight: 'standard', est: est('standard'), picks, need: { video: true } });
  assert.ok(video.pick.video && video.policy === 'balanced', 'what the intent needs comes first: none of the picked models watches video');
});
test('the kind of intent a hashtag names is its first word', () => {
  assert.strictEqual(route.kindOf('FindReliableCleanerStudioYaletown'), 'Find');
  assert.strictEqual(route.kindOf('HowLongToBoilAnEgg'), 'How');
  assert.strictEqual(route.kindOf('howlong'), 'Howlong');
  assert.strictEqual(route.kindOf('AIBudgetCheck'), 'Ai');
  assert.strictEqual(route.kindOf('2026Plan'), '2026');
  assert.strictEqual(route.kindOf(''), '');
});
test('a budget for one answer leaves out the models that would cost more, and chooses nothing where all would', () => {
  const cands = [{ id: 'a', app: 1, name: 'Dear', price: { input: 10, output: 50 }, score: 90 }, { id: 'b', app: 2, name: 'Mid', price: { input: 2, output: 10 }, score: 80 }, { id: 'c', app: 3, name: 'Cheap', price: { input: 0.1, output: 0.5 }, score: 40 }];
  const est = route.estimate('standard', 4000), costs = cands.map(c => route.costOf(c.price, est));
  const best = route.choose(cands, { policy: 'best', weight: 'standard', est, cap: (costs[0] + costs[1]) / 2 });
  assert.strictEqual(best.pick.id, 'b', 'the best of those under the limit');
  assert.deepStrictEqual(best.capped, { cap: (costs[0] + costs[1]) / 2, out: 1 });
  assert.strictEqual(best.among, 2);
  const none = route.choose(cands, { policy: 'balanced', weight: 'standard', est, cap: costs[2] / 2 });
  assert.strictEqual(none.pick, null);
  assert.ok(Math.abs(none.capped.least - costs[2]) < 1e-12 && none.capped.cap === costs[2] / 2);
  const free = route.choose(cands, { policy: 'best', weight: 'standard', est });
  assert.strictEqual(free.pick.id, 'a'); assert.strictEqual(free.capped, undefined);
  const unpriced = route.choose([{ id: 'x', app: 9, name: 'No price', price: null, score: null }], { policy: 'balanced', est, cap: 0.000001 });
  assert.strictEqual(unpriced.pick.id, 'x', 'a model with no price cannot be checked, and stays');
});
test('a maker that makes more tokens of the same text is counted that way, in the size and in the cost', () => {
  const est = route.estimate('standard', 40000), price = { input: 4, output: 20 }, newer = { ...price, per: 3 };
  assert.strictEqual(route.reads(price, est), est.input); assert.strictEqual(route.reads(null, est), est.input); assert.strictEqual(route.reads(newer, est), Math.ceil(est.input * 4 / 3));
  assert.ok(Math.abs(route.costOf(newer, est) - (route.reads(newer, est) * 4 + est.output * 20) / 1e6) < 1e-12 && route.costOf(newer, est) > route.costOf(price, est));
});
console.log('route: ' + passed + ' tests passed');
