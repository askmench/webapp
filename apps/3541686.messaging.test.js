// Tests for apps/3541686.messaging.js. Run: node apps/3541686.messaging.test.js
// Mench's side (apps/3900164.js, apps/3541686.js, apps/3467924.js) and the two services are stood in for by a small world that keeps what it
// was handed; time only moves when a test runs the timers.
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const messaging = require('./3541686.messaging');
require('../skills').stub();                                   // what a model is told is on Mench; here each skill is the bare list of what it holds
require('../spaces').stub([{ id: 77, handle: 'AtlasStays', people: { 1: 'admin', 2: 'member', 3: 'member' } }]); require('../zones').stub({ site: 'America/Vancouver' });
const T = require('./42935'), W = require('./20382');
const { PmsError } = require('./43017');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message).split('\n').slice(0, 4).join('\n  ')); process.exitCode = 1; } };
class Say extends Error {}
class Refuse extends Say {}
const SID = 'AC' + '0123456789abcdef'.repeat(2), TOKEN = 'a1'.repeat(16), SECRET = 'ab12'.repeat(8), NUM = '106540352242922';
const WORD = 'c'.repeat(48), WORD2 = 'd'.repeat(48), OUR = '+16045550100', WA = '+16045550300', THEM = '+16475550111';
const NOW = Date.parse('2026-12-09T20:00:00Z');
const twilioHook = part => 'https://mench.com/api/msg/hook/' + WORD + '/' + part;
const form = o => new URLSearchParams(o).toString();

