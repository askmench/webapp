// Genie AI (apps/7704294.js; Shervin, 16 December 2026, 1:44 am): "Every time an inbound message comes, we want to scan that
// to see what the intent is and if we can match it to one of the skills ... go through the responding process if we have
// high confidence. If we don't, then we leave it as pending for a human to review." Run: node apps/7704294.test.js
const assert = require('assert');
const make = require('./7704294');
const { catalogue, factsText, askFor, readAnswer, replyOf, sends, MOST, SURE, FRESH } = make;
// what a model is told is on the ledger: here each skill stands in as the bare list of what it holds, and the one a catalogue is made of as a form of its size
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
  const near = make.relevance(three, 'parking garage'); assert.ok(near.get(three[1]) > 0 && near.get(three[0]) === 0);
});
t('what it answered is read: the intent, the skill by its number, the reply, how sure', () => {
  const c = catalogue(SKILLS, 5);
  const r = readAnswer('```json\n{"intent": "Wants to leave at 1 pm", "skill": 1, "confidence": 92, "reply": "Hi Ana,\\nno later than 11 am here.", "person": ""}\n```', c.byNumber);
  assert.deepStrictEqual({ ...r, skill: r.skill.hashtag }, { intent: 'Wants to leave at 1 pm', skill: 'SuiteRule', confidence: 92, reply: 'Hi Ana,\nno later than 11 am here.', person: '' });
});
t('no skill, a placeholder left in, or nothing to say is never sure, and never an answer to send', () => {
  const c = catalogue(SKILLS, 5);
  assert.deepStrictEqual(readAnswer('{"intent": "Asks for a refund", "skill": 0, "confidence": 95, "reply": "Sure, refunded!", "person": "decide the refund"}', c.byNumber), { intent: 'Asks for a refund', skill: null, confidence: 0, reply: '', person: 'decide the refund' });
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
t('what is known is told with what may not be: nothing that lets someone in without a booked stay near its start', () => {
  const place = { t: 'Suite 201', facts: [['Check-out time', '11:00']] };
  assert.match(factsText({ listing: place, stay: null, today: '2026-12-16' }), /^\(TellGenieAboutAStay\)\nproperty = Suite 201\nfacts of the property = Check-out time: 11:00\ntoday = 2026-12-16$/);
  assert.match(factsText({ listing: place, stay: { booked: false, phase: '', facts: [['Guest', 'Ana']] } }), /\nstay = true\nfacts of the stay = Guest: Ana\nno booking = true$/);
  assert.match(factsText({ listing: place, stay: { booked: true, phase: 'before', facts: [] } }), /\nfar off = true$/);
  assert.ok(!/no booking|far off|over = /.test(factsText({ listing: place, stay: { booked: true, phase: 'during', facts: [['Key code', '4321']] } })));
  assert.strictEqual(factsText(null), '(TellGenieAboutAStay)', 'nothing known');
});
t('the question: the facts, the conversation oldest first, the message to answer, the skills', () => {
  const { system, text } = askFor({ team: 'Superhost Management', facts: { listing: { t: 'Suite 201', facts: [] }, stay: null }, turns: [{ way: 'in', who: 'Ana', text: 'Hi', time: '2026-12-16T09:00:00Z' }, { way: 'out', text: 'Hello Ana' }], asked: 'Can we leave at 1?', skills: catalogue(SKILLS, 5).text });
  assert.ok(/^team = Superhost Management$/m.test(system) && /^a placeholder = \{\{guest_first\}\}$/m.test(system), 'a placeholder is told as it is written');      // (48 of the 95 saved replies hold one, some for a custom field Genie AI is not told)
  assert.ok(text.indexOf('turns: guest = true; who = Ana; time = 2026-12-16 09:00; words = Hi;') > 0 && text.indexOf('who = Ana') < text.indexOf('turns: words = Hello Ana;'), text);
  assert.ok(/^asked = Can we leave at 1\?$/m.test(text) && /^skills = 1\. Late checkout in the suite/m.test(text) && /^property = Suite 201$/m.test(text));
  assert.ok(!/^skills = /m.test(askFor({ facts: null, asked: 'Hi', skills: '' }).text));
});
t('sent by itself only where the project says so, a skill answered, nothing is left for a person, and it is sure enough', () => {
  const ok = { skill: { tag: 'A' }, reply: 'Hi', person: '', confidence: 90 };
  assert.strictEqual(sends(ok, { on: true, sure: 85 }), true);
  assert.strictEqual(sends(ok, { on: false, sure: 85 }), false); assert.strictEqual(sends(ok, null), false);
  assert.strictEqual(sends({ ...ok, confidence: 84 }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, person: 'check the booking' }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, skill: null }, { on: true, sure: 85 }), false); assert.strictEqual(sends({ ...ok, reply: '' }, { on: true, sure: 85 }), false);
  assert.strictEqual(sends({ ...ok, confidence: 40 }, { on: true, sure: 10 }), false, 'never below ' + SURE.least);
});
t('the words of a reading: what follows its title, without the lines that only reference', () => {
  assert.strictEqual(replyOf('Genie AI: wants a late checkout\nHi Ana,\n\nuntil 1 pm it is free.\n@GenieGuestReplies\n_@Shervin asked, with their own key\n;@GuestyCanada\n@GenieAI thread:500\n@InputTokens 1200'), 'Hi Ana,\n\nuntil 1 pm it is free.');
});

