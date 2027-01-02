// App 42935 on mench.com: Twilio (@twilio).
// Twilio, the first messaging app Connectors speaks to (apps/3900164.js). Like apps/43017.js, this file knows how to ask one
// service and nothing about Mench: the pair is handed in, and apps/3900164.js keeps it as a private value on the connection.
//
//   What it is     a phone service. An account holds phone numbers; a text or a call leaves from one of them and
//                  arrives at one of them. Nothing here is a listing, a guest or a booking
//   What is read   the account's numbers, each with what it can do and where what it receives goes (only the name of
//                  that server, never the whole address); and what was said through them since the day the member
//                  chose: every text and every call, gathered into a thread for each pair of one of the account's
//                  numbers and the number it talked with. A one-time code the account itself sent (a text that opens
//                  "482913 is your ...") is left out: it is no conversation
//   A call         is one line of its thread, written when it has ended: which way it went, whether it was answered
//                  and how long it lasted. A call that Twilio connected on to another phone (a call forwarded to a
//                  person, or one placed from Mench, which rings the member first) is told once, as the call with the
//                  other side, never as two
//   What is sent   a text from one of the account's numbers, and a call that rings one phone and connects it to
//                  another. apps/3541686.messaging.js sends them, for a person signed in on the site, and it alone changes where a
//                  number answers: only when its member switches that number over, and it is given back the same way
//   The pair       an Account SID and its Auth Token, sent with every request (HTTP Basic). There is no token to ask
//                  for and none to keep: `keyed` tells apps/3900164.js to read the kept pair each time. The Auth Token is also
//                  what Twilio signs its calls to Mench with (signature, below)
//   The limits     Twilio allows an account about a hundred requests at once; one at a time is asked here, a moment
//                  apart, and a refusal for asking too often is waited out
//
// Read from Twilio's own description of its REST API (twilio.com/docs), December 2026:
//   GET  /2010-04-01/Accounts/{sid}.json                          { sid, friendly_name, status, type }
//   GET  .../IncomingPhoneNumbers.json?PageSize=                  { incoming_phone_numbers: [{ sid, phone_number, friendly_name, capabilities,
//                                                                   sms_url, sms_method, sms_application_sid, voice_url, voice_method,
//                                                                   voice_application_sid, trunk_sid, status, date_created }], next_page_uri }
//   POST .../IncomingPhoneNumbers/{sid}.json                      SmsUrl, SmsMethod, VoiceUrl, VoiceMethod: where a number answers
//   GET  .../Messages.json?DateSent>=YYYY-MM-DD&PageSize=         { messages: [{ sid, date_sent, date_created, direction, from, to, body, status,
//                                                                   num_media, error_code }], next_page_uri }, newest first
//   POST .../Messages.json                                        To, From, Body (1,600 characters at most)
//   GET  .../Calls.json?StartTime>=YYYY-MM-DD&PageSize=           { calls: [{ sid, parent_call_sid, direction, from, to, status, start_time,
//                                                                   end_time, duration }], next_page_uri }, newest first
//   POST .../Calls.json                                           To, From, Twiml: ring To, then do what the TwiML says
//   A call from Twilio carries X-Twilio-Signature: HMAC-SHA1, keyed with the Auth Token, of the address it called
//   followed by every posted name and value, sorted by name; in base64
'use strict';
const lanes = require('./3900164.lanes');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://api.twilio.com';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;

