// Genie AI answers everything a guest asks for in one message (apps/7704294.asks.js). Run: node --test apps/7704294.asks.test.js
// What Mench is, in full: https://mench.com/about
const test = require('node:test'), assert = require('node:assert');
const Asks = require('./7704294.asks'), { readAnswer, settled, sends, catalogue, factsText, SURE } = require('./7704294'), { treeOf, answering } = require('./7704294.wants');
require('../skills').stub();                                   // what a model is told is on Mench: each instruction stands in as the bare list of what it holds
const EVERY = { every: true, ids: [], off: 0 }, TREE = treeOf([{ id: 1, tag: 'Arrive', name: 'Arrive' }, { id: 2, tag: 'ComeEarly', name: 'Come early' }, { id: 3, tag: 'Park', name: 'Park a car' }, { id: 4, tag: 'Pay', name: 'Pay' }], [{ up: 1, id: 2 }]);
const skill = (id, name, wants, how = '') => ({ id, version: id, hashtag: 'S' + id, name, when: '', how, scope: EVERY, wants }), EARLY = skill(80, 'Early check-in', [2], 'Two hours early is free.'), PARK = skill(81, 'Parking', [3], 'Stall 12 in the garage.'), PAY = skill(82, 'Payment', [4], 'By card.'), FREE = skill(83, 'Bags before check-in', [], 'Bags can wait in the lobby before an early check-in.');
const ALL = [PAY, PARK, FREE, EARLY], ANSWERS = answering(TREE, ALL, null), json = JSON.stringify;

