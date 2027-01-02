// node apps/3900252.ratings.test.js: the windows and the score filter of Ratings, and how what an AI says of a batch of ratings is checked
'use strict';
const assert = require('assert'), test = require('node:test');
const R = require('./3900252.ratings');
require('../skills').stub();                                  // what a model is told is on Mench: here each skill stands in as the bare list of what it holds
const rows = n => Array.from({ length: n }, (_, i) => ({ value: i < 10 ? 6 : i < 100 ? 9 : 10 }));      // the latest first

test('the rating is the average of the latest 100, or of the latest 10 or 1,000 when asked', () => {
  const all = rows(1200);
  assert.deepStrictEqual(R.rolling(all), { rating: 8.7, of: 100, total: 1200 });
  assert.deepStrictEqual(R.rolling(all, 10), { rating: 6, of: 10, total: 1200 });
  assert.deepStrictEqual(R.rolling(all, 1000), { rating: 9.87, of: 1000, total: 1200 });
  assert.deepStrictEqual(R.rolling(rows(4)), { rating: 6, of: 4, total: 4 });
  assert.deepStrictEqual(R.rolling([]), { rating: null, of: 0, total: 0 });
  assert.deepStrictEqual([R.windowOf('10'), R.windowOf('1000'), R.windowOf(''), R.windowOf('37'), R.windowOf(undefined)], [10, 1000, 100, 100, 100]);
});

test('the score filter: and up, below, between, and one rating itself', () => {
  const fit = (q, list = [1, 4.9, 5, 6, 7, 7.5, 8, 9, 10]) => list.filter(v => R.scoreFits(v, R.scoreOf(q)));
  assert.deepStrictEqual(fit({ min: '9' }), [9, 10]);
  assert.deepStrictEqual(fit({ min: '7' }), [7, 7.5, 8, 9, 10]);
  assert.deepStrictEqual(fit({ below: '5' }), [1, 4.9]);
  assert.deepStrictEqual(fit({ below: '7' }), [1, 4.9, 5, 6]);
  assert.deepStrictEqual(fit({ min: '1', max: '8' }), [1, 4.9, 5, 6, 7, 7.5, 8]);
  assert.deepStrictEqual(fit({ min: '8', max: '1' }), [1, 4.9, 5, 6, 7, 7.5, 8], 'the two ends either way round');
  assert.deepStrictEqual(fit({ min: '7', max: '7' }), [7, 7.5], 'a 7.5 is a 7 when one rating is asked for');
  assert.deepStrictEqual(fit({}), [1, 4.9, 5, 6, 7, 7.5, 8, 9, 10]);
  assert.strictEqual(R.scoreOf({ min: 'x', below: '11', max: '' }), null, 'what is not a rating is no filter');
});

// a few patterns, as Mench would give them
const PATTERNS = ['NoReason', 'Overall', 'Cleanliness', 'Noise'].map(k => ({ key: R.keyOf('Pattern' + k), name: k, about: 'What ' + k + ' is about.' }));
test('a pattern goes by what it was born as, and the two that need no cause are among them', () => {
  assert.deepStrictEqual(PATTERNS.map(p => p.key), [R.NO_REASON, R.OVERALL, 'cleanliness', 'noise']);
  assert.strictEqual(R.keyOf('Pattern'), 'pattern', 'an entity born @Pattern keeps its name');
});

test('a rating with no words is not sent to an AI: a 10 has nothing to do, one below 10 has the one task there is', () => {
  assert.strictEqual(R.needsAI({ value: 6, words: '' }), false);
  assert.strictEqual(R.needsAI({ value: 6, words: 'The shower was cold' }), true);
  // what a guest ticked beside the scores is a reason of the pattern it stands under, once for each pattern and feeling, and none where the words said the same
  const of = new Map([[1, [70]], [2, [70]], [3, [71]], [4, [70, 71]]]), tick = (id, feel, name) => ({ id, feel, name }), said = (reasons, ...ticked) => R.withTicks(reasons, ticked, of, 79).map(z => [z.p, z.feel, z.why, !!z.tick]);
  assert.deepStrictEqual(said([{ p: 71, feel: 1, why: 'Near the sea' }], tick(1, -1, 'Stains'), tick(2, -1, 'Dusty'), tick(3, 1, 'Walkable'), tick(9, -1, 'New')), [[71, 1, 'Near the sea', false], [70, -1, 'Stains, Dusty', true]]);
  assert.deepStrictEqual([said([{ p: 79, feel: -1, why: 'No words' }], tick(1, -1, 'Stains')), said([{ p: 79, feel: -1, why: 'No words' }], tick(1, 1, 'Clean')), said([{ p: 79, feel: -1, why: 'No words' }], tick(9, -1, 'New')), said([], tick(4, 1, 'Both'))],
    [[[70, -1, 'Stains', true]], [[79, -1, 'No words', false], [70, 1, 'Clean', true]], [[79, -1, 'No words', false]], [[70, 1, 'Both', true], [71, 1, 'Both', true]]], 'whoever ticked what was wrong gave a reason, and one that stands under no pattern says nothing yet');
  assert.deepStrictEqual(R.silent({ value: 10, words: '' }), { reasons: [], tasks: [] });
  const s = R.silent({ value: 8, words: '' });
  assert.deepStrictEqual([s.reasons[0].pattern, s.reasons[0].feel, s.tasks.length, s.tasks[0].pattern, s.tasks[0].title], ['noreason', -1, 1, 'noreason', R.ASK_TITLE]);
});

