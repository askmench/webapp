// Tests for apps/20382.js. Run: node apps/20382.test.js
// Meta's Graph API is stood in for by a function that answers as it does, and time by a clock that only moves when the
// code under test sleeps.
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const whatsapp = require('./20382');
const { PmsError } = require('./43017');
const M = require('./3900164.pmsmodel');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
function clock() { let t = Date.parse('2026-12-09T20:00:00Z'); return { now: () => t, sleep: async ms => { t += Math.max(0, Math.ceil(ms)); } }; }
const answer = (status, body) => ({ status, headers: { get: () => null }, text: async () => typeof body === 'string' ? body : JSON.stringify(body) });
function stub(c, routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url), call = { path: u.pathname, query: Object.fromEntries(u.searchParams), method: init.method || 'GET', auth: (init.headers || {}).authorization || '', body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    const r = await routes(call, calls.length);
    if (r === 'silent') throw new Error('no answer');
    return r || answer(404, { error: { message: 'Unsupported get request', code: 100, error_subcode: 33 } });
  };
  return { fetch, calls };
}
const WABA = '104200000000001', TOK = 'EAAG' + 'x'.repeat(120), SECRET = 'ab12'.repeat(8), NUM = '106540352242922', V = '/' + whatsapp.VERSION;
const THREE = JSON.stringify({ w: WABA, t: TOK, s: SECRET }), PROOF = crypto.createHmac('sha256', SECRET).update(TOK).digest('hex');
const call = (messages, contacts, more = {}) => ({ object: 'whatsapp_business_account', entry: [{ id: WABA, changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { display_phone_number: '16045550300', phone_number_id: NUM }, contacts, messages, ...more } }] }] });