test('each thing a guest asks for is found by itself, with the want that says it and the facts an answer needs', () => {
  const f = Asks.found('```json\n' + json({ asks: [{ says: 'They want to come at 11.', want: '1.1' }, { says: 'They ask where to park.', want: '2.' }, { says: 'They bring a drone.', want: '9' }, { says: '', want: '' }], facts: ['check-in time', 'Parking', 'Made up'] }) + '\n```', TREE, ['Check-in time', 'Parking', 'Wi-Fi']);
  assert.deepStrictEqual([f.asks.map(a => [a.says, a.want && a.want.tag]), f.facts], [[['They want to come at 11.', 'ComeEarly'], ['They ask where to park.', 'Park'], ['They bring a drone.', null]], ['Check-in time', 'Parking']]);
  assert.strictEqual(Asks.said(f), '1. They want to come at 11.\n2. They ask where to park.\n3. They bring a drone.');
  // a message that asks for nothing is found to ask for nothing; what cannot be read is no finding
  assert.deepStrictEqual(Asks.found('{"asks": [], "facts": []}', TREE), { asks: [], facts: [] }); for (const raw of ['', 'They want to park', '{"asks": "park"}', '[]']) assert.strictEqual(Asks.found(raw, TREE), null, raw);
  assert.strictEqual(Asks.found(json({ asks: Array.from({ length: 30 }, (_, i) => ({ says: 'Thing ' + i })) }), TREE).asks.length, Asks.MOST.asks);
});
test('the first question names what is known and tells none of it', () => {
  const { system, text } = Asks.asking({ space: 'Superhost', turns: [{ guest: true, words: 'Hi' }], asked: 'Can we come at 11?', wants: TREE.map(w => ({ number: w.n, name: w.name, says: '' })), known: ['Check-in time', 'Key Code'] });
  assert.match(system, /space = Superhost/); assert.match(text, /asked = Can we come at 11\?/); assert.match(text, /known = Check-in time\nKey Code/); assert.match(text, /wants: number = 1\.1; name = Come early;/); assert.match(text, /turns: guest = true; words = Hi;/);
});
test('the answer is told the skills that answer what was asked, and the nearest of the others', () => {
  const f = { asks: [{ says: 'They want to come early.', want: TREE.find(w => w.tag === 'ComeEarly') }] };
  assert.deepStrictEqual(Asks.chosen(ALL, f.asks, ANSWERS, 'Can we drop our bags and check-in early?').map(s => s.id), [80, 83], 'the one for it, and the one about bags; nothing of parking or paying');
  assert.deepStrictEqual(Asks.chosen(ALL, [], ANSWERS, 'Thank you!'), []);
});
test('the facts that are needed are told first, in the room there is', () => {
  const place = { t: 'Suite 201', facts: [['Description', 'x'.repeat(900)], ['Parking', 'Stall 12'], ['Wi-Fi', 'Suite201']] }, of = more => factsText({ listing: place, stay: { booked: true, phase: 'near', facts: [['Guest', 'Ana']] } }, more);
  const t = of({ first: ['Parking'], room: 60 }); assert.ok(t.includes('Parking: Stall 12') && t.includes('Guest: Ana') && t.includes('Wi-Fi: Suite201') && !t.includes('Description')); assert.ok(of({ first: ['Description'], room: 920 }).includes('Description: xxx') && !of({ first: ['Description'], room: 920 }).includes('Wi-Fi'));
});
const ASKED = [{ says: 'They want to come at 11.', want: TREE[1] }, { says: 'They ask where to park.', want: TREE[2] }], byNumber = new Map([[1, EARLY], [2, PARK]]), read = (o, asked = ASKED) => settled(readAnswer(json(o), byNumber, asked), TREE, ANSWERS);
test('one answer names the skill of each thing it answers, and is as sure as the least sure of them', () => {
  const r = read({ asks: [{ number: 1, says: 'in other words', skill: 1, confidence: 95 }, { number: 2, skill: 2, confidence: 80 }], reply: 'You can come at 2 pm. You park in stall 12.', person: '', task: '', facts: ['Parking'] });
  assert.deepStrictEqual([r.intent, r.want.tag, r.skill.id, r.confidence, r.person, r.task], ['They want to come at 11.', 'ComeEarly', 80, 80, '', undefined]); assert.deepStrictEqual(r.asks.map(a => [a.says, a.want.tag, a.skill.id, a.confidence]), [['They want to come at 11.', 'ComeEarly', 80, 95], ['They ask where to park.', 'Park', 81, 80]]);
});
test('one thing that is asked for is read as it always was', () => {
  const r = read({ asks: [{ number: 1, skill: 1, confidence: 95 }], reply: 'Come at 2 pm.', person: '' }, ASKED.slice(0, 1)); assert.strictEqual(r.asks, undefined); assert.deepStrictEqual([r.intent, r.want.tag, r.skill.id, r.confidence], ['They want to come at 11.', 'ComeEarly', 80, 95]);
});
test('what the answer says nothing of is left open, and said to a person', () => {
  const r = read({ asks: [{ number: 1, skill: 1, confidence: 95 }], reply: 'Come at 2 pm.', person: '' }); assert.deepStrictEqual([r.confidence, r.asks[1].skill, r.asks[1].confidence], [0, null, 0]); assert.match(r.person, /^The answer says nothing of this: They ask where to park\./);
  // and so is one it found itself, beside those that were found before
  const more = read({ asks: [{ number: 1, skill: 1, confidence: 95 }, { number: 2, skill: 2, confidence: 90 }, { number: 0, says: 'They bring a dog.', skill: 0, confidence: 0 }], reply: 'Come at 2 pm, stall 12. We come back to you on the dog.', person: 'May they bring a dog?' });
  assert.deepStrictEqual([more.asks.length, more.asks[2], more.confidence, more.person], [3, { says: 'They bring a dog.', want: null, skill: null, confidence: 0 }, 0, 'May they bring a dog?']);
});
test('a skill for something else makes the whole answer one to check', () => {
  const r = read({ asks: [{ number: 1, skill: 2, confidence: 95 }, { number: 2, skill: 2, confidence: 95 }], reply: 'Stall 12.', person: '' }); assert.strictEqual(r.confidence, SURE.least - 1); assert.match(r.person, /^This was answered from a skill that is for something else/);
});
test('it goes out by itself only where everything the guest wants was let out, and nobody has to do anything', () => {
  const r = { reply: 'x', person: '', confidence: 90, want: { id: 2 }, asks: [{ want: { id: 2 } }, { want: { id: 3 } }] }, auto = (...topics) => ({ on: false, sure: 85, topics: topics.map(([id, sure]) => ({ id, sure })) });
  assert.deepStrictEqual([sends(r, auto([2, 80])), sends(r, auto([2, 80], [3, 80])), sends(r, auto([2, 80], [3, 95])), sends(r, { ...auto([2, 95]), on: true }), sends({ ...r, asks: [...r.asks, { want: null }] }, auto([2, 80], [3, 80]))], [false, true, false, true, false]);
  assert.strictEqual(sends({ ...r, task: 'Bring two bath towels' }, auto([2, 80], [3, 80])), false); assert.strictEqual(sends({ reply: 'x', person: '', task: 'Bring towels', confidence: 99 }, { on: true, sure: 60 }), false);
});
test('a catalogue of a few skills numbers them from one', () => { const c = catalogue([EARLY, FREE], 0); assert.deepStrictEqual([...c.byNumber].map(([n, s]) => n + ' ' + s.id), ['1 80', '2 83']); });
