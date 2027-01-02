// App 3541686 on mench.com: Messages (@Messages). Messaging apps: what is said through the numbers of a connected Twilio or
// WhatsApp account, from Mench's side. apps/42935.js and apps/20382.js know how each service is asked; apps/3900164.js keeps the
// connection and writes what it is handed; this file is everything in between, and has no table of its own.
//
//   sending           a member answers a thread from Messages: a text through the number the thread runs through, or
//                     a WhatsApp message. Only a person signed in on the site sends; never an API key, never a schedule.
//                     What was sent is written at once as that member's own intent of the thread, and the thread says
//                     so when its service did not deliver it
//   a new text        to a phone number, through one of a Twilio account's numbers: its thread starts, or goes on
//   a call            Twilio rings the member's own phone first, then the other side, who is shown the number the thread
//                     runs through and never the member's. The call is a line of the thread once it has ended
//   answered on Mench a number is answered here only once its member switches it over (@AnsweredOnMench): then its service
//                     calls Mench the moment a text, a call or a chat message arrives, and it is written at once.
//                     Before that nothing at the service is changed: connecting, previewing and importing only read.
//                     Switching a number over says where it answered until then and has to be confirmed; for Twilio
//                     that address is kept, a private value, and put back when the number is switched back. What is kept of a
//                     number, each thing by itself: apps/3541686.lines.js
//   its calls         a call to a Twilio number answered on Mench is passed on to the phone its member gave, which
//                     sees who is calling; when nobody answers, the number's assistant does, and where it has none the caller is
//                     told to send a text. With an assistant, whoever picks up presses a key first: a mailbox does not
//   the calls to Mench each connection has an address of its own, made of a long random word that is kept as a private value on the
//                     connection and found by a blind index. A call to it is believed only when it is signed: by Twilio
//                     with the account's Auth Token, by Meta with the app's secret. Anything else is refused
//   the assistant     what answers a number by itself, where its member switched that on (@PMSAssistant): Genie AI, or one of
//                     their own agents. It is a file of its own: apps/3541686.assistant.js
//   who is on Mench   looked up when it is asked, for a number that wrote or called in itself, and kept nowhere: a
//                     connection never learns who is behind a number it only wrote to
//   who may           its member switches numbers over and sets the assistant. Whoever reads a thread in Messages (its
//                     member, and the members of the company it imports for) answers it
//   what it may       said by its member for each kind, as for every connection (apps/3900164.js): none, read, or read and write.
//                     Read and write for its phone numbers is what lets a number be switched over; for its texts and
//                     calls, or its chats, what lets anything be sent, by a person or by the assistant. A kind at none
//                     is not written however it arrives. Giving a number back is always allowed
'use strict';
const mench = require('../interactions'), spaces = require('../spaces'), { through, noKey } = require('../rights'), WRITES = 'MayAnswerGuests';
const often = require('../often');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const T = require('./42935');
const W = require('./20382');
const { PmsError } = require('./43017');
const Assistant = require('./3541686.assistant');              // what answers a number by itself
const { hush } = require('./3541686'), Lines = require('./3541686.lines'), together = require('../together');      // what is kept of each number
const { blanks } = require('./3541686.replies');               // the blanks a saved reply left in what is to be sent
const N = Number;
const { MENTION, INTENT, PHONE: MEMBER_PHONE } = require('../ids');                 // (MEMBER_PHONE: the field a member's own number is kept under: what they sign in with)
const LIST = 'pmslines';
const RINGS = require('../numbers')({ seconds: 'SecondsACallRings' });
const TWIML = body => ({ status: 200, type: 'text/xml; charset=utf-8', body: '<?xml version="1.0" encoding="UTF-8"?><Response>' + body + '</Response>' });
const realPhone = p => /^\+[1-9]\d{6,14}$/.test(String(p || '')) && !/^\+?(\d)\1+$/.test(p) && !/^\+?1?(0{7,}|1234567890|5555555555)$/.test(p);
const tidy = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);

/** Whom of these some words name: an @ and then their whole name, as the box for teammates writes it, with no letter before the @ or after the name. Where two names begin alike the longer is meant.
    In the order they are named, each once. Pure (the page says the same: tmoHits, apps/3541686.page.teamonly.js) @param {{ name: string }[]} staff @param {string} text */