/* ---------- Twilio's answers, in the one shape (apps/3900164.pmsmodel.js) ---------- */
const text = v => typeof v === 'string' && v.trim() ? v.trim() : undefined;
const when = v => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : 0; };
const stamped = ms => { const d = new Date(N(ms)); return isNaN(d) || !N(ms) ? '' : d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; };
// An address as Twilio writes it: a number (+16045551234), a short code, a sender's name, or one of those behind the
// name of a channel (whatsapp:+16045551234). Kept as it is; `phoneOf` gives the number in it, when it is one.
const addr = v => String(v ?? '').replace(/\s+/g, '').slice(0, 80);
const phoneOf = a => { const s = String(a || '').replace(/^[a-z]+:/i, ''); return /^\+[1-9]\d{6,14}$/.test(s) ? s : ''; };
const channel = a => /^whatsapp:/i.test(a) ? Sx('SayWhatsApp7zy8', "{WhatsApp}") : /^messenger:/i.test(a) ? Sx('SayMessenger', "Messenger") : /^(client|sip):/i.test(a) ? Sx('SayAppCall', "{App} call") : '';
// Only the name of the server an address points to: never its path, which may carry a key of its own.
const hostOf = url => { try { return new URL(String(url)).hostname.toLowerCase().slice(0, 120); } catch (e) { return ''; } };
const lasted = s => { s = Math.max(0, Math.round(N(s) || 0)); return s >= 3600 ? Sx('SayHMin5qlf', "{} h {} min", Math.floor(s / 3600), Math.floor(s % 3600 / 60)) : s >= 60 ? Sx('SayMinS6f9y', "{} min {} s", Math.floor(s / 60), s % 60) : Sx('SayS4n1c', "{} s", s); };
const CODE = /^\s*(?:[A-Za-z]{1,3}-)?\d{4,8} is your\b/i;          // a text that opens with a code and says so: "482913 is your sign-in code for Mench"
// This site's own text with a sign-in code, in the words Mench has for it today (server.js, loginStart): whoever words it anew hides it as well
let own = { said: '', re: CODE };
const isCode = body => {
  const said = Sx('SayIsYourForItExpiresInMinutes8dop', "{} is your {} for {}. It expires in {} minutes.", '\u0001', '\u0001', '\u0001', '\u0001');
  if (said !== own.said) own = { said, re: new RegExp('^\\s*' + said.split('\u0001').map(t => t.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('.{1,80}?') + '\\s*$', 's') };
  return CODE.test(body) || (said.includes('\u0001') && own.re.test(body));
};
// How a call ended and what became of a text, by Twilio's own words for it: the skill #KnowWhatTwilioMeans, a line for each (theirwords.js)
const words = require('../theirwords').of('KnowWhatTwilioMeans', { which: { lostFor: 'a text is lost because' }, means: { over: 'a call is over', taken: 'a call was answered', busy: 'the line was busy', silent: 'nobody answered a call', off: 'a call was called off', failed: 'a call failed',
  arrived: 'a text arrived', lost: 'a text did not arrive', unsent: 'a text was not sent' } }), { means } = words;
// why a text did not arrive, in words, from the number Twilio gives the reason: '' where the skill has none for it
const whyLost = code => { const n = String(code || '').replace(/\D/g, '').slice(0, 6); return n ? (words.which('lostFor', n) || { name: '' }).name : ''; };

// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (apps/3900164.theirfields.js)
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { number: 'a Twilio number has' });
// One of the account's numbers. Its id is the number itself, which is how a thread names the number it runs through.
function number(n) {
  if (!n || typeof n !== 'object') return null;
  const phone = phoneOf(addr(n.phone_number)) || addr(n.phone_number);
  if (!phone) return null;
  const can = n.capabilities && typeof n.capabilities === 'object' ? n.capabilities : {}, yes = v => v === true || v === 'true';
  const goes = (url, app, more) => app ? Sx('SayATwilioApplication4hsb', "{A Twilio} application") : more ? more : url ? hostOf(url) || Sx('SayAnotherAddress', "Another address") : undefined;
  return { id: phone, at: { sid: text(n.sid) || '' }, name: text(n.friendly_name) || phone,
    fields: { ...F.read('number', n, { any: text, time: v => when(v) ? new Date(when(v)).toISOString() : undefined }), Phone: phone, NumberCan: [yes(can.sms) && Sx('SayTexts5bph', "texts"), yes(can.mms) && Sx('SayPictureMessages1fo5', "picture {messages}"), yes(can.voice) && Sx('SayCalls42c1', "calls")].filter(Boolean).join(', ') || undefined,
      TextsGoTo: goes(n.sms_url, text(n.sms_application_sid)), CallsGoTo: goes(n.voice_url, text(n.voice_application_sid), text(n.trunk_sid) ? Sx('SayASIPTrunk0ck1', "A SIP trunk") : '') }, options: {}, links: {} };
}

