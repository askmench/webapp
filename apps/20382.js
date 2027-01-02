// App 20382 on mench.com: Whatsapp (@Whatsapp). WhatsApp, the second messaging app Connectors speaks to (apps/3900164.js): Meta's
// WhatsApp Business Platform, asked through its Cloud API. Like apps/43017.js, this file knows how to ask one service and nothing
// about Mench: the three answers are handed in, and apps/3900164.js keeps them on the connection as private values.
//
//   What it is     a business's own number on WhatsApp. People write to it; the business answers. An account (a
//                  "WhatsApp Business Account") holds one number or several
//   What is read   the account's numbers, each with the name Meta approved for it and how Meta rates what it sends.
//                  WhatsApp gives no history: what people wrote before a number was answered on Mench cannot be asked
//                  for. A chat is written from what Meta calls Mench with, the moment a message arrives (apps/3541686.messaging.js)
//   A chat         one thread for each person who writes to a number. A person is known by their number, or, where
//                  WhatsApp does not share it with the business, by the id WhatsApp gives them for this business
//   What is sent   an answer to a chat: plain words, to someone who wrote in the last 24 hours. WhatsApp itself refuses
//                  anything else after that day unless it is a message template Meta approved, and says so (told, below)
//   The three      the account's id, an access token that reads and sends for it, and the secret of the Meta app the
//                  token belongs to. Every request carries the token and a proof made with the secret, so a wrong
//                  secret is found out when the account is connected and not when its first message is lost. The
//                  secret is also what Meta signs its calls to Mench with (signed, below). `keyed`: nothing is
//                  exchanged for them and no second copy is kept
//   Where it calls a number is answered on Mench by giving that one number a callback address of its own (Meta calls it
//                  an override). The address of the Meta app itself, and of every other number, is left as it is
//
// Read from Meta's own description of the WhatsApp Business Platform (developers.facebook.com/docs/whatsapp), December 2026:
//   GET  /{account}?fields=id,name                                 the account
//   GET  /{account}/phone_numbers                                  { data: [{ id, display_phone_number, verified_name, quality_rating, status,
//                                                                    code_verification_status, name_status }], paging }
//   POST /{number id}/messages                                     { messaging_product: "whatsapp", recipient_type: "individual", to | recipient,
//                                                                    type: "text", text: { body } } → { messages: [{ id }] }
//   GET  /{number id}?fields=webhook_configuration                 where what it receives goes: the number's own address, the account's, the app's
//   POST /{number id}                                              { webhook_configuration: { override_callback_uri, verify_token } }; "" gives it back
//   GET  /{account}/subscribed_apps                                the apps Meta calls for this account
//   A call from Meta: GET ?hub.mode=subscribe&hub.verify_token=&hub.challenge= is answered with the challenge; a POST
//   carries X-Hub-Signature-256: "sha256=" and the HMAC-SHA256 of its body, keyed with the app secret, and holds
//   entry[].changes[].value { metadata { phone_number_id, display_phone_number }, contacts [{ profile { name }, wa_id,
//   user_id }], messages [{ from, from_user_id, id, timestamp, type, text { body } }], statuses [{ id, status,
//   recipient_id, recipient_user_id, errors }] }
'use strict';
const lanes = require('./3900164.lanes');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://graph.facebook.com', VERSION = 'v26.0';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;

/* ---------- Meta's answers, in the one shape (apps/3900164.pmsmodel.js) ---------- */
const text = v => typeof v === 'string' && v.trim() ? v.trim() : undefined;
const stamped = ms => { const d = new Date(N(ms)); return isNaN(d) || !N(ms) ? '' : d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; };
// A number as WhatsApp writes it ("+1 631-555-5555", or its digits alone with the country's code in front), as +16315555555.
const phoneOf = v => { const d = String(v ?? '').replace(/[^0-9]/g, ''); return d.length >= 7 && d.length <= 15 && d[0] !== '0' ? '+' + d : ''; };
// The id WhatsApp gives a person for one business: two letters of a country, a dot, then letters and digits.
const userOf = v => { const s = String(v ?? '').trim(); return /^[A-Za-z]{2}\.[A-Za-z0-9]{1,128}$/.test(s) ? s : ''; };
const idOf = v => { const s = String(v ?? '').trim(); return /^[0-9]{5,30}$/.test(s) ? s : ''; };
const calm = v => String(v ?? '').replace(/[_-]+/g, ' ').trim().toLowerCase();

// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (apps/3900164.theirfields.js)
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { number: 'a WhatsApp number has' });
// One of the account's numbers. Its id is the number itself, which is how a chat names the number it runs through;
// `at.id` is what Meta calls it by, which is what a message is sent from.
function number(n) {
  if (!n || typeof n !== 'object') return null;
  const phone = phoneOf(n.display_phone_number), id = idOf(n.id);
  if (!phone || !id) return null;
  return { id: phone, at: { id }, name: text(n.verified_name) || phone,
    fields: { ...F.read('number', n, { any: text, NumberStatus: calm, QualityRating: calm }), Phone: phone, NumberType: Sx('SayWhatsAppBusinessNumber6onz', "{WhatsApp} business number"), NumberCan: Sx('SayWhatsApp7zy8', "{WhatsApp}") }, options: {}, links: {} };
}

// What one message says, as words: its own, or what it carries.
function wordsOf(m) {
  const t = String(m && m.type || ''), cap = x => { const c = x && text(x.caption); return c ? '\n' + c : ''; };
  if (t === 'text') return String((m.text && m.text.body) ?? '').replace(/\r/g, '').trim() || Sx('SayNoWords4xjg', "(no words)");
  if (t === 'image') return Sx('SayAPicture7cbw', "(a picture)") + cap(m.image);
  if (t === 'video') return Sx('SayAVideo657f', "(a video)") + cap(m.video);
  if (t === 'audio') return m.audio && m.audio.voice ? Sx('SayAVoiceMessage0sqd', "(a voice {message})") : Sx('SayASoundFile6eyt', "(a sound file)");
  if (t === 'document') return (m.document && text(m.document.filename) ? Sx('SayAFile5qfe', "(a file: {})", text(m.document.filename).slice(0, 120)) : Sx('SayAFile1dpt', "(a file)")) + cap(m.document);
  if (t === 'sticker') return Sx('SayASticker0cu8', "(a sticker)");
  if (t === 'location') return m.location && (text(m.location.name) || text(m.location.address)) ? Sx('SayAPlace6gc2', "(a place: {})", [text(m.location.name), text(m.location.address)].filter(Boolean).join(', ').slice(0, 200)) : Sx('SayAPlace6ugp', "(a place)");
  if (t === 'contacts') return Sx('SayAContactCard5rnv', "(a contact card)");
  if (t === 'button') return (m.button && text(m.button.text)) || Sx('SayAButtonWasPressed83pc', "(a button was pressed)");
  if (t === 'interactive') { const i = m.interactive || {}, r = i.button_reply || i.list_reply || null; return (r && text(r.title)) || Sx('SayAChoiceWasMade0zh2', "(a choice was made)"); }
  if (t === 'reaction') return m.reaction && text(m.reaction.emoji) ? Sx('SayReacted81ek', "(reacted {})", text(m.reaction.emoji).slice(0, 8)) : Sx('SayTookAReactionBack2ort', "(took a reaction back)");
  if (t === 'order') return Sx('SayAnOrder5rd1', "(an order)");
  return Sx('SayAMessageOfAKindThatIsNotReadHereYet45cn', "({a message} of a kind that is not read here yet)");
}
// What Meta called with, taken apart: for each number it names, the chats that got something new, and what became of
// what was sent. Nothing here is trusted before the call's signature is (signed, below).
//   [{ number: its id at Meta, our: the number itself, chats: [{ id, their, wa, name, msgs: [{ id, at, type, text, words }] }], fates: [{ id, status, chat, their, wa, why }] }]
function taken(body) {
  const out = [];
  for (const e of Array.isArray(body && body.entry) ? body.entry : []) for (const ch of Array.isArray(e && e.changes) ? e.changes : []) {
    const v = ch && ch.field === 'messages' && ch.value && typeof ch.value === 'object' ? ch.value : null;
    if (!v || v.messaging_product !== 'whatsapp') continue;
    const num = idOf(v.metadata && v.metadata.phone_number_id), our = phoneOf(v.metadata && v.metadata.display_phone_number);
    if (!num) continue;
    const people = new Map(), who = (wa, user) => people.get('u:' + user) || people.get('p:' + wa) || null;
    for (const c of Array.isArray(v.contacts) ? v.contacts : []) { const p = { name: text(c && c.profile && c.profile.name) || '', their: phoneOf(c && c.wa_id), wa: userOf(c && c.user_id) }; if (p.wa) people.set('u:' + p.wa, p); if (p.their) people.set('p:' + p.their, p); }
    const chats = new Map(), fates = [];
    for (const m of Array.isArray(v.messages) ? v.messages : []) {
      if (!m || !text(m.id)) continue;
      const their = phoneOf(m.from), wa = userOf(m.from_user_id), p = who(their, wa) || { name: '', their, wa }, key = their || p.their || wa || p.wa;
      if (!key) continue;
      if (m.type === 'system' || m.type === 'unsupported' && !their && !wa) continue;      // a notice of WhatsApp's own (someone changed their number): not something a person said
      const id = num + ':' + key;
      if (!chats.has(id)) chats.set(id, { id, their: their || p.their, wa: wa || p.wa, name: p.name, msgs: [] });
      chats.get(id).msgs.push({ id: String(m.id).slice(0, 200), at: N(m.timestamp) > 0 ? N(m.timestamp) * 1000 : 0, type: String(m.type || ''), words: wordsOf(m) });
    }
    for (const s of Array.isArray(v.statuses) ? v.statuses : []) {
      if (!s || !text(s.id)) continue;
      const their = phoneOf(s.recipient_id), wa = userOf(s.recipient_user_id), key = their || wa, err = Array.isArray(s.errors) && s.errors[0] ? s.errors[0] : null;
      fates.push({ id: String(s.id).slice(0, 200), status: String(s.status || ''), at: N(s.timestamp) > 0 ? N(s.timestamp) * 1000 : 0, chat: key ? num + ':' + key : '', their, wa,
        why: err ? [N(err.code) || '', text(err.title) || text(err.message) || ''].filter(Boolean).join(' ').slice(0, 160) : '' });
    }
    out.push({ number: num, our, chats: [...chats.values()], fates });
  }
  return out;
}
// A chat in the one shape a thread is written from. `raw`: { id, our, their, wa, name, msgs: [{ id, at, side, words, by, to, lines, how }] }.
// A message that came in is in the name of whoever wrote it; one that went out names whom it is for.
function chat(raw) {
  if (!raw || !raw.id) return null;
  const our = phoneOf(raw.our), their = phoneOf(raw.their), wa = userOf(raw.wa), name = text(raw.name) || '', called = name && their ? name + ' (' + their + ')' : name || their || Sx('SaySomeoneOnWhatsApp2loc', "Someone on {WhatsApp}"), person = their || wa ? { ...(their ? { phone: their } : {}), ...(wa ? { wa } : {}), name } : null;
  const msgs = (Array.isArray(raw.msgs) ? raw.msgs : []).filter(m => m && m.id && m.words).map(m => {
    const side = m.side === 'out' || m.side === 'note' ? m.side : 'in';
    return { id: String(m.id), at: N(m.at) || undefined, side, from: side === 'in' ? person : m.by || null, to: side === 'out' && person ? [person] : [], lines: m.lines,
      text: '[' + [stamped(m.at), side === 'in' ? called : side === 'note' ? Sx('SayWhatsApp7zy8', "{WhatsApp}") : m.who ? Sx('SayTo22du', "{} to {}", m.who, called) : Sx('SayTo4wrm', "To {}", called), m.how || Sx('SayWhatsApp7zy8', "{WhatsApp}")].filter(Boolean).join(' · ') + ']\n' + m.words };
  });
  if (!msgs.length) return null;
  return { id: String(raw.id), title: called, msgs, lang: 'en', stamp: String(msgs[msgs.length - 1].id), fields: { Phone: their || undefined, ViaNumber: our || undefined, WhatsAppUser: wa || undefined }, options: {}, links: our ? { PhoneNumbers: [our] } : {} };
}

