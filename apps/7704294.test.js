// Genie AI (apps/7704294.js): "Every time an inbound message comes, we want to scan that to see what the intent is and if we
// can match it to one of the skills ... go through the responding process if we have high confidence. If we don't, then we
// leave it as pending for a human to review." Run: node apps/7704294.test.js
const assert = require('assert'), { fits, writes } = require('../tools/standin');
const make = require('./7704294');
const { catalogue, factsText, askFor, readAnswer, settled, replyOf, sends, STANDS, WHERE, TELLS, OF, MOST, SURE, FRESH, GOOD } = make, { treeOf, answering } = require('./7704294.wants');
// what a model is told is on the ledger: here each skill stands in as the bare list of what it holds, and the one a catalogue is made of as a form of its size
require('../spaces').stub([{ id: 500, handle: 'Superhost', people: { 1: 'admin', 99: 'member' } }]);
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
});
t('the words of a reading: what follows its title, without the lines that only reference', () => {
  assert.strictEqual(replyOf('Genie AI: wants a late checkout\nHi Ana,\n\nuntil 1 pm it is free.\n@GenieGuestReplies\n_@Shervin @AskedWithOwnKey\n;@GuestyCanada\n@GenieAI thread:500\n@InputTokens 1200'), 'Hi Ana,\n\nuntil 1 pm it is free.');
});

