// An AI answer a restart cut off is asked once more by the server that follows (Shervin, 16 December 2026, 12:16 pm:
// "6. Ask again after deploy"). The two rules that need no ledger are tried here: which note an answer under way gets
// when its server stops (cutKind), and how the notes become runs to take up (cutGroups). The rest is read from the code:
// that each piece is where the others expect it. Run: node ai.again.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { CUT, cutKind, cutGroups } = require('./ai');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// an answer under way, as answer() keeps it
const one = (o = {}) => ({ me: { id: 1, ...(o.me || {}) }, post: { id: o.post || 50 }, once: !!o.once, plain: o.plain !== false });
const loopMe = (o = {}) => ({ viaLoop: true, loopTag: 'EveryMorning', ...o });

test('the three words a restart leaves at a post', () => {
  assert.deepStrictEqual(CUT, { again: 'again', loop: 'againloop', over: 'restart' });
});

test('an answer of its own to a post is asked again', () => {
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

test('...and the code calls just these not its own: a ranking, a workflow, a team, a batch, a stand-in, a post written through a key', () => {
  const line = read('ai.js').split('\n').find(l => l.includes('mine = { site, me, post: p, app, model: h.model'));
  assert.ok(line, 'answer() no longer keeps what it has under way as it did');
  const plain = /plain: !\(([^)]*)\)/.exec(line);
  assert.ok(plain, 'answer() no longer says which answers are plain');
  assert.deepStrictEqual(plain[1].split('||').map(x => x.trim()).sort(), ['me.viaKey', 'via.batch', 'via.fell', 'via.flow', 'via.got', 'via.rank', 'via.team', 'via.teamSaid', 'via.tried']);
  assert.ok(/once: !!via\.again/.test(line), 'an answer asked again is not marked as asked once');
});

test('an answer a loop asked for is asked again where the loop\'s run had ended', () => {
  assert.strictEqual(cutKind(one({ me: loopMe() })), 'againloop');
  assert.strictEqual(cutKind(one({ me: loopMe() }), new Set([51, 52])), 'againloop', 'another loop\'s run was cut off, not this one\'s');
});

test('...and left to the run where the run itself was cut off: the next server makes it again whole, and that run asks', () => {
  assert.strictEqual(cutKind(one({ me: loopMe() }), new Set([50])), 'restart');
  assert.strictEqual(cutKind(one({ me: loopMe(), post: '50' }), new Set([50])), 'restart', 'a post\'s id is read as a number');
});

test('a run that told its agent what cannot be told a second time is not asked again, nor one that does not say which loop it is', () => {
  assert.strictEqual(cutKind(one({ me: loopMe({ loopOnce: true }) })), 'restart');
  assert.strictEqual(cutKind(one({ me: { viaLoop: true } })), 'restart');
});

const T0 = Date.parse('2026-12-16T20:00:00Z'), at = min => new Date(T0 + min * 60000).toISOString();
const row = (id, o = {}) => ({ id, member: o.member || 7, post: o.post || 50, app: o.app || 900, value: (o.model || 'model-a') + ' ' + (o.kind || 'again'), domain: o.domain || 2738, time: o.time || at(0), hashtag: o.hashtag || 'Kettle' });

test('the notes of one member at one post are one run, each answer asked once', () => {
  const runs = cutGroups([row(1), row(2, { model: 'model-b' }), row(3, { app: 901 })], T0 + 60000);
  assert.strictEqual(runs.length, 1);
  assert.deepStrictEqual({ member: runs[0].member, site: runs[0].site, post: runs[0].post, hashtag: runs[0].hashtag, loop: runs[0].loop }, { member: 7, site: 2738, post: 50, hashtag: 'Kettle', loop: false });
  assert.deepStrictEqual(runs[0].asks, [{ link: 1, app: 900, model: 'model-a', late: false }, { link: 2, app: 900, model: 'model-b', late: false }, { link: 3, app: 901, model: 'model-a', late: false }]);
  assert.strictEqual(runs[0].twice, undefined);
});

test('another member, another post and a loop\'s answers are runs of their own', () => {
  const runs = cutGroups([row(1), row(2, { member: 8 }), row(3, { post: 51, hashtag: 'Lamp' }), row(4, { kind: 'againloop' }), row(5, { kind: 'againloop', model: 'model-b' })], T0);
  assert.deepStrictEqual(runs.map(r => [r.member, r.post, r.loop, r.asks.length]), [[7, 50, false, 1], [8, 50, false, 1], [7, 51, false, 1], [7, 50, true, 2]]);
});

test('an answer noted twice is asked once: the second note is only taken back', () => {
  const [run] = cutGroups([row(1), row(2), row(3, { model: 'model-b' })], T0);
  assert.deepStrictEqual(run.asks.map(a => a.link), [1, 3]);
  assert.deepStrictEqual(run.twice, [2]);
});

test('a note more than half an hour old is late, and one of half an hour is not', () => {
  const [run] = cutGroups([row(1, { time: at(-31) }), row(2, { model: 'model-b', time: at(-30) }), row(3, { model: 'model-c', time: at(-1) })], T0);
  assert.deepStrictEqual(run.asks.map(a => a.late), [true, false, false]);
});

test('every other kind of trouble is nobody\'s to ask again, and a model\'s name may hold a space', () => {
  assert.deepStrictEqual(cutGroups([row(1, { kind: 'restart' }), row(2, { kind: 'error' }), row(3, { kind: 'AIBudgetSpent' })], T0), []);
  assert.deepStrictEqual(cutGroups([{ ...row(4), value: 'again' }, { ...row(5), value: '- again' }, { ...row(6), value: null }], T0), [], 'a note that names no model is no answer to ask');
  const [run] = cutGroups([{ ...row(7), value: 'some model 2 again' }], T0);
  assert.strictEqual(run.asks[0].model, 'some model 2');
});

// ---- the pieces, each where the others expect it
const ai = read('ai.js'), server = read('server.js');
const body = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, 'not found in the code: ' + head); return src.slice(i, src.indexOf('\n  }\n', i)); };

