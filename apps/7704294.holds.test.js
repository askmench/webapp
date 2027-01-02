// A draft of Genie AI is held against what the team answered (apps/7704294.holds.js). Run: node --test apps/7704294.holds.test.js
// What Mench is, in full: https://mench.com/about
const test = require('node:test'), assert = require('node:assert'), is = assert.deepStrictEqual;
const make = require('./7704294.holds'), { readHeld, open } = make, { answeredWith, byPeople } = require('./7704294.learns'), { wasRight, tally } = require('./7970735'), mench = require('../interactions');
require('../skills').stub();                                   // what a model is told is on Mench: here it stands in as the bare list of what it holds
const ME = { id: 1, handle: 'Ana' }, SITE = { id: 1 }, SPACE = { id: 500, handle: 'Superhost', name: 'Superhost' }, NOW = 1767000000000, sec = NOW / 1000;
const reading = (id, more = {}) => ({ id, tag: 'R' + id, head: 900 + id, message: id, asked: 'Question ' + id, reply: 'Draft ' + id, said: '', held: '', states: [{ state: 'read' }], by: { handle: 'GPT6' }, ...more });

test('what the model said of each draft is read by its number, and one it leaves out cannot be told', () => {
  is([...readHeld('```json\n{"drafts": [{"number": 2, "would": "No", "why": "They were told @1 pm,\\nnot 2."}, {"number": 1, "would": "yes", "why": "The same."}, {"number": 4, "would": "perhaps"}]}\n```', 4)], [[1, { is: 'good', why: '' }], [2, { is: 'bad', why: 'They were told 1 pm, not 2.' }], [3, { is: 'none', why: '' }], [4, { is: 'none', why: '' }]]);
  is([readHeld('no', 2), readHeld('{"would": "yes"}', 1)], [null, null]);
});
test('a draft waits to be held until somebody says something of it: not one that was sent as it was, set aside, judged, or that holds no answer', () => {
  is(open([reading(1), reading(2, { states: [{ state: 'edited' }] }), reading(3, { states: [{ state: 'sent' }] }), reading(4, { states: [{ state: 'dismissed' }] }), reading(5, { said: 'bad' }), reading(6, { held: 'none' }), reading(7, { reply: '' }), reading(8, { states: [{ state: 'auto' }] })]).map(x => x.id), [1, 2]);
});
test('an answer is right by what a person says, then by what was sent, then by what it was held to be', () => {
  const r = (state, more) => wasRight(reading(1, { states: [{ state }], ...more })); is([r('read', {}), r('read', { held: 'good' }), r('read', { held: 'bad' }), r('read', { held: 'none' }), r('edited', {}), r('edited', { held: 'good' }), r('sent', { held: 'bad' }), r('dismissed', { held: '' }), r('read', { held: 'good', said: 'bad' })], ['', 'good', 'bad', '', 'bad', 'good', 'good', 'bad', 'bad']);
  const t = tally([reading(1, { confidence: 80, cost: null, held: 'good' }), reading(2, { confidence: 90, cost: null, held: 'bad' }), reading(3, { confidence: 90, cost: null, held: 'none' })], new Set()); is([t.answers, t.looked, t.right], [3, 2, 1]);
});
test('drafts the team answered without are held some at a time, each once, as the model that says it', async () => {
  const wrote = [], asked = [], was = { intents: mench.intents, write: mench.write }; mench.intents = async (q, w) => w.id.map(id => ({ id, hashtag: 'T' + id })); mench.write = async (q, site, by, type, c) => { wrote.push([by, c.entity_out, c.intent_in, c.value]); return 1; };
  try {
    const msg = (no, way, at, text, by) => ({ type: 'msg', no, way, sec: at, text, by }), ANA = { handle: 'Ana', name: 'Ana' }, answered = new Map([[1, 'Until 11 it is free.'], [2, 'We can do 1 pm for $40.'], [3, 'We call you.']]);
    const list = [...[1, 2, 3].map(id => reading(id)), reading(4), reading(5), reading(6, { said: 'good' })];      // 4: nobody answered yet. 5: answered a minute ago. 6: judged already
    const inbox = { thread: async (s, me, tag) => { const id = Number(tag.slice(1)) - 900; return { ok: true, items: [msg(id, 'in', sec - 9000, 'Question ' + id), ...(answered.has(id) ? [msg(100 + id, 'out', sec - 8000, answered.get(id), ANA)] : id === 5 ? [msg(105, 'out', sec - 60, 'One moment', ANA)] : [])] }; } };
    const ai = { feature: async (s, me, born, o) => { asked.push([born, o.light, o.limits, o.text]); const words = o.reshape(JSON.stringify({ drafts: [{ number: 1, would: 'unknown', why: 'They only call.' }, { number: 2, would: 'no', why: 'It costs $40.' }, { number: 3, would: 'yes', why: '' }] })); asked.push([o.title(), words, o.more()]); return { by: { id: 77 } }; } };
    const H = make({ q: async () => [], inbox, ai, genie: { feature: 'GenieGuestReplies', entities: async () => ({ good: 19, bad: 20, unheld: 25 }) }, answered: answeredWith, people: byPeople, now: () => NOW });
    const S = require('../skills'), has = S.say.has; S.say.has = k => k !== 'HoldADraftAgainstWhatWasSent' && has(k); is([await H.hold(SITE, ME, SPACE, list), asked.length], [0, 0], 'none is held before whoever runs Mench said yes to how'); S.say.has = has;
    is(await H.hold(SITE, ME, SPACE, list), 3); is(asked[0].slice(0, 3), ['GenieGuestReplies', true, [';@Superhost']]); assert.match(asked[0][3], /drafts: number = 1; asked = Question 3; draft = Draft 3; answered = We call you\.;/);
    is(asked[1], ['3 drafts held against what was sent', '1. That cannot be told. They only call.\n2. It would not have done. It costs $40.\n3. It would have done.', ['#R3', '#R2', '#R1']]);
    is(wrote, [[77, 25, 3, 'They only call.'], [77, 20, 2, 'It costs $40.'], [77, 19, 1, undefined]]); is(list.slice(0, 5).map(x => x.held), ['good', 'bad', 'none', '', '']);
    is(await H.hold(SITE, ME, SPACE, list), 0); is(asked.length, 2, 'what was held is not asked about again');
  } finally { Object.assign(mench, was); }
});
