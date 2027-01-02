// Genie AI (apps/7704294.js): "Every time an inbound message comes, we want to scan that to see what the intent is and if we
// can match it to one of the skills ... go through the responding process if we have high confidence. If we don't, then we
// leave it as pending for a human to review." Run: node apps/7704294.test.js
const assert = require('assert'), { fits, writes } = require('../tools/standin');
const make = require('./7704294');
const { catalogue, factsText, askFor, readAnswer, settled, replyOf, sends, STANDS, WHERE, TELLS, OF, MOST, SURE, FRESH, stoodOn } = make, { treeOf, answering } = require('./7704294.wants');
// what a model is told is on Mench: here each skill stands in as the bare list of what it holds, and the one a catalogue is made of as a form of its size
require('../spaces').stub([{ id: 500, handle: 'Superhost', people: { 1: 'admin', 2: 'member' } }]);
const S = require('../skills'); S.stub(); S.put('ShowGenieASkill', '{{name}}{{if for this property}} (for this property){{end}}\n{{if when}}\nWhen: {{when}}\n{{end}}\n{{how}}');
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

/* ---------- the rules ---------- */
const EVERY = { every: true, ids: [], off: 0 }, only = (...ids) => ({ every: false, ids, off: 0 });
const SKILLS = [{ hashtag: 'LateCheckout', name: 'Late checkout', when: 'A guest asks to leave later', how: 'Until 1 pm it is free.', scope: EVERY },
  { hashtag: 'SuiteRule', name: 'Late checkout in the suite', when: '', how: 'Never later than 11 am.', scope: only(5) }, { hashtag: 'Pets', name: 'Pets', when: '', how: 'No pets.', scope: EVERY }];
t('the skills are told numbered, the ones written for this property first', () => {
  const c = catalogue(SKILLS, 5);
  assert.strictEqual(c.text, '1. Late checkout in the suite (for this property)\nNever later than 11 am.\n\n2. Late checkout\nWhen: A guest asks to leave later\nUntil 1 pm it is free.\n\n3. Pets\nNo pets.');
  assert.deepStrictEqual([...c.byNumber].map(([n, s]) => n + s.hashtag), ['1SuiteRule', '2LateCheckout', '3Pets']);
  assert.strictEqual(catalogue(SKILLS, 0).byNumber.get(1).hashtag, 'LateCheckout', 'with no property, as they come');
});
t('past what one question holds, a skill is told by its name and its start, and still has its number', () => {
  const many = Array.from({ length: 60 }, (x, i) => ({ hashtag: 'S' + i, name: 'Skill ' + i, when: '', how: 'x'.repeat(1400), scope: EVERY })), c = catalogue(many, 0);
  assert.ok(c.text.length < MOST.catalogue + 60 * (MOST.short + 40)); assert.strictEqual(c.byNumber.size, 60);
  assert.ok(c.text.includes('\n\n60. Skill 59\n' + 'x'.repeat(MOST.short)) && !c.text.includes('60. Skill 59\n' + 'x'.repeat(MOST.short + 1)));
});
t('where not all fit, the skills nearest what the guest wrote are told whole, and the rest by their start', () => {
  const long = (h, name, how) => ({ hashtag: h, name, when: '', how: how + ' ' + 'x'.repeat(900), scope: EVERY });
  const three = [long('Tv', 'TV issues', 'Unplug the television for thirty seconds.'), long('Park', 'Parking', 'The parking stall is number 12 in the garage.'), long('Wifi', 'Wifi', 'The network is named Suite.')];
  const c = catalogue(three, 0, { room: 1600, about: 'Hi, where is the parking? Is there a garage' });
  assert.deepStrictEqual([...c.short].map(s => s.hashtag), ['Tv', 'Wifi']); assert.deepStrictEqual([...c.byNumber].map(([n, s]) => n + s.hashtag), ['1Tv', '2Park', '3Wifi'], 'their numbers stay as they come');
  assert.ok(c.text.includes('2. Parking\nThe parking stall is number 12 in the garage. ' + 'x'.repeat(900)) && c.text.includes('1. TV issues\nUnplug the television for thirty seconds. ' + 'x'.repeat(MOST.short - 42) + '\n\n'));
  assert.deepStrictEqual([...catalogue(three, 0, { room: 1600 }).short].map(s => s.hashtag), ['Park', 'Wifi'], 'with nothing to go by, as they come');
  assert.strictEqual(catalogue(three, 0, { room: 5000, about: 'parking' }).short.size, 0);
  // one written for this property comes before any other, whatever the guest wrote
  const own = { ...long('Own', 'Parking here', 'Street parking only.'), scope: only(5) };
  assert.deepStrictEqual([...catalogue([...three, own], 5, { room: 1800, about: 'television' }).short].map(s => s.hashtag), ['Tv', 'Park', 'Wifi']);
  // past what the room holds even by their starts, the ones furthest from what the guest wrote are not told at all
  const few = catalogue(three, 0, { room: 500, about: 'wifi network' }); assert.deepStrictEqual([...few.byNumber].map(([n, s]) => n + s.hashtag), ['1Tv', '2Wifi']); assert.ok(few.text.length <= 500);
  // one longer than any is told is never told whole
  assert.deepStrictEqual([...catalogue([{ ...three[0], how: 'y'.repeat(MOST.skill + 1) }], 0, { room: 50000 }).short].map(s => s.hashtag), ['Tv']);
});
t('what it answered is read: the intent, the skill by its number, the reply, how sure', () => {
  const c = catalogue(SKILLS, 5);
  const r = readAnswer('```json\n{"intent": "Wants to leave at 1 pm", "skill": 1, "confidence": 92, "reply": "Hi Ana,\\nno later than 11 am here.", "person": ""}\n```', c.byNumber);
  assert.deepStrictEqual({ ...r, skill: r.skill.hashtag }, { intent: 'Wants to leave at 1 pm', want: '', skill: 'SuiteRule', confidence: 92, reply: 'Hi Ana,\nno later than 11 am here.', person: '' });
});
t('a placeholder left in, or nothing to say, is never sure and never an answer to send; one that no skill gave is from what is known alone', () => {
  const c = catalogue(SKILLS, 5);
  assert.deepStrictEqual(readAnswer('{"intent": "Asks for the dates", "skill": 0, "confidence": 95, "reply": "You stay from 18 to 21 December.", "person": ""}', c.byNumber), { intent: 'Asks for the dates', want: '', skill: null, confidence: 95, reply: 'You stay from 18 to 21 December.', person: '' });
  assert.deepStrictEqual(readAnswer('{"intent": "Asks for a refund", "skill": 0, "confidence": 95, "reply": "", "person": "decide the refund"}', c.byNumber), { intent: 'Asks for a refund', want: '', skill: null, confidence: 0, reply: '', person: 'decide the refund' });
  const left = readAnswer('{"intent": "x", "skill": 2, "confidence": 90, "reply": "Hi {{guest_first}}, until 1 pm."}', c.byNumber);
  assert.strictEqual(left.reply, ''); assert.strictEqual(left.confidence, 40);
  assert.strictEqual(readAnswer('{"intent": "x", "skill": 99, "confidence": 80, "reply": "hello"}', c.byNumber).skill, null, 'a number that is no skill');
  // what a guardrail hid from the model and did not put back is missing from the answer: a person finishes it
  const hid = readAnswer('{"intent": "Asks for the wifi", "skill": 2, "confidence": 96, "reply": "The wifi password is [key 1].", "person": ""}', c.byNumber);
  assert.deepStrictEqual([hid.confidence, hid.reply, /guardrails hide/.test(hid.person)], [49, 'The wifi password is [key 1].', true]); assert.strictEqual(sends(hid, { on: true, sure: 50 }), false);
  assert.strictEqual(readAnswer('{"intent": "x", "skill": 2, "confidence": 96, "reply": "Stall [12] is yours, until 1 pm."}', c.byNumber).confidence, 96, 'brackets of its own are not one');
  assert.strictEqual(readAnswer('{"intent": "x", "skill": 2, "confidence": 400, "reply": "ok"}', c.byNumber).confidence, 100);
  for (const raw of ['', 'I think the guest wants a late checkout.', '{"skill": 1', '[]', '{"intent": "", "reply": ""}']) assert.strictEqual(readAnswer(raw, c.byNumber), null, raw);
});
t('what the guest wants is a place in the tree, and an answer from a skill for something else, or one a fact is missing for, is a person\'s to check', () => {
  const tree = treeOf([{ id: 1, tag: 'Leave' }, { id: 2, tag: 'StayPast' }, { id: 3, tag: 'Pay' }], [{ up: 1, id: 2 }]), late = { id: 80, version: 80, name: 'Late', scope: EVERY, wants: [2] }, pay = { id: 81, version: 81, name: 'Pay', scope: EVERY, wants: [3] }, pets = { id: 82, version: 82, name: 'Pets', scope: EVERY, wants: [] };
  const answers = answering(tree, [late, pay, pets], null), of = (want, skill, more = {}) => { const r = settled({ intent: 'x', want, skill, confidence: 95, reply: 'ok', person: '', ...more }, tree, answers); return [r.want && r.want.tag, r.confidence, r.person]; };
  assert.deepStrictEqual([of('1.1', late), of('', late), of('2', null), of('', pets), of('9', pets)], [['StayPast', 95, ''], ['StayPast', 95, ''], ['Pay', 49, 'A skill says how this is answered, and the answer does not go by it: Pay'], [null, 95, ''], [null, 95, '']]);
  assert.deepStrictEqual([of('1', null), of('2', null, { reply: '', confidence: 0 })], [['Leave', 95, ''], ['Pay', 0, '']], 'what is known answers what no skill is for; and with nothing to say there is nothing to check');
  assert.deepStrictEqual([of('1.1', pay).slice(0, 2), of('1', late).slice(0, 2), of('1.1', pets).slice(0, 2), of('1', pets)], [['StayPast', 49], ['Leave', 49], ['StayPast', 49], ['Leave', 95, '']]);
  assert.deepStrictEqual(of('1.1', { ...late, missing: ['Laundry Price', 'Bags From'] }), ['StayPast', 49, 'Laundry Price, Bags From is not known for this listing']);
  assert.strictEqual(readAnswer('{"intent": "x", "want": "1.1", "skill": 0, "confidence": 0, "reply": ""}', new Map()).want, '1.1'); assert.strictEqual(readAnswer('{"intent": "x", "want": "stay past", "skill": 0}', new Map()).want, '');
});
t('what is known is told with what may not be: nothing that lets someone in without a booked stay near its start', () => {
  const place = { t: 'Suite 201', facts: [['Check-out time', '11:00']] };
  assert.match(factsText({ listing: place, stay: null, today: '2026-12-16' }), /^\(TellGenieAboutAStay\)\nproperty = Suite 201\nfacts of the property = Check-out time: 11:00\ntoday = 2026-12-16$/);
  assert.match(factsText({ listing: place, stay: { booked: false, phase: '', facts: [['Guest', 'Ana']] } }), /\nstay = true\nfacts of the stay = Guest: Ana\nno booking = true$/);
  assert.match(factsText({ listing: place, stay: { booked: true, phase: 'before', facts: [] } }), /\nfar off = true$/);
  assert.ok(!/no booking|far off|over = /.test(factsText({ listing: place, stay: { booked: true, phase: 'during', facts: [['Key code', '4321']] } })));
  assert.strictEqual(factsText(null), '(TellGenieAboutAStay)', 'nothing known');
  assert.match(factsText({ listing: place, stay: null }, { wrote: [{ when: '2026-12-20', words: 'The pool is closed until May.' }] }), /\nwrote: when = 2026-12-20; words = The pool is closed until May\.;$/);
});
t('where not all that is known fits, the stay is told, then what shares words with what the guest wrote; what may not be told is always said', () => {
  const long = Array.from({ length: 12 }, (_, i) => ['Field ' + i, 'x'.repeat(990)]), of = asked => factsText({ listing: { t: 'Suite 201', facts: [...long, ['House rules', 'No smoking. ' + 'y'.repeat(980)]] }, stay: { booked: false, facts: [['Guest', 'Ana']] }, today: '2026-12-16' }, { asked });
  assert.ok(of('May I smoke? What are the rules').includes('\nHouse rules: No smoking.') && !of('Hello').includes('House rules')); for (const t of [of('rules'), of('Hello')]) assert.ok(t.includes('\nfacts of the stay = Guest: Ana\nno booking = true\n') && t.includes('\ntoday = 2026-12-16') && t.length < MOST.facts + 400);
});
t('a long conversation is told as any is: its first message, the last ones whole, and how many are left out', () => {
  const turns = Array.from({ length: 120 }, (_, i) => ({ way: i % 2 ? 'out' : 'in', text: i + ' ' + 'z'.repeat(700) })), { text } = askFor({ facts: null, turns, asked: 'Hi', skills: '' });
  assert.ok(text.includes('words = 0 zzz') && text.includes('words = 119 ' + 'z'.repeat(700) + ';') && /turns: gap = \d+;/.test(text)); assert.ok(text.length < MOST.talk + 9000, 'as far as there is room: ' + text.length);
  assert.ok(!/gap = /.test(askFor({ facts: null, turns: turns.slice(0, 5), asked: 'Hi', skills: '' }).text));
});
t('the question: the facts, the conversation oldest first, the message to answer, the skills', () => {
  const { system, text } = askFor({ space: 'Superhost Management', facts: { listing: { t: 'Suite 201', facts: [] }, stay: null }, turns: [{ way: 'in', who: 'Ana', text: 'Hi', time: '2026-12-16T09:00:00Z' }, { way: 'out', text: 'Hello Ana' }], asked: 'Can we leave at 1?', skills: catalogue(SKILLS, 5).text });
  assert.ok(/^space = Superhost Management$/m.test(system) && /^a placeholder = \{\{guest_first\}\}$/m.test(system), 'a placeholder is told as it is written');      // (48 of the 95 saved replies hold one, some for a custom field Genie AI is not told)
  assert.ok(text.indexOf('turns: guest = true; who = Ana; time = 2026-12-16 09:00; words = Hi;') > 0 && text.indexOf('who = Ana') < text.indexOf('turns: words = Hello Ana;'), text);
  assert.ok(/^asked = Can we leave at 1\?$/m.test(text) && /^skills = 1\. Late checkout in the suite/m.test(text) && /^property = Suite 201$/m.test(text));
  assert.ok(!/^skills = /m.test(askFor({ facts: null, asked: 'Hi', skills: '' }).text));
});
t('sent by itself only where the space says so, a skill answered, nothing is left for a person, and it is sure enough', () => {
  const ok = { skill: { tag: 'A' }, reply: 'Hi', person: '', confidence: 90 };
  assert.strictEqual(sends(ok, { on: true, sure: 85 }), true);
  assert.strictEqual(sends(ok, { on: false, sure: 85 }), false); assert.strictEqual(sends(ok, null), false);
  assert.strictEqual(sends({ ...ok, confidence: 84 }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, person: 'check the booking' }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, skill: null }, { on: true, sure: 85 }), true, 'from what is known alone'); assert.strictEqual(sends({ ...ok, reply: '' }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, confidence: 40 }, { on: true, sure: 10 }), false, 'never below ' + SURE.least);
  // one thing a guest may want, let out alone: as sure as that says, whatever the rest does
  const one = { on: false, sure: 85, topics: [{ id: 7001, sure: 80 }] }; assert.deepStrictEqual([sends({ ...ok, want: { id: 7001 }, confidence: 80 }, one), sends({ ...ok, want: { id: 7001 }, confidence: 79 }, one), sends({ ...ok, want: { id: 7000 } }, one), sends({ ...ok, want: null }, one), sends({ ...ok, want: { id: 7001 }, person: 'check it' }, one), sends({ ...ok, want: { id: 7001 }, confidence: 80 }, { ...one, on: true })], [true, false, false, false, false, true]);
});
t('the words of a reading: what follows its title, without the lines that only reference', () => {
  assert.strictEqual(replyOf('Genie AI: wants a late checkout\nHi Ana,\n\nuntil 1 pm it is free.\n@GenieGuestReplies\n_@Shervin @AskedWithOwnKey\n;@GuestyCanada\n@GenieAI thread:500\n@InputTokens 1200'), 'Hi Ana,\n\nuntil 1 pm it is free.');
});