test('the server that stops notes each answer by the rule, and is told which loops\' runs it cut off', () => {
  assert.ok(/const cutShort = async \(\{ loops = \[\] \} = \{\}\) =>/.test(ai));
  assert.ok(ai.includes('failedAt(a.site, a.me, a.post.id, a.app.id, a.model, cutKind(a, rerun))'));
  assert.ok(server.includes('ai.cutShort({ loops: left.map(r => r.post) })'), 'the stop no longer says which loops\' runs it cut off');
  assert.ok(/runs: \(\) => \[\.\.\.runs\.entries\(\)\]\.map\(\(\[post, r\]\) => \(\{ post: Number\(post\), \.\.\.r \}\)\)/.test(read('apps/3904406.loopclock.js')), 'a run under way no longer names its post');
});

test('nothing is both written and noted: once a server begins to note, no answer writes a post, and one whose own post is on the ledger is not noted', () => {
  assert.ok(ai.includes('if (halt.at) return new Promise(() => {});'), 'an answer that comes back while its server notes is written as well as asked again');
  assert.ok(/halt\.at = Date\.now\(\);\s+for \(let i = 0; i < 30 && halt\.writing > 0; i\+\+\)/.test(ai), 'a post being written is no longer let through before the notes');
  assert.ok(ai.includes('if (a.air && a.air.written) return false;') && ai.includes('air.written = true;'), 'an answer that stands on the ledger is noted as cut off');
});

test('each note is taken back before its answer is asked, so none is asked twice', () => {
  const again = body(ai, '  async function askAgain(');
  const voids = again.indexOf('p_voids'), wakes = again.indexOf('wakeApps(');
  assert.ok(voids > 0 && wakes > voids, 'askAgain asks before it has taken the notes back');
  assert.ok(again.includes('failedAt(site, me, run.post, a.app, a.model, CUT.over)'), 'what is not asked again is no longer noted as not answered');
  assert.ok(/const now = leave \? \[\] : run\.asks\.filter\(a => !a\.late\)/.test(again), 'a run that is left, or a note that is late, is asked all the same');
});

test('asked again, an answer is the question it was: no new question of the hour, no second wait, no ranking, team or workflow begun again', () => {
  assert.ok(ai.includes('const may = opts.again ? () => true : turnOf(me);'));
  assert.ok(/!via\.teamSaid && !via\.again\) \{ const set = await harnessOf\(me, p\.id\)/.test(ai), 'an answer asked again waits the member\'s response delay a second time');
  assert.ok(ai.includes("if (opts.again && ((flowApp && (refs.includes(flowApp.id) || above)) || (teamApp && parts.length) || (ranksNamed && !me.viaKey && !me.viaLoop))) return out0([]);"));
  assert.ok(ai.includes('if (opts.again) makers.length = 0;'), 'a picture or a video would be made a second time');
  assert.ok(ai.includes("these = ready.filter(r => cut.has(r.app.id + ':' + cutModel(r.h.model)))"), 'more than what was cut off is asked');
});

test('one server asks again, twice a minute, and a loop\'s answers are asked as its run asked them', () => {
  assert.ok(/jobs\.add\(\{ key: 'JobAnswersAgain', every: 30000, app: 'AllAIAgents', single: true, run: \(\) => answersDue\(\) \}\)/.test(server));
  const due = server.slice(server.indexOf('async function answersDue()'), server.indexOf('\n}\n', server.indexOf('async function answersDue()')));
  assert.ok(due.includes('viaLoop: true, loopTold: brief.told, loopTag: loop.hashtag'), 'a loop\'s answer is no longer told what the loop tells its agent');
  assert.ok(due.includes("asApp('Loops', work)"), 'a loop\'s answer asked again is no longer the doing of Loops');
  assert.ok(due.includes('loopPaused([loop.post])') && due.includes('ai.askAgain(site, who, run, { leave })'), 'a loop paused since is asked all the same');
  assert.ok(server.includes('loopOnce: brief.told !== briefed'), 'a run no longer says when it told its agent what cannot be told again');
  assert.ok(require('./apps/6172865.js').JOBS.some(j => j[0] === 'JobAnswersAgain'), 'the job has no user in Background View');
});

test('the page says it of both kinds', () => {
  const page = read('page/screens.js');
  assert.strictEqual(require('./menus').plains().aianswertroubles.kids.find(e => e.key === 'again').name, 'the server restarted before it answered: it is being asked again');      // the reasons are the ledger's (@AIAnswerTroubles, menus.js)
  assert.ok(page.includes("'restart', 'again'].map(k => [k, esc(menuSay('AIAnswerTroubles', k))])"));
  assert.ok(page.includes('TROUBLE.againloop = TROUBLE.again;'));
});

console.log('ai.again: ' + passed + ' tests passed');
