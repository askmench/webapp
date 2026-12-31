// Tests for apps/3541686.assistant.js: the assistant of a number, by text and on calls. Run: node apps/3541686.assistant.test.js
// The conversation is held in memory, Twilio and the AI model are stood in for, and time moves only when a test runs the timers.
'use strict';
const assert = require('assert'), test = require('node:test');
require('../spaces').stub([{ id: 77, handle: 'AtlasStays', people: { 1: 'admin', 2: 'admin', 3: 'member' } }]); require('../zones').stub({ site: 'America/Vancouver' });
const Assistant = require('./3541686.assistant');
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
require('../skills').put('KnowWhatLetsSomebodyIn', 'lets somebody in: code/codes, wifi, lock box*');
const OUR = '+16045550100', THEM = '+16475550111', PHONE = '+16045550142', TOKEN = 'c'.repeat(48), NOW = Date.parse('2026-12-28T20:00:00Z');
const NAMES = { 77: 'Atlas Stays', 78: 'The Site', 4242: 'claude-x', 900: 'Front Desk', 500: 'Genie AI', 2: 'Mate' }, HANDLES = { 4242: 'ClaudeX', 500: 'GenieAI', 501: 'AssistantSteppedBack', 1: 'Shervin', 2: 'Mate' };
require('../born').idsOf = async (q, list) => Object.fromEntries(list.filter(h => h === 'AssistantSteppedBack').map(h => [h.toLowerCase(), 501]));

