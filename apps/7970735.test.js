// Genie Scorecard (apps/7970735.js): what became of each answer, topic by topic, and which may go out alone. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./7970735'), { wasRight, askedAgain, tally, fit, bySure } = make, { STANDS } = require('./7704294'); let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
class Say extends Error {} class Refuse extends Error {}
const ME = { id: 7 }, SKILL = { tag: 'Wifi', name: 'Wi-Fi' }, WANT = { tag: 'GetOnline', name: 'Get online' }, PARK = { tag: 'Park', name: 'Find a place to park' };
// a reading as lookBack gives one: its states are the newest first
const read = (id, states, more = {}) => ({ id, tag: 'R' + id, head: 100, time: '2026-12-28T10:00:00Z', states: [].concat(states).map(state => ({ state })), want: WANT, skill: SKILL, confidence: 90, reply: 'The code is on the fridge.', asked: 'What is the Wi-Fi?', intent: '', listing: 'Loft', said: '', cost: 0.01, space: 5, ...more });
(async () => {
  await test('an answer sent as it was written was right, one changed or set aside was not; what somebody says counts over that, and where nobody dealt with it nobody can tell', () => {
    assert.deepStrictEqual([read(1, ['sent', 'read']), read(2, ['edited', 'read']), read(3, ['dismissed', 'read']), read(4, ['auto', 'read']), read(5, 'read'), read(6, ['auto', 'read'], { said: 'good' }), read(7, ['sent', 'read'], { said: 'bad' }), read(8, ['edited', 'read'], { skill: null, reply: '' }), read(9, ['sent', 'read'], { skill: null, known: true })].map(wasRight), ['good', 'bad', 'bad', '', '', 'good', 'bad', '', 'good']);
  });
  await test('one is asked again where it was sent and the next message of that conversation is about the same', () => {
    const list = [read(1, ['sent', 'read']), read(2, 'read'), read(3, ['sent', 'read'], { want: PARK }), read(4, 'read'), read(5, ['auto', 'read'], { head: 200 }), read(6, 'read', { head: 200, want: null })];
    assert.deepStrictEqual([...askedAgain([...list].reverse())], [1], 'the second was sent by nobody, the third was about something else'); assert.strictEqual(tally(list, new Set([1])).again, 1);
  });
  await test('they are added up: what was read, what had an answer, what went out by itself, how many were looked at and right, how sure, and what it took, as far as that is known', () => {
    assert.deepStrictEqual(tally([read(1, ['sent', 'read']), read(2, ['auto', 'read'], { confidence: 80 }), read(3, ['dismissed', 'read'], { confidence: 70, cost: null }), read(4, 'read', { skill: null, reply: '', confidence: 0 })], new Set()), { read: 4, answers: 3, alone: 1, looked: 2, right: 1, again: 0, sure: 80, cost: 0.03, priced: 3 });
    assert.deepStrictEqual(tally([], new Set()), { read: 0, answers: 0, alone: 0, looked: 0, right: 0, again: 0, sure: 0, cost: 0, priced: 0 });
  });
  await test('a topic is ready once enough of its answers were looked at and nearly all of those were right, and never without a skill', () => {
    assert.deepStrictEqual([[9, 9], [10, 9], [10, 8], [30, 27], [30, 26]].map(([looked, right]) => fit({ looked, right }, true)), ['few', 'ready', 'poor', 'ready', 'poor']); assert.strictEqual(fit({ looked: 30, right: 30 }, false), 'none');
    assert.deepStrictEqual(bySure([read(1, ['sent'], { confidence: 100 }), read(2, ['dismissed'], { confidence: 91 }), read(3, 'read', { confidence: 42 }), read(4, 'read', { skill: null, reply: '', confidence: 95 })]), [{ from: 90, to: 100, answers: 2, looked: 2, right: 1 }, { from: 0, to: 49, answers: 1, looked: 0, right: 0 }]);
  });
  const TREE = [{ id: 1, tag: 'Home', name: 'Feel at home', group: true, depth: 0, by: [] }, { id: 2, tag: 'GetOnline', name: 'Get online', depth: 1, by: [{ ...SKILL, old: true, name: 'An old one' }, SKILL] }, { id: 3, tag: 'Park', name: 'Find a place to park', depth: 1, by: [], above: { tag: 'Home1', name: 'About the home' } }, { id: 4, tag: 'Trash', name: 'Take out the trash', depth: 1, by: [] }];
  const LIST = [read(12, ['auto', 'read'], { want: PARK, head: 300 }), read(11, 'read', { want: PARK, skill: null, confidence: 0, reply: '', note: 'No skill answers this' }), ...Array.from({ length: 10 }, (_, i) => read(10 - i, ['sent', 'read'], { head: 400 + i })), read(99, ['sent', 'read'], { space: 6 }), read(98, 'read', { want: null, head: 500 })];
  const world = ({ list = LIST, topics = [{ id: 3, sure: 90 }], loading, free = [], spaces = [{ id: 5, handle: 'Rentals', name: 'Rentals', runs: true }, { id: 6, handle: 'Other', name: 'Other' }] } = {}) => { const asked = []; return { asked, app: make({ pub: { Say, Refuse }, skills: { spacesOf: async () => spaces },
    q: async (sql, a) => a[0].map(id => ({ id, hashtag: 'Thread' + id })), genie: { STANDS, lookBack: async (me, o) => { asked.push(o); return list; }, wants: { page: async (me, { space }) => ({ wants: TREE, loading, space, free }) }, autoOf: async () => ({ on: false, sure: 85, topics }), readBy: async () => ({ name: 'ChatGPT', on: true }) } }) }; };
  await test('a space is added up topic by topic: what was asked first, then the rest of the list, with the skill that answers each, whether it is ready, and whether it goes out alone', async () => {
    const w = world(), r = await w.app.page(ME, { space: '@rentals', days: '90' }); assert.deepStrictEqual([w.asked, r.space, r.runs, r.days, r.need], [[{ days: 90 }], 'Rentals', true, 90, { looked: 10, right: 90 }]);
    assert.deepStrictEqual(r.topics.map(t => [t.tag, t.read, t.answers, t.skill && t.skill.name, t.fit, t.goes, t.alone]), [['GetOnline', 10, 10, 'Wi-Fi', 'ready', 0, 0], ['Park', 2, 1, 'About the home', 'few', 90, 1], ['Trash', 0, 0, null, 'none', 0, 0]], 'a group gathers topics and is none itself');
    assert.deepStrictEqual([r.all.read, r.all.right, r.other.read, r.sure.map(b => b.answers)], [13, 10, 1, [12]], 'another space\'s are not its');
    assert.deepStrictEqual((await world({ free: [{ tag: 'Trash1', name: 'Garbage days' }] }).app.page(ME)).topics.map(t => t.fit), ['ready', 'few', 'few'], 'a skill that is beside no topic is looked through for every one');
  });
  await test('a topic opens on its answers, each with its conversation, how it stood and what it said; one of no list, or that is about none of them', async () => {
    const { app } = world(), t = (await app.page(ME, { topic: 'park' })).topic; assert.deepStrictEqual([t.name, t.read, t.answers, t.more], ['Find a place to park', 2, 1, 0]);
    assert.deepStrictEqual(t.list.map(x => [x.reading, x.thread, x.reply, x.note, x.became, x.cost]), [['R12', 'Thread300', 'The code is on the fridge.', '', STANDS.name('auto'), 0.01], ['R11', 'Thread100', '', 'No skill answers this', '', 0.01]]);
    assert.deepStrictEqual((await app.page(ME, { topic: '-' })).topic.list.map(x => x.reading), ['R98']); await assert.rejects(app.page(ME, { topic: 'Nothing' }), Say); assert.deepStrictEqual((await app.page(ME, { topic: 'Trash' })).topic.list, []);
  });
  await test('what is still being read is not taken for nothing; whoever has no space has none; the number beside the tab is the share that was right', async () => {
    assert.deepStrictEqual([await world({ list: null }).app.page(ME), await world({ loading: true }).app.page(ME), await world({ spaces: [] }).app.page(ME)], [{ ok: true, ready: true, loading: true }, { ok: true, ready: true, loading: true }, { ok: true, ready: true, none: true }]);
    await assert.rejects(world().app.page(null), Refuse); await assert.rejects(world().app.page({ id: 7, viaKey: true }), Refuse);
    assert.deepStrictEqual([await world().app.count(ME), await world({ list: [read(1, 'read')] }).app.count(ME), await world({ list: null }).app.count(ME), await world().app.count({ id: 7, viaKey: true }), await world({ list: [read(1, ['sent']), read(2, ['dismissed']), read(3, ['sent'])] }).app.count(ME)], [100, null, null, null, 67]);
  });
  console.log(process.exitCode ? 'genie scorecard: some tests failed' : 'genie scorecard: ' + passed + ' tests passed');
})();
