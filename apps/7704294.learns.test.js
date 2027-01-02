// What Genie AI learns from the answers a person wrote, and which topics ask to go out alone (apps/7704294.learns.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), ID = require('../ids'), skills = require('../skills');
const make = require('./7704294.learns'), { answeredWith, byPeople, readProposal, sureEnough, wrongLately } = make, is = assert.deepStrictEqual; skills.stub();      // (once it is loaded: a skill stands in from when it is asked for)
const msg = (no, way, sec, text, by = null) => ({ type: 'msg', no, way, sec, text, by }), talk = (...items) => ({ ok: true, items }), ANA = { handle: 'Ana', name: 'Ana' };

test('what a person answered is what the team wrote before the guest wrote again; where nobody is named, the first that went out', () => {
  const th = talk(msg(1, 'in', 0, 'May we leave late?'), msg(2, 'in', 5, 'By 1 pm?'), msg(3, 'out', 60, 'Thank you for booking!'), msg(9, 'note', 61, 'Clean at 2.'), msg(4, 'out', 90, 'Until 1 is fine.', ANA), msg(5, 'out', 95, 'It is $40.', ANA), msg(6, 'in', 200, 'Thanks'), msg(7, 'out', 9 * 86400, 'Too late.', ANA));
  is(answeredWith(th, 2), { text: 'Until 1 is fine. It is $40.', at: 95, by: true }); is(answeredWith(th, 1).text, 'Until 1 is fine. It is $40.'); is([answeredWith(th, 6), answeredWith(th, 99), answeredWith(talk(msg(1, 'in', 0, 'Hi')), 1)], [null, null, null]);
  is(answeredWith(talk(msg(1, 'in', 0, 'Hi'), msg(2, 'out', 9, 'Hello there.'), msg(3, 'out', 10, 'Again.')), 1), { text: 'Hello there.', at: 9, by: false });
  is(answeredWith(talk(msg(1, 'in', 0, 'Hi'), msg(2, 'out', 9, 'I am a model.', { handle: 'GPT6' }), msg(3, 'out', 10, 'I am Ana.', ANA)), 1, 'GPT6').text, 'I am Ana.', 'what the AI model wrote is nobody\'s answer');
});
test('what a program sends to everybody answers nobody, and what somebody is named as the writer of always does', () => {
  const c = (head, answered, by = false) => ({ head, answered, by }), hi = n => 'Hi ' + n + ', here is how to get in tomorrow: the door opens with the code we sent.';
  is(byPeople([c(1, hi('Ben')), c(2, hi('Eva')), c(3, 'You may leave at noon, and it is free that day.'), c(4, hi('Kim'), true)]).map(x => x.head), [3, 4]); is(byPeople([c(1, hi('Ben')), c(1, hi('Ben'))]).length, 2, 'twice to one guest is no program');
});
test('what the model makes of them is read whole, or changes nothing', () => {
  is(readProposal('Sure:\n```json\n{"change": "better", "why": "Two were told 1 pm.", "name": "Late check-out", "when": "A guest\\nasks.", "how": "Until 1 pm.  \\n\\n\\n\\nThen charge."}\n```'), { change: 'better', why: 'Two were told 1 pm.', name: 'Late check-out', when: 'A guest asks.', how: 'Until 1 pm.\n\nThen charge.' });
  is(['{"change":"none","why":"Only the tone."}', '{"change":"new","name":"x","how":"y"}', '{"change":"away","name":"Late","how":"Until one."}'].map(r => readProposal(r).change), ['none', 'none', 'none']); is([readProposal('no'), readProposal('[1]'), readProposal('')], [null, null, null]);
});
const read = (id, confidence, state, more = {}) => ({ id, head: 900 + id, reply: 'Yes.', confidence, said: '', states: [{ state }], ...more });
test('how sure it has to be is the lowest ten from which on enough were right, and what went wrong lately is counted among its latest ten', () => {
  const list = [...Array.from({ length: 10 }, (x, i) => read(i + 1, 82, 'sent')), read(20, 65, 'edited'), read(21, 61, 'dismissed')], need = { looked: 10, right: 90 };
  is(sureEnough(list, need), 70); is(sureEnough(list.slice(0, 9), need), 0); is(sureEnough([...list.slice(0, 10), read(30, 95, 'edited'), read(31, 95, 'edited')], need), 0);
  const went = (id, said = '') => read(id, 90, 'auto', { said }); is(wrongLately([went(9, 'bad'), went(8), read(7, 40, 'edited'), read(6, 90, 'dismissed'), went(5)], 80), { of: 4, wrong: 2 }); is(wrongLately([...Array.from({ length: 10 }, (x, i) => went(20 - i)), went(1, 'bad')], 80), { of: 10, wrong: 0 });
});