function world({ serves = [77], line = { sms: 1, voice: 1, voiceTo: PHONE, ai: 1, agent: 500 }, stays = [], says = ['{"reply":"Yes."}'], perm = 'write', held = false, turn = { since: 0, person: 0 }, slow = 0 } = {}) {
  let clock = NOW, no = 0; const w = { items: [], sent: [], wrote: [], asked: [], told: [], logs: [], timers: [], followed: [], facts: [] };
  const add = (way, text, more = {}) => w.items.push({ type: 'msg', no: ++no, way, text, via: 'Text', time: new Date(clock).toISOString(), ...more }); w.add = add;
  const pms = { engine: { ids: async () => ({ kind: new Map([['PMSTexts', 601]]) }) }, reach: async id => (id === 11 ? { conn: { id: 11, creator: 1, company: serves[0], spaces: serves }, own: { id: 5 } } : null), permOf: async () => perm, clientFor: async () => ({ send: async x => { w.sent.push(x); return { sid: 'SM' + w.sent.length }; } }) };
  const inbox = { forget() {}, found: async () => ({ row: {}, intent: { hashtag: 'Shead' } }), thread: async () => ({ items: w.items.slice() }), turnOf: async () => turn };
  const ai = { modelsAmong: async ids => ids.filter(id => id === 4242).map(id => ({ id })), featureBy: async () => ({ name: 'Claude', handle: 'Claude' }),
    agents: { offered: async () => [{ id: 900, handle: 'FrontDesk', name: 'Front Desk', about: 'x', model: 'Claude', told: 1, skills: 1 }], mine: async () => [{ id: 900, handle: 'FrontDesk', name: 'Front Desk', about: 'Answers about check-in.' }], toldOutside: async (me, a) => ({ skills: a ? [{ words: 'Dogs are welcome.' }, { words: 'The door code is on the fridge.' }] : [], space: [{ words: 'Homes by the sea.' }] }) },
    converse: async (site, me, x) => { w.asked.push(x); if (slow) await new Promise(r => { w.release = r; }); const text = says.length > 1 ? says.shift() : says[0]; return text === null ? { error: 'no key' } : { text, by: { id: 4242, handle: 'ClaudeX' }, model: 'claude-x', app: { handle: 'Claude', name: 'Claude' }, lines: ['@Shervin asked'] }; } };
  const portfolio = { genieTells: async () => [{ key: 'CheckInDate', name: 'Check-in Date' }, { key: 'CheckOutDate', name: 'Check-out Date' }], staysBy: async (me, at) => { w.lookedFor = at; return typeof stays === 'function' ? stays(at) : stays; }, genieFacts: async (me, x) => { w.facts.push(x); return { today: '2026-12-28', listing: { id: 9, h: 'L1', t: 'Sea View', live: true, facts: [] }, stay: x.reservation ? { id: 8, h: x.reservation, facts: [['Door Code', '4321']] } : null }; } };
  const genie = { entities: async () => ({ app: 500 }), place: async (me, space) => (space === 77 ? { id: 77, conns: new Set([21]), listings: [{ id: 9 }], runners: new Set([1]) } : null), tellsFor: async () => [], factsFor: async (me, p, f) => 'Home: Sea View ' + (f.stay ? f.stay.facts.map(x => x.join(': ')).join(', ') : ''),
    skillsFor: async (me, p, facts, asked, { may }) => { const all = ['Check-in is at 3 pm.', 'The wifi password is sun123.'].filter(may); return { text: all.join(' / '), kept: 2 - all.length }; } };
  const q = async (sql, args) => /u\.handle = ANY/.test(sql) ? args[0].map(h => ({ id: Number(Object.keys(HANDLES).find(k => HANDLES[k] === h)) || 43, handle: h })) : /FROM mench\.active_entities u WHERE u\.id/.test(sql) ? [].concat(args[0]).map(id => ({ id, handle: HANDLES[id] || 'E' + id, name: NAMES[id] || '', cover: '' })) : [];
  const later = (fn, ms) => { const t = { fn, ms, off: false }; w.timers.push(t); return t; };
  const writeTwilio = async (conn, our, their, { said = [] }) => { for (const m of said) { w.wrote.push(m); add(m.side === 'in' ? 'in' : m.side === 'note' ? 'note' : 'out', m.words, { via: m.how, by: m.by ? { handle: HANDLES[m.by.entity] || 'E' } : null, handed: (m.lines || []).includes('@AssistantSteppedBack') || undefined }); } return { intents: said.length, interactions: 3 }; };
  w.a = Assistant({ q, pms, inbox, ai, pub: { Say: Error }, log: l => w.logs.push(l), now: () => clock, later, cancel: t => { t.off = true; }, sleep: ms => new Promise(r => { const t = setTimeout(() => r(null), slow ? 1 : ms); if (!slow) t.unref(); }), tell: async (id, x) => { w.told.push([id, x]); }, homes: () => ({ portfolio, genie, skills: { forSpace: async () => [1, 2, 3] }, page: async tag => '/messages/' + tag }),
    keptOf: async () => ({ n: { [OUR]: line } }), lineOf: (st, n) => st.n[n] || {}, headOf: async () => ({ id: 1, tag: 'Shead' }), wiresOf: async () => ({ our: OUR, their: THEM }), wiredOf: () => 'twilio', threadKind: () => 'PMSTexts', writeTwilio, writeChat: async () => null, textOut: async (client, conn, x) => { w.followed.push([conn, x.from, x.to]); return client.send(x); }, memberBy: async () => null, heldBack: async () => held,
    hookAt: (t, part) => 'https://mench.com/api/msg/hook/' + t + '/' + part, realPhone: p => /^\+1\d{10}$/.test(p), holding: async () => [11] });
  w.run = async () => { for (let quiet = 0; quiet < 3;) { if (!w.timers.length) { quiet++; await new Promise(r => setTimeout(r, 3)); continue; } quiet = 0; const t = w.timers.shift(); if (!t.off) { await t.fn(); await new Promise(r => setTimeout(r, 3)); } } };
  w.at = { connId: 11, driver: 'twilio', our: OUR, their: THEM, id: OUR + '|' + THEM };
  w.text = async words => { add('in', words, { who: THEM }); w.a.soon(w.at); await w.run(); };
  return w;
}
const ANA = { h: 'S1', guest: 'Ana Lopez', code: 'HMABC12345', said: false, by: 'phone', in: '2026-12-27', out: '2026-12-30', booked: true, phase: 'during', listing: { h: 'L1', t: 'Sea View', live: true } };
const bookings = at => [{ ...ANA, said: at.codes.includes('HMABC12345') }];

