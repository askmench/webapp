// What an answer took and what that cost (apps/3895805.tally.js). What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { costOf, amount, tally } = require('./3895805.tally');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const S = (handle, id = 1) => ({ id, handle }), USD = 26091, f = { input: S('In'), output: S('Out'), cached: S('Cached'), wrote: S('Wrote'), image: S('Images'), video: S('Video'), search: S('Searches'), usd: S('USDollars', USD), costs: [{ handle: 'USD', currency: { id: USD } }, { handle: 'CAD', currency: { id: 7 } }] };
const fable = { input: 8, output: 40, cached: 0.4, wrote: 10, currency: USD };

test('tokens are priced by the million, what came from the cache and what was written to it by their own prices', () => {
  assert.strictEqual(costOf(fable, { input: 1e6, output: 1e6 }), 48); assert.strictEqual(costOf(fable, { input: 1e6, output: 0, cached: 5e5, wrote: 25e4 }), 2 + 0.2 + 2.5);
  assert.strictEqual(costOf({ input: 8, output: 40, currency: USD }, { input: 1e6, output: 0, cached: 1e6 }), 8, 'a version with no price for its cache pays the input price'); assert.strictEqual(costOf({ currency: USD }, { input: 1, output: 1 }), null);
});
test('an answer that searched the web costs its tokens and its searches', () => {
  const lines = tally(f, { used: { input: 29150, output: 4753, searches: 2 }, price: fable }, [{ kind: 'search', use: { searches: 2 }, price: { search: 0.01, currency: USD } }]);
  assert.deepStrictEqual(lines, ['@In 29150', '@Out 4753', '@Searches 2', '@USD 0.44332'], 'the tokens were left out of the cost, since their price says nothing of a search');
  assert.ok(Math.abs(Number(costOf(fable, { input: 29150, output: 4753, searches: 2 })) - 0.42332) < 1e-9);
});
test('pictures and seconds of video are counted and priced, and what has no price is counted and not costed', () => {
  assert.deepStrictEqual(tally(f, { used: { input: 1000, output: 100 }, price: fable }, [{ kind: 'image', use: { images: 1 }, price: { each: 0.05, currency: USD } }, { kind: 'video', use: { seconds: 6.04 }, price: { second: 0.07, currency: USD } }]), ['@In 1000', '@Out 100', '@Images 1', '@Video 6', '@USD 0.4848']);
  assert.deepStrictEqual(tally(f, { used: { input: 5, output: 5 }, price: null }, [{ kind: 'image', use: { images: 1 }, price: null }]), ['@In 5', '@Out 5', '@Images 1']);
  assert.deepStrictEqual(tally(f, { used: null, price: null }, [{ kind: 'video', use: { seconds: 8 }, price: { second: 0.1, currency: 7 } }]), ['@Video 8', '@CAD 0.8']);
});
test('sound put into words is counted and priced by the second', () => {
  const heard = { ...f, sound: S('SoundSeconds') };
  assert.deepStrictEqual(tally(heard, { used: { input: 1000, output: 100 }, price: fable }, [{ kind: 'sound', use: { heard: 3730 }, price: { heard: 0.000075, currency: USD } }]), ['@In 1000', '@Out 100', '@SoundSeconds 3730', '@USD 0.29175']);
  assert.deepStrictEqual(tally(heard, { used: null, price: null }, [{ kind: 'sound', use: { heard: 60 }, price: null }]), ['@SoundSeconds 60'], 'what has no price is counted and not costed');
});
test('a service that says what it charged is taken at its word', () => {
  assert.deepStrictEqual(tally(f, { used: { input: 10, output: 20, cost: 0.0042 }, price: fable }, []), ['@In 10', '@Out 20', '@USD 0.0042']); assert.deepStrictEqual(tally(f, { used: { input: 10, output: 20, cost: 0 }, price: null }, []), ['@In 10', '@Out 20', '@USD 0']);
});
test('an amount has six decimals at the most', () => { assert.deepStrictEqual([0, 0.1, 0.0000004, 1.23456789, 12].map(amount), ['0', '0.1', '0', '1.234568', '12']); });
if (!process.exitCode) console.log('tally: ' + passed + ' tests passed');
