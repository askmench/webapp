// App 7887041 on mench.com: At Work. Every line stands under what it is, what is newest first, and one part that cannot be read leaves the others standing.
// Run: node apps/7887041.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert');
const hour = 3600000, now = Date.now(), CARDS = { 1: 'How long is a turnover?', 2: 'Two hours', 3: 'Every morning', 4: 'Every Monday', 5: 'Lease' };
const make = (more = {}) => require('./7887041')({ CARD: 'p.id', q: async (sql, [ids]) => ids.map(id => ({ id })), present: async rows => rows.filter(r => CARDS[r.id]).map(r => ({ id: r.id, hashtag: 'T' + r.id, title: CARDS[r.id], closed: r.id === 5 })), names: async ids => new Map(ids.map(id => [id, { handle: 'sam', name: 'Sam' }])),
  ai: { workOf: async (me, o) => { forAI.push(o); return { now: [{ kind: 'answer', intent: 1, name: 'Luna', at: now }], waits: [{ kind: 'half', intent: 1, answer: 2, name: 'Luna' }], failed: [{ kind: 'answer', intent: 1, name: 'Opus', at: now - hour, why: 'busy', again: true }, { kind: 'answer', intent: 99, name: 'Gone', at: now }], done: [] }; } },
  acts: { waiting: async () => new Map([[2, [{ n: 1, says: 'Text Mina', at: now - 5000, can: true }]]]) }, agreements: { waiting: async () => [{ intent: 5, at: now - 9000 }] }, underWay: () => [{ handle: 'GuestyCanada', at: now - 100 }],
  spaces: { now: async () => ({ byId: new Map([[7, { handle: 'Ops', name: 'Ops', asking: [40] }], [8, { handle: 'HR', name: 'HR', asking: [] }]]) }), stand: () => ({ runs: new Set([7, 8]) }) },
  loops: async () => [{ intent: 3, at: now - hour, state: 'found', said: '3 cleanings' }, { intent: 4, at: now - 90 * hour, state: 'trouble', said: 'not reached' }, { intent: 4, at: now - 90 * hour, state: 'found', said: 'long ago' }, { intent: 3, at: now, state: 'none', said: '' }],
  waitsIn: async () => ['genieai', 'contextserver'], counts: async (site, me, which) => { assert.strictEqual(which, 'genieai,contextserver', 'the apps Mench places there, and no others'); return { counts: { genieai: 3, contextserver: 0, factcheck: 9 }, means: { genieai: 'Answers that wait for you' } }; }, log: line => logged.push(line), ...more });
let logged = [], forAI = [];