test('a text is answered by Genie AI once, and the first answer says what it is', async () => {
  const w = world({ says: ['{"reply":"Check-in is at 3 pm.","person":"","danger":false}', 'You are welcome!'] }); await w.text('When is check-in?');
  assert.deepStrictEqual(w.sent, [{ from: OUR, to: THEM, body: 'This is the automated assistant of Atlas Stays. Check-in is at 3 pm.' }]); assert.strictEqual(w.asked[0].feature, 'GenieGuestReplies', 'asked as Genie AI, of whoever does that for its member');
  assert.deepStrictEqual([w.wrote[0].side, w.wrote[0].by.entity, w.wrote[0].id, w.wrote[0].how], ['out', 4242, 'SM1', 'Text']); assert.deepStrictEqual(w.followed[0], [11, OUR, THEM], 'and it is followed until it arrives');
  await w.text('Thanks!'); assert.strictEqual(w.sent[1].body, 'You are welcome!', 'said once');
  assert.ok(w.asked[1].text.includes('words = When is check-in?') && w.asked[1].text.includes('Check-in is at 3 pm.'), 'with what was said before');
});
test('whoever is not known is told no skill that says how to get in; by their number, their home and days; by their code, all of it', async () => {
  const w = world({ stays: bookings }); await w.text('Hi'); const first = w.asked[0].system;
  assert.ok(first.includes('known = true') && first.includes('home = Sea View; in = 2026-12-27; out = 2026-12-30') && first.includes('facts = Home: Sea View Check-in Date: 2026-12-27, Check-out Date: 2026-12-30')); assert.ok(!first.includes('4321') && !first.includes('sun123') && first.includes('withheld = 1'), first);
  assert.deepStrictEqual(w.facts, [{ listing: 'L1', tells: [] }], 'the home by what anybody may know: the stay itself is not even read');
  await w.text('My code is HMABC12345'); const then = w.asked[1].system;
  assert.ok(then.includes('proved = true') && then.includes('4321') && then.includes('sun123') && !then.includes('withheld')); assert.deepStrictEqual(w.facts[1], { reservation: 'S1', tells: [] }); assert.deepStrictEqual([...w.lookedFor.conns], [21], 'among the bookings of its own space alone');
  const nobody = world(); await nobody.text('Where is my booking?'); assert.ok(nobody.asked[0].system.includes('stranger = true') && !nobody.asked[0].system.includes('sun123')); assert.strictEqual(nobody.facts.length, 0);
});
test('a connection the site sends through as well: its number answers for the space that has homes, unless its member chose another', async () => {
  const w = world({ serves: [78, 77], stays: bookings }); await w.text('Hi'); assert.ok(w.sent[0].body.startsWith('This is the automated assistant of Atlas Stays.')); assert.ok(w.asked[0].system.includes('home = Sea View'), 'and knows its guests');
  const chosen = world({ serves: [78, 77], stays: bookings, line: { sms: 1, ai: 1, agent: 500, space: 78 } }); await chosen.text('Hi'); assert.ok(chosen.sent[0].body.startsWith('This is the automated assistant of The Site.')); assert.ok(!chosen.asked[0].system.includes('Sea View'), 'and nothing of a space it does not answer for');
  const gone = world({ serves: [77], line: { sms: 1, ai: 1, agent: 500, space: 78 } }); await gone.text('Hi'); assert.ok(gone.sent[0].body.startsWith('This is the automated assistant of Atlas Stays.'), 'one its connection serves no more is not answered for');
  assert.deepStrictEqual([w.a.serves({ creator: 1, company: 1, spaces: [1] }), w.a.serves({ creator: 1, company: 1, spaces: [1, 77] })], [[1], [77]]);
});
test('one of its member\'s agents answers with its own skills, under the same rule', async () => {
  const w = world({ line: { sms: 1, ai: 1, agent: 900 } }); await w.text('Dogs?');
  assert.strictEqual(w.asked[0].agent.id, 900); assert.ok(w.asked[0].system.includes('Dogs are welcome.') && !w.asked[0].system.includes('on the fridge') && w.asked[0].system.includes('withheld = 1') && w.asked[0].system.includes('Homes by the sea.'));
});
test('it steps back once one of the team wrote, and answers again once the conversation is given back', async () => {
  const w = world(); w.add('in', 'Hi'); w.add('out', 'I will look into it', { by: { handle: 'Mate' } }); await w.text('Any news?'); assert.strictEqual(w.asked.length, 0); assert.ok(w.logs.some(l => /one of the team answers it/.test(l)));
  const back = world({ turn: { since: 2, person: 0 } }); back.add('in', 'Hi'); back.add('out', 'I will look into it', { by: { handle: 'Mate' } }); await back.text('Any news?'); assert.strictEqual(back.asked.length, 1); assert.ok(back.asked[0].text.includes('person = true'), 'and it is told what a person said');
  const taken = world({ turn: { since: 0, person: 2 } }); await taken.text('Hi'); assert.strictEqual(taken.asked.length, 0);
  // what another service sent through the number by itself is no answer of ours, unless it answers something
  const notice = world(); notice.add('out', 'Your cleaning is tomorrow'); await notice.text('Who is this?'); assert.strictEqual(notice.asked.length, 1);
  const elsewhere = world(); elsewhere.add('in', 'Hi'); elsewhere.add('out', 'Answered from another app'); await elsewhere.text('Ok?'); assert.strictEqual(elsewhere.asked.length, 0);
});
test('given back while somebody waits: they are answered now, and nobody who wrote long ago is', async () => {
  const w = world(), r = { conn: { id: 11, creator: 1, company: 77 } }; w.add('in', 'Any news?', { who: THEM }); assert.strictEqual(await w.a.givenBack(r, {}, w.items), true); await w.run(); assert.strictEqual(w.sent.length, 1);
  assert.strictEqual(await w.a.givenBack(r, {}, w.items), false, 'the last word is ours'); const old = world(); old.add('in', 'Hi', { time: new Date(NOW - 3 * 3600000).toISOString() }); assert.strictEqual(await old.a.givenBack(r, {}, old.items), false);
});
test('somebody answered while it was thinking: theirs stands', async () => {
  const w = world({ slow: 1 }); w.add('in', 'Hi'); w.a.soon(w.at); const going = w.run(); for (let i = 0; i < 200 && !w.release; i++) await new Promise(r => setTimeout(r, 2)); w.add('out', 'I am on it', { by: { handle: 'Mate' } }); w.release(); await going; await w.run();
  assert.strictEqual(w.asked.length, 1); assert.strictEqual(w.sent.length, 0);
});
test('what is for a person it passes on: it says so, a note says why, whoever runs the space is told, and it is silent from then on', async () => {
  const w = world({ stays: bookings, says: ['{"reply":"I pass this on, a person will get back to you.","person":"wants a refund"}'] }); await w.text('I want my money back');
  assert.strictEqual(w.sent.length, 1); assert.deepStrictEqual(w.wrote.map(m => [m.side, m.how]), [['out', 'Text'], ['note', 'Passed on']]); assert.strictEqual(w.wrote[1].words, '(Passed on to one of you: wants a refund)'); assert.deepStrictEqual(w.wrote[1].lines, ['@AssistantSteppedBack']);
  assert.deepStrictEqual(w.told.map(([id, x]) => [id, x.title, x.body, x.to]), [[1, 'Ana Lopez needs a person', 'wants a refund', '/messages/Shead'], [2, 'Ana Lopez needs a person', 'wants a refund', '/messages/Shead']], 'those who run the space, each once');
  await w.text('Hello?'); assert.strictEqual(w.asked.length, 1);
  const danger = world({ says: ['{"reply":"Get out and call 911.","person":"smoke in the kitchen","danger":true}'] }); await danger.text('There is smoke!'); assert.strictEqual(danger.told[0][1].title, 'Danger: ' + THEM + ' needs somebody now'); assert.ok(/^\(Danger\. Passed on/.test(danger.wrote[1].words));
});
test('a machine\'s text, a STOP, a short code and a phone that said STOP before get no answer; nor does a missed call', async () => {
  for (const words of ['Your verification code is 482913', 'This is an automated message. Do not reply.', 'STOP']) { const w = world(); await w.text(words); assert.strictEqual(w.asked.length, 0, words); }
  const held = world({ held: true }); await held.text('Hi'); assert.strictEqual(held.asked.length, 0);
  const short = world(); short.add('in', 'Hi'); short.a.soon({ ...short.at, their: '72345' }); await short.run(); assert.strictEqual(short.asked.length, 0);
  const missed = world(); missed.add('in', 'Missed call', { via: 'Call' }); missed.a.soon(missed.at); await missed.run(); assert.strictEqual(missed.asked.length, 0, 'it writes to nobody first');
  const read = world({ perm: 'read' }); await read.text('Hi'); assert.strictEqual(read.asked.length, 0); const off = world({ line: { sms: 1, ai: 0, agent: 500 } }); await off.text('Hi'); assert.strictEqual(off.asked.length, 0);
  const calls = world({ line: { voice: 1, voiceTo: PHONE, ai: 1, agent: 500 } }); await calls.text('Hi'); assert.strictEqual(calls.asked.length, 0, 'a number whose texts go elsewhere answers its calls alone');
});
test('an answer that cannot be read is sent to nobody, and a message is looked at again while the bookings are still being read', async () => {
  const broken = world({ says: ['{"reply": "Hi'] }); await broken.text('Hi'); assert.strictEqual(broken.sent.length, 0);
  let looks = 0; const w = world({ stays: () => (++looks < 3 ? null : []) }); await w.text('Hi'); assert.strictEqual(looks, 3); assert.strictEqual(w.sent.length, 1);
});

/* ---------- calls ---------- */
const talks = (w, words, state = {}, over) => w.a.talk(11, TOKEN, OUR, THEM, 'CA1', words, state, over);
test('a call nobody picked up: it says that it is a machine and that what is said is written down, then listens', async () => {
  const w = world(); const xml = await w.a.greets(11, TOKEN, OUR, THEM, 'CA1');
  assert.ok(/^<Gather input="speech" action="https:\/\/mench\.com\/api\/msg\/hook\/c+\/talk\?turn=1&amp;quiet=0" method="POST" speechTimeout="auto" actionOnEmptyResult="true"><Say>You have reached Atlas Stays\. .*automated assistant.*written down.*<\/Say><\/Gather><Redirect/.test(xml), xml);
  await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); await w.run(); assert.strictEqual(w.wrote.length, 1, 'asked twice by Twilio, written once'); assert.deepStrictEqual([w.wrote[0].id, w.wrote[0].side, w.wrote[0].how, w.wrote[0].by.entity], ['CA1:0:out', 'note', 'On the phone', 500], 'a note: who hangs up at once was missed, and waits to be called back');
  const none = world({ line: { voice: 1, voiceTo: PHONE } }); assert.strictEqual(await none.a.greets(11, TOKEN, OUR, THEM, 'CA1'), null, 'a number with no assistant');
});
test('each turn is a message of the conversation, and what only a guest may know is told to it at no point of a call', async () => {
  const w = world({ stays: bookings, says: ['{"reply":"It is at 3 pm.","end":false}', '{"reply":"Bye!","end":true}'] }); w.add('in', 'My code is HMABC12345'); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1');
  const one = await talks(w, 'When can I check in', { turn: '1', quiet: '0' }); assert.ok(one.includes('<Say>It is at 3 pm.</Say>') && one.includes('talk?turn=2&amp;quiet=0'), one);
  const told = w.asked[0]; assert.ok(told.system.includes('call = true') && told.system.includes('texts = true') && told.system.includes('known = true') && !told.system.includes('4321') && !told.system.includes('sun123'), 'even where the code stands in the texts before'); assert.deepStrictEqual(w.lookedFor.codes, []);
  assert.ok(told.text.includes('spoken = true') && told.text.includes('When can I check in'));
  const two = await talks(w, 'Thanks, bye', { turn: '2' }); assert.strictEqual(two, '<Say>Bye!</Say><Hangup/>'); await w.run();
  assert.deepStrictEqual(w.wrote.map(m => [m.id, m.side]), [['CA1:0:out', 'note'], ['CA1:1:in', 'in'], ['CA1:1:out', 'out'], ['CA1:2:in', 'in'], ['CA1:2:out', 'out']]); assert.strictEqual(w.sent.length, 0, 'nobody is texted who did not ask');
});
test('what must not be said aloud goes to the number by text, by the rule for texts', async () => {
  const w = world({ stays: bookings, says: ['{"reply":"I send it to you by text.","by_text":true}', '{"reply":"Please send me the code of your booking first."}'] }); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); await talks(w, 'What is the door code', { turn: '1' }); await w.run();
  assert.strictEqual(w.sent.length, 1); assert.ok(w.asked[1].system.includes('by text = true') && !w.asked[1].system.includes('call = true')); assert.ok(w.sent[0].body.endsWith('Please send me the code of your booking first.'));
  const hidden = world({ says: ['{"reply":"I send it by text.","by_text":true}'] }); await hidden.a.greets(11, TOKEN, OUR, 'anonymous', 'CA2'); await hidden.a.talk(11, TOKEN, OUR, 'anonymous', 'CA2', 'the code please', { turn: '1' }); await hidden.run(); assert.strictEqual(hidden.sent.length, 0); assert.ok(!hidden.asked[0].system.includes('texts = true'));
});
test('a slow answer: the caller hears that it takes a moment, and is told once it is there; one that never comes is passed on', async () => {
  const w = world({ slow: 1, says: ['{"reply":"Here it is."}'] }); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); const first = await talks(w, 'A question', { turn: '1' });
  assert.ok(/^<Say>One moment, please\.<\/Say><Redirect method="POST">https:.*wait\?turn=1&amp;held=4000<\/Redirect>$/.test(first), first); const again = await w.a.goOn(11, TOKEN, OUR, THEM, 'CA1', { turn: '1', held: '4000' }); assert.ok(/^<Redirect.*held=13000/.test(again), again);
  w.release(); await new Promise(r => setTimeout(r, 5)); const then = await w.a.goOn(11, TOKEN, OUR, THEM, 'CA1', { turn: '1', held: '13000' }); assert.ok(then.includes('Here it is.')); assert.strictEqual(w.asked.length, 1);
  const lost = world({ says: [null] }); await lost.a.greets(11, TOKEN, OUR, THEM, 'CA1'); const sorry = await talks(lost, 'A question', { turn: '1' }); await lost.run(); assert.ok(/somebody will get back to you\. Goodbye\.<\/Say><Hangup\/>$/.test(sorry)); assert.strictEqual(lost.told.length, 2); assert.ok(lost.wrote.some(m => m.how === 'Passed on'));
});
test('danger: it says to call 911 and rings the phone once more; the call is passed on once', async () => {
  const w = world({ says: ['{"reply":"Get out and call 911 now.","person":"fire","danger":true}'] }); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); const xml = await talks(w, 'There is a fire', { turn: '1' });
  assert.ok(xml.includes('call 911 now.</Say><Dial timeout="20"') && xml.includes('dial?again=1') && xml.includes('screen?danger=1') && xml.includes(PHONE), xml); await talks(w, 'Hello', { turn: '2' }); await w.run();
  assert.strictEqual(w.wrote.filter(m => m.how === 'Passed on').length, 1); assert.deepStrictEqual(w.told.map(x => x[0]), [1, 2]); assert.ok(w.wrote.find(m => m.id === 'CA1:2:out').lines.includes('@AssistantSteppedBack'), 'what it says after that does not end the wait for a person');
});
test('what was passed on before goes on waiting for a person, whatever is said on a later call', async () => {
  const w = world({ says: ['{"reply":"Bye!","end":true,"by_text":false}'] }); w.add('in', 'My money back'); w.add('note', '(Passed on to one of you: a refund)', { by: { handle: 'ClaudeX' }, handed: true }); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); await talks(w, 'Just checking', { turn: '1' }); await w.run();
  assert.ok(w.wrote.find(m => m.id === 'CA1:1:out').lines.includes('@AssistantSteppedBack')); assert.strictEqual(w.told.length, 0, 'and nobody is told again');
});
test('silence: asked once more, then it hangs up; whoever hung up is written down, and what they never heard is said to be so', async () => {
  const w = world(); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); const once = await talks(w, '', { turn: '1', quiet: '0' }); assert.ok(once.includes('Could you say it again?') && once.includes('turn=1&amp;quiet=1')); assert.ok(/I cannot hear you.*<Hangup\/>$/.test(await talks(w, '', { turn: '1', quiet: '1' }))); assert.strictEqual(w.asked.length, 0);
  assert.strictEqual(await talks(w, 'one last thing', { turn: '1' }, true), ''); await w.run(); assert.deepStrictEqual(w.wrote.map(m => m.id), ['CA1:0:out', 'CA1:1:in']); assert.strictEqual(w.asked.length, 0);
  const gone = world({ slow: 1, says: ['{"reply":"The answer"}'] }); await gone.a.greets(11, TOKEN, OUR, THEM, 'CA1'); await talks(gone, 'A question', { turn: '1' }); gone.release(); await gone.run(); const note = gone.wrote[gone.wrote.length - 1]; assert.strictEqual(note.side, 'note'); assert.ok(/^\(They had hung up before this was said\)\nThe answer$/.test(note.words));
});
test('a call ends after so many turns, and another server goes on with one from what was written down', async () => {
  const w = world(); await w.a.greets(11, TOKEN, OUR, THEM, 'CA1'); assert.ok(/I have to end this call here.*<Hangup\/>$/.test(await talks(w, 'And another thing', { turn: '20' })));
  const other = world(); other.add('in', 'Is there parking', { via: 'On the phone' }); const xml = await other.a.goOn(11, TOKEN, OUR, THEM, 'CA1', { turn: '3', held: '4000' }); assert.ok(xml.includes('<Say>Yes.</Say>') && xml.includes('turn=4')); assert.ok(other.asked[0].text.includes('Is there parking'));
});