(async () => {
  await test('it is a messaging app: keyed, its numbers answerable on Mench, read for numbers, and for chats that only arrive', async () => {
    const w = whatsapp();
    assert.strictEqual(w.born, 'WhatsApp'); assert.strictEqual(w.keyed, true); assert.strictEqual(w.lines, 'whatsapp'); assert.strictEqual(w.poll, undefined); assert.strictEqual(w.back, undefined);
    assert.deepStrictEqual(w.kinds.map(k => k.born), ['PhoneNumbers', 'PMSWhatsApp']);
    assert.deepStrictEqual(w.asks, [{ key: 'waba', born: 'PMSAccountID' }, { key: 'token', born: 'PMSPersonalToken', secret: true }, { key: 'secret', born: 'PMSAPISecret', secret: true }]);
    assert.ok(w.kinds.every(k => M.KINDS[k.born] && typeof k.read === 'function' && typeof k.pull === 'function' && typeof k.shape === 'function'));
    assert.strictEqual(M.KINDS.PMSWhatsApp.thread, true); assert.strictEqual(M.KINDS.PMSWhatsApp.arrives, true);
    assert.deepStrictEqual(w.sends, { PhoneNumbers: true, PMSWhatsApp: true }, 'read and write: a number switched over, a chat answered');
    assert.strictEqual((await w.issue({ waba: WABA, token: ' ' + TOK, secret: SECRET })).token, THREE);
    assert.strictEqual(w.looksRight({ waba: WABA, token: TOK, secret: SECRET }), '');
    assert.ok(w.looksRight({ waba: 'my account', token: TOK, secret: SECRET })); assert.ok(w.looksRight({ waba: WABA, token: 'short', secret: SECRET })); assert.ok(w.looksRight({ waba: WABA, token: TOK, secret: 'not-hex' }));
    // WhatsApp gives no history: a preview says so, and an import reads nothing back
    const read = await w.kinds[1].read(); assert.strictEqual(read.total, 0); assert.ok(/no history/.test(read.note));
    const pages = []; for await (const p of w.kinds[1].pull()) pages.push(p); assert.deepStrictEqual(pages, []);
  });

  await test('a call from Meta is believed by its signature over the body exactly as it arrived', async () => {
    const raw = JSON.stringify(call([], [])), sig = 'sha256=' + crypto.createHmac('sha256', SECRET).update(raw).digest('hex');
    assert.strictEqual(whatsapp.signed(SECRET, raw, sig), true); assert.strictEqual(whatsapp.signed(SECRET, Buffer.from(raw), sig.toUpperCase().replace('SHA256', 'sha256')), true);
    assert.strictEqual(whatsapp.signed(SECRET, raw + ' ', sig), false, 'one byte more'); assert.strictEqual(whatsapp.signed('other', raw, sig), false, 'another app\'s secret');
    assert.strictEqual(whatsapp.signed(SECRET, raw, ''), false); assert.strictEqual(whatsapp.signed(SECRET, raw, 'sha1=abc'), false); assert.strictEqual(whatsapp.signed('', raw, sig), false);
  });

  await test('what Meta calls with is taken apart: who wrote, by their number or by the id WhatsApp gives them, and what became of what was sent', async () => {
    const got = whatsapp.taken(call([{ from: '17785550444', from_user_id: 'CA.1349120865530274', id: 'wamid.A', timestamp: '1796800000', type: 'text', text: { body: 'Hi there' } },
      { from: '17785550444', from_user_id: 'CA.1349120865530274', id: 'wamid.B', timestamp: '1796800060', type: 'image', image: { caption: 'the door' } },
      { from_user_id: 'CA.99887766AbC', id: 'wamid.C', timestamp: '1796800090', type: 'text', text: { body: 'no number shared' } },
      { from: '17785550444', id: 'wamid.D', timestamp: '1796800100', type: 'system', system: { type: 'user_changed_number' } }],
      [{ profile: { name: 'Dana Lee' }, wa_id: '17785550444', user_id: 'CA.1349120865530274' }, { profile: { name: 'Hidden Harry' }, user_id: 'CA.99887766AbC' }],
      { statuses: [{ id: 'wamid.S', status: 'failed', timestamp: '1796800200', recipient_id: '17785550444', errors: [{ code: 131026, title: 'Message undeliverable' }] }, { id: 'wamid.T', status: 'delivered', recipient_user_id: 'CA.99887766AbC' }] }));
    assert.strictEqual(got.length, 1); assert.strictEqual(got[0].number, NUM); assert.strictEqual(got[0].our, '+16045550300');
    assert.deepStrictEqual(got[0].chats.map(c => [c.id, c.their, c.wa, c.name, c.msgs.map(m => [m.id, m.words])]), [
      [NUM + ':+17785550444', '+17785550444', 'CA.1349120865530274', 'Dana Lee', [['wamid.A', 'Hi there'], ['wamid.B', '(a picture)\nthe door']]],
      [NUM + ':CA.99887766AbC', '', 'CA.99887766AbC', 'Hidden Harry', [['wamid.C', 'no number shared']]]]);
    assert.strictEqual(got[0].chats[0].msgs[0].at, 1796800000000);
    assert.deepStrictEqual(got[0].fates.map(f => [f.id, f.status, f.chat, f.why]), [['wamid.S', 'failed', NUM + ':+17785550444', '131026 Message undeliverable'], ['wamid.T', 'delivered', NUM + ':CA.99887766AbC', '']]);
    // what is not a WhatsApp message of a number is passed over, whatever shape it comes in
    assert.deepStrictEqual(whatsapp.taken({ entry: [{ changes: [{ field: 'account_update', value: {} }, { field: 'messages', value: { messaging_product: 'instagram', metadata: { phone_number_id: NUM } } }] }] }), []);
    assert.deepStrictEqual(whatsapp.taken(null), []); assert.deepStrictEqual(whatsapp.taken({ entry: 'x' }), []);
    assert.strictEqual(whatsapp.wordsOf({ type: 'audio', audio: { voice: true } }), '(a voice message)'); assert.strictEqual(whatsapp.wordsOf({ type: 'interactive', interactive: { button_reply: { title: 'Yes' } } }), 'Yes');
    assert.strictEqual(whatsapp.wordsOf({ type: 'location', location: { name: 'Home', address: '1 Main St' } }), '(a place: Home, 1 Main St)'); assert.ok(/not read here yet/.test(whatsapp.wordsOf({ type: 'something_new' })));
  });

  await test('a chat is written in the name of whoever wrote, names whom an answer is for, and keeps what it is answered by', async () => {
    const raw = { id: NUM + ':+17785550444', our: '+16045550300', their: '+17785550444', wa: 'CA.1349120865530274', name: 'Dana Lee', msgs: [
      { id: 'wamid.A', at: 1796800000000, side: 'in', words: 'Hi there' },
      { id: 'wamid.R', at: 1796800060000, side: 'out', words: 'Hello Dana', by: { entity: 7 }, who: 'Claude (claude-x)', lines: ['@Shervin asked, with their own key', '@InputTokens 12'] },
      { id: 'wamid.R:x', at: 1796800070000, side: 'note', how: 'Not delivered', words: 'A message did not reach them.' }] };
    const rec = whatsapp.chat(raw), person = { phone: '+17785550444', wa: 'CA.1349120865530274', name: 'Dana Lee' };
    assert.strictEqual(rec.id, raw.id); assert.strictEqual(rec.title, 'Dana Lee (+17785550444)');
    assert.deepStrictEqual(rec.fields, { Phone: '+17785550444', ViaNumber: '+16045550300', WhatsAppUser: 'CA.1349120865530274' }); assert.deepStrictEqual(rec.links, { PhoneNumbers: ['+16045550300'] });
    assert.ok(Object.keys(rec.fields).every(k => M.keysOf('PMSWhatsApp').includes(k)));
    assert.deepStrictEqual(rec.msgs.map(m => [m.id, m.side, m.from, m.to]), [['wamid.A', 'in', person, []], ['wamid.R', 'out', { entity: 7 }, [person]], ['wamid.R:x', 'note', null, []]]);
    assert.strictEqual(rec.msgs[0].text, '[2026-12-09 07:06 UTC · Dana Lee (+17785550444) · WhatsApp]\nHi there');
    assert.strictEqual(rec.msgs[1].text, '[2026-12-09 07:07 UTC · Claude (claude-x) to Dana Lee (+17785550444) · WhatsApp]\nHello Dana');
    assert.deepStrictEqual(rec.msgs[1].lines, ['@Shervin asked, with their own key', '@InputTokens 12']);
    assert.strictEqual(rec.msgs[2].text, '[2026-12-09 07:07 UTC · WhatsApp · Not delivered]\nA message did not reach them.');
    // someone whose number WhatsApp does not share is kept by the id it gives them
    const hid = whatsapp.chat({ id: NUM + ':CA.99887766AbC', our: '+16045550300', their: '', wa: 'CA.99887766AbC', name: '', msgs: [{ id: 'wamid.C', at: 1, side: 'in', words: 'hello' }] });
    assert.strictEqual(hid.title, 'Someone on WhatsApp'); assert.deepStrictEqual(hid.msgs[0].from, { wa: 'CA.99887766AbC', name: '' }); assert.strictEqual(hid.fields.Phone, undefined);
    assert.strictEqual(whatsapp.chat({ id: 'x', msgs: [] }), null);
  });

  await test('a number is kept by the number itself, with the name Meta approved and how it is rated', async () => {
    const n = whatsapp.number({ id: NUM, display_phone_number: '+1 604-555-0300', verified_name: 'Atlas Stays', quality_rating: 'GREEN', status: 'CONNECTED' });
    assert.strictEqual(n.id, '+16045550300'); assert.strictEqual(n.at.id, NUM); assert.strictEqual(n.name, 'Atlas Stays');
    assert.deepStrictEqual(n.fields, { Phone: '+16045550300', Nickname: 'Atlas Stays', VerifiedName: 'Atlas Stays', NumberType: 'WhatsApp business number', NumberCan: 'WhatsApp', NumberStatus: 'connected', QualityRating: 'green' });
    assert.ok(Object.keys(n.fields).every(k => M.keysOf('PhoneNumbers').includes(k)));
    assert.strictEqual(whatsapp.number({ id: NUM }), null); assert.strictEqual(whatsapp.number({ display_phone_number: '+1 604 555 0300' }), null);
    assert.strictEqual(whatsapp.phoneOf('4512345678'), '+4512345678', 'the digits WhatsApp gives carry the country\'s code already'); assert.strictEqual(whatsapp.phoneOf('12'), '');
  });

  await test('every request carries the token and a proof made with the app secret; a wrong one is found out at once', async () => {
    const c = clock();
    const s = stub(c, async x => {
      if (x.auth !== 'Bearer ' + TOK) return answer(401, { error: { message: 'Invalid OAuth access token.', type: 'OAuthException', code: 190 } });
      if (x.query.appsecret_proof !== PROOF) return answer(400, { error: { message: 'Invalid appsecret_proof provided in the API argument', code: 100 } });
      if (x.path === V + '/' + WABA) return answer(200, { id: WABA, name: 'Atlas Stays' });
      if (x.path === V + '/' + WABA + '/phone_numbers') return answer(200, { data: [{ id: NUM, display_phone_number: '+1 604-555-0300', verified_name: 'Atlas Stays' }], paging: { cursors: { after: 'b' } } });
      if (x.path === V + '/' + NUM && x.method === 'GET') return answer(200, { id: NUM, webhook_configuration: { application: 'https://old.example.org/hook?k=1' } });
      if (x.path === V + '/' + NUM && x.method === 'POST') return answer(200, { success: true });
      if (x.path === V + '/app') return answer(200, { id: '99', name: 'Atlas Assistant' });
      if (x.path === V + '/' + WABA + '/subscribed_apps') return answer(200, { data: [{ whatsapp_business_api_data: { id: '99', name: 'Atlas Assistant' } }] });
      return null;
    });
    const w = whatsapp({ fetch: s.fetch, now: c.now, sleep: c.sleep }), client = w.open({ lane: 'a', token: THREE });
    assert.deepStrictEqual(await w.account(client), { id: WABA, name: 'Atlas Stays', raw: {} });
    assert.strictEqual((await client.numbers()).length, 1);
    assert.deepStrictEqual(await client.hookOf(NUM), { own: '', account: '', app: 'https://old.example.org/hook?k=1' });
    assert.deepStrictEqual(await client.subscribed(), [{ id: '99', name: 'Atlas Assistant' }]); assert.deepStrictEqual(await client.app(), { id: '99', name: 'Atlas Assistant' });
    // one number is given an address of its own, or it is taken back: nothing else of the account is named
    await client.setHook(NUM, 'https://mench.com/api/msg/hook/t', 'word');
    assert.deepStrictEqual(s.calls[s.calls.length - 1].body, { webhook_configuration: { override_callback_uri: 'https://mench.com/api/msg/hook/t', verify_token: 'word' } });
    await client.setHook(NUM, '');
    assert.deepStrictEqual(s.calls[s.calls.length - 1].body, { webhook_configuration: { override_callback_uri: '' } });
    assert.ok(s.calls.every(x => x.path !== V + '/' + WABA + '/subscribed_apps' || x.method === 'GET'), 'what Meta calls for the whole account is read, never written');
    await assert.rejects(() => w.account(w.open({ lane: 'b', token: JSON.stringify({ w: WABA, t: TOK, s: '0'.repeat(32) }) })), e => e instanceof PmsError && e.kind === 'pair' && /app secret/.test(e.message));
    await assert.rejects(() => w.account(w.open({ lane: 'c', token: JSON.stringify({ w: WABA, t: TOK + 'y', s: SECRET }) })), e => e instanceof PmsError && e.kind === 'pair' && /access token/.test(e.message));
  });

  await test('an answer is sent to a number or to a WhatsApp id; a refusal says what to do; nothing is sent twice', async () => {
    const c = clock();
    const s = stub(c, async x => {
      if (x.path !== V + '/' + NUM + '/messages') return null;
      if (x.body.to === '+15005550047') return answer(400, { error: { message: '(#131047) Re-engagement message ' + TOK, code: 131047, error_data: { details: 'More than 24 hours have passed since the customer last replied.' } } });
      if (x.body.to === '+15005550000') return 'silent';
      if (x.body.to === '+15005550429') return answer(400, { error: { message: 'Rate limit hit', code: 131056 } });
      return answer(200, { messaging_product: 'whatsapp', messages: [{ id: 'wamid.NEW' }] });
    });
    const w = whatsapp({ fetch: s.fetch, now: c.now, sleep: c.sleep }), client = w.open({ lane: 'a', token: THREE });
    assert.deepStrictEqual(await client.send({ from: NUM, to: '+1 778 555 0444', wa: 'CA.1', body: 'Hello' }), { id: 'wamid.NEW' });
    assert.deepStrictEqual(s.calls[0].body, { messaging_product: 'whatsapp', recipient_type: 'individual', to: '+17785550444', type: 'text', text: { preview_url: false, body: 'Hello' } });
    await client.send({ from: NUM, to: '', wa: 'CA.99887766AbC', body: 'Hello' });
    assert.strictEqual(s.calls[1].body.recipient, 'CA.99887766AbC'); assert.strictEqual(s.calls[1].body.to, undefined);
    await assert.rejects(() => client.send({ from: NUM, to: '+15005550047', body: 'late' }), e => e instanceof PmsError && e.code === 131047 && /24 hours/.test(e.message) && /template/.test(e.message) && !String(e.said).includes(TOK));
    await assert.rejects(() => client.send({ from: NUM, to: '+15005550000', body: 'x' }), e => e instanceof PmsError && e.kind === 'network');
    assert.strictEqual(s.calls.filter(x => x.body.to === '+15005550000').length, 1, 'a message that got no answer may have gone out: it is not sent again');
    await assert.rejects(() => client.send({ from: NUM, to: '+15005550429', body: 'x' }), e => e instanceof PmsError && e.kind === 'busy');
    assert.strictEqual(s.calls.filter(x => x.body.to === '+15005550429').length, 1, 'nor is one WhatsApp held back for sending too fast');
  });

  console.log(process.exitCode ? 'whatsapp: some tests FAILED' : 'whatsapp: ' + passed + ' tests passed');
})();
