// Tests for apps/42935.js. Run: node apps/42935.test.js
// Twilio is stood in for by a function that answers as its REST API does, and time by a clock that only moves when the
// code under test sleeps.
'use strict';
const assert = require('assert');
const twilio = require('./42935');
const { PmsError } = require('./43017');
const M = require('./3900164.pmsmodel');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
function clock() { let t = Date.parse('2026-12-09T20:00:00Z'); return { now: () => t, sleep: async ms => { t += Math.max(0, Math.ceil(ms)); } }; }
const answer = (status, body) => ({ status, headers: { get: () => null }, text: async () => typeof body === 'string' ? body : JSON.stringify(body) });
function stub(c, routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url), call = { path: u.pathname, query: Object.fromEntries(u.searchParams), method: init.method || 'GET', auth: (init.headers || {}).authorization || '', form: init.body ? Object.fromEntries(new URLSearchParams(init.body)) : undefined };
    calls.push(call);
    const r = await routes(call, calls.length);
    if (r === 'silent') throw new Error('no answer');
    return r || answer(404, { code: 20404, message: 'The requested resource was not found', status: 404 });
  };
  return { fetch, calls };
}
const SID = 'AC' + '0123456789abcdef'.repeat(2), TOKEN = 'a1'.repeat(16), PAIR = SID + ':' + TOKEN, ROOT = '/2010-04-01/Accounts/' + SID;
const at = h => new Date(Date.parse('2026-12-09T20:00:00Z') - h * 3600000).toUTCString();
const sms = (sid, direction, from, to, body, h, more = {}) => ({ sid, direction, from, to, body, date_sent: at(h), date_created: at(h), status: direction === 'inbound' ? 'received' : 'delivered', num_media: '0', error_code: null, ...more });
const OUR = '+16045550100', THEM = '+16475550111';