test('where no assistant answers a number by itself, Genie AI is told what an answer may be drafted from, by the same three steps, and nothing of whom nobody knows', async () => {
  const off = { sms: 1 }, r = { conn: { id: 11, creator: 1, company: 77 } }, wires = { our: OUR, their: THEM }, ask = w => w.a.drafting({ row: {} }, r, wires, 'twilio', w.items);
  const w = world({ stays: bookings, line: off }); w.add('in', 'Can we leave at 1?', { who: THEM }); const by = await ask(w);
  assert.deepStrictEqual([by.space, by.facts.stay.facts, by.may('The wifi password is sun123'), by.may('Check-in is at 3 pm')], [77, [['Check-in Date', '2026-12-27'], ['Check-out Date', '2026-12-30']], false, true]); assert.deepStrictEqual([w.asked.length, w.sent.length], [0, 0], 'no model is asked by it');
  w.add('in', 'My code is HMABC12345'); const proved = await ask(w); assert.deepStrictEqual([proved.facts.stay.h, proved.may('The wifi password is sun123')], ['S1', true]);
  w.add('out', 'Sure'); assert.deepStrictEqual(await ask(w), { none: 'quiet' }); const stop = world({ stays: bookings, line: off }); stop.add('in', 'STOP'); assert.deepStrictEqual(await ask(stop), { none: 'quiet' });
  const nobody = world({ line: off }); nobody.add('in', 'Hello?'); assert.deepStrictEqual(await ask(nobody), { none: 'stranger' }); const soon = world({ line: off, stays: () => null }); soon.add('in', 'Hello?'); assert.deepStrictEqual(await ask(soon), { none: 'reading' });
  // one that has an assistant is left to it, until one of you took the conversation over
  const on = world({ stays: bookings }); on.add('in', 'Hi'); assert.deepStrictEqual(await ask(on), { none: 'assistant' }); on.add('out', 'I am on it', { by: { handle: 'Mate' } }); on.add('in', 'Thanks. Can we leave at 1?'); assert.strictEqual((await ask(on)).space, 77);
});