/* ---------- on a real database: what is suggested, what is said to it, and which topics ask ---------- */
test('answers become a suggestion, a yes a skill, and a topic asks once', { skip: !process.env.MENCH_TEST_PG }, () => whole(process.env.MENCH_TEST_PG));
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url, max: 3, options: '-c mench.bulk=on' }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, U = {}, P = {}, born = require('../born'), mench = require('../interactions'), numbers = require('../numbers');
  const add = async (by, type, c) => N((await q('SELECT mench.append(1, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8) AS id', [by, type, c.ui || null, c.uo || null, c.pi || null, c.po || null, c.n ?? null, c.v ?? null]))[0].id);
  const entity = async h => { U[h] = await add(1, ID.ENTITY, { v: '@' + h + '\n\n' + h }); }, intent = async (tag, words, by) => { P[tag] = await add(by, ID.INTENT, { v: '#' + tag + '\n' + words }); return P[tag]; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8')); born.forget(); require('../memory').forget();
    for (const h of ['Shervin', 'Guest', 'Space', 'GPT6', 'Stranger', 'GenieLearned', 'GenieSuggestsBecause', 'GenieAsksToAnswerAlone', 'GenieKeepsAsking', 'ApprovedSkills', 'DeclinedSkills', 'GenieSkillUsed']) await entity(h);
    const me = { id: U.Shervin, handle: 'Shervin', name: 'Shervin' }, site = { id: 1 }, p = { id: U.Space, handle: 'Space', name: 'Space', runs: true, runners: new Set([U.Shervin]), conns: new Set(), listings: [] };
    await intent('LeaveLate', 'Leave after the check-out time', U.Shervin); await intent('BringADog', 'Bring a dog', U.Shervin); await intent('Late', 'Late check-out\n\nUntil @OpenUntil it is free.', U.Shervin);
    const tree = [{ id: P.LeaveLate, tag: 'LeaveLate', name: 'Leave after the check-out time', says: 'They want to stay a little longer.', n: '1', depth: 0, up: 0 }, { id: P.BringADog, tag: 'BringADog', name: 'Bring a dog', says: '', n: '2', depth: 0, up: 0 }];
    const late = { id: P.Late, version: P.Late, hashtag: 'Late', name: 'Late check-out', when: 'A guest asks.', how: 'Until @OpenUntil it is free.', scope: { every: true }, listings: [], wants: [P.LeaveLate] };
    // the conversations: each its first intent, the reading of it, and what a person answered
    const threads = new Map(), readings = []; let sec = Math.floor(Date.now() / 1000) - 5000;
    const asked = async (n, want, state, answered, by = ANA) => { const head = await intent('Thread' + n, 'x', U.Guest), r = await intent('Reading' + n, 'x', U.GPT6); threads.set('Thread' + n, talk(msg(n, 'in', sec++, 'Question ' + n), ...(answered ? [msg(1000 + n, 'out', sec++, answered, by)] : [])));
      readings.push({ id: r, tag: 'Reading' + n, head, message: n, space: p.id, listing: 'Suite', time: new Date().toISOString(), want: { tag: want, name: want }, asked: 'Question ' + n, reply: 'Yes.', confidence: 92, said: '', by: { handle: 'GPT6' }, states: [{ state }] }); };
    await asked(1, 'LeaveLate', 'edited', 'Until 1 pm, for $40.'); await asked(2, 'LeaveLate', 'read', 'We can do 1 pm for $40.'); await asked(3, 'LeaveLate', 'sent', 'Yes.');
    await asked(4, 'BringADog', 'dismissed', 'One dog is fine.'); await asked(5, 'BringADog', 'read', 'A dog may come along.'); await asked(6, 'BringADog', 'read', 'Thank you all for booking with us, see you very soon.', null); await asked(7, 'BringADog', 'read', 'Thank you all for booking with us, see you very soon!', null);
    let auto = { on: false, sure: 85, topics: [] }, says = { change: 'better', why: 'Two were told @1 pm.', name: 'Late check-out', when: 'A guest asks to leave later.', how: 'Until 1 pm for $40, and @OpenUntil free.' }; const questions = [], told = [], set = [], added = [], switched = [];
    const ai = { modelsAmong: async ids => ids.filter(id => id === U.GPT6).map(id => ({ id })), featureOnFor: async () => [U.Shervin], featureBy: async () => ({ name: 'GPT 6' }), feature: async (s, who, f, o) => { questions.push(o.text); const words = o.reshape(JSON.stringify(says)), title = o.title(), id = await intent('Made' + questions.length, title + '\n' + words, U.GPT6);
      await add(U.GPT6, ID.INCLUDES_ANY, { ui: U.Space, pi: id }); for (const l of o.more()) { const m = /^(\+?)([@#])(\S+)(?: ([^]*))?$/.exec(l); await add(U.GPT6, m[1] ? ID.REPLY : m[2] === '@' ? ID.MENTION : ID.NEXT, m[2] === '@' ? { ui: U[m[3]], pi: id, v: m[4] } : { pi: id, po: P[m[3]] }); } return { text: words, id }; } };
    const w = make({ q, pool, pub: { Say: Error, Refuse: Error, lookup: async () => null, named: b => b }, born, ai, inbox: { thread: async (s, who, tag) => threads.get(tag) || null }, wants: { tree: async () => tree, linked: async (x, list) => list }, tell: (id, x) => told.push([id, x.title, x.body]), page: async () => '/genieai', log: () => {},
      skills: { spacesOf: async m => [m.id === U.Stranger ? { ...p, runs: false, opens: true } : p], forSpace: async () => [late], add: async (s, who, x) => { added.push(x); return { hashtag: 'NewOne' }; } },
      genie: { feature: 'GenieGuestReplies', lookBack: async () => [...readings].sort((a, b) => b.id - a.id), autoOf: async () => auto, setAuto: async (s, who, x) => { set.push(x); switched.push(x.on); const t = tree.find(y => y.tag === x.topic); auto = { ...auto, topics: x.on ? [{ id: t.id, sure: x.sure }] : [] }; await w.said(s, who, p, t.id, x.on); }, person: () => {}, withHandle: async x => ({ ...x, handle: 'Shervin' }), entities: async () => ({ skill: U.GenieSkillUsed, handle: () => 'GenieSkillUsed' }) } });

    // two were answered otherwise about what a skill is for: a better one is suggested. Of the two with a dog two were answered by a person and two by a program, which is one too few for a new skill
    is(await w.look(site, me, p), { skills: ['Leave after the check-out time'], asks: [], waits: [] }); is(questions.length, 1); for (const words of ['Leave after the check-out time', 'Until @OpenUntil it is free.', 'Question 2', 'We can do 1 pm for $40.', 'Question 1']) assert.ok(questions[0].includes(words), words); assert.ok(!/Question 3/.test(questions[0]), 'what was sent as it was written needs no better skill');
    is(told, [[U.Shervin, 'Genie suggests a skill', 'Leave after the check-out time']]);
    const [s] = (await w.waiting(me, p)).skills; is([s.tag, s.guests, s.why, s.want.tag, s.name, s.when, s.how, s.was.tag], ['Made1', 2, 'Two were told 1 pm.', 'LeaveLate', 'Late check-out', 'A guest asks to leave later.', 'Until 1 pm for $40, and @OpenUntil free.', 'Late']); is(await w.waiting(me, { ...p, runs: false }), { skills: [], outs: [] });
    is(await w.look(site, me, p), { skills: [], asks: [], waits: [] }); is(questions.length, 1, 'while it waits, nothing more is asked about it');
    is((await w.behind(site, me, { space: 'Space', skill: 'Made1' })).cases.map(c => c.thread + ': ' + c.answered), ['Thread2: We can do 1 pm for $40.', 'Thread1: Until 1 pm, for $40.']);
    await assert.rejects(w.answer(site, me, { do: 'learned', space: 'Space', skill: 'Made1', version: 1, yes: true }), /changed since/); is(await w.answer(site, me, { do: 'learned', space: 'Space', skill: 'Made1', version: s.version, yes: true, name: 'Late', when: '', how: 'Until 1 pm.' }), { ok: true, hashtag: 'NewOne' });
    is(added, [{ space: 'Space', name: 'Late', when: '', how: 'Until 1 pm.', want: 'LeaveLate' }]); is((await w.waiting(me, p)).skills, []); await assert.rejects(w.answer(site, me, { do: 'learned', space: 'Space', skill: 'Made1', version: s.version, yes: false }), /waits no longer/); await w.look(site, me, p); is(questions.length, 1, 'the same answers are not asked about again');

    // a third guest with a dog; what the model cannot be read of, or finds nothing in, is noted and waits for nobody
    says = 'no'; await asked(8, 'BringADog', 'read', 'Yes, bring it.'); await w.look(site, me, p); is([questions.length, (await w.suggested(p))[0].guests, (await w.waiting(me, p)).skills], [2, 0, []]); await w.look(site, me, p); is(questions.length, 2);
    // what somebody who is no AI model writes is no suggestion
    const fake = await intent('Fake', 'Bring a dog\nx\n\nAlways free.', U.Stranger); await add(U.Stranger, ID.INCLUDES_ANY, { ui: U.Space, pi: fake }); await add(U.Stranger, ID.MENTION, { ui: U.GenieLearned, pi: fake, v: '9' }); await add(U.Stranger, ID.REPLY, { pi: fake, po: P.BringADog }); is((await w.waiting(me, p)).skills, []);
    // no more than so many a day
    const day = numbers({ most: 'SkillsGenieSuggestsADay' }).most; for (let i = 0; i < day - 2; i++) { const id = await intent('Filler' + i, 'x', U.GPT6); await add(U.GPT6, ID.INCLUDES_ANY, { ui: U.Space, pi: id }); await add(U.GPT6, ID.MENTION, { ui: U.GenieLearned, pi: id, v: '0' }); } sec = Math.floor(Date.now() / 1000) + 50;
    for (const n of [9, 10]) await asked(n, 'LeaveLate', 'edited', 'Noon is free ' + n); await w.look(site, me, p); is(questions.length, 2);

    // a topic asks once enough of its answers were right, once; with a no it asks again after many more; with a yes it goes alone, and waits again once too many were wrong
    readings.length = 0; for (let n = 20; n < 30; n++) await asked(n, 'BringADog', 'sent', 'Yes.'); told.length = 0; is((await w.look(site, me, p)).asks, ['Bring a dog']); is(told, [[U.Shervin, 'May Genie answer this alone?', 'Bring a dog']]); is((await w.waiting(me, p)).outs, [{ topic: 'BringADog', name: 'Bring a dog', looked: 10, sure: 50 }]);
    // somebody who does not run the space and was given that there (rights.js) says so as well; nobody else is shown it
    const rights = require('../rights'), eve = { id: U.Stranger, handle: 'Stranger', at: { mayletgeniesend: { [U.Space]: 'one' } } }, hers = { ...p, runs: false, opens: true }; rights.stub({ mayletgeniesend: [{ who: U.Stranger, from: 1, to: 0, at: U.Space }] });
    is([(await w.waiting(eve, hers)).outs.length, (await w.waiting({ ...eve, at: {} }, hers)).outs, (await w.waiting(eve, hers)).skills], [1, [], []]); await assert.rejects(w.answer(site, { ...eve, at: {} }, { do: 'alone', space: 'Space', topic: 'BringADog', yes: false }), /Only whoever runs Space/);
    is((await w.look(site, me, p)).asks, []); await w.answer(site, eve, { do: 'alone', space: 'Space', topic: 'BringADog', yes: false }); is((await w.waiting(me, p)).outs, []); for (let n = 30; n < 49; n++) await asked(n, 'BringADog', 'sent', 'Yes.'); is((await w.look(site, me, p)).asks, []); await asked(49, 'BringADog', 'sent', 'Yes.'); is((await w.look(site, me, p)).asks, ['Bring a dog']);
    await w.answer(site, me, { do: 'alone', space: 'Space', topic: 'BringADog', yes: true, sure: 80, confirmed: true }); is([set.pop(), (await w.waiting(me, p)).outs], [{ space: 'Space', topic: 'BringADog', on: true, sure: 80, confirmed: true }, []]); await assert.rejects(w.answer(site, me, { do: 'alone', space: 'Space', topic: 'BringADog', yes: true }), /asks no longer/);
    for (const n of [50, 51]) await asked(n, 'BringADog', 'edited', 'No dogs.'); is((await w.look(site, me, p)).waits, []); await asked(52, 'BringADog', 'dismissed', 'No dogs.'); told.length = 0; is((await w.look(site, me, p)).waits, ['Bring a dog']); is([switched, told[0][2]], [[true, false], 'Bring a dog: 3 of its latest 10 answers were wrong']); is((await w.look(site, me, p)).asks, [], 'and does not ask at once');
    // only in the hours in which people are told things, where the space is
    const zones = require('../zones'); zones.stub({ site: 'UTC' }); const at = h => make({ q, pool, pub: {}, born, ai, skills: { spacesOf: async () => { throw new Error('looked'); } }, genie: { feature: 'x', withHandle: async x => ({ ...x, handle: 'S' }) } }); await assert.rejects(at().run(site), /looked/); zones.stub();
  } finally { require('../rights').stub(null); await pool.end(); }
}