test('what waits, what is under way, what did not work and what is done', async () => {
  const r = await make().of({}, { id: 1 });
  assert.deepStrictEqual(r.waits.map(x => x.kind).sort(), ['act', 'app', 'half', 'join', 'sign']); assert.deepStrictEqual(r.waits.find(x => x.kind === 'join').who, { handle: 'sam', name: 'Sam', cover: '' }); assert.deepStrictEqual(r.waits.find(x => x.kind === 'act').answer, { id: 2, hashtag: 'T2', title: 'Two hours' });
  assert.strictEqual(r.waits.find(x => x.kind === 'sign').intent.title, '', 'an agreement they may not open yet is named by its hashtag'); assert.strictEqual(r.waits.find(x => x.kind === 'app').n, 3);
  assert.deepStrictEqual(r.now.map(x => x.kind), ['answer', 'sync']); assert.deepStrictEqual(r.failed.map(x => [x.kind, x.intent.id]), [['answer', 1], ['loop', 4]], 'an intent that is gone is left out'); assert.deepStrictEqual(r.done.map(x => x.said), ['3 cleanings'], 'a run of last week is done and gone');
});
test('what came lately is asked for where it is shown, and neither for the number beside the entry nor for a conversation in Messages', async () => {
  const at = make({ q: async (sql, [ids]) => ids.map(id => ({ id, creator: 50 + id })) }); forAI = []; await at.of({}, { id: 1 }); await at.waiting({}, { id: 1 }); const asks = await at.asks({ id: 1 });
  assert.deepStrictEqual(forAI, [{ failed: 7 * 24 * hour, done: 24 * hour }, { failed: 7 * 24 * hour, done: 0 }, { failed: 7 * 24 * hour, done: 0 }], 'a question that waits for a yes to its price is among what did not come');
  assert.deepStrictEqual(asks, [{ id: 2, by: 52, kind: 'half' }, { id: 2, by: 52, kind: 'act' }]); assert.deepStrictEqual(await at.asks({ id: 1, viaKey: true }), []);
});
test('what an answer left to them waits in one line with all of it, and goes with the answer', async () => {
  const its = [{ hashtag: 'PayIt', title: 'Pay it', left: { kind: 'step' } }], r = await make({ lefts: async () => [{ kind: 'left', answer: 2, name: 'Luna', at: now, its }, { kind: 'left', answer: 98, name: 'Luna', at: now, its }] }).of({}, { id: 1 });
  assert.deepStrictEqual(r.waits.filter(x => x.kind === 'left'), [{ kind: 'left', answer: { id: 2, hashtag: 'T2', title: 'Two hours' }, name: 'Luna', at: now, its }]);
});
test('what somebody wrote and wanted to look at again waits on its day, by its title', async () => {
  const r = await make({ checks: async () => [{ kind: 'until', intent: 2, day: '2027-01-01', over: true, at: now }, { kind: 'until', intent: 98, day: '2027-01-01', over: true, at: now }] }).of({}, { id: 1 }); assert.deepStrictEqual(r.waits.filter(x => x.kind === 'until').map(x => [x.intent.hashtag, x.intent.title, x.day, x.over]), [['T2', CARDS[2], '2027-01-01', true]]);
});
test('the skills that wait for their yes, and last, counted nowhere, what may be worth keeping as one', async () => {
  const asked = [], m = make({ skills: async (me, counted) => { asked.push(!!counted); return { waits: 2, worth: counted ? 0 : 5, to: '/skills?status=suggested' }; } }), r = await m.of({}, { id: 1 }), none = await make().of({}, { id: 1 });
  assert.deepStrictEqual(r.waits.filter(x => x.to), [{ kind: 'skills', n: 2, to: '/skills?status=suggested' }, { kind: 'worth', n: 5, to: '/skills?status=suggested', soft: true }]); assert.strictEqual(r.waits.at(-1).kind, 'worth');
  assert.deepStrictEqual([await m.waiting({}, { id: 1 }), none.waits.length, asked], [6, 5, [false, true]]);
});
test('two that cannot both hold wait for the one that does', async () => {
  const line = { kind: 'holds', link: 7, why: 'Four o\'clock, or three', at: now, two: [{ hashtag: 'Four' }, { hashtag: 'Three' }] }; assert.deepStrictEqual((await make({ clashes: async () => [line] }).of({}, { id: 1 })).waits.filter(x => x.kind === 'holds'), [line]);
});test('a loop that asks first waits for its writer', async () => {
  const r = await make({ loops: async () => [{ intent: 3, at: now - 9 * 24 * hour, state: 'waits', said: 'would do: 1 cancelled' }] }).of({}, { id: 1 });
  assert.deepStrictEqual(r.waits.filter(x => x.kind === 'loop').map(x => [x.intent.title, x.said]), [['Every morning', 'would do: 1 cancelled']], 'however long ago it looked');
});
test('what a loop asks for a yes or a no waits under the loop, and a run that did not do what they said is fine failed at nothing', async () => {
  const its = [{ hashtag: 'Red', title: 'Shall it be red?', left: { kind: 'yesno' } }], r = await make({ questions: async () => [{ kind: 'yesno', intent: 4, who: 9, at: now, its }, { kind: 'yesno', who: 40, at: now - 1, its }, { kind: 'yesno', intent: 98, who: 9, at: now, its }], loops: async () => [{ intent: 4, at: now, state: 'trouble', said: 'asked for a person', fine: true }, { intent: 3, at: now, state: 'part', said: '13 of 61 pages' }] }).of({}, { id: 1 });
  assert.deepStrictEqual(r.waits.filter(x => x.kind === 'yesno').map(x => [x.loop, x.intent && x.intent.title, x.who.name, x.its.length]), [[true, 'Every Monday', 'Sam', 1], [undefined, undefined, 'Sam', 1]]); assert.deepStrictEqual([r.failed.filter(x => x.kind === 'loop'), r.done.map(x => x.part)], [[], [true]]);
});
test('one that cannot be read leaves the others standing, and nobody else is told', async () => {
  logged = []; const r = await make({ acts: { waiting: async () => { throw new Error('the connection is gone'); } } }).of({}, { id: 1 });
  assert.ok(r.waits.length === 4 && r.now.length === 2 && /could not be read: the connection is gone/.test(logged[0]));
  assert.strictEqual(await make().of({}, null), null); assert.strictEqual(await make().of({}, { id: 1, viaKey: true }), null);
});
