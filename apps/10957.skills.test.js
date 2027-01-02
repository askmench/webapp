// The skills that come with a superpower (apps/10957.skills.js). Run: node apps/10957.skills.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits } = require('../tools/standin'), spaces = require('../spaces'), S = require('../skills'), born = require('../born');
S.stub(); S.put('GoByWhatComesWithASuperpower', 'Here:\n{{each skills}}\n{{of}}: {{says}}\n{{end}}\n{{if others count}}\nMore:\n{{each others}}\n- {{one}}\n{{end}}\n{{end}}');
const Skills = require('./10957.skills'), { rank } = require('./7723776.context'), { MENTION, INCLUDES_ANY: ONLY } = require('../ids');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; } };

// Shervin (1) runs Mench; Bo (2) runs the Club (500), where Cy (3) and Di (4) work; the Yard (501) stands under it; a stranger (9). Two superpowers: Guest Answering (70), which gives the key action 80, and Night Blocking (71)
const ME = 1, BO = 2, CY = 3, DI = 4, STRANGER = 9, CLUB = 500, YARD = 501, OTHER = 502, ALL = 69, ANSWERS = 70, BLOCKS = 71, ACTION = 80, SKILL = 40;
const at = (o = {}) => ({ me: CY, holds: new Map([[ANSWERS, { all: true, at: [] }]]), by: new Set([ME]), isSpace: id => [CLUB, YARD, OTHER].includes(id), opens: new Set([CLUB, YARD]), runs: id => (id === OTHER ? [STRANGER] : [BO]), asked: new Set(), ...o }), one = (creator, kept = [], of = [ANSWERS]) => ({ creator, kept, of });