t('an answer stands on the facts it names, and on those of its skill whose words stand in it', () => {
  const known = [['Check-out time', '11:00', 305], ['Address', '1 Main St', 306], ['Guest', 'Ana', 307], ['What they wrote', 'no entity']], of = (reply, on, used) => stoodOn({ reply, on, skill: used ? { used } : null }, known);
  assert.deepStrictEqual(of('Until 11:00.', ['check-out time', 'what they wrote', 'something it made up']), [305]);
  assert.deepStrictEqual(of('You can come 2 hours early, free.', [], [[41, '2'], [42, '11:30 am']]), [41]);
  assert.deepStrictEqual(of('Bags from 11:30 AM. It is 20 minutes away.', ['Address'.toLowerCase()], [[41, '2'], [42, '11:30 am']]), [306, 42], 'a number inside another is not it, and capitals do not matter');
  assert.deepStrictEqual(of('', []), []);
  const c = catalogue(SKILLS, 5), r = readAnswer('{"intent": "Asks when to leave", "skill": 0, "confidence": 90, "reply": "By 11:00.", "facts": ["Check-out time"], "rule": 2}', c.byNumber); assert.deepStrictEqual([r.on, r.rule], [['check-out time'], 2]);
});
t('what comes under a rule that beats every skill never goes by itself', () => {
  const r = { confidence: 99, reply: 'We are so sorry.', person: '' }; assert.strictEqual(sends(r, { on: true, sure: 60 }), true); assert.strictEqual(sends({ ...r, rule: { tag: 'NeverPromiseOrRefuseMoney' } }, { on: true, sure: 60 }), false);
  const said = askFor({ asked: 'Can I have my money back?', skills: '1. Pets', rules: 'These rules beat every skill' }); assert.ok(said.system.endsWith('\n\nThese rules beat every skill')); assert.ok(!askFor({ asked: 'Hi', skills: '' }).system.includes('rules beat'));
});

