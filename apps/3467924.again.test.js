// An AI answer a restart cut off is asked once more by the server that follows. The two rules that need no database are
// tried here: which intent an answer under way gets when its server stops (cutKind), and how the intents become runs to take
// up (cutGroups). The rest is read from the code: that each piece is where the others expect it. Run: node
// apps/3467924.again.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { CUT, cutKind, cutGroups, stillComing, ownTurn } = require('./3467924'), { stopSays } = require('./5705434');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// an answer under way, as answer() keeps it
const one = (o = {}) => ({ me: { id: 1, ...(o.me || {}) }, intent: { id: o.intent || 50 }, once: !!o.once, plain: o.plain !== false });
const loopMe = (o = {}) => ({ viaLoop: true, loopTag: 'EveryMorning', ...o });

const ai = read('apps/3467924.js'), body = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, 'not found in the code: ' + head); return src.slice(i, src.indexOf('\n  }\n', i)); };

test('the three words a restart leaves at an intent', () => {
  assert.deepStrictEqual(CUT, { again: 'again', loop: 'againloop', over: 'restart' });
});

test('a loop is a skill too: written, it asks nobody, and its own turn asks whom it names', () => {
  const loop = { id: 50, hashtag: 'EveryMorning' }, wakes = body(ai, '  async function wakeApps(');
  assert.ok(ownTurn(loopMe(), loop)); assert.ok(!ownTurn({ id: 1 }, loop), 'its writer edits it'); assert.ok(!ownTurn(loopMe(), { id: 51, hashtag: 'AnotherSkill' }), 'a skill the loop writes'); assert.ok(!ownTurn({ viaLoop: true }, { id: 52 }));
  assert.ok(wakes.includes('if (refs.length && !ownTurn(me, intent) && await tellsAI(every)) return [];'), 'a loop\'s own turn is kept from asking, or a skill asks when it is written');
});

test('an answer of its own to an intent is asked again', () => {
  assert.strictEqual(cutKind(one()), 'again');
  assert.strictEqual(cutKind(one(), new Set([50])), 'again', 'a loop\'s run cut off says nothing about an answer no loop asked for');
});

test('an answer already asked again is not asked a third time', () => {
  assert.strictEqual(cutKind(one({ once: true })), 'restart');
  assert.strictEqual(cutKind(one({ once: true, me: loopMe() })), 'restart');
});

test('what belongs to a run that is not taken up in the middle is left', () => {
  assert.strictEqual(cutKind(one({ plain: false })), 'restart');
  assert.strictEqual(cutKind(one({ plain: false, me: loopMe() })), 'restart');
});

test('...and the code calls just these not its own: a ranking, a workflow, a team, a batch, a stand-in, an intent written through a key', () => {
  const line = read('apps/3467924.js').split('\n').find(l => l.includes('mine = { site, me, intent: p, app, model: h.model'));
  assert.ok(line, 'answer() no longer keeps what it has under way as it did');
  const plain = /plain: !\(([^)]*)\)/.exec(line);
  assert.ok(plain, 'answer() no longer says which answers are plain');
  assert.deepStrictEqual(plain[1].split('||').map(x => x.trim()).sort(), ['me.viaKey', 'via.batch', 'via.check', 'via.fell', 'via.flow', 'via.got', 'via.rank', 'via.team', 'via.teamSaid', 'via.tried']);
});

test('an answer a loop asked for is asked again where the loop\'s run had ended', () => {
  assert.strictEqual(cutKind(one({ me: loopMe() })), 'againloop');
  assert.strictEqual(cutKind(one({ me: loopMe() }), new Set([51, 52])), 'againloop', 'another loop\'s run was cut off, not this one\'s');
});

test('...and left to the run where the run itself was cut off: the next server makes it again whole, and that run asks', () => {
  assert.strictEqual(cutKind(one({ me: loopMe() }), new Set([50])), 'restart');
  assert.strictEqual(cutKind(one({ me: loopMe(), intent: '50' }), new Set([50])), 'restart', 'an intent\'s id is read as a number');
});

test('a run that told its agent what cannot be told a second time is not asked again, nor one that does not say which loop it is', () => {
  assert.strictEqual(cutKind(one({ me: loopMe({ loopOnce: true }) })), 'restart');
  assert.strictEqual(cutKind(one({ me: { viaLoop: true } })), 'restart');
});

const T0 = Date.parse('2026-12-16T20:00:00Z'), at = min => new Date(T0 + min * 60000).toISOString();
const row = (id, o = {}) => ({ id, member: o.member || 7, intent: o.intent || 50, app: o.app || 900, value: stopSays(o.model || 'model-a', o.kind || 'again'), domain: o.domain || 2738, time: o.time || at(0), hashtag: o.hashtag || 'Kettle' });