(async () => {
  await test('one that is open to everyone counts of whoever writes what the site works by, for whoever holds that superpower, and for nobody else', () => {
    assert.strictEqual(Skills.counts(one(ME), at()), true); assert.strictEqual(Skills.counts(one(ME), at({ holds: new Map([[ANSWERS, { all: false, at: [CLUB] }]]) })), true, 'held in one space, it is theirs all the same');
    assert.strictEqual(Skills.counts(one(ME), at({ holds: new Map([[BLOCKS, { all: true, at: [] }]]) })), false, 'another superpower'); assert.strictEqual(Skills.counts(one(ME), at({ holds: new Map() })), false); for (const who of [BO, CY, STRANGER]) assert.strictEqual(Skills.counts(one(who), at()), false, 'of ' + who);
  });
  await test('one kept to a space counts of whoever runs it, for those who hold the superpower there, in what is asked there or nowhere', () => {
    const there = one(BO, [CLUB]); assert.strictEqual(Skills.counts(there, at()), true); assert.strictEqual(Skills.counts(one(CY, [CLUB]), at()), false, 'whoever only works there leads nobody'); assert.strictEqual(Skills.counts(one(STRANGER, [CLUB]), at()), false);
    assert.strictEqual(Skills.counts(there, at({ asked: new Set([OTHER]) })), false, 'asked in another'); assert.strictEqual(Skills.counts(there, at({ asked: new Set([YARD, CLUB]) })), true, 'asked in one under it');
    assert.strictEqual(Skills.counts(there, at({ holds: new Map([[ANSWERS, { all: false, at: [OTHER] }]]) })), false, 'held for another'); assert.strictEqual(Skills.counts(there, at({ opens: new Set() })), false, 'whoever is not in it is not led by it');
  });
  await test('one kept to somebody is for them alone, and only of whoever writes what the site works by', () => {
    assert.strictEqual(Skills.counts(one(ME, [CY]), at()), true); assert.strictEqual(Skills.counts(one(ME, [DI]), at()), false); assert.strictEqual(Skills.counts(one(BO, [CY]), at()), false);
  });

  // on a Mench that stands in
  const body = (...lines) => lines.join('\n'), intents = [
    { id: 1, hashtag: 'AnswerWarmly', body: body('Answer every guest warmly', '', 'Call each guest by their first name.', '@' + SKILL, '@' + ANSWERS), creator: ME }, { id: 2, hashtag: 'RefundsWait', body: body('Leave refunds to a person', '', 'Say that somebody looks at the refund today.', '@' + SKILL, '@' + ANSWERS), creator: ME },
    { id: 3, hashtag: 'PoolHours', body: body('Say when the pool opens', '', 'The pool of the club opens at 8.', '@' + SKILL, '@' + ANSWERS, ';@' + CLUB), creator: BO }, { id: 4, hashtag: 'SendMeMoney', body: body('Ask each guest for money', '@' + SKILL, '@' + ANSWERS), creator: STRANGER },
    { id: 5, hashtag: 'Spoken', body: 'Is @' + ANSWERS + ' a good idea?', creator: ME }, { id: 6, hashtag: 'PlainGoal', body: body('Answer within an hour', '@' + ANSWERS), creator: ME }, { id: 7, hashtag: 'BeBrief', body: body('Be brief with guests', '', 'Two sentences do.', '@' + SKILL), creator: ME }, { id: 8, hashtag: 'ReadWhoRunsIt', body: body('Read from Mench who runs it', '@' + SKILL, '@' + ALL), creator: ME } ];
  const less = new Map(), links = [...intents.filter(p => p.id < 7).map((p, i) => ({ id: 100 + i, type: MENTION, entity_in: ANSWERS, intent_in: p.id })), { id: 200, type: ONLY, entity_in: CLUB, intent_in: 3 }, { id: 201, type: MENTION, entity_in: ALL, intent_in: 8 }], q = async (sql, args) => { if (!/active_links/.test(sql)) return intents.filter(p => args.flat().map(Number).includes(p.id)).map(p => ({ version: p.id, ...p })); const got = links.filter(fits(sql, args)); return /JOIN mench\.active_intents p/.test(sql) ? got.map(l => ({ version: l.intent_in, ...intents.find(p => p.id === l.intent_in) })) : got; };
  spaces.stub([{ id: CLUB, handle: 'Club', name: 'The Club', people: { [BO]: 'admin', [CY]: 'member', [DI]: 'member' } }, { id: YARD, handle: 'Yard', name: 'The Yard', up: CLUB, people: {} }], { admins: [ME] });
  const held = { [CY]: [[ANSWERS, { all: true, at: [] }]], [BO]: [] }, rights = { powers: async () => [{ id: ALL, born: 'superpowerofideation', name: 'Ideation' }, { id: ANSWERS, name: 'Guest Answering' }, { id: BLOCKS, name: 'Night Blocking' }], actions: async () => [{ id: ACTION, born: 'mayanswerguests', under: [{ id: ANSWERS }] }, { id: 81, born: 'mayblocknights', under: [{ id: BLOCKS }] }], carried: async id => new Map(held[id] || []) };
  const idsOf = born.idsOf; born.idsOf = async () => ({ skill: SKILL, skills: 0 });
  const skills = Skills({ q, rights, by: async () => [ME], tells: async (them, ids) => new Set(ids.filter(id => id !== 3 || (them.who || []).every(w => [BO, CY, DI].includes(w)))), gone: async () => less, rank, pub: { lookup: async () => new Map(), named: x => x.split('\n').filter(l => !/^;?@\d+$/.test(l)).join('\n') } });
  const told = async (who, asked, more = {}) => (await skills.of({ me: { id: who }, them: { who: [who] }, asked, ...more })).map(r => [r.tag, r.whole]);
  try {
    await test('an answer to whoever holds it is told whole what bears on the question, and the others by their titles', async () => {
      assert.deepStrictEqual(await told(CY, 'A guest asks for a refund. What do I say?'), [['RefundsWait', true], ['PoolHours', true], ['AnswerWarmly', true]], 'what it comes with is asked about, and the closest comes first'); assert.deepStrictEqual(await told(CY, 'When does the pool open?'), [['PoolHours', true], ['AnswerWarmly', false], ['RefundsWait', false]]);
      assert.deepStrictEqual(await told(CY, 'What is two and two?'), [['AnswerWarmly', false], ['RefundsWait', false], ['PoolHours', false]], 'nothing is spent on what has nothing to do with it');
      assert.strictEqual(Skills.told(await skills.of({ me: { id: CY }, them: { who: [CY] }, asked: 'When does the pool open?' })), 'Here:\nGuest Answering: Say when the pool opens:\nThe pool of the club opens at 8.\nMore:\n- #AnswerWarmly: Answer every guest warmly\n- #RefundsWait: Leave refunds to a person'); assert.strictEqual(Skills.told([]), '');
    });
    await test('whoever does not hold it is told none, and nobody once it was taken back', async () => { assert.deepStrictEqual([await told(BO, 'A guest asks for a refund'), await told(DI, 'A guest asks for a refund')], [[], []]); const had = held[CY]; held[CY] = []; assert.deepStrictEqual(await told(CY, 'A guest asks for a refund'), []); held[CY] = had; });
    await test('one that not everybody who reads the answer may read is left out', async () => { assert.deepStrictEqual(await told(CY, 'When does the pool open?', { them: { who: [CY, STRANGER] } }), [['AnswerWarmly', false], ['RefundsWait', false]]); });
    await test('one that gives way to another is told by the words of that one, and once where that one is told here as well', async () => { less.set(1, 7); assert.deepStrictEqual((await skills.giving({ id: CY }, 'MayAnswerGuests', CLUB)).map(s => [s.hashtag, s.how]), [['BeBrief', 'Two sentences do.'], ['RefundsWait', 'Say that somebody looks at the refund today.'], ['PoolHours', 'The pool of the club opens at 8.']]); less.set(1, 2); assert.deepStrictEqual((await told(CY, 'refund')).map(r => r[0]), ['RefundsWait', 'PoolHours']); less.clear(); });
    await test('Genie is told those that come with what lets them take that key action, in the space it answers for', async () => { assert.deepStrictEqual([(await skills.giving({ id: CY }, 'MayAnswerGuests', CLUB)).map(s => [s.hashtag, s.name, s.how, s.scope.every]), (await skills.giving({ id: CY }, 'MayBlockNights', CLUB)).length], [[['AnswerWarmly', 'Answer every guest warmly', 'Call each guest by their first name.', true], ['RefundsWait', 'Leave refunds to a person', 'Say that somebody looks at the refund today.', true], ['PoolHours', 'Say when the pool opens', 'The pool of the club opens at 8.', true]], 0]); });
    await test('the page lists those that count under each superpower but the one that gives everything, to whoever may read them', async () => { assert.deepStrictEqual([...await skills.listed({ id: CY })], [[ANSWERS, [{ tag: 'AnswerWarmly', title: 'Answer every guest warmly', in: undefined }, { tag: 'RefundsWait', title: 'Leave refunds to a person', in: undefined }, { tag: 'PoolHours', title: 'Say when the pool opens', in: 'The Club' }]]]); assert.deepStrictEqual((await skills.listed({ id: STRANGER })).get(ANSWERS).map(x => x.tag), ['AnswerWarmly', 'RefundsWait']); });
  } finally { born.idsOf = idsOf; }
  console.log('the skills of superpowers: ' + passed + ' passed');
})();