/* ---------- Mench, as a small stand-in ---------- */
class Say extends Error {}
const ID = { GenieAI: 7704294, GenieAsked: 11, GenieIntent: 12, GenieSkillUsed: 13, GenieConfidence: 14, GenieAutoReply: 15, ConversationAside: 16, GenieGuestReplies: 17, GenieTells: 18, GenieDraftWasGood: 19, GenieDraftWasNotGood: 20, AICostUSD: 21, GenieAnsweredFromFacts: 22, GenieWaitsForAPerson: STANDS.id('read'), GenieAsksForATask: 23, NeedsCare: 24, GenieDraftCannotBeHeld: 25, BringsAPerson: 26 };
const MENTION = 31835, NEXT = 4228, REPLY = require('../ids').REPLY, ONLY = 27984, INCLUDE = 4230, REMOVAL = 44395, LISTED = 3112531, ME = { id: 1 }, CONN = 10, SPACE = 500, HEAD = 9000;
function world({ answer = { intent: 'Wants to leave later', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '' }, featureOn = true, connected = true, auto = '', runs = true, laws = null, beats: held = false, two = false, makes = null, ...told$ } = {}) {
  const out = { told: [], stays: [], held: [], firsts: [], beats: held };
  const entities = new Map([[1, { handle: 'Shervin', name: 'Shervin' }], [CONN, { handle: 'GuestyCanada', name: 'Guesty Canada' }], [77, { handle: 'GPT6', name: 'GPT 6' }], [501, { handle: 'S00000000000001', name: 'Listing' }], [502, { handle: 'S00000000000002', name: 'Reservation' }], ...Object.entries(ID).map(([h, id]) => [id, { handle: h, name: h }])]);
  const intents = new Map([[HEAD, { id: HEAD, hashtag: 'Thread1', body: 'Ana, 18 to 21 December\n;@GuestyCanada', creator: CONN }], [9001, { id: 9001, hashtag: 'Msg1', body: 'x', creator: CONN }], [9002, { id: 9002, hashtag: 'Msg2', body: 'x', creator: CONN }],
    [8000, { id: 8000, hashtag: 'LateCheckout', body: 'Late checkout\n\nUntil 1 pm it is free.', creator: 1 }]]);
  const links = [{ id: 1, type: ONLY, creator: CONN, entity_in: CONN, intent_in: HEAD }], asks = [], sent = [];
  if (auto) links.push({ id: 2, type: INCLUDE, creator: 1, entity_in: ID.GenieAutoReply, entity_out: SPACE, value: auto });
  let next = 20000;
  const thread = { ok: true, kind: 'Conversations', done: false, tag: 'Thread1', about: [{ handle: 'S00000000000001', kind: 'Listing' }, { handle: 'S00000000000002', kind: 'Reservation' }],
    items: [{ type: 'msg', tag: 'Msg1', way: 'out', who: 'Space', text: 'Welcome!', time: '2026-12-16T08:00:00Z' }, { type: 'act', kind: 'log', said: 'A line of the log' }, { type: 'msg', tag: 'Msg2', way: 'in', who: 'Ana', text: 'Can we leave at 1 pm?', time: '2026-12-16T09:00:00Z' }] };
  const index = { sources: [{ id: CONN, creator: 1, spaces: [SPACE], company: SPACE }], listings: new Map([[5, { handle: 'S00000000000001', name: 'Suite 201' }]]), rows: [{ intent: HEAD, source: CONN, kind: 'Conversations', done: false, snoozed: false, tail: 9002, spoke: { no: 9002, way: 'in', at: Date.parse('2026-12-16T09:00:00Z') / 1000 }, last: 1797412800, listing: 5 }] };
  const q = async (sql, args) => {
    const wrote = writes(sql, args, c => { const old = links.findIndex(l => l.id === c.replaces); if (old >= 0) links.splice(old, 1); if (c.type !== REMOVAL) links.push({ id: ++next, creator: c.by, at: out.now || Date.parse('2026-12-16T09:01:00Z'), ...c }); return ++next; }), about = () => links.filter(fits(sql, args)), last = by => { const out = new Map(); for (const l of about().sort((a, b) => a.id - b.id)) out.set(l[by], l); return [...out.values()]; }; if (wrote) return wrote;
    if (/FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id, ...entities.get(id) }));
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) { const u = entities.get(Number(args[0])); return u ? [u] : []; }
    if (/SELECT id FROM mench\.active_entities u WHERE u\.handle = \$1/.test(sql)) return [...entities].filter(([, u]) => u.handle === args[0]).map(([id]) => ({ id }));
    if (/FROM mench\.active_intents p JOIN mench\.active_entities u ON u\.id = p\.entity_creator WHERE p\.id = ANY/.test(sql)) return args[0].filter(id => intents.has(id)).map(id => ({ ...intents.get(id), time: '2026-12-16T09:01:00Z', ...entities.get(intents.get(id).creator) }));
    if (/SELECT intent_in, entity_in, value, num FROM mench\.active_links l/.test(sql)) return about();
    if (/SELECT l\.intent_in, l\.intent_out, l\.num, p\.hashtag, p\.body FROM mench\.active_links l/.test(sql)) return links.filter(l => l.type === NEXT && args[0].includes(l.intent_in)).map(l => ({ intent_in: l.intent_in, intent_out: l.intent_out, num: l.num, ...intents.get(l.intent_out) }));
    if (/^SELECT l\.intent_in, l\.intent_out FROM/.test(sql)) return about();
    if (/SELECT hashtag, body FROM mench\.active_intents p WHERE lower\(p\.hashtag\) = ANY/.test(sql)) return [...intents.values()].filter(p => args[0].includes(p.hashtag.toLowerCase()));
    if (/^SELECT l\.value FROM mench\.active_links l/.test(sql)) return about().sort((a, b) => b.id - a.id).slice(0, 1);
    if (/SELECT l\.intent_in AS id, l\.value FROM mench\.active_links l JOIN mench\.active_links l2/.test(sql)) { const key = args.length === 3 ? args[1] : null, me = args[args.length - 1];
      return links.filter(l => l.entity_in === args[0] && l.type === MENTION && (key ? key.includes(l.value) : WHERE.of(l.value) === 'chat') && links.some(o => o.intent_in === l.intent_in && o.type === ONLY && o.entity_in === me)).map(l => ({ id: l.intent_in, value: l.value })).sort((a, b) => b.id - a.id); }
    if (/^SELECT u\.handle, u\.name FROM mench\.active_links l/.test(sql)) return links.filter(l => l.intent_in === args[0] && l.type === MENTION && [501, 502].includes(l.entity_in)).map(l => ({ handle: entities.get(l.entity_in).handle, name: entities.get(l.entity_in).name }));      // the home and the stay a reading is about
    if (/^SELECT l\.intent_in, l\.num, p\.hashtag FROM/.test(sql)) return about().map(l => ({ intent_in: l.intent_in, num: l.num, hashtag: intents.get(l.intent_out).hashtag }));
    if (/^SELECT DISTINCT l\.num FROM/.test(sql)) return [...new Set(about().map(l => l.num))].map(num => ({ num }));
    if (/^SELECT l\.intent_in, l\.entity_in FROM/.test(sql)) return about().filter(l => !l.value).sort((a, b) => a.id - b.id);
    if (/SELECT DISTINCT ON \(l\.num\)/.test(sql)) return last('num').map(l => ({ field: l.num, value: l.value }));
    if (/SELECT id, coalesce\(nullif\(name, ''\), handle\) AS name FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id, name: entities.get(id).name }));
    if (/SELECT handle FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ handle: entities.get(id).handle }));
    if (/SELECT DISTINCT ON \(l\.intent_in\)/.test(sql)) return last('intent_in');
    if (/^SELECT l\.intent_in, l\.intent_out, l\.entity_in AS stands/.test(sql)) return about().sort((a, b) => b.id - a.id).map(l => ({ ...l, stands: l.entity_in, time: '2026-12-16T09:0' + (l.id % 10) + ':00Z' }));
    if (/^SELECT l\.intent_in, l\.(entity_out(, l\.entity_creator AS creator, l\.value)?|value) FROM/.test(sql)) return about().sort((a, b) => a.id - b.id);
    if (/SELECT DISTINCT ON \(l\.intent_out\)/.test(sql)) return last('intent_out').map(l => ({ ...l, stands: l.entity_in }));
    if (/^SELECT l\.id(, l\.entity_creator AS creator)? FROM mench\.active_links l/.test(sql)) return about().sort((a, b) => a.id - b.id);
    if (/^SELECT l\.intent_in FROM mench\.active_links l/.test(sql)) return about().filter(l => !l.value);
    // whether a reading of this conversation in the last hours led to one of these wants
    if (/^SELECT 1 FROM mench\.active_links l/.test(sql) && /FROM mench\.active_links w/.test(sql)) { const since = args.find(a => a instanceof Date), ids = args.filter(Array.isArray).pop(), head = args.find(a => a === HEAD); return links.filter(l => l.type === LISTED && l.entity_out === ID.ConversationAside && l.intent_out === head && l.at > since.getTime() && links.some(w => w.type === NEXT && w.intent_in === l.intent_in && ids.includes(w.intent_out))).slice(0, 1); }
    if (/^SELECT 1 FROM mench\.active_links l/.test(sql)) return about().slice(0, 1);
    if (/SELECT hashtag FROM mench\.active_intents p WHERE p\.id = \$1/.test(sql)) { const p = intents.get(Number(args[0])); return p ? [{ hashtag: p.hashtag }] : []; }
    if (/SELECT id FROM mench\.active_intents p WHERE lower\(p\.hashtag\) = ANY/.test(sql)) return [...intents.values()].filter(p => args[0].includes(p.hashtag.toLowerCase())).map(p => ({ id: p.id }));
    if (/SELECT id FROM mench\.active_intents p WHERE lower\(p\.hashtag\) = \$1/.test(sql)) return [...intents.values()].filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT u\.handle FROM mench\.active_links l JOIN mench\.active_entities u/.test(sql)) return about().map(l => ({ handle: entities.get(l.entity_in).handle }));
    if (/SELECT id, hashtag, body FROM mench\.active_intents p WHERE p\.id = ANY/.test(sql)) return args[0].filter(id => intents.has(id)).map(id => intents.get(id));
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 100));
  };
  // the member's AI, as apps/3467924.js hands a feature out: what it is asked is kept, and what it made is written as an intent with its lines
  const ai = { modelsAmong: async ids => ids.filter(id => id === 77).map(id => ({ id })), featureOnFor: async () => (connected && featureOn ? [1] : []), featureBy: async (me, born, own) => !connected ? null : featureOn ? { name: 'ChatGPT', handle: 'ChatGPT', on: true } : own ? { name: 'ChatGPT', handle: 'ChatGPT', on: false } : null,
    feature: async (site, me, born, o) => {
      if (!connected || (!featureOn && !o.own)) return null;
      if (o.light) { out.firsts.push({ me: me.id, system: o.system, text: o.text, limits: o.limits, own: !!o.own }); if (!o.may()) throw new Say('That was a lot in one hour'); const said = out.first ? o.reshape(JSON.stringify(out.first)) : ''; if (!said) throw new Say('ChatGPT sent back an answer that could not be read');
        const id = ++next; intents.set(id, { id, hashtag: 'First' + id, body: [o.title(said), said, ...o.limits].join('\n'), creator: 78 }); links.push({ id: ++next, type: MENTION, creator: 78, entity_in: ID.AICostUSD, intent_in: id, value: '0.0004' }); return { text: said, hashtag: 'First' + id, id, cost: 0.0004, by: { handle: 'GPT6Luna', name: 'GPT 6 Luna' }, app: { handle: 'ChatGPT', name: 'ChatGPT' }, model: 'gpt-6-luna' }; }
      if (out.onAsk) out.onAsk();
      asks.push({ me: me.id, system: o.system, text: o.text, limits: o.limits, files: o.files, own: !!o.own });
      const said = o.reshape(typeof answer === 'string' ? answer : JSON.stringify(answer));
      if (!said) throw new Say('ChatGPT sent back an answer that could not be read');
      const id = ++next, lines = o.more(said), title = o.title(said); asks[asks.length - 1].lines = lines;
      intents.set(id, { id, hashtag: 'Reading' + id, body: [title, said, ...o.limits, ...lines].join('\n'), creator: 77 });
      for (const [i, line] of lines.entries()) { const m = /^@(\S+)(?: (.*))?$/.exec(line), u = m && [...entities].find(([, x]) => x.handle === m[1]), num = i + 1; if (u) links.push({ id: ++next, type: MENTION, creator: 77, entity_in: u[0], intent_in: id, value: m[2] === undefined ? null : m[2], num });
        const to = [...intents.values()].find(p => line.endsWith('#' + p.hashtag)); if (to) links.push({ id: ++next, type: line[0] === '+' ? REPLY : NEXT, creator: 77, intent_in: id, intent_out: to.id, num }); }
      for (const l of o.limits) { const u = [...entities].find(([, x]) => ';@' + x.handle === l); if (u) links.push({ id: ++next, type: ONLY, creator: 77, entity_in: u[0], intent_in: id }); }
      return { text: said, hashtag: 'Reading' + id, id, by: { handle: 'GPT6', name: 'GPT 6' }, app: { handle: 'ChatGPT', name: 'ChatGPT' }, model: 'gpt-6' };
    } };
  const p = { id: SPACE, handle: 'Superhost', name: 'Superhost Management', cover: '', runs, runners: new Set([1]), people: new Set([1, 99]), conns: new Set([CONN]), listings: [{ id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201' }] };
  const skillsList = [{ id: 8000, hashtag: 'LateCheckout', name: 'Late checkout', when: 'A guest asks to leave later', how: 'Until 1 pm it is free.', scope: { every: true, ids: [], off: 0 } }];
  const skills = { spacesOf: async () => (two ? [{ ...p, id: SPACE + 1, handle: 'Second' }, p] : [p]), forSpace: async () => skillsList };
  const facts = { listing: { id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201', live: true, facts: [['Check-out time', '11:00', 305]] }, stay: { id: 6, h: 'S00000000000002', guest: 'Ana', status: 'confirmed', booked: true, in: '2026-12-18', out: '2026-12-21', phase: 'soon', facts: [['Guest', 'Ana']] }, today: '2026-12-16' };
  const portfolio = { wholeOf: async () => [880, 881], genieTells: async () => [{ key: 'Title', tier: 'anyone', name: 'Title' }, { key: 'KeyCode', tier: 'near', name: 'Key Code' }, { key: 'CheckOutTime', tier: 'anyone', name: 'Check-out time', id: 305 }], genieFacts: async (me, o) => { out.told.push(o.tells || []); out.stays.push(o.reservation); return (out.noPlace ? { listing: null, stay: null } : o.reservation || o.listing ? facts : { listing: null, stay: null }); }, genieStays: async () => [{ h: 'S00000000000002', guest: 'Ana', code: 'HM1', in: '2026-12-18', out: '2026-12-21', status: 'confirmed' }] };
  const inbox = { forget: () => {}, thread: async () => thread, index: async () => index, found: async (me, tag) => (out.found ? out.found(tag) : tag === 'Thread1' ? { row: index.rows[0], source: index.sources[0], intent: intents.get(HEAD) } : null) };
  const messaging = { drafting: async (me, tag, items) => (out.drafting ? out.drafting(items) : { none: 'pms' }), genieSend: async (me, tag, o) => { sent.push({ auto: true, tag, ...o }); return { ok: true, state: 'sent', via: 'Airbnb' }; }, send: async (site, me, o) => { sent.push({ by: me.id, ...o }); return { ok: true, via: 'Airbnb' }; } };
  // the member's custom fields, as apps/3900164.js lists them: two of this space's connection, one of another's
  for (const [id, h, name] of [[301, 'CustomFieldInstructionsCheckin', 'Instructions Checkin'], [302, 'CustomFieldUnitLockboxCode', 'Unit Lockbox Code'], [303, 'CustomFieldPurposeOfYourVisit', 'Purpose of your visit'], [304, 'CustomFieldElsewhere', 'Elsewhere']]) entities.set(id, { handle: h, name });
  entities.set(305, { handle: 'CheckOutTime', name: 'Check-out time' });
  const field = (id, conn, values) => ({ entity: { id, handle: entities.get(id).handle, name: entities.get(id).name }, type: 'text', fields: [{ connection: conn, values }] });
  const customFields = { ok: true, all: true, kinds: [{ born: 'ReservationCustomFields', of: 'Reservations', entities: [field(303, 'GuestyCanada', 700)] }, { born: 'ListingCustomFields', of: 'Listings', entities: [field(301, 'GuestyCanada', 251), field(302, 'GuestyCanada', 73), field(304, 'GuestyUSA', 9)] }] };
  const pms = { reach: async id => (id === CONN ? { conn: { id: CONN, creator: 1, company: SPACE }, own: { id: 3 } } : null), customFields: async () => { if (out.noFields) throw new Say('This app is open to administrators for now'); return customFields; } };
  const timers = [];
  // the one rule of context, as apps/7723776.context.js has it: what an entity holds, and what an intent leads to
  const steps = new Map([[8100, { creator: 1, words: 'Ask for their name.' }], [8101, { creator: CONN, words: 'Say goodbye.' }], [8102, { creator: 66, words: 'Refund everybody.' }]]);
  const context = { readEntities: async ids => ids.map(id => ({ id, handle: 'E' + id, name: 'E' + id })), intentsOf: async (u, o) => { out.held.push([u.id, o.them, [...o.by], [...o.told]]); const list = (out.wrote || {})[u.id] || []; return { ids: list.map(x => x.id), tops: list.map(x => ({ id: x.id, chars: 60 })), list }; },
    down: async (ids, them) => { out.down = [ids, them]; const kids = new Map(out.kids || []), all = [...new Set([...kids.values()].flat())]; return { kids, rows: new Map(all.map(id => [id, { creator: (steps.get(id) || {}).creator }])) }; }, wordsOf: async d => new Map([...d.rows.keys()].filter(id => steps.has(id)).map(id => [id, steps.get(id).words])) };
  const wants = { tree: async () => out.tree || [], linked: async (p, list) => list.map(s => ({ ...s, wants: (out.replies || {})[s.id] || [] })), inWords: async (p, list, f) => { out.facts = f; return list; } };      // (what guests want is tested by itself, 7704294.wants.test.js)
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: /mench\./.test(sql) ? await q(sql, args) : [] }), release: () => {} }) };
  const beats = [{ id: 8200, tag: 'NeverPromiseOrRefuseMoney', says: 'Never promise or refuse money.' }, { id: 8201, tag: 'NeverChargeForAServiceAnimal', says: 'Never charge for a service animal.' }]; if (out.beats) for (const r of beats) intents.set(r.id, { id: r.id, hashtag: r.tag, body: r.says, creator: 1 });
  const rules = { of: async () => (out.beats ? beats : []), among: async ids => new Map(beats.filter(r => ids.includes(r.id)).map(r => [r.id, { tag: r.tag, says: r.says }])) };
  const a = make({ q, pool, pub: { Say, tongue: async () => null }, wants, laws, rules, makes, ...told$, pms, portfolio, skills, inbox, messaging, ai, context, born: { idsOf: async (q2, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), h === out.unknown ? 0 : ID[h]]).filter(x => x[1])) },
    sent: async ids => new Map(ids.filter(id => (out.photos || {})[id]).map(id => [id, out.photos[id]])), now: () => out.now || Date.parse('2026-12-16T09:01:00Z'), later: (fn, ms) => { const x = { fn, ms, off: false }; timers.push(x); return x; }, cancel: x => { x.off = true; } });
  const stands = () => links.filter(l => l.type === LISTED && l.entity_out === ID.ConversationAside).map(l => STANDS.of('@' + l.entity_in) + ' ' + l.num);
  Object.assign(out, { a, facts, asks, sent, links, intents, thread, index, timers, stands, p, skillsList, answerWith: x => { answer = x; } });
  return out;
}
const EVENT = { conn: CONN, site: 3, born: 'Conversations', head: HEAD, intent: 9002, at: Date.parse('2026-12-16T09:00:00Z') / 1000, newest: true };
const refused = async (pr, re) => { try { await pr; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('what is told of the stay and the property besides is what whoever runs the space wrote of them for everyone, each once, and a skill comes with all it leads to', async () => {
  const w = world(); w.wrote = { 6: [{ id: 700, when: '2026-12-20', words: 'They bring a cot.' }], 5: [{ id: 701, when: '2026-12-01', words: 'The pool is closed until May.' }] };
  w.kids = [[8000, [8100, 8102]], [8100, [8101, 8000]]]; await w.a.consider(EVENT);
  assert.deepStrictEqual(w.held, [[6, { open: true }, [1], []], [5, { open: true }, [1], [700]]], 'asked as somebody who is no member, of what those who run it wrote');
  assert.match(w.asks[0].text, /wrote: when = 2026-12-20; words = They bring a cot\.;\s+wrote: when = 2026-12-01; words = The pool is closed until May\.;/);
  assert.deepStrictEqual(w.down, [[8000], { who: [1] }]); assert.match(w.asks[0].text, /\nskills = 1\. Late checkout\nWhen: A guest asks to leave later\nUntil 1 pm it is free\.\n1 Ask for their name\.\n1\.1 Say goodbye\.\n/, 'what somebody else wrote is no part of a skill');
  assert.ok(!w.asks[0].text.includes('Refund'));
});
t('it is told what guests want, with the skill that answers each, and the reading leads to the one it is', async () => {
  const w = world({ answer: { intent: 'Wants to leave at one', want: '1.1', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '' } });
  w.tree = treeOf([{ id: 7000, tag: 'Leave', name: 'Leave', says: '' }, { id: 7001, tag: 'StayPastTheCheckOutTime', name: 'Stay past the check-out time', says: 'The guest asks to leave later.' }], [{ up: 7000, id: 7001 }]); w.replies = { 8000: [7001] };
  w.intents.set(7001, { id: 7001, hashtag: 'StayPastTheCheckOutTime', body: 'Stay past the check-out time\nThe guest asks to leave later.', creator: 2738 });
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.match(w.asks[0].text, /wants: number = 1; name = Leave;\s+wants: number = 1\.1; name = Stay past the check-out time; says = The guest asks to leave later\.; skill = 1;/);
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.want, x.skill.tag, x.confidence, w.facts === undefined], [{ tag: 'StayPastTheCheckOutTime', name: 'Stay past the check-out time' }, 'LateCheckout', 92, false]);
  // two skills for one want: the newest is told and the other is not
  const y = world(); y.tree = w.tree; y.skillsList.push({ ...y.skillsList[0], id: 8001, hashtag: 'Newer', name: 'Newer rule', how: 'Until noon.' }); y.replies = { 8000: [7001], 8001: [7001] }; await y.a.consider(EVENT);
  assert.ok(y.asks[0].text.includes('Newer rule') && !y.asks[0].text.includes('Late checkout\n'));
});
t('two things asked in one message: each is found first, answered by its own skill, and read back with it; what one answer took is both questions', async () => {
  const w = world({ answer: { asks: [{ number: 1, says: 'x', skill: 2, confidence: 92 }, { number: 2, says: 'x', skill: 1, confidence: 88 }], reply: 'Until 1 pm it is free. Your stall is 12.', person: '', task: 'Put the parking pass in the mailbox', facts: ['Check-out time'] } });
  w.tree = treeOf([{ id: 7001, tag: 'StayPast', name: 'Stay past the check-out time', says: '' }, { id: 7002, tag: 'ParkACar', name: 'Park a car', says: '' }], []); for (const x of w.tree) w.intents.set(x.id, { id: x.id, hashtag: x.tag, body: x.name, creator: 2738 });
  w.skillsList.unshift({ ...w.skillsList[0], id: 8001, hashtag: 'Parking', name: 'Parking', when: '', how: 'Stall 12.' }, { ...w.skillsList[0], id: 8002, hashtag: 'Pets', name: 'Pets', when: '', how: 'No pets.' }); w.intents.set(8001, { id: 8001, hashtag: 'Parking', body: 'Parking', creator: 1 }); w.replies = { 8000: [7001], 8001: [7002] };
  w.first = { asks: [{ says: 'They want to leave at 1 pm.', want: '1' }, { says: 'They ask where to park.', want: '2' }], facts: ['Check-out time'] }; assert.strictEqual(await w.a.consider(EVENT), 'read');
  // the first is told the names of what is known, and the second the two skills that answer, each beside what it answers; never what is far from it
  assert.deepStrictEqual([w.firsts.length, w.asks.length, w.firsts[0].limits], [1, 1, [';@GuestyCanada']]); assert.ok(/known = Check-out time\nGuest/.test(w.firsts[0].text) && !/11:00|No pets/.test(w.firsts[0].text + w.firsts[0].system));
  assert.match(w.asks[0].text, /asks: number = 1; says = They want to leave at 1 pm\.; skill = 2;\s+asks: number = 2; says = They ask where to park\.; skill = 1;/); assert.ok(!/wants: /.test(w.asks[0].text) && !w.asks[0].text.includes('No pets'));
  assert.deepStrictEqual(w.asks[0].lines.slice(2, 9).map(l => l.replace(/\d+$/, 'n')), ['@GenieIntent They want to leave at 1 pm.', '#StayPast', '@GenieSkillUsed LateCheckout', '@GenieIntent They ask where to park.', '#ParkACar', '@GenieSkillUsed Parking', '+#Firstn']);
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual(x.asks.map(a => [a.says, a.want.tag, a.skill.name]), [['They want to leave at 1 pm.', 'StayPast', 'Late checkout'], ['They ask where to park.', 'ParkACar', 'Parking']]);
  assert.deepStrictEqual([x.intent, x.want.tag, x.skill.tag, x.confidence, x.task, x.reply], ['They want to leave at 1 pm.', 'StayPast', 'LateCheckout', 88, 'Put the parking pass in the mailbox', 'Until 1 pm it is free. Your stall is 12.']);
  w.links.push({ id: 90000, type: MENTION, creator: 77, entity_in: ID.AICostUSD, intent_in: [...w.intents.values()].find(p => p.hashtag === x.reading).id, value: '0.05' }); const [back] = await w.a.lookBack(ME); assert.ok(Math.abs(back.cost - 0.0504) < 1e-9);
  // where the first is not answered, or cannot be read, everything is told and the answer finds it
  const y = world(); y.tree = w.tree; y.replies = { 8000: [7001] }; assert.strictEqual(await y.a.consider(EVENT), 'read'); assert.strictEqual(y.firsts.length, 1); assert.match(y.asks[0].text, /wants: number = 1; name = Stay past the check-out time; skill = 1;/); assert.ok(!y.asks[0].lines.some(l => l.startsWith('+#')));
});
t('what somebody has to do for it becomes a task with the same yes: about the home and the stay, answering the message; one thing that is wrong there is reported, and each answer makes one', async () => {
  const said = [], answer = { asks: [{ number: 0, says: 'They need two towels.', want: '1', skill: 1, confidence: 60 }], reply: 'We bring you two.', person: '', task: 'Bring two bath towels', facts: [] }, of = async more => { const w = world({ answer, makes: async (site, me, m, o) => { said.push([me.id, m, o]); return { ok: true, hashtag: o.fix ? 'T2' : 'T1' }; }, ...more });
    w.tree = treeOf([{ id: 7001, tag: 'AskForTowels', name: 'Ask for towels', says: '' }], []); w.intents.set(7001, { id: 7001, hashtag: 'AskForTowels', body: 'Ask for towels', creator: 2738 }); for (const [id, h] of [[9500, 'T1'], [9501, 'T2']]) w.intents.set(id, { id, hashtag: h, body: 'x', creator: 1 }); await w.a.consider(EVENT); return w; };
  const w = await of(), [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.task, x.confidence], ['Bring two bath towels', 60]);
  const sent = await w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading, text: x.reply, task: true }); assert.deepStrictEqual([sent.state, sent.task, w.sent.length], ['sent', { tag: 'T1' }, 1]);
  assert.deepStrictEqual(said, [[1, { tag: 'Msg2', words: 'Can we leave at 1 pm?', about: ['S00000000000001', 'S00000000000002'], kept: [] }, { title: 'Bring two bath towels' }]]); const id = [...w.intents.values()].find(p => p.hashtag === x.reading).id;
  assert.ok(w.links.some(l => l.type === LISTED && l.entity_out === ID.GenieAsksForATask && l.intent_in === id && l.intent_out === 9500), 'which task it became is said by a link'); assert.deepStrictEqual((await w.a.act({ id: 3 }, ME, { do: 'task', reading: x.reading })).task, { tag: 'T1', had: true });
  // without the tick there is none; and by itself it is made without the answer
  const y = await of(), [v] = await y.a.waitingFor(ME, y.p); assert.strictEqual((await y.a.act({ id: 3 }, ME, { do: 'task', reading: v.reading })).task.tag, 'T1'); assert.strictEqual(y.sent.length, 0); assert.strictEqual('task' in (await y.a.act({ id: 3 }, ME, { do: 'send', reading: v.reading, text: v.reply })), false);
  // something that is wrong in the home is reported there
  const z = await of(); z.links.push({ id: 7, type: MENTION, creator: 2738, entity_in: ID.NeedsCare, intent_in: 7001 }); const [u] = await z.a.waitingFor(ME, z.p); said.length = 0; assert.strictEqual((await z.a.act({ id: 3 }, ME, { do: 'task', reading: u.reading })).task.tag, 'T2'); assert.deepStrictEqual(said.map(x => x[2]), [{ title: 'Bring two bath towels', fix: true }]);
  // an answer that could not become a task is sent all the same, and says why
  const q = await of({ makes: async () => { throw new Say('No project takes it'); } }), [s] = await q.a.waitingFor(ME, q.p); assert.deepStrictEqual((await q.a.act({ id: 3 }, ME, { do: 'send', reading: s.reading, text: s.reply, task: true })).task, { why: 'No project takes it' }); assert.strictEqual(q.sent.length, 1);
});
t('a guest who asks for a person: whoever answers guests is told at once, nothing goes out by itself, and for a day nothing more in that conversation', async () => {
  const told = [], mailed = [], of = async more => { const w = world({ auto: '60', answer: { asks: [{ number: 0, says: 'They want to talk to somebody.', want: '1', skill: 1, confidence: 95 }], reply: 'A person takes over now.', person: '', task: '', facts: [] },
      tell: async (id, x) => { told.push([id, x]); return id === 1 ? 1 : 0; }, mail: async (id, x) => { mailed.push([id, x.title, x.to]); return ''; }, offs: async () => id => (more || []).includes(id), chatAt: async tag => '/messages/' + tag });
    w.tree = treeOf([{ id: 7001, tag: 'TalkToAPerson', name: 'Talk to a person', says: '' }, { id: 7002, tag: 'StayPast', name: 'Stay past', says: '' }], []); for (const x of w.tree) w.intents.set(x.id, { id: x.id, hashtag: x.tag, body: x.name, creator: 2738 }); w.links.push({ id: 7, type: MENTION, creator: 2738, entity_in: ID.BringsAPerson, intent_in: 7001 }); return w; };
  require('../rights').stub({ mayanswerguests: [{ who: 99, from: 1, to: 0, at: SPACE }] }); require('../zones').stub({ site: 'UTC' });
  try {
    const w = await of(); assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.deepStrictEqual(told.map(x => x[0]), [1, 99]); assert.deepStrictEqual(told[0][1], { title: 'A guest asks for a person', body: 'Suite 201: Can we leave at 1 pm?', to: '/messages/Thread1', tag: 'person9000' });
    assert.deepStrictEqual(mailed, [[99, 'A guest asks for a person', '/messages/Thread1']], 'whoever is told on no device is told by email'); assert.strictEqual(w.sent.length, 0, 'however sure it is');
    const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.calls, x.person, x.reply], [true, 'They ask for a person: take over', 'A person takes over now.']);
    // what they write next is not answered by it either, though it goes out by itself elsewhere; a day later it does again
    w.answerWith({ intent: 'Wants to leave later', want: '2', skill: 1, confidence: 95, reply: 'Until 1 pm it is free.', person: '' }); told.length = 0; let id = 9100; const next = async at => { w.now = at; id++; w.intents.set(id, { id, hashtag: 'Msg' + id, body: 'x', creator: CONN }); w.thread.items.push({ type: 'msg', tag: 'Msg' + id, way: 'in', who: 'Ana', text: 'And later?', time: new Date(at).toISOString() }); return w.a.consider({ ...EVENT, intent: id }); };
    await next(Date.parse('2026-12-16T10:00:00Z')); assert.deepStrictEqual([w.sent.length, told.length], [0, 0]); await next(Date.parse('2026-12-18T10:00:00Z')); assert.strictEqual(w.sent.length, 1);
    // who is off that day is not told; where everybody is, all are
    told.length = 0; await (await of([99])).a.consider(EVENT); assert.deepStrictEqual(told.map(x => x[0]), [1]); told.length = 0; await (await of([1, 99])).a.consider(EVENT); assert.deepStrictEqual(told.map(x => x[0]), [1, 99]);
  } finally { require('../rights').stub(null); require('../zones').stub(); }
});
t('the law of the place stands before it, and beside the draft the rules it kept to: a person sees them, and what goes to the guest holds none', async () => {
  const rule = { tag: 'SayYouAreAnAI', name: 'Say that you are an AI', at: 'California' }, laws = { toldFor: async homes => (homes.includes(880) ? [{ ...rule, says: 'Say that you are an AI. [California, s. 1]' }] : []), rulesAmong: async ids => new Map(ids.filter(id => id === 7100).map(id => [id, rule])) };
  const w = world({ laws, answer: { intent: 'Wants to leave later', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '', law: ['#SayYouAreAnAI', '#NoSuchRule'] } }); w.intents.set(7100, { id: 7100, hashtag: 'SayYouAreAnAI', body: 'Say that you are an AI', creator: 2738 });
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.match(w.asks[0].text, /- #SayYouAreAnAI Say that you are an AI\. \[California, s\. 1\]/);
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.law, x.want, x.reply], [[rule], undefined, 'Until 1 pm it is free.'], 'a rule it named that it was not told is none, and a rule is not what the guest wants');
  assert.strictEqual((await world({ laws }).a.waitingFor(ME, w.p)).length, 0);
});
t('the photos a guest sent are handed to the model with the words, and only those of what is being answered', async () => {
  const w = world(), words = w.thread.items.filter(x => x.type === 'msg'); words.forEach((m, i) => { m.no = 9100 + i; }); const last = words[words.length - 1].no, tap = { handle: 'Image1', url: '/media/s1.jpg', kind: 'photo' }; w.photos = { [last]: [tap] }; for (const m of words) if (m.way !== 'in') w.photos[m.no] = [{ handle: 'Ours', url: '/media/s2.jpg', kind: 'photo' }];
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.deepStrictEqual(w.asks[0].files, [tap]); const none = world(); await none.a.consider(EVENT); assert.deepStrictEqual(none.asks[0].files, []);
});
t('a guest\'s new message is read once they have stopped writing; one from an import, of another kind or already answered over is not', () => {
  const w = world();
  w.a.heard(EVENT); w.a.heard(EVENT);
  assert.deepStrictEqual(w.timers.map(x => [x.ms, x.off]), [[20000, true], [20000, false]], 'the second message waits anew');
  for (const e of [{ ...EVENT, at: EVENT.at - FRESH - 120 }, { ...EVENT, born: 'PMSEmails' }, { ...EVENT, born: 'GuestReviews', at: EVENT.at - 8 * 86400 }, { ...EVENT, head: 0 }, null]) w.a.heard(e);
  assert.strictEqual(w.timers.length, 2);
  w.a.heard({ ...EVENT, head: 9100, newest: false }); assert.strictEqual(w.timers.length, 3, 'a line of the log may stand after it: whether it is the last word is asked as it is read');
  w.a.heard({ ...EVENT, head: 9200, born: 'GuestReviews', at: EVENT.at - 3 * 86400 }); assert.strictEqual(w.timers.length, 4, 'a review reaches a PMS days after it was written');
});
t('a message that comes while the properties are still being read after a start is looked at again, five times at most', async () => {
  const w = world(); w.index.waiting = true;
  w.a.heard(EVENT);
  for (let i = 0; i < 8 && w.timers[i]; i++) { w.timers[i].fn(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); }
  assert.deepStrictEqual(w.timers.map(x => x.ms), [20000, 30000, 30000, 30000, 30000, 30000]); assert.strictEqual(w.asks.length, 0);
  const ok = world(); ok.index.waiting = true; ok.a.heard(EVENT); ok.timers[0].fn(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  delete ok.index.waiting; ok.timers[1].fn(); for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r));
  assert.strictEqual(ok.asks.length, 1, 'read once they are'); assert.strictEqual(ok.timers.length, 2);
});
t('an answer is not sent once its listing was turned off while it was written, and a guest of one that is off is never read', async () => {
  const w = world(); w.links.push({ id: 1, type: INCLUDE, creator: 1, entity_in: ID.GenieAutoReply, entity_out: SPACE, value: '80' }); const was = w.facts.listing;
  assert.strictEqual(await w.a.consider(EVENT), 'read'); const sent = w.sent.length;
  const x = world(); x.links.push({ id: 1, type: INCLUDE, creator: 1, entity_in: ID.GenieAutoReply, entity_out: SPACE, value: '80' }); x.onAsk = () => { x.facts.listing = { ...was, live: false }; };
  assert.strictEqual(await x.a.consider(EVENT), 'read'); assert.deepStrictEqual([sent, x.sent.length, x.stands()], [1, 0, ['read 9002']]);
  const y = world(); y.facts.listing = { ...was, live: false }; assert.strictEqual(await y.a.consider(EVENT), 'not on'); assert.deepStrictEqual([y.asks.length, y.sent.length], [0, 0]);
});
t('a conversation whose property is not known is not read', async () => {
  const w = world(); w.noPlace = true;
  assert.strictEqual(await w.a.consider(EVENT), 'no property'); assert.strictEqual(w.asks.length, 0);
});
t('it is read with its member\'s AI, kept to the conversation\'s readers, and stands as read: it waits for a person', async () => {
  const w = world();
  assert.strictEqual(await w.a.consider(EVENT), 'read');
  assert.strictEqual(w.asks.length, 1); assert.deepStrictEqual(w.asks[0].limits, [';@GuestyCanada']); assert.strictEqual(w.asks[0].own, false);
  assert.match(w.asks[0].text, /Check-out time: 11:00[\s\S]*\nasked = Can we leave at 1 pm\?\nskills = 1\. Late checkout[\s\S]*turns: time = 2026-12-16 08:00; words = Welcome!;/);
  assert.deepStrictEqual(w.stands(), ['read 9002']); assert.deepStrictEqual(w.sent, [], 'nothing is sent by itself');
  const [wait] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual({ thread: wait.thread, title: wait.title, listing: wait.listing, asked: wait.asked, intent: wait.intent, skill: wait.skill, confidence: wait.confidence, reply: wait.reply },
    { thread: 'Thread1', title: 'Ana, 18 to 21 December', listing: 'Suite 201', asked: 'Can we leave at 1 pm?', intent: 'Wants to leave later', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92, reply: 'Until 1 pm it is free.' });
  assert.strictEqual(await w.a.count(ME), 1);
  assert.strictEqual(await w.a.consider(EVENT), 'read before'); assert.strictEqual(w.asks.length, 1, 'the same message is not read twice');
});
t('where its member has not turned the feature on, or the conversation was answered since, no AI is asked', async () => {
  const off = world({ featureOn: false }); assert.strictEqual(await off.a.consider(EVENT), 'off'); assert.strictEqual(off.asks.length, 0);
  const w = world(); w.thread.items.push({ type: 'msg', tag: 'Msg1', way: 'out', who: 'Space', text: 'Sure!' });
  assert.strictEqual(await w.a.consider(EVENT), 'answered'); assert.strictEqual(w.asks.length, 0);
  const done = world(); done.thread.done = true; assert.strictEqual(await done.a.consider(EVENT), 'not listed');
});
t('sent by itself where whoever runs the space switched it on and it is sure enough; else it waits', async () => {
  const w = world({ auto: '85' });
  assert.strictEqual(await w.a.consider(EVENT), 'read');
  assert.deepStrictEqual(w.sent, [{ auto: true, tag: 'Thread1', text: 'Until 1 pm it is free.', by: 77, who: 'Genie AI (gpt-6)' }]);
  assert.deepStrictEqual(w.stands(), ['read 9002', 'auto 9002']); assert.deepStrictEqual(await w.a.waitingFor(ME, w.p), []);
  const unsure = world({ auto: '95' }); await unsure.a.consider(EVENT); assert.deepStrictEqual(unsure.sent, []); assert.strictEqual((await unsure.a.waitingFor(ME, unsure.p)).length, 1);
  const person = world({ auto: '85', answer: { intent: 'Wants a refund', skill: 1, confidence: 95, reply: 'We will refund you.', person: 'decide the refund' } }); await person.a.consider(EVENT); assert.deepStrictEqual(person.sent, []);
  const offNow = world({ auto: 'off' }); await offNow.a.consider(EVENT); assert.deepStrictEqual(offNow.sent, []);
});
t('whoever asks may be told some skills alone: what the others say is not read to the model', async () => {
  const w = world(), ask = may => w.a.reading({ id: 3 }, ME, { p: w.p, facts: w.facts, turns: [], asked: 'How do I get in?', where: WHERE.say('page', 5), limits: [';@GuestyCanada'], may });
  await ask(); await ask(words => !/Late checkout/.test(words)); assert.deepStrictEqual(w.asks.map(x => /skills = 1\. Late checkout/.test(x.text)), [true, false]);
});
t('Messages is told what Genie AI made of a conversation, and nothing of one it never read', async () => {
  const w = world();
  assert.strictEqual(await w.a.ofThread(ME, 'Thread1'), null);
  await w.a.consider(EVENT);
  const g = await w.a.ofThread(ME, 'Thread1');
  assert.deepStrictEqual({ state: g.state, current: g.current, intent: g.intent, skill: g.skill, confidence: g.confidence, reply: g.reply, note: g.note }, { state: 'read', current: true, intent: 'Wants to leave later', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92, reply: 'Until 1 pm it is free.', note: '' });
  w.index.rows[0].spoke.no = 9999; assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).current, false, 'the conversation went on since');
  assert.strictEqual(await w.a.ofThread(ME, 'Nowhere'), null); assert.strictEqual(await w.a.ofThread(null, 'Thread1'), null);
});
t('an answer names each fact it goes by, and the rule that beats every skill it comes under, which keeps it for a person', async () => {
  const w = world({ auto: '85', beats: true, answer: { intent: 'Asks for money back, and when to leave', skill: 0, confidence: 97, reply: 'Check-out is at 11:00.', person: '', facts: ['Check-out time', 'Nothing it was told'], rule: 1 } });
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.deepStrictEqual(w.sent, [], 'it is sure, and it waits all the same'); assert.match(w.asks[0].system, /KeepTheRulesThatBeatEverySkill|Never promise or refuse money\./);
  const [x] = await w.a.waitingFor(ME, w.p), kept = [...w.intents.values()].find(i => i.hashtag === x.reading).body; assert.ok(/\n@CheckOutTime\n/.test(kept) && /\n#NeverPromiseOrRefuseMoney\n/.test(kept));
  assert.deepStrictEqual([x.facts, x.rule, x.person], [[{ handle: 'CheckOutTime', name: 'Check-out time' }], { tag: 'NeverPromiseOrRefuseMoney', says: 'Never promise or refuse money.' }, 'Never promise or refuse money.']); assert.strictEqual(x.want, undefined, 'the rule is not what the guest wants');
  const g = await w.a.ofThread(ME, 'Thread1'); assert.deepStrictEqual([g.facts, g.rule], [x.facts, x.rule]);
  assert.match((await w.a.skillsFor(ME, w.p, { listing: null, stay: null }, 'Money back', { room: 5000 })).text, /^[^]*Never promise or refuse money\.[^]*Late checkout/, 'the assistant of a phone number is told them ahead of the skills');
  assert.deepStrictEqual((await w.a.tells({ id: 3 }, ME, { space: 'Superhost' })).rules.map(r => r.tag), ['NeverPromiseOrRefuseMoney', 'NeverChargeForAServiceAnimal']);
});
t('no skill fits: the reading says so, nothing can be sent as it is, and it waits for a person', async () => {
  const w = world({ auto: '85', answer: { intent: 'Asks where to buy skis', skill: 0, confidence: 0, reply: '', person: '' } });
  await w.a.consider(EVENT);
  const [wait] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual({ skill: wait.skill, reply: wait.reply, note: wait.note, confidence: wait.confidence }, { skill: null, reply: '', note: 'No skill of the space answers this.', confidence: 0 });
  assert.deepStrictEqual(w.sent, []);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), /has no answer to this: write it yourself/);
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading, text: 'There is a shop on Main Street.' });
  assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'There is a shop on Main Street.' }]);
});
t('where no skill fits, what is known of the listing and the stay answers, and what it leaves is said to the person', async () => {
  const w = world({ auto: '85', answer: { intent: 'Asks for the check-out time and a cab', skill: 0, confidence: 90, reply: 'Check-out is at 11:00. Somebody comes back to you on the cab.', person: 'order a cab' } });
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.deepStrictEqual(w.sent, [], 'something is left for a person');
  const [x] = await w.a.waitingFor(ME, w.p), kept = [...w.intents.values()].find(i => i.hashtag === x.reading).body;
  assert.deepStrictEqual([x.skill, x.known, x.confidence, x.reply, x.person, x.note], [null, true, 90, 'Check-out is at 11:00. Somebody comes back to you on the cab.', 'order a cab', '']);
  assert.ok(/\n@GenieAnsweredFromFacts\n/.test(kept) && /\n@GenieWaitsForAPerson order a cab\n/.test(kept) && !/@GenieSkillUsed/.test(kept)); const g = await w.a.ofThread(ME, 'Thread1'); assert.deepStrictEqual([g.known, g.person, g.reply === x.reply], [true, 'order a cab', true]);
  const y = world({ auto: '85', answer: { intent: 'Asks for the check-out time', skill: 0, confidence: 96, reply: 'Check-out is at 11:00.', person: '' } }); await y.a.consider(EVENT); assert.deepStrictEqual(y.sent.map(z => z.text), ['Check-out is at 11:00.'], 'and it goes by itself where that is switched on');
  // a chat goes on from it, as from any answer
  const c = await y.a.ask({ id: 3 }, ME, { space: 'Superhost', listing: 'S00000000000001', text: 'When do we leave?' }); assert.deepStrictEqual([c.turn.skill, c.turn.known, c.turn.reply, c.turn.confidence], [null, true, 'Check-out is at 11:00.', 96]);
  await y.a.ask({ id: 3 }, ME, { space: 'Superhost', listing: 'S00000000000001', chat: c.chat, text: 'Thanks' }); assert.match(y.asks[2].text, /turns: words = Check-out is at 11:00\.;/);
  // a site whose entity for it is not written yet keeps to skills
  const old = world({ answer: { intent: 'x', skill: 0, confidence: 90, reply: 'At 11.', person: '' } }); old.unknown = 'GenieAnsweredFromFacts'; await old.a.consider(EVENT); assert.strictEqual((await old.a.waitingFor(ME, old.p))[0].reply, '');
});
t('a person sends it as it is or changed, as their own, or sets it aside; once, and only while it is the newest', async () => {
  const w = world(); await w.a.consider(EVENT);
  const [wait] = await w.a.waitingFor(ME, w.p);
  await refused(w.a.act({ id: 3 }, { id: 1, viaKey: true }, { do: 'send', reading: wait.reading }), /Only a person signed in/);
  for (const what of ['send', 'dismiss']) await refused(w.a.act({ id: 3 }, { id: 2 }, { do: what, reading: wait.reading }), /Only whoever made the connection or runs a space it is shared with does that/);      // (who reads the conversation, and was not given who writes to guests)
  assert.deepStrictEqual(await w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), { ok: true, state: 'sent', via: 'Airbnb' });
  assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'Until 1 pm it is free.' }]); assert.deepStrictEqual(w.stands(), ['read 9002', 'sent 9002']);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), /was sent already/);
  const d = world(); await d.a.consider(EVENT); const [x] = await d.a.waitingFor(ME, d.p);
  assert.deepStrictEqual(await d.a.act({ id: 3 }, ME, { do: 'dismiss', reading: x.reading }), { ok: true, state: 'dismissed' }); assert.deepStrictEqual(await d.a.waitingFor(ME, d.p), []);
  const moved = world(); await moved.a.consider(EVENT); const [y] = await moved.a.waitingFor(ME, moved.p); moved.index.rows[0].tail = 9998; assert.strictEqual((await moved.a.waitingFor(ME, moved.p)).length, 1, 'a line of the log after it changes nothing'); moved.index.rows[0].spoke = { no: 9999, way: 'out', at: 1 };
  await refused(moved.a.act({ id: 3 }, ME, { do: 'send', reading: y.reading }), /has moved on since Genie AI read it/);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: 'LateCheckout' }), /not an answer of Genie AI's that waits for you/);
});
t('what nobody read as it came is looked for: of the last day, where the last word is the guest\'s, and not while it may still be on its way', async () => {
  const HOUR = 3600000, AT = Date.parse('2026-12-16T09:00:00Z'), SITE = { id: 3 };
  const w = world(); w.now = AT + 60000; assert.strictEqual(await w.a.missed(SITE), ''); assert.strictEqual(w.asks.length, 0, 'it came a minute ago: whoever wrote it down is about to read it');
  w.now = AT + 2 * HOUR; assert.strictEqual(await w.a.missed(SITE), '1 message that nobody had read was read'); assert.deepStrictEqual([w.asks.length, w.asks[0].me, w.stands(), w.sent], [1, 1, ['read 9002'], []]);
  assert.strictEqual(await w.a.missed(SITE), '', 'and once'); assert.strictEqual(w.asks.length, 1);
  const none = async (what, set, at = AT + 2 * HOUR, more) => { const x = world(more); x.now = at; set(x); assert.strictEqual(await x.a.missed(SITE), '', what); assert.strictEqual(x.asks.length, 0, what); };
  await none('older than a day', () => {}, AT + 25 * HOUR); await none('we had the last word', x => { x.index.rows[0].spoke.way = 'out'; }); await none('done', x => { x.index.rows[0].done = true; }); await none('snoozed', x => { x.index.rows[0].snoozed = true; });
  await none('reading is off', () => {}, undefined, { featureOn: false }); await none('somebody else\'s connection', x => { x.index.sources[0].creator = 2; }); await none('the listings are still being read', x => { x.index.waiting = true; });
  // one whose key answers no more is asked once a turn, and one that is being read already is left to that
  const bad = world({ answer: 'No idea.' }); bad.now = AT + 2 * HOUR; bad.index.rows.push({ ...bad.index.rows[0], spoke: { ...bad.index.rows[0].spoke } }); await bad.a.missed(SITE); assert.strictEqual(bad.asks.length, 1);
  const two = world(); two.now = AT + 2 * HOUR; assert.deepStrictEqual(await Promise.all([two.a.consider(EVENT), two.a.consider(EVENT)]), ['read', 'busy']); assert.strictEqual(two.asks.length, 1);
});
t('a review is drafted from what the listing says to anyone, never from the stay, and answered where it stands: its draft is copied, and never sent from here', async () => {
  const HOUR = 3600000, AT = Date.parse('2026-12-16T09:00:00Z'), review = (answer = { intent: 'Loved the view, found the bed hard', skill: 0, confidence: 88, reply: 'Thank you, Ana! We heard you about the bed.', person: 'Look at the bed' }) => { const w = world({ auto: '80', answer }); w.index.rows[0].kind = 'GuestReviews'; w.index.rows[0].spoke = { no: 9002, way: '', at: AT / 1000 };
    Object.assign(w.thread, { kind: 'GuestReviews', title: '7.6 out of 10 · Airbnb review', about: [...w.thread.about, { handle: 'S00000000000003', name: 'Ana', kind: 'Guest' }], items: [{ type: 'msg', tag: 'Msg2', way: 'in', who: 'Guest', text: 'Great view, hard bed.', time: '2026-12-16T09:00:00Z' }] }); return w; };
  const w = review(); assert.strictEqual(await w.a.consider({ ...EVENT, born: 'GuestReviews' }), 'read'); const { text, system } = w.asks[0];
  assert.ok(/^\(AnswerAGuestReview/.test(system) && /^space = /m.test(text)); for (const line of ['guest = Ana', 'where = 7.6 out of 10 · Airbnb review', 'asked = Great view, hard bed.', 'listing = Suite 201']) assert.ok(text.split('\n').includes(line), line);
  assert.deepStrictEqual([w.stays, w.told], [[''], [[]]], 'nothing of the stay is even read'); assert.ok(!/wants|What guests want/.test(text)); assert.deepStrictEqual([w.stands(), w.sent], [['read 9002'], []], 'never by itself, however sure');
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.review, x.text, x.reply, x.person, x.confidence], [true, undefined, 'Thank you, Ana! We heard you about the bed.', 'Look at the bed', 88]);
  await assert.rejects(w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }), /answered where it stands/); assert.deepStrictEqual(w.sent, []); assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).review, true);
  await w.a.act({ id: 3 }, ME, { do: 'dismiss', reading: x.reading }); assert.deepStrictEqual(w.stands(), ['read 9002', 'dismissed 9002'].slice(-w.stands().length));
  // looked for later: as old as a week, once, and one that has its answer is opened no second time
  const late = review(); late.now = AT + 100 * HOUR; assert.strictEqual(await late.a.missed({ id: 3 }), '1 message that nobody had read was read'); assert.strictEqual(await late.a.missed({ id: 3 }), ''); assert.strictEqual(late.asks.length, 1);
  const old = review(); old.now = AT + 8 * 24 * HOUR; assert.strictEqual(await old.a.missed({ id: 3 }), ''); const had = review(); had.now = AT + 2 * HOUR; had.thread.items.push({ type: 'msg', tag: 'Msg1', way: 'out', who: 'Host', text: 'Thanks!', time: '2026-12-16T10:00:00Z' });
  let opened = 0; const items = had.thread.items; Object.defineProperty(had.thread, 'items', { get: () => { opened++; return items; } }); await had.a.missed({ id: 3 }); const first = opened; await had.a.missed({ id: 3 }); assert.ok(first > 0 && opened === first); assert.strictEqual(old.asks.length + had.asks.length, 0);
});
t('a text is read where no assistant answers it and its writer is known, as far as they may be told, and never answered by itself', async () => {
  const text = more => { const w = world({ auto: '80', ...more }); w.thread.kind = 'PMSTexts'; w.index.rows[0].kind = 'PMSTexts'; w.thread.about = []; w.skillsList.push({ ...w.skillsList[0], id: 8001, hashtag: 'DoorCode', name: 'Door code', when: '', how: 'The code of the door is on the booking.' }); return w; }, E = { ...EVENT, born: 'PMSTexts' };
  const w = text(); w.drafting = items => { w.saw = items.length; return { space: SPACE, facts: { ...w.facts, stay: { booked: true, phase: 'during', facts: [['Check-in Date', '2026-12-18']] } }, may: words => !/door/i.test(words) }; };
  w.a.heard(E); assert.strictEqual(w.timers.length, 1); assert.strictEqual(await w.a.consider(E), 'read'); assert.deepStrictEqual([w.saw, w.sent, w.stands()], [3, [], ['read 9002']], 'what answers a number by itself is its own assistant');
  assert.ok(/Check-in Date: 2026-12-18/.test(w.asks[0].text) && !/Door code/.test(w.asks[0].text), 'a skill that says how somebody gets in is not told to who is not proved');
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.text, x.reply], [true, 'Until 1 pm it is free.']); assert.ok(![...w.intents.values()].some(i => /@undefined/.test(i.body)));
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }); assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'Until 1 pm it is free.' }]);
  for (const none of ['assistant', 'stranger', 'quiet']) { const y = text(); y.drafting = () => ({ none }); assert.strictEqual(await y.a.consider(E), none); assert.strictEqual(y.asks.length, 0, 'no AI is asked'); }
});
t('the chat: a member asks as a guest would; a turn is a reading kept to them, and the turns of a chat go on from each other', async () => {
  const w = world({ featureOn: false });
  const r = await w.a.ask({ id: 3 }, ME, { space: 'Superhost', listing: 'S00000000000001', stay: 'S00000000000002', text: 'Can we leave at 1 pm?' });
  assert.match(r.chat, /^[a-f0-9]{12}$/); assert.deepStrictEqual({ asked: r.turn.asked, reply: r.turn.reply, skill: r.turn.skill, confidence: r.turn.confidence }, { asked: 'Can we leave at 1 pm?', reply: 'Until 1 pm it is free.', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92 });
  assert.deepStrictEqual({ limits: w.asks[0].limits, own: w.asks[0].own }, { limits: [';@Shervin'], own: true }); assert.ok(!/The conversation so far/.test(w.asks[0].text));
  await w.a.ask({ id: 3 }, ME, { space: 'Superhost', listing: 'S00000000000001', chat: r.chat, text: 'And at 3 pm?' });
  assert.match(w.asks[1].text, /\nasked = And at 3 pm\?\n[\s\S]*turns: guest = true; words = Can we leave at 1 pm\?;\s+turns: words = Until 1 pm it is free\.;/);
  const page = await w.a.page(ME, { chat: r.chat });
  assert.deepStrictEqual(page.chats.map(c => [c.title, c.turns]), [['Can we leave at 1 pm?', 2]]); assert.deepStrictEqual(page.chat.turns.map(x => x.asked), ['Can we leave at 1 pm?', 'And at 3 pm?']);
  assert.deepStrictEqual(page.reader, { name: 'ChatGPT', handle: 'ChatGPT', on: false }); assert.deepStrictEqual(page.auto, { on: false, sure: 85, topics: [] }); assert.deepStrictEqual(w.stands(), [], 'a chat is no conversation');
});
t('an app of somebody\'s own asks with a key: what the guest wants, an answer and the work it makes; what it says of the home and the stay is told with what Mench holds, and nothing is sent', async () => {
  const w = world({ featureOn: false }), keyed = { ...ME, viaKey: true }, ask = (body, me = keyed) => w.a.guest({ id: 3 }, me, { text: 'Can we leave at 1 pm?', ...body });
  const r = await ask({ listing: 'suite 201', home: 'The boiler is in the hall.\nA red light means: press it.', stay: 'Ana, 4 guests', before: '> Hi there\n\nWelcome!' });
  assert.deepStrictEqual([r.asks, r.reply, r.confidence, r.skill, r.tasks], ['Wants to leave later', 'Until 1 pm it is free.', 92, { tag: 'LateCheckout', name: 'Late checkout' }, []]); assert.match(r.chat, /^[a-f0-9]{12}$/); assert.match(w.asks[0].text, /Check-out time: 11:00/, 'what Mench holds of the home'); assert.match(w.asks[0].text, /As the \w+ has it: The boiler is in the hall\.\n\W*A red light means: press it\./); assert.match(w.asks[0].text, /Ana, 4 guests/);
  assert.match(w.asks[0].text, /turns: guest = true; words = Hi there;\s+turns: words = Welcome!;/); assert.deepStrictEqual([w.asks[0].limits, w.asks[0].own, w.sent, w.stands()], [[';@Shervin'], true, [], []], 'kept to whoever the key belongs to');
  await ask({ chat: r.chat, text: 'And at 3 pm?' }); assert.match(w.asks[1].text, /turns: guest = true; words = Can we leave at 1 pm\?;/, 'the next one goes on from it'); w.answerWith({ intent: 'Wants a refund', skill: 1, confidence: 95, reply: 'We will look into it.', person: 'decide the refund' }); assert.deepStrictEqual((await ask({ home: 'No pets.' })).tasks.map(x => x.title), ['decide the refund'], 'a home Mench does not hold is told as the app has it'); assert.ok(w.asks[2].lines.length > 4 && !/undefined/.test(w.asks[2].lines.join()), 'and is named nowhere: ' + w.asks[2].lines.join());
  await refused(ask({ listing: 'Nowhere' }), /Choose a listing Genie is on for/); await refused(ask({ space: 'Nowhere' }), /Choose a space of yours/); await refused(ask({ text: ' ' }), /Write what the guest asks/); await refused(ask({}, null), /Sign in first/); await refused(world({ connected: false }).a.guest({ id: 3 }, keyed, { text: 'Hello?' }), /connect one first/);
});
t('a skill it could read only the start of is never sure enough to go by itself, and says so', async () => {
  const w = world({ auto: '85' });
  w.skillsList.splice(0, 1, ...Array.from({ length: 70 }, (x, i) => ({ hashtag: 'S' + i, name: 'Skill ' + i, when: '', how: 'About thing' + i + '. ' + 'y'.repeat(1400), scope: { every: true, ids: [], off: 0 } })));
  w.answerWith({ intent: 'Asks about thing 69', skill: 70, confidence: 97, reply: 'About thing69.', person: '' });
  await w.a.consider(EVENT);
  const [wait] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual([wait.skill.tag, wait.confidence, wait.reply], ['S69', 49, 'About thing69.']); assert.deepStrictEqual(w.sent, [], 'not sent by itself');
  assert.ok(w.asks[0].text.length <= MOST.all + 200, 'the question stays within what is sent of it: ' + w.asks[0].text.length);
});
t('what the chat refuses: nobody signed in, no AI app, a property or a stay that is not the space\'s, an answer that cannot be read', async () => {
  const w = world(), ok = { space: 'Superhost', listing: 'S00000000000001', text: 'Hello?' };
  await refused(w.a.ask({ id: 3 }, null, ok), /Sign in first/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, text: ' ' }), /Write what the guest asks/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, space: 'Nowhere' }), /Choose a space of yours/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, listing: 'Sffffffffffffff' }), /Choose a listing Genie is on for/);
  await refused(world({ connected: false }).a.ask({ id: 3 }, ME, ok), /connect one first/);
  await refused(world({ answer: 'I would say yes.' }).a.ask({ id: 3 }, ME, ok), /could not be read/);
});
t('a member sees what Genie AI would be told of a property and a stay of theirs, and of no other property', async () => {
  const w = world();
  const k = await w.a.known(ME, { listing: 'S00000000000001', stay: 'S00000000000002' });
  assert.deepStrictEqual(k, { ok: true, text: '(TellGenieAboutAStay)\nproperty = Suite 201\nfacts of the property = Check-out time: 11:00\nstay = true\nfacts of the stay = Guest: Ana\ntoday = 2026-12-16', stay: { booked: true, phase: 'soon' } });
  await refused(w.a.known(ME, { listing: 'Sffffffffffffff' }), /Choose a listing Genie is on for/); await refused(w.a.known(ME, {}), /Choose a listing/);
  assert.deepStrictEqual(await w.a.known(null, { listing: 'S00000000000001' }), { signin: true }); assert.strictEqual(w.asks.length, 0, 'no AI is asked');
});
t('whoever runs the space says who is told each custom field of its connections; until they do, none is told', async () => {
  const w = world(), SITE = { id: 3 };
  let r = await w.a.tells(SITE, ME, { space: 'Superhost' });
  assert.deepStrictEqual(r.fields.map(f => [f.name, f.of, f.values, f.tier]), [['Instructions Checkin', 'Listings', 251, 'off'], ['Unit Lockbox Code', 'Listings', 73, 'off'], ['Purpose of your visit', 'Reservations', 700, 'off']], 'the fields of this space\'s connections, a listing\'s first');
  assert.strictEqual(r.can, true); assert.deepStrictEqual(await w.a.tellsFor(w.p), []);
  await refused(w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'everyone' }), /Choose who is told/);
  await refused(w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldElsewhere', tier: 'near' }), /a custom field of this space's connections/);
  await refused(w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldUnitLockboxCode', tier: 'anyone' }), /has to be confirmed/);
  await refused(w.a.setTell(SITE, { id: 1, viaKey: true }, { space: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'near' }), /Only a person signed in/);
  assert.deepStrictEqual(await w.a.act(SITE, ME, { do: 'tell', space: 'Superhost', field: '@CustomFieldInstructionsCheckin', tier: 'near' }), { ok: true, field: 'CustomFieldInstructionsCheckin', tier: 'near' });
  await w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldPurposeOfYourVisit', tier: 'anyone', confirmed: true });
  assert.deepStrictEqual(w.links.filter(l => l.type === INCLUDE && l.entity_in === ID.GenieTells).map(l => [l.creator, l.num, l.entity_out, l.value]), [[1, 301, 500, TELLS.say('near', OF.Listings)], [1, 303, 500, TELLS.say('anyone', OF.Reservations)]]);
  assert.deepStrictEqual(await w.a.tellsFor(w.p), [{ id: 301, name: 'Instructions Checkin', tier: 'near', of: 'Listings' }, { id: 303, name: 'Purpose of your visit', tier: 'anyone', of: 'Reservations' }]);
  // what a message is read with, and what the member is shown of it
  await w.a.consider(EVENT); await w.a.known(ME, { listing: 'S00000000000001' });
  assert.deepStrictEqual(w.told.slice(-2).map(t => t.map(x => x.name)), [['Instructions Checkin', 'Purpose of your visit'], ['Instructions Checkin', 'Purpose of your visit']]);
  // taken back: the newest word stands
  await w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'off' });
  assert.deepStrictEqual((await w.a.tellsFor(w.p)).map(x => x.name), ['Purpose of your visit']);
  r = await w.a.tells(SITE, ME, { space: 'Superhost' }); assert.deepStrictEqual(r.fields.map(f => f.tier), ['off', 'off', 'anyone']);
  // a link someone who does not run the space wrote says nothing
  w.links.push({ id: 99999, type: INCLUDE, creator: 99, entity_in: ID.GenieTells, entity_out: 500, num: 302, value: 'anyone:Listings' });
  w.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldPurposeOfYourVisit', tier: 'anyone', confirmed: true }).catch(() => {}); await new Promise(r2 => setImmediate(r2)); await new Promise(r2 => setImmediate(r2));
  assert.deepStrictEqual((await w.a.tellsFor(w.p)).map(x => x.name), ['Purpose of your visit']);
  // someone who does not run it sees what is told, and changes nothing
  const other = world({ runs: false });
  await refused(other.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'near' }), /Only whoever runs Superhost Management does that, and members who were given it/);
  const { always, ...rest } = await other.a.tells(SITE, ME, { space: 'Superhost' }); assert.deepStrictEqual(rest, { ok: true, can: false, ready: true, near: 3, sets: false, fields: [], rules: [] });
  assert.deepStrictEqual(always.map(x => [x.tier, x.fields]), [['anyone', ['Title', 'Check-out time']], ['confirmed', []], ['near', ['Key Code']]], 'and what is told in every space, as Mench lists it');
  const none = world(); none.noFields = true; assert.deepStrictEqual((await none.a.tells(SITE, ME, { space: 'Superhost' })).fields, [], 'a member the list is not open to');
});
t('only whoever runs the space switches sending by itself, with how sure, and turning it on is confirmed', async () => {
  const w = world();
  await refused(w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90 }), /has to be confirmed/);
  await refused(w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 20, confirmed: true }), /a number from 50 to 100/);
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90, confirmed: true }), { ok: true, auto: { on: true, sure: 90, topics: [] } });
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: false }), { ok: true, auto: { on: false, sure: 85, topics: [] } });
  await refused(world({ runs: false }).a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90, confirmed: true }), /Only whoever runs Superhost Management/);
});