test('what is asked: every pattern by its key, each rating by its number, and nothing that references', () => {
  const { system, text } = R.askFor(PATTERNS, [{ value: 6, site: 'Airbnb', place: 'Loft @ Main #2', sub: { Cleanliness: 4, Location: 10 }, words: 'Dirty floor. Email me @ x#1' }, { value: 10, site: '', words: 'Great' }]);
  assert.ok(PATTERNS.every(p => system.includes('- ' + p.key + ': ' + p.name)));
  assert.ok(text.includes('ratings: n = 1; score = 6; site = Airbnb; place = Loft Main 2; categories = Cleanliness 4, Location 10; words = Dirty floor. Email me   x 1;'), text);
  assert.ok(text.includes('ratings: n = 2; score = 10; words = Great;'));
});

test('an answer is checked: patterns that exist, plain words, and never a rating below 10 without a task', () => {
  const batch = [{ value: 6, words: 'dirty' }, { value: 10, words: 'lovely' }, { value: 8, words: 'ok' }, { value: 9, words: 'fine' }];
  const said = 'Here you go:\n```json\n' + JSON.stringify({ ratings: [
    { n: 1, reasons: [{ pattern: 'Cleanliness', feel: 'lacking', why: 'Floors were dirty on arrival @home' }, { pattern: 'cleanliness', feel: 'lacking', why: 'again' }, { pattern: 'made-up', feel: 'praised', why: 'Nice host' }],
      tasks: [{ pattern: 'cleanliness', title: 'Add a floor check to the turnover checklist #1', what: 'The guest found dirty floors.' }, { pattern: 'cleanliness', title: 'add a floor check to the turnover checklist 1', what: 'twice' }, { pattern: 'x', title: 'No', what: '' }] },
    { n: 2, reasons: [], tasks: [] },
    { n: 3, reasons: [{ pattern: 'noise', feel: 'lacking', why: 'Street noise at night' }], tasks: [] }] }) + '\n```';
  const out = R.answer(said, batch, PATTERNS);
  assert.deepStrictEqual(out[0].reasons, [{ pattern: 'cleanliness', feel: -1, why: 'Floors were dirty on arrival home' }, { pattern: 'overall', feel: 1, why: 'Nice host' }]);
  assert.deepStrictEqual(out[0].tasks, [{ pattern: 'cleanliness', title: 'Add a floor check to the turnover checklist 1', what: 'The guest found dirty floors.' }]);
  assert.deepStrictEqual(out[1], { reasons: [{ pattern: 'overall', feel: 1, why: 'A 10 with nothing particular named' }], tasks: [] });
  assert.strictEqual(out[2].tasks.length, 1, 'an 8 with no task given is given the one to ask the guest');
  assert.deepStrictEqual([out[2].tasks[0].pattern, out[2].tasks[0].title], ['noreason', R.ASK_TITLE]);
  assert.strictEqual(out[3], null, 'a rating the answer left out is read again another time');
  assert.deepStrictEqual(R.answer('I cannot help with that', batch, PATTERNS), [null, null, null, null]);
  assert.deepStrictEqual(R.answer('{"ratings": "none"}', batch, PATTERNS), [null, null, null, null]);
  // asked twice and still nothing: it is mapped to no particular cause, and one below 10 gets the task to ask
  assert.deepStrictEqual(R.fallback({ value: 10, words: 'x' }), { reasons: [{ pattern: 'overall', feel: 1, why: 'A 10 with nothing particular named' }], tasks: [] });
  const f = R.fallback({ value: 7, words: 'x' });
  assert.deepStrictEqual([f.reasons[0].pattern, f.reasons[0].feel, f.tasks[0].pattern, f.tasks[0].title], ['noreason', -1, 'noreason', R.ASK_TITLE]);
});

test('a suggested task as an intent, and read back', () => {
  const text = R.taskText({ title: 'Replace the kettle', what: 'The guest said it leaks.\nBuy one and test it.', rating: 'Sab12', marker: 'RatingTask', pattern: 'PatternMaintenance', about: ['Loft1', '', 'Res9', 'Loft1'], limit: 'GuestyCanada' });
  assert.strictEqual(text, 'Replace the kettle\nThe guest said it leaks. Buy one and test it.\n\n+#Sab12\n@RatingTask\n@PatternMaintenance\n@Loft1\n@Res9\n;@GuestyCanada');
  assert.deepStrictEqual(R.taskWords(text), { title: 'Replace the kettle', what: 'The guest said it leaks. Buy one and test it.' });
  assert.deepStrictEqual(R.taskWords('Only a title'), { title: 'Only a title', what: '' });
});

test('what several answers took is added up, and who asked is said once', () => {
  assert.deepStrictEqual(R.addLines([['@Shervin @AskedWithOwnKey', '@InputTokens 1200', '@OutputTokens 300', '@USDollars 0.0031'], ['@Shervin @AskedWithOwnKey', '@InputTokens 800', '@OutputTokens 150', '@USDollars 0.002'], undefined]),
    ['@Shervin @AskedWithOwnKey', '@InputTokens 2000', '@OutputTokens 450', '@USDollars 0.0051']);
  assert.deepStrictEqual(R.addLines([]), []);
});