// The texts and calls of a stretch of time, gathered by who talked: one thread for each pair of one of the account's
// numbers and the address it talked with. { 'ours|theirs' → { id, our, their, texts, calls } }.
// A call Twilio connected on is two calls there, a first one and a leg that names it (parent_call_sid). The call that
// came in speaks for the leg that forwarded it; the leg speaks for a call the account placed to ring its own side first.
function gather(messages, calls) {
  const map = new Map(), at = (our, their) => { const id = our + '|' + their; if (!map.has(id)) map.set(id, { id, our, their, texts: [], calls: [] }); return map.get(id); };
  for (const m of messages || []) {
    if (!m || !m.sid) continue;
    const inbound = m.direction === 'inbound', our = addr(inbound ? m.to : m.from), their = addr(inbound ? m.from : m.to);
    if (our && their) at(our, their).texts.push(m);
  }
  const all = (calls || []).filter(c => c && c.sid), bySid = new Map(all.map(c => [c.sid, c])), legs = new Map();
  for (const c of all) if (c.parent_call_sid) { if (!legs.has(c.parent_call_sid)) legs.set(c.parent_call_sid, []); legs.get(c.parent_call_sid).push(c); }
  for (const c of all) {
    if (!means('over', c.status)) continue;                       // still ringing or talking: told when it has ended
    if (c.parent_call_sid) {
      const first = bySid.get(c.parent_call_sid);
      if (!first || first.direction === 'inbound') continue;  // the leg that forwarded a call that came in: the call itself tells it
      const our = addr(c.from), their = addr(c.to);
      if (our && their) at(our, their).calls.push({ ...c, way: 'out', first: first.sid });
      continue;
    }
    const mine = legs.get(c.sid) || [];
    if (c.direction === 'inbound') { const our = addr(c.to), their = addr(c.from); if (our && their) at(our, their).calls.push({ ...c, way: 'in', legs: mine }); continue; }
    if (mine.length) continue;                                // a call placed to ring the account's own side first: its leg is the call with the other side
    const our = addr(c.from), their = addr(c.to);
    if (our && their) at(our, their).calls.push({ ...c, way: 'out' });
  }
  return map;
}
// What a call came to, in a few words.
function callWords(c) {
  if (c.way === 'in') {
    const legs = Array.isArray(c.legs) ? c.legs : [], taken = legs.filter(l => means('taken', l.status) && N(l.duration) > 0).sort((a, b) => N(b.duration) - N(a.duration))[0];
    if (legs.length) return taken ? Sx('SayCallAnswered0c9i', "Call answered, {}", lasted(taken.duration)) : Sx('SayMissedCall', "Missed call");
    return means('taken', c.status) ? Sx('SayCall351t', "Call, {}", lasted(c.duration)) : means('busy', c.status) ? Sx('SayCallTheLineWasBusy4wiz', "Call: the line was busy") : means('failed', c.status) ? Sx('SayCallFailed', "Call failed") : Sx('SayMissedCall', "Missed call");
  }
  return means('taken', c.status) ? Sx('SayCall351t', "Call, {}", lasted(c.duration)) : means('busy', c.status) ? Sx('SayCallTheirLineWasBusy776z', "Call: their line was busy") : means('silent', c.status) ? Sx('SayCallNoAnswer08xl', "Call: no answer") : means('off', c.status) ? Sx('SayCallCancelled', "Call cancelled") : Sx('SayCallFailed', "Call failed");
}
// One text as a message of its thread, and, when it did not arrive, the note that says so. `their` is the other side's
// address. `all`: a text a person sent from Mench is kept whatever it opens with.
function textOf(m, their, all = false) {
  const inbound = m.direction === 'inbound', at = when(m.date_sent) || when(m.date_created), media = N(m.num_media) || 0, body = String(m.body ?? '').replace(/\r/g, '').trim(), tel = phoneOf(their);
  if (!m.sid || (!inbound && (means('unsent', m.status) || (!all && isCode(body))))) return [];
  const how = channel(their) || (media ? Sx('SayPictureMessage', "Picture {message}") : Sx('SayText', "Text"));
  const out = [{ id: String(m.sid), at: at || undefined, side: inbound ? 'in' : 'out', files: media ? [{ of: String(m.sid) }] : [], from: inbound && tel ? { phone: tel } : null, to: !inbound && tel ? [{ phone: tel }] : [],
    text: '[' + [stamped(at), inbound ? their : Sx('SayTo4wrm', "To {}", their), how].filter(Boolean).join(' · ') + ']\n' + (body || Sx('SayNoWords4xjg', "(no words)")) + (!media ? '' : '\n' + (media === 1 ? Sx('Say1PictureOrFile8qwm', "(1 picture or file)") : Sx('SayPicturesOrFiles3e86', "({} pictures or files)", media))) }];
  if (!inbound && means('lost', m.status)) out.push({ id: m.sid + ':x', at: at || undefined, side: 'note', from: null, to: [],
    text: '[' + [stamped(at), Sx('SayTwilio', "{Twilio}"), Sx('SayNotDelivered', "Not delivered")].filter(Boolean).join(' · ') + ']\n' + (m.error_code ? Sx('SayThisDidNotReachTwilioError13mv', "This did not reach {} ({Twilio} error {}).", their, String(m.error_code).replace(/[^0-9]/g, '').slice(0, 8)) : Sx('SayThisDidNotReach8oc4', "This did not reach {}.", their)) });
  return out;
}
function callOf(c, their) {
  const at = when(c.start_time) || when(c.end_time) || when(c.date_created), tel = phoneOf(their), inbound = c.way === 'in';
  return { id: String(c.sid), at: at || undefined, side: inbound ? 'in' : 'out', from: inbound && tel ? { phone: tel } : null, to: !inbound && tel ? [{ phone: tel }] : [],
    text: '[' + [stamped(at), inbound ? their : Sx('SayTo4wrm', "To {}", their), Sx('SayCall', "Call")].filter(Boolean).join(' · ') + ']\n' + callWords(c) };
}
// What an assistant said or sent, what it noted, and what somebody said to it on a call, a turn each: { id, at, side, words, by, who, lines, how }
function saidOf(m, their) {
  const side = m.side === 'in' || m.side === 'note' ? m.side : 'out', tel = phoneOf(their), at = when(m.at);
  return { id: String(m.id), at: at || undefined, side, from: side === 'in' ? (tel ? { phone: tel } : null) : m.by || null, to: side === 'out' && tel ? [{ phone: tel }] : [], lines: m.lines,
    text: '[' + [stamped(at), side === 'in' ? their : side === 'note' ? m.who || Sx('SayTwilio', "{Twilio}") : m.who ? Sx('SayTo22du', "{} to {}", m.who, their) : Sx('SayTo4wrm', "To {}", their), m.how].filter(Boolean).join(' · ') + ']\n' + m.words };
}
// A thread as gathered, in the one shape a thread is written from. Its id is the pair; its first intent keeps the two
// addresses (private, as every value of a limited intent is), which is what an answer from Mench is sent by.
function thread(raw) {
  if (!raw || !raw.id || !raw.our || !raw.their) return null;
  const msgs = [...(raw.texts || []).flatMap(m => textOf(m, raw.their, !!raw.all)), ...(raw.calls || []).map(c => callOf(c, raw.their)), ...(raw.said || []).filter(m => m && m.id && m.words).map(m => saidOf(m, raw.their))];
  if (!msgs.length) return null;
  return { id: String(raw.id), title: raw.their, msgs, lang: 'en', stamp: stampOf(raw), fields: { Phone: raw.their, ViaNumber: raw.our }, options: {}, links: phoneOf(raw.our) ? { PhoneNumbers: [phoneOf(raw.our)] } : {} };
}
// What tells whether a thread reads as it did at the last look: its newest text or call and how that one stands.
// (not how many it holds: the stretch of time that is looked at moves on, and with it how many of them are in view)
const stampOf = raw => { const all = [...(raw.texts || []), ...(raw.calls || [])]; if (!all.length) return '';
  const t = x => when(x.date_sent) || when(x.start_time) || when(x.date_created), n = all.reduce((a, b) => (t(b) > t(a) || (t(b) === t(a) && String(b.sid) > String(a.sid)) ? b : a));
  return String(n.sid) + ':' + String(n.status || '') + ':' + all.filter(x => means('lost', x.status)).length; };