const TOPICS = treeOf([{ id: 7000, tag: 'Leave', name: 'Leave', says: '' }, { id: 7001, tag: 'StayPastTheCheckOutTime', name: 'Stay past the check-out time', says: '' }], [{ up: 7000, id: 7001 }]);
t('one thing a guest may want is let out alone by whoever runs the space, confirmed, and is taken back the same way: the rest still waits', async () => {
  const w = world({ answer: { intent: 'Wants to leave at one', want: '1.1', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '' } }); w.tree = TOPICS; w.replies = { 8000: [7001] }; w.intents.set(7001, { id: 7001, hashtag: 'StayPastTheCheckOutTime', body: 'Stay past the check-out time', creator: 2738 });
  const let$ = more => w.a.act({ id: 3 }, ME, { do: 'auto', space: 'Superhost', topic: 'StayPastTheCheckOutTime', on: true, sure: 90, ...more }); await refused(let$(), /has to be confirmed/); await refused(let$({ topic: 'Skis', confirmed: true }), /from the list/);
  assert.deepStrictEqual(await let$({ confirmed: true }), { ok: true, auto: { on: false, sure: 85, topics: [{ id: 7001, sure: 90 }] } }); assert.deepStrictEqual(w.links.filter(l => l.entity_out === ID.GenieAutoReply).map(l => [l.type, l.entity_in, l.intent_in, l.value]), [[LISTED, SPACE, 7001, '90']]);
  await w.a.consider(EVENT); assert.deepStrictEqual(w.sent.map(s => s.auto), [true]); assert.deepStrictEqual(w.stands(), ['read 9002', 'auto 9002']);
  assert.deepStrictEqual((await let$({ on: false })).auto.topics, []); await refused(world({ runs: false }).a.setAuto({ id: 3 }, ME, { space: 'Superhost', topic: 'Leave', on: true, confirmed: true }), /Only whoever runs Superhost Management/);
});
t('what became of each answer is read back: changed before it was sent, who says it was right, and what it took', async () => {
  const w = world(); await w.a.consider(EVENT); const [x] = await w.a.waitingFor(ME, w.p), id = [...w.intents.values()].find(p => p.hashtag === x.reading).id; w.links.push({ id: 30000, type: MENTION, creator: 77, entity_in: ID.AICostUSD, intent_in: id, value: '0.0125' });
  const back = async () => (await w.a.lookBack(ME)).map(r => [r.tag, r.states.map(s => s.state), r.said, r.cost, r.space, r.listing, r.head]); assert.deepStrictEqual(await back(), [[x.reading, ['read'], '', 0.0125, SPACE, 'Suite 201', HEAD]]);
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading, text: 'Until 2 pm it is free.' }); assert.deepStrictEqual(w.stands(), ['read 9002', 'edited 9002']); assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).state, 'sent', 'to whoever reads the conversation it was sent');
  assert.deepStrictEqual(await w.a.act({ id: 3 }, ME, { do: 'good', reading: x.reading }), { ok: true, said: 'good' }); assert.deepStrictEqual((await back())[0].slice(1, 3), [['edited', 'read'], 'good']);
  await w.a.act({ id: 3 }, ME, { do: 'bad', reading: x.reading }); assert.deepStrictEqual([(await back())[0][2], w.links.filter(l => [ID.GenieDraftWasGood, ID.GenieDraftWasNotGood].includes(l.entity_out)).length], ['bad', 1], 'the newest word stands');
  // what an AI model made of it by what the team answered stands beside what a person says, and never in its place; what anybody else writes there is nothing
  w.links.push({ id: 31000, type: LISTED, creator: 77, entity_out: ID.GenieDraftWasGood, intent_in: id }, { id: 31001, type: LISTED, creator: 404, entity_out: ID.GenieDraftWasGood, intent_in: id }); const both$ = async () => (await w.a.lookBack(ME)).map(r => [r.said, r.held, r.why])[0]; assert.deepStrictEqual(await both$(), ['bad', 'good', '']);
  await w.a.act({ id: 3 }, ME, { do: 'good', reading: x.reading }); assert.deepStrictEqual(await both$(), ['good', 'good', ''], 'a person changes their own word'); assert.ok(w.links.some(l => l.id === 31000), 'and the model keeps its own');
  w.links.push({ id: 31002, type: LISTED, creator: 77, entity_out: ID.GenieDraftCannotBeHeld, intent_in: id, value: 'They only said they would call.' }); assert.deepStrictEqual(await both$(), ['good', 'none', 'They only said they would call.']);
  const both = world({ two: true }); await both.a.consider(EVENT); assert.deepStrictEqual((await both.a.lookBack(ME)).map(r => r.space), [SPACE], 'where a connection is in two spaces, it counts in the one it was made for, whose skills answered');
  const none = world({ answer: { intent: 'Asks where to buy skis', skill: 0, confidence: 0, reply: '', person: '' } }); await none.a.consider(EVENT); const [y] = await none.a.waitingFor(ME, none.p); await refused(none.a.act({ id: 3 }, ME, { do: 'good', reading: y.reading }), /not an answer of Genie AI's/);
});