function world(opts = {}) {
  const kept = new Map(), byWord = new Map(), took = [], logs = [], asked = [], timers = [], members = new Map(opts.members || []);
  let clock = NOW; const conns = new Map([[11, { id: 11, handle: 'TwilioTest', creator: 1, site: 5, company: 77, spaces: [77], ...(opts.spaces ? { company: opts.spaces[0], spaces: opts.spaces } : {}), pms: { id: 900, adapter: { lines: 'twilio' } } }], [12, { id: 12, handle: 'WaTest', creator: 1, site: 5, company: 77, spaces: [77], pms: { id: 901, adapter: { lines: 'whatsapp' } } }], [13, { id: 13, handle: 'GuestyTest', creator: 1, site: 5, company: 77, spaces: [77], pms: { id: 902, adapter: {} } }],
    [14, { id: 14, handle: 'GuestyAnswers', creator: 1, site: 5, company: 77, spaces: [77], pms: { id: 903, name: 'Guesty', adapter: require('./43017')({ fetch: async () => { w.asksOfGuesty++; throw new Error('Guesty is asked nothing here'); }, now: () => clock }) } }]]);      // (a PMS whose conversations are answered from Messages)
  const tw = { numbers: [{ sid: 'PN1', phone_number: OUR, friendly_name: 'Front desk', capabilities: { sms: true, voice: true }, sms_url: opts.smsUrl === undefined ? 'https://old.example.com/sms?key=SECRETKEY' : opts.smsUrl, sms_method: 'GET', sms_application_sid: '', voice_url: '', voice_method: 'POST', voice_application_sid: '', trunk_sid: opts.trunk || null }], sent: [], routed: [], rung: [], legs: [], status: 'queued' };
  const wa = { hook: { own: '', account: '', app: 'https://old.example.org/meta?k=1' }, set: [], sent: [], subscribed: opts.subscribed !== false, refuse: null };
  const clients = {
    11: { sid: SID, secret: () => TOKEN, numbers: async () => tw.numbers, send: async x => { tw.sent.push(x); return { sid: 'SMnew', status: tw.status, date_sent: null }; }, message: async sid => ({ sid, direction: 'outbound-api', from: OUR, to: THEM, body: 'x', status: tw.status, date_sent: new Date(NOW).toUTCString(), error_code: 30005 }),
      ring: async x => { tw.rung.push(x); return { sid: 'CAfirst', status: 'queued' }; }, legsOf: async () => tw.legs, callBy: async () => ({ status: 'in-progress' }),
      route: async (sid, what) => { tw.routed.push([sid, what]); const n = tw.numbers.find(x => x.sid === sid); if ('SmsUrl' in what) { n.sms_url = what.SmsUrl; n.sms_method = what.SmsMethod; n.sms_application_sid = what.SmsApplicationSid; } if ('VoiceUrl' in what) { n.voice_url = what.VoiceUrl; n.voice_method = what.VoiceMethod; n.voice_application_sid = what.VoiceApplicationSid; } return n; } },
    12: { secret: () => SECRET, numbers: async () => [{ id: NUM, display_phone_number: '+1 604-555-0300', verified_name: 'Atlas Stays', quality_rating: 'GREEN', status: 'CONNECTED' }],
      send: async x => { if (wa.refuse) throw wa.refuse; wa.sent.push(x); return { id: 'wamid.OUT' + wa.sent.length }; }, hookOf: async () => ({ ...wa.hook }), setHook: async (n, url, verify) => { wa.set.push([n, url, verify]); wa.hook.own = url; },
      app: async () => ({ id: '99', name: 'Atlas Assistant' }), subscribed: async () => wa.subscribed ? [{ id: '99', name: 'Atlas Assistant' }] : [] } };
  const threads = new Map(), w = { kept, took, logs, asked, tw, wa, threads, messages: [], intents: [], rows: [], acts: [], asksOfGuesty: 0 };
  const pms = {
    engine: { ids: async () => ({ ready: true, kind: new Map([['PhoneNumbers', 500], ['PMSTexts', 501], ['PMSWhatsApp', 502], ['Conversations', 503]]), field: new Map([['Phone', 601], ['ViaNumber', 602], ['WhatsAppUser', 603], ['ConversationID', 604]]) }), lastReport: async () => opts.fresh ? null : { data: { kinds: [{ born: 'PhoneNumbers' }] } }, threadRows: async () => w.rows },
    accountOf: async () => 'ACCT', keptOf: async id => (kept.has(id) ? { text: kept.get(id) } : null),
    keep: async (site, by, id, list, text, num) => { kept.set(id, text); byWord.set(String(num), id); w.keptBy = by; },
    holding: async list => (list === 'pmslines' ? [...kept.keys()] : []), foundBy: async (list, num) => byWord.get(String(num)) || 0,
    reach: async id => conns.has(id) ? { at: {}, conn: conns.get(id), own: { id: 5 }, me: { id: 1 } } : null,
    clientFor: async id => clients[id],
    mine: async (me, handle) => { const c = [...conns.values()].find(x => x.handle.toLowerCase() === String(handle).toLowerCase()); if (!me || !c || c.creator !== me.id) throw new Say('That is not one of your connections'); return { at: {}, conn: c, own: { id: 5 } }; },
    // (a connection for its numbers: its maker's, and for whoever was given who answers them, as somebody else's)
    phonesOf: async (me, handle) => { const c = [...conns.values()].find(x => x.handle.toLowerCase() === String(handle).toLowerCase()); return me && me.answers && c && c.creator !== me.id ? { conn: c, own: { id: 5 }, as: { id: c.creator }, lent: true } : { ...await pms.mine(me, handle), as: me, lent: false }; },
    readable: async () => [...conns.values()].map(c => ({ id: c.id, handle: c.handle, name: c.handle, cover: '', kin: [] })),
    take: async (id, born, recs) => { took.push([id, born, recs]); return opts.seen ? { intents: 0, interactions: 0 } : { intents: recs[0].msgs.length, interactions: 5 }; },
    permOf: async (id, born) => opts.perms ? opts.perms[born] || 'none' : 'write',
    busy: () => false };
  const STAFF = [{ id: 71, handle: 'S00000000000071', name: 'Ines Lopez' }, { id: 72, handle: 'S00000000000072', name: 'Finn Costa' }];      // whom a conversation of the PMS can be given to
  const inbox = { staffOf: async () => (opts.noStaff ? null : STAFF), act: async (site, me, body) => { w.acts.push({ by: me.id, ...body }); return { ok: true, changed: 1 }; }, forget() {}, read: require('./3541686').read, opened: async p => p.body, thread: async () => { w.opened = (w.opened || 0) + 1; return { items: w.messages.map((m, i) => ({ type: 'msg', no: i + 1, ...m })) }; }, turnOf: async () => ({ since: 0, person: 0 }),      // (as Messages opens one: `items`, each a message or something that happened)

    found: async (me, tag) => { const t = threads.get(tag); return t ? { row: { kind: t.kind, intent: 1 }, intent: { id: 1, body: t.head }, source: { id: t.conn, kin: [] } } : null; } };
  // one agent of the member's (apps/7694826.js), and what it is told outside Mench
  const agent = { id: 900, handle: 'FrontDesk', name: 'Front Desk', cover: '', about: opts.about === undefined ? 'Answers about check-in. Prices are for a person.' : opts.about };
  const ai = { modelsAmong: async ids => ids.filter(id => id === 4242).map(id => ({ id })), agents: { mine: async () => opts.noAgent ? [] : [agent], offered: async (me, space) => { w.offered = space; w.as = me.id; return opts.noAgent ? [] : [{ ...agent, model: opts.noAi ? '' : 'Claude', skills: 3, told: opts.told === undefined ? 2 : opts.told }]; },
      toldOutside: async (me, a, space, asked) => { w.toldFor = [a.id, space, asked]; return { skills: [{ when: '2026-12-01', words: 'Dogs are welcome.' }], space: [{ when: '2026-11-01', words: 'Homes by the sea.' }] }; } },
    converse: async (site, me, x) => { asked.push({ me: me.id, ...x }); return opts.aiError ? { error: 'no key' } : { text: 'From 1 pm, usually.', by: { id: 4242, handle: 'ClaudeX' }, model: 'claude-x', app: { handle: 'Claude', name: 'Claude' }, lines: ['@Shervin @AskedWithOwnKey', '@InputTokens 10'] }; } };
  const sitekey = { phone: require('../sitekey').phone, blind: (k, f, t) => 'b:' + f + ':' + t };
  const NAMES = { 77: 'Atlas Stays', 78: 'The Site', 501: 'Texts and Calls', 502: 'WhatsApp Chats', 500: 'Phone Numbers' };
  const q = async (sql, args) => /FROM mench\.active_entities u WHERE u\.handle = ANY/.test(sql) ? args[0].map(h => ({ id: h === 'ClaudeX' ? 4242 : 43, handle: h })) : /FROM mench\.active_entities u WHERE u\.id/.test(sql) ? [].concat(args[0]).map(id => ({ id, handle: 'U' + id, name: NAMES[id] || 'Member ' + id, cover: '' })).filter(u => !/lower\(u\.handle\)/.test(sql) || u.handle.toLowerCase() === args[1]) : /JOIN mench\.active_intents p ON p\.id = l\.intent_in/.test(sql) ? [{ id: 1, hashtag: 'Shead' }] : /FROM mench\.active_intents p WHERE p\.id = ANY/.test(sql) ? w.intents : /AS newest/.test(sql) ? (w.lately || []).filter(p => p.conn === args[0] && (!p.at || p.at > args[1])) : [];
  const later = (fn, ms) => { const t = { fn, ms, off: false }; timers.push(t); return t; };
  // what is kept of the numbers, in one text here (on Mench each thing by itself: 3541686.lines.test.js)
  const store = { of: async id => (kept.has(id) ? { v: '', n: {}, ...JSON.parse(kept.get(id)) } : null), keep: async (site, by, id, st) => { kept.set(id, JSON.stringify(st)); byWord.set('hook:' + st.t, id); w.keptBy = by; } };
  w.m = messaging({ q, pool: null, pub: { Say, Refuse }, sitekey, keys: async () => ({}), findMember: async (field, text) => members.get(text) || null, pms, inbox, ai, ...(opts.reach ? { reach: opts.reach } : {}), ...(opts.ofList ? { ofList: opts.ofList } : {}), store, log: l => logs.push(l), now: () => clock, hookBase: 'https://mench.com', wait: 4000, later, cancel: t => { t.off = true; } });
  // every timer that was not called off, in the order they were set, and whatever each started given the time to finish
  w.run = async () => { let n = 0; for (let quiet = 0; quiet < 2;) { if (!timers.length) { quiet++; await new Promise(r => setTimeout(r, 5)); continue; } quiet = 0; const t = timers.shift(); if (!t.off) { await t.fn(); n++; await new Promise(r => setTimeout(r, 5)); } } return n; };
  w.timers = timers; w.pass = ms => { clock += ms; };
  w.state = id => JSON.parse(kept.get(id));
  w.answer = (id, word, n) => { kept.set(id, JSON.stringify({ t: word, v: 'the-word', n })); byWord.set('hook:' + word, id); };
  threads.set('Stext', { conn: 11, kind: 'PMSTexts', head: THEM + '\n;@11\n@501 123\n@601 ' + THEM + '\n@602 ' + OUR + '\n\n[← 2026-12-09 19:00 UTC · ' + THEM + ' · Text]\nHi' });
  threads.set('Schat', { conn: 12, kind: 'PMSWhatsApp', head: 'Dana\n;@12\n@502 456\n@601 +17785550444\n@602 ' + WA + '\n@603 CA.1349120865530274\n\n[← 2026-12-09 19:00 UTC · Dana · WhatsApp]\nHi' });
  threads.set('Smail', { conn: 13, kind: 'PMSEmails', head: 'Subject\n\n[← x]\nHi' });
  threads.set('Sconv', { conn: 14, kind: 'Conversations', head: 'Conversation with Liam\n;@14\n@503 789\n@604 CONV1\n\n[← 2026-12-09 19:00 UTC · Guest, Liam · Email]\nHi' });
  return w;
}
const ME = { id: 1, handle: 'Shervin' }, MATE = { id: 2, handle: 'Mate', powers: ['mayanswerguests'] }, READER = { id: 3, handle: 'Reader' };      // (MATE was given who writes to guests; READER reads what is shared with their space)

// what became of a text, and STOP (apps/7817864.reach.js)
const heard = () => { const h = { said: [], fates: [], stopped: new Set() }; return { h, textSaid: async (c, tel, words) => { h.said.push([c, tel, words]); }, textFate: async (c, x) => { h.fates.push([c, x]); return T.means('arrived', x.status) ? 'arrived' : T.means('lost', x.status) ? 'lost' : ''; }, textStop: async (c, tel, on = true) => { if (on) h.stopped.add(tel); else h.stopped.delete(tel); }, textHeld: async (c, tel) => h.stopped.has(tel) }; };

