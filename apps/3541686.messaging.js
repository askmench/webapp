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
//                     that address is kept, a private value, and put back when the number is switched back
//   its calls         a call to a Twilio number answered on Mench is passed on to the phone its member gave, which
//                     sees who is calling; when nobody answers, the caller is told to send a text
//   the calls to Mench each connection has an address of its own, made of a long random word that is kept as a private value on the
//                     connection and found by a blind index. A call to it is believed only when it is signed: by Twilio
//                     with the account's Auth Token, by Meta with the app's secret. Anything else is refused
//   the assistant     one of its member's custom agents (apps/7694826.js) answers what people write to a WhatsApp number (@PMSAssistant),
//                     when its member switched that on for the number and chose which. What it is told is its context, by the one
//                     rule (context.js): what it is for, its skills, and what the space says to everyone; and the conversation as any
//                     is told (conversation.js). It is asked with that member's own AI key (Mench pays for no AI), a few seconds after
//                     the person stopped writing. It is told who is writing: the name WhatsApp gives, and, when the number is one
//                     a member of Mench signs in with, who that member is. Its answer is sent, and written as an intent
//                     of the thread by the model that gave it, as that agent, with what it took. It answers as the business's own
//                     assistant and for the business alone: Meta does not allow a general-purpose AI on WhatsApp
//   what it missed    a message waits for its answer in the memory of the server it came to. What that server had not answered when
//                     it stopped, for an update of the site, is answered by the one that follows (missed)
//   who is on Mench   looked up when it is asked, for a number that wrote or called in itself, and kept nowhere: a
//                     connection never learns who is behind a number it only wrote to
//   who may           its member switches numbers over and sets the assistant. Whoever reads a thread in Messages (its
//                     member, and the members of the company it imports for) answers it
//   what it may       said by its member for each kind, as for every connection (apps/3900164.js): none, read, or read and write.
//                     Read and write for its phone numbers is what lets a number be switched over; for its texts and
//                     calls, or its chats, what lets anything be sent, by a person or by the assistant. A kind at none
//                     is not written however it arrives. Giving a number back is always allowed
'use strict';
const often = require('../often');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const skill = require('../skills').reads({ AnswerOnWhatsApp: { needs: 'company, about', may: 'agent, number, name, from, member, member name', lists: { turns: 'gap?, them, words', 'skills?': 'words, when?', 'space?': 'words, when?' }, both: true } });      // what a model is told, as the ledger has it
const { fit } = require('../conversation');
const { means } = require('../theirwords');          // who asks to be written to no more, in the words the ledger lists
const crypto = require('crypto');
const T = require('./42935');
const W = require('./20382');
const { PmsError } = require('./43017');
const N = Number;
const { spoken } = require('./3541686');              // what was said in a conversation
const { MENTION, REPLY, PHONE: MEMBER_PHONE } = require('../ids');                 // (MEMBER_PHONE: the field a member's own number is kept under: what they sign in with)
const LIST = 'pmslines';
const TOLD = { all: 16000, short: 320, one: 4000 };            // characters of a conversation an agent is told, of a message told in short, and of any one message
const aloud = words => '<Say>' + T.xml(words) + '</Say>';      // what a caller hears
const TWIML = body => ({ status: 200, type: 'text/xml; charset=utf-8', body: '<?xml version="1.0" encoding="UTF-8"?><Response>' + body + '</Response>' });
const realPhone = p => /^\+[1-9]\d{6,14}$/.test(String(p || '')) && !/^\+?(\d)\1+$/.test(p) && !/^\+?1?(0{7,}|1234567890|5555555555)$/.test(p);
const tidy = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);

const HOUR = require('../numbers')({ genie: 'GenieAnswersAnHour', genieEach: 'GenieAnswersToOneGuestAnHour', answered: 'AssistantAnswersToOnePersonAnHour', sent: 'GuestMessagesAnHour',
  rung: 'CallsAnHour', switched: 'ChangesOfAnAssistantAnHour', fresh: ['MinutesAGuestMessageIsNew', 60000] });