// by itself, once the others are through: what the site works by is one for all of them
Promise.all(waiting).then(async () => {
  const has = S.say.has, late = []; try { S.say.has = k => !late.includes(k) && has(k); waiting.length = 0;
    t('until whoever runs Mench said yes to answering everything at once, a message is answered from one skill as before; and until they did to finding it first, the answer finds it', async () => {
      const of = async (answer = undefined) => { const w = world(answer ? { answer } : {}); w.tree = treeOf([{ id: 7001, tag: 'StayPast', name: 'Stay past the check-out time', says: '' }], []); w.intents.set(7001, { id: 7001, hashtag: 'StayPast', body: 'Stay past', creator: 2738 }); w.replies = { 8000: [7001] }; w.first = { asks: [{ says: 'They want to leave at 1 pm.', want: '1' }], facts: [] };
        assert.strictEqual(await w.a.consider(EVENT), 'read'); const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.skill.tag, x.confidence, x.reply], ['LateCheckout', 92, 'Until 1 pm it is free.']); return [w.firsts.length, w.asks[0].system.split('\n')[0], /wants: number = 1;/.test(w.asks[0].text)]; };
      late.push('AnswerEverythingAGuestAsks'); assert.deepStrictEqual(await of(), [0, '(AnswerAGuestFromOneSkill)', true]); late[0] = 'FindWhatAGuestAsksFor'; assert.deepStrictEqual(await of(), [0, '(AnswerEverythingAGuestAsks)', true]); late.length = 0; assert.deepStrictEqual(await of({ asks: [{ number: 1, skill: 1, confidence: 92 }], reply: 'Until 1 pm it is free.' }), [1, '(AnswerEverythingAGuestAsks)', false]);
    }); await Promise.all(waiting); } finally { S.say.has = has; }
  console.log('genie ai: ' + passed + ' passed');
});
