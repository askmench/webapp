// Which AI models have stopped answering a member (apps/3467924.misses.js). Run: node apps/3467924.misses.test.js
'use strict';
const assert = require('assert'), { stopped, lately, since, among, over, dueAgain, AGAIN } = require('./3467924.misses');      // (two in a row, and a day: numbers.test.json)
const at = '2026-12-25T20:00:00Z', miss = (id, why = 'error', model = 'gpt-6', app = 1) => ({ id, app, model, why, at });
const said = (...a) => stopped(...a).map(x => [x.app, x.model, x.why, x.times, x.first, x.last].join(' '));

assert.deepStrictEqual(said([miss(5)]), [], 'one miss is no stop');
assert.deepStrictEqual(said([miss(5), miss(9, 'busy')]), ['1 gpt-6 busy 2 9 9'], 'two in a row, and why the last one did not come');
assert.deepStrictEqual(said([miss(5), miss(9), miss(12)]), ['1 gpt-6 error 3 9 12'], 'told by the one that made it two, however many follow');
assert.deepStrictEqual(said([miss(5), miss(9)], [{ app: 1, model: 'gpt-6', id: 7 }]), [], 'an answer between them');
assert.deepStrictEqual(said([miss(5), miss(9)], [{ app: 1, model: 'gpt-6', id: 11 }]), [], 'it has answered since');
assert.deepStrictEqual(said([miss(5), miss(9)], [{ app: 1, model: 'gpt-7', id: 11 }]), ['1 gpt-6 error 2 9 9'], 'another model of the same maker answered: this one has not');
assert.deepStrictEqual(said([miss(5, 'error', 'gpt-6'), miss(9, 'error', 'gpt-7')]), [], 'one miss each');
// what is wrong with the key is wrong for all of them
assert.deepStrictEqual(said([miss(5, 'key', 'gpt-6'), miss(9, 'credit', 'gpt-7')]), ['1  credit 2 9 9']);
assert.deepStrictEqual(said([miss(5, 'key', 'gpt-6'), miss(9, 'key', 'gpt-7')], [{ app: 1, model: 'gpt-8', id: 10 }]), [], 'the key is taken again');
assert.deepStrictEqual(said([miss(5, 'key'), miss(9, 'key')], [], new Map([[1, 10]])), [], 'a new key: nothing is known of it yet');
assert.deepStrictEqual(said([miss(5, 'credit'), miss(9, 'credit'), miss(12, 'trial')]), [], 'a trial was answered');
// a limit of the member's own and a restart are no trouble of the model
assert.deepStrictEqual(said([miss(5, 'aibudgetspent'), miss(9, 'restart'), miss(12, 'again'), miss(14, 'stopped'), miss(16)]), []);
// how the last answer of each app went, where one miss is enough to say so: the newest trouble of the app, and nothing where a trial or a newer key came after it
const late = (...a) => [...lately(...a)].map(([app, x]) => app + ' ' + x.why + ' ' + (x.at === Date.parse(at)));
assert.deepStrictEqual(late([miss(5), miss(9, 'busy'), miss(7, 'gone', 'x', 2)]), ['1 busy true', '2 gone true']);
assert.deepStrictEqual([late([miss(5, 'credit'), miss(9, 'trial')]), late([miss(5, 'key')], new Map([[1, 7]])), late([miss(5), miss(9, 'aibudgetspent'), miss(12, 'restart')]), late([])], [[], [], ['1 error true'], []], 'answered again, a new key, and what is no trouble of the model');
// from where on Mench is asked for answers: the older of the last two of anything
assert.deepStrictEqual([since([]), since([miss(5)]), since([miss(5), miss(9), miss(12)]), since([miss(5), miss(9), miss(6, 'gone', 'x', 2), miss(12, 'gone', 'x', 2)]), since([miss(5, 'key', 'a'), miss(9, 'key', 'b')]), since([miss(5, 'restart'), miss(9)])], [0, 0, 9, 5, 5, 0]);
// each app by itself, and a name with a space in it
assert.deepStrictEqual(said([miss(5), miss(6, 'gone', 'a b', 2), miss(9), miss(10, 'gone', 'ab', 2)], [{ app: 2, model: 'a c', id: 20 }]), ['2 ab gone 2 10 10', '1 gpt-6 error 2 9 9']);
const list = stopped([miss(5), miss(9), miss(6, 'key', 'x', 2), miss(8, 'key', 'y', 2)]);
assert.strictEqual(among(list, 1, 'gpt-6').why, 'error'); assert.strictEqual(among(list, 1, 'gpt-7'), null); assert.strictEqual(among(list, '2', 'anything').why, 'key'); assert.strictEqual(among(null, 1, 'x'), null);
// beside a connection it is said no more once its key has answered with another model: the connection works, though this model has not answered
const t = Date.parse(at); assert.deepStrictEqual([over(list[0], '2026-12-31T20:00:00Z'), over(list[0], new Date(t)), over(list[0], '2026-12-20T20:00:00Z'), over(list[0], undefined), over(null, '2026-12-31T20:00:00Z')], [true, false, false, false, false]);
assert.strictEqual(dueAgain(list[0], t + 1000), false); assert.strictEqual(dueAgain(list[0], t + AGAIN), true); assert.strictEqual(dueAgain(null), true);
console.log('misses: all passed');