// Does a call carry the signature the app secret gives its body? `raw` is the body exactly as it arrived.
function signed(secret, raw, given) {
  const m = /^sha256=([0-9a-f]{64})$/i.exec(String(given || '').trim());
  if (!secret || !m) return false;
  const want = crypto.createHmac('sha256', String(secret)).update(Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw ?? ''), 'utf8')).digest(), got = Buffer.from(m[1], 'hex');
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
// Why WhatsApp refused to send something, in words a person can act on. Meta's own numbers for each (its error codes).
function told(e) {
  const code = N(e && e.code) || 0;
  if (code === 131047) return Sx('SayWhatsAppOnlyLetsABusinessWriteFreelyFor24Hou5fac', "{WhatsApp} only lets a business write freely for 24 hours after a person last wrote. After that it takes a message template {Meta} approved");
  if (code === 131026) return Sx('SayWhatsAppCouldNotDeliverThisTheNumberMayNotBe3qgl', "{WhatsApp} could not deliver this: the number may not be on {WhatsApp}, or has not accepted its latest terms");
  if (code === 131030) return Sx('SayThisWhatsAppNumberIsStillATestNumberItOnlyWr69fl', "This {WhatsApp} number is still a test number: it only writes to the numbers listed for it at {Meta}");
  if (code === 131056 || code === 130429 || code === 131048) return Sx('SayWhatsAppIsHoldingThisNumberBackForSendingToo1f0c', "{WhatsApp} is holding this number back for sending too much in a short time. Try again in a little while");
  if (code === 131031 || code === 131045) return Sx('SayMetaHasLockedThisWhatsAppAccountOrNumberLook2acn', "{Meta} has locked this {WhatsApp} account or number. Look in {WhatsApp} Manager");
  if (code === 131042) return Sx('SayMetaSaysThereIsAPaymentProblemOnThisWhatsApp17wm', "{Meta} says there is a payment problem on this {WhatsApp} account. Look in {WhatsApp} Manager");
  return '';
}

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, version = VERSION, gap = 40, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each account (apps/3900164.lanes.js)

  // What a member is asked for, by the handle the field was born with on Mench.
  const asks = [{ key: 'waba', born: 'PMSAccountID' }, { key: 'token', born: 'PMSPersonalToken', secret: true }, { key: 'secret', born: 'PMSAPISecret', secret: true }];
  const looksRight = c => !idOf(String(c.waba || '').trim()) ? Sx('SayThatDoesNotLookLikeAWhatsAppBusinessAccountI2zv9', "That does not look like {a WhatsApp} Business Account ID: it is a number")
    : !/^[A-Za-z0-9_|.-]{40,400}$/.test(String(c.token || '').trim()) ? Sx('SayThatDoesNotLookLikeAMetaAccessToken9bbc', "That does not look like {a Meta} access token")
    : !/^[0-9a-fA-F]{32}$/.test(String(c.secret || '').trim()) ? Sx('SayThatDoesNotLookLikeAMetaAppSecretItIs32Lette7vob', "That does not look like {a Meta} app secret: it is 32 letters and digits") : '';
  // The three are what Meta takes on every request: nothing is exchanged for them.
  const issue = async c => ({ token: JSON.stringify({ w: String(c.waba).trim(), t: String(c.token).trim(), s: String(c.secret).trim() }), until: now() + 3650 * 86400000 });

  // A way to ask one account. `lane` names it; `token` holds its three answers.
  function open({ lane: laneKey, token }) {
    const lane = laneFor(String(laneKey));
    let had = {}; try { had = JSON.parse(String(token || '')) || {}; } catch (e) { had = {}; }
    const waba = idOf(had.w), tok = String(had.t || ''), secret = String(had.s || ''), proof = tok && secret ? crypto.createHmac('sha256', secret).update(tok).digest('hex') : '';
    let kept = null;
    async function call(method, path, { query, body } = {}) {
      const qs = new URLSearchParams(Object.entries({ ...(query || {}), ...(proof ? { appsecret_proof: proof } : {}) }).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
      const url = /^https?:/i.test(path) ? path : base + '/' + version + path + (qs ? '?' + qs : '');
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(url, { method, headers: { authorization: 'Bearer ' + tok, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // something sent that got no answer is not sent a second time: WhatsApp may have taken it, and a message would go out twice
        if (!res) { if (method !== 'GET' || attempt >= 3) throw new PmsError(Sx('SayWhatsAppDidNotAnswer56c9', "{WhatsApp} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        let j = null; try { j = got ? JSON.parse(got) : null; } catch (e) { j = null; }
        if (res.status >= 200 && res.status < 300) { if (got && j === null) throw new PmsError(Sx('SayWhatsAppAnsweredWithSomethingThatIsNotJSON28y8', "{WhatsApp} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); return j; }
        const err = j && j.error && typeof j.error === 'object' ? j.error : {}, code = N(err.code) || 0, clean = s => [tok, secret, proof, body?.webhook_configuration?.verify_token].filter(Boolean).reduce((x, k) => x.split(k).join('…'), String(s || '')).replace(/\s+/g, ' ').trim().slice(0, 200);
        if (res.status === 429 || [4, 80007, 130429, 131056].includes(code)) {
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(60, 3 * attempt) * 1000);
          if (attempt >= 5 || method !== 'GET') throw new PmsError(told({ code }) || Sx('SayWhatsAppKeptRefusingForBeingAskedTooOften2xm6', "{WhatsApp} kept refusing for being asked too often"), { kind: 'busy', path, status: res.status, code });
          continue;
        }
        if (res.status >= 500 && method === 'GET' && attempt < 3) { await sleep(900 * attempt); continue; }
        if (code === 100 && /appsecret_proof/i.test(String(err.message || ''))) throw new PmsError(Sx('SayMetaDidNotAcceptThisAppSecretForThisAccessTo6t53', "{Meta} did not accept this app secret for this access token. The secret is in the app the token belongs to, under App settings, Basic"), { kind: 'pair', path, status: res.status, code });
        if (res.status === 401 || code === 190) throw new PmsError(Sx('SayMetaDidNotAcceptThisAccessTokenMakeAPermanen2zpx', "{Meta} did not accept this access token. Make a permanent one for a system user of your business, allowed whatsapp_business_messaging and whatsapp_business_management"), { kind: 'pair', path, status: res.status, code });
        if (res.status === 403 || code === 10 || (code >= 200 && code <= 299)) throw new PmsError(Sx('SayMetaDoesNotLetThisAccessTokenDoThatItNeedsWh2ksf', "{Meta} does not let this access token do that: it needs whatsapp_business_messaging and whatsapp_business_management for this account"), { kind: 'refused', path, status: res.status, code });
        throw new PmsError(told({ code }) || Sx('SayWhatsAppAnswered0d4h', "{WhatsApp} answered {}", code || res.status), { kind: res.status === 404 || (code === 100 && N(err.error_subcode) === 33) ? 'missing' : 'error', path, status: res.status, code, said: clean(err.error_user_msg || (err.error_data && err.error_data.details) || err.message) });
      }
    }
    const me = () => call('GET', '/' + waba, { query: { fields: 'id,name' } });
    // Every number of the account.
    async function numbers(fresh = false) {
      if (kept && !fresh) return kept;
      const all = [];
      let after = '';
      for (let n = 0; n < 50; n++) {
        const r = await call('GET', '/' + waba + '/phone_numbers', { query: { fields: 'id,display_phone_number,verified_name,quality_rating,status,code_verification_status,name_status', limit: 100, after } });
        all.push(...(r && Array.isArray(r.data) ? r.data.filter(x => x && typeof x === 'object') : []));
        after = r && r.paging && r.paging.next && r.paging.cursors && r.paging.cursors.after ? String(r.paging.cursors.after) : '';
        if (!after) break;
      }
      kept = all;
      return all;
    }
    // Send plain words from one of the account's numbers, to a number or to the id WhatsApp gave the person. Answers the id of what was sent.
    async function send({ from, to, wa, body }) {
      const r = await call('POST', '/' + idOf(from) + '/messages', { body: { messaging_product: 'whatsapp', recipient_type: 'individual', ...(phoneOf(to) ? { to: phoneOf(to) } : { recipient: userOf(wa) }), type: 'text', text: { preview_url: false, body: String(body) } } });
      const id = r && Array.isArray(r.messages) && r.messages[0] && r.messages[0].id ? String(r.messages[0].id) : '';
      if (!id) throw new PmsError(Sx('SayWhatsAppDidNotSayItTookTheMessage8j1u', "{WhatsApp} did not say it took the {message}"), { kind: 'error' });
      return { id };
    }
    // Where what a number receives goes now: its own address when it has one, else the account's, else the app's.
    async function hookOf(number) {
      const r = await call('GET', '/' + idOf(number), { query: { fields: 'webhook_configuration' } }), w = (r && r.webhook_configuration) || {};
      return { own: text(w.phone_number) || '', account: text(w.whatsapp_business_account) || '', app: text(w.application) || '' };
    }
    // Give one number a callback address of its own, or take it back (an empty address): nothing else of the account is touched.
    const setHook = (number, url, verify) => call('POST', '/' + idOf(number), { body: { webhook_configuration: url ? { override_callback_uri: String(url), verify_token: String(verify) } : { override_callback_uri: '' } } });
    // The apps Meta calls for this account. Without the token's own app among them, nothing a number receives is passed on at all.
    async function subscribed() { const r = await call('GET', '/' + waba + '/subscribed_apps'); return (r && Array.isArray(r.data) ? r.data : []).map(x => ({ id: String((x && x.whatsapp_business_api_data && x.whatsapp_business_api_data.id) || ''), name: text(x && x.whatsapp_business_api_data && x.whatsapp_business_api_data.name) || '' })); }
    const app = async () => { const r = await call('GET', '/app', { query: { fields: 'id,name' } }); return { id: String((r && r.id) || ''), name: text(r && r.name) || '' }; };
    return { me, numbers, send, hookOf, setHook, subscribed, app, waba, secret: () => secret, spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }

  // Which account the three open: its id is the one that was typed, and it is called what Meta calls it.
  async function account(client) {
    const a = await client.me();
    if (!a || !idOf(a.id)) throw new PmsError(Sx('SayMetaDidNotSayWhichWhatsAppAccountThisIs32m8', "{Meta} did not say which {WhatsApp} account this is"), { kind: 'error' });
    return { id: String(a.id), name: text(a.name) || String(a.id), raw: {} };
  }
  const kinds = [
    { born: 'PhoneNumbers', read: async c => { const all = await c.numbers(true); return { total: all.length, exact: true, sample: all.slice(0, 20), weigh: all.slice(0, 20) }; }, pull: async function* (c) { yield await c.numbers(true); }, shape: number },
    // WhatsApp keeps no history to ask for: a chat is written from the moment its number is answered on Mench. Ticked, it says those chats are to be kept
    { born: 'PMSWhatsApp', read: async () => ({ total: 0, exact: true, sample: [], weigh: [], note: Sx('SayWhatsAppGivesNoHistoryConversationsAreWritte5i8u', "{WhatsApp} gives no history. {Conversations} are written from the moment a number is answered on {Mench}") }), pull: async function* () { /* nothing to read back */ }, shape: chat }];

  // what read and write means here: a number may be switched over to Mench and back; a chat may be answered, by a person or by the number's assistant
  const sends = { PhoneNumbers: true, PMSWhatsApp: true };
  return { born: 'WhatsApp', get who() { return Sx('SayWhatsApp7zy8', "{WhatsApp}"); }, asks, looksRight, issue, keyed: true, lines: 'whatsapp', sends, open, account, kinds,
    get steps() { return [Sx('SayOpenWhatsAppManagerAndCopyTheWhatsAppBusines99rc', "Open {WhatsApp} Manager, and copy the {WhatsApp} Business Account ID"), Sx('SayInTheBusinessSettingsMakeASystemUserWithAPer2mcn', "In the business settings, make a system user with a permanent token allowed whatsapp_business_messaging and whatsapp_business_management. Its {Meta} app has to be subscribed to the account, with the field messages of its {WhatsApp} webhooks on. The app secret is under that app's basic settings.")]; },
    get where() { return Sx('SayFromMetaTheWhatsAppBusinessAccountIDWhatsApp2j5t', "From {Meta}: the {WhatsApp} Business Account ID ({WhatsApp} Manager), a permanent access token of a system user allowed whatsapp_business_messaging and whatsapp_business_management, and the app secret of the {Meta} app that token belongs to. That app must be subscribed to the account, with the {messages} field switched on under its {WhatsApp} webhooks. Connecting changes nothing at {Meta}. {WhatsApp} gives no history: a chat is written once its number is answered on {Mench}, so give {Phone Numbers} read and write, then switch the number over. Give {WhatsApp Chats} read and write to answer from {Messages} or by its AI assistant."); } };      // read when it is shown, so it follows Mench
};
module.exports.number = number;
module.exports.taken = taken;
module.exports.chat = chat;
module.exports.signed = signed;
module.exports.told = told;
module.exports.phoneOf = phoneOf;
module.exports.userOf = userOf;
module.exports.wordsOf = wordsOf;
module.exports.stamped = stamped;
module.exports.VERSION = VERSION;