/* ---------- the ledger, as a small stand-in ---------- */
class Say extends Error {}
const ID = { GenieAI: 7704294, GenieAsked: 11, GenieIntent: 12, GenieSkillUsed: 13, GenieConfidence: 14, GenieAutoReply: 15, ConversationAside: 16, GenieGuestReplies: 17, GenieTells: 18 };
const MENTION = 31835, ONLY = 27984, ME = { id: 1 }, CONN = 10, PROJECT = 500, HEAD = 9000;
function world({ answer = { intent: 'Wants to leave later', skill: 1, confidence: 92, reply: 'Until 1 pm it is free.', person: '' }, featureOn = true, connected = true, auto = '', runs = true } = {}) {
  const out = { told: [], readers: [1], phones: {}, asked: [] };
  const users = new Map([[1, { handle: 'Shervin', name: 'Shervin' }], [CONN, { handle: 'GuestyCanada', name: 'Guesty Canada' }], [77, { handle: 'GPT6', name: 'GPT 6' }], ...Object.entries(ID).map(([h, id]) => [id, { handle: h, name: h }])]);
  const posts = new Map([[HEAD, { id: HEAD, hashtag: 'Thread1', body: 'Ana, 18 to 21 December\n;@GuestyCanada', creator: CONN }], [9001, { id: 9001, hashtag: 'Msg1', body: 'x', creator: CONN }], [9002, { id: 9002, hashtag: 'Msg2', body: 'x', creator: CONN }],
    [8000, { id: 8000, hashtag: 'LateCheckout', body: 'Late checkout\n\nUntil 1 pm it is free.', creator: 1 }]]);
  const links = [{ id: 1, type: ONLY, creator: CONN, user_in: CONN, post_in: HEAD }], asks = [], sent = [];
  if (auto) links.push({ id: 2, type: ID.GenieAutoReply, creator: 1, user_in: 1, user_out: PROJECT, value: auto });
  let next = 20000;
  const thread = { ok: true, kind: 'Conversations', done: false, tag: 'Thread1', about: [{ handle: 'S00000000000001', kind: 'Listing' }, { handle: 'S00000000000002', kind: 'Reservation' }],
    messages: [{ tag: 'Msg1', way: 'out', who: 'Team', text: 'Welcome!', time: '2026-12-16T08:00:00Z' }, { tag: 'Msg2', way: 'in', who: 'Ana', text: 'Can we leave at 1 pm?', time: '2026-12-16T09:00:00Z' }] };
  const index = { sources: [{ id: CONN, creator: 1 }], listings: new Map([[5, { handle: 'S00000000000001', name: 'Suite 201' }]]), rows: [{ post: HEAD, source: CONN, kind: 'Conversations', done: false, snoozed: false, tail: 9002, last: 1797412800, listing: 5 }] };
  const q = async (sql, args) => {
    if (/SELECT mench\.append/.test(sql)) { const l = { id: ++next, creator: args[1], type: args[2] }; if (/p_post_in => \$4, p_post_out => \$5/.test(sql)) Object.assign(l, { post_in: args[3], post_out: args[4], value: args[5] }); else if (/p_user_in => \$4, p_user_out => \$5/.test(sql)) Object.assign(l, { user_in: args[3], user_out: args[4], value: args[5] }); else Object.assign(l, { user_in: args[1], user_out: args[3], value: args[4] }); links.push(l); return [{ id: l.id }]; }
    if (/FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => users.has(id)).map(id => ({ id, ...users.get(id) }));
    if (/FROM mench\.users WHERE id = \$1/.test(sql)) { const u = users.get(Number(args[0])); return u ? [u] : []; }
    if (/SELECT id FROM mench\.users WHERE handle = \$1/.test(sql)) return [...users].filter(([, u]) => u.handle === args[0]).map(([id]) => ({ id }));
    if (/FROM mench\.posts p JOIN mench\.users u ON u\.id = p\.creator WHERE p\.id = ANY/.test(sql)) return args[0].filter(id => posts.has(id)).map(id => ({ ...posts.get(id), time: '2026-12-16T09:01:00Z', ...users.get(posts.get(id).creator) }));
    if (/SELECT post_in, user_in, value FROM mench\.links WHERE post_in = ANY/.test(sql)) return links.filter(l => args[0].includes(l.post_in) && args[1].includes(l.user_in) && l.type === args[2] && l.value != null);
    if (/SELECT hashtag, body FROM mench\.posts WHERE lower\(hashtag\) = ANY/.test(sql)) return [...posts.values()].filter(p => args[0].includes(p.hashtag.toLowerCase()));
    if (/SELECT value FROM mench\.links WHERE type = \$1 AND user_out = \$2/.test(sql)) return links.filter(l => l.type === args[0] && l.user_out === args[1] && args[2].includes(l.creator) && l.user_in === l.creator).sort((a, b) => b.id - a.id).slice(0, 1);
    if (/SELECT l\.post_in AS id, l\.value FROM mench\.links l WHERE l\.user_in = \$1/.test(sql)) { const key = args.length === 5 ? args[3] : '', me = args[args.length - 1];
      return links.filter(l => l.user_in === args[0] && l.type === MENTION && (key ? l.value === key : /^chat:/.test(l.value || '')) && links.some(o => o.post_in === l.post_in && o.type === ONLY && o.user_in === me)).map(l => ({ id: l.post_in, value: l.value })).sort((a, b) => b.id - a.id); }
    if (/u\.handle ~ '\^S\[0-9a-f\]\{14\}\$' ORDER BY l\.id/.test(sql)) return [];
    if (/SELECT DISTINCT ON \(l\.user_in\) l\.user_in, l\.value FROM mench\.links l WHERE l\.type = \$1 AND l\.user_out = \$2/.test(sql)) { const out = new Map(); for (const l of links.filter(x => x.type === args[0] && x.user_out === args[1] && args[2].includes(x.creator) && x.user_in).sort((a, b) => a.id - b.id)) out.set(l.user_in, l); return [...out.values()]; }
    if (/SELECT id, coalesce\(nullif\(name, ''\), handle\) AS name FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => users.has(id)).map(id => ({ id, name: users.get(id).name }));
    if (/SELECT handle FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => users.has(id)).map(id => ({ handle: users.get(id).handle }));
    if (/SELECT l\.post_out, l\.post_in, l\.value FROM mench\.links l WHERE l\.type = \$1/.test(sql)) return links.filter(x => x.type === args[0] && args[1].includes(x.post_out) && /^genie:/.test(x.value || '') && args[2].includes(x.creator)).sort((a, b) => a.id - b.id);
    if (/SELECT DISTINCT creator FROM mench\.links WHERE type = \$1/.test(sql)) return args[0] === ID.GenieGuestReplies ? out.readers.map(creator => ({ creator })) : [];
    if (/SELECT DISTINCT ON \(l\.post_out\)/.test(sql)) { const out = new Map(); for (const l of links.filter(x => x.type === args[0] && args[1].includes(x.post_out) && /^genie:/.test(x.value || '') && args[2].includes(x.creator)).sort((a, b) => a.id - b.id)) out.set(l.post_out, l); return [...out.values()]; }
    if (/SELECT 1 FROM mench\.links l WHERE l\.type = \$1 AND l\.post_out = \$2 AND l\.value LIKE 'genie:%'/.test(sql)) return links.filter(l => l.type === args[0] && l.post_out === args[1] && /^genie:/.test(l.value || '')).slice(0, 1);
    if (/SELECT hashtag FROM mench\.posts WHERE id = \$1/.test(sql)) { const p = posts.get(Number(args[0])); return p ? [{ hashtag: p.hashtag }] : []; }
    if (/SELECT id FROM mench\.posts WHERE lower\(hashtag\) = lower\(\$1\)/.test(sql)) return [...posts.values()].filter(p => p.hashtag.toLowerCase() === String(args[0]).toLowerCase()).map(p => ({ id: p.id }));
    if (/SELECT u\.handle FROM mench\.links l JOIN mench\.users u ON u\.id = l\.user_in WHERE l\.post_in = \$1 AND l\.type = \$2/.test(sql)) return links.filter(l => l.post_in === args[0] && l.type === args[1]).map(l => ({ handle: users.get(l.user_in).handle }));
    if (/SELECT id, hashtag, body FROM mench\.posts WHERE id = ANY/.test(sql)) return args[0].filter(id => posts.has(id)).map(id => posts.get(id));
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 100));
  };
  // the member's AI, as ai.js hands a feature out: what it is asked is kept, and what it made is written as a post with its lines
  const ai = { featureBy: async (me, born, own) => !connected ? null : featureOn ? { name: 'ChatGPT', handle: 'ChatGPT', on: true } : own ? { name: 'ChatGPT', handle: 'ChatGPT', on: false } : null,
    feature: async (site, me, born, o) => {
      if (!connected || (!featureOn && !o.own)) return null;
      asks.push({ me: me.id, system: o.system, text: o.text, limits: o.limits, own: !!o.own });
      const said = o.reshape(typeof answer === 'string' ? answer : JSON.stringify(answer));
      if (!said) throw new Say('ChatGPT sent back an answer that could not be read');
      const id = ++next, lines = o.more(said), title = o.title(said);
      posts.set(id, { id, hashtag: 'Reading' + id, body: [title, said, ...o.limits, ...lines].join('\n'), creator: 77 });
      for (const line of lines) { const m = /^@(\S+)(?: (.*))?$/.exec(line), u = m && [...users].find(([, x]) => x.handle === m[1]); if (u) links.push({ id: ++next, type: MENTION, creator: 77, user_in: u[0], post_in: id, value: m[2] === undefined ? null : m[2] }); }
      for (const l of o.limits) { const u = [...users].find(([, x]) => ';@' + x.handle === l); if (u) links.push({ id: ++next, type: ONLY, creator: 77, user_in: u[0], post_in: id }); }
      return { text: said, hashtag: 'Reading' + id, id, by: { handle: 'GPT6', name: 'GPT 6' }, app: { handle: 'ChatGPT', name: 'ChatGPT' }, model: 'gpt-6' };
    } };
  const p = { id: PROJECT, handle: 'Superhost', name: 'Superhost Management', cover: '', runs, runners: new Set([1]), people: new Set([1, 99]), conns: new Set([CONN]), listings: [{ id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201' }] };
  const skillsList = [{ hashtag: 'LateCheckout', name: 'Late checkout', when: 'A guest asks to leave later', how: 'Until 1 pm it is free.', scope: { every: true, ids: [], off: 0 } }];
  const skills = { projectsOf: async () => [p], forProject: async () => skillsList };
  const facts = { listing: { id: 5, pid: 0, h: 'S00000000000001', t: 'Suite 201', live: true, facts: [['Check-out time', '11:00']] }, stay: { id: 6, h: 'S00000000000002', guest: 'Ana', status: 'confirmed', booked: true, in: '2026-12-18', out: '2026-12-21', phase: 'soon', facts: [['Guest', 'Ana']] }, today: '2026-12-16' };
  const portfolio = { stayOfPhone: async (me, phone) => (out.phonesLoading ? null : out.phones[phone]), genieFacts: async (me, o) => { out.told.push(o.tells || []); out.asked.push(o); return (out.noPlace ? { listing: null, stay: null } : o.reservation || o.listing ? facts : { listing: null, stay: null }); }, genieStays: async () => [{ h: 'S00000000000002', guest: 'Ana', code: 'HM1', in: '2026-12-18', out: '2026-12-21', status: 'confirmed' }] };
  const inbox = { forget: () => {}, thread: async () => thread, index: async () => index, found: async (me, tag) => (tag === 'Thread1' ? { row: index.rows[0], source: index.sources[0], post: posts.get(HEAD) } : null) };
  const messaging = { otherSide: async () => out.phone || '', genieSend: async (me, tag, o) => { sent.push({ auto: true, tag, ...o }); return { ok: true, state: 'sent', via: 'Airbnb' }; }, send: async (site, me, o) => { sent.push({ by: me.id, ...o }); return { ok: true, via: 'Airbnb' }; } };
  // the member's custom fields, as apps/3900164.js lists them: two of this project's connection, one of another's
  for (const [id, h, name] of [[301, 'CustomFieldInstructionsCheckin', 'Instructions Checkin'], [302, 'CustomFieldUnitLockboxCode', 'Unit Lockbox Code'], [303, 'CustomFieldPurposeOfYourVisit', 'Purpose of your visit'], [304, 'CustomFieldElsewhere', 'Elsewhere']]) users.set(id, { handle: h, name });
  const field = (id, conn, values) => ({ user: { id, handle: users.get(id).handle, name: users.get(id).name }, type: 'text', fields: [{ connection: conn, values }] });
  const customFields = { ok: true, all: true, kinds: [{ born: 'ReservationCustomFields', of: 'Reservations', users: [field(303, 'GuestyCanada', 700)] }, { born: 'ListingCustomFields', of: 'Listings', users: [field(301, 'GuestyCanada', 251), field(302, 'GuestyCanada', 73), field(304, 'GuestyUSA', 9)] }] };
  const pms = { reach: async id => (id === CONN ? { conn: { id: CONN, creator: 1, company: PROJECT }, own: { id: 3 } } : null), customFields: async () => { if (out.noFields) throw new Say('This app is open to administrators for now'); return customFields; } };
  const timers = [];
  const a = make({ q, pool: {}, pub: { Say }, pms, portfolio, skills, inbox, messaging, ai, born: { idsOf: async (q2, hs) => Object.fromEntries(hs.map(h => [h.toLowerCase(), ID[h]]).filter(x => x[1])) }, admins: new Set(),
    now: () => Date.parse('2026-12-16T09:01:00Z'), later: (fn, ms) => { const x = { fn, ms, off: false }; timers.push(x); return x; }, cancel: x => { x.off = true; } });
  const stands = () => links.filter(l => l.type === ID.ConversationAside).map(l => l.value);
  Object.assign(out, { a, asks, sent, links, posts, thread, index, timers, stands, p, skillsList, answerWith: x => { answer = x; } });
  return out;
}
const EVENT = { conn: CONN, site: 3, born: 'Conversations', head: HEAD, post: 9002, at: Date.parse('2026-12-16T09:00:00Z') / 1000, newest: true };
const refused = async (pr, re) => { try { await pr; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('a guest\'s new message is read once they have stopped writing; one from an import, of another kind or already answered over is not', () => {
  const w = world();
  w.a.heard(EVENT); w.a.heard(EVENT);
  assert.deepStrictEqual(w.timers.map(x => [x.ms, x.off]), [[20000, true], [20000, false]], 'the second message waits anew');
  for (const e of [{ ...EVENT, at: EVENT.at - FRESH - 120 }, { ...EVENT, born: 'PMSEmails' }, { ...EVENT, head: 0 }, { ...EVENT, born: 'GuestReviews', at: EVENT.at - 8 * 86400 }, null]) w.a.heard(e);
  assert.strictEqual(w.timers.length, 2);
  // a review reaches a PMS days after it was written; a PMS's own note may already stand after a message: both are looked at
  w.a.heard({ ...EVENT, head: 9500, born: 'GuestReviews', at: EVENT.at - 3 * 86400 }); w.a.heard({ ...EVENT, head: 9600, newest: false }); w.a.heard({ ...EVENT, head: 9700, born: 'PMSTexts' });
  assert.strictEqual(w.timers.length, 5);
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
t('a conversation whose property is not known is not read', async () => {
  const w = world(); w.noPlace = true;
  assert.strictEqual(await w.a.consider(EVENT), 'no property'); assert.strictEqual(w.asks.length, 0);
});
t('it is read with its member\'s AI, kept to the conversation\'s readers, and stands as read: it waits for a person', async () => {
  const w = world();
  assert.strictEqual(await w.a.consider(EVENT), 'read');
  assert.strictEqual(w.asks.length, 1); assert.deepStrictEqual(w.asks[0].limits, [';@GuestyCanada']); assert.strictEqual(w.asks[0].own, false);
  assert.match(w.asks[0].text, /Check-out time: 11:00[\s\S]*\nasked = Can we leave at 1 pm\?\nskills = 1\. Late checkout[\s\S]*turns: time = 2026-12-16 08:00; words = Welcome!;/);
  assert.deepStrictEqual(w.stands(), ['genie:read:9002']); assert.deepStrictEqual(w.sent, [], 'nothing is sent by itself');
  const [wait] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual({ thread: wait.thread, title: wait.title, listing: wait.listing, asked: wait.asked, intent: wait.intent, skill: wait.skill, confidence: wait.confidence, reply: wait.reply },
    { thread: 'Thread1', title: 'Ana, 18 to 21 December', listing: 'Suite 201', asked: 'Can we leave at 1 pm?', intent: 'Wants to leave later', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92, reply: 'Until 1 pm it is free.' });
  assert.strictEqual(await w.a.count(ME), 1);
  assert.strictEqual(await w.a.consider(EVENT), 'read'); assert.strictEqual(w.asks.length, 1, 'the same message is not read twice');
});
t('where its member has not turned the feature on, or the conversation was answered since, no AI is asked', async () => {
  const off = world({ featureOn: false }); assert.strictEqual(await off.a.consider(EVENT), 'off'); assert.strictEqual(off.asks.length, 0);
  const w = world(); w.thread.messages.push({ tag: 'Msg1', way: 'out', who: 'Team', text: 'Sure!' });
  assert.strictEqual(await w.a.consider(EVENT), 'answered'); assert.strictEqual(w.asks.length, 0);
  const done = world(); done.thread.done = true; assert.strictEqual(await done.a.consider(EVENT), 'not listed');
});
t('sent by itself where whoever runs the project switched it on and it is sure enough; else it waits', async () => {
  const w = world({ auto: '85' });
  assert.strictEqual(await w.a.consider(EVENT), 'read');
  assert.deepStrictEqual(w.sent, [{ auto: true, tag: 'Thread1', text: 'Until 1 pm it is free.', by: 77, who: 'Genie AI (gpt-6)' }]);
  assert.deepStrictEqual(w.stands(), ['genie:read:9002', 'genie:auto:9002']); assert.deepStrictEqual(await w.a.waitingFor(ME, w.p), []);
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
  w.index.rows[0].tail = 9999; assert.strictEqual((await w.a.ofThread(ME, 'Thread1')).current, false, 'the conversation went on since');
  assert.strictEqual(await w.a.ofThread(ME, 'Nowhere'), null); assert.strictEqual(await w.a.ofThread(null, 'Thread1'), null);
});
t('no skill fits: the reading says so, nothing can be sent as it is, and it waits for a person', async () => {
  const w = world({ auto: '85', answer: { intent: 'Asks where to buy skis', skill: 0, confidence: 0, reply: '', person: '' } });
  await w.a.consider(EVENT);
  const [wait] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual({ skill: wait.skill, reply: wait.reply, note: wait.note, confidence: wait.confidence }, { skill: null, reply: '', note: 'No skill of the team answers this.', confidence: 0 });
  assert.deepStrictEqual(w.sent, []);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), /found no skill for this: write the answer yourself/);
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading, text: 'There is a shop on Main Street.' });
  assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'There is a shop on Main Street.' }]);
});
t('a person sends it as it is or changed, as their own, or sets it aside; once, and only while it is the newest', async () => {
  const w = world(); await w.a.consider(EVENT);
  const [wait] = await w.a.waitingFor(ME, w.p);
  await refused(w.a.act({ id: 3 }, { id: 1, viaKey: true }, { do: 'send', reading: wait.reading }), /Only a person signed in/);
  assert.deepStrictEqual(await w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), { ok: true, state: 'sent', via: 'Airbnb' });
  assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'Until 1 pm it is free.' }]); assert.deepStrictEqual(w.stands(), ['genie:read:9002', 'genie:sent:9002']);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: wait.reading }), /was sent already/);
  const d = world(); await d.a.consider(EVENT); const [x] = await d.a.waitingFor(ME, d.p);
  assert.deepStrictEqual(await d.a.act({ id: 3 }, ME, { do: 'dismiss', reading: x.reading }), { ok: true, state: 'dismissed' }); assert.deepStrictEqual(await d.a.waitingFor(ME, d.p), []);
  const moved = world(); await moved.a.consider(EVENT); const [y] = await moved.a.waitingFor(ME, moved.p); moved.index.rows[0].tail = 9999;
  await refused(moved.a.act({ id: 3 }, ME, { do: 'send', reading: y.reading }), /has moved on since Genie AI read it/);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: 'LateCheckout' }), /not an answer of Genie AI's that waits for you/);
});
t('the chat: a member asks as a guest would; a turn is a reading kept to them, and the turns of a chat go on from each other', async () => {
  const w = world({ featureOn: false });
  const r = await w.a.ask({ id: 3 }, ME, { project: 'Superhost', listing: 'S00000000000001', stay: 'S00000000000002', text: 'Can we leave at 1 pm?' });
  assert.match(r.chat, /^[a-f0-9]{12}$/); assert.deepStrictEqual({ asked: r.turn.asked, reply: r.turn.reply, skill: r.turn.skill, confidence: r.turn.confidence }, { asked: 'Can we leave at 1 pm?', reply: 'Until 1 pm it is free.', skill: { tag: 'LateCheckout', name: 'Late checkout' }, confidence: 92 });
  assert.deepStrictEqual({ limits: w.asks[0].limits, own: w.asks[0].own }, { limits: [';@Shervin'], own: true }); assert.ok(!/The conversation so far/.test(w.asks[0].text));
  await w.a.ask({ id: 3 }, ME, { project: 'Superhost', listing: 'S00000000000001', chat: r.chat, text: 'And at 3 pm?' });
  assert.match(w.asks[1].text, /\nasked = And at 3 pm\?\n[\s\S]*turns: guest = true; words = Can we leave at 1 pm\?;\s+turns: words = Until 1 pm it is free\.;/);
  const page = await w.a.page(ME, { chat: r.chat });
  assert.deepStrictEqual(page.chats.map(c => [c.title, c.turns]), [['Can we leave at 1 pm?', 2]]); assert.deepStrictEqual(page.chat.turns.map(x => x.asked), ['Can we leave at 1 pm?', 'And at 3 pm?']);
  assert.deepStrictEqual(page.reader, { name: 'ChatGPT', handle: 'ChatGPT', on: false }); assert.deepStrictEqual(page.auto, { on: false, sure: SURE.usual }); assert.deepStrictEqual(w.stands(), [], 'a chat is no conversation');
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
t('what the chat refuses: nobody signed in, no AI app, a property or a stay that is not the project\'s, an answer that cannot be read', async () => {
  const w = world(), ok = { project: 'Superhost', listing: 'S00000000000001', text: 'Hello?' };
  await refused(w.a.ask({ id: 3 }, null, ok), /Sign in first/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, text: ' ' }), /Write what the guest asks/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, project: 'Nowhere' }), /Choose a team of yours/);
  await refused(w.a.ask({ id: 3 }, ME, { ...ok, listing: 'Sffffffffffffff' }), /Choose a property Genie is on for/);
  await refused(world({ connected: false }).a.ask({ id: 3 }, ME, ok), /connect one first/);
  await refused(world({ answer: 'I would say yes.' }).a.ask({ id: 3 }, ME, ok), /could not be read/);
});
t('a member sees what Genie AI would be told of a property and a stay of theirs, and of no other property', async () => {
  const w = world();
  const k = await w.a.known(ME, { listing: 'S00000000000001', stay: 'S00000000000002' });
  assert.deepStrictEqual(k, { ok: true, text: '(TellGenieAboutAStay)\nproperty = Suite 201\nfacts of the property = Check-out time: 11:00\nstay = true\nfacts of the stay = Guest: Ana\ntoday = 2026-12-16', stay: { booked: true, phase: 'soon' } });
  await refused(w.a.known(ME, { listing: 'Sffffffffffffff' }), /Choose a property Genie is on for/); await refused(w.a.known(ME, {}), /Choose a property/);
  assert.deepStrictEqual(await w.a.known(null, { listing: 'S00000000000001' }), { signin: true }); assert.strictEqual(w.asks.length, 0, 'no AI is asked');
});
t('whoever runs the project says who is told each custom field of its connections; until they do, none is told', async () => {
  const w = world(), SITE = { id: 3 };
  let r = await w.a.tells(SITE, ME, { project: 'Superhost' });
  assert.deepStrictEqual(r.fields.map(f => [f.name, f.of, f.values, f.tier]), [['Instructions Checkin', 'Listings', 251, 'off'], ['Unit Lockbox Code', 'Listings', 73, 'off'], ['Purpose of your visit', 'Reservations', 700, 'off']], 'the fields of this project\'s connections, a listing\'s first');
  assert.strictEqual(r.can, true); assert.deepStrictEqual(await w.a.tellsFor(w.p), []);
  await refused(w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'everyone' }), /Choose who is told/);
  await refused(w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldElsewhere', tier: 'near' }), /a custom field of this team's connections/);
  await refused(w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldUnitLockboxCode', tier: 'anyone' }), /has to be confirmed/);
  await refused(w.a.setTell(SITE, { id: 1, viaKey: true }, { project: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'near' }), /Only a person signed in/);
  assert.deepStrictEqual(await w.a.act(SITE, ME, { do: 'tell', project: 'Superhost', field: '@CustomFieldInstructionsCheckin', tier: 'near' }), { ok: true, field: 'CustomFieldInstructionsCheckin', tier: 'near' });
  await w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldPurposeOfYourVisit', tier: 'anyone', confirmed: true });
  assert.deepStrictEqual(w.links.filter(l => l.type === ID.GenieTells).map(l => [l.creator, l.user_in, l.user_out, l.value]), [[1, 301, 500, 'near:Listings'], [1, 303, 500, 'anyone:Reservations']]);
  assert.deepStrictEqual(await w.a.tellsFor(w.p), [{ id: 301, name: 'Instructions Checkin', tier: 'near', of: 'Listings' }, { id: 303, name: 'Purpose of your visit', tier: 'anyone', of: 'Reservations' }]);
  // what a message is read with, and what the member is shown of it
  await w.a.consider(EVENT); await w.a.known(ME, { listing: 'S00000000000001' });
  assert.deepStrictEqual(w.told.slice(-2).map(t => t.map(x => x.name)), [['Instructions Checkin', 'Purpose of your visit'], ['Instructions Checkin', 'Purpose of your visit']]);
  // taken back: the newest word stands
  await w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'off' });
  assert.deepStrictEqual((await w.a.tellsFor(w.p)).map(x => x.name), ['Purpose of your visit']);
  r = await w.a.tells(SITE, ME, { project: 'Superhost' }); assert.deepStrictEqual(r.fields.map(f => f.tier), ['off', 'off', 'anyone']);
  // a link someone who does not run the project wrote says nothing
  w.links.push({ id: 99999, type: ID.GenieTells, creator: 99, user_in: 302, user_out: 500, value: 'anyone:Listings' });
  w.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldPurposeOfYourVisit', tier: 'anyone', confirmed: true }).catch(() => {}); await new Promise(r2 => setImmediate(r2)); await new Promise(r2 => setImmediate(r2));
  assert.deepStrictEqual((await w.a.tellsFor(w.p)).map(x => x.name), ['Purpose of your visit']);
  // someone who does not run it sees what is told, and changes nothing
  const other = world({ runs: false });
  await refused(other.a.setTell(SITE, ME, { project: 'Superhost', field: 'CustomFieldInstructionsCheckin', tier: 'near' }), /Only whoever runs Superhost Management decides what Genie AI tells a guest/);
  assert.deepStrictEqual(await other.a.tells(SITE, ME, { project: 'Superhost' }), { ok: true, can: false, ready: true, fields: [] });
  const none = world(); none.noFields = true; assert.deepStrictEqual((await none.a.tells(SITE, ME, { project: 'Superhost' })).fields, [], 'a member the list is not open to');
});
t('only whoever runs the project switches sending by itself, with how sure, and turning it on is confirmed', async () => {
  const w = world();
  await refused(w.a.setAuto({ id: 3 }, ME, { project: 'Superhost', on: true, sure: 90 }), /has to be confirmed/);
  await refused(w.a.setAuto({ id: 3 }, ME, { project: 'Superhost', on: true, sure: 20, confirmed: true }), /a number from 50 to 100/);
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { project: 'Superhost', on: true, sure: 90, confirmed: true }), { ok: true, auto: { on: true, sure: 90 } });
  assert.deepStrictEqual(await w.a.setAuto({ id: 3 }, ME, { project: 'Superhost', on: false }), { ok: true, auto: { on: false, sure: SURE.usual } });
  await refused(world({ runs: false }).a.setAuto({ id: 3 }, ME, { project: 'Superhost', on: true, sure: 90, confirmed: true }), /Only whoever runs Superhost Management/);
});


