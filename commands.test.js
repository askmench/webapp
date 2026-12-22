// AI commands (commands.js), and what a note says over its writer's settings (harness.js, settings). What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('./commands'), H = require('./harness'), M = require('./menus'), fresh = require('./skills.new').SKILLS;
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name + '\n ' + (e && e.message)); process.exitCode = 1; } };
const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), ai = src('ai.js');
// an id for everything a member may choose, by the handle it was born with
const ids = Object.fromEntries([...H.CHOSEN, ...Object.keys(H.TWINS)].map((h, i) => [h, 100 + i])), ref = (h, value = '') => ({ user_in: ids[h], value });
const cmds = [{ id: 1, born: 'deepthinking', handle: 'DeepThinking', name: 'Deep Thinking', asks: 'deep', of: 90, command: true, beside: true }, { id: 2, born: 'quickanswer', handle: 'QuickAnswer', name: 'Quick Answer', asks: 'quick', of: 90, command: true, beside: true },
  { id: 3, born: 'videolength', handle: 'VideoLength', name: 'Video Length', command: true, beside: true }, { id: 4, born: 'stepbystep', handle: 'StepByStep', name: 'Step by Step', command: true, beside: true },
  { id: 5, born: 'aibudgetanswer', handle: 'MaxCost', name: 'Max Cost per Answer', command: true, beside: true }, { id: 6, born: 'emailanswer', handle: 'EmailAnswer', name: 'Email the Answer', command: true, beside: true, emails: true },
  { id: 7, born: 'batch', handle: 'Batch', name: 'Batch', command: true, batch: true }, { id: 8, born: 'airanking', handle: 'AIRanking', name: 'AI Ranking', command: true, rank: true }];