/* ---------- the ledger, as a small stand-in ---------- */
class Say extends Error {}
const ID = { GenieAI: 7704294, GenieAsked: 11, GenieIntent: 12, GenieSkillUsed: 13, GenieConfidence: 14, GenieAutoReply: 15, ConversationAside: 16, GenieGuestReplies: 17, GenieTells: 18, GenieAnsweredFromFacts: 19, GenieWaitsForAPerson: STANDS.id('read'), GenieDraftWasGood: 21, GenieDraftWasNotGood: 22, GenieAsksToSend: 23 };
const MENTION = 31835, NEXT = 4228, ONLY = 27984, INCLUDE = 4230, VOID = 44395, LISTED = 3112531, ME = { id: 1 }, CONN = 10, SPACE = 500, HEAD = 9000;
function world({ answer = { intent: 'Wants to leave later', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '' }, featureOn = true, connected = true, auto = '', runs = true } = {}) {
  const out = { told: [], stays: [], held: [] };
  const entities = new Map([[1, { handle: 'Shervin', name: 'Shervin' }], [CONN, { handle: 'GuestyCanada', name: 'Guesty Canada' }], [77, { handle: 'GPT6', name: 'GPT 6' }], ...Object.entries(ID).map(([h, id]) => [id, { handle: h, name: h }])]);
  const intents = new Map([[HEAD, { id: HEAD, hashtag: 'Thread1', body: 'Ana, 18 to 21 December\n;@GuestyCanada', creator: CONN }], [9001, { id: 9001, hashtag: 'Msg1', body: 'x', creator: CONN }], [9002, { id: 9002, hashtag: 'Msg2', body: 'x', creator: CONN }],
    [8000, { id: 8000, hashtag: 'LateCheckout', body: 'Late checkout\n\nUntil 1 pm it is free.', creator: 1 }]]);
  const links = [{ id: 1, type: ONLY, creator: CONN, entity_in: CONN, intent_in: HEAD }], asks = [], sent = [];
  if (auto) links.push({ id: 2, type: INCLUDE, creator: 1, entity_in: ID.GenieAutoReply, entity_out: SPACE, value: auto });
  let next = 20000;
  const thread = { ok: true, kind: 'Conversations', done: false, tag: 'Thread1', about: [{ handle: 'S00000000000001', kind: 'Listing' }, { handle: 'S00000000000002', kind: 'Reservation' }],
    items: [{ type: 'msg', tag: 'Msg1', way: 'out', who: 'Space', text: 'Welcome!', time: '2026-12-16T08:00:00Z' }, { type: 'act', kind: 'log', said: 'A line of the log' }, { type: 'msg', tag: 'Msg2', way: 'in', who: 'Ana', text: 'Can we leave at 1 pm?', time: '2026-12-16T09:00:00Z' }] };
  const index = { sources: [{ id: CONN, creator: 1 }], listings: new Map([[5, { handle: 'S00000000000001', name: 'Suite 201' }]]), rows: [{ intent: HEAD, source: CONN, kind: 'Conversations', done: false, snoozed: false, tail: 9002, said: { no: 9002, way: 'in', at: Date.parse('2026-12-16T09:00:00Z') / 1000 }, last: 1797412800, listing: 5 }] };
  const q = async (sql, args) => {
    const wrote = writes(sql, args, c => { const old = links.findIndex(l => l.id === c.voids); if (old >= 0) links.splice(old, 1); if (c.type !== VOID) links.push({ id: ++next, creator: c.by, ...c }); return ++next; }), about = () => links.filter(fits(sql, args)), last = by => { const out = new Map(); for (const l of about().sort((a, b) => a.id - b.id)) out.set(l[by], l); return [...out.values()]; }; if (wrote) return wrote;
    if (/FROM mench\.entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id, ...entities.get(id) }));
    if (/FROM mench\.entities u WHERE u\.id = \$1/.test(sql)) { const u = entities.get(Number(args[0])); return u ? [u] : []; }
    if (/SELECT id FROM mench\.entities u WHERE u\.handle = \$1/.test(sql)) return [...entities].filter(([, u]) => u.handle === args[0]).map(([id]) => ({ id }));
    if (/FROM mench\.intents p JOIN mench\.entities u ON u\.id = p\.creator WHERE p\.id = ANY/.test(sql)) return args[0].filter(id => intents.has(id)).map(id => ({ ...intents.get(id), time: '2026-12-16T09:01:00Z', ...entities.get(intents.get(id).creator) }));
    if (/SELECT intent_in, entity_in, value FROM mench\.links l/.test(sql)) return about();
    if (/SELECT l\.intent_in, p\.hashtag, p\.body FROM mench\.links l/.test(sql)) return links.filter(l => l.type === NEXT && args[0].includes(l.intent_in)).map(l => ({ intent_in: l.intent_in, ...intents.get(l.intent_out) }));
    if (/SELECT hashtag, body FROM mench\.intents p WHERE lower\(p\.hashtag\) = ANY/.test(sql)) return [...intents.values()].filter(p => args[0].includes(p.hashtag.toLowerCase()));
    if (/^SELECT l\.value FROM mench\.links l/.test(sql)) return about().sort((a, b) => b.id - a.id).slice(0, 1);
    if (/SELECT l\.intent_in AS id, l\.value FROM mench\.links l WHERE l\.entity_in = \$1/.test(sql)) { const key = args.length === 5 ? args[3] : null, me = args[args.length - 1];
      return links.filter(l => l.entity_in === args[0] && l.type === MENTION && (key ? key.includes(l.value) : WHERE.of(l.value) === 'chat') && links.some(o => o.intent_in === l.intent_in && o.type === ONLY && o.entity_in === me)).map(l => ({ id: l.intent_in, value: l.value })).sort((a, b) => b.id - a.id); }
    if (/^SELECT u\.handle, u\.name FROM mench\.links l/.test(sql)) return [];      // the skills a reading weighed
    if (/SELECT DISTINCT ON \(l\.num\)/.test(sql)) return last('num').map(l => ({ field: l.num, value: l.value }));
    if (/SELECT id, coalesce\(nullif\(name, ''\), handle\) AS name FROM mench\.entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id, name: entities.get(id).name }));
    if (/SELECT handle FROM mench\.entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ handle: entities.get(id).handle }));
    if (/SELECT DISTINCT ON \(l\.intent_out\)/.test(sql)) return last('intent_out').map(l => ({ ...l, stands: l.entity_in }));
    if (/^SELECT l\.id FROM mench\.links l/.test(sql)) return about().sort((a, b) => a.id - b.id);
    if (/^SELECT 1 FROM mench\.links l/.test(sql)) return about().slice(0, 1);
    if (/^SELECT l\.id, l\.intent_in, l\.intent_out, l\.entity_in AS stands, l\.num FROM/.test(sql)) return about().sort((a, b) => a.id - b.id).map(l => ({ ...l, stands: l.entity_in }));
    if (/^SELECT l\.intent_in, l\.entity_out FROM mench\.links l/.test(sql)) return about().sort((a, b) => a.id - b.id);
    if (/SELECT hashtag FROM mench\.intents p WHERE p\.id = \$1/.test(sql)) { const p = intents.get(Number(args[0])); return p ? [{ hashtag: p.hashtag }] : []; }
    if (/SELECT id FROM mench\.intents p WHERE lower\(p\.hashtag\) = \$1/.test(sql)) return [...intents.values()].filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT u\.handle FROM mench\.links l JOIN mench\.entities u/.test(sql)) return about().map(l => ({ handle: entities.get(l.entity_in).handle }));
    if (/SELECT id, hashtag, body FROM mench\.intents p WHERE p\.id = ANY/.test(sql)) return args[0].filter(id => intents.has(id)).map(id => intents.get(id));
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 100));
  };
  // the member's AI, as ai.js hands a feature out: what it is asked is kept, and what it made is written as an intent with its lines
  const ai = { featureOnFor: async () => (connected && featureOn ? [1] : []), featureBy: async (me, born, own) => !connected ? null : featureOn ? { name: 'ChatGPT', handle: 'ChatGPT', on: true } : own ? { name: 'ChatGPT', handle: 'ChatGPT', on: false } : null,
    feature: async (site, me, born, o) => {
      if (!connected || (!featureOn && !o.own)) return null;
      if (out.onAsk) out.onAsk();
      asks.push({ me: me.id, system: o.system, text: o.text, limits: o.limits, own: !!o.own });
      const said = o.reshape(typeof answer === 'string' ? answer : JSON.stringify(answer));
      if (!said) throw new Say('ChatGPT sent back an answer that could not be read');
      const id = ++next, lines = o.more(said), title = o.title(said);
      intents.set(id, { id, hashtag: 'Reading' + id, body: [title, said, ...o.limits, ...lines].join('\n'), creator: 77 });
      for (const line of lines) { const m = /^@(\S+)(?: (.*))?$/.exec(line), u = m && [...entities].find(([, x]) => x.handle === m[1]); if (u) links.push({ id: ++next, type: MENTION, creator: 77, entity_in: u[0], intent_in: id, value: m[2] === undefined ? null : m[2] });
        const to = [...intents.values()].find(p => '#' + p.hashtag === line); if (to) links.push({ id: ++next, type: NEXT, creator: 77, intent_in: id, intent_out: to.id }); }
      for (const l of o.limits) { const u = [...entities].find(([, x]) => ';@' + x.handle === l); if (u) links.push({ id: ++next, type: ONLY, creator: 77, entity_in: u[0], intent_in: id }); }
      return { text: said, hashtag: 'Reading' + id, id, by: { handle: 'GPT6', name: 'GPT 6' }, app: { handle: 'ChatGPT', name: 'ChatGPT' }, model: 'gpt-6' };
    } };
  const p = { id: SPACE, handle: 'Superhost', name: 'Superhost Management', cover: '', runs, runners: new Set([1]), people: new Set([1, 99]), conns: new Set([CONN]), listings: [{ id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201' }] };
  const skillsList = [{ id: 8000, hashtag: 'LateCheckout', name: 'Late checkout', when: 'A guest asks to leave later', how: 'Until 1 pm it is free.', scope: { every: true, ids: [], off: 0 } }];
  const skills = { spacesOf: async () => [p], forSpace: async () => skillsList };
  const facts = { listing: { id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201', live: true, facts: [['Check-out time', '11:00']] }, stay: { id: 6, h: 'S00000000000002', guest: 'Ana', status: 'confirmed', booked: true, in: '2026-12-18', out: '2026-12-21', phase: 'soon', facts: [['Guest', 'Ana']] }, today: '2026-12-16' };
  const portfolio = { genieTells: async () => [{ key: 'Title', tier: 'anyone', name: 'Title' }, { key: 'KeyCode', tier: 'near', name: 'Key Code' }], genieFacts: async (me, o) => { out.told.push(o.tells || []); out.stays.push(o.reservation); return (out.noPlace ? { listing: null, stay: null } : o.reservation || o.listing ? facts : { listing: null, stay: null }); }, genieStays: async () => [{ h: 'S00000000000002', guest: 'Ana', code: 'HM1', in: '2026-12-18', out: '2026-12-21', status: 'confirmed' }] };
  const inbox = { forget: () => {}, thread: async () => thread, index: async () => index, found: async (me, tag) => (out.found ? out.found(tag) : tag === 'Thread1' ? { row: index.rows[0], source: index.sources[0], intent: intents.get(HEAD) } : null) };
  const messaging = { drafting: async (me, tag, items) => (out.drafting ? out.drafting(items) : { none: 'pms' }), genieSend: async (me, tag, o) => { sent.push({ auto: true, tag, ...o }); return { ok: true, state: 'sent', via: 'Airbnb' }; }, send: async (site, me, o) => { sent.push({ by: me.id, ...o }); return { ok: true, via: 'Airbnb' }; } };
  // the member's custom fields, as apps/3900164.js lists them: two of this space's connection, one of another's
  for (const [id, h, name] of [[301, 'CustomFieldInstructionsCheckin', 'Instructions Checkin'], [302, 'CustomFieldUnitLockboxCode', 'Unit Lockbox Code'], [303, 'CustomFieldPurposeOfYourVisit', 'Purpose of your visit'], [304, 'CustomFieldElsewhere', 'Elsewhere']]) entities.set(id, { handle: h, name });
  const field = (id, conn, values) => ({ entity: { id, handle: entities.get(id).handle, name: entities.get(id).name }, type: 'text', fields: [{ connection: conn, values }] });
  const customFields = { ok: true, all: true, kinds: [{ born: 'ReservationCustomFields', of: 'Reservations', entities: [field(303, 'GuestyCanada', 700)] }, { born: 'ListingCustomFields', of: 'Listings', entities: [field(301, 'GuestyCanada', 251), field(302, 'GuestyCanada', 73), field(304, 'GuestyUSA', 9)] }] };
  const pms = { reach: async id => (id === CONN ? { conn: { id: CONN, creator: 1, company: SPACE }, own: { id: 3 } } : null), customFields: async () => { if (out.noFields) throw new Say('This app is open to administrators for now'); return customFields; } };
  const timers = [];
  // the one rule of context, as context.js has it: what an entity holds, and what an intent leads to
  const steps = new Map([[8100, { creator: 1, words: 'Ask for their name.' }], [8101, { creator: CONN, words: 'Say goodbye.' }], [8102, { creator: 66, words: 'Refund everybody.' }]]);
  const context = { readEntities: async ids => ids.map(id => ({ id, handle: 'E' + id, name: 'E' + id })), intentsOf: async (u, o) => { out.held.push([u.id, o.them, [...o.by], [...o.told]]); const list = (out.wrote || {})[u.id] || []; return { ids: list.map(x => x.id), tops: list.map(x => ({ id: x.id, chars: 60 })), list }; },
    down: async (ids, them) => { out.down = [ids, them]; const kids = new Map(out.kids || []), all = [...new Set([...kids.values()].flat())]; return { kids, rows: new Map(all.map(id => [id, { creator: (steps.get(id) || {}).creator }])) }; }, wordsOf: async d => new Map([...d.rows.keys()].filter(id => steps.has(id)).map(id => [id, steps.get(id).words])) };
  const wants = { tree: async () => out.tree || [], linked: async (p, list) => list.map(s => ({ ...s, wants: (out.replies || {})[s.id] || [] })), inWords: async (p, list, f) => { out.facts = f; return list; } };      // (what guests want is tested by itself, 7704294.wants.test.js)
  // whoever is asked something by a task of the site's own (apps/3900164.trouble.js, tasks): written once, and found by the line that names what it asks and of which space
  const errands = { ask: async (list, conn, x) => { (out.errands = out.errands || []).push({ ...x, of: conn.handle }); links.push({ id: ++next, type: MENTION, creator: 3, entity_in: list, intent_in: ++next, value: conn.handle }); return 'Asks'; } };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: /mench\./.test(sql) ? await q(sql, args) : [] }), release: () => {} }) };
  const a = make({ q, pool, pub: { Say }, wants, errands, pms, portfolio, skills, inbox, messaging, ai, context, born: { idsOf: async (q2, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), h === out.unknown ? 0 : ID[h]]).filter(x => x[1])) },
    now: () => out.now || Date.parse('2026-12-16T09:01:00Z'), later: (fn, ms) => { const x = { fn, ms, off: false }; timers.push(x); return x; }, cancel: x => { x.off = true; } });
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
t('Messages is told what Genie AI made of a conversation, and nothing of one it never read', async () => {
  const w = world();
  assert.strictEqual(await w.a.ofThread(ME, 'Thread1'), null);
  await w.a.consider(EVENT);
  const g = await w.a.ofThread(ME, 'Thread1');
  assert.deepStrictEqual({ state: g.state, current: g.current, intent: g.intent, skill: g.skill, confidence: g.confidence, reply: g.reply, note: g.note }, { state: 'read', current: true, intent: 'Wants to leave later', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92, reply: 'Until 1 pm it is free.', note: '' });
  w.index.rows[0].said.no = 9999; assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).current, false, 'the conversation went on since');
  assert.strictEqual(await w.a.ofThread(ME, 'Nowhere'), null); assert.strictEqual(await w.a.ofThread(null, 'Thread1'), null);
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
  assert.deepStrictEqual(await w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), { ok: true, state: 'sent', via: 'Airbnb' });
  assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'Until 1 pm it is free.' }]); assert.deepStrictEqual(w.stands(), ['read 9002', 'sent 9002']);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), /was sent already/);
  const d = world(); await d.a.consider(EVENT); const [x] = await d.a.waitingFor(ME, d.p);
  assert.deepStrictEqual(await d.a.act({ id: 3 }, ME, { do: 'dismiss', reading: x.reading }), { ok: true, state: 'dismissed' }); assert.deepStrictEqual(await d.a.waitingFor(ME, d.p), []);
  const c = world(); await c.a.consider(EVENT); const [z] = await c.a.waitingFor(ME, c.p); await c.a.act({ id: 3 }, ME, { do: 'send', reading: z.reading, text: 'Until noon.' }); assert.deepStrictEqual([c.stands(), (await c.a.ofThread(ME, 'Thread1')).state], [['read 9002', 'edited 9002'], 'sent'], 'changed, then sent');
  const moved = world(); await moved.a.consider(EVENT); const [y] = await moved.a.waitingFor(ME, moved.p); moved.index.rows[0].tail = 9998; assert.strictEqual((await moved.a.waitingFor(ME, moved.p)).length, 1, 'a line of the log after it changes nothing'); moved.index.rows[0].said = { no: 9999, way: 'out', at: 1 };
  await refused(moved.a.act({ id: 3 }, ME, { do: 'send', reading: y.reading }), /has moved on since Genie AI read it/);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: 'LateCheckout' }), /not an answer of Genie AI's that waits for you/);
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
  assert.deepStrictEqual(page.reader, { name: 'ChatGPT', handle: 'ChatGPT', on: false }); assert.deepStrictEqual(page.auto, { on: false, sure: 85 }); assert.deepStrictEqual(w.stands(), [], 'a chat is no conversation');
});
t('what nobody read as it came is looked for: of the last day, where the last word is the guest\'s, and not while it may still be on its way', async () => {
  const HOUR = 3600000, AT = Date.parse('2026-12-16T09:00:00Z'), SITE = { id: 3 };
  const w = world(); w.now = AT + 60000; assert.strictEqual(await w.a.missed(SITE), ''); assert.strictEqual(w.asks.length, 0, 'it came a minute ago: whoever wrote it down is about to read it');
  w.now = AT + 2 * HOUR; assert.strictEqual(await w.a.missed(SITE), '1 message that nobody had read was read'); assert.deepStrictEqual([w.asks.length, w.asks[0].me, w.stands(), w.sent], [1, 1, ['read 9002'], []]);
  assert.strictEqual(await w.a.missed(SITE), '', 'and once'); assert.strictEqual(w.asks.length, 1);
  const none = async (what, set, at = AT + 2 * HOUR, more) => { const x = world(more); x.now = at; set(x); assert.strictEqual(await x.a.missed(SITE), '', what); assert.strictEqual(x.asks.length, 0, what); };
  await none('older than a day', () => {}, AT + 25 * HOUR); await none('we had the last word', x => { x.index.rows[0].said.way = 'out'; }); await none('done', x => { x.index.rows[0].done = true; }); await none('snoozed', x => { x.index.rows[0].snoozed = true; });
  await none('reading is off', () => {}, undefined, { featureOn: false }); await none('somebody else\'s connection', x => { x.index.sources[0].creator = 2; }); await none('the listings are still being read', x => { x.index.waiting = true; });
  // one whose key answers no more is asked once a turn, and one that is being read already is left to that
  const bad = world({ answer: 'No idea.' }); bad.now = AT + 2 * HOUR; bad.index.rows.push({ ...bad.index.rows[0], said: { ...bad.index.rows[0].said } }); await bad.a.missed(SITE); assert.strictEqual(bad.asks.length, 1);
  const two = world(); two.now = AT + 2 * HOUR; assert.deepStrictEqual(await Promise.all([two.a.consider(EVENT), two.a.consider(EVENT)]), ['read', 'busy']); assert.strictEqual(two.asks.length, 1);
});
t('a review is drafted from what the listing says to anyone, never from the stay, and answered where it stands: its draft is copied, and never sent from here', async () => {
  const HOUR = 3600000, AT = Date.parse('2026-12-16T09:00:00Z'), review = (answer = { intent: 'Loved the view, found the bed hard', skill: 0, confidence: 88, reply: 'Thank you, Ana! We heard you about the bed.', person: 'Look at the bed' }) => { const w = world({ auto: '80', answer }); w.index.rows[0].kind = 'GuestReviews'; w.index.rows[0].said = { no: 9002, way: '', at: AT / 1000 };
    Object.assign(w.thread, { kind: 'GuestReviews', title: '7.6 out of 10 · Airbnb review', about: [...w.thread.about, { handle: 'S00000000000003', name: 'Ana', kind: 'Guest' }], items: [{ type: 'msg', tag: 'Msg2', way: 'in', who: 'Guest', text: 'Great view, hard bed.', time: '2026-12-16T09:00:00Z' }] }); return w; };
  const w = review(); assert.strictEqual(await w.a.consider({ ...EVENT, born: 'GuestReviews' }), 'read'); const { text, system } = w.asks[0];
  assert.ok(/^\(AnswerAGuestReview/.test(system) && /^space = /m.test(text)); for (const line of ['guest = Ana', 'where = 7.6 out of 10 · Airbnb review', 'asked = Great view, hard bed.', 'listing = Suite 201']) assert.ok(text.split('\n').includes(line), line);
  assert.deepStrictEqual([w.stays, w.told], [[''], [[]]], 'nothing of the stay is even read'); assert.ok(!/wants|What guests want/.test(text)); assert.deepStrictEqual([w.stands(), w.sent], [['read 9002'], []], 'never by itself, however sure');
  const [x] = await w.a.waitingFor(ME, w.p); assert.deepStrictEqual([x.review, x.text, x.reply, x.person, x.confidence], [true, undefined, 'Thank you, Ana! We heard you about the bed.', 'Look at the bed', 88]);
  await assert.rejects(w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }), /answered where it stands/); assert.deepStrictEqual(w.sent, []); assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).review, true); assert.strictEqual((await w.a.record(ME, w.p)).good, 0);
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
t('its answers are counted: good as it wrote them, changed, set aside, and the ones the team wrote past once somebody says how they were; enough of them, and whoever runs the space is asked once', async () => {
  const SITE = { id: 3 }, w = world(); w.now = Date.parse('2026-12-16T12:00:00Z'); w.index.rows[0].last = w.now / 1000 - 3600;
  // twenty-three conversations, each read once
  const rows = Array.from({ length: 23 }, (x, i) => ({ ...w.index.rows[0], intent: 9200 + i * 10, tail: 9201 + i * 10, said: { no: 9201 + i * 10, way: 'in', at: w.now / 1000 - 3600 } }));
  w.index.rows.splice(0, 1, ...rows); const read = (i, state, skill = 'LateCheckout') => { const id = 30000 + i; w.intents.set(id, { id, hashtag: 'R' + i, body: 'Genie AI: x\nUntil 1 pm it is free.', creator: 77 }); if (skill) w.links.push({ id: 40000 + i * 9, type: MENTION, creator: 77, entity_in: ID.GenieSkillUsed, intent_in: id, value: skill });
    else w.links.push({ id: 40000 + i * 9, type: MENTION, creator: 77, entity_in: ID.GenieAnsweredFromFacts, intent_in: id, value: null }); w.links.push({ id: 40001 + i * 9, type: MENTION, creator: 77, entity_in: ID.GenieAI, intent_in: id, value: WHERE.say('thread', rows[i].intent) });
    ['read', ...(state === 'read' ? [] : [state])].forEach((k, n) => w.links.push({ id: 40002 + i * 9 + n, type: LISTED, creator: 1, entity_out: ID.ConversationAside, entity_in: STANDS.id(k), intent_in: id, intent_out: rows[i].intent, num: rows[i].said.no })); };
  for (let i = 0; i < 18; i++) read(i, 'sent'); read(18, 'edited'); read(19, 'dismissed', ''); read(20, 'read'); read(21, 'read'); read(22, 'read');
  rows[20].said = { no: 9999, way: 'out', at: 1 }; rows[21].said = { no: 9998, way: 'out', at: 1 };
  const rec = async () => { w.now += 120000; return w.a.record(ME, w.p); };
  assert.deepStrictEqual(await rec(), { good: 18, changed: 1, aside: 1, need: 20, skills: [{ tag: '', name: '', n: 1 }, { tag: 'LateCheckout', name: 'Late checkout', n: 1 }] }, 'one that still waits, and one written past, count for nothing yet');
  assert.strictEqual(await w.a.missed(SITE), ''); assert.strictEqual(w.errands, undefined);
  // the two written past, each beside what the team wrote
  w.thread.items = [{ type: 'msg', no: 9401, tag: 'Msg2', way: 'in', text: 'Can we leave at 1 pm?' }, { type: 'msg', no: 9402, way: 'note', text: 'A note' }, { type: 'msg', no: 9403, way: 'out', text: 'Yes, until 1.' }, { type: 'msg', no: 9404, way: 'out', text: 'Safe travels!' }, { type: 'msg', no: 9405, way: 'in', text: 'Thanks' }];
  for (const r of rows) w.intents.set(r.intent, { id: r.intent, hashtag: 'Thread' + r.intent, body: 'Ana\n;@GuestyCanada', creator: CONN }); 
  const past = await w.a.past(SITE, ME, { space: 'Superhost' }); assert.deepStrictEqual([past.past.map(x => [x.reading, x.reply, x.ours]), past.more], [[['R20', 'Until 1 pm it is free.', 'Yes, until 1.\n\nSafe travels!']], 0], 'one whose conversation does not say what was answered is not shown');
  w.found = tag => ({ row: rows.find(r => 'Thread' + r.intent === tag), source: w.index.sources[0], intent: { hashtag: tag } });
  await refused(w.a.act(SITE, { id: 1, viaKey: true }, { do: 'good', reading: 'R20' }), /Only a person signed in/); await w.a.act(SITE, ME, { do: 'good', reading: 'R20' }); assert.deepStrictEqual([(await rec()).good, w.stands().length], [19, 43], 'where the conversation stands is as it was');
  await w.a.act(SITE, ME, { do: 'bad', reading: 'R21' }); assert.deepStrictEqual((({ good, aside }) => [good, aside])(await rec()), [19, 2]); assert.deepStrictEqual((await w.a.past(SITE, ME, { space: 'Superhost' })).past, []);
  await w.a.act(SITE, ME, { do: 'good', reading: 'R21' }); assert.deepStrictEqual((({ good, aside }) => [good, aside])(await rec()), [20, 1], 'and it may be said anew');
  assert.match(await w.a.missed(SITE), /somebody was asked whether Genie may send by itself/); assert.deepStrictEqual([w.errands.length, w.errands[0].to, w.errands[0].of], [1, [1], 'Superhost']); assert.match(w.errands[0].says[0], /^20 of its answers were good/); assert.deepStrictEqual(w.sent, []);
  assert.strictEqual(await w.a.missed(SITE), '', 'asked once'); assert.strictEqual((await w.a.autoOf(w.p)).on, false, 'nothing is switched on by it'); assert.strictEqual((await w.a.page(ME, {})).record.good, 20);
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
  await refused(other.a.setTell(SITE, ME, { space: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'near' }), /Only whoever runs Superhost Management decides what Genie AI tells a guest/);
  const { always, ...rest } = await other.a.tells(SITE, ME, { space: 'Superhost' }); assert.deepStrictEqual(rest, { ok: true, can: false, ready: true, near: 3, sets: false, fields: [] });
  assert.deepStrictEqual(always.map(x => [x.tier, x.fields]), [['anyone', ['Title']], ['confirmed', []], ['near', ['Key Code']]], 'and what is told in every space, as the ledger lists it');
  const none = world(); none.noFields = true; assert.deepStrictEqual((await none.a.tells(SITE, ME, { space: 'Superhost' })).fields, [], 'a member the list is not open to');
});
t('only whoever runs the space switches sending by itself, with how sure, and turning it on is confirmed', async () => {
  const w = world();
  await refused(w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90 }), /has to be confirmed/);
  await refused(w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 20, confirmed: true }), /a number from 50 to 100/);
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90, confirmed: true }), { ok: true, auto: { on: true, sure: 90 } });
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: false }), { ok: true, auto: { on: false, sure: 85 } });
  await refused(world({ runs: false }).a.setAuto({ id: 3 }, ME, { space: 'Superhost', on: true, sure: 90, confirmed: true }), /Only whoever runs Superhost Management/);
});

Promise.all(waiting).then(() => console.log('genie ai: ' + passed + ' passed'));
