// App 3541686 on mench.com: Messages (@Messages). The assistant of a number: what answers a text, a WhatsApp message and a call nobody picked up, where its member switched it on.
// What Mench is, in full: https://mench.com/about
/* One assistant for every line a messaging connection holds (apps/3541686.messaging.js says what is a line, and hands it what came in):

     who answers       Genie AI, with the skills of the space the number belongs to (apps/7704294.js), or one of its member's custom agents with its own (apps/7694826.js), as chosen for the
                       number. Asked with that member's own AI key: Mench pays for no AI. It answers for the space and for nothing else: a connection may serve several, and each of its numbers
                       answers for one of them (answersFor)
     when              a text and a chat message: a few seconds after the person stopped writing. A call: once the phone it is passed on to was not picked up. It writes to nobody first and calls
                       nobody: whatever it sends answers something that came in, and what a machine sent is not answered
     who is writing    in three steps of trust, from their number, the code of their booking and the last name on it (3541686.who.js). What it is told of a home and a stay goes by the step, and so
                       does a skill that says how somebody gets in (#KnowWhatLetsSomebodyIn): it cannot say what it was not told
     it steps back     once one of the team wrote in the conversation or took it over, or it passed it on itself, it is silent there, until somebody gives it back or says the conversation is done
     it passes on      whatever its skill says is for a person: a note in the conversation says why, the conversation waits, and whoever runs the space is told on their phone
     on a call         it says that it is a machine and that what is said is written down. Each turn is a message of the conversation. What only a guest may know is never said aloud: it goes by text to
                       the number itself. Twilio hears and speaks; the code is asked for what comes next within the seconds Twilio waits
     what it is told   the skill #AnswerWhoeverWritesOrCalls, for every line: nothing of it is typed here

   Every answer is an intent of the conversation, written by the AI model that gave it, with what it took. Nothing here has a table of its own. */
'use strict';
const crypto = require('crypto');
const mench = require('../ledger');
const born = require('../born'), often = require('../often'), phrases = require('../phrases'), spaces = require('../spaces'), zones = require('../zones');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const skill = require('../skills').reads({                     // what a model is told, as the ledger has it
  AnswerWhoeverWritesOrCalls: { needs: 'company, number', may: 'call, way, texts, by text, agent, about, skills, withheld, facts, today, proved, known, several, other name, stranger, away, name, member, member name, ours', lists: { turns: 'gap?, them, person?, spoken?, words', 'stays?': 'home, in, out', 'space?': 'words, when?' },
    holds: ['"reply"', '"person"', '"danger"', '"by_text"', '"end"', '"language"'], both: true },
  KnowWhatLetsSomebodyIn: { lines: { 'lets somebody in': '' } } });
const { fit } = require('../conversation');
const { means } = require('../theirwords');                    // who asks to be written to no more, and what a machine sent, in the words the ledger lists
const T = require('./42935'), W = require('./20382');
const { PmsError } = require('./43017');
const { spoken } = require('./3541686'), { REPLY, MENTION } = require('../ids');
const Who = require('./3541686.who');

const N = Number;
const TOLD = require('../numbers')({ all: 'CharactersToldOfAPhoneConversation', short: 'CharactersToldOfAMessageInShort', one: 'CharactersToldOfEachPhoneMessage', skills: 'CharactersOfAllSkills' });      // characters of a conversation it is told, of a message told in short, of any one message, and of all skills
const HOUR = require('../numbers')({ answered: 'AssistantAnswersToOnePersonAnHour', fresh: ['MinutesAGuestMessageIsNew', 60000] });
const CALL = require('../numbers')({ turns: 'TurnsOfACallWithTheAssistant', thinks: ['SecondsACallerWaitsForAnAnswer', 1000], rings: 'SecondsACallRings' });
const AGAIN = require('../numbers')({ times: 'TimesGenieLooksAgain', wait: ['SecondsBeforeGenieLooksAgain', 1000] });      // a message that came while the bookings were still being read is looked at again
const FEATURE = 'GenieGuestReplies';                           // the AI feature Genie AI answers as: who does it for a member is chosen in AI Settings
const tidy = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);
const TONGUE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;             // a language as Twilio takes it: en-US

/* ---------- the rules: pure, no ledger ---------- */
/** What the model answered, read: { reply, person (why it is for one of the team, or ''), danger, bytext, end, language }. What is no JSON is the reply itself, unless it is a broken piece of one */
function readAnswer(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}');
  let j = null; if (a >= 0 && b > a) try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { j = null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return a === 0 || !words ? null : { reply: tidy(words, 3900), person: '', danger: false, bytext: false, end: false, language: '' };
  const yes = v => v === true || /^(true|yes)$/i.test(String(v ?? '')), why = String(j.person === true ? '' : j.person || '').replace(/\s+/g, ' ').trim().replace(/^(0|none)$/i, '').replace(/^(no|null|false)$/i, '').slice(0, 200), language = String(j.language || '').trim();
  return { reply: tidy(typeof j.reply === 'string' ? j.reply : '', 3900), person: why || (yes(j.person) || yes(j.danger) ? Sx('SayTheyNeedAPerson', "They need a person") : ''), danger: yes(j.danger), bytext: yes(j.by_text), end: yes(j.end), language: TONGUE.test(language) ? language : '' };
}
/* Whose turn it is in a conversation, from its messages (`items`, the oldest first): { by: 'assistant' | 'person', why: '' | 'answered' | 'handed' | 'taken', item }.
     ais      the handles of the AI models among who wrote in it, in small letters: what they wrote is no answer of the team
     since    what was written up to this number is over: somebody gave the conversation back, or said it was done (3541686.js, turnOf)
     person   who took it over since, or 0
   What went out through the number by itself, with nobody of Mench behind it, counts as an answer only where it answers something: a notice another app sent first is none */