/* ---------- the rules, and the page ---------- */
test('whose turn it is, from the messages alone', () => {
  const T = Assistant.whoseTurn, m = (no, way, more) => ({ type: 'msg', no, way, ...more }), ais = new Set(['claudex']);
  assert.deepStrictEqual(T([m(1, 'in'), m(2, 'out', { by: { handle: 'ClaudeX' } })], { ais }), { by: 'assistant', why: '', item: null });
  assert.strictEqual(T([m(1, 'in'), m(2, 'out', { by: { handle: 'Mate' } })], { ais }).why, 'answered'); assert.strictEqual(T([m(1, 'in'), m(2, 'note', { by: { handle: 'ClaudeX' }, handed: true }), m(3, 'in')], { ais }).why, 'handed');
  assert.strictEqual(T([m(1, 'in'), m(2, 'out', { by: { handle: 'Mate' } })], { ais, since: 2 }).by, 'assistant'); assert.strictEqual(T([], { person: 5 }).why, 'taken');
});
test('what the model answered, however it wraps it', () => {
  const R = Assistant.readAnswer; assert.deepStrictEqual(R('```json\n{"reply":"Oui","person":"none","danger":"false","by_text":true,"end":false,"language":"fr-CA"}\n```'), { reply: 'Oui', person: '', danger: false, bytext: true, end: false, language: 'fr-CA' });
  assert.strictEqual(R('{"reply":"x","danger":true}').person, 'They need a person'); assert.strictEqual(R('Hello').reply, 'Hello'); assert.strictEqual(R('{"reply": oops'), null); assert.strictEqual(R(''), null); assert.strictEqual(R('{"reply":"x","language":"<evil>"}').language, '');
});
test('whom a member can have answer: Genie AI first; and what the page of a conversation says', async () => {
  const w = world({ stays: bookings }); const list = await w.a.offered({ id: 1 }, 77); assert.deepStrictEqual(list.map(a => [a.name, a.genie || false, a.told]), [['Genie AI', true, 3], ['Front Desk', false, 1]]);
  w.add('in', 'Hi', { who: THEM }); const r = { conn: { id: 11, creator: 1, company: 77 } }, wires = { our: OUR, their: THEM }, f = { row: {} };
  assert.deepStrictEqual(await w.a.stands(f, r, wires, 'twilio', w.items), { name: 'Genie AI', handle: 'GenieAI', texts: true, calls: true, answers: true, why: '', who: '', at: null, said: '' });
  assert.deepStrictEqual(await w.a.known({ id: 1 }, r, wires, w.items), { step: 'number', name: 'Ana Lopez', several: [], other: '', stays: [{ h: 'S1', home: 'L1', homeName: 'Sea View', in: '2026-12-27', out: '2026-12-30' }] });
  w.add('out', 'I am on it', { by: { handle: 'Mate', name: 'Mate' } }); const now = await w.a.stands(f, r, wires, 'twilio', w.items); assert.deepStrictEqual([now.answers, now.why, now.who], [false, 'answered', 'Mate']);
});