test('what a note says holds over its writer\'s settings, and the last of two that cannot both hold', () => {
  const mine = [ref('answerlengthlong'), ref('effortlow'), ref('aibudgetanswer', '0.50'), ref('aibudgetmonthly', '25')];
  const own = H.settings(ids, mine); assert.deepStrictEqual([own.length, own.effort, own.answer, own.month], ['long', 'low', 0.5, 25]);
  const said = H.settings(ids, mine, [ref('answerlengthshort')]); assert.strictEqual(said.length, 'short'); assert.strictEqual(said.effort, 'low', 'what the note does not say stays as its writer set it');
  assert.strictEqual(H.settings(ids, mine, [ref('answerlengthshort'), ref('answerlengthlong')]).length, 'long');
  assert.strictEqual(H.settings(ids, mine, [ref('answerlengthstandard')]).length, 'standard', 'a note can go back to what holds where nothing is chosen');
  assert.strictEqual(H.settings(ids, mine, [ref('deepthinking')]).effort, 'high', 'Deep Thinking is High, by an older name'); assert.strictEqual(H.settings(ids, [], [ref('deepthinking'), ref('quickanswer')]).effort, 'low');
});
test('a cost and a number of models: the note\'s own, above or below its writer\'s', () => {
  const mine = [ref('aibudgetanswer', '0.50'), ref('aimaxmodels', '4')];
  const s = H.settings(ids, mine, [ref('aibudgetanswer', '2'), ref('aimaxmodels', '2 models')]); assert.deepStrictEqual([s.answer, s.maxModels, s.inNote], [2, 2, { answer: 2, maxModels: 2 }]);
  assert.strictEqual(H.settings(ids, mine, [ref('aibudgetanswer', '')]).answer, 0.5, 'a mention with no value sets nothing');
  assert.deepStrictEqual(['0.10', '$2.50', 'US$ 3', '0.10.', '10 cents', 'ten', ''].map(v => H.amountOf('aibudgetanswer', v)), [0.1, 2.5, 3, 0.1, null, null, null], '"10 cents" is not ten dollars');
});
test('budgets, quiet hours, who may ask and the guardrails hold whatever a note says', () => {
  const mine = [ref('aibudgetdaily', '1'), ref('askedbysiteonly'), ref('aiquiethours', '22:00-07:00')];
  const s = H.settings(ids, mine, [ref('aibudgetdaily', '100'), ref('budgetcheapest'), ref('aiquiethours', '01:00-02:00')]);
  assert.deepStrictEqual([s.day, s.over, s.askedBy, s.quiet], [1, 'stop', 'site', '22:00-07:00']);
});
test('a note written through a key may only ask for less than its writer allows', () => {
  const mine = [ref('aibudgetanswer', '0.50'), ref('actionsreadonly'), ref('medianone')], key = { byKey: true };
  const more = H.settings(ids, mine, [ref('aibudgetanswer', '5'), ref('actionsasconnections'), ref('mediaall')], key); assert.deepStrictEqual([more.answer, more.actions, more.media], [0.5, 'read', 'none']);
  const less = H.settings(ids, mine, [ref('aibudgetanswer', '0.1'), ref('actionsoff')], key); assert.deepStrictEqual([less.answer, less.actions], [0.1, 'off']);
  assert.strictEqual(H.settings(ids, mine, [ref('actionsasconnections')]).actions, 'connections', 'written by hand, it says so for that note');
});
test('the commands of a note, in the order it says them: the last of two that cannot both hold, and a value where one is written', () => {
  const a = C.read(cmds, [{ user_in: 1 }, { user_in: 4 }, { user_in: 2 }, { user_in: 3, value: '40' }]);
  assert.deepStrictEqual(a.all.map(x => x.handle), ['StepByStep', 'QuickAnswer', 'VideoLength']); assert.ok(a.quick && !a.deep); assert.deepStrictEqual([a.seconds, a.films, a.names.films], [15, true, 'Video Length']);
  assert.strictEqual(C.read(cmds, [{ user_in: 3, value: '1' }]).seconds, 2); assert.strictEqual(C.read(cmds, [{ user_in: 3 }]).seconds, undefined);
  assert.deepStrictEqual(C.read(cmds, [{ user_in: 5, value: 'ten cents' }]).unread.map(x => x.handle), ['MaxCost']); assert.deepStrictEqual(C.read(cmds, [{ user_in: 5 }]).unread, [], 'named inside a sentence it is only named');
  assert.deepStrictEqual(C.read([], []), { all: [], names: {}, handles: {}, unread: [] });
});
test('a command with no AI beside it is the Default AI\'s to answer', () => {
  const all = [...cmds, { id: 20, handle: 'Claude', service: {} }];
  assert.ok(C.alone(all, [4]) && C.alone(all, [4, 5, 999]) && C.alone(all, [7])); assert.ok(!C.alone(all, [4, 20]), 'an AI is named'); assert.ok(!C.alone(all, [8]), 'a ranking asks by itself'); assert.ok(!C.alone(all, [6]), 'where an answer goes asks for none'); assert.ok(!C.alone(all, [999]) && !C.alone(all, []));
  // by everything the note references, and never for a note that is itself what an AI is told
  assert.ok(ai.includes('commands.alone(all, every)') && ai.includes('await tellsAI(every)') && ai.includes("commands.alone(all, d.mentions)"));
});
test('a value left out is said before the note is published', () => {
  const list = [{ k: 'aibudgetanswer', handle: 'MaxCost', kind: { name: 'Decimal', sample: 'US dollars' } }, { k: 'stepbystep', handle: 'StepByStep' }, { k: '', handle: 'AnswerIn', kind: { name: 'Text', sample: 'a language' } }], r = (name, value = '') => ({ sign: '@', name, value });
  assert.strictEqual(C.missing([r('MaxCost'), r('StepByStep')], list).length, 1); assert.strictEqual(C.missing([r('MaxCost', '0.10')], list).length, 0); assert.strictEqual(C.missing([r('MaxCost'), r('maxcost', '0.10')], list).length, 0, 'named in a sentence, and set on a line of its own');
  assert.ok(/a language/.test(C.missing([r('AnswerIn')], list)[0]), 'one the ledger added says what it takes too');
});
test('each command that only changes what a model is told is a source, a skill that references it, and no code', () => {
  for (const [h, name, cover, says] of C.TOLD) {
    const u = C.SPEC.users.find(x => x.handle === h); assert.ok(u && u.under[0][0] === 'AICommands' && u.bio.split('\n')[0] === says && says.length <= 90, h);
    assert.strictEqual(fresh.length ? fresh.filter(s => (s.refs || []).includes(h)).length : 1, 1, h + ' has one skill that says what the model is told');
    assert.ok(/^far fa-[a-z-]+$/.test(cover) && name); assert.ok(!new RegExp("'" + h + "'", 'i').test(ai), h + ' is named in ai.js');
  }
  assert.ok(ai.includes('skill.about(c.id, {') && ai.includes("skill('AnswerTheWayANoteAsks'"));
});
test('the settings listed among the commands are the ones of AI Settings, by names and handles that say what they do', () => {
  for (const h of C.SETTINGS) assert.ok(C.SPEC.place.some(p => p[0] === 'AICommands' && p[1] === h) && (H.FIELD_OF.has(h.toLowerCase()) || H.AMOUNTS.includes(h.toLowerCase())), h);
  assert.deepStrictEqual(C.RENAMES.map(r => r[2]), ['Short Answer', 'Detailed Answer', 'Max Cost per Answer', 'Max Models']); assert.deepStrictEqual(C.REHANDLES.map(r => r[1]), ['ShortAnswer', 'DetailedAnswer', 'MaxCost', 'MaxModels']);
  // a fresh ledger is given the names of today
  const now = new Map([...H.CHOICES.flatMap(c => c[4]), ...H.NUMBERS, ...H.COUNTS].map(x => [x[0], x[1]])); for (const [h, was, name] of C.RENAMES) assert.strictEqual(now.get(h), name, was);
});
test('every command stands in one group of the window, and says what it does in a line', () => {
  const root = M.plains().aicommandgroups, on = root.kids.flatMap(g => g.kids.map(k => k.k)), known = [...H.COMMANDS_FIRST, ...H.COMMANDS_MORE.map(c => c.handle), 'AIReview', 'AIConsensus', H.OFF_RECORD.handle, ...C.TOLD.map(c => c[0]), C.VIDEO.handle, ...C.SETTINGS].map(h => h.toLowerCase());
  assert.strictEqual(new Set(on).size, on.length); assert.deepStrictEqual([...on].sort(), [...known].sort());
  assert.ok(root.kids.every(g => g.kids.length >= 2 && g.kids.length <= 5), 'a group is small enough to choose from on a phone');
  const about = new Map([...H.spec().users, ...C.SPEC.users, ...require('./apps/7694832').SPEC.users].map(u => [u.handle.toLowerCase(), String(u.bio).split('\n')[0]])); for (const k of on) assert.ok(about.get(k) && about.get(k).length <= 130, k + ' says too much in its first line: ' + about.get(k));
});
if (!process.exitCode) console.log('commands: ' + n + ' tests passed');
