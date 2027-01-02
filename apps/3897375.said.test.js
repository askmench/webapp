// https://mench.com/@3897375 Tasks
// A message that becomes a task (apps/3897375.said.js): what the task says of it, where it goes, and that a second press opens the first task. What Mench is, in full: https://mench.com/about
// Run: node apps/3897375.said.test.js
'use strict';
const assert = require('assert'), said = require('./3897375.said'), mench = require('../interactions'), spaces = require('../spaces'), { begins, written } = said;
const is = assert.deepStrictEqual; let passed = 0; const ok = () => passed++;

// what a message says first
is(begins('Hi Maya!\nThe shower in the main bathroom does not drain. Could you send someone today? We are out until five and would love to have it fixed when we are back.', 90), 'The shower in the main bathroom does not drain. Could you send someone today?'); ok();
is(begins('Hello,\n\nheating is off', 90), 'heating is off'); is(begins('Thanks!', 90), 'Thanks!'); is(begins('', 90), ''); ok();
is(begins('one two three four five six seven eight nine ten', 20), 'one two three four…'); is(begins('冷暖房が壊れています。直してください。', 90), '冷暖房が壊れています。直してください。'); ok();

// the whole task: the home before its words, the message as a quote, the home, the stay and the message it answers
is(written({ words: 'Hi!\nThe heating is off.\n\nIt is cold.', home: { h: 'S1a', t: 'Kitsilano 2BR' }, stay: 'S2b', message: 'S3c' }, 100),
  'Kitsilano 2BR: The heating is off. It is cold\n\n> Hi!\n> The heating is off.\n>\n> It is cold.\n\n@S1a\n@S2b\n+#S3c'); ok();
is(written({ words: 'We need towels please', title: 'Bring two bath towels', home: { h: 'S1a', t: 'Kitsilano 2BR' } }, 100), 'Kitsilano 2BR: Bring two bath towels\n\n> We need towels please\n\n@S1a'); ok();      // (what is to be done, said already, of something that is no message)
is(written({ words: 'Order more linen', message: 'Linen' }, 100), 'Order more linen\n\n+#Linen'); ok();      // (what the title says whole is not said twice)

// where it goes, and what it is made of, for a guest's message and for a member's
(async () => {
  const made = [], had = {}, asked = { entities: [{ id: 11, handle: 'Home1' }, { id: 12, handle: 'Stay1' }, { id: 13, handle: 'Guest1' }] };
  const was = { entities: mench.entities, links: mench.links, now: spaces.now, told: spaces.told };
  mench.entities = async (q, w) => asked.entities.filter(e => w.named.includes(e.handle)); mench.links = async (q, w) => (w.with && w.with.p2 ? w.with.p2.named.map(t => t.toLowerCase()).filter(t => had[t]).map(t => ({ m: t, t: had[t] })) : w.entity_type === require('../ids').INCLUDES_ANY ? [{ id: 91 }, { id: 71 }] : w.entity_out.includes(12) ? [{ id: 12 }] : []);
  spaces.now = async () => ({ byId: new Map([[71, { handle: 'Canada' }], [72, { handle: 'Usa' }]]) }); spaces.told = async () => [{ id: 71 }, { id: 72 }];
  const S = said({ q: async () => [], Say: Error, Refuse: Error, todo: async () => 5, bookings: async () => 6, opens: () => 'true', tasks: { create: async (site, me, b) => { made.push(b); return { hashtag: 'T' + made.length }; } },
    homes: { among: async (me, ids) => (ids.includes(11) ? { h: 'Home1', t: 'Yaletown Loft', at: [72, 71] } : null) }, card: async (me, tag) => (tag === 'Linen' ? { id: 1, hashtag: 'Linen', title: 'We need **more** linen', head: 'We need **more** linen', text: 'for the loft\n;@Canada', known: ['@Canada'] } : null),
    thread: async (site, me, tag) => ({ ok: true, about: [{ handle: 'Guest1' }, { handle: 'Stay1' }, { handle: 'Home1' }], items: [{ type: 'act', tag: 'A' }, { type: 'msg', tag: 'Smsg', text: 'The wifi does not work' }] }) });
  is(await S.make({}, { id: 1 }, { message: 'Smsg', thread: 'Head' }), { ok: true, hashtag: 'T1' });
  is(made[0], { text: 'Yaletown Loft: The wifi does not work\n\n@Home1\n@Stay1\n+#Smsg', space: 'Usa', private: true }); ok();
  is(await S.make({}, { id: 1 }, { message: '#Linen' }), { ok: true, hashtag: 'T2' }); is([made[1].space, made[1].text], ['Canada', 'We need **more** linen for the loft\n\n> We need **more** linen\n> for the loft\n\n+#Linen']); ok();      // (the project the message is kept to, of those its reader is in)
  had.smsg = 'T1'; is(await S.make({}, { id: 1 }, { message: 'Smsg', thread: 'Head' }), { ok: true, hashtag: 'T1', had: true }); is(made.length, 2); ok();
  is((await S.told({ id: 1 }, { ok: true, items: [{ type: 'act', tag: 'A' }, { type: 'msg', tag: 'Smsg' }, { type: 'msg', tag: 'B' }] }, 'tag')).items.map(x => x.became), [undefined, 'T1', undefined]); ok();
  is(await S.makeOf({}, { id: 1 }, { tag: 'Sother', words: 'We need towels', about: ['Home1', 'Stay1'], kept: [] }, { title: 'Bring two bath towels' }), { ok: true, hashtag: 'T3' }); is(made[2], { text: 'Yaletown Loft: Bring two bath towels\n\n> We need towels\n\n@Home1\n@Stay1\n+#Sother', space: 'Usa', private: true }); is((await S.makeOf({}, { id: 1 }, { tag: 'Smsg', words: 'x', about: [], kept: [] }, { title: 'y' })).hashtag, 'T1', 'a message that is a task already stays that one'); ok();
  await assert.rejects(S.make({}, null, {}), /Sign in/); await assert.rejects(S.make({}, { id: 1 }, { message: 'Nope' }), /not there/); await assert.rejects(S.make({}, { id: 1 }, { message: 'Nope', thread: 'Head' }), /not there/); ok();
  Object.assign(mench, { entities: was.entities, links: was.links }); Object.assign(spaces, { now: was.now, told: was.told });
  // from the task back to its message: in the conversation a connection brought in, with whoever wrote it, or its own page where that is the reader
  const back = (creator, head) => said({ q: async () => [{ hashtag: 'Smsg', creator, handle: 'Nadine', head }], opens: () => 'true', loops: async () => 9, todo: async () => 5, conns: async () => [{ id: 50, kin: [51] }] }).from({ id: 1 }, { id: 8, text: 'Fix it\n+#Smsg' }).then(t => t.from);
  is([await back(51, 'Head'), await back(50, null), await back(2, null), await back(1, null)], [{ chat: 'in:Head' }, { chat: 'in:Smsg' }, { chat: 'Nadine' }, { at: 'Smsg' }]); is((await said({}).from({ id: 1 }, { id: 8, text: 'Fix it\n#Step' })).from, undefined); ok();
  console.log('a message that becomes a task: ' + passed + ' checks passed');
})().catch(e => { console.error(e); process.exit(1); });