(async () => {
  await test('it is a messaging app: keyed, asked how far back, its numbers answerable on Mench, read for numbers and for texts and calls', async () => {
    const t = twilio();
    assert.strictEqual(t.born, 'twilio'); assert.strictEqual(t.keyed, true); assert.strictEqual(t.lines, 'twilio'); assert.deepStrictEqual(t.back, [1, 7, 30]);
    assert.deepStrictEqual(t.kinds.map(k => k.born), ['PhoneNumbers', 'PMSTexts']);
    assert.deepStrictEqual(t.asks, [{ key: 'sid', born: 'TwilioAccountSID' }, { key: 'token', born: 'TwilioAuthToken', secret: true }]);
    assert.ok(t.kinds.every(k => M.KINDS[k.born] && typeof k.read === 'function' && typeof k.pull === 'function' && typeof k.shape === 'function'));
    assert.strictEqual(M.KINDS.PMSTexts.thread, true); assert.ok(M.ORDER.indexOf('PhoneNumbers') < M.ORDER.indexOf('PMSTexts'));
    assert.strictEqual((await t.issue({ sid: ' ' + SID + ' ', token: TOKEN })).token, PAIR);
    assert.strictEqual(t.looksRight({ sid: SID, token: TOKEN }), '');
    assert.ok(t.looksRight({ sid: 'SK' + SID.slice(2), token: TOKEN })); assert.ok(t.looksRight({ sid: SID, token: 'short' })); assert.ok(t.looksRight({ sid: SID.slice(0, 20), token: TOKEN }));
    assert.strictEqual(typeof t.one.PMSTexts, 'function'); assert.strictEqual(t.poll.every, 60000);
    assert.deepStrictEqual(t.sends, { PhoneNumbers: true, PMSTexts: true }, 'read and write: a number switched over, a text sent, a call placed');
    assert.deepStrictEqual(t.pace, { PMSTexts: 1440 }, 'read whole once a day: the look every minute keeps it current');
    assert.strictEqual(t.writes, undefined, 'it changes no record of a kind at Twilio: nothing waits to be sent as a change does');
  });

  await test('a call from Twilio is believed by its signature: the example Twilio publishes, and nothing else', async () => {
    const url = 'https://example.com/myapp.php?foo=1&bar=2', params = { CallSid: 'CA1234567890ABCDE', Caller: '+14158675310', Digits: '1234', From: '+14158675310', To: '+18005551212' };
    assert.strictEqual(twilio.signature('12345', url, params), 'L/OH5YylLD5NRKLltdqwSvS0BnU=');
    assert.strictEqual(twilio.signature('12345', url, Object.entries(params).reverse()), 'L/OH5YylLD5NRKLltdqwSvS0BnU=', 'the order the values arrive in does not matter');
    assert.strictEqual(twilio.signed('12345', url, params, 'L/OH5YylLD5NRKLltdqwSvS0BnU='), true);
    assert.strictEqual(twilio.signed('12345', url, { ...params, Digits: '1235' }, 'L/OH5YylLD5NRKLltdqwSvS0BnU='), false, 'a value changed on the way');
    assert.strictEqual(twilio.signed('12346', url, params, 'L/OH5YylLD5NRKLltdqwSvS0BnU='), false, 'another account\'s token');
    assert.strictEqual(twilio.signed('12345', url.replace('example.com', 'example.org'), params, 'L/OH5YylLD5NRKLltdqwSvS0BnU='), false, 'sent to another address');
    assert.strictEqual(twilio.signed('12345', url, params, ''), false); assert.strictEqual(twilio.signed('', url, params, 'L/OH5YylLD5NRKLltdqwSvS0BnU='), false);
    // Twilio may have reached the address with its port written out
    const hook = 'https://mench.com/api/msg/hook/abc/sms', p = { From: THEM, To: OUR, Body: 'hi' };
    assert.strictEqual(twilio.signed(TOKEN, hook, p, twilio.signature(TOKEN, 'https://mench.com:443/api/msg/hook/abc/sms', p)), true);
  });

  await test('a number is kept with what it can do and only the name of the server it answers at', async () => {
    const n = twilio.number({ sid: 'PN1', phone_number: OUR, friendly_name: 'Front desk', capabilities: { voice: true, sms: true, mms: false }, sms_url: 'https://hooks.example.com/sms?key=SECRETKEY', voice_url: '', voice_application_sid: 'AP9', status: 'in-use', date_created: 'Mon, 02 Nov 2026 17:00:00 +0000' });
    assert.strictEqual(n.id, OUR); assert.strictEqual(n.at.sid, 'PN1');
    assert.deepStrictEqual({ ...n.fields }, { Phone: OUR, Nickname: 'Front desk', NumberType: undefined, NumberCan: 'texts, calls', NumberStatus: 'in-use', TextsGoTo: 'hooks.example.com', CallsGoTo: 'A Twilio application', CreatedAt: '2026-11-02T17:00:00.000Z' });
    assert.ok(!JSON.stringify(n).includes('SECRETKEY'), 'the address itself is never kept: it may carry a key');
    assert.ok(Object.keys(n.fields).every(k => M.keysOf('PhoneNumbers').includes(k)), 'every field is one the model holds');
    assert.strictEqual(twilio.number({ sid: 'PN2', phone_number: '+17785550200', trunk_sid: 'TK1' }).fields.CallsGoTo, 'A SIP trunk');
    assert.strictEqual(twilio.number({ sid: 'PN3' }), null);
  });

  await test('texts and calls are gathered into one thread for each pair, each message in the name of whoever sent it', async () => {
    const map = twilio.gather([sms('SM1', 'inbound', THEM, OUR, 'Is early check-in possible?', 30), sms('SM2', 'outbound-api', OUR, THEM, 'Yes, from 1 pm.', 29),
      sms('SM3', 'outbound-api', OUR, '+14165550999', '482913 is your sign-in code for Mench', 20), sms('SM4', 'outbound-reply', '+17785550200', THEM, 'Other number', 5)], []);
    assert.deepStrictEqual([...map.keys()], [OUR + '|' + THEM, OUR + '|+14165550999', '+17785550200|' + THEM]);
    const rec = twilio.thread(map.get(OUR + '|' + THEM));
    assert.strictEqual(rec.id, OUR + '|' + THEM); assert.strictEqual(rec.title, THEM);
    assert.deepStrictEqual(rec.fields, { Phone: THEM, ViaNumber: OUR }); assert.deepStrictEqual(rec.links, { PhoneNumbers: [OUR] });
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from, m.to]), [['SM1', 'in', { phone: THEM }, []], ['SM2', 'out', null, [{ phone: THEM }]]]);
    assert.strictEqual(rec.msgs[0].text, '[2026-12-08 14:00 UTC · ' + THEM + ' · Text]\nIs early check-in possible?');
    assert.strictEqual(rec.msgs[1].text, '[2026-12-08 15:00 UTC · To ' + THEM + ' · Text]\nYes, from 1 pm.');
    assert.ok(Object.keys(rec.fields).every(k => M.keysOf('PMSTexts').includes(k)));
    // a one-time code the account sent is no conversation: a thread of nothing else is no thread
    assert.strictEqual(twilio.thread(map.get(OUR + '|+14165550999')), null);
    // ...but what a person sent from Mench is kept whatever it opens with
    assert.strictEqual(twilio.thread({ ...map.get(OUR + '|+14165550999'), all: true }).msgs.length, 1);
    assert.strictEqual(twilio.thread({ id: 'a|b', our: 'a', their: 'b', texts: [sms('SM9', 'outbound-api', 'a', 'b', '4821 is the door code', 1)], calls: [] }).msgs.length, 1, 'only a text that says it is a code is left out');
  });

  await test('a text that did not arrive says so in an intent of its own, and one not yet sent is not written', async () => {
    const rec = twilio.thread({ id: OUR + '|' + THEM, our: OUR, their: THEM, calls: [], texts: [sms('SM1', 'outbound-api', OUR, THEM, 'One spot, at the back.', 2, { status: 'undelivered', error_code: 30003 }), sms('SM2', 'outbound-api', OUR, THEM, 'Later', 1, { status: 'scheduled' }),
      sms('SM3', 'inbound', THEM, OUR, '', 1, { num_media: '2' })] });
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side]), [['SM1', 'out'], ['SM1:x', 'note'], ['SM3', 'in']]);
    assert.ok(/Not delivered\]\nThis did not reach \+16475550111 \(Twilio error 30003\)\.$/.test(rec.msgs[1].text));
    assert.ok(/Picture message\]\n\(no words\)\n\(2 pictures or files\)$/.test(rec.msgs[2].text));
    // where its pictures lie is asked of Twilio, which hands each over to whoever shows the pair; of an address outside the account nothing is asked
    const c = clock(), s = stub(c, call => (call.path === ROOT + '/Messages/SM3/Media.json' ? answer(200, { media_list: [{ sid: 'ME1', uri: ROOT + '/Messages/SM3/Media/ME1.json' }, { sid: 'ME2', uri: '/elsewhere/ME2.json' }] }) : null)), t = twilio({ fetch: s.fetch, ...c });
    assert.deepStrictEqual(rec.msgs.map(m => m.files || []), [[], [], [{ of: 'SM3' }]]); const [one, more] = await t.files(t.open({ lane: 'x', token: PAIR }), rec.msgs[2].files); assert.ok(one.url.endsWith(ROOT + '/Messages/SM3/Media/ME1') && one.headers.authorization === 'Basic ' + Buffer.from(PAIR).toString('base64')); assert.strictEqual(more, undefined);
    // what tells whether a thread reads as it did: its newest one and how that stands, not how many are in view
    const raw = { texts: [sms('SM1', 'inbound', THEM, OUR, 'a', 3), sms('SM2', 'outbound-api', OUR, THEM, 'b', 1, { status: 'queued' })], calls: [] };
    assert.strictEqual(twilio.stampOf(raw), 'SM2:queued:0');
    assert.strictEqual(twilio.stampOf({ texts: [raw.texts[1]], calls: [] }), 'SM2:queued:0', 'an older one leaving the stretch that is looked at changes nothing');
    assert.notStrictEqual(twilio.stampOf({ texts: [{ ...raw.texts[1], status: 'undelivered' }], calls: [] }), 'SM2:queued:0');
  });

  await test('a call is one line of its thread: a forwarded one told once, one placed from Mench told as the call with the other side', async () => {
    const call = (sid, direction, from, to, status, h, more = {}) => ({ sid, direction, from, to, status, start_time: at(h), end_time: at(h), duration: '184', parent_call_sid: null, ...more });
    const map = twilio.gather([], [
      call('CA1', 'inbound', THEM, OUR, 'completed', 9), call('CA2', 'outbound-dial', THEM, '+16045559999', 'completed', 9, { parent_call_sid: 'CA1', duration: '171' }),      // came in, passed on, answered
      call('CA3', 'inbound', '+12505550177', OUR, 'completed', 8), call('CA4', 'outbound-dial', '+12505550177', '+16045559999', 'no-answer', 8, { parent_call_sid: 'CA3', duration: '0' }),      // came in, nobody took it
      call('CA5', 'outbound-api', OUR, '+16045550142', 'completed', 7), call('CA6', 'outbound-dial', OUR, THEM, 'completed', 7, { parent_call_sid: 'CA5', duration: '88' }),      // placed from Mench: the member's phone, then theirs
      call('CA7', 'inbound', '+14035550123', OUR, 'ringing', 0), call('CA8', 'outbound-api', OUR, '+14035550123', 'busy', 6), call('CA9', 'outbound-dial', OUR, '+19995550000', 'completed', 5, { parent_call_sid: 'CAgone' })]);
    const said = id => (twilio.thread(map.get(id)) || { msgs: [] }).msgs.map(m => [m.id, m.side, m.text.split('\n')[1]]);
    assert.deepStrictEqual(said(OUR + '|' + THEM), [['CA1', 'in', 'Call answered, 2 min 51 s'], ['CA6', 'out', 'Call, 1 min 28 s']]);
    assert.deepStrictEqual(said(OUR + '|+12505550177'), [['CA3', 'in', 'Missed call']]);
    assert.deepStrictEqual(said(OUR + '|+14035550123'), [['CA8', 'out', 'Call: their line was busy']], 'a call still ringing is told when it has ended');
    assert.ok(!map.has(OUR + '|+16045550142'), 'the leg that rang the member\'s own phone is not a conversation');
    assert.ok(!map.has(OUR + '|+19995550000'), 'a leg whose first call is not in view is left for the look that sees both');
    assert.strictEqual(twilio.callWords({ way: 'in', status: 'completed', duration: '65' }), 'Call, 1 min 5 s');
    assert.strictEqual(twilio.callWords({ way: 'out', status: 'no-answer' }), 'Call: no answer');
  });

  await test('the account is asked with its pair, a page at a time, newest first, only as far back as was asked', async () => {
    const c = clock(), since = c.now() - 26 * 3600000;
    const s = stub(c, async call => {
      if (call.auth !== 'Basic ' + Buffer.from(PAIR).toString('base64')) return answer(401, { code: 20003, message: 'Authenticate' });
      if (call.path === ROOT + '.json') return answer(200, { sid: SID, friendly_name: 'Atlas Stays', status: 'active', type: 'Full' });
      if (call.path === ROOT + '/Messages.json' && !call.query.Page) return answer(200, { messages: [sms('SM3', 'inbound', THEM, OUR, 'newest', 1), sms('SM2', 'outbound-api', OUR, THEM, 'middle', 20)], next_page_uri: ROOT + '/Messages.json?Page=1&PageToken=x' });
      if (call.path === ROOT + '/Messages.json') return answer(200, { messages: [sms('SM1', 'inbound', THEM, OUR, 'too old', 40), sms('SM0', 'inbound', THEM, OUR, 'older still', 50)], next_page_uri: ROOT + '/Messages.json?Page=2&PageToken=y' });
      if (call.path === ROOT + '/Calls.json') return answer(200, { calls: [], next_page_uri: null });
      return null;
    });
    const t = twilio({ fetch: s.fetch, now: c.now, sleep: c.sleep }), client = t.open({ lane: 'a', token: PAIR });
    assert.deepStrictEqual(await t.account(client), { id: SID, name: 'Atlas Stays', raw: { type: 'Full' } });
    const got = await client.since(since);
    assert.deepStrictEqual(got.threads.get(OUR + '|' + THEM).texts.map(m => m.sid), ['SM3', 'SM2'], 'what is older than was asked for is not read, and no page after it');
    const lists = s.calls.filter(x => x.path.endsWith('/Messages.json'));
    assert.strictEqual(lists.length, 2); assert.strictEqual(lists[0].query['DateSent>'], '2026-12-08'); assert.strictEqual(lists[0].query.PageSize, '1000');
    assert.strictEqual(s.calls.find(x => x.path.endsWith('/Calls.json')).query['StartTime>'], '2026-12-08');
    // a preview counts threads and weighs a few; an import pulls them, and one Mench holds as it reads is not written again
    const read = await t.kinds[1].read(client, { since });
    assert.strictEqual(read.total, 1); assert.strictEqual(read.exact, true);
    const pages = []; for await (const p of t.kinds[1].pull(client, { since, known: async (born, id, stamp) => born === 'PMSTexts' && stamp === 'SM3:received:0' ? 'same' : 'new' })) pages.push(p);
    assert.deepStrictEqual(pages, [[{ id: OUR + '|' + THEM, unchanged: true }]]);
    assert.deepStrictEqual(t.kinds[1].shape(pages[0][0]), { id: OUR + '|' + THEM, unchanged: true });
  });

  await test('what is new is looked for once a minute, and the thread it names is not asked for a second time', async () => {
    const c = clock();
    const s = stub(c, async call => call.path === ROOT + '/Messages.json' ? answer(200, { messages: [sms('SM7', 'inbound', THEM, OUR, 'hello', 0.01)], next_page_uri: null }) : call.path === ROOT + '/Calls.json' ? answer(200, { calls: [], next_page_uri: null }) : null);
    const t = twilio({ fetch: s.fetch, now: c.now, sleep: c.sleep }), client = t.open({ lane: 'b', token: PAIR });
    const changed = await t.poll.changed(client, Math.floor((c.now() - 600000) / 1000));
    assert.deepStrictEqual(changed, [{ id: OUR + '|' + THEM, stamp: 'SM7:received:0' }]);
    const before = s.calls.length, raw = await t.one.PMSTexts(client, { since: 0 }, OUR + '|' + THEM);
    assert.strictEqual(s.calls.length, before, 'read from what the look just gathered');
    assert.strictEqual(t.kinds[1].shape(raw).msgs[0].id, 'SM7');
  });

  await test('a refusal is told in Twilio\'s own words and never with the token; something sent is never sent twice', async () => {
    const c = clock();
    let n = 0;
    const s = stub(c, async call => {
      if (call.path.endsWith('/Messages.json') && call.method === 'POST') return call.form.To === '+15005550001' ? answer(400, { code: 21211, message: 'The \'To\' number is not valid. ' + TOKEN, status: 400 }) : 'silent';
      if (call.path === ROOT + '.json') return ++n < 3 ? answer(429, { code: 20429, message: 'Too many requests' }) : answer(200, { sid: SID, friendly_name: 'A', status: 'active' });
      if (call.path.endsWith('/IncomingPhoneNumbers.json')) return answer(401, { code: 20003, message: 'Authenticate' });
      if (call.path.endsWith('/IncomingPhoneNumbers/PN1.json')) return answer(200, { sid: 'PN1' });
      if (call.path.endsWith('/Calls.json') && call.method === 'POST') return answer(201, { sid: 'CA1', status: 'queued' });
      return null;
    });
    const t = twilio({ fetch: s.fetch, now: c.now, sleep: c.sleep }), client = t.open({ lane: 'c', token: PAIR });
    await assert.rejects(() => client.send({ from: OUR, to: '+15005550001', body: 'x' }), e => e instanceof PmsError && e.kind === 'error' && e.code === 21211 && /not valid/.test(e.said) && !e.said.includes(TOKEN) && !e.message.includes(TOKEN));
    await assert.rejects(() => client.send({ from: OUR, to: THEM, body: 'x' }), e => e instanceof PmsError && e.kind === 'network');
    assert.strictEqual(s.calls.filter(x => x.method === 'POST' && x.form.To === THEM).length, 1, 'a text that got no answer may have gone out: it is not sent again');
    assert.strictEqual((await client.me()).sid, SID, 'asked too often: waited out, then answered'); assert.strictEqual(client.spent().limited, 2);
    await assert.rejects(() => client.numbers(), e => e instanceof PmsError && e.kind === 'pair');
    // where a number answers: only what is given is sent, and an empty application is sent as empty, which is what takes it off
    await client.route('PN1', { SmsUrl: 'https://mench.com/api/msg/hook/t/sms', SmsMethod: 'POST', SmsApplicationSid: '' });
    assert.deepStrictEqual(s.calls[s.calls.length - 1].form, { SmsUrl: 'https://mench.com/api/msg/hook/t/sms', SmsMethod: 'POST', SmsApplicationSid: '' });
    // a call from Mench rings one phone, then connects it on, showing the account's number; what is dialled cannot break out of the instructions
    await client.ring({ from: OUR, first: '+16045550142', then: '+1647"><Say>x</Say>' });
    const made = s.calls[s.calls.length - 1].form;
    assert.strictEqual(made.To, '+16045550142'); assert.strictEqual(made.From, OUR);
    assert.strictEqual(made.Twiml, '<Response><Dial callerId="' + OUR + '" answerOnBridge="true" timeout="30">+1647&quot;&gt;&lt;Say&gt;x&lt;/Say&gt;</Dial></Response>');
  });

  console.log(process.exitCode ? 'twilio: some tests FAILED' : 'twilio: ' + passed + ' tests passed');
})();