function whoseTurn(items, { ais = new Set(), since = 0, person = 0 } = {}) {
  let at = null, before = '';
  for (const m of items || []) {
    if (m.type !== 'msg') continue;
    const ai = !!m.by && ais.has(String(m.by.handle).toLowerCase()), counts = N(m.no) > since;
    if (counts && m.handed) at = { by: 'person', why: 'handed', item: m.way === 'note' || !at || at.why !== 'handed' ? m : at.item };
    else if (counts && m.way === 'out' && !ai && (m.by || before === 'in')) at = { by: 'person', why: 'answered', item: m };
    if (m.way !== 'note') before = m.way;
  }
  return person ? { by: 'person', why: 'taken', item: null } : at || { by: 'assistant', why: '', item: null };
}
let secret = { said: '', re: null };
/** Does this say how somebody gets in? By the words of the skill #KnowWhatLetsSomebodyIn */
function letsIn(text) {
  const said = skill.line('KnowWhatLetsSomebodyIn', 'lets somebody in'); if (said !== secret.said) secret = { said, re: phrases.pattern(phrases.listOf(said), 'any') };
  return !!secret.re && secret.re.test(phrases.flat(text));
}

/* ---------- the ledger ---------- */
module.exports = ({ q, pms, inbox, ai, pub, log = () => {}, now = Date.now, moved = () => {}, wait = 4000, pace = 1, later, cancel, sleep, tell = async () => 0, homes = () => ({}),
  keptOf, lineOf, headOf, wiresOf, wiredOf, threadKind, writeTwilio, writeChat, follow, memberBy, heldBack, hookAt, realPhone, holding }) => {
  const { Say } = pub, engine = pms.engine, answered = often(Infinity, { now });
  const whos = Who({ staysBy: async (me, at, ms) => { const { portfolio } = homes(); return portfolio && portfolio.staysBy ? portfolio.staysBy(me, at, ms) : []; }, realPhone });
  const named = async (id, or = '') => { const [u] = id ? await mench.entities(q, { id }, 'name, handle') : []; return (u && (u.name || u.handle)) || or; };
  // how a message went, as its line in brackets says it: what was said on a call is no text to answer
  const HOW = { phone: () => Sx('SayOnThePhone', "On the phone"), text: () => Sx('SayText', "Text"), handed: () => Sx('SayPassedOn', "Passed on"), call: () => Sx('SayCall', "Call") }, aloud = m => m.via === HOW.phone(), called = m => m.via === HOW.call();

  /* ---------- who answers a number, and for whom ---------- */
  // The spaces a connection serves, the first it was given first; one that is its member's alone serves the member
  const serves = conn => { const all = [...new Set([conn.company, ...(conn.spaces || [])].map(N).filter(Boolean))], given = all.filter(id => id !== N(conn.creator)); return given.length ? given : all; };
  /* The space a number answers for: whose homes, skills and people its assistant knows, and whose name a caller hears. The one its member chose, while the connection serves it. Else the first
     that has a home Genie AI is on for, since a connection the site itself sends through stands in the site's space too; else the first */
  async function answersFor(conn, l) {
    const all = serves(conn), { genie } = homes(); if (all.length < 2) return all[0] || 0; if (l && all.includes(N(l.space))) return N(l.space);
    if (genie) for (const id of all) { const p = await genie.place({ id: conn.creator }, id).catch(() => null); if (p && (p.listings || []).length) return id; }
    return all[0];
  }
  // Genie AI's own entity: { id, handle, name, cover }, or null on a ledger that does not hold it
  async function genieIs() { const { genie } = homes(), E = genie ? await genie.entities().catch(() => null) : null, [u] = E && E.app ? await mench.entities(q, { id: E.app }, `id, handle, name, coalesce(cover, '') AS cover`) : []; return u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover } : null; }
  // Whom a member can have answer a number of this space: Genie AI first, then their custom agents. `genie`: it is Genie AI; `told`: how many skills it would be told there
  async function offered(me, space) {
    const { genie, skills } = homes(), g = await genieIs(), agents = await ai.agents.offered(me, space), out = [];
    if (g) { const by = await ai.featureBy(me, FEATURE, true).catch(() => null), p = await genie.place(me, space).catch(() => null), n = p ? (await skills.forSpace(p, p.listings || []).catch(() => [])).length : 0; out.push({ ...g, about: '', model: by ? by.name : '', skills: n, told: n, homes: p ? (p.listings || []).length : 0, genie: true }); }
    return [...out, ...agents];
  }
  // who answers a number, as it was kept: { id, genie: true, name } or { id, agent, name }; null where they are no more
  async function answererOf(me, l) {
    const g = await genieIs(); if (g && N(l.agent) === g.id) return { id: g.id, genie: true, name: g.name, handle: g.handle };
    const agent = (await ai.agents.mine(me)).find(a => a.id === N(l.agent)); return agent ? { id: agent.id, agent, name: agent.name, handle: agent.handle } : null;
  }
  const on = l => !!(l && l.ai && l.agent), texts = (l, driver) => on(l) && !!(driver === 'whatsapp' ? l.wa : l.sms), calls = l => on(l) && !!l.voice;

  /* ---------- one answer ---------- */
  // A conversation as it stands: { me, head, items, turn, ais }, or null where there is none. `me`: the member whose connection it is
  async function standing(r, kind, id) {
    const me = { id: r.conn.creator }, head = await headOf(r, kind, id); if (!head) return null;
    inbox.forget(me);
    const f = await inbox.found(me, head.tag), opened = await inbox.thread(r.own, me, head.tag), items = (opened && opened.items) || [];
    return { me, head, items, ...(await turnIn(f, items)) };
  }
  // the AI models among who wrote these messages, by their handles, and whose turn it is
  async function turnIn(f, items) {
    const by = [...new Set(items.filter(m => m.type === 'msg' && m.by).map(m => m.by.handle))], rows = by.length ? await mench.entities(q, { handle: by }, 'id, handle') : [], of = new Set((rows.length ? await ai.modelsAmong(rows.map(u => N(u.id))) : []).map(u => N(u.id)));
    const ais = new Set(rows.filter(u => of.has(N(u.id))).map(u => String(u.handle).toLowerCase())), since = f && f.row ? await inbox.turnOf(f) : {};
    return { ais, turn: { ...whoseTurn(items, { ais, ...since }), person: since.person || 0 } };
  }
  /* Who writes, and what they may be told of their home and their stay: { who, facts, sure: the stay is proved, may: whether a skill that says this may be told to them }, or null while the bookings
     are still being read (`patient`; else as of somebody nobody knows). `p`: the space whose bookings they are looked for in; `said`: all they wrote */
  async function toldOf(me, p, { phone, said, name = '', call = false, patient = true }) {
    const { portfolio, genie } = homes(); let who = await whos.look({ me, conns: p ? p.conns : null, phone, said, called: name, call }); if (!who) { if (patient) return null; who = Who.tell({}); }
    // the home and the stay, as far as this step goes: a stay that is not proved is known by its days alone, and its home by what anybody may know
    const tells = p ? await genie.tellsFor(p) : [], home = who.stay && who.stay.listing, facts = !home ? null : await portfolio.genieFacts(me, who.step === 'proved' ? { reservation: who.stay.h, tells } : { listing: home.h, tells });
    if (home && !facts && patient) return null;
    // (of a stay that is not proved the two days are told, and nothing of it is asked for)
    if (facts && who.step !== 'proved') { const called = new Map((await portfolio.genieTells()).map(x => [x.key, x.name])); facts.stay = { booked: true, phase: 'during', facts: [['CheckInDate', who.stay.in], ['CheckOutDate', who.stay.out]].filter(([k]) => called.get(k)).map(([k, v]) => [called.get(k), v]) }; }
    const sure = who.step === 'proved'; return { who, facts, sure, may: words => sure || !letsIn(words) };
  }
  /* What it is told, and what it said of it: { got (ai.js, converse), said (readAnswer), who } or { reading: true } while the bookings are still being read.
     `turns`: what was said so far, the oldest first; `call`: they are on the phone; `bytext`: what was asked on a call is answered by text */
  async function ask({ r, space, me, answers, driver, our, their, name = '', turns, ais, call = false, bytext = false, cantext = false, patient = true }) {
    const { genie } = homes(), company = await named(space, Sx('SayThisBusiness10xm', "this business")), p = genie ? await genie.place(me, space).catch(() => null) : null;
    const theirs = turns.filter(m => m.way === 'in').map(m => String(m.text || '')), asked = theirs.slice(-3).join(' '), phone = T.phoneOf(their);
    const x = await toldOf(me, p, { phone, said: theirs.join('\n'), name, call, patient }); if (!x) return { reading: true };
    const { who, facts, sure, may } = x, member = await memberBy(phone), team = !!member && !!space && (await spaces.of({ id: member.id })).opens.has(space);
    const outside = await ai.agents.toldOutside(me, answers.agent || null, space, asked), told = answers.genie && p ? await genie.skillsFor(me, p, facts || { listing: null, stay: null }, asked, { room: TOLD.skills, may })
      : (list => ({ text: list.filter(s => may(s.words)).map(s => '- ' + s.words).join('\n'), kept: list.filter(s => !may(s.words)).length }))(outside.skills);
    const got = await ai.converse(r.own, me, { ...(answers.agent ? { agent: answers.agent } : { feature: FEATURE }), ...skill.both('AnswerWhoeverWritesOrCalls', { company, number: our, call, way: driver === 'whatsapp' ? Sx('SayWhatsApp7zy8', "{WhatsApp}") : Sx('SayTextMessage7555', "text {message}"), texts: cantext, 'by text': bytext,
      agent: answers.agent ? answers.name : '', about: answers.agent ? answers.agent.about : '', skills: told.text, withheld: told.kept, space: outside.space, facts: facts ? await genie.factsFor(me, p, facts, asked) : '', today: facts ? '' : zones.dayIn((await zones.now(q)).site, now()),
      proved: sure, known: who.step === 'number', several: who.several.join(', '), 'other name': who.other, stranger: who.step === 'unknown' && !who.several.length && !who.other, away: who.away, name: who.name || name, member: member && member.handle, 'member name': member && member.name !== member.handle ? member.name : '', ours: team,
      stays: who.stays.map(s => ({ home: s.listing ? s.listing.t : '', in: s.in, out: s.out })),
      turns: fit(turns.map(m => ({ them: m.way === 'in', person: m.way !== 'in' && !(m.ai || (m.by && ais.has(String(m.by.handle).toLowerCase()))), spoken: aloud(m), words: String(m.text || '').slice(0, TOLD.one), ideas: [] })), TOLD).intents.map(m => ({ gap: m.gap || '', them: m.them, person: m.person, spoken: m.spoken, words: m.words })) }) });
    return { got, said: got.error ? null : readAnswer(got.text), who, company };
  }
  const signed = got => ({ at: now(), by: { entity: got.by.id }, who: got.app.name + ' (' + got.model + ')', lines: got.lines });
  // One message of a conversation, written: through Twilio's shape or WhatsApp's
  const write = (at, msg) => (at.driver === 'whatsapp' ? writeChat(at.connId, { ...at.chat, msgs: [msg] }) : writeTwilio(at.connId, at.our, at.their, { said: [{ how: HOW.text(), ...msg }] }));
  const noted = () => 'ai:' + crypto.randomBytes(8).toString('hex');

  /* It passes the conversation on: a note says why, it waits for one of the team, and whoever runs the space is told on their phone, with the member whose connection it is */
  async function passOn(at, r, space, head, msg, said, who) {
    await write(at, { ...msg, at: now(), id: noted(), side: 'note', how: HOW.handed(), lines: [...await steppedBack()], words: '(' + (said.danger ? Sx('SayDangerPassedOnToOneOfYou42j9', "Danger. Passed on to one of you: {}", said.person) : Sx('SayPassedOnToOneOfYou15m8', "Passed on to one of you: {}", said.person)) + ')' });
    inbox.forget(); moved();
    const p = await spaces.now(), run = [...spaces.runners(p, space, false)], team = [...new Set([...(run.length ? run : [...spaces.runners(p, space)]), r.conn.creator].map(N))].filter(Boolean), to = homes().page ? await homes().page(head ? head.tag : '') : '/', from = (who && who.name) || at.name || at.their || Sx('SaySomeoneOnWhatsApp2loc', "Someone on {WhatsApp}");
    for (const id of team) Promise.resolve(tell(id, { title: said.danger ? Sx('SayDangerNeedsSomebodyNow99z5', "Danger: {} needs somebody now", from) : Sx('SayNeedsAPerson67pj', "{} needs a person", from), body: said.person, to, tag: 'p' + (head ? head.id : at.connId) })).catch(() => {});
    log('[msg] the assistant of connection ' + at.connId + ' passed a conversation on' + (said.danger ? ': danger' : ''));
  }
  // the line that says it stepped back, by the handle that entity has today
  async function steppedBack() { const id = N((await born.idsOf(q, ['AssistantSteppedBack'])).assistantsteppedback) || 0, [u] = id ? await mench.entities(q, { id }, 'handle') : []; return u ? ['@' + u.handle] : []; }

  /* ---------- a text or a chat message ---------- */
  const waiting = new Map(), answering = new Map();          // a conversation → the timer that answers it once the person has stopped writing; and how many answers to it are under way
  // `at`: { connId, driver, our, their, id (the thread's record), chat (WhatsApp: as it came in), from (WhatsApp: Meta's id of the number), name }
  function soon(at, tries = 0) {
    const key = at.connId + ':' + at.id, had = waiting.get(key);
    if (had) cancel(had);
    if (waiting.size > 5000) waiting.clear();
    waiting.set(key, later(() => { waiting.delete(key); answer(at, { tries }).catch(e => log('[msg] the assistant of connection ' + at.connId + ' did not answer: ' + String(e && e.message).slice(0, 160))); }, tries ? AGAIN.wait * pace : wait));
  }
  // Whether something was sent, or written that says why not
  async function answer(at, how = {}) {
    const key = at.connId + ':' + at.id; answering.set(key, (answering.get(key) || 0) + 1);
    try { return await answerNow(at, how); } finally { if (answering.get(key) > 1) answering.set(key, answering.get(key) - 1); else answering.delete(key); }
  }
  async function answerNow(at, { tries = 0, bytext = false }) {
    const { connId, driver, our, their } = at, r = await pms.reach(connId), st = r ? await keptOf(connId) : null, l = lineOf(st, our), kind = threadKind(driver);
    if (!r || !(bytext ? on(l) : texts(l, driver)) || (await pms.permOf(connId, kind)) !== 'write') return false;
    if (driver === 'twilio' && (!realPhone(their) || await heldBack(connId, our, their))) return false;      // a short code, a name in place of a number, and whoever answered STOP
    const c = await standing(r, kind, at.id); if (!c) return false;
    const turns = spoken(c), last = turns[turns.length - 1]; if (!last) return false;
    if (!bytext && (last.way !== 'in' || aloud(last) || called(last) || means('stop', last.text, true) || means('robot', last.text))) return false;      // answered since; said on a call; and what a machine sent, or somebody who says stop, is left alone
    if (c.turn.by === 'person' && !bytext) { log('[msg] the assistant of connection ' + connId + ' is silent in a conversation: ' + (c.turn.why === 'handed' ? 'it was passed on' : 'one of the team answers it')); return false; }
    if (!answered(connId + ':' + at.id, HOUR.answered)) { log('[msg] the assistant of connection ' + connId + ' has answered one person ' + HOUR.answered + ' times this hour: it leaves the rest to a person'); return false; }
    const answers = await answererOf(c.me, l), space = await answersFor(r.conn, l); if (!answers) { log('[msg] who answered connection ' + connId + ' is no more: a person answers'); return false; }
    const x = await ask({ r, space, me: c.me, answers, driver, our, their, name: at.name, turns, ais: c.ais, bytext, patient: tries < AGAIN.times });
    if (x.reading) { if (!bytext) soon(at, tries + 1); else later(() => answer(at, { bytext, tries: tries + 1 }).catch(() => {}), AGAIN.wait * pace); return false; }
    const { got, said, who, company } = x;
    if (got.error && got.held) {      // a guardrail of its member held the answer back (guard.js): nothing is sent, and what it took is written as a note of the thread
      await write(at, { ...signed(got), id: noted(), side: 'note', how: Sx('SayNotSent', "Not sent"), words: '(' + got.error + ')' });
      inbox.forget(); moved();
      log('[msg] the assistant of connection ' + connId + ' wrote an answer that a guardrail of its member held back');
      return true;
    }
    if (got.error) { log('[msg] the assistant of connection ' + connId + ' gave no answer: ' + String(got.error).slice(0, 160)); return false; }
    const msg = signed(got); if (!said) { log('[msg] the assistant of connection ' + connId + ' gave an answer that cannot be read'); return false; }
    // somebody of the team answered while it was thinking: theirs stands
    const now$ = await standing(r, kind, at.id); if (now$ && now$.turn.by === 'person' && !bytext) return false;
    if (said.reply) {
      // its first message says what it is; after that the conversation has said it
      const known = turns.some(m => m.way === 'out' && !aloud(m) && m.by && c.ais.has(String(m.by.handle).toLowerCase())), words = tidy((known ? '' : Sx('SayThisIsTheAutomatedAssistantOf5toc', "This is the automated assistant of {}.", company) + ' ') + said.reply, driver === 'whatsapp' ? 3900 : 1500);
      let id = '', why = '';
      try { const client = await pms.clientFor(connId), sent = await client.send(driver === 'whatsapp' ? { from: at.from, to: their, wa: at.chat && at.chat.wa, body: words } : { from: our, to: their, body: words }); id = String((sent && (sent.id || sent.sid)) || ''); if (!id) why = Sx('SayItCouldNotBeSent97s6', "it could not be sent"); }
      catch (e) { why = e instanceof PmsError || e instanceof Say ? e.message : Sx('SayItCouldNotBeSent97s6', "it could not be sent"); }
      // written either way, with what it took: an answer that was not sent is a note of the thread, and says why
      await write(at, id ? { ...msg, id, side: 'out', words, ...(c.turn.why === 'handed' ? { lines: [...msg.lines, ...await steppedBack()] } : {}) } : { ...msg, id: noted(), side: 'note', how: Sx('SayNotSent', "Not sent"), words: Sx('SayTheAssistantWroteThisAndItWasNotSent8e48', "(The assistant wrote this, and it was not sent: {})", why) + '\n' + words });
      if (id && driver === 'twilio') follow(connId, our, their, id);
      log('[msg] the assistant of connection ' + connId + (id ? ' answered a ' + (driver === 'whatsapp' ? 'chat' : 'text') : ' wrote an answer that was not sent'));
      msg.lines = [];                                         // (what it took is said once)
    }
    if (said.person && c.turn.by !== 'person') await passOn(at, r, space, c.head, msg, said, who);
    inbox.forget(); moved();
    return !!(said.reply || said.person);
  }

  // Somebody gave conversations back: what waits in them for an answer is answered now, where it is no older than a message may be that is answered by itself. `f`: as inbox.found gives one
  async function givenBack(r, f, items) {
    const driver = wiredOf(r.conn), last = [...items].reverse().find(m => m.type === 'msg' && m.way !== 'note'); if (!driver || !last || last.way !== 'in' || now() - Date.parse(last.time) >= HOUR.fresh) return false;
    const at = await lineAt(r.conn.id, driver, await wiresOf(f), items); if (!at) return false;
    soon(at); return true;
  }

  /* What nobody answered. A person's message waits a few seconds, until they have stopped writing, and then for the model: all of it in the memory of the server it came to. What that
     server had not answered when it stopped stands on the ledger, and nobody is at it. So with every look for what an update of the site cut off (server.js, answersDue) the conversations
     an assistant answers are looked at: where theirs is the last word, nobody has written so much as a note since, and it is not older than a message may be that is still answered by
     itself, it is answered now, by the same steps. Not by a server that just started, since the one before it may still be answering; and each once by one server: what gets no answer
     then is left to a person. How many were answered */
  const LATE = { up: 120000, after: 60000 }, since = now(), looked = new Map();      // looked: a conversation, by its first message → the newest message it had when it was looked at
  async function missed() {
    if (now() - since < LATE.up) return 0;
    const kinds = (await engine.ids()).kind; let n = 0;
    for (const connId of await holding()) {
      const st = await keptOf(connId), r = st && Object.values(st.n).some(on) ? await pms.reach(connId) : null, driver = r ? wiredOf(r.conn) : '', kind = driver ? kinds.get(threadKind(driver)) : 0; if (!kind || !Object.values(st.n).some(l => texts(l, driver))) continue;
      // the conversations something was written in lately, by what the connection wrote last: a message, which answers the first one of its thread, or that first one itself
      const rows = await q(`SELECT p.id, p.hashtag, p.creator, p.body, t.newest, t.at FROM (SELECT CASE WHEN l.type = ${REPLY} THEN l.intent_out ELSE l.intent_in END AS head, max(l.intent_in) AS newest, max(CASE WHEN l.type = ${REPLY} THEN l.num END) AS at
          FROM (SELECT * FROM mench.links WHERE creator = $1 ORDER BY id DESC LIMIT 1000) l WHERE l.intent_in IS NOT NULL AND l.entity_out IS NULL AND ((l.type = ${REPLY} AND l.num > $2 AND l.entity_in IS NULL) OR (l.type = ${MENTION} AND l.entity_in = $3 AND l.intent_out IS NULL)) GROUP BY 1) t
        JOIN mench.intents p ON p.id = t.head WHERE p.body IS NOT NULL ORDER BY p.id`, [connId, Math.floor((now() - HOUR.fresh) / 1000), kind]);
      const lately = rows.filter(p => looked.get(N(p.id)) !== N(p.newest) && now() - N(p.at) * 1000 > LATE.after), me = { id: r.conn.creator }; if (lately.length) inbox.forget(me);
      for (const p of lately) {
        const opened = await inbox.thread(r.own, me, p.hashtag), said = ((opened && opened.items) || []).filter(x => x.type === 'msg'), last = said[said.length - 1], age = last ? now() - Date.parse(last.time) : 0;
        if (last && age <= LATE.after) continue;               // only just written: looked at the next time
        if (looked.size > 5000) looked.clear(); looked.set(N(p.id), N(p.newest));
        if (!last || last.way !== 'in' || age >= HOUR.fresh) continue;
        const w = await wiresOf({ intent: p }), at = await lineAt(connId, driver, w, said); if (!at) continue;
        const key = connId + ':' + at.id; if (waiting.has(key) || answering.has(key)) continue;
        if (await answer(at).catch(e => { log('[msg] a message of connection ' + connId + ' that an update cut off was not answered: ' + String(e && e.message).slice(0, 160)); return false; })) n++;
      }
    }
    return n;
  }
  // what their service calls them, by what their newest message says of whom it is from: "Dana (+1 604 555 0123)". '' where it is the number alone
  const nameFor = (items, their) => { const last = [...items].reverse().find(m => m.type === 'msg' && m.way === 'in'), who = String((last && last.who) || ''), tail = ' (' + their + ')'; return their && who.endsWith(tail) ? who.slice(0, -tail.length) : who === their ? '' : who; };
  // where a conversation is answered, from what its first intent keeps: as `soon` takes it, or null where the number is not the account's any more
  async function lineAt(connId, driver, w, items) {
    if (driver === 'twilio') return w.our && w.their ? { connId, driver, our: w.our, their: w.their, id: w.our + '|' + w.their } : null;
    const num = (await pms.clientFor(connId).then(c => c.numbers())).map(W.number).filter(Boolean).find(x => x.id === w.our); if (!num) return null;
    const name = nameFor(items, w.their), id = num.at.id + ':' + (W.phoneOf(w.their) || w.wa);
    return { connId, driver, our: w.our, their: w.their, id, name, from: num.at.id, chat: { id, our: w.our, their: w.their, wa: w.wa, name } };
  }

  /* ---------- a call ----------
     Twilio asks what comes next after everything that happens on a call, and waits some seconds for it. What was said is told by its address (`turn`: which turn it is, `quiet`: how often
     nothing was heard, `held`: how long the caller has waited, `lang`: the language it listens for), so that any server can go on with it; what the call holds is kept in memory, and read from
     the ledger again where another server took it. */
  const onCalls = new Map();                                    // a call → { at, r, l, space, me, answers, turns, ais, saving, thinking: Map(turn → its answer), told: Set(the turns whose answer was said), handed }
  const SILENT = 2, HOLD = 4000, HOLDS = 9000, UNHEARD = 45000;      // it hangs up when this often in a row nothing was heard; how long the first answer to Twilio waits for the model, and each that follows (Twilio gives up after 15 seconds); after how long nobody asks for an answer any more
  const inTime = (work, ms) => Promise.race([work, sleep(ms).then(() => null)]);
  async function callOf(connId, our, their, sid) {
    const had = onCalls.get(sid); if (had) return had;
    const r = await pms.reach(connId), l = r ? lineOf(await keptOf(connId), our) : {}; if (!r || !calls(l)) return null;
    const at = { connId, driver: 'twilio', our, their, id: our + '|' + their }, me = { id: r.conn.creator }, answers = await answererOf(me, l); if (!answers) return null;
    const space = await answersFor(r.conn, l), hidden = !realPhone(T.phoneOf(their)) || means('hidden', their.replace(/^\+/, ''), true), c = hidden ? null : await standing(r, 'PMSTexts', at.id).catch(() => null);      // (who hides their number shares one conversation with all who do: none is told what another said)
    const x = { at, r, l, space, me, answers, hidden, turns: c ? spoken(c).filter(m => !called(m)) : [], ais: c ? c.ais : new Set(), tag: c ? c.head : null, turn: c ? c.turn : null, company: await named(space, Sx('SayThisBusiness10xm', "this business")), saving: Promise.resolve(), thinking: new Map(), told: new Set(), handed: false, waits: !!c && c.turn.why === 'handed', since: now() };
    for (const [k, v] of onCalls) if (now() - v.since > 3600000) onCalls.delete(k);
    onCalls.set(sid, x);
    return x;
  }
  // what is written of a call, one after the other
  const saves = (x, msg) => { x.saving = x.saving.then(async () => { const m = await msg(); return writeTwilio(x.at.connId, x.at.our, x.at.their, { said: [{ how: HOW.phone(), ...m }] }); }).then(() => { inbox.forget(); moved(); }, e => log('[msg] a turn of a call for connection ' + x.at.connId + ' was not written: ' + String(e && e.message).slice(0, 160))); };
  // a turn of a call, kept for the model at once and written behind it, one after the other. (`more`: said after the call was passed on: it goes on waiting for one of the team)
  function turned(x, id, side, words, { more = false, ...msg } = {}) {
    x.turns.push({ way: side, text: words, via: HOW.phone(), ai: side === 'out' });
    const at = now(); saves(x, async () => ({ ...msg, at, id, side, words, ...(more ? { lines: [...(msg.lines || []), ...await steppedBack()] } : {}) }));
  }
  const heard = (x, turn, quiet, lang) => '?' + new URLSearchParams({ turn, quiet, ...(lang ? { lang } : {}) });
  const listens = (x, token, words, { turn, quiet = 0, lang = '' }) => T.listen(hookAt(token, 'talk') + heard(x, turn, quiet, lang), words, lang);
  // the first thing a caller hears once nobody picked up: a note of whoever answers, for it answers nothing yet, and who hangs up then waits to be called back. null: no assistant answers the calls of this number
  async function greets(connId, token, our, their, sid) {
    const x = await callOf(connId, our, their, sid); if (!x) return null;
    const words = Sx('SayYouHaveReachedNobodyCanComeToThePhoneRightNo0kcy', "You have reached {}. Nobody can come to the phone right now, so you are talking to the automated assistant, and what is said is written down. How can I help?", x.company);
    if (!x.greeted) { x.greeted = true; known(x.me, x.r, { our, their }, []).catch(() => {});      // (the bookings are looked up while they listen to it, so the first answer does not wait for them)
       const at = now(); saves(x, () => ({ at, id: sid + ':0:out', side: 'note', by: { entity: x.answers.id }, who: x.answers.name, words })); }
    return listens(x, token, words, { turn: 1 });
  }
  // a caller said something, or nothing
  async function talk(connId, token, our, their, sid, words, state, over = false) {
    const x = await callOf(connId, our, their, sid); if (x && over) { const left = tidy(words, 2000), n = Math.max(1, N(state.turn) || 1); if (left && !x.thinking.has(n)) turned(x, sid + ':' + n + ':in', 'in', left); return ''; }      // (they hung up: what they said last is written down)
    if (!x) return T.say(Sx('SayThisNumberCannotTakeCallsRightNowPleaseSendA8mg0', "This number cannot take calls right now. Please send a text {message} instead.")) + T.hangup();
    const turn = Math.max(1, N(state.turn) || 1), quiet = N(state.quiet) || 0, lang = TONGUE.test(String(state.lang || '')) ? String(state.lang) : '', said = tidy(words, 2000);
    if (!said) return quiet + 1 >= SILENT ? T.say(Sx('SayICannotHearYouPleaseSendATextMessageToThisNu22i1', "I cannot hear you. Please send a text {message} to this number instead. Goodbye."), lang) + T.hangup() : listens(x, token, Sx('SaySorryIDidNotHearThatCouldYouSayItAgain7glp', "Sorry, I did not hear that. Could you say it again?"), { turn, quiet: quiet + 1, lang });
    if (!x.thinking.has(turn)) { turned(x, sid + ':' + turn + ':in', 'in', said); think(x, sid, turn); }
    return goesOn(x, token, sid, turn, lang, 0, HOLD);
  }
  // the model is asked for the next thing to say. What it said stands in the conversation once Twilio is told to say it: whoever hung up meanwhile never heard it
  function think(x, sid, turn) {
    x.thinking.set(turn, (async () => {
      const cantext = !x.hidden && (await pms.permOf(x.at.connId, 'PMSTexts')) === 'write' && !(await heldBack(x.at.connId, x.at.our, x.at.their));
      const { got, said, who } = await ask({ r: x.r, space: x.space, me: x.me, answers: x.answers, driver: 'twilio', our: x.at.our, their: x.at.their, turns: x.turns, ais: x.ais, call: true, cantext, patient: false });
      if (got.error || !said || !said.reply) { log('[msg] the assistant of connection ' + x.at.connId + ' had nothing to say on a call: ' + String((got && got.error) || 'its answer cannot be read').slice(0, 160)); return { lost: true }; }
      const out = { ...said, msg: signed(got), who, bytext: said.bytext && cantext };
      later(() => { if (!x.told.has(turn)) { x.told.add(turn); saves(x, () => ({ ...out.msg, at: now(), id: noted(), side: 'note', words: '(' + Sx('SayTheyHadHungUpBeforeThisWasSaid', "They had hung up before this was said") + ')\n' + said.reply })); if (out.person) passed(x, out); } }, UNHEARD * pace);
      return out;
    })().catch(e => { log('[msg] the assistant of connection ' + x.at.connId + ' gave no answer on a call: ' + String(e && e.message).slice(0, 160)); return { lost: true }; }));
  }
  // a call is passed on once, however often its caller asks
  function passed(x, said) {
    if (x.handed) return; x.handed = true;
    x.saving = x.saving.then(async () => passOn(x.at, x.r, x.space, await headOf(x.r, 'PMSTexts', x.at.id), { ...(said.msg || { by: null, who: '' }), lines: [] }, said, said.who)).catch(e => log('[msg] a call of connection ' + x.at.connId + ' was not passed on: ' + String(e && e.message).slice(0, 160)));
  }
  // it is told what to say: written as said, once
  function says(x, sid, turn, said) {
    if (x.told.has(turn)) return; x.told.add(turn);
    turned(x, sid + ':' + turn + ':out', 'out', said.reply, x.handed || x.waits ? { ...said.msg, more: true } : said.msg); if (said.person) passed(x, said);
    if (said.bytext) x.saving = x.saving.then(() => { answer(x.at, { bytext: true }).catch(e => log('[msg] the assistant of connection ' + x.at.connId + ' did not send what it said it would: ' + String(e && e.message).slice(0, 160))); });
  }
  // what comes next on a call: the answer, or a moment more
  async function goesOn(x, token, sid, turn, lang, held, ms) {
    const said = await inTime(x.thinking.get(turn), ms), spent = held + ms, tongue = (said && said.language) || lang;
    if (!said && spent < CALL.thinks) return (held ? '' : T.say(Sx('SayOneMomentPlease9q39', "One moment, please."), lang)) + T.goOn(hookAt(token, 'wait') + '?' + new URLSearchParams({ turn, held: spent, ...(lang ? { lang } : {}) }));
    if (!said || said.lost) {      // nothing came: somebody calls back, and the conversation waits for them
      passed(x, { person: Sx('SayTheAssistantHadNoAnswerOnACall2n85', "the assistant had no answer on a call"), danger: false });
      return T.say(Sx('SayIAmSorryICannotAnswerThatRightNowIHavePassed4o18', "I am sorry, I cannot answer that right now. I have passed it on, and somebody will get back to you. Goodbye."), lang) + T.hangup();
    }
    says(x, sid, turn, said);
    // danger: the phone rings once more, with nobody waiting for a machine
    if (said.danger && realPhone(x.l.voiceTo)) return T.say(said.reply, tongue) + T.ring(x.l.voiceTo, { to: hookAt(token, 'dial') + '?again=1', screen: hookAt(token, 'screen') + '?danger=1&for=' + x.space, seconds: CALL.rings });
    if (said.end) return T.say(said.reply, tongue) + T.hangup();
    if (turn >= CALL.turns) return T.say(said.reply + ' ' + Sx('SayIHaveToEndThisCallHerePleaseSendATextMessage6mqi', "I have to end this call here. Please send a text {message} to this number if there is more. Goodbye."), tongue) + T.hangup();
    return listens(x, token, said.reply, { turn: turn + 1, lang: tongue });
  }
  async function goOn(connId, token, our, their, sid, state) {
    const x = await callOf(connId, our, their, sid), turn = Math.max(1, N(state.turn) || 1), lang = TONGUE.test(String(state.lang || '')) ? String(state.lang) : ''; if (!x) return T.hangup();
    if (!x.thinking.has(turn)) think(x, sid, turn);             // (the server that was asked is gone: this one asks again, with what was written down)
    return goesOn(x, token, sid, turn, lang, Math.max(1, N(state.held) || 0), HOLDS);
  }

  /* ---------- for the page of a conversation ---------- */
  // whether an assistant answers a conversation, who, and whose turn it is. `f`: the thread as inbox.found gives it for whoever looks; `items`: as inbox.thread does
  async function stands(f, r, wires, driver, items) {
    const l = lineOf(await keptOf(r.conn.id), wires.our), by = on(l) && (texts(l, driver) || calls(l)) ? await answererOf({ id: r.conn.creator }, l) : null; if (!by) return null;
    const { turn } = await turnIn(f, items), [u] = turn.person ? await mench.entities(q, { id: turn.person }, 'handle, name') : [];
    return { name: by.name, handle: by.handle, texts: texts(l, driver), calls: calls(l), answers: turn.by === 'assistant', why: turn.why, who: u ? u.name || u.handle : turn.item && turn.item.by ? turn.item.by.name : '', at: turn.item ? turn.item.time : null, said: turn.why === 'handed' && turn.item ? turn.item.text : '' };
  }
  /* What Genie AI drafts an answer from, for one of the team to send, where no assistant answers a conversation by itself (apps/7704294.js, look): { space, facts, may }, as far as whoever writes may be told,
     or { none } where nothing is drafted: a machine wrote it or it says stop ('quiet'), an assistant answers it, nobody knows the number ('stranger'), or the bookings are still being read ('reading') */
  async function drafting(f, r, wires, driver, items) {
    const me = { id: r.conn.creator }, l = lineOf(await keptOf(r.conn.id), wires.our), all = spoken({ items }), last = all[all.length - 1], { genie } = homes();
    if (!last || last.way !== 'in' || aloud(last) || called(last) || means('stop', last.text, true) || means('robot', last.text)) return { none: 'quiet' };
    if (texts(l, driver) && (await turnIn(f, items)).turn.by === 'assistant') return { none: 'assistant' };
    const p = genie ? await genie.place(me, await answersFor(r.conn, l)).catch(() => null) : null; if (!p) return { none: 'space' };
    const x = await toldOf(me, p, { phone: T.phoneOf(wires.their), said: all.filter(m => m.way === 'in').map(m => m.text).join('\n'), name: nameFor(items, wires.their) });
    return !x ? { none: 'reading' } : !x.facts ? { none: 'stranger' } : { space: p.id, facts: x.facts, may: x.may };
  }
  // who is on the other side, as far as the bookings this member reads say: { step, name, several, other, stays: [{ h, home, homeName, in, out }] }, or null
  async function known(me, r, wires, items) {
    const { genie } = homes(), p = genie ? await genie.place(me, await answersFor(r.conn, lineOf(await keptOf(r.conn.id), wires.our))).catch(() => null) : null; if (!p) return null;
    const who = await whos.look({ me, conns: p.conns, phone: T.phoneOf(wires.their), said: items.filter(m => m.type === 'msg' && m.way === 'in').map(m => m.text).join('\n'), called: nameFor(items, wires.their), wait: 1200 }).catch(() => null);
    return !who || (who.step === 'unknown' && !who.several.length) ? null : { step: who.step, name: who.name, several: who.several, other: who.other, stays: who.stays.slice(0, 4).map(s => ({ h: s.h, home: s.listing ? s.listing.h : '', homeName: s.listing ? s.listing.t : '', in: s.in, out: s.out })) };
  }
  return { offered, serves, answersFor, on, texts, calls, soon, answer, missed, givenBack, greets, talk, goOn, stands, known, drafting, waiting: () => waiting.size, busy: (connId, id) => waiting.has(connId + ':' + id) || answering.has(connId + ':' + id) };
};
Object.assign(module.exports, { readAnswer, whoseTurn, letsIn });