/* ---------- 22 December 2026: what it missed, reviews and texts, and whether it is ready to send by itself ---------- */
const turnsOf = async n => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };
t('a conversation whose last word is the guest\'s and that nobody read is read; once, for whoever turned reading on, and not an old one', async () => {
  const w = world(), row = w.index.rows[0], NOW = Date.parse('2026-12-16T09:01:00Z') / 1000;
  Object.assign(row, { way: 'in', said: 9002, saidAt: NOW - 3600, tail: 9777 });      // the PMS wrote a note after the message
  assert.strictEqual(await w.a.catchUp(), 1); assert.deepStrictEqual(w.stands(), ['genie:read:9002']);
  assert.strictEqual((await w.a.waitingFor(ME, w.p)).length, 1, 'it waits for a person, though the newest post is a note');
  assert.strictEqual(await w.a.catchUp(), 0); assert.strictEqual(w.asks.length, 1, 'never twice');
  for (const change of [{ saidAt: NOW - 90000 }, { way: 'out' }, { done: true }, { snoozed: true }]) { const x = world(); Object.assign(x.index.rows[0], { way: 'in', said: 9002, saidAt: NOW - 3600 }, change); assert.strictEqual(await x.a.catchUp(), 0, JSON.stringify(change)); assert.strictEqual(x.asks.length, 0); }
  const off = world({ featureOn: false }); Object.assign(off.index.rows[0], { way: 'in', said: 9002, saidAt: NOW - 3600 }); assert.strictEqual(await off.a.catchUp(), 0); assert.strictEqual(off.asks.length, 0, 'reading is off');
  const loading = world(); Object.assign(loading.index.rows[0], { way: 'in', said: 9002, saidAt: NOW - 3600 }); loading.index.waiting = true; assert.strictEqual(await loading.a.catchUp(), 0);
  // someone else's connection is read with their key, not with this member's
  const other = world(); Object.assign(other.index.rows[0], { way: 'in', said: 9002, saidAt: NOW - 3600 }); other.index.sources[0].creator = 99; assert.strictEqual(await other.a.catchUp(), 0);
  // two that come to it at once read it once
  const two = world(); Object.assign(two.index.rows[0], { way: 'in', said: 9002, saidAt: NOW - 3600 }); const both = await Promise.all([two.a.consider(EVENT), two.a.consider(EVENT)]); assert.deepStrictEqual(both.sort(), ['busy', 'read']); assert.strictEqual(two.asks.length, 1);
});
t('a guest\'s review: told what the listing says to anyone and nothing of the stay; answered without a skill; its draft is copied, never sent', async () => {
  const w = world({ auto: '50', answer: { intent: 'Loved the view, found the bed hard', skill: 0, confidence: 88, reply: 'Thank you, Ana! We heard you about the bed.', person: 'look at the bed' } });
  Object.assign(w.thread, { kind: 'GuestReviews', about: [{ handle: 'S00000000000001', kind: 'Listing' }, { handle: 'S00000000000002', kind: 'Reservation' }, { handle: 'S00000000000003', name: 'Ana Gomez', kind: 'Guest' }],
    messages: [{ tag: 'Msg2', way: 'in', who: 'Guest', via: 'Airbnb review', text: 'Great view, hard bed.', time: '2026-12-15T09:00:00Z' }] });
  Object.assign(w.index.rows[0], { kind: 'GuestReviews' });
  assert.strictEqual(await w.a.consider({ ...EVENT, born: 'GuestReviews' }), 'read');
  assert.strictEqual(w.asked[0].reservation, '', 'the booking is not looked at'); assert.deepStrictEqual(w.told[0], [], 'nor a custom field');
  assert.match(w.asks[0].text, /^\(AnswerAGuestReview, shown\)/m); assert.match(w.asks[0].text, /^guest = Ana$/m); assert.match(w.asks[0].text, /^where = Airbnb$/m); assert.match(w.asks[0].text, /Property: Suite 201\nCheck-out time: 11:00/);
  const [x] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual([x.kind, x.skill, x.confidence, x.reply, x.note], ['review', null, 88, 'Thank you, Ana! We heard you about the bed.', '']);
  assert.deepStrictEqual(w.sent, [], 'however sure it is, and with sending by itself on');
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }), /answered where it stands/); assert.deepStrictEqual(w.sent, []);
  const g = await w.a.ofThread(ME, 'Thread1'); assert.deepStrictEqual([g.review, g.reply, g.current], [true, 'Thank you, Ana! We heard you about the bed.', true]);
  assert.deepStrictEqual(await w.a.act({ id: 3 }, ME, { do: 'dismiss', reading: x.reading }), { ok: true, state: 'dismissed' });
});
t('a text: read for a guest known by the number they booked with, never sent by itself; from any other number, no AI is asked', async () => {
  const w = world({ auto: '50' }); w.thread.kind = 'PMSTexts'; w.thread.about = []; w.index.rows[0].kind = 'PMSTexts'; w.phone = '+16045550123';
  assert.strictEqual(await w.a.consider({ ...EVENT, born: 'PMSTexts' }), 'no guest'); assert.strictEqual(w.asks.length, 0);
  w.phonesLoading = true; assert.strictEqual(await w.a.consider({ ...EVENT, born: 'PMSTexts' }), 'reading'); w.phonesLoading = false;
  w.phones['+16045550123'] = { h: 'S00000000000002' };
  assert.strictEqual(await w.a.consider({ ...EVENT, born: 'PMSTexts' }), 'read'); assert.strictEqual(w.asked[0].reservation, 'S00000000000002');
  assert.deepStrictEqual(w.sent, []); const [x] = await w.a.waitingFor(ME, w.p); assert.strictEqual(x.kind, 'text');
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }); assert.deepStrictEqual(w.sent, [{ by: 1, thread: 'Thread1', text: 'Until 1 pm it is free.' }]);
});
t('is it ready: a draft sent as it was written is good; changed, set aside or passed by is not; ready at 20 good ones and nine in ten', async () => {
  const w = world(); await w.a.consider(EVENT); const [x] = await w.a.waitingFor(ME, w.p);
  assert.deepStrictEqual((await w.a.record(ME, w.p)).handled, 0, 'one that still waits says nothing yet');
  await w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading, text: 'Until 2 pm it is free.' }); assert.deepStrictEqual(w.stands(), ['genie:read:9002', 'genie:edited:9002']);
  let r = await w.a.record(ME, w.p); assert.deepStrictEqual([r.good, r.edited, r.handled, r.share, r.ready], [0, 1, 1, 0, false]); assert.deepStrictEqual(r.skills, [{ tag: 'LateCheckout', name: 'Late checkout', good: 0, handled: 1 }]);
  await refused(w.a.act({ id: 3 }, ME, { do: 'send', reading: x.reading }), /was sent already/);
  // many: each a conversation of its own, whose reading ended so
  const many = states => { const m = world(); m.index.rows = []; m.links.length = 0;
    states.forEach((s, i) => { const head = 30000 + i, msg = 40000 + i, reading = 50000 + i;
      m.index.rows.push({ post: head, source: CONN, kind: 'Conversations', done: false, snoozed: false, tail: s === 'passed' ? msg + 5000 : msg, said: s === 'passed' ? msg + 5000 : msg, way: s === 'passed' ? 'out' : 'in', last: Date.parse('2026-12-15T00:00:00Z') / 1000 });
      m.posts.set(reading, { id: reading, hashtag: 'R' + i, body: 'Genie AI: x\nYes.\n@GenieAI thread:' + head, creator: 77 });
      for (const [h, v] of [['GenieAI', 'thread:' + head], ['GenieSkillUsed', 'LateCheckout'], ['GenieConfidence', '92']]) m.links.push({ id: 60000 + i * 10 + m.links.length, type: MENTION, creator: 77, user_in: ID[h], post_in: reading, value: v });
      m.links.push({ id: 900000 + i * 2, type: ID.ConversationAside, creator: 1, post_in: reading, post_out: head, value: 'genie:read:' + msg }); if (s !== 'passed' && s !== 'read') m.links.push({ id: 900001 + i * 2, type: ID.ConversationAside, creator: 1, post_in: reading, post_out: head, value: 'genie:' + s + ':' + msg }); });
    return m; };
  const of = (n, s) => Array.from({ length: n }, () => s);
  const yes = many([...of(20, 'sent'), 'edited', 'passed', 'read']); r = await yes.a.record(ME, yes.p); assert.deepStrictEqual([r.good, r.edited, r.passed, r.handled, r.share, r.ready], [20, 1, 1, 22, 91, true]);
  const few = many(of(19, 'sent')); assert.strictEqual((await few.a.record(ME, few.p)).ready, false, '19 are not 20');
  const poor = many([...of(20, 'sent'), ...of(3, 'dismissed')]); r = await poor.a.record(ME, poor.p); assert.deepStrictEqual([r.share, r.ready], [87, false], 'fewer than nine in ten');
  const page = await yes.a.page(ME, { project: 'Superhost' }); assert.strictEqual(page.record.ready, true); assert.strictEqual(page.auto.on, false, 'nothing turned on by itself');
});

Promise.all(waiting).then(() => console.log('genie ai: ' + passed + ' passed'));