test('the intents of one member at one intent are one run, each answer asked once', () => {
  const runs = cutGroups([row(1), row(2, { model: 'model-b' }), row(3, { app: 901 })], T0 + 60000);
  assert.strictEqual(runs.length, 1);
  assert.deepStrictEqual({ member: runs[0].member, site: runs[0].site, intent: runs[0].intent, hashtag: runs[0].hashtag, loop: runs[0].loop }, { member: 7, site: 2738, intent: 50, hashtag: 'Kettle', loop: false });
  assert.deepStrictEqual(runs[0].asks, [{ link: 1, app: 900, model: 'model-a', late: false }, { link: 2, app: 900, model: 'model-b', late: false }, { link: 3, app: 901, model: 'model-a', late: false }]);
  assert.strictEqual(runs[0].twice, undefined);
});

test('another member, another intent and a loop\'s answers are runs of their own', () => {
  const runs = cutGroups([row(1), row(2, { member: 8 }), row(3, { intent: 51, hashtag: 'Lamp' }), row(4, { kind: 'againloop' }), row(5, { kind: 'againloop', model: 'model-b' })], T0);
  assert.deepStrictEqual(runs.map(r => [r.member, r.intent, r.loop, r.asks.length]), [[7, 50, false, 1], [8, 50, false, 1], [7, 51, false, 1], [7, 50, true, 2]]);
});

test('an answer noted twice is asked once: the second intent is only taken back', () => {
  const [run] = cutGroups([row(1), row(2), row(3, { model: 'model-b' })], T0);
  assert.deepStrictEqual(run.asks.map(a => a.link), [1, 3]);
  assert.deepStrictEqual(run.twice, [2]);
});

test('an intent more than half an hour old is late, and one of half an hour is not', () => {
  const [run] = cutGroups([row(1, { time: at(-31) }), row(2, { model: 'model-b', time: at(-30) }), row(3, { model: 'model-c', time: at(-1) })], T0);
  assert.deepStrictEqual(run.asks.map(a => a.late), [true, false, false]);
});

test('every other kind of trouble is nobody\'s to ask again', () => {
  assert.deepStrictEqual(cutGroups([row(1, { kind: 'restart' }), row(2, { kind: 'error' }), row(3, { kind: 'AIBudgetSpent' })], T0), []);
  assert.deepStrictEqual(cutGroups([{ ...row(4), value: stopSays('', 'again') }, { ...row(5), value: stopSays('', 'again').split(' ')[0] }, { ...row(6), value: null }], T0), [], 'an intent that names no model is no answer to ask');
});

test('each intent is taken back before its answer is asked, so none is asked twice', () => {
  const again = body(ai, '  async function askAgain(');
  const takes = again.indexOf('mench.takeBack('), wakes = again.indexOf('wakeApps(');
  assert.ok(takes > 0 && wakes > takes, 'askAgain asks before it has taken the intents back');
  assert.ok(again.includes('failedAt(site, me, run.intent, a.app, a.model, CUT.over)'), 'what is not asked again is no longer noted as not answered');
  assert.ok(/const now = leave \? \[\] : run\.asks\.filter\(a => !a\.late\)/.test(again), 'a run that is left, or an intent that is late, is asked all the same');
});

test('an answer noted as not given since it was asked is no longer on its way, though its server is busy yet', () => {
  const at = Date.UTC(2026, 11, 23, 4, 0, 0), luna = { app: 42858, model: 'gpt-6-luna', since: at }, noted = (app, value, after) => ({ app: String(app), value, time: new Date(at + after).toISOString() });
  assert.deepStrictEqual(stillComing([luna], []), [luna]);
  assert.deepStrictEqual(stillComing([luna], [noted(42858, stopSays('gpt-6-luna', 'credit'), 120)]), []);
  assert.deepStrictEqual(stillComing([luna], [noted(42858, stopSays('gpt-6-luna', 'empty', { input: 900, output: 20, cost: 0.001 }), 9000)]), [], 'an intent that says what it took is an intent like any other');
  assert.deepStrictEqual(stillComing([luna], [noted(42858, stopSays('gpt-6-luna', 'credit'), -4000)]), [luna], 'one asked again is on its way, whatever was noted before');
  assert.deepStrictEqual(stillComing([luna], [noted(42858, stopSays('gpt-6-terra', 'credit'), 120), noted(7, stopSays('gpt-6-luna', 'credit'), 120)]), [luna], 'another model of its maker, and another app, say nothing of it');
  const picture = { app: 7, model: '', since: at };
  assert.deepStrictEqual(stillComing([picture], [noted(7, stopSays('', 'error'), 50)]), [], 'one that had chosen no model yet');
});

console.log('ai.again: ' + passed + ' tests passed');
