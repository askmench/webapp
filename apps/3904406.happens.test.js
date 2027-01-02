// A loop that starts when something happens (apps/3904406.happens.js): which loops, as whom, how often, and what is told of it. Run: node apps/3904406.happens.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), test = require('node:test'), make = require('./3904406.happens'), { thingOf } = make;

// ANN (1) wrote loops 10 to 13, BOB (2) loop 20. Intent 500 is kept to project 70, 501 open and by BOB, 502 open and names ANN, 503 open and answers something of ANN's, 504 kept to BOB
const LOOPS = { 10: { intent: 10, hashtag: 'Mine', creator: 1 }, 11: { intent: 11, hashtag: 'OfTheProject', creator: 1 }, 12: { intent: 12, hashtag: 'Open', creator: 1 }, 20: { intent: 20, hashtag: 'Bobs', creator: 2 } };
const READERS = { 10: { who: [1] }, 11: { who: [1, 2, 3], limits: '70' }, 12: { open: true }, 20: { who: [2] } }, ABOUT = { 500: { open: false, by: 3, names: [70], answers: [] }, 501: { open: true, by: 2, names: [], answers: [] }, 502: { open: true, by: 3, names: [1], answers: [] }, 503: { open: true, by: 3, names: [], answers: [1] }, 504: { open: false, by: 2, names: [2], answers: [] }, 505: { open: true, by: 3, names: [70, 88], answers: [] } };
const MAY = { 500: [1, 2, 3], 504: [2] };
function world(over = {}) {
  const w = { ran: [], shut: [], stopped: [], errors: [], names: [10, 11, 12, 20], narrow: {}, times: 0, ...over };
  w.s = make({ error: l => w.errors.push(l), events: async () => new Map([['whenanintentiswritten', { id: 60, handle: 'WhenAnIntentIsWritten', name: 'An Intent Is Written' }], ['whenaspendalertisdue', { id: 61, handle: 'WhenASpendAlertIsDue', name: 'A Spend Alert Is Due' }], ['whenanappbringssomethingnew', { id: 62, handle: 'WhenAnAppBringsSomethingNew', name: 'An App Brings Something New' }]]),
    naming: async () => w.names.map(i => LOOPS[i]), readersOf: async l => READERS[l.intent], tells: async (them, id) => !MAY[id] || (!them.open && them.who.every(x => MAY[id].includes(x))), about: async id => ABOUT[id], theirs: async m => new Set(m === 1 ? [70] : []), narrows: async l => ({ of: w.narrow[l.intent] || [], kinds: w.kinds || [], conns: w.conns || [] }),
    intentOf: async tag => ({ Answer: 502 })[tag] || 0, started: async () => w.times, run: async (l, e, t, v) => { if (w.fails) throw new Error('no'); w.times++; w.ran.push([l.hashtag, e.handle, t.intent || t.says, ...(v ? [v] : [])]); }, shut: async l => { w.shut.push(l.hashtag); }, stop: async (l, e, n) => { w.stopped.push([l.hashtag, n]); }, begun: async () => w.begun || [], more: over.more });
  w.write = (id, by, more = {}) => w.s.happened('WhenAnIntentIsWritten', { me: { id: by }, done: { id }, ...more }); return w;
}
test('what is kept to some starts the loops whose readers may all read it, and says once at an open one why it does not', async () => {
  const w = world(); assert.strictEqual(await w.write(500, 3), 3); assert.deepStrictEqual(w.ran.map(r => r[0]), ['Mine', 'OfTheProject', 'Bobs']); assert.deepStrictEqual(w.shut, ['Open'], 'what is told may be repeated, and everybody reads that one');
  const b = world(); await b.write(504, 2); assert.deepStrictEqual([b.ran.map(r => r[0]), b.shut], [['Bobs'], []], 'what ANN may not read starts none of hers, and is not said to her either');
});
test('what everybody may read starts a loop where it concerns whoever wrote it', async () => {
  const w = world(); await w.write(501, 2); assert.deepStrictEqual(w.ran.map(r => r[0]), ['Bobs'], 'he did it'); const n = world(); await n.write(502, 3); assert.deepStrictEqual(n.ran.map(r => r[0]), ['Mine', 'OfTheProject', 'Open'], 'it names her');
  const a = world(); await a.write(503, 3); assert.deepStrictEqual(a.ran.map(r => r[0]), ['Mine', 'OfTheProject', 'Open'], 'it answers something of hers'); const p = world(); await p.write(505, 3); assert.deepStrictEqual(p.ran.map(r => r[0]), ['Mine', 'OfTheProject', 'Open'], 'it names a project she is in');
});
test('a project, a person or a home the loop names keeps it to what is of those', async () => {
  const w = world({ names: [10], narrow: { 10: [88] } }); await w.write(502, 3); assert.deepStrictEqual(w.ran, []); await w.write(505, 3); assert.strictEqual(w.ran.length, 1); const by = world({ names: [10], narrow: { 10: [2] } }); await by.write(501, 2); assert.strictEqual(by.ran.length, 1, 'or by them');
});
test('no loop starts another, nothing that Mench does not list starts one, and with no loop that names it nothing more is asked', async () => {
  const w = world(); assert.strictEqual(await w.s.happened('WhenAnIntentIsWritten', { me: { id: 1, viaLoop: true }, done: { id: 502 } }), 0); assert.strictEqual(await w.s.happened('WhenItRains', { me: { id: 1 }, done: { id: 502 } }), 0); const none = world({ names: [] }); assert.strictEqual(await none.write(502, 1), 0); assert.deepStrictEqual([w.ran, none.ran], [[], []]);
});
test('started too often within an hour it is paused; one that fails is said, and the next is run', async () => {
  const w = world({ names: [10], times: 24 }); await w.write(502, 3); await w.write(502, 3); assert.deepStrictEqual([w.ran.length, w.stopped], [1, [['Mine', 25]]]); assert.strictEqual(w.s.busy(), false);
  const f = world({ names: [10], fails: true }); await f.write(502, 3); f.fails = false; await f.write(502, 3); assert.deepStrictEqual([f.errors.length, f.ran.length], [1, 1]); assert.match(f.errors[0], /#Mine was not run for what happened: no/);
});
test('two at once run one after the other, so that how often is counted right', async () => {
  const w = world({ names: [10], times: 24 }); await Promise.all([w.write(502, 3), w.write(502, 3), w.write(502, 3)]); assert.deepStrictEqual([w.ran.length, w.stopped.length], [1, 2]);
});
test('what is no intent is told to whom it is for, in a loop nobody else reads', async () => {
  const spent = r => 'spent ' + r.spent, w = world({ more: { spent } }); await w.s.happened('WhenASpendAlertIsDue', { me: { id: 1 }, rows: [{ spent: 9 }] }); assert.deepStrictEqual(w.ran, [['Mine', 'WhenASpendAlertIsDue', 'spent 9']]); assert.deepStrictEqual(w.shut, ['Open']);
});
test('what an app brought in starts a loop kept to its kind, its connection and its home, and tells it of those alone', async () => {
  const two = { who: 600, for: [1, 2], from: 600, kind: 300, rows: [{ names: [900, 88], says: 'a' }, { names: [901, 89], says: 'b' }] }, at = async (thing, over = {}) => { const w = world({ names: [10, 11, 12], more: { news: async () => thing }, ...over }); await w.s.happened('WhenAnAppBringsSomethingNew', { news: {} }); return [w.ran.map(r => r[0] + ' ' + r[2]), w.shut]; };
  assert.deepStrictEqual(await at(two), [['Mine a\nb'], ['Open']], 'not one that somebody reads who may not read the connection'); assert.deepStrictEqual(await at(two, { narrow: { 10: [89], 12: [70] } }), [['Mine b'], []], 'of the home it names alone');
  assert.deepStrictEqual((await at(two, { kinds: [300], conns: [600] }))[0], ['Mine a\nb']); assert.deepStrictEqual(await at(two, { kinds: [301] }), [[], []]); assert.deepStrictEqual(await at(two, { conns: [601] }), [[], []]);
  assert.deepStrictEqual(await at({ ...two, needs: 'some' }), [[], []], 'a change starts none that names nothing'); assert.deepStrictEqual((await at({ ...two, needs: 'some' }, { conns: [600] }))[0].length, 1); assert.deepStrictEqual((await at({ ...two, needs: 'kind' }, { conns: [600] }))[0].length, 0, 'what comes along with something else'); assert.deepStrictEqual((await at({ ...two, needs: 'kind' }, { kinds: [300] }))[0].length, 1);
  const one = { intent: 500, by: 600, from: 600, kind: 300 }; assert.deepStrictEqual((await at(one))[0], ['Mine 500', 'OfTheProject 500'], 'an intent as any other: by who may read it'); assert.deepStrictEqual((await at(one, { kinds: [301] }))[0], []);
});
test('what was begun by a server that stopped is run again, in its own view', async () => {
  const w = world({ begun: [{ loop: LOOPS[10], event: { id: 60, handle: 'WhenAnIntentIsWritten' }, thing: { intent: 502 }, view: 77 }] }); assert.strictEqual(await w.s.resume(), 1); assert.deepStrictEqual(w.ran, [['Mine', 'WhenAnIntentIsWritten', 502, 77]]);
});
test('what happened, out of what each place hands over', async () => {
  const more = { mayDo: async act => (act === 'MayEraseEntities' ? [4] : [5]), runs: site => [site], spent: r => r.w }, at = (what, x) => thingOf(what, x, more), me = { id: 1 };
  assert.deepStrictEqual(await at('WhenTheStatusOfATaskChanges', { me, done: { id: 9 }, state: 33 }), { intent: 9, by: 1, stands: 33 }); assert.deepStrictEqual(await at('WhenSomebodyStepsOffATask', { me, task: 8 }), { intent: 8, by: 1 }); assert.deepStrictEqual(await at('WhenAGuestWrites', { heard: { intent: 7 } }), { intent: 7 }); assert.deepStrictEqual(await thingOf('WhenAGuestWrites', { heard: { intent: 7, conn: 600, born: 'Conversations' } }, { kindOf: async () => 301 }), { intent: 7, from: 600, kind: 301 });
  assert.deepStrictEqual(await at('WhenAnAIModelIsDone', { me, answer: { answer: 'S1' } }), { tag: 'S1', for: [1] }); assert.strictEqual(await at('WhenAnAIModelIsDone', { me, what: {} }), null, 'the phone is told of the same answer'); assert.deepStrictEqual(await at('WhenALeadComesIn', { me, what: {}, lead: { intent: 'S2' } }), { tag: 'S2', for: [1] });
  assert.deepStrictEqual(await at('WhenSomebodyAsksToBeErased', { erasing: { u: { id: 6 } } }), { who: 6, for: [4] }); assert.deepStrictEqual(await at('WhenErasingWaitsForAYes', { waits: { id: 6 } }), { who: 6, for: [4] }); assert.deepStrictEqual(await at('WhenAConnectorIsRequested', { request: { by: me, app: { name: 'Hostaway' } } }), { who: 1, says: 'Hostaway', for: [5] });
  assert.deepStrictEqual(await at('WhenAConnectorIsBuilt', { built: { app: { name: 'Hostaway' }, conns: [{ creator: 3 }] } }), { says: 'Hostaway', for: [3] }); assert.deepStrictEqual(await at('WhenSomebodyComesIn', { me, site: { id: 90 } }), { who: 1, for: [90] }); assert.deepStrictEqual(await at('WhenTransactionsAreRead', { me }), { for: [1] });
});