(async () => {
  await test('Twilio says what became of a text at an address of its own, signed, which says what the text was', async () => {
    const reach = heard(), told = [], w = world({ reach, ofList: async x => { told.push(x); } }), at = await w.m.fateAt(11, { code: 1 }), word = at.split('/hook/')[1].split('/')[0], p = { MessageSid: 'SMnew', AccountSid: SID, From: OUR, To: THEM, MessageStatus: 'undelivered', ErrorCode: '30005' };
    const calls = async (address, params, sig = T.signature(TOKEN, address.split('#')[0], params)) => { const u = new URL(address), r = await w.m.hooked(word, 'fate', 'POST', { 'x-twilio-signature': sig }, form(params), Object.fromEntries(u.searchParams), u.search); await w.run(); return r.status; };
    assert.match(at, /^https:\/\/mench\.com\/api\/msg\/hook\/\w+\/fate\?code=1#rc=3&rp=all$/); assert.strictEqual(await w.m.fateAt(11, { code: 1 }), at, 'the same address each time'); assert.strictEqual(await calls(at, p, 'no'), 401); assert.strictEqual(await calls(at.replace('code=1', 'list=5&to=7'), p, T.signature(TOKEN, at.split('#')[0], p)), 401, 'what it was is signed with the rest');
    assert.strictEqual(await calls(at, p), 204); assert.deepStrictEqual(reach.h.fates, [[11, { sid: 'SMnew', to: THEM, status: 'undelivered', code: '30005', signin: true }]]); assert.deepStrictEqual([w.took.length, told.length], [0, 0], 'nothing is written in Messages of a sign-in code');
    // one of a sending is said of whoever it was for, and one that did not arrive is said so in its conversation
    w.tw.status = 'undelivered'; const list = await w.m.fateAt(11, { list: 60, to: 7 }); assert.strictEqual(await calls(list, { ...p, MessageStatus: 'sent', ErrorCode: '' }), 204); assert.strictEqual(told.length, 0, 'still on its way'); assert.strictEqual(await calls(list, { ...p, MessageStatus: 'delivered', ErrorCode: '' }), 204); assert.strictEqual(await calls(list, p), 204);
    assert.deepStrictEqual(told, [{ list: 60, to: 7, how: 'arrived', code: '' }, { list: 60, to: 7, how: 'lost', code: '30005' }]); assert.deepStrictEqual(w.took.map(t => t[2][0].msgs.map(m => [m.id, m.side])), [[['SMnew', 'out'], ['SMnew:x', 'note']]]);
  });
  await test('every word that comes in by text is heard for STOP and START, and a phone that said STOP is not texted', async () => {
    const reach = heard(), w = world({ reach }); w.answer(11, WORD, { [OUR]: { sms: 1 } }); const p = { MessageSid: 'SM8', AccountSid: SID, From: THEM, To: OUR, Body: 'STOP', NumMedia: '0' };
    assert.strictEqual((await w.m.hooked(WORD, 'sms', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('sms'), p) }, form(p), {})).status, 200); await w.run();
    assert.deepStrictEqual(reach.h.said, [[11, THEM, 'STOP']]); assert.strictEqual(w.took.length, 1, 'the word itself is still in the conversation');
    reach.h.stopped.add(THEM); await assert.rejects(w.m.send({ id: 5 }, ME, { connection: 'TwilioTest', from: OUR, to: THEM, text: 'Hello' }), /answered STOP/); assert.strictEqual(w.tw.sent.length, 0);
    // a number that is not answered here would not have heard a START: Twilio is asked, and once a text goes the STOP is over
    const r2 = heard(), v = world({ reach: r2 }); r2.h.stopped.add(THEM); assert.strictEqual(await v.m.heldBack(11, OUR, THEM), false);
    await v.m.send({ id: 5 }, ME, { connection: 'TwilioTest', from: OUR, to: THEM, text: 'Hello' }); assert.strictEqual(v.tw.sent.length, 1); assert.strictEqual(r2.h.stopped.size, 0);
  });
  await test('a call to an address nobody was given is not answered, whatever it carries', async () => {
    const w = world();
    assert.strictEqual((await w.m.hooked('nope', 'sms', 'POST', {}, 'a=b', {})).status, 404);
    assert.strictEqual((await w.m.hooked(WORD, 'sms', 'POST', {}, 'a=b', {})).status, 404, 'a word that was never kept');
    w.answer(11, WORD, {});
    assert.strictEqual((await w.m.hooked(WORD, 'other', 'POST', {}, 'a=b', {})).status, 405);
    assert.strictEqual(w.took.length, 0);
  });

  await test('a text Twilio calls with is written at once, in its thread, when the call is signed with the account\'s token', async () => {
    const w = world(); w.answer(11, WORD, { [OUR]: { sms: 1 } });
    const p = { MessageSid: 'SM1', AccountSid: SID, From: THEM, To: OUR, Body: 'Is early check-in possible?', NumMedia: '0' };
    const ok = await w.m.hooked(WORD, 'sms', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('sms'), p) }, form(p), {});
    assert.strictEqual(ok.status, 200); assert.ok(/^text\/xml/.test(ok.type)); assert.ok(/<Response><\/Response>$/.test(ok.body));
    await w.run();
    assert.strictEqual(w.took.length, 1);
    const [conn, born, [rec]] = w.took[0];
    assert.strictEqual(conn, 11); assert.strictEqual(born, 'PMSTexts'); assert.strictEqual(rec.id, OUR + '|' + THEM);
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from]), [['SM1', 'in', { phone: THEM }]]);
    assert.ok(/· Text\]\nIs early check-in possible\?$/.test(rec.msgs[0].text));
    // not signed, signed for another part of the address, from another account, or signed with a key of Twilio's own: refused, and nothing is written
    for (const headers of [{}, { 'x-twilio-signature': 'bm90IGl0' }, { 'x-twilio-signature': T.signature(TOKEN, twilioHook('voice'), p) }, { 'x-twilio-signature': T.signature(TOKEN, twilioHook('sms'), p), 'x-twilio-webhooks-signature-settings': 'key=1' }])
      assert.strictEqual((await w.m.hooked(WORD, 'sms', 'POST', headers, form(p), {})).status, 401);
    const other = { ...p, AccountSid: 'AC' + '9'.repeat(32) };
    assert.strictEqual((await w.m.hooked(WORD, 'sms', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('sms'), other) }, form(other), {})).status, 401);
    await w.run(); assert.strictEqual(w.took.length, 1);
  });

  await test('a call to a number answered on Mench is passed on to the phone its member gave, and told in the thread when it has ended', async () => {
    const w = world(); w.answer(11, WORD, { [OUR]: { voice: 1, voiceTo: '+16045550142' } });
    const ring = { CallSid: 'CA1', AccountSid: SID, From: THEM, To: OUR, CallStatus: 'ringing' };
    const first = await w.m.hooked(WORD, 'voice', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('voice'), ring) }, form(ring), {});
    assert.ok(first.body.includes('<Dial timeout="20" answerOnBridge="true" action="https://mench.com/api/msg/hook/' + WORD + '/dial" method="POST">+16045550142</Dial>'));
    const end = { CallSid: 'CA1', AccountSid: SID, From: THEM, To: OUR, DialCallStatus: 'completed', DialCallDuration: '58' };
    assert.ok(/<Hangup\/>/.test((await w.m.hooked(WORD, 'dial', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('dial'), end) }, form(end), {})).body));
    const missed = { ...end, CallSid: 'CA2', DialCallStatus: 'no-answer', DialCallDuration: '0' };
    assert.ok(/<Say>Sorry, nobody could take your call/.test((await w.m.hooked(WORD, 'dial', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('dial'), missed) }, form(missed), {})).body));
    await w.run();
    assert.deepStrictEqual(w.took.map(t => [t[2][0].id, t[2][0].msgs[0].id, t[2][0].msgs[0].side, t[2][0].msgs[0].text.split('\n')[1]]), [[OUR + '|' + THEM, 'CA1', 'in', 'Call answered, 58 s'], [OUR + '|' + THEM, 'CA2', 'in', 'Missed call']]);
    // a number whose calls are not answered here says so to the caller instead of ringing nobody
    const w2 = world(); w2.answer(11, WORD, { [OUR]: { sms: 1 } });
    assert.ok(/<Say>This number cannot take calls right now/.test((await w2.m.hooked(WORD, 'voice', 'POST', { 'x-twilio-signature': T.signature(TOKEN, twilioHook('voice'), ring) }, form(ring), {})).body));
  });

  await test('Meta is told the word kept for an address when it checks it, and what it then calls with is written when its app signed it', async () => {
    const w = world(); w.answer(12, WORD2, { [WA]: { wa: 1 } });
    assert.deepStrictEqual(await w.m.hooked(WORD2, '', 'GET', {}, '', { 'hub.mode': 'subscribe', 'hub.verify_token': 'the-word', 'hub.challenge': '1158201444' }), { status: 200, type: 'text/plain; charset=utf-8', body: '1158201444' });
    assert.strictEqual((await w.m.hooked(WORD2, '', 'GET', {}, '', { 'hub.mode': 'subscribe', 'hub.verify_token': 'a guess', 'hub.challenge': '1' })).status, 403);
    const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '16045550300', phone_number_id: NUM },
      contacts: [{ profile: { name: 'Dana Lee' }, wa_id: '17785550444', user_id: 'CA.1349120865530274' }], messages: [{ from: '17785550444', from_user_id: 'CA.1349120865530274', id: 'wamid.A', timestamp: '1796800000', type: 'text', text: { body: 'Hi there' } }] } }] }] });
    const sig = 'sha256=' + crypto.createHmac('sha256', SECRET).update(body).digest('hex');
    assert.strictEqual((await w.m.hooked(WORD2, '', 'POST', { 'x-hub-signature-256': sig.replace(/.$/, sig.endsWith('0') ? '1' : '0') }, body, {})).status, 401);
    assert.strictEqual((await w.m.hooked(WORD2, '', 'POST', {}, body, {})).status, 401);
    assert.strictEqual((await w.m.hooked(WORD2, '', 'POST', { 'x-hub-signature-256': sig }, body, {})).status, 200);
    await w.run();
    assert.strictEqual(w.took.length, 1);
    const [conn, born, [rec]] = w.took[0];
    assert.strictEqual(conn, 12); assert.strictEqual(born, 'PMSWhatsApp'); assert.strictEqual(rec.id, NUM + ':+17785550444'); assert.strictEqual(rec.title, 'Dana Lee (+17785550444)');
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from]), [['wamid.A', 'in', { phone: '+17785550444', wa: 'CA.1349120865530274', name: 'Dana Lee' }]]);
    assert.strictEqual(w.asked.length, 0, 'no assistant was switched on for the number');
    // a number that is not answered on Mench: what Meta says of it is not written here
    const w2 = world(); w2.answer(12, WORD2, {});
    await w2.m.hooked(WORD2, '', 'POST', { 'x-hub-signature-256': sig }, body, {}); await w2.run();
    assert.strictEqual(w2.took.length, 0);
  });

  await test('the assistant answers once the person has stopped writing, with its member\'s own AI key, as the business\'s own assistant', async () => {
    const mk = (id, text) => { const body = JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '16045550300', phone_number_id: NUM }, contacts: [{ profile: { name: 'Dana Lee' }, wa_id: '17785550444', user_id: 'CA.1' }], messages: [{ from: '17785550444', id, timestamp: '1796800000', type: 'text', text: { body: text } }] } }] }] }); return [{ 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', SECRET).update(body).digest('hex') }, body]; };
    const w = world({ members: [['+17785550444', 555]] }); w.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } });
    w.messages = [{ way: 'out', text: 'Welcome!' }, { way: 'note', text: 'an intent' }, { way: 'in', text: 'Hi there' }, { way: 'in', text: 'can I bring my dog?' }];
    await w.m.hooked(WORD2, '', 'POST', ...mk('wamid.A', 'Hi there'), {}); await w.m.hooked(WORD2, '', 'POST', ...mk('wamid.B', 'can I bring my dog?'), {});
    await w.run();
    assert.strictEqual(w.asked.length, 1, 'two messages in a row are answered once');
    assert.strictEqual(w.asked[0].me, 1, 'asked for the connection\'s own member, whose key pays'); assert.strictEqual(w.asked[0].agent.id, 900, 'as the agent it was given');
    const sys = w.asked[0].system;
    for (const says of ['Atlas Stays', '+16045550300']) assert.ok(sys.includes(says), says);
    assert.ok(sys.includes('agent = Front Desk') && sys.includes('about = Answers about check-in. Prices are for a person.') && /skills = - Dogs are welcome\./.test(sys) && /space: words = Homes by the sea\.;/.test(sys), 'its role, its skills and what the space says to everyone: ' + sys);
    assert.deepStrictEqual(w.toldFor, [900, 77, 'Hi there can I bring my dog?'], 'what bears on what was said comes first'); assert.ok(sys.includes('name = Dana Lee'));
    assert.ok(sys.includes('U555'), 'told who on Mench is writing, by their number');
    for (const says of ['Welcome!', 'Hi there', 'can I bring my dog?']) assert.ok(w.asked[0].text.includes(says), says); assert.ok(!w.asked[0].text.includes('an intent')); assert.ok(sys.includes('stranger = true'), 'nobody is known where the space has no homes');
    assert.deepStrictEqual(w.wa.sent, [{ from: NUM, to: '+17785550444', wa: 'CA.1', body: 'This is the automated assistant of Atlas Stays. From 1 pm, usually.' }], 'and it says what it is, the first time');
    const written = w.took[w.took.length - 1][2][0].msgs[0];
    assert.strictEqual(written.side, 'out'); assert.deepStrictEqual(written.from, { entity: 4242 }, 'written by the model that answered'); assert.deepStrictEqual(written.lines, ['@Shervin @AskedWithOwnKey', '@InputTokens 10']);
    assert.ok(/· Claude \(claude-x\) to Dana Lee \(\+17785550444\) · WhatsApp\]\nThis is the automated assistant of Atlas Stays\. From 1 pm, usually\.$/.test(written.text));
    // a long conversation is told as any is: its first message, the last ones, and how many are left out. An agent that is no more answers nobody
    const long = world(); long.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); long.messages = Array.from({ length: 90 }, (_, i) => ({ way: i % 2 ? 'in' : 'out', by: i % 2 ? null : { handle: 'ClaudeX' }, text: 'line ' + i + ' ' + 'x'.repeat(900) }));
    await long.m.hooked(WORD2, '', 'POST', ...mk('wamid.Z', 'Hi'), {}); await long.run(); assert.ok(/words = line 0 /.test(long.asked[0].text) && /words = line 89 x{900};/.test(long.asked[0].text) && /turns: gap = \d+;/.test(long.asked[0].text)); assert.ok(long.asked[0].text.length < 30000);
    const gone = world({ noAgent: true }); gone.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); gone.messages = w.messages; await gone.m.hooked(WORD2, '', 'POST', ...mk('wamid.G', 'Hi'), {}); await gone.run(); assert.strictEqual(gone.asked.length, 0);
    // what Meta sends a second time is on Mench already: it is not answered again
    const again = world({ seen: true }); again.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); again.messages = w.messages;
    await again.m.hooked(WORD2, '', 'POST', ...mk('wamid.A', 'Hi there'), {}); await again.run(); assert.strictEqual(again.asked.length, 0);
    // a person has answered since, or the person only said stop: left alone
    const answered = world(); answered.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); answered.messages = [{ way: 'in', text: 'Hi' }, { way: 'out', text: 'A person answered' }];
    await answered.m.hooked(WORD2, '', 'POST', ...mk('wamid.A', 'Hi'), {}); await answered.run(); assert.strictEqual(answered.asked.length, 0);
    const stop = world(); stop.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); stop.messages = [{ way: 'in', text: 'STOP' }];
    await stop.m.hooked(WORD2, '', 'POST', ...mk('wamid.S', 'Stop.'), {}); await stop.run(); assert.strictEqual(stop.asked.length, 0);
    // its connection may no longer send (its member took read and write away): the assistant is silent
    const muted = world({ perms: { PhoneNumbers: 'write', PMSWhatsApp: 'read' } }); muted.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); muted.messages = [{ way: 'in', text: 'Hi' }];
    await muted.m.hooked(WORD2, '', 'POST', ...mk('wamid.M', 'Hi'), {}); await muted.run(); assert.strictEqual(muted.asked.length, 0); assert.strictEqual(muted.took.length, 1, 'what arrived is still written');
    // an answer WhatsApp did not take is still written, as a note, with what it took
    const late = world(); late.answer(12, WORD2, { [WA]: { wa: 1, ai: 1, agent: 900 } }); late.messages = [{ way: 'in', text: 'Hi' }]; late.wa.refuse = new PmsError('WhatsApp only lets a business write freely for 24 hours', { kind: 'error', code: 131047 });
    await late.m.hooked(WORD2, '', 'POST', ...mk('wamid.L', 'Hi'), {}); await late.run();
    const note = late.took[late.took.length - 1][2][0].msgs[0];
    assert.strictEqual(note.side, 'note'); assert.deepStrictEqual(note.from, { entity: 4242 }); assert.deepStrictEqual(note.lines, ['@Shervin @AskedWithOwnKey', '@InputTokens 10']); assert.ok(/Not sent\]\n\(The assistant wrote this, and it was not sent: WhatsApp only lets/.test(note.text));
  });

  await test('a message that came as the site was updated is answered by the server that follows, once, and only where nobody is at it', async () => {
    const chat = 'Dana\n;@12\n@502 456\n@601 +17785550444\n@602 ' + WA + '\n@603 CA.1349120865530274\n\n[← 2026-12-09 19:00 UTC · Dana · WhatsApp]\nHi', ago = ms => new Date(NOW - ms).toISOString(), on = { [WA]: { wa: 1, ai: 1, agent: 900 } };
    const said = (ms, more = {}) => ({ tag: 'M50', way: 'in', who: 'Dana Lee (+17785550444)', text: 'Is 1 pm all right?', time: ago(ms), ...more }), lately = (more = {}) => [{ conn: 12, id: 1, hashtag: 'Schat', creator: 12, body: chat, newest: 50, at: Math.floor(NOW / 1000), ...more }];
    const open = (messages, opts, n = on) => { const w = world(opts); w.answer(12, WORD2, n); w.messages = messages; w.lately = lately(); return w; };
    const w = open([{ way: 'out', text: 'Welcome!', time: ago(9e6) }, said(0)]);
    assert.strictEqual(await w.m.missed(), 0); assert.strictEqual(w.opened, undefined, 'not by a server that just started: the one before it may still be answering');
    w.pass(130000); assert.strictEqual(await w.m.missed(), 1);
    assert.deepStrictEqual(w.wa.sent, [{ from: NUM, to: '+17785550444', wa: 'CA.1349120865530274', body: 'This is the automated assistant of Atlas Stays. From 1 pm, usually.' }]); assert.ok(w.asked[0].system.includes('Dana Lee') && !w.asked[0].system.includes('Dana Lee (+'), 'called as WhatsApp called them');
    const wrote = w.took[w.took.length - 1][2][0]; assert.strictEqual(wrote.id, NUM + ':+17785550444'); assert.strictEqual(wrote.title, 'Dana Lee (+17785550444)'); assert.strictEqual(wrote.msgs[0].side, 'out');
    assert.strictEqual(await w.m.missed(), 0, 'the same message is looked at once'); assert.strictEqual(w.asked.length, 1);
    // one only just written waits here still; answered, or noted on by somebody, or older than a message that is answered by itself: a person's
    const fresh = open([said(0)]); fresh.pass(121000); fresh.lately = lately({ at: Math.floor((NOW + 100000) / 1000) }); assert.strictEqual(await fresh.m.missed(), 0); fresh.pass(60000); assert.strictEqual(await fresh.m.missed(), 1);
    for (const [why, messages] of [['answered', [said(0), { way: 'out', text: 'Yes!', time: ago(0) }]], ['noted', [said(0), { way: 'note', by: { handle: 'Mate' }, text: 'I call her', time: ago(0) }]], ['old', [said(3 * 3600000)]]]) { const x = open(messages); x.pass(130000); assert.strictEqual(await x.m.missed(), 0, why); assert.strictEqual(x.asked.length, 0, why); }
    // no assistant for the number: its chats are not even looked for. A model that gives no answer is not asked again by the same server
    const off = open([said(0)], {}, { [WA]: { wa: 1 } }); off.pass(130000); assert.strictEqual(await off.m.missed(), 0); assert.strictEqual(off.opened, undefined);
    const none = open([said(0)], { aiError: true }); none.pass(130000); assert.strictEqual(await none.m.missed(), 0); assert.strictEqual(await none.m.missed(), 0); assert.strictEqual(none.asked.length, 1);
    // a reaction is something that happened: written, and nobody waits for an answer to it
    const body = JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '16045550300', phone_number_id: NUM }, contacts: [{ profile: { name: 'Dana Lee' }, wa_id: '17785550444' }], messages: [{ from: '17785550444', id: 'wamid.R', timestamp: '1796800000', type: 'reaction', reaction: { message_id: 'wamid.A', emoji: '\u{1F44D}' } }] } }] }] });
    const re = open([{ way: 'in', text: 'Hi', time: ago(0) }]); await re.m.hooked(WORD2, '', 'POST', { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', SECRET).update(body).digest('hex') }, body, {}); await re.run();
    assert.strictEqual(re.took[0][2][0].msgs[0].side, 'note'); assert.ok(/\(reacted \u{1F44D}\)$/u.test(re.took[0][2][0].msgs[0].text)); assert.strictEqual(re.asked.length, 0);
  });

  await test('a member answers a thread through the number it runs through, and it is written as their own intent', async () => {
    const w = world();
    await assert.rejects(() => w.m.send({}, { ...ME, viaKey: true }, { thread: 'Stext', text: 'Hello' }), /cannot be done through an API key/);
    await assert.rejects(() => w.m.send({}, null, { thread: 'Stext', text: 'Hello' }), /Sign in first/);
    await assert.rejects(() => w.m.send({}, ME, { thread: 'Stext', text: '  ' }), /Write something first/);
    await assert.rejects(() => w.m.send({}, ME, { thread: 'Smail', text: 'Hello' }), /cannot be answered from Mench/);
    await assert.rejects(() => w.m.send({}, ME, { thread: 'Snone', text: 'Hello' }), /not one you read here/);
    for (const who of [READER, { ...MATE, id: 4 }]) { await assert.rejects(() => w.m.send({}, who, { thread: 'Stext', text: 'Hello' }), /Only whoever made the connection or runs a space it is shared with does that/); await assert.rejects(() => w.m.call({}, who, { thread: 'Stext', my: '+16045550142' }), /Only whoever made the connection/); assert.deepStrictEqual((await w.m.froms({}, who)).sources, []); }
    assert.deepStrictEqual([(await w.m.about({}, READER, 'Stext')).can, (await w.m.about({}, MATE, 'Stext')).can], [{ text: false, call: false }, { text: true, call: true }], 'who reads it alone is offered nothing to write with'); assert.match((await w.m.about({}, READER, 'Stext')).why, /Only whoever made the connection/);
    const out = await w.m.send({}, MATE, { thread: 'Stext', text: '482913 is your door code' });
    assert.deepStrictEqual(out, { ok: true, thread: 'Shead', state: 'queued' });
    assert.deepStrictEqual(w.tw.sent.map(({ callback, ...x }) => x), [{ from: OUR, to: THEM, body: '482913 is your door code' }]); assert.match(w.tw.sent[0].callback, /\/fate#rc=3&rp=all$/, 'Twilio says there what becomes of it');
    const [conn, born, [rec]] = w.took[0];
    assert.strictEqual(conn, 11); assert.strictEqual(born, 'PMSTexts'); assert.strictEqual(rec.id, OUR + '|' + THEM);
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from, m.to]), [['SMnew', 'out', { entity: 2 }, [{ phone: THEM }]]], 'whoever was given it answers, in their own name; what a person sends is kept whatever it opens with');
    // a new text: through a number of the account, to a number with its country's code
    const fresh = world();
    await assert.rejects(() => fresh.m.send({}, ME, { connection: 'TwilioTest', from: OUR, to: '555', text: 'Hi' }), /with its country code/);
    await assert.rejects(() => fresh.m.send({}, ME, { connection: 'TwilioTest', from: '+19990001111', to: '+1 250 555 0177', text: 'Hi' }), /is not one of this account's/);
    await assert.rejects(() => fresh.m.send({}, ME, { connection: 'WaTest', from: WA, to: '+12505550177', text: 'Hi' }), /Choose one of your phone connections/);
    await fresh.m.send({}, ME, { connection: 'TwilioTest', from: OUR, to: '(250) 555-0177', text: 'Hi' });
    assert.deepStrictEqual(fresh.tw.sent.map(({ callback, ...x }) => x), [{ from: OUR, to: '+12505550177', body: 'Hi' }]);
    // a connection its member gave texts and calls to read, and no more, reads: nothing is sent through it, and no call placed
    const reader = world({ perms: { PhoneNumbers: 'write', PMSTexts: 'read' } });
    await assert.rejects(() => reader.m.send({}, ME, { thread: 'Stext', text: 'Hello' }), /reads and does not send.*Read and write for Texts and Calls first/);
    await assert.rejects(() => reader.m.call({}, ME, { thread: 'Stext', my: '+16045550142' }), /reads and does not send/);
    assert.deepStrictEqual((await reader.m.froms({}, ME)).sources, []); assert.strictEqual(reader.tw.sent.length + reader.tw.rung.length, 0);
    const told = await reader.m.about({}, ME, 'Stext');
    assert.deepStrictEqual(told.can, { text: false, call: false }); assert.ok(/needs Read and write for Texts and Calls in Connectors/.test(told.why));
  });

  await test('a WhatsApp chat is answered by number or by WhatsApp id, and a refusal says why', async () => {
    const w = world();
    const out = await w.m.send({}, ME, { thread: 'Schat', text: 'Hi Dana' });
    assert.strictEqual(out.ok, true);
    assert.deepStrictEqual(w.wa.sent, [{ from: NUM, to: '+17785550444', wa: 'CA.1349120865530274', body: 'Hi Dana' }]);
    const [conn, born, [rec]] = w.took[0];
    assert.strictEqual(conn, 12); assert.strictEqual(born, 'PMSWhatsApp'); assert.strictEqual(rec.id, NUM + ':+17785550444');
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from]), [['wamid.OUT1', 'out', { entity: 1 }]]); assert.ok(/· Member 1 to \+17785550444 · WhatsApp\]\nHi Dana$/.test(rec.msgs[0].text));
    w.wa.refuse = new PmsError('WhatsApp only lets a business write freely for 24 hours after a person last wrote', { kind: 'error', code: 131047, said: 'More than 24 hours have passed' });
    await assert.rejects(() => w.m.send({}, ME, { thread: 'Schat', text: 'Too late' }), e => e instanceof Say && /24 hours after a person last wrote: More than 24 hours have passed/.test(e.message));
    await assert.rejects(() => w.m.call({}, ME, { thread: 'Schat', my: '+16045550142' }), /Calls go through a phone connection/);
  });

  await test('a call rings the member\'s own phone first, then theirs, and is a line of the thread in the member\'s name once it has ended', async () => {
    const w = world();
    await assert.rejects(() => w.m.call({}, ME, { thread: 'Stext', my: OUR }), /Enter your own phone number/);
    await assert.rejects(() => w.m.call({}, ME, { thread: 'Stext', my: 'me' }), /Enter your own phone number/);
    const out = await w.m.call({}, ME, { thread: 'Stext', my: '604 555 0142' });
    assert.strictEqual(out.ok, true); assert.deepStrictEqual(w.tw.rung, [{ from: OUR, first: '+16045550142', then: THEM }]);
    w.tw.legs = [{ sid: 'CAleg', parent_call_sid: 'CAfirst', direction: 'outbound-dial', status: 'completed', duration: '88', start_time: new Date(NOW).toUTCString() }];
    await w.run();
    assert.strictEqual(w.took.length, 1, 'written once, however often it is looked at');
    assert.deepStrictEqual(w.took[0][2][0].msgs.map(m => [m.id, m.side, m.from, m.text.split('\n')[1]]), [['CAleg', 'out', { entity: 1 }, 'Call, 1 min 28 s']]);
  });

  await test('a number answers on Mench only once its member switches it over, confirmed, and it is given back as it was', async () => {
    const w = world();
    await assert.rejects(() => w.m.line({}, MATE, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true, confirmed: true }), /not one of your connections/);
    await assert.rejects(() => w.m.line({}, { ...ME, viaKey: true }, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true }), /API key/);
    await assert.rejects(() => w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true }), /has to be confirmed/);
    assert.strictEqual(w.tw.routed.length, 0, 'nothing at Twilio changed before the confirmation');
    await w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true, confirmed: true });
    const st = w.state(11);
    assert.ok(/^[0-9a-f]{48}$/.test(st.t)); assert.deepStrictEqual(st.n[OUR], { sms: 1, smsWas: { url: 'https://old.example.com/sms?key=SECRETKEY', method: 'GET', app: '' } });
    assert.deepStrictEqual(w.tw.routed[0], ['PN1', { SmsUrl: 'https://mench.com/api/msg/hook/' + st.t + '/sms', SmsMethod: 'POST', SmsApplicationSid: '' }]);
    // what its member sees: where it goes by the server's name alone, never the address
    const shown = await w.m.lines({}, ME, 'TwilioTest');
    assert.deepStrictEqual(shown.numbers[0].texts, { can: true, on: true, goes: '' }); assert.ok(!JSON.stringify(shown).includes('SECRETKEY') && !JSON.stringify(shown).includes(st.t));
    await assert.rejects(() => w.m.leaving({}, ME, 'TwilioTest'), /still answered on Mench/);
    // calls: passed on to a phone, which has to be given
    await assert.rejects(() => w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'calls', on: true }), /phone number its calls are passed on to/);
    await w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'calls', on: true, to: '604 555 0142' });      // (it answered nowhere: nothing to confirm)
    assert.strictEqual(w.state(11).n[OUR].voiceTo, '+16045550142'); assert.strictEqual(w.state(11).t, st.t, 'the address is kept, not made anew');
    // given back: the address it answered at before, as it was
    await w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: false });
    assert.deepStrictEqual(w.tw.routed[w.tw.routed.length - 1], ['PN1', { SmsUrl: 'https://old.example.com/sms?key=SECRETKEY', SmsMethod: 'GET', SmsApplicationSid: '' }]);
    await w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'calls', on: false });
    assert.deepStrictEqual(w.state(11).n[OUR], {}); await w.m.leaving({}, ME, 'TwilioTest');
    await assert.rejects(() => world({ trunk: 'TK1' }).m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'calls', on: true, to: '+16045550142', confirmed: true }), /SIP trunk/);
    // what its member gave it decides: its numbers at read and write to switch one over, its texts at read at least for what arrives to be written
    await assert.rejects(() => world({ perms: { PhoneNumbers: 'read', PMSTexts: 'write' } }).m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true, confirmed: true }), /Give this connection Read and write for Phone Numbers first/);
    await assert.rejects(() => world({ perms: { PhoneNumbers: 'write' } }).m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: true, confirmed: true }), /Give this connection Texts and Calls to read first/);
    // ...and a number is always given back, whatever was taken away since
    const back = world({ perms: {}, smsUrl: 'https://mench.com/api/msg/hook/' + WORD + '/sms' }); back.answer(11, WORD, { [OUR]: { sms: 1, smsWas: { url: 'https://old.example.com/a', method: 'POST', app: '' } } });
    await back.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'texts', on: false });
    assert.deepStrictEqual(back.tw.routed, [['PN1', { SmsUrl: 'https://old.example.com/a', SmsMethod: 'POST', SmsApplicationSid: '' }]]);
    const may = await world({ perms: { PhoneNumbers: 'read', PMSTexts: 'read' } }).m.lines({}, ME, 'TwilioTest');
    assert.deepStrictEqual(may.may, { switch: false, read: true, send: false }); assert.strictEqual(may.kind, 'Texts and Calls');
    await assert.rejects(() => w.m.line({}, ME, { connection: 'GuestyTest', number: OUR, what: 'texts', on: true }), /no phone numbers/);
  });

  await test('a number of a connection that serves several spaces answers for the one its member chose, and says that one\'s name', async () => {
    const w = world({ spaces: [78, 77, 1], smsUrl: '' }), set = more => w.m.line({}, ME, { connection: 'TwilioTest', number: OUR, what: 'assistant', on: true, agent: 'FrontDesk', ...more }); w.answer(11, WORD, { [OUR]: { sms: 1, voice: 1, voiceTo: '+16045550142' } });
    assert.deepStrictEqual((await w.m.lines({}, ME, 'TwilioTest')).spaces.map(s => s.handle), ['U78', 'U77'], 'the spaces it was given, and never its member');
    await assert.rejects(() => set({ space: 'U99' }), /does not serve that space/); await assert.rejects(() => set({ space: 'U1' }), /does not serve that space/);
    await set({ space: '@u77' }); assert.deepStrictEqual([w.offered, w.state(11).n[OUR].space], [77, 77]);
    // the phone that rings is told whose call it is, by the address it is asked at
    w.tw.numbers[0].voice_url = twilioHook('voice'); const at = async (part, query, body) => { const url = twilioHook(part) + query; return w.m.hooked(WORD, part, 'POST', { 'x-twilio-signature': T.signature(TOKEN, url, [...new URLSearchParams(body)]) }, Buffer.from(body), Object.fromEntries(new URLSearchParams(query)), query); };
    assert.ok(/screen\?for=77"/.test((await at('voice', '', form({ AccountSid: SID, CallSid: 'CA1', From: THEM, To: OUR }))).body)); assert.ok(/A call for Atlas Stays\./.test((await at('screen', '?for=77', form({ AccountSid: SID, CallSid: 'CA2' }))).body)); assert.ok(/A call for The Site\./.test((await at('screen', '?for=99', form({ AccountSid: SID, CallSid: 'CA2' }))).body), 'and by no other than one it serves');
    // changed with nothing said of whom it is for: it stays with the one it answers for
    await set({}); assert.strictEqual(w.state(11).n[OUR].space, 77);
  });
  await test('who was given who answers the phone says so of a number somebody else connected: a person, or one of the agents of whoever made the connection. Where its texts go is not theirs', async () => {
    const PAY = { id: 9, handle: 'Payman', answers: true }, w = world({ smsUrl: '' }), on = more => w.m.line({}, PAY, { connection: 'TwilioTest', number: OUR, ...more }); w.answer(11, WORD, { [OUR]: { sms: 1, voice: 1, voiceTo: '+16045550142' } }); w.tw.numbers[0].voice_url = twilioHook('voice');
    const r = await w.m.lines({}, PAY, 'TwilioTest'); assert.deepStrictEqual([r.lent, r.numbers.map(x => x.number), (await w.m.lines({}, ME, 'TwilioTest')).lent], [true, [OUR], undefined]); await on({ what: 'assistant', on: true, agent: 'FrontDesk' }); assert.deepStrictEqual([w.as, !!w.state(11).n[OUR].ai, w.keptBy], [ME.id, true, 9], 'an agent of whoever made it, said by whoever chose it');
    await on({ what: 'calls', on: true, to: '604 555 0177', confirmed: true }); assert.strictEqual(w.state(11).n[OUR].voiceTo, '+16045550177'); await on({ what: 'assistant', on: false }); assert.ok(!w.state(11).n[OUR].ai);
    await assert.rejects(() => on({ what: 'texts', on: false }), /not one of your connections/); await assert.rejects(() => w.m.lines({}, { id: 9 }, 'TwilioTest'), /not one of your connections/); await assert.rejects(() => w.m.line({}, { id: 9 }, { connection: 'TwilioTest', number: OUR, what: 'assistant', on: false }), /not one of your connections/);
  });
  await test('a WhatsApp number is given an address of its own, never the account\'s; its assistant is one of its member\'s agents, with something to go by', async () => {
    const w = world();
    await assert.rejects(() => w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'chats', on: true }), /has to be confirmed/);
    await assert.rejects(() => w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: 'FrontDesk' }), /Switch the number over to Mench first/);
    await w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'chats', on: true, confirmed: true });
    const st = w.state(12);
    assert.deepStrictEqual(w.wa.set, [[NUM, 'https://mench.com/api/msg/hook/' + st.t, st.v]]); assert.ok(/^[0-9a-f]{32}$/.test(st.v));
    assert.strictEqual(st.n[WA].wa, 1);
    await assert.rejects(() => w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: 'Somebody' }), /Choose which of your agents answers/);
    { const bare = world({ about: '', told: 0 }); bare.answer(12, WORD2, { [WA]: { wa: 1 } }); await assert.rejects(() => bare.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: 'FrontDesk' }), /Say first what this agent is for, or give it a skill/); }
    await w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: '@frontdesk' });
    assert.deepStrictEqual(w.state(12).n[WA], { wa: 1, ai: 1, agent: 900, space: 77 }, 'kept by its number, so a new name changes nothing'); assert.strictEqual(w.offered, 77, 'with the skills that count for the space of the connection');
    const shown = await w.m.lines({}, ME, 'WaTest');
    assert.deepStrictEqual(shown.numbers[0].chats, { can: true, on: true, goes: '', own: false }); assert.deepStrictEqual(shown.numbers[0].assistant, { on: true, agent: 'FrontDesk', name: 'Front Desk', space: 'U77' });
    assert.strictEqual(shown.subscribed, true); assert.deepStrictEqual(shown.spaces, [{ handle: 'U77', name: 'Atlas Stays', cover: '', assistants: [{ handle: 'FrontDesk', name: 'Front Desk', cover: '', about: 'Answers about check-in. Prices are for a person.', model: 'Claude', skills: 3, told: 2 }] }]);
    // given back: its own address is taken away, the account's and the app's are as they always were; its assistant stops
    await w.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'chats', on: false });
    assert.deepStrictEqual(w.wa.set[1], [NUM, '', undefined]); assert.strictEqual(w.state(12).n[WA].ai, 0); assert.strictEqual(w.state(12).n[WA].wa, undefined);
    await assert.rejects(() => world({ subscribed: false }).m.line({}, ME, { connection: 'WaTest', number: WA, what: 'chats', on: true, confirmed: true }), /Meta does not call your app for this WhatsApp account yet/);
    await assert.rejects(() => (async () => { const x = world({ perms: { PhoneNumbers: 'write', PMSWhatsApp: 'read' } }); x.answer(12, WORD2, { [WA]: { wa: 1 } }); return x.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: 'FrontDesk' }); })(), /The assistant sends what it answers.*Read and write for WhatsApp Chats first/);
    await assert.rejects(() => (async () => { const x = world({ noAi: true }); x.answer(12, WORD2, { [WA]: { wa: 1 } }); return x.m.line({}, ME, { connection: 'WaTest', number: WA, what: 'assistant', on: true, agent: 'FrontDesk' }); })(), /Connect an AI model with your own key first/);
  });

  await test('who is on Mench is said only of a number that wrote in itself', async () => {
    const w = world({ members: [[THEM, 555]] });
    w.messages = [{ way: 'out', text: 'Hello' }];
    let a = await w.m.about({}, ME, 'Stext');
    assert.deepStrictEqual(a.can, { text: true, call: true }); assert.strictEqual(a.through, OUR); assert.strictEqual(a.with, THEM); assert.strictEqual(a.most, 1600);
    assert.strictEqual(a.member, null, 'a connection never learns who is behind a number it only wrote to');
    w.messages.push({ way: 'in', who: THEM, text: 'Hi' });
    a = await w.m.about({}, ME, 'Stext');
    assert.deepStrictEqual(a.member, { handle: 'U555', name: 'Member 555', cover: '' });
    assert.deepStrictEqual((await w.m.about({}, ME, 'Smail')).can, {}, 'an email thread is not answered from here');
    assert.strictEqual(await w.m.about({}, null, 'Stext'), null);
    assert.deepStrictEqual((await w.m.about({}, ME, 'Schat')).can, { text: true, call: false });
  });

  // ---- what is for teammates alone, in a conversation a PMS brought in ----
  await test('whom some words name: an @ and their whole name, the longer of two that begin alike, and no part of another word', () => {
    const staff = [{ name: 'Finn Costa' }, { name: 'Ines Lopez' }, { name: 'Ana' }, { name: 'Ana Cole' }, { name: '' }], named = t => messaging.namedIn(staff, t).map(x => x.name).join(', ');
    assert.deepStrictEqual(['@Ines Lopez and @finn costa, can you look? @Ines Lopez', 'Finn Costa said so', '@Ana Cole please', '@Ana Cole and @Ana', '@Ana, please', '@Anabel no', 'write to x@Finn Costa.com', 'x@Finn Costa.com but @Finn Costa!', ''].map(named),
      ['Ines Lopez, Finn Costa', '', 'Ana Cole', 'Ana Cole, Ana', 'Ana', '', '', 'Finn Costa', '']);
    assert.deepStrictEqual(messaging.namedIn(null, '@Ana'), []);
  });
  await test('what somebody writes for teammates alone stands in the conversation as theirs, and goes to no service', async () => {
    // (whoever reads the conversation writes it: READER was not given who answers guests, and this connection only reads)
    const w = world({ perms: { Conversations: 'read' } }), out = await w.m.teamOnly({ id: 5 }, READER, { thread: '#Sconv', text: 'The guest called too.   \n\n\n\nNothing to do yet.' });
    assert.deepStrictEqual(out, { ok: true, thread: 'Sconv', state: 'kept', given: undefined });
    const [conn, born, [rec]] = w.took[0], [m] = rec.msgs; assert.deepStrictEqual([w.took.length, conn, born, rec.id, rec.msgs.length], [1, 14, 'Conversations', 'CONV1', 1]);
    assert.deepStrictEqual([m.side, m.way, m.from, m.to, m.lines], ['note', '', { entity: 3 }, [], []]); assert.match(String(m.id), /^mench:[0-9a-f-]{36}$/);
    assert.strictEqual(m.text, '[2026-12-09 20:00 UTC · Member 3 · Not for the guest]\nThe guest called too.\n\nNothing to do yet.');
    assert.deepStrictEqual([w.asksOfGuesty, w.acts.length], [0, 0], 'Guesty was asked something, or the conversation was marked');
    // as Messages reads it back once the import wrote it, with its sign: for the team alone, by them, and that it is not for the guest
    const x = require('./3541686').read('Member 3 · Not for the guest\n;@14\n+#1 1.b\n\n[\u2022 ' + m.text.slice(1)); assert.deepStrictEqual([x.way, x.who, x.via, x.words], ['note', 'Member 3', 'Not for the guest', 'The guest called too.\n\nNothing to do yet.']);
    assert.ok(w.logs.some(l => /member 3 wrote what is not for the guest in a conversation of connection 14$/.test(l)));
  });
  await test('whom of the staff its words name it references, and the first of them is given the conversation, which waits again', async () => {
    const w = world(), out = await w.m.teamOnly({ id: 5 }, MATE, { thread: 'Sconv', text: '@finn costa and @Ines Lopez: the lock sticks. Not @Nobody Here, and not Ines Lopez alone.' });
    assert.strictEqual(out.given, 'Finn Costa'); assert.deepStrictEqual(w.took[0][2][0].msgs[0].lines, ['@72', '@71']);
    assert.deepStrictEqual(w.acts, [{ by: 2, thread: 'Sconv', do: 'assign', to: 'S00000000000072' }, { by: 2, thread: 'Sconv', do: 'unread' }]);
    // nobody of them is named: nothing is marked, and the staff is not even asked for where no @ stands
    const v = world({ noStaff: true }); assert.strictEqual((await v.m.teamOnly({ id: 5 }, ME, { thread: 'Sconv', text: 'Ines Lopez knows' })).given, undefined); assert.strictEqual((await v.m.teamOnly({ id: 5 }, ME, { thread: 'Sconv', text: '@Ines Lopez knows' })).given, undefined); assert.deepStrictEqual([v.took.length, v.acts.length], [2, 0]);
  });
  await test('only a person writes for teammates, and only in a conversation of a PMS that they read', async () => {
    const w = world(), no = (who, body, why) => assert.rejects(() => w.m.teamOnly({}, who, body), why);
    await no({ ...ME, viaKey: true }, { thread: 'Sconv', text: 'x' }, /cannot be done through an API key/); await no(null, { thread: 'Sconv', text: 'x' }, /Sign in first/); await no(ME, { thread: 'Sconv', text: '  ' }, /Write something first/);
    await no(ME, { thread: 'Stext', text: 'x' }, /brought in takes what is not for the guest/); await no(ME, { thread: 'Smail', text: 'x' }, /cannot be answered from Mench/); await no(ME, { thread: 'Snone', text: 'x' }, /not one you read here/);
    w.threads.set('Sold', { conn: 14, kind: 'Conversations', head: 'Conversation with Liam\n;@14\n@503 788\n\n[← x]\nHi' }); await no(ME, { thread: 'Sold', text: 'x' }, /was brought in before it could be answered from here/);
    assert.deepStrictEqual([w.took.length, w.acts.length, w.asksOfGuesty], [0, 0, 0]);
  });

  console.log(process.exitCode ? 'messaging: some tests FAILED' : 'messaging: ' + passed + ' tests passed');
})();