// What Twilio signs a call to Mench with. `url` is the whole address it called, as it was given to Twilio; `params` the
// names and values it posted ({ name: value } or [[name, value]]). The same value posted twice counts once.
function signature(token, url, params) {
  const by = new Map();
  for (const [k, v] of Array.isArray(params) ? params : Object.entries(params || {})) { if (!by.has(k)) by.set(k, new Set()); by.get(k).add(String(v)); }
  let data = String(url);
  for (const k of [...by.keys()].sort()) for (const v of [...by.get(k)].sort()) data += k + v;
  return crypto.createHmac('sha1', String(token)).update(Buffer.from(data, 'utf8')).digest('base64');
}
// Does a call carry the signature the Auth Token gives it? Twilio may have reached the address with or without its port.
function signed(token, url, params, given) {
  const got = Buffer.from(String(given || ''), 'utf8');
  if (!token || !got.length) return false;
  const tries = [String(url)];
  try { const u = new URL(String(url)); if (u.protocol === 'https:' && !u.port) { u.port = '443'; tries.push(u.toString().replace(u.host, u.hostname + ':443')); } } catch (e) { /* only the address as given */ }
  return tries.some(t => { const want = Buffer.from(signature(token, t, params), 'utf8'); return want.length === got.length && crypto.timingSafeEqual(want, got); });
}
// What tells Twilio what to do with a call, written safely: a value never ends the attribute or the element it is in.
const xml = v => String(v ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

/* What Twilio is told to do with a call, in its own language (TwiML): say something, hang up, listen for what the caller says, ring a phone, ask for the next thing.
   A language is said only where it is known: without one Twilio speaks and listens in English, with the voice the account chose in its Console */
const inTongue = lang => (/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(String(lang || '')) ? ' language="' + lang + '"' : '');
const say = (words, lang = '') => (String(words || '').trim() ? '<Say' + inTongue(lang) + '>' + xml(words) + '</Say>' : ''), hangup = () => '<Hangup/>', goOn = to => '<Redirect method="POST">' + xml(to) + '</Redirect>';
// says something and listens: what was heard goes to `to`, and so does it that nothing was
const listen = (to, words, lang = '') => '<Gather input="speech" action="' + xml(to) + '" method="POST" speechTimeout="auto" actionOnEmptyResult="true"' + inTongue(lang) + '>' + say(words, lang) + '</Gather>' + goOn(to);
// rings a phone and connects it; how that came out goes to `to`. `screen`: what whoever picks up hears first, at an address of its own: a mailbox presses no key, so it does not take the call
const ringing = (phone, { to, screen = '', seconds = 25 }) => '<Dial timeout="' + Math.max(5, N(seconds) || 25) + '" answerOnBridge="true" action="' + xml(to) + '" method="POST">' + (screen ? '<Number url="' + xml(screen) + '" method="POST">' + xml(phone) + '</Number>' : xml(phone)) + '</Dial>';
const key = (to, words) => '<Gather numDigits="1" timeout="7" action="' + xml(to) + '" method="POST">' + say(words) + '</Gather>' + hangup();

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, gap = 40, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, mostTexts = 20000, mostCalls = 5000 } = {}) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each account (apps/3900164.lanes.js)

  // What a member is asked for, by the handle the field was born with on Mench.
  const asks = [{ key: 'sid', born: 'TwilioAccountSID' }, { key: 'token', born: 'TwilioAuthToken', secret: true }];
  const looksRight = c => !/^AC[0-9a-fA-F]{32}$/.test(String(c.sid || '').trim()) ? Sx('SayThatDoesNotLookLikeATwilioAccountSIDItStarts8k2y', "That does not look like {a Twilio} Account SID: it starts with AC and is 34 characters long")
    : !/^[0-9a-zA-Z]{24,64}$/.test(String(c.token || '').trim()) ? Sx('SayThatDoesNotLookLikeATwilioAuthToken0j0n', "That does not look like {a Twilio} Auth Token") : '';
  // The pair is what Twilio takes on every request: nothing is exchanged for it, and it does not run out.
  const issue = async c => ({ token: String(c.sid).trim() + ':' + String(c.token).trim(), until: now() + 3650 * 86400000 });

  // What Twilio said went wrong, in its own few words and with its own number for it: about the request, never the pair.
  const saidBy = body => { let b = null; try { b = JSON.parse(body); } catch (e) { return { said: '', code: 0 }; }
    return { said: b && typeof b.message === 'string' ? b.message.replace(/\s+/g, ' ').trim().slice(0, 200) : '', code: N(b && b.code) || 0 }; };

  // A way to ask one account. `lane` names the account; `token` is its pair, "sid:token".
  function open({ lane: laneKey, token }) {
    const lane = laneFor(String(laneKey)), cut = String(token || '').indexOf(':'), sid = String(token || '').slice(0, Math.max(0, cut)), secret = String(token || '').slice(cut + 1);
    const auth = 'Basic ' + Buffer.from(sid + ':' + secret).toString('base64'), root = '/2010-04-01/Accounts/' + encodeURIComponent(sid);
    let kept = null, seen = null;                             // the account's numbers, and the last stretch of texts and calls, as read through this way of asking
    async function call(method, path, { query, form } = {}) {
      const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString() : '';
      const url = base + path + (qs ? (path.includes('?') ? '&' : '?') + qs : '');
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(url, { method, headers: { authorization: auth, accept: 'application/json', ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: form ? new URLSearchParams(Object.entries(form).filter(([, v]) => v !== undefined && v !== null)).toString() : undefined, signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // something sent that got no answer is not sent a second time: Twilio may have taken it, and a text would go out twice
        if (!res) { if (method !== 'GET' || attempt >= 3) throw new PmsError(Sx('SayTwilioDidNotAnswer', "{Twilio} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { if (!got) return null; try { return JSON.parse(got); } catch (e) { throw new PmsError(Sx('SayTwilioAnsweredWithSomethingThatIsNotJSON4htk', "{Twilio} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        if (res.status === 429) {
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(60, 2 * attempt) * 1000);
          if (attempt >= 6) throw new PmsError(Sx('SayTwilioKeptRefusingForBeingAskedTooOften', "{Twilio} kept refusing for being asked too often"), { kind: 'busy', path, status: 429 });
          continue;
        }
        if (res.status >= 500 && method === 'GET' && attempt < 3) { await sleep(900 * attempt); continue; }
        if (res.status === 401) throw new PmsError(Sx('SayTwilioDidNotAcceptThisAccountSIDAndAuthToken74ah', "{Twilio} did not accept this Account SID and Auth Token. Both are on the account's dashboard in the {Twilio} Console"), { kind: 'pair', path, status: 401 });
        const told = saidBy(got), clean = s => secret ? s.split(secret).join('…') : s;      // its own words, and never the token, should it ever repeat it
        throw new PmsError(Sx('SayTwilioAnswered0kha', "{Twilio} answered {}", res.status), { kind: res.status === 404 ? 'missing' : res.status === 403 ? 'refused' : 'error', path, status: res.status, said: clean(told.said), code: told.code });
      }
    }
    // A list, a page at a time, for as long as Twilio says there is more and `go` says to go on.
    async function* pages(path, query, key) {
      let next = '';
      for (let n = 0; n < 400; n++) {
        const r = next ? await call('GET', next) : await call('GET', path, { query });
        const rows = r && Array.isArray(r[key]) ? r[key].filter(x => x && typeof x === 'object') : [];
        next = r && typeof r.next_page_uri === 'string' && r.next_page_uri.startsWith('/') ? r.next_page_uri : '';
        yield rows;
        if (!next || !rows.length) return;
      }
    }
    const me = () => call('GET', root + '.json');
    // Every number of the account.
    async function numbers(fresh = false) {
      if (kept && !fresh) return kept;
      const all = [];
      for await (const rows of pages(root + '/IncomingPhoneNumbers.json', { PageSize: 1000 }, 'incoming_phone_numbers')) { all.push(...rows); if (all.length >= 5000) break; }
      kept = all;
      return all;
    }
    const day = ms => new Date(ms).toISOString().slice(0, 10);
    // The texts and the calls since an instant, newest first as Twilio lists them, gathered into threads. `most` caps how
    // many of each are read (a preview reads fewer); `cut` says whether there were more than that.
    async function since(ms, { texts = mostTexts, calls = mostCalls } = {}) {
      const from = Math.max(0, N(ms) || 0), M = [], C = [];
      let cut = false;
      const t = m => when(m.date_sent) || when(m.date_created), s = c => when(c.start_time) || when(c.date_created);
      list: for await (const rows of pages(root + '/Messages.json', { 'DateSent>': day(from), PageSize: 1000 }, 'messages')) {
        for (const m of rows) { if (t(m) && t(m) < from) break list; M.push(m); if (M.length >= texts) { cut = true; break list; } }
      }
      list: for await (const rows of pages(root + '/Calls.json', { 'StartTime>': day(from), PageSize: 1000 }, 'calls')) {
        for (const c of rows) { if (s(c) && s(c) < from - 4 * 3600000) break list; C.push(c); if (C.length >= calls) { cut = true; break list; } }      // (a call that started a little before is read too, so a leg is not without the call that began it)
      }
      const began = new Set(C.filter(k => k.parent_call_sid && (!s(k) || s(k) >= from)).map(k => k.parent_call_sid));
      const threads = gather(M, C.filter(c => !s(c) || s(c) >= from || began.has(c.sid)));
      seen = { from, threads, cut, at: now() };
      return seen;
    }
    // One thread as last gathered, or read for itself: the stretch since `ms`.
    async function threadOf(id, ms) {
      if (seen && seen.threads.has(String(id)) && now() - seen.at < 300000) return seen.threads.get(String(id));
      return (await since(ms)).threads.get(String(id)) || null;
    }
    // Send a text from one of the account's numbers. Answers what Twilio now holds of it.
    const send = ({ from, to, body, callback }) => call('POST', root + '/Messages.json', { form: { To: to, From: from, Body: body, StatusCallback: callback || undefined } });
    const message = id => call('GET', root + '/Messages/' + encodeURIComponent(id) + '.json');
    // Where the pictures and files of one text lie. Twilio hands each to whoever shows the pair, and sends on from there to where its bytes are, which is asked without it
    const media = async id => { const r = await call('GET', root + '/Messages/' + encodeURIComponent(id) + '/Media.json'); return (r && Array.isArray(r.media_list) ? r.media_list : []).filter(x => x && typeof x.uri === 'string' && x.uri.startsWith(root)).map(x => ({ url: base + x.uri.replace(/\.json$/, ''), headers: { authorization: auth } })); };
    // Ring one phone, and when it answers connect it to another, which is shown the account's number. `first` is rung first.
    const ring = ({ from, first, then, callback }) => call('POST', root + '/Calls.json', { form: { To: first, From: from, Twiml: '<Response><Dial callerId="' + xml(from) + '" answerOnBridge="true" timeout="30">' + xml(then) + '</Dial></Response>', StatusCallback: callback || undefined } });
    const callBy = id => call('GET', root + '/Calls/' + encodeURIComponent(id) + '.json');
    const legsOf = async id => { const r = await call('GET', root + '/Calls.json', { query: { ParentCallSid: id, PageSize: 50 } }); return r && Array.isArray(r.calls) ? r.calls : []; };
    // One number as Twilio holds it now, and a change of where it answers: only what is given is sent.
    const numberBy = id => call('GET', root + '/IncomingPhoneNumbers/' + encodeURIComponent(id) + '.json');
    const route = (id, what) => { kept = null; return call('POST', root + '/IncomingPhoneNumbers/' + encodeURIComponent(id) + '.json', { form: what }); };
    return { me, numbers, since, threadOf, send, message, media, ring, callBy, legsOf, numberBy, route, sid, secret: () => secret, spent: () => ({ requests: lane.made, limited: lane.limited }) };
  }

  // Which account the pair opens: its SID is its id, and it is called what Twilio calls it.
  async function account(client) {
    const a = await client.me();
    if (!a || !a.sid) throw new PmsError(Sx('SayTwilioDidNotSayWhichAccountThisIs', "{Twilio} did not say which account this is"), { kind: 'error' });
    if (a.status && a.status !== 'active') throw new PmsError(Sx('SayThisTwilioAccountIsNotActive01se', "This {Twilio} account is not active ({})", String(a.status).slice(0, 20)), { kind: 'refused' });
    return { id: String(a.sid), name: text(a.friendly_name) || String(a.sid), raw: { type: text(a.type) || '' } };
  }
  const sinceOf = ctx => N(ctx && ctx.since) || now() - 86400000;
  // Every thread with a text or a call since the day the member chose. One Mench holds as it reads now is not written again.
  async function* allThreads(c, ctx) {
    const got = await c.since(sinceOf(ctx));
    let page = [];
    for (const raw of got.threads.values()) {
      const stamp = stampOf(raw);
      page.push(ctx && ctx.known && stamp && await ctx.known('PMSTexts', raw.id, stamp) === 'same' ? { id: raw.id, unchanged: true } : raw);
      if (page.length >= 50) { yield page; page = []; }
    }
    if (page.length) yield page;
  }
  const kinds = [
    { born: 'PhoneNumbers', read: async c => { const all = await c.numbers(true); return { total: all.length, exact: true, sample: all.slice(0, 20), weigh: all.slice(0, 20) }; }, pull: async function* (c) { yield await c.numbers(true); }, shape: number },
    // a preview: how many threads the chosen stretch holds (at least that many, when it holds more than is read for a preview), and a few of them to weigh
    { born: 'PMSTexts', read: async (c, ctx) => { const got = await c.since(sinceOf(ctx), { texts: 3000, calls: 1000 }), all = [...got.threads.values()].filter(raw => thread(raw)); return { total: all.length, exact: !got.cut, sample: all.slice(0, 5), weigh: all.slice(0, 20) }; },
      pull: allThreads, shape: raw => raw && raw.unchanged ? { id: String(raw.id), unchanged: true } : thread(raw) }];
  // One thread read on its own, when a new text or call is seen in it.
  const files = async (c, all) => { const out = []; for (const f of all || []) if (f && f.of) out.push(...await c.media(f.of)); return out; };      // where the files of texts can be fetched
  const one = { PMSTexts: async (c, ctx, id) => c.threadOf(id, Math.max(sinceOf(ctx), now() - 2 * 86400000)) };
  // What is new: the threads with a text or a call since a second. Asked once a minute for an account that is live.
  const poll = { every: 60000, changed: async (c, second) => [...(await c.since(N(second) * 1000, { texts: 2000, calls: 1000 })).threads.values()].filter(raw => thread(raw)).map(raw => ({ id: raw.id, stamp: stampOf(raw) })) };

  // what read and write means here: a number may be switched over to Mench and back; a text may be sent and a call placed
  const sends = { PhoneNumbers: true, PMSTexts: true };
  // how often a kind is read whole, in minutes: the texts and calls once a day, since the look every minute is what keeps them current
  const pace = { PMSTexts: 1440 };
  return { born: 'twilio', does: ['texts'], get who() { return Sx('SayTwilio', "{Twilio}"); }, asks, looksRight, issue, keyed: true, back: [1, 7, 30], lines: 'twilio', sends, pace, open, account, kinds, one, poll, files,
    get steps() { return [Sx('SayStayOnTheAccountsFirstPageAtAccountInfo0kbh', "Stay on the account's first page, at Account Info"), Sx('SayCopyTheAccountSIDAndTheAuthTokenConnectingCh4kjw', "Copy the Account SID and the Auth Token. Connecting changes nothing at {Twilio}.")]; },
    get where() { return Sx('SayInTheTwilioConsoleOnTheAccountsDashboardUnde3jqc', "In the {Twilio} Console, on the account's dashboard under Account Info: copy the Account SID and the Auth Token. Connecting changes nothing at {Twilio}. Give {Texts & Calls} read and write to answer from {Messages}, and {Phone Numbers} read and write to switch a number over to {Mench}, which you then do number by number."); } };      // read when it is shown, so it follows Mench
};
module.exports.number = number;
module.exports.gather = gather;
module.exports.thread = thread;
module.exports.stampOf = stampOf;
module.exports.signature = signature;
module.exports.signed = signed;
module.exports.phoneOf = phoneOf;
module.exports.addr = addr;
module.exports.hostOf = hostOf;
module.exports.stamped = stamped;
module.exports.callWords = callWords;
module.exports.textOf = textOf;
module.exports.callOf = callOf;
module.exports.xml = xml;
Object.assign(module.exports, { say, hangup, goOn, listen, ring: ringing, key });      // what Twilio is told to do with a call
module.exports.CODE = CODE;
Object.assign(module.exports, { means, whyLost });      // what Twilio says of a call or a text, and why one did not arrive