function namedIn(staff, text) {
  const low = String(text || '').toLowerCase(), all = [], letter = /[\p{L}\p{N}]/u;
  for (const x of staff || []) { const n = String((x && x.name) || '').trim().toLowerCase(); if (n) for (let i = low.indexOf('@' + n); i >= 0; i = low.indexOf('@' + n, i + 1)) if (!/[\p{L}\p{N}_.@]/u.test(low[i - 1] || '') && !letter.test(low[i + 1 + n.length] || '')) all.push({ x, i, n: n.length }); }
  return [...new Set(all.filter(h => !all.some(o => o.i === h.i && o.n > h.n)).sort((a, b) => a.i - b.i).map(h => h.x))];
}
const HOUR = require('../numbers')({ genie: 'GenieAnswersAnHour', genieEach: 'GenieAnswersToOneGuestAnHour', sent: 'GuestMessagesAnHour', rung: 'CallsAnHour', switched: 'ChangesOfAnAssistantAnHour' });
module.exports = ({ q, pool, pub, sitekey, keys, findMember = async () => null, pms, inbox, ai, reach = { textHeld: async () => false, textStop: async () => {}, textSaid: async () => {}, textFate: async () => '' }, ofList = async () => {}, admins = new Set(), log = () => {}, now = Date.now, moved = () => {}, hookBase = '', wait = 4000, pace = 1, later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, cancel = t => clearTimeout(t), sleep = ms => new Promise(r => { const t = setTimeout(() => r(null), ms); if (t.unref) t.unref(); }), tell = async () => 0, homes = () => ({}), sentFrom = async () => 0, store = Lines({ q, pms, write: work => together(pool, work) }) }) => {
  const { Say, Refuse } = pub;
  const engine = pms.engine;
  const sent = often(Infinity, { now, of: { type: INTENT, app: 'Messages', anew: false } }), rung = often(Infinity, { now }), switched = often(Infinity, { now });      // what one member sent, rang and switched this hour
  const said = e => new Say(e.message + (e.said ? ': ' + e.said : ''));
  const person = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Refuse(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThisItCannot0m3c', "Only a person signed in on the {site} does this: it cannot be done through an API key")); };
  const base = () => String(hookBase).replace(/\/+$/, '');
  const hookAt = (token, part = '') => base() + '/api/msg/hook/' + token + (part ? '/' + part : '');
  const isOurs = url => { try { const u = new URL(String(url || '')); return u.origin === new URL(base()).origin && u.pathname.startsWith('/api/msg/hook/'); } catch (e) { return false; } };

  /* ---------- what is kept of the numbers that are answered here (3541686.lines.js) ---------- */
  // { t: the word its address is made of, v: the word Meta is to repeat when it checks the address,
  //   n: { '+16045551234': { sms, smsWas, voice, voiceTo, voiceWas, wa, waWas, ai, agent (the id of the agent that answers), space (the one it answers for) } } }
  const keptOf = store.of, keep = store.keep;
  async function ensure(own, by, connId) {
    const had = await keptOf(connId);
    if (had) return had;
    const st = { t: crypto.randomBytes(24).toString('hex'), v: crypto.randomBytes(16).toString('hex'), n: {} };
    await keep(own, by, connId, st);
    return st;
  }
  const lineOf = (st, number) => (st && st.n && st.n[number]) || {};
  // Is the token's own app plainly not among the apps Meta calls for the account? Only when Meta names them and it is not there.
  const unsubscribed = (app, apps) => !apps.length || (!!app.id && apps.every(a => a.id) && !apps.some(a => a.id === app.id));
  // (a conversation a PMS brought in is answered too, through that PMS: its adapter's `answers`, driver 'pms')
  const answersOf = conn => (conn && conn.pms && conn.pms.adapter && conn.pms.adapter.answers) || null;
  const driverOf = conn => (conn && conn.pms && conn.pms.adapter && conn.pms.adapter.lines) || (answersOf(conn) ? 'pms' : '');
  const wiredOf = conn => (conn && conn.pms && conn.pms.adapter && conn.pms.adapter.lines) || '';      // a phone or chat service alone: what has numbers to switch over and calls Mench
  const threadKind = (driver, conn) => driver === 'twilio' ? 'PMSTexts' : driver === 'whatsapp' ? 'PMSWhatsApp' : driver === 'pms' ? answersOf(conn).born : '';
  // What a connection's member said it may do with a kind, and what that kind is called on Mench.
  const reads = p => p === 'read' || p === 'write';
  const called = async born => { const id = (await engine.ids()).kind.get(born), [u] = id ? await mench.entities(q, { id }, 'name, handle') : []; return (u && (u.name || u.handle)) || born; };
  const maySend = async (connId, born) => { if ((await pms.permOf(connId, born)) !== 'write') throw new Say(Sx('SayThisConnectionReadsAndDoesNotSendInConnector9ytj', "This {connection} reads and does not send. In {Connectors}, give it {Read and write} for {} first", await called(born))); };
  const ask = async work => { try { return await work(); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; } };

  /* ---------- finding a thread again ---------- */
  // The first intent of the thread a connection keeps a record as: { id, tag }, or null. By the same blind index the import finds it by.
  async function headOf(r, born, recordId) {
    const at = await engine.ids(), kindId = at.kind.get(born), account = await pms.accountOf(r.conn.id);
    if (!kindId || !account) return null;
    const blind = sitekey.blind(await keys(), kindId, r.conn.pms.id + ':' + account + ':' + recordId);
    const [p] = await mench.links(q, { with: { p: 'intent_in' }, entity_in: kindId, entity_type: MENTION, value: blind, entity_creator: r.conn.id, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME }, 'p.id, p.hashtag', 'l.id DESC', 1);
    return p ? { id: N(p.id), tag: p.hashtag } : null;
  }
  // What the first intent of a thread keeps: the other side's address, the number it runs through, and their WhatsApp id.
  async function wiresOf(f) {
    const at = await engine.ids(), text = await inbox.opened(f.intent), cut = text.indexOf('\n\n'), head = cut < 0 ? text : text.slice(0, cut), out = { their: '', our: '', wa: '', conv: '' };
    const keyOf = new Map([[String(at.field.get('Phone') || 0), 'their'], [String(at.field.get('ViaNumber') || 0), 'our'], [String(at.field.get('WhatsAppUser') || 0), 'wa'], [String(at.field.get('ConversationID') || 0), 'conv']]);
    for (const line of head.split('\n')) { const m = /^@(\d+) (.+)$/.exec(line.trim()); if (m && keyOf.has(m[1])) out[keyOf.get(m[1])] = m[2].replace(/\u2060/g, '').trim(); }
    return out;
  }
  // A thread this member reads, with its connection and what it runs through. Refused for anyone else.
  async function threadFor(me, tag) {
    const f = await inbox.found(me, String(tag || '').replace(/^#/, ''));
    if (!f || !f.source) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const r = await pms.reach(f.source.id), driver = r ? driverOf(r.conn) : '';
    if (!r || !driver || f.row.kind !== threadKind(driver, r.conn)) throw new Say(Sx('SayThisConversationCannotBeAnsweredFromMench8eov', "This {conversation} cannot be answered from {Mench}"));
    return { f, r, driver, wires: await wiresOf(f) };
  }
  // What the messages of a thread say of themselves, oldest first ({ way, via }, the last 400), and who it is with: the
  // entity its newest message from the other side was written as, when that is not the connection itself.
  async function saidIn(t) {
    const conns = [t.f.source.id, ...t.f.source.kin], rows = await engine.threadRows(q, conns, t.f.row.intent, t.f.source.id), ids = rows.filter(x => x.blind).slice(-400).map(x => x.id), said = [];
    let guest = 0;
    const W = ids.length && inbox.went ? await inbox.went(ids) : new Map();                 // which way each went, where a link says it (apps/3900164.went.js)
    if (ids.length) for (const p of await mench.intents(q, { id: ids, body: mench.SOME }, 'id, hashtag, entity_creator AS creator, body', 'id')) {
      const m = inbox.read(await inbox.opened(p)), w = W.get(N(p.id)); if (w) m.way = w.way; said.push({ way: m.way, via: m.via });
      if (m.way === 'in' && !conns.includes(N(p.creator))) guest = N(p.creator);
    }
    return { said, guest };
  }
  // Does a member of Mench sign in with this number? Looked up when asked, for a number that wrote in itself. { id, handle, name, cover } or null.
  async function memberBy(phone) {
    if (!realPhone(phone)) return null;
    let id = 0; try { id = N(await findMember(MEMBER_PHONE, phone)) || 0; } catch (e) { id = 0; }
    if (!id) return null;
    const [u] = await mench.entities(q, { id }, `handle, name, coalesce(cover, '') AS cover`);
    return u ? { id, handle: u.handle, name: u.name || u.handle, cover: u.cover } : null;
  }

  /* ---------- writing what was said ---------- */
  // One text or call of a Twilio thread, written, or what its assistant said (`said`). `by`: the member who sent it from Mench, when one did.
  async function writeTwilio(connId, our, their, { texts = [], calls = [], said = [] }, by = 0) {
    const rec = T.thread({ id: our + '|' + their, our, their, texts, calls, said, all: true });
    if (!rec) return null;
    if (by) for (const m of rec.msgs) if (m.side === 'out') m.from = { entity: by };
    return pms.take(connId, 'PMSTexts', [rec]);
  }
  const writeChat = (connId, raw) => { const rec = W.chat(raw); return rec ? pms.take(connId, 'PMSWhatsApp', [rec]) : null; };
  // A text goes out, and its service says at an address of ours what became of it (fateAt)
  const textOut = async (client, connId, { from, to, body }) => client.send({ from, to, body, callback: await fateAt(connId).catch(() => '') });
  /* What became of a text, once its service says so. `of`: what it was, as its address says (fateAt): a sign-in code (`code`), or one of a sending to a list (`list`), to this member (`to`). One that did not arrive is said so in its
     conversation, and nothing is shown there of a code */
  async function became(connId, { sid, from, to, status, code }, of) {
    const how = await reach.textFate(connId, { sid, to, status, code, signin: !!of.code }); if (!how || of.code) return;
    if (of.list) await ofList({ list: N(of.list), to: N(of.to), how, code });
    if (how === 'lost') { const m = await (await pms.clientFor(connId)).message(sid); if (m) { await writeTwilio(connId, from, to, { texts: [m] }); moved(); } }
  }

  /* ---------- a member sends ---------- */
  // Who writes to, or calls, whoever is at the other end of a connection: whoever made it or runs a space it is shared with, and whoever is in one and was given the key action @MayAnswerGuests (rights.js). Anybody else who reads the conversation reads it
  const writes = async (me, conn) => through(me, WRITES, conn, await spaces.of(me)), mustWrite = async (me, conn) => { if (!(await writes(me, conn))) throw new (pub.Refuse || Say)(noKey()); };
  // body: { thread, text } to answer a thread; or { connection, from, to, text } for a new text through a Twilio number.
  async function send(site, me, body) {
    person(me);
    const text = tidy(body.text, 5000);
    if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const left = blanks(text); if (left.length) throw new Say(Sx('SayFillInFirstOrTakeItOutNothingIsSentWithABlan4fya', "Fill in {} first, or take it out: nothing is sent with a blank in it", left.map(b => '{{' + b + '}}').join(', ')));      // (what a saved reply could not fill in, apps/3541686.replies.js)
    if (!sent(me.id, HOUR.sent)) throw new Say(Sx('SayThatIsALotOfMessagesInOneHourTryAgainALittle403v', "That is a lot of {messages} in one hour. Try again a little later"));
    let r, driver, our, their, wa = '', name = '';
    let t = null;
    if (body.thread) { t = await threadFor(me, body.thread); r = t.r; driver = t.driver; our = t.wires.our; their = t.wires.their; wa = t.wires.wa; }
    else {
      const want = String(body.connection || '').replace(/^@/, '').toLowerCase(), src = (await pms.readable(me)).find(s => s.handle.toLowerCase() === want);
      r = src ? await pms.reach(src.id) : null; driver = r ? driverOf(r.conn) : '';
      if (!r || driver !== 'twilio') throw new Say(Sx('SayChooseOneOfYourPhoneConnectionsToSendThrough', "Choose one of your phone {connections} to send through"));
      our = T.addr(body.from); their = sitekey.phone(String(body.to || ''));
      if (!realPhone(their)) throw new Say(Sx('SayEnterTheNumberToWriteToWithItsCountryCodeSuc1w09', "Enter the number to write to with its country code, such as +1 604 555 0123"));
    }
    await mustWrite(me, r.conn); await maySend(r.conn.id, threadKind(driver, r.conn));
    const who = (await mench.entities(q, { id: me.id }, 'name, handle'))[0] || {}, client = await ask(() => pms.clientFor(r.conn.id));
    // A conversation a PMS brought in: sent through that PMS, the way the guest last wrote unless another is chosen, and
    // written here at once as the member's own intent. The PMS's own word of it, when it comes, finds the message written.
    if (driver === 'pms') {
      const A = answersOf(r.conn), app = r.conn.pms.name || Sx('SayThePMS8frg', "The {PMS}");
      if (text.length > A.most) throw new Say(Sx('SayAnAnswerIsCharactersAtMost4bva', "An answer is {} characters at most", A.most.toLocaleString('en-US')));
      if (t.f.row.gone) throw new Say(Sx('SayNoLongerHasThisConversationSoItCantBeAnswere2mvi', "{} no longer has this {conversation}, so it can't be answered from here", app));
      if (!t.wires.conv) throw new Say(Sx('SayThisConversationWasBroughtInBeforeItCouldBeA2quy', "This {conversation} was brought in before it could be answered from here. It can be once its {connection} has read it again"));
      const was = await saidIn(t), ways = A.ways(was.said), way = (body.way && ways.find(w => w.key === String(body.way))) || ways[0];
      const got = await ask(() => A.send(client, t.wires.conv, { text, way }));
      if (!got || !got.id) throw new Say(Sx('SayDidNotSayItTookTheMessage4kt5', "{} did not say it took the {message}", app));
      await pms.take(r.conn.id, A.born, [A.said(t.wires.conv, got, { text, who: who.name || who.handle || '', entity: me.id, to: was.guest })]);
      if (body.reply) await sentFrom(site, me, t, body.reply).catch(e => log('[msg] an answer does not say which saved reply it was sent from: ' + String(e && e.message).slice(0, 160)));      // (it went: what is said of it besides never takes it back)
      log('[msg] member ' + me.id + ' answered a conversation through connection ' + r.conn.id + ' (' + way.key + ')');
      moved();
      return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: 'sent', via: way.name };
    }
    if (driver === 'twilio') {
      if (text.length > 1600) throw new Say(Sx('SayATextIs1600CharactersAtMost2li7', "A text is 1,600 characters at most"));
      const mine = (await ask(() => client.numbers())).find(n => T.addr(n.phone_number) === our);
      if (!mine) throw new Say(Sx('SayThatNumberIsNotOneOfThisAccounts1ic3', "That number ({}) is not one of this account's", our || '–'));
      if (!their || their === our) throw new Say(Sx('SayThisConversationHasNoNumberToWriteTo', "This {conversation} has no number to write to"));
      if (await heldBack(r.conn.id, our, their)) throw new Say(Sx('SayAnsweredSTOPSoNoTextMayGoThereTheySendSTARTT4804', "{} answered STOP, so no text may go there. They send START to get texts again", their));
      const m = await ask(() => textOut(client, r.conn.id, { from: our, to: their, body: text }).catch(e => { if (N(e && e.code) === 21610) reach.textStop(r.conn.id, their).catch(() => {}); throw e; }));
      if (!m || !m.sid) throw new Say(Sx('SayTwilioDidNotSayItTookTheText', "{Twilio} did not say it took the text"));
      await reach.textStop(r.conn.id, their, false).catch(() => {});      // it went: a STOP noted before is over
      await writeTwilio(r.conn.id, our, their, { texts: [{ ...m, direction: 'outbound-api', from: our, to: their, body: text, date_sent: m.date_sent || new Date(now()).toUTCString(), status: T.means('lost', m.status) ? m.status : 'sent' }] }, me.id);
      log('[msg] member ' + me.id + ' sent a text through connection ' + r.conn.id);
      const head = await headOf(r, 'PMSTexts', our + '|' + their);
      moved();
      return { ok: true, thread: head ? head.tag : String(body.thread || '').replace(/^#/, ''), state: String(m.status || 'sent') };
    }
    // WhatsApp: plain words, to someone who wrote in the last day. WhatsApp says so itself when it is later than that
    if (text.length > 4000) throw new Say(Sx('SayAWhatsAppMessageIs4000CharactersAtMost3tzt', "{A WhatsApp} {message} is 4,000 characters at most"));
    const num = (await ask(() => client.numbers())).map(W.number).filter(Boolean).find(n => n.id === our);
    if (!num) throw new Say(Sx('SayThatNumberIsNotOneOfThisAccounts1ic3', "That number ({}) is not one of this account's", our || '–'));
    if (!their && !wa) throw new Say(Sx('SayThisConversationHasNobodyToWriteTo', "This {conversation} has nobody to write to"));
    const got = await ask(() => client.send({ from: num.at.id, to: their, wa, body: text }));
    await writeChat(r.conn.id, { id: num.at.id + ':' + (W.phoneOf(their) || wa), our, their, wa, name, msgs: [{ id: got.id, at: now(), side: 'out', words: text, by: { entity: me.id }, who: who.name || who.handle || '' }] });
    log('[msg] member ' + me.id + ' sent a WhatsApp message through connection ' + r.conn.id);
    moved();
    return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: 'sent' };
  }

  /* What somebody writes for their teammates alone in a conversation a PMS brought in. It stands between the messages as a note of the team's does, in their name and for whoever reads the conversation,
     and goes to no service: the guest never gets it. It is written as the thread's own messages are, so it is told wherever the conversation is. Whoever reads the conversation writes one: it answers nobody,
     so it asks for no right to answer guests, and the connection need not send. Whom of the team of its connection the words name, an @ and then their whole name, it references, and the first of them is given the
     conversation, which waits again. body: { thread, text }. { ok, thread, state: 'kept', given: their name } */
  async function teamOnly(site, me, body) {
    person(me);
    const text = tidy(body.text, 5000); if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    if (!sent(me.id, HOUR.sent)) throw new Say(Sx('SayThatIsALotOfMessagesInOneHourTryAgainALittle403v', "That is a lot of {messages} in one hour. Try again a little later"));
    const t = await threadFor(me, body.thread), A = t.driver === 'pms' ? answersOf(t.r.conn) : null, tag = String(body.thread).replace(/^#/, '');
    if (!A) throw new Say(Sx('SayOnlyAConversationAPMSBroughtInTakesWhatIsNot774e', "Only {a conversation} {a PMS} brought in takes what is not for the {guest}"));
    if (text.length > A.most) throw new Say(Sx('SayAnAnswerIsCharactersAtMost4bva', "An answer is {} characters at most", A.most.toLocaleString('en-US')));
    if (!t.wires.conv) throw new Say(Sx('SayThisConversationWasBroughtInBeforeItCouldBeA2quy', "This {conversation} was brought in before it could be answered from here. It can be once its {connection} has read it again"));
    // whom it names: those of the team of its connection, as Assign to offers them, in the order they are named
    const to = text.includes('@') ? namedIn((await inbox.staffOf(me, t.f.source, 15000)) || [], text).slice(0, 8) : [];
    const who = (await mench.entities(q, { id: me.id }, 'name, handle'))[0] || {}, name = who.name || who.handle || '';
    // the record of that one line, as the import reads a conversation, and as a note: what its service would say of a message of ours, with the words that say whom it is for in the place of how it went
    const rec = A.said(t.wires.conv, { id: 'mench:' + crypto.randomUUID(), at: new Date(now()).toISOString(), way: { key: '' } }, { text, who: name, entity: me.id, to: 0 });
    const [line = '', ...words] = String((rec.msgs[0] || {}).text || '').split('\n'), at = ((/^\[([^\]\n·]+)/.exec(line) || [])[1] || '').trim();
    if (!words.join('').trim()) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    rec.msgs = rec.msgs.slice(0, 1).map(m => ({ ...m, side: 'note', way: '', from: { entity: me.id }, to: [], lines: to.map(x => '@' + N(x.id)), text: '[' + [at, name, Sx('SayNotForTheGuest', "Not for the {guest}")].filter(Boolean).join(' · ') + ']\n' + words.join('\n') }));
    await pms.take(t.r.conn.id, A.born, [rec]);
    log('[msg] member ' + me.id + ' wrote what is not for the guest in a conversation of connection ' + t.r.conn.id + (to.length ? ', and gave it to one of them' : ''));
    if (to.length) { await inbox.act(site, me, { thread: tag, do: 'assign', to: to[0].handle }); await inbox.act(site, me, { thread: tag, do: 'unread' }); }
    moved();
    return { ok: true, thread: tag, state: 'kept', given: to.length ? to[0].name : undefined };
  }

  /* An answer Genie AI wrote to a guest's message, sent by itself (apps/7704294.js). Only for a conversation a PMS brought
     in, only where whoever runs its space switched that on there, and only while the guest's message is still the newest
     of the thread: Genie AI checks all three before it calls this. It is sent as a person's answer is, through the PMS and
     the way the guest last wrote, with the connection given Read and write, and written at once as an intent of the thread by
     the model that wrote it. `me`: the member whose connection it is. { ok, state, via } or { ok: false, why } */
  const auto = often(Infinity, { now });
  async function genieSend(me, tag, { text, by, who }) {
    const words = tidy(text, 5000);
    if (!me || !me.id || !words || !by) return { ok: false, why: Sx('SayNothingToSend1f6x', "nothing to send") };
    let t; try { t = await threadFor(me, tag); } catch (e) { if (e instanceof Say) return { ok: false, why: e.message }; throw e; }
    if (t.driver !== 'pms') return { ok: false, why: Sx('SayNotAConversationAPMSBroughtIn3y0n', "not {a conversation} {a PMS} brought in") };
    const A = answersOf(t.r.conn);
    if ((await pms.permOf(t.r.conn.id, A.born)) !== 'write') return { ok: false, why: Sx('SayItsConnectionReadsAndDoesNotSend1aj8', "its {connection} reads and does not send") };
    if (words.length > A.most || !t.wires.conv) return { ok: false, why: !t.wires.conv ? Sx('SayItWasBroughtInBeforeItCouldBeAnsweredFromHer2qif', "it was brought in before it could be answered from here") : Sx('SayTheAnswerIsTooLong82gz', "the answer is too long") };
    if (!auto(t.r.conn.id, HOUR.genie) || !auto('thread:' + t.f.row.intent, HOUR.genieEach)) return { ok: false, why: Sx('SayGenieAIHasAnsweredThisOftenInTheLastHourTheR7o54', "{Genie AI} has answered this often in the last hour: the rest is left to a person") };
    const was = await saidIn(t);
    if (!was.said.length || was.said[was.said.length - 1].way !== 'in') return { ok: false, why: Sx('SayItWasAnsweredSince0x5x', "it was answered since") };
    const way = A.ways(was.said)[0];
    let got; try { got = await pms.clientFor(t.r.conn.id).then(client => A.send(client, t.wires.conv, { text: words, way })); } catch (e) { if (e instanceof PmsError || e instanceof Say) return { ok: false, why: e.message }; throw e; }
    if (!got || !got.id) return { ok: false, why: Sx('SayThePMSDidNotSayItTookTheMessage51z1', "the {PMS} did not say it took the {message}") };
    await pms.take(t.r.conn.id, A.born, [A.said(t.wires.conv, got, { text: words, who: who || '', entity: by, to: was.guest })]);
    log('[msg] Genie AI answered a conversation through connection ' + t.r.conn.id + ' (' + way.key + ')');
    moved();
    return { ok: true, state: 'sent', via: way.name };
  }

  // A call (Twilio): the member's own phone rings first, then the other side. body: { thread, my: the member's own number }.
  async function call(site, me, body) {
    person(me);
    const t = await threadFor(me, body.thread), my = sitekey.phone(String(body.my || ''));
    if (t.driver !== 'twilio') throw new Say(Sx('SayCallsGoThroughAPhoneConnectionThisConversati2n67', "Calls go through a phone {connection}: this {conversation} is not one"));
    const { our, their } = t.wires, to = T.phoneOf(their);
    if (!to) throw new Say(Sx('SayThisConversationHasNoNumberToCall', "This {conversation} has no number to call"));
    if (!realPhone(my) || my === to || my === our) throw new Say(Sx('SayEnterYourOwnPhoneNumberWithItsCountryCodeItR42sr', "Enter your own phone number with its country code: it rings first, then theirs"));
    await mustWrite(me, t.r.conn); await maySend(t.r.conn.id, 'PMSTexts');
    if (!rung(me.id, HOUR.rung)) throw new Say(Sx('SayThatIsALotOfCallsInOneHourTryAgainALittleLat783x', "That is a lot of calls in one hour. Try again a little later"));
    const client = await ask(() => pms.clientFor(t.r.conn.id)), mine = (await ask(() => client.numbers())).find(n => T.addr(n.phone_number) === our);
    if (!mine) throw new Say(Sx('SayThatNumberIsNotOneOfThisAccounts1ic3', "That number ({}) is not one of this account's", our || '–'));
    const c = await ask(() => client.ring({ from: our, first: my, then: to }));
    if (!c || !c.sid) throw new Say(Sx('SayTwilioDidNotSayItPlacedTheCall', "{Twilio} did not say it placed the call"));
    // told in the thread when it has ended: the leg that rang the other side is the call, written in the name of whoever made it
    const connId = t.r.conn.id, by = me.id, look = async () => { const legs = await client.legsOf(c.sid), done = legs.filter(l => T.means('over', l.status)); if (!done.length) return (await client.callBy(c.sid) || {}).status;
      await writeTwilio(connId, our, their, { calls: done.map(l => ({ ...l, way: 'out', first: c.sid, from: our, to: their })) }, by); moved(); return 'written'; };
    let ended = false;
    for (const ms of [45000, 180000, 600000, 1800000, 3900000].map(x => x * pace)) later(async () => { if (ended) return; try { const s = await look(); if (s === 'written' || T.means('over', s)) ended = true; } catch (e) { /* the next look at the account tells it */ } }, ms);
    log('[msg] member ' + me.id + ' placed a call through connection ' + connId);
    return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: String(c.status || 'queued') };
  }

  // What a thread can be answered with, and who its other side is on Mench when they wrote in themselves.
  async function about(site, me, tag) {
    if (!me) return null;
    let t; try { t = await threadFor(me, tag); } catch (e) { if (e instanceof Say) return { ok: true, can: {} }; throw e; }
    const at = await engine.ids(), phone = T.phoneOf(t.wires.their), own = await writes(me, t.r.conn);
    if (t.driver === 'pms') {                                // a PMS's conversation: answered through the PMS, by one of the ways it offers
      const A = answersOf(t.r.conn), kind = A.born, gone = !!t.f.row.gone, sends = !!at.ready && !gone && (await pms.permOf(t.r.conn.id, kind)) === 'write', held = !!t.wires.conv;
      return { ok: true, app: 'pms', can: { text: own && sends && held }, through: t.r.conn.pms.name || '', with: '', member: null, most: A.most,
        ways: own && sends && held ? A.ways((await saidIn(t)).said).map(w => ({ key: w.key, name: w.name })) : undefined,
        why: !own ? noKey() : gone ? Sx('SayNoLongerHasThisConversationSoItCantBeAnswere2mvi', "{} no longer has this {conversation}, so it can't be answered from here", t.r.conn.pms.name || Sx('SayItsApp', "Its {app}")) : !sends ? Sx('SayToAnswerFromHereItsConnectionNeedsReadAndWri1fse', "To answer from here, its {connection} needs {Read and write} for {} in {Connectors}", await called(kind))
          : !held ? Sx('SayItCanBeAnsweredFromHereOnceItsConnectionHasR0xbe', "It can be answered from here once its {connection} has read it again") : undefined };
    }
    // "wrote in themselves": a message of the thread that came from the other side
    const opened = await inbox.thread(site, me, t.f.intent.hashtag), items = (opened && opened.items) || [], cameIn = !!phone && items.some(m => m.type === 'msg' && m.way === 'in');
    const kind = threadKind(t.driver, t.r.conn), sends = !!at.ready && (await pms.permOf(t.r.conn.id, kind)) === 'write';
    return { ok: true, app: t.driver, can: { text: own && sends, call: own && sends && t.driver === 'twilio' && !!phone }, through: t.wires.our, with: (t.f.told === false ? hush(t.wires.their) : t.wires.their) || '', member: cameIn ? (m => m && { handle: m.handle, name: m.name, cover: m.cover })(await memberBy(phone)) : null,
      why: !own ? noKey() : sends ? undefined : Sx('SayToAnswerFromHereItsConnectionNeedsReadAndWri1fse', "To answer from here, its {connection} needs {Read and write} for {} in {Connectors}", await called(kind)),
      assistant: (await assistant.stands(t.f, t.r, t.wires, t.driver, items)) || undefined, known: (await assistant.known(me, t.r, t.wires, items)) || undefined, most: t.driver === 'twilio' ? 1600 : 4000 };
  }
  // What Genie AI may draft an answer from in a text or a chat, for one of the team to send (3541686.assistant.js, drafting). `items`: as inbox.thread gives them
  async function drafting(me, tag, items) { const t = await threadFor(me, tag); return t.driver === 'pms' ? { none: 'pms' } : assistant.drafting(t.f, t.r, t.wires, t.driver, items); }
  // Conversations a member gave back to the assistant of their number (3541686.js, act): what waits in one is answered
  async function givenBack(site, me, tags) {
    for (const tag of tags) { let t; try { t = await threadFor(me, tag); } catch (e) { if (e instanceof Say) continue; throw e; } const opened = await inbox.thread(site, me, t.f.intent.hashtag); await assistant.givenBack(t.r, t.f, (opened && opened.items) || []); }
  }
  // The numbers a member can start a new text from: every Twilio connection they may write through, with its numbers that can send one.
  const listed = new Map();
  async function froms(site, me) {
    if (!me) return null;
    const out = [];
    for (const s of await pms.readable(me)) {
      const r = await pms.reach(s.id);
      if (!r || driverOf(r.conn) !== 'twilio' || !(await writes(me, r.conn)) || (await pms.permOf(s.id, 'PMSTexts')) !== 'write') continue;
      let had = listed.get(s.id);
      if (!had || now() - had.at > 120000) { try { const client = await pms.clientFor(s.id); had = { at: now(), numbers: (await client.numbers()).map(T.number).filter(n => n && /texts/.test(n.fields.NumberCan || '')).map(n => ({ number: n.id, name: n.name })) }; if (listed.size > 500) listed.clear(); listed.set(s.id, had); } catch (e) { had = { at: 0, numbers: [] }; } }
      if (had.numbers.length) out.push({ connection: s.handle, name: s.name, cover: s.cover || '', numbers: had.numbers });
    }
    return { ok: true, sources: out };
  }

  /* ---------- the numbers of a connection, and which are answered on Mench ---------- */
  // What its member sees: each number as its service holds it now, where what it receives goes, and what is switched on here.
  async function lines(site, me, handle) {
    const { conn, as, lent } = await pms.phonesOf(me, handle), driver = wiredOf(conn);
    if (!driver) throw new Say(Sx('SayThisConnectionHasNoPhoneNumbers', "This {connection} has no phone numbers"));
    const st = await keptOf(conn.id), client = await ask(() => pms.clientFor(conn.id)), kind = threadKind(driver), said = await pms.permOf(conn.id, kind);
    // what its member gave it: to switch a number over (its numbers, read and write), to write what arrives (its texts or chats, read), to send (read and write)
    const out = { ok: true, connection: conn.handle, app: driver, lent: lent || undefined, may: { switch: (await pms.permOf(conn.id, 'PhoneNumbers')) === 'write', read: reads(said), send: said === 'write' }, kind: await called(kind), numbers: [] };
    // the spaces the connection serves, each with who can answer for it; a number answers for one of them
    const all = assistant.serves(conn), said$ = new Map((all.length ? await mench.entities(q, { id: all }, `id, handle, name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), u])), who = new Map();
    for (const id of all.filter(x => said$.has(x))) who.set(id, await assistant.offered(as, id));
    out.spaces = [...who].map(([id, list]) => ({ handle: said$.get(id).handle, name: said$.get(id).name || said$.get(id).handle, cover: said$.get(id).cover, assistants: list.map(({ id: _, ...a }) => a) }));
    const answers = async (l, here) => { const space = await assistant.answersFor(conn, l), a = (who.get(space) || []).find(x => x.id === N(l.agent)); return { on: !!l.ai && here && !!a, agent: a ? a.handle : '', name: a ? a.name : '', space: said$.has(space) ? said$.get(space).handle : '' }; };
    if (driver === 'twilio') {
      for (const n of await ask(() => client.numbers(true))) {
        const rec = T.number(n); if (!rec) continue;
        const l = lineOf(st, rec.id), can = n.capabilities || {}, yes = v => v === true || v === 'true', textsHere = isOurs(n.sms_url) && !n.sms_application_sid, callsHere = isOurs(n.voice_url) && !n.voice_application_sid && !n.trunk_sid;
        out.numbers.push({ number: rec.id, name: rec.name, texts: { can: yes(can.sms), on: !!l.sms && textsHere, goes: textsHere ? '' : rec.fields.TextsGoTo || '' },
          calls: { can: yes(can.voice), on: !!l.voice && callsHere, to: l.voiceTo || '', goes: callsHere ? '' : rec.fields.CallsGoTo || '', trunk: !!n.trunk_sid },
          assistant: await answers(l, (!!l.sms && textsHere) || (!!l.voice && callsHere)) });
      }
      return out;
    }
    // WhatsApp: is the token's own app one Meta calls for this account at all, and where each number's messages go now
    let sub = null; try { const [app, apps] = [await client.app(), await client.subscribed()]; sub = { app: app.name || '', yes: !unsubscribed(app, apps) }; } catch (e) { sub = null; }
    out.subscribed = sub ? sub.yes : null; out.metaApp = sub ? sub.app : '';
    for (const n of await ask(() => client.numbers(true))) {
      const rec = W.number(n); if (!rec) continue;
      const l = lineOf(st, rec.id);
      let hook = null; try { hook = await client.hookOf(rec.at.id); } catch (e) { hook = null; }
      // answered here: switched over here, and Meta does not show it answering at another address of its own since
      const elsewhere = !!hook && !!hook.own && !isOurs(hook.own), here = !!l.wa && !elsewhere;
      out.numbers.push({ number: rec.id, name: rec.name, quality: rec.fields.QualityRating || '', status: rec.fields.NumberStatus || '',
        chats: { can: true, on: here, goes: here ? '' : hook ? T.hostOf(hook.own || hook.account || hook.app) : '', own: elsewhere },
        assistant: await answers(l, here) });
    }
    return out;
  }
  // Switch something of one number. body: { connection, number, what: 'texts' | 'calls' | 'chats' | 'assistant', on, confirmed, to, agent, space (which of the spaces its connection serves the number answers for) }
  async function line(site, me, body) {
    person(me);
    const { conn, own, as, lent } = await pms.phonesOf(me, body.connection), driver = wiredOf(conn), number = String(body.number || '').replace(/\s+/g, ''), what = String(body.what || ''), on = body.on !== false;
    if (!driver) throw new Say(Sx('SayThisConnectionHasNoPhoneNumbers', "This {connection} has no phone numbers"));
    if (lent && !['assistant', 'calls'].includes(what)) throw new Say(Sx('SayThatIsNotOneOfYourConnections', "That is not one of your {connections}"));      // (who was given who answers says nothing of where its messages go)
    if (!conn.company) throw new Say(Sx('SayChooseTheSpaceThisConnectionImportsForFirst', "Choose the {space} this {connection} imports for first"));
    if (!switched(me.id, HOUR.switched)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    if (on) {
      const kind = threadKind(driver), said = await pms.permOf(conn.id, kind);
      if (what === 'assistant') { if (said !== 'write') throw new Say(Sx('SayTheAssistantSendsWhatItAnswersGiveThisConnec3our', "The assistant sends what it answers. Give this {connection} {Read and write} for {} first", await called(kind))); }
      else {
        if ((await pms.permOf(conn.id, 'PhoneNumbers')) !== 'write') throw new Say(Sx('SaySwitchingANumberOverChangesWhereItAnswersAtI3b82', "Switching a number over changes where it answers at its service. Give this {connection} {Read and write} for {} first", await called('PhoneNumbers')));
        if (!reads(said)) throw new Say(Sx('SayGiveThisConnectionToReadFirstWhatArrivesHere1d17', "Give this {connection} {} to read first: what arrives here would not be written otherwise", await called(kind)));
      }
    }
    // its assistant: who answers what arrives here by itself, Genie AI or an agent of its member's. Nothing changes at the service
    if (what === 'assistant') {
      const st = await keptOf(conn.id), l = lineOf(st, number);
      if (!on) { if (st && st.n[number]) { st.n[number] = { ...st.n[number], ai: 0 }; await keep(own, me.id, conn.id, st); moved(); } return { ok: true, connection: conn.handle, number, what, on: false }; }
      if (!(driver === 'whatsapp' ? l.wa : l.sms || l.voice)) throw new Say(Sx('SaySwitchTheNumberOverToMenchFirstTheAssistantA5p52', "Switch the number over to {Mench} first: the assistant answers what arrives here"));
      const plain = v => String(v || '').replace(/^@/, '').toLowerCase(), all = assistant.serves(conn), [at] = body.space ? await mench.entities(q, { id: all, named: plain(body.space) }, 'id') : [], space = body.space ? N((at || {}).id) : await assistant.answersFor(conn, l);
      if (!space) throw new Say(Sx('SayThisConnectionDoesNotServeThatSpace', "This {connection} does not serve that {space}"));
      const want = plain(body.agent), who = (await assistant.offered(as, space)).find(a => a.handle.toLowerCase() === want);
      if (!who) throw new Say(Sx('SayChooseWhichOfYourAgentsAnswers', "Choose which of your {agents} answers"));
      if (!who.model && lent) throw new Say(Sx('SayNoAIModelOfWhoeverMadeThisConnectionAnswersF8f5d', "No {AI model} of whoever made this {connection} answers for it yet"));
      if (!who.model) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstUnderAIMo093c', "Connect {an AI model} with your own key first, under {AI Models}: the assistant answers with it"));
      if (!who.genie && !who.about.trim() && !who.told) throw new Say(Sx('SaySayFirstWhatThisAgentIsForOrGiveItASkillThat6v21', "Say first what this {agent} is for, or give it {a skill} that everyone may read or that is kept to the {space} of this number"));
      const { app: _app, about: _about, ...rest } = st.n[number];
      st.n[number] = { ...rest, ai: 1, agent: who.id, space };
      await keep(own, me.id, conn.id, st); moved();
      log('[msg] member ' + me.id + ' switched the assistant on for a number of connection ' + conn.id + ', answered by @' + who.handle);
      return { ok: true, connection: conn.handle, number, what, on: true, agent: who.handle };
    }
    const client = await ask(() => pms.clientFor(conn.id));
    if (driver === 'twilio' && (what === 'texts' || what === 'calls')) {
      const raw = (await ask(() => client.numbers(true))).find(n => T.addr(n.phone_number) === number);
      if (!raw) throw new Say(Sx('SayThatIsNotOneOfThisAccountsNumbers1lto', "That is not one of this account's numbers"));
      const texts = what === 'texts', url = texts ? raw.sms_url : raw.voice_url, app = texts ? raw.sms_application_sid : raw.voice_application_sid, method = texts ? raw.sms_method : raw.voice_method, here = isOurs(url) && !app;
      const K = texts ? { on: 'sms', was: 'smsWas', Url: 'SmsUrl', Method: 'SmsMethod', App: 'SmsApplicationSid' } : { on: 'voice', was: 'voiceWas', Url: 'VoiceUrl', Method: 'VoiceMethod', App: 'VoiceApplicationSid' };
      let st = await keptOf(conn.id);
      if (on) {
        const to = texts ? '' : sitekey.phone(String(body.to || ''));
        if (!texts && (!realPhone(to) || to === number)) throw new Say(Sx('SayEnterThePhoneNumberItsCallsArePassedOnToWith5lkc', "Enter the phone number its calls are passed on to, with its country code"));
        if (!texts && raw.trunk_sid) throw new Say(Sx('SayThisNumbersCallsGoToASIPTrunkAtTwilioTakeItO9vh1', "This number's calls go to a SIP trunk at {Twilio}. Take it off the trunk at {Twilio} first"));
        // it answers somewhere else today: said before it is taken from there
        if (!here && (url || app) && body.confirmed !== true) throw new Say(Sx('SaySwitchingANumberOverHasToBeConfirmedWhatItRe0shd', "Switching a number over has to be confirmed: what it receives stops going where it goes now"));
        st = await ensure(own, me.id, conn.id);
        if (!here) await ask(() => client.route(raw.sid, { [K.Url]: hookAt(st.t, texts ? 'sms' : 'voice'), [K.Method]: 'POST', [K.App]: '' }));
        st.n[number] = { ...lineOf(st, number), [K.on]: 1, ...(here ? {} : { [K.was]: { url: String(url || ''), method: String(method || 'POST'), app: String(app || '') } }), ...(texts ? {} : { voiceTo: to }) };
      } else {
        if (!st) return { ok: true, connection: conn.handle, number, what, on: false };
        const was = lineOf(st, number)[K.was] || { url: '', method: 'POST', app: '' };
        // given back as it was, when it still answers on Mench; one somebody changed at Twilio since is left as they set it
        if (here) await ask(() => client.route(raw.sid, { [K.Url]: was.url, [K.Method]: was.method || 'POST', [K.App]: was.app || '' }));
        const { [K.on]: _on, [K.was]: _was, ...rest } = lineOf(st, number), left = texts ? rest : (({ voiceTo, ...r }) => r)(rest);
        st.n[number] = left.sms || left.voice ? left : { ...left, ...(left.ai ? { ai: 0 } : {}) };      // (with neither left here, its assistant has nothing to answer)
      }
      await keep(own, me.id, conn.id, st, T.number(raw)); listed.delete(conn.id); moved();
      log('[msg] member ' + me.id + ' switched the ' + what + ' of a number of connection ' + conn.id + (on ? ' over to Mench' : ' back'));
      return { ok: true, connection: conn.handle, number, what, on };
    }
    if (driver === 'whatsapp' && what === 'chats') {
      const num = (await ask(() => client.numbers(true))).map(W.number).filter(Boolean).find(n => n.id === number);
      if (!num) throw new Say(Sx('SayThatIsNotOneOfThisAccountsNumbers1lto', "That is not one of this account's numbers"));
      let st = await keptOf(conn.id);
      const hook = await ask(() => client.hookOf(num.at.id)), here = isOurs(hook.own);
      if (on) {
        // Meta calls no app for this account unless the token's own app is subscribed to it: said here when that is plainly so.
        // Where Meta does not say, it is left to Meta to refuse the address, in its own words
        let lacks = false; try { lacks = unsubscribed(await client.app(), await client.subscribed()); } catch (e) { lacks = false; }
        if (lacks) throw new Say(Sx('SayMetaDoesNotCallYourAppForThisWhatsAppAccount0nxo', "{Meta} does not call your app for this {WhatsApp} account yet. In {Meta} for Developers, open the app this token belongs to, and under {WhatsApp}, Configuration, subscribe it to this account with the {messages} field switched on. Then switch the number over again"));
        // it answers somewhere else today (an address of its own, the account's, or the app's): said before it is taken from there
        if (!here && (hook.own || hook.account || hook.app) && body.confirmed !== true) throw new Say(Sx('SaySwitchingANumberOverHasToBeConfirmedWhatItRe0shd', "Switching a number over has to be confirmed: what it receives stops going where it goes now"));
        st = await ensure(own, me.id, conn.id);
        if (!here) await ask(() => client.setHook(num.at.id, hookAt(st.t), st.v));      // Meta asks the address at once whether it is expected: it is, since what it is checked against was kept first
        st.n[number] = { ...lineOf(st, number), wa: 1, ...(hook.own && !here ? { waWas: T.hostOf(hook.own) } : {}) };
      } else {
        if (!st) return { ok: true, connection: conn.handle, number, what, on: false };
        // its own address is taken away when it is Mench's, or when Meta does not say whose it is and it was switched over here;
        // one another service gave it since is left as that service set it
        if (here || (lineOf(st, number).wa && !hook.own)) await ask(() => client.setHook(num.at.id, ''));
        const { wa: _wa, ...rest } = lineOf(st, number);
        st.n[number] = { ...rest, ai: 0 };
      }
      await keep(own, me.id, conn.id, st, num); moved();
      log('[msg] member ' + me.id + ' switched a WhatsApp number of connection ' + conn.id + (on ? ' over to Mench' : ' back'));
      return { ok: true, connection: conn.handle, number, what, on, was: on ? undefined : lineOf(st, number).waWas || undefined };
    }
    throw new Say(Sx('SayThatCannotBeSwitchedForThisNumber', "That cannot be switched for this number"));
  }
  // May a connection be removed? Not while one of its numbers is still answered on Mench: it is given back first, so
  // nothing is left calling an address that no longer answers.
  async function leaving(site, me, handle) {
    let found; try { found = await pms.mine(me, handle); } catch (e) { return; }
    if (!wiredOf(found.conn)) return;
    const st = await keptOf(found.conn.id), still = st ? Object.values(st.n).filter(l => l && (l.sms || l.voice || l.wa)).length : 0;
    if (still) throw new Say(still === 1 ? Sx('SayOneOfItsNumbersIsStillAnsweredOnMenchSwitchI38ct', "One of its numbers is still answered on {Mench}. Switch it back first") : Sx('SayOfItsNumbersAreStillAnsweredOnMenchSwitchThe89g6', "{} of its numbers are still answered on {Mench}. Switch them back first", still));
  }

  /* ---------- a call from a service ---------- */
  // Answers { status, type, body } for the HTTP reply. `part`: what follows the connection's address, for Twilio ('sms': a text, 'fate': what became of one; 'voice': a call, 'screen' and 'take': whoever
  // picks it up is asked first, 'dial': how passing it on came out, 'talk' and 'wait': the assistant's side of it); nothing for WhatsApp. `raw`: the body as it arrived. `query`: what the address was asked
  // with, and `search` the same as it stood in the address, which Twilio signs with the rest.
  const stat = new Map();                                    // connection → { calls, last, written } while the server runs
  const counted = connId => { const s = stat.get(connId) || { calls: 0, last: 0, written: 0 }; if (stat.size > 2000) stat.clear(); stat.set(connId, s); s.calls++; s.last = now(); return s; };
  const NO = (status = 404) => ({ status, type: 'text/plain; charset=utf-8', body: '' });
  const PARTS = new Set(['sms', 'fate', 'voice', 'screen', 'take', 'dial', 'talk', 'wait']);
  async function hooked(token, part, method, headers, raw, query, search = '') {
    if (!/^[0-9a-f]{48}$/.test(String(token || ''))) return NO();
    const connId = await pms.foundBy(LIST, 'hook:' + token), r = connId ? await pms.reach(connId) : null, st = r ? await keptOf(connId) : null, driver = r ? wiredOf(r.conn) : '';
    if (!r || !st || st.t !== token || !driver) return NO();
    if (driver === 'whatsapp') {
      if (part) return NO();
      // Meta checks an address before it calls it: it is told the word that was kept for it, and answers with what it was sent
      if (method === 'GET') { const ok = query && query['hub.mode'] === 'subscribe' && st.v && String(query['hub.verify_token'] || '') === st.v; return ok ? { status: 200, type: 'text/plain; charset=utf-8', body: String(query['hub.challenge'] || '').slice(0, 200) } : NO(403); }
      if (method !== 'POST') return NO(405);
      let client; try { client = await pms.clientFor(connId); } catch (e) { return NO(503); }
      if (!W.signed(client.secret(), raw, headers['x-hub-signature-256'])) { log('[msg] a call to the address of connection ' + connId + ' was not signed by its Meta app: refused'); return NO(401); }
      let body = null; try { body = JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw)); } catch (e) { return NO(400); }
      const s = counted(connId);
      // answered at once, as Meta asks; what it holds is written afterwards, one at a time for the connection
      later(() => { tookMeta(connId, r, st, body, s).catch(e => log('[msg] a call from Meta for connection ' + connId + ' was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      return { status: 200, type: 'text/plain; charset=utf-8', body: 'OK' };
    }
    if (driver !== 'twilio' || method !== 'POST' || !PARTS.has(part)) return NO(part ? 405 : 404);
    let client; try { client = await pms.clientFor(connId); } catch (e) { return NO(503); }
    const params = [...new URLSearchParams(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw || ''))], P = Object.fromEntries(params);
    if (headers['x-twilio-webhooks-signature-settings'] || !T.signed(client.secret(), hookAt(token, part) + search, params, headers['x-twilio-signature'])) { log('[msg] a call to the address of connection ' + connId + ' was not signed with its Twilio Auth Token: refused'); return NO(401); }
    if (P.AccountSid && P.AccountSid !== client.sid) return NO(401);
    const s = counted(connId), our = T.addr(P.To), their = T.addr(P.From);
    if (part === 'fate') {      // what became of a text that went out from here (fateAt): whether it arrived, and Twilio's own number for why not. One that did not is said a moment later: it may be refused before it was written down that it went
      const status = String(P.MessageStatus || P.SmsStatus || ''); later(() => { became(connId, { sid: String(P.MessageSid || P.SmsSid || ''), from: their, to: T.phoneOf(our), status, code: P.ErrorCode }, query || {}).catch(e => log('[text] what became of a text was not written: ' + String(e && e.message).slice(0, 160))); }, T.means('lost', status) ? 3000 * pace : 0);
      return { status: 204, type: 'text/plain; charset=utf-8', body: '' };
    }
    if (part === 'sms') {
      const sid = String(P.MessageSid || P.SmsSid || '');
      later(() => { reach.textSaid(connId, T.phoneOf(their), String(P.Body || '')).catch(e => log('[text] a STOP or a START was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      if (sid && our && their) later(() => { writeTwilio(connId, our, their, { texts: [{ sid, direction: 'inbound', from: their, to: our, body: String(P.Body || ''), num_media: N(P.NumMedia) || 0, status: 'received', date_sent: new Date(now()).toUTCString() }] })
        .then(res => { if (!res || !res.interactions) return; s.written++; moved(); if (res.intents && assistant.texts(lineOf(st, our), 'twilio')) assistant.soon({ connId, driver, our, their, id: our + '|' + their }); }, e => log('[msg] a text for connection ' + connId + ' was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      return TWIML('');
    }
    // whoever picks up hears first what it is, and presses a key to take it (asked on their side of the call, while the caller still hears it ring)
    if (part === 'screen') { const of = assistant.serves(r.conn), [co] = await mench.entities(q, { id: of.includes(N(query && query.for)) ? N(query.for) : of[0] || 0 }, 'name, handle'), name = (co && (co.name || co.handle)) || ''; return TWIML(T.key(hookAt(token, 'take'), query && query.danger ? Sx('SayUrgentSomebodyOnThePhoneForSaysThereIsDanger5n2p', "Urgent. Somebody on the phone for {} says there is danger. Press any key to take the call.", name) : Sx('SayACallForPressAnyKeyToTakeIt233i', "A call for {}. Press any key to take it.", name))); }
    if (part === 'take') return TWIML('');
    const l = lineOf(st, our), sid = String(P.CallSid || ''), ears = assistant.calls(l), over = T.means('over', P.CallStatus);      // (over: whoever called has hung up)
    if (part === 'talk') return TWIML(await assistant.talk(connId, token, our, their, sid, String(P.SpeechResult || ''), query || {}, over));
    if (part === 'wait') return TWIML(await assistant.goOn(connId, token, our, their, sid, query || {}));
    if (part === 'voice') {
      // passed on to the phone its member gave, which is shown who is calling; told in the thread when it has ended (dial, below)
      if (!l.voice || !realPhone(l.voiceTo)) return TWIML(T.say(Sx('SayThisNumberCannotTakeCallsRightNowPleaseSendA8mg0', "This number cannot take calls right now. Please send a text {message} instead.")) + T.hangup());
      return TWIML(T.ring(l.voiceTo, { to: hookAt(token, 'dial'), screen: ears ? hookAt(token, 'screen') + '?for=' + (await assistant.answersFor(r.conn, l)) : '', seconds: RINGS.seconds }));
    }
    // dial: how the passing on came out. (whoever picked up and pressed no key was connected to nobody: Twilio says so beside the status)
    const how = String(P.DialCallStatus || ''), took = P.DialBridged === undefined ? T.means('taken', how) : P.DialBridged === 'true', secs = N(P.DialCallDuration) || 0, again = !!(query && query.again);
    const wrote = !sid || !our || !their || (again && !took) ? Promise.resolve() : new Promise(done => later(() => writeTwilio(connId, our, their, { calls: [{ sid, direction: 'inbound', from: their, to: our, status: 'completed', start_time: new Date(now() - secs * 1000).toUTCString(), duration: secs, way: 'in', legs: [{ status: took ? 'completed' : how === 'completed' ? 'no-answer' : how || 'no-answer', duration: took ? Math.max(1, secs) : 0 }] }] })
      .then(res => { if (res && res.interactions) { s.written++; moved(); } }, e => log('[msg] a call for connection ' + connId + ' was not written: ' + String(e && e.message).slice(0, 160))).then(done), 0));
    if (took || over) return TWIML(T.hangup());
    if (again) return TWIML(T.say(Sx('SayNobodyCouldTakeTheCallSomebodyWasToldAndWill6xz7', "Nobody could take the call. Somebody was told, and will call you back. If anybody is in danger, hang up and call 911 now.")) + T.hangup());
    // nobody took it: the assistant does, once the missed call stands in the conversation it goes on in
    const greets = ears ? await Promise.race([wrote, new Promise(done => later(done, 3000))]).then(() => assistant.greets(connId, token, our, their, sid)).catch(e => { log('[msg] the assistant of connection ' + connId + ' did not take a call: ' + String(e && e.message).slice(0, 160)); return null; }) : null;
    return TWIML(greets || T.say(Sx('SaySorryNobodyCouldTakeYourCallPleaseSendATextM57je', "Sorry, nobody could take your call. Please send a text {message} to this number instead.")) + T.hangup());
  }
  // What Meta called with, written: each chat that got something new, then what became of what was sent.
  async function tookMeta(connId, r, st, body, s) {
    for (const part of W.taken(body)) {
      const our = part.our, l = lineOf(st, our);
      if (!l.wa) continue;                                    // a number that is not answered on Mench: what Meta says of it is not for here
      for (const c of part.chats) {
        const raw = { ...c, our, msgs: c.msgs.map(m => ({ ...m, side: m.type === 'reaction' ? 'note' : 'in' })) }, res = await writeChat(connId, raw);      // (a reaction is something that happened: nobody waits for an answer to it)
        if (!res || !res.intents) continue;                     // on Mench already: Meta calls again when it is not answered in time
        s.written++; moved();
        const last = c.msgs[c.msgs.length - 1];
        if (assistant.texts(l, 'whatsapp') && last && last.type !== 'reaction') assistant.soon({ connId, driver: 'whatsapp', our, their: c.their, id: c.id, name: c.name, from: part.number, chat: { id: c.id, our, their: c.their, wa: c.wa, name: c.name } });
      }
      for (const f of part.fates) {
        if (f.status !== 'failed' || !f.chat) continue;
        await writeChat(connId, { id: f.chat, our, their: f.their, wa: f.wa, name: '', msgs: [{ id: f.id + ':x', at: f.at || now(), side: 'note', how: Sx('SayNotDelivered', "Not delivered"), words: Sx('SayAMessageDidNotReachThem09gw', "{A message} did not reach them{}.", f.why ? ' (' + f.why + ')' : '') }] });
        moved();
      }
    }
  }
  const health = () => ({ connections: stat.size, calls: [...stat.values()].reduce((n, x) => n + x.calls, 0), written: [...stat.values()].reduce((n, x) => n + x.written, 0), waiting: assistant.waiting() });

  // Is a phone not to be texted from one of our numbers? It answered STOP, and that number is answered here, so a START would
  // have been heard. Where it is not, Twilio knows better than what was noted here: it is asked, and refuses while the STOP stands
  const heldBack = async (connId, our, their) => await reach.textHeld(connId, their) && !!lineOf(await keptOf(connId), our).sms;
  // The address Twilio tells what became of a text a connection sent, made the first time it is needed. `of` says what the text was (became), and comes back signed with the rest. What follows the # is for Twilio alone: it asks again, up to
  // three times, where no server of ours answers
  async function fateAt(connId, of = {}) { const r = await pms.reach(connId), q$ = new URLSearchParams(of).toString(); return hookAt((await ensure(r.own, r.conn.creator, connId)).t, 'fate') + (q$ ? '?' + q$ : '') + '#rc=3&rp=all'; }

  const assistant = Assistant({ q, pms, inbox, ai, pub, log, now, moved, wait, pace, later, cancel, sleep, tell, homes, keptOf, lineOf, headOf, wiresOf, wiredOf, threadKind, writeTwilio, writeChat, textOut, memberBy, heldBack, hookAt, realPhone, holding: () => pms.holding(LIST) });
  return { send, teamOnly, genieSend, drafting, call, about, givenBack, froms, lines, line, leaving, hooked, health, memberBy, hookAt, fateAt, heldBack, missed: assistant.missed };
};
module.exports.realPhone = realPhone;
module.exports.namedIn = namedIn;