module.exports = ({ q, pool, pub, sitekey, keys, findMember = async () => null, pms, inbox, ai, reach = { textHeld: async () => false, textStop: async () => {}, textSaid: async () => {}, textFate: async () => {} }, admins = new Set(), log = () => {}, now = Date.now, moved = () => {}, hookBase = 'https://mench.com', wait = 4000, pace = 1, later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, cancel = t => clearTimeout(t) }) => {
  const { Say, Refuse } = pub;
  const engine = pms.engine;
  const sent = often(Infinity, { now }), rung = often(Infinity, { now }), switched = often(Infinity, { now }), answered = often(Infinity, { now });      // what one member sent, rang and switched this hour; what the assistant answered one person
  const said = e => new Say(e.message + (e.said ? ': ' + e.said : ''));
  const person = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Refuse(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThisItCannot0m3c', "Only a person signed in on the {site} does this: it cannot be done through an API key")); };
  const base = () => String(hookBase).replace(/\/+$/, '');
  const hookAt = (token, part = '') => base() + '/api/msg/hook/' + token + (part ? '/' + part : '');
  const isOurs = url => { try { const u = new URL(String(url || '')); return u.origin === new URL(base()).origin && u.pathname.startsWith('/api/msg/hook/'); } catch (e) { return false; } };

  /* ---------- what a connection keeps of its numbers (@AnsweredOnMench) ---------- */
  // { t: the word its address is made of, v: the word Meta is to repeat when it checks the address,
  //   n: { '+16045551234': { sms, smsWas, voice, voiceTo, voiceWas, wa, waWas, ai, agent (the id of the agent that answers) } } }
  async function keptOf(connId) {
    const had = await pms.keptOf(connId, LIST);
    let j = null; try { j = had ? JSON.parse(had.text) : null; } catch (e) { j = null; }
    return j && typeof j === 'object' && j.t ? { t: String(j.t), v: String(j.v || ''), n: j.n && typeof j.n === 'object' ? j.n : {} } : null;
  }
  const keep = (own, by, connId, st) => pms.keep(own, by, connId, LIST, JSON.stringify(st), 'hook:' + st.t);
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
  // What a connection's member said it may do with a kind, and what that kind is called on the ledger.
  const reads = p => p === 'read' || p === 'write';
  const called = async born => { const id = (await engine.ids()).kind.get(born), [u] = id ? await q(`SELECT name, handle FROM mench.entities WHERE id = $1`, [id]) : []; return (u && (u.name || u.handle)) || born; };
  const maySend = async (connId, born) => { if ((await pms.permOf(connId, born)) !== 'write') throw new Say(Sx('SayThisConnectionReadsAndDoesNotSendInConnector9ytj', "This {connection} reads and does not send. In {Connectors}, give it {Read and write} for {} first", await called(born))); };
  const ask = async work => { try { return await work(); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; } };

  /* ---------- finding a thread again ---------- */
  // The first intent of the thread a connection keeps a record as: { id, tag }, or null. By the same blind index the import finds it by.
  async function headOf(r, born, recordId) {
    const at = await engine.ids(), kindId = at.kind.get(born), acct = await pms.keptOf(r.conn.id, 'pmsaccount');
    if (!kindId || !acct) return null;
    const blind = sitekey.blind(await keys(), kindId, r.conn.pms.id + ':' + acct.text.split('\n')[0] + ':' + recordId);
    const [p] = await q(`SELECT p.id, p.hashtag FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND l.type = $2 AND l.value = $3 AND l.creator = $4 AND l.entity_out IS NULL AND l.intent_out IS NULL AND p.body IS NOT NULL ORDER BY l.id DESC LIMIT 1`, [kindId, MENTION, blind, r.conn.id]);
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
    inbox.forget(me);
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
    if (ids.length) for (const p of await q(`SELECT id, hashtag, creator, body FROM mench.intents WHERE id = ANY($1::bigint[]) AND body IS NOT NULL ORDER BY id`, [ids])) {
      const m = inbox.read(await inbox.opened(p)); said.push({ way: m.way, via: m.via });
      if (m.way === 'in' && !conns.includes(N(p.creator))) guest = N(p.creator);
    }
    return { said, guest };
  }
  // Does a member of Mench sign in with this number? Looked up when asked, for a number that wrote in itself. { handle, name, cover } or null.
  async function memberBy(phone) {
    if (!realPhone(phone)) return null;
    let id = 0; try { id = N(await findMember(MEMBER_PHONE, phone)) || 0; } catch (e) { id = 0; }
    if (!id) return null;
    const [u] = await q(`SELECT handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = $1`, [id]);
    return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover } : null;
  }

  /* ---------- writing what was said ---------- */
  // One text or call of a Twilio thread, written. `by`: the member who sent it from Mench, when one did.
  async function writeTwilio(connId, our, their, { texts = [], calls = [] }, by = 0) {
    const rec = T.thread({ id: our + '|' + their, our, their, texts, calls, all: true });
    if (!rec) return null;
    if (by) for (const m of rec.msgs) if (m.side === 'out') m.from = { entity: by };
    return pms.take(connId, 'PMSTexts', [rec]);
  }
  const writeChat = (connId, raw) => { const rec = W.chat(raw); return rec ? pms.take(connId, 'PMSWhatsApp', [rec]) : null; };
  // A text that was sent is looked at again a little later: when it did not arrive, the thread says so.
  function follow(connId, our, their, sid) {
    for (const ms of [20000, 150000].map(x => x * pace)) later(async () => {
      try { const client = await pms.clientFor(connId), m = await client.message(sid); if (m && (m.status === 'failed' || m.status === 'undelivered')) await writeTwilio(connId, our, their, { texts: [m] }); }
      catch (e) { /* the next look at the account tells it */ }
    }, ms);
  }

  /* ---------- a member sends ---------- */
  // body: { thread, text } to answer a thread; or { connection, from, to, text } for a new text through a Twilio number.
  async function send(site, me, body) {
    person(me);
    const text = tidy(body.text, 5000);
    if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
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
    await maySend(r.conn.id, threadKind(driver, r.conn));
    const who = (await q(`SELECT name, handle FROM mench.entities WHERE id = $1`, [me.id]))[0] || {}, client = await ask(() => pms.clientFor(r.conn.id));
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
      log('[msg] member ' + me.id + ' answered a conversation through connection ' + r.conn.id + ' (' + way.key + ')');
      inbox.forget(me); moved();
      return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: 'sent', via: way.name };
    }
    if (driver === 'twilio') {
      if (text.length > 1600) throw new Say(Sx('SayATextIs1600CharactersAtMost2li7', "A text is 1,600 characters at most"));
      const mine = (await ask(() => client.numbers())).find(n => T.addr(n.phone_number) === our);
      if (!mine) throw new Say(Sx('SayThatNumberIsNotOneOfThisAccounts1ic3', "That number ({}) is not one of this account's", our || '–'));
      if (!their || their === our) throw new Say(Sx('SayThisConversationHasNoNumberToWriteTo', "This {conversation} has no number to write to"));
      if (await heldBack(r.conn.id, our, their)) throw new Say(Sx('SayAnsweredSTOPSoNoTextMayGoThereTheySendSTARTT4804', "{} answered STOP, so no text may go there. They send START to get texts again", their));
      const m = await ask(() => client.send({ from: our, to: their, body: text }).catch(e => { if (N(e && e.code) === 21610) reach.textStop(r.conn.id, their).catch(() => {}); throw e; }));
      if (!m || !m.sid) throw new Say(Sx('SayTwilioDidNotSayItTookTheText', "{Twilio} did not say it took the text"));
      await reach.textStop(r.conn.id, their, false).catch(() => {});      // it went: a STOP noted before is over
      await writeTwilio(r.conn.id, our, their, { texts: [{ ...m, direction: 'outbound-api', from: our, to: their, body: text, date_sent: m.date_sent || new Date(now()).toUTCString(), status: m.status === 'failed' || m.status === 'undelivered' ? m.status : 'sent' }] }, me.id);
      follow(r.conn.id, our, their, m.sid);
      log('[msg] member ' + me.id + ' sent a text through connection ' + r.conn.id);
      const head = await headOf(r, 'PMSTexts', our + '|' + their);
      inbox.forget(me); moved();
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
    inbox.forget(me); moved();
    return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: 'sent' };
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
    inbox.forget(); moved();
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
    await maySend(t.r.conn.id, 'PMSTexts');
    if (!rung(me.id, HOUR.rung)) throw new Say(Sx('SayThatIsALotOfCallsInOneHourTryAgainALittleLat783x', "That is a lot of calls in one hour. Try again a little later"));
    const client = await ask(() => pms.clientFor(t.r.conn.id)), mine = (await ask(() => client.numbers())).find(n => T.addr(n.phone_number) === our);
    if (!mine) throw new Say(Sx('SayThatNumberIsNotOneOfThisAccounts1ic3', "That number ({}) is not one of this account's", our || '–'));
    const c = await ask(() => client.ring({ from: our, first: my, then: to }));
    if (!c || !c.sid) throw new Say(Sx('SayTwilioDidNotSayItPlacedTheCall', "{Twilio} did not say it placed the call"));
    // told in the thread when it has ended: the leg that rang the other side is the call, written in the name of whoever made it
    const connId = t.r.conn.id, by = me.id, look = async () => { const legs = await client.legsOf(c.sid), done = legs.filter(l => ['completed', 'busy', 'failed', 'no-answer', 'canceled'].includes(l.status)); if (!done.length) return (await client.callBy(c.sid) || {}).status;
      await writeTwilio(connId, our, their, { calls: done.map(l => ({ ...l, way: 'out', first: c.sid, from: our, to: their })) }, by); inbox.forget(); moved(); return 'written'; };
    let ended = false;
    for (const ms of [45000, 180000, 600000, 1800000, 3900000].map(x => x * pace)) later(async () => { if (ended) return; try { const s = await look(); if (s === 'written' || ['completed', 'busy', 'failed', 'no-answer', 'canceled'].includes(s)) ended = true; } catch (e) { /* the next look at the account tells it */ } }, ms);
    log('[msg] member ' + me.id + ' placed a call through connection ' + connId);
    return { ok: true, thread: String(body.thread).replace(/^#/, ''), state: String(c.status || 'queued') };
  }

  // What a thread can be answered with, and who its other side is on Mench when they wrote in themselves.
  async function about(site, me, tag) {
    if (!me) return null;
    let t; try { t = await threadFor(me, tag); } catch (e) { if (e instanceof Say) return { ok: true, can: {} }; throw e; }
    const at = await engine.ids(), phone = T.phoneOf(t.wires.their);
    if (t.driver === 'pms') {                                // a PMS's conversation: answered through the PMS, by one of the ways it offers
      const A = answersOf(t.r.conn), kind = A.born, gone = !!t.f.row.gone, sends = !!at.ready && !gone && (await pms.permOf(t.r.conn.id, kind)) === 'write', held = !!t.wires.conv;
      return { ok: true, app: 'pms', can: { text: sends && held }, through: t.r.conn.pms.name || '', with: '', member: null, most: A.most,
        ways: sends && held ? A.ways((await saidIn(t)).said).map(w => ({ key: w.key, name: w.name })) : undefined,
        why: gone ? Sx('SayNoLongerHasThisConversationSoItCantBeAnswere2mvi', "{} no longer has this {conversation}, so it can't be answered from here", t.r.conn.pms.name || Sx('SayItsApp', "Its {app}")) : !sends ? Sx('SayToAnswerFromHereItsConnectionNeedsReadAndWri1fse', "To answer from here, its {connection} needs {Read and write} for {} in {Connectors}", await called(kind))
          : !held ? Sx('SayItCanBeAnsweredFromHereOnceItsConnectionHasR0xbe', "It can be answered from here once its {connection} has read it again") : undefined };
    }
    // "wrote in themselves": an intent of the thread that came from the other side
    const rows = phone ? await engine.threadRows(q, [t.f.source.id, ...t.f.source.kin], t.f.row.intent, t.f.source.id) : [], ids = rows.filter(x => x.blind).slice(-400).map(x => x.id);
    let cameIn = false;
    if (ids.length) for (const p of await q(`SELECT id, hashtag, creator, body FROM mench.intents WHERE id = ANY($1::bigint[]) AND body IS NOT NULL ORDER BY id`, [ids])) { if (inbox.read(await inbox.opened(p)).way === 'in') { cameIn = true; break; } }
    const st = await keptOf(t.r.conn.id), line = lineOf(st, t.wires.our), kind = threadKind(t.driver, t.r.conn), sends = !!at.ready && (await pms.permOf(t.r.conn.id, kind)) === 'write';
    return { ok: true, app: t.driver, can: { text: sends, call: sends && t.driver === 'twilio' && !!phone }, through: t.wires.our, with: t.wires.their || '', member: cameIn ? await memberBy(phone) : null,
      why: sends ? undefined : Sx('SayToAnswerFromHereItsConnectionNeedsReadAndWri1fse', "To answer from here, its {connection} needs {Read and write} for {} in {Connectors}", await called(kind)),
      assistant: t.driver === 'whatsapp' && !!line.ai || undefined, most: t.driver === 'twilio' ? 1600 : 4000 };
  }
  // The numbers a member can start a new text from: every Twilio connection they read, with its numbers that can send one.
  const listed = new Map();
  async function froms(site, me) {
    if (!me) return null;
    const out = [];
    for (const s of await pms.readable(me)) {
      const r = await pms.reach(s.id);
      if (!r || driverOf(r.conn) !== 'twilio' || (await pms.permOf(s.id, 'PMSTexts')) !== 'write') continue;
      let had = listed.get(s.id);
      if (!had || now() - had.at > 120000) { try { const client = await pms.clientFor(s.id); had = { at: now(), numbers: (await client.numbers()).map(T.number).filter(n => n && /texts/.test(n.fields.NumberCan || '')).map(n => ({ number: n.id, name: n.name })) }; if (listed.size > 500) listed.clear(); listed.set(s.id, had); } catch (e) { had = { at: 0, numbers: [] }; } }
      if (had.numbers.length) out.push({ connection: s.handle, name: s.name, cover: s.cover || '', numbers: had.numbers });
    }
    return { ok: true, sources: out };
  }

  /* ---------- the numbers of a connection, and which are answered on Mench ---------- */
  // What its member sees: each number as its service holds it now, where what it receives goes, and what is switched on here.
  async function lines(site, me, handle) {
    const { conn } = await pms.mine(me, handle), driver = wiredOf(conn);
    if (!driver) throw new Say(Sx('SayThisConnectionHasNoPhoneNumbers', "This {connection} has no phone numbers"));
    const st = await keptOf(conn.id), client = await ask(() => pms.clientFor(conn.id)), kind = threadKind(driver), said = await pms.permOf(conn.id, kind);
    // what its member gave it: to switch a number over (its numbers, read and write), to write what arrives (its texts or chats, read), to send (read and write)
    const out = { ok: true, connection: conn.handle, app: driver, may: { switch: (await pms.permOf(conn.id, 'PhoneNumbers')) === 'write', read: reads(said), send: said === 'write' }, kind: await called(kind), numbers: [] };
    if (driver === 'twilio') {
      for (const n of await ask(() => client.numbers(true))) {
        const rec = T.number(n); if (!rec) continue;
        const l = lineOf(st, rec.id), can = n.capabilities || {}, yes = v => v === true || v === 'true', textsHere = isOurs(n.sms_url) && !n.sms_application_sid, callsHere = isOurs(n.voice_url) && !n.voice_application_sid && !n.trunk_sid;
        out.numbers.push({ number: rec.id, name: rec.name, texts: { can: yes(can.sms), on: !!l.sms && textsHere, goes: textsHere ? '' : rec.fields.TextsGoTo || '' },
          calls: { can: yes(can.voice), on: !!l.voice && callsHere, to: l.voiceTo || '', goes: callsHere ? '' : rec.fields.CallsGoTo || '', trunk: !!n.trunk_sid } });
      }
      return out;
    }
    // WhatsApp: is the token's own app one Meta calls for this account at all, and where each number's messages go now
    let sub = null; try { const [app, apps] = [await client.app(), await client.subscribed()]; sub = { app: app.name || '', yes: !unsubscribed(app, apps) }; } catch (e) { sub = null; }
    out.subscribed = sub ? sub.yes : null; out.metaApp = sub ? sub.app : '';
    const agents = await ai.agents.offered(me, conn.company); out.assistants = agents.map(({ id, ...a }) => a);
    for (const n of await ask(() => client.numbers(true))) {
      const rec = W.number(n); if (!rec) continue;
      const l = lineOf(st, rec.id);
      let hook = null; try { hook = await client.hookOf(rec.at.id); } catch (e) { hook = null; }
      // answered here: switched over here, and Meta does not show it answering at another address of its own since
      const elsewhere = !!hook && !!hook.own && !isOurs(hook.own), here = !!l.wa && !elsewhere;
      out.numbers.push({ number: rec.id, name: rec.name, quality: rec.fields.QualityRating || '', status: rec.fields.NumberStatus || '',
        chats: { can: true, on: here, goes: here ? '' : hook ? T.hostOf(hook.own || hook.account || hook.app) : '', own: elsewhere },
        assistant: (a => ({ on: !!l.ai && here && !!a, agent: a ? a.handle : '', name: a ? a.name : '' }))(agents.find(a => a.id === N(l.agent))) });
    }
    return out;
  }
  // Switch something of one number. body: { connection, number, what: 'texts' | 'calls' | 'chats' | 'assistant', on, confirmed, to, agent }
  async function line(site, me, body) {
    person(me);
    const { conn, own } = await pms.mine(me, body.connection), driver = wiredOf(conn), number = String(body.number || '').replace(/\s+/g, ''), what = String(body.what || ''), on = body.on !== false;
    if (!driver) throw new Say(Sx('SayThisConnectionHasNoPhoneNumbers', "This {connection} has no phone numbers"));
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
        const { [K.on]: _on, [K.was]: _was, ...rest } = lineOf(st, number);
        st.n[number] = texts ? rest : (({ voiceTo, ...r }) => r)(rest);
      }
      await keep(own, me.id, conn.id, st); listed.delete(conn.id); moved();
      log('[msg] member ' + me.id + ' switched the ' + what + ' of a number of connection ' + conn.id + (on ? ' over to Mench' : ' back'));
      return { ok: true, connection: conn.handle, number, what, on };
    }
    if (driver === 'whatsapp' && (what === 'chats' || what === 'assistant')) {
      const num = (await ask(() => client.numbers(true))).map(W.number).filter(Boolean).find(n => n.id === number);
      if (!num) throw new Say(Sx('SayThatIsNotOneOfThisAccountsNumbers1lto', "That is not one of this account's numbers"));
      let st = await keptOf(conn.id);
      if (what === 'assistant') {
        if (!on) { if (st && st.n[number]) { st.n[number] = { ...st.n[number], ai: 0 }; await keep(own, me.id, conn.id, st); moved(); } return { ok: true, connection: conn.handle, number, what, on: false }; }
        if (!st || !lineOf(st, number).wa) throw new Say(Sx('SaySwitchTheNumberOverToMenchFirstTheAssistantA5p52', "Switch the number over to {Mench} first: the assistant answers what arrives here"));
        const want = String(body.agent || '').replace(/^@/, '').toLowerCase(), agent = (await ai.agents.offered(me, conn.company)).find(a => a.handle.toLowerCase() === want);
        if (!agent) throw new Say(Sx('SayChooseWhichOfYourAgentsAnswers', "Choose which of your {agents} answers"));
        if (!agent.model) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstUnderAIMo093c', "Connect {an AI model} with your own key first, under {AI Models}: the assistant answers with it"));
        if (!agent.about.trim() && !agent.told) throw new Say(Sx('SaySayFirstWhatThisAgentIsForOrGiveItASkillThat6v21', "Say first what this {agent} is for, or give it {a skill} that everyone may read or that is kept to the {space} of this number"));
        const { app: _app, about: _about, ...rest } = st.n[number];
        st.n[number] = { ...rest, ai: 1, agent: agent.id };
        await keep(own, me.id, conn.id, st); moved();
        log('[msg] member ' + me.id + ' switched the assistant on for a number of connection ' + conn.id + ', answered by @' + agent.handle);
        return { ok: true, connection: conn.handle, number, what, on: true, agent: agent.handle };
      }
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
      await keep(own, me.id, conn.id, st); moved();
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

  /* ---------- the assistant ---------- */
  const waiting = new Map(), answering = new Map();          // chat → the timer that answers it once the person has stopped writing; and how many answers to it are under way
  function soon(connId, numberMeta, chatRaw) {
    const key = connId + ':' + chatRaw.id, had = waiting.get(key);
    if (had) cancel(had);
    if (waiting.size > 5000) waiting.clear();
    waiting.set(key, later(() => { waiting.delete(key); answer(connId, numberMeta, chatRaw).catch(e => log('[msg] the assistant of connection ' + connId + ' did not answer: ' + String(e && e.message).slice(0, 160))); }, wait));
  }
  // Whether something was sent, or written that says why not
  async function answer(connId, numberMeta, chatRaw) {
    const key = connId + ':' + chatRaw.id; answering.set(key, (answering.get(key) || 0) + 1);
    try { return await answerNow(connId, numberMeta, chatRaw); } finally { if (answering.get(key) > 1) answering.set(key, answering.get(key) - 1); else answering.delete(key); }
  }
  async function answerNow(connId, numberMeta, chatRaw) {
    const r = await pms.reach(connId), st = r ? await keptOf(connId) : null, l = lineOf(st, chatRaw.our);
    if (!r || !l.ai || !l.wa || !l.agent || (await pms.permOf(connId, 'PMSWhatsApp')) !== 'write') return false;
    const last = chatRaw.msgs[chatRaw.msgs.length - 1];
    if (!last || means('stop', last.words, true) || last.type === 'reaction') return false;      // someone who says stop is left to a person
    if (!answered(connId + ':' + chatRaw.id, HOUR.answered)) { log('[msg] the assistant of connection ' + connId + ' has answered one person ' + HOUR.answered + ' times this hour: it leaves the rest to a person'); return false; }
    const head = await headOf(r, 'PMSWhatsApp', chatRaw.id), me = { id: r.conn.creator }, own = r.own;
    if (!head) return false;
    inbox.forget(me);
    const turns = spoken(await inbox.thread(own, me, head.tag));
    if (!turns.length || turns[turns.length - 1].way !== 'in') return false;          // a person, or the assistant, has answered since
    const agent = (await ai.agents.mine(me)).find(a => a.id === N(l.agent)); if (!agent) { log('[msg] the agent that answered connection ' + connId + ' is no more: a person answers'); return false; }
    const [co] = await q(`SELECT name, handle FROM mench.entities WHERE id = $1`, [r.conn.company]), company = (co && (co.name || co.handle)) || Sx('SayThisBusiness10xm', "this business"), member = await memberBy(chatRaw.their);
    const told = await ai.agents.toldOutside(me, agent, r.conn.company, turns.filter(m => m.way === 'in').slice(-3).map(m => m.text).join(' '));
    const got = await ai.converse(own, me, { agent, ...skill.both('AnswerOnWhatsApp', { company, agent: agent.name, number: chatRaw.our, about: agent.about, ...told, name: chatRaw.name, from: chatRaw.their, member: member && member.handle, 'member name': member && member.name !== member.handle ? member.name : '',
      turns: fit(turns.map(m => ({ them: m.way === 'in', words: String(m.text || '').slice(0, TOLD.one), ideas: [] })), TOLD).intents.map(m => ({ gap: m.gap || '', them: m.them, words: m.words })) }) });
    if (got.error && got.held) {      // a guardrail of its member held the answer back (guard.js): nothing is sent, and what it took is written as a note of the thread
      await writeChat(connId, { ...chatRaw, msgs: [{ at: now(), by: { entity: got.by.id }, who: got.app.name + ' (' + got.model + ')', lines: got.lines, id: 'ai:' + crypto.randomBytes(8).toString('hex'), side: 'note', how: Sx('SayNotSent', "Not sent"), words: '(' + got.error + ')' }] });
      inbox.forget(); moved();
      log('[msg] the assistant of connection ' + connId + ' wrote an answer that a guardrail of its member held back');
      return true;
    }
    if (got.error) { log('[msg] the assistant of connection ' + connId + ' gave no answer: ' + String(got.error).slice(0, 160)); return false; }
    const words = tidy(got.text, 3900), baseMsg = { at: now(), by: { entity: got.by.id }, who: got.app.name + ' (' + got.model + ')', lines: got.lines };
    let sentId = '', why = '';
    try { const client = await pms.clientFor(connId); sentId = (await client.send({ from: numberMeta, to: chatRaw.their, wa: chatRaw.wa, body: words })).id; }
    catch (e) { why = e instanceof PmsError || e instanceof Say ? e.message : Sx('SayItCouldNotBeSent97s6', "it could not be sent"); }
    // written either way, with what it took: an answer that was not sent is a note of the thread, and says why
    await writeChat(connId, { ...chatRaw, msgs: [sentId ? { ...baseMsg, id: sentId, side: 'out', words } : { ...baseMsg, id: 'ai:' + crypto.randomBytes(8).toString('hex'), side: 'note', how: Sx('SayNotSent', "Not sent"), words: Sx('SayTheAssistantWroteThisAndWhatsAppDidNotTakeIt5gyy', "(The assistant wrote this, and {WhatsApp} did not take it: {})", why) + '\n' + words }] });
    inbox.forget(); moved();
    log('[msg] the assistant of connection ' + connId + (sentId ? ' answered a chat' : ' wrote an answer that was not sent'));
    return true;
  }

  /* What nobody answered. A person's message waits a few seconds, until they have stopped writing, and then for the model: all of it in the memory of the server it came to. What that
     server had not answered when it stopped stands on the ledger, and nobody is at it. So with every look for what an update of the site cut off (server.js, answersDue) the chats an
     assistant answers are looked at: where theirs is the last word, nobody has written so much as a note since, and it is not older than a message may be that is still answered by
     itself, it is answered now, by the same steps. Not by a server that just started, since the one before it may still be answering; and each once by one server: what gets no answer
     then is left to a person. How many were answered */
  const LATE = { up: 120000, after: 60000 }, since = now(), looked = new Map();      // looked: a chat, by its first message → the newest message it had when it was looked at
  async function missed() {
    if (now() - since < LATE.up) return 0;
    const kind = (await engine.ids()).kind.get('PMSWhatsApp'); let n = 0; if (!kind) return 0;
    for (const connId of await pms.holding(LIST)) {
      const st = await keptOf(connId); if (!st || !Object.values(st.n).some(l => l && l.wa && l.ai && l.agent)) continue;
      const r = await pms.reach(connId); if (!r || wiredOf(r.conn) !== 'whatsapp') continue;
      // the chats something was written in lately, by what the connection wrote last: a message, which answers the first one of its chat, or that first one itself
      const rows = await q(`SELECT p.id, p.hashtag, p.creator, p.body, t.newest, t.at FROM (SELECT CASE WHEN l.type = ${REPLY} THEN l.intent_out ELSE l.intent_in END AS head, max(l.intent_in) AS newest, max(CASE WHEN l.type = ${REPLY} THEN l.num END) AS at
          FROM (SELECT * FROM mench.links WHERE creator = $1 ORDER BY id DESC LIMIT 1000) l WHERE l.intent_in IS NOT NULL AND l.entity_out IS NULL AND ((l.type = ${REPLY} AND l.num > $2 AND l.entity_in IS NULL) OR (l.type = ${MENTION} AND l.entity_in = $3 AND l.intent_out IS NULL)) GROUP BY 1) t
        JOIN mench.intents p ON p.id = t.head WHERE p.body IS NOT NULL ORDER BY p.id`, [connId, Math.floor((now() - HOUR.fresh) / 1000), kind]);
      const lately = rows.filter(p => looked.get(N(p.id)) !== N(p.newest) && now() - N(p.at) * 1000 > LATE.after), me = { id: r.conn.creator }; if (lately.length) inbox.forget(me);
      for (const p of lately) {
        const opened = await inbox.thread(r.own, me, p.hashtag), said = ((opened && opened.items) || []).filter(x => x.type === 'msg'), last = said[said.length - 1], age = last ? now() - Date.parse(last.time) : 0;
        if (last && age <= LATE.after) continue;               // only just written: looked at the next time
        if (looked.size > 5000) looked.clear(); looked.set(N(p.id), N(p.newest));
        if (!last || last.way !== 'in' || age >= HOUR.fresh) continue;
        const w = await wiresOf({ intent: p }), num = (await pms.clientFor(connId).then(c => c.numbers())).map(W.number).filter(Boolean).find(x => x.id === w.our); if (!num) continue;
        const id = num.at.id + ':' + (W.phoneOf(w.their) || w.wa), key = connId + ':' + id; if (waiting.has(key) || answering.has(key)) continue;
        const who = String(last.who || ''), called = ' (' + w.their + ')', name = w.their && who.endsWith(called) ? who.slice(0, -called.length) : who === w.their ? '' : who;
        if (await answer(connId, num.at.id, { id, our: w.our, their: w.their, wa: w.wa, name, msgs: [{ words: last.text }] }).catch(e => { log('[msg] a message of connection ' + connId + ' that an update cut off was not answered: ' + String(e && e.message).slice(0, 160)); return false; })) n++;
      }
    }
    return n;
  }

  /* ---------- a call from a service ---------- */
  // Answers { status, type, body } for the HTTP reply. `part`: what follows the connection's address ('sms', 'voice',
  // 'dial' for Twilio; nothing for WhatsApp). `raw`: the body as it arrived. `query`: what the address was asked with.
  const stat = new Map();                                    // connection → { calls, last, written } while the server runs
  const counted = connId => { const s = stat.get(connId) || { calls: 0, last: 0, written: 0 }; if (stat.size > 2000) stat.clear(); stat.set(connId, s); s.calls++; s.last = now(); return s; };
  const NO = (status = 404) => ({ status, type: 'text/plain; charset=utf-8', body: '' });
  async function hooked(token, part, method, headers, raw, query) {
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
    if (driver !== 'twilio' || method !== 'POST' || !['sms', 'voice', 'dial', 'fate'].includes(part)) return NO(part ? 405 : 404);
    let client; try { client = await pms.clientFor(connId); } catch (e) { return NO(503); }
    const params = [...new URLSearchParams(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw || ''))], P = Object.fromEntries(params);
    if (headers['x-twilio-webhooks-signature-settings'] || !T.signed(client.secret(), hookAt(token, part), params, headers['x-twilio-signature'])) { log('[msg] a call to the address of connection ' + connId + ' was not signed with its Twilio Auth Token: refused'); return NO(401); }
    if (P.AccountSid && P.AccountSid !== client.sid) return NO(401);
    const s = counted(connId), our = T.addr(P.To), their = T.addr(P.From);
    if (part === 'fate') {      // what became of a sign-in text (fateAt): delivered or not, and Twilio's own number for why
      later(() => { reach.textFate(connId, { sid: String(P.MessageSid || P.SmsSid || ''), to: T.phoneOf(our), status: String(P.MessageStatus || P.SmsStatus || ''), code: P.ErrorCode }).catch(e => log('[text] what became of a sign-in text was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      return { status: 204, type: 'text/plain; charset=utf-8', body: '' };
    }
    if (part === 'sms') {
      const sid = String(P.MessageSid || P.SmsSid || '');
      later(() => { reach.textSaid(connId, T.phoneOf(their), String(P.Body || '')).catch(e => log('[text] a STOP or a START was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      if (sid && our && their) later(() => { writeTwilio(connId, our, their, { texts: [{ sid, direction: 'inbound', from: their, to: our, body: String(P.Body || ''), num_media: N(P.NumMedia) || 0, status: 'received', date_sent: new Date(now()).toUTCString() }] })
        .then(res => { if (res && res.chains) { s.written++; inbox.forget(); moved(); } }, e => log('[msg] a text for connection ' + connId + ' was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
      return TWIML('');
    }
    const l = lineOf(st, our);
    if (part === 'voice') {
      // passed on to the phone its member gave, which is shown who is calling; told in the thread when it has ended (dial, below)
      if (!l.voice || !realPhone(l.voiceTo)) return TWIML(aloud(Sx('SayThisNumberCannotTakeCallsRightNowPleaseSendA8mg0', "This number cannot take calls right now. Please send a text {message} instead.")) + '<Hangup/>');
      return TWIML('<Dial timeout="25" answerOnBridge="true" action="' + T.xml(hookAt(token, 'dial')) + '" method="POST">' + T.xml(l.voiceTo) + '</Dial>');
    }
    // dial: how the passing on came out
    const how = String(P.DialCallStatus || ''), took = how === 'completed' || how === 'answered', secs = N(P.DialCallDuration) || 0, sid = String(P.CallSid || '');
    if (sid && our && their) later(() => { writeTwilio(connId, our, their, { calls: [{ sid, direction: 'inbound', from: their, to: our, status: 'completed', start_time: new Date(now() - secs * 1000).toUTCString(), duration: secs, way: 'in', legs: [{ status: took ? 'completed' : how || 'no-answer', duration: took ? Math.max(1, secs) : 0 }] }] })
      .then(res => { if (res && res.chains) { s.written++; inbox.forget(); moved(); } }, e => log('[msg] a call for connection ' + connId + ' was not written: ' + String(e && e.message).slice(0, 160))); }, 0);
    return TWIML((took ? '' : aloud(Sx('SaySorryNobodyCouldTakeYourCallPleaseSendATextM57je', "Sorry, nobody could take your call. Please send a text {message} to this number instead."))) + '<Hangup/>');
  }
  // What Meta called with, written: each chat that got something new, then what became of what was sent.
  async function tookMeta(connId, r, st, body, s) {
    for (const part of W.taken(body)) {
      const our = part.our, l = lineOf(st, our);
      if (!l.wa) continue;                                    // a number that is not answered on Mench: what Meta says of it is not for here
      for (const c of part.chats) {
        const raw = { ...c, our, msgs: c.msgs.map(m => ({ ...m, side: m.type === 'reaction' ? 'note' : 'in' })) }, res = await writeChat(connId, raw);      // (a reaction is something that happened: nobody waits for an answer to it)
        if (!res || !res.intents) continue;                     // on the ledger already: Meta calls again when it is not answered in time
        s.written++; inbox.forget(); moved();
        if (l.ai) soon(connId, part.number, raw);
      }
      for (const f of part.fates) {
        if (f.status !== 'failed' || !f.chat) continue;
        await writeChat(connId, { id: f.chat, our, their: f.their, wa: f.wa, name: '', msgs: [{ id: f.id + ':x', at: f.at || now(), side: 'note', how: Sx('SayNotDelivered', "Not delivered"), words: Sx('SayAMessageDidNotReachThem09gw', "{A message} did not reach them{}.", f.why ? ' (' + f.why + ')' : '') }] });
        inbox.forget(); moved();
      }
    }
  }
  const health = () => ({ connections: stat.size, calls: [...stat.values()].reduce((n, x) => n + x.calls, 0), written: [...stat.values()].reduce((n, x) => n + x.written, 0), waiting: waiting.size });

  // Is a phone not to be texted from one of our numbers? It answered STOP, and that number is answered here, so a START would
  // have been heard. Where it is not, Twilio knows better than what was noted here: it is asked, and refuses while the STOP stands
  const heldBack = async (connId, our, their) => await reach.textHeld(connId, their) && !!lineOf(await keptOf(connId), our).sms;
  // The address Twilio tells what became of a text a connection sent, made the first time it is needed
  async function fateAt(connId) { const r = await pms.reach(connId); return hookAt((await ensure(r.own, r.conn.creator, connId)).t, 'fate'); }

  return { send, genieSend, call, about, froms, lines, line, leaving, hooked, health, memberBy, hookAt, fateAt, heldBack, missed };
};
module.exports.realPhone = realPhone;
