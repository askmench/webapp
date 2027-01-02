// App 3541686 on mench.com: Messages (@Messages). One inbox: every conversation of a member, whoever and whatever it is with.
//
// Two kinds of conversation stand in one list. A member's own, with a person, a few people, an AI model, a space or an app, are gathered in
// 3541686.own.js. This file holds the ones a connection brought in, with a guest, by email or by text, and the list of both.
// A conversation with a guest, an email thread and a guest's review are each a thread of intents on Mench
// (apps/3900164.pmsimport.js): the first intent starts it and stands for the whole, every later one answers that one, and each is
// written in the name of whoever sent it. This file reads them back for a member, and is where a person says one is done.
// Nothing here has a table of its own.
//
//   whose             a thread is read by the member who made its connection, and by the members of the company that
//                     connection imports for (apps/3900164.js, readable): the same rule as everything else a connection brings in
//   its source        the connection its intents are limited to. Messages filters by it: two Guesty accounts and a mailbox
//                     are three sources
//   newest first      by its newest message: the reply to its first intent with the highest number, which is the second it was
//                     sent (listorder.js, NEWEST). A thread that gets a new message goes to the top
//   pending or done   whether a thread is pending is said by rules on Mench (apps/7949897.js), from what is so of it: whoever is on its other side spoke last, or asked for a booking, and how many days ago; a
//                     review came (since @ActionsThatCount came to be); somebody said that it is pending. Answered, it is done by itself.
//                     Done by hand is a reference of its first intent to @PMSConversationDone, which goes when the other side writes again. Only a
//                     person signed in on the site sets it or takes it away: this file refuses an API key, nothing that runs by itself calls it,
//                     and no AI is given a way to
//   what happened     a booking made, asked for, moved or called off comes from the PMS as a line of its log, among the messages. Which of these a line
//                     is, #KnowWhatOtherServicesMean says (theirwords.js). It is shown as an action between the messages (3541686.page.actions.js), and
//                     so are the check-in and the check-out once they are past, and the review of the same reservation, which is no row of its own then
//   what is said      it stands on a list for whoever says so, as a conversation of a member's own does (3541686.marks.js), the newest of those who read its connection standing: read (the second it was
//   of one            read, or 0: unread; a newer message, or a snooze that ran out, makes it unread again), a priority, snoozed (neither pending nor done until its time comes or they write again, and pending
//                     after). The star is each member's own. Two are said of a guest's alone: @ConversationAssigned (from a team entity Genie is on for, or from whoever took the assignment away) and
//                     @ConversationAnswered (whether its assistant answers, or one of the team does: apps/3541686.assistant.js)
//   where they write  the channels its first intent names (Airbnb), and those it stands on @MessagesChannels for: another way whoever is on the other side wrote by (email, a text, WhatsApp;
//                     apps/3900164.pmsimport.js)
//   summaries and     what a member's own AI app made of a thread, kept as an intent limited as the thread is, tied to it by a link
//   translations      of the list @ConversationAside from that intent to the thread, for what it is (asideLink)
//   what is trusted   an intent counts as a connection's own only where that connection wrote the line that names its kind
//                     (for a first intent) or its message (for a later one). An intent somebody else wrote to look like one,
//                     or an answer a stranger tacked on, is not read
//   kept              a member's list holds until something is written that is about one of its threads, or a rule or a list it goes by says something else (memory.js)
'use strict';
const mench = require('../interactions');
const together = require('../together');
const { wasPut } = require('../listed'), { made } = require('../memory');
const marksOf = require('./3541686.marks');                // what is said of a conversation: read, starred, snoozed
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ SummarizeAGuestConversation: { needs: 'messages', may: 'language, title, app', both: true }, ShowAMessageOfAConversation: { needs: 'words', may: 'time, from them, a note, to them, who' }, TranslateAGuestConversation: { needs: 'language', holds: ['"messages"', '"n"', '"text"'] } });      // what a model is told, as Mench has it
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const spaces = require('../spaces'), { may, through } = require('../rights');      // who opens a space, those above it among them; and who was given a key action
const M = require('./3900164.pmsmodel');
const went = require('./3900164.went');                    // which way each message went, as a link says it
const { means } = require('../theirwords');         // what a line of a PMS's log says happened
const bookings = require('./3900264.bookings');            // whether a stay was confirmed
const viewsOf = require('./3541686.views');                // the views a member made for themselves
const findsOf = require('./3541686.find');                 // the conversations that hold some words
const fixedOf = require('./3541686.fixed');               // the tasks made of what a guest wrote that are done
const N = Number;
const { MENTION, INCLUDES_ANY: ONLY, INCLUDE, PIN_ENTITY, REPLY, LISTED_INTENT: LISTED } = require('../ids');
const WAYS = { '←': 'in', '→': 'out', '•': 'note' };
const TURN = require('../named')({ assistant: 'AssistantAnswersHere', person: 'PersonAnswersHere' });      // who answers a conversation an assistant may answer, as whoever pressed it said

// An intent of a thread as it was written, taken apart: the line in brackets that opens its words says which way it went and
// what its service said of it (when, who, how); the rest is what was said. `title` is the first line of the intent.
function read(text) {
  const t = String(text || '').replace(/⁠/g, ''), cut = t.indexOf('\n\n'), head = cut < 0 ? t : t.slice(0, cut);
  let body = cut < 0 ? '' : t.slice(cut + 2).replace(/\n@\d+\s*$/, '').trim();      // the last line may name the language the site read it in
  const m = /^\[([^\]\n]*)\]\n?/.exec(body), said = m ? m[1].trim() : '', way = WAYS[said[0]] || '', parts = (way ? said.slice(1) : said).split(' · ').map(x => x.trim()).filter(Boolean);
  if (m) body = body.slice(m[0].length);
  const timed = parts.length && /^\d{4}-\d\d-\d\d/.test(parts[0]);
  return { title: head.split('\n')[0].trim(), way: way || 'out', who: parts[timed ? 1 : 0] || '', via: parts.slice(timed ? 2 : 1).join(' · '), words: body.trim() };
}

/** How somebody is reached, for whoever is not told it (the key action @MayReadContacts, rights.js): of a phone number its last four digits stand, and of an address nothing. For what this site wrote itself of whom a conversation is with;
    what somebody wrote in one stays as they wrote it. Pure */
const hush = text => String(text || '').replace(/\+\d{7,15}(?!\d)/g, x => '•••• ' + x.slice(-4)).replace(/[^\s<>()",;]+@[^\s<>()",;]+\.[^\s<>()",;]+/g, '••••');
/** The same of an intent a connection brought in, as it is kept: its first lines, and the line that says who wrote it (read). Pure */
const hushed = body => { const t = String(body || ''), cut = t.indexOf('\n\n'), head = cut < 0 ? t : t.slice(0, cut); return hush(head) + (cut < 0 ? '' : t.slice(cut).replace(/^(\s*)(\[[^\]\n]*\])/, (all, gap, line) => gap + hush(line))); };

// What a line of a PMS's log says happened, as the menus of what counts call it (3541686.menus.js), or '' where it is none of these
const HAPPENED = [['silent', 'silent'], ['hush', 'hush'], ['wanted', 'asked'], ['booked', 'booked'], ['dates', 'dates'], ['guests', 'guests'], ['status', 'status']];
const happened = text => { const bare = String(text || '').replace(/^[\s([]+|[\s)\].]+$/g, ''); return (HAPPENED.find(([line]) => means(line, bare, line === 'silent')) || ['', ''])[1]; };      // (in brackets, as a message with no words is written)
/* Whether whoever is on the other side of a thread still waits, from its messages, the newest first: { way, by (0: the connection itself wrote it, as it does a line of the log), at, words, handed (its assistant passed it on) }.
   Gives { way: who spoke last, 'in' or 'out', at, wait: they wait, what: the line of the log that waits, if it is one }. Pure. `counts`: the actions that count as new */
function endOf(items, counts = new Set()) {
  let decided = false;                                        // a booking asked for was made or called off since
  for (const m of items) {
    if (m.handed) return { way: 'in', at: m.at, wait: true, what: 'handed' };      // (the assistant passed it on: it waits for one of the team until they answer)
    if (m.way !== 'note') return { way: m.way, at: m.at, wait: m.way === 'in' };
    if (m.by) continue;                                       // (a note of the team's own answers nobody)
    const what = happened(m.words);
    if (what === 'hush') return { way: 'out', at: m.at, wait: false, what };
    if (counts.has(what) && !(what === 'asked' && decided)) return { way: 'in', at: m.at, wait: true, what };
    if (what === 'booked' || what === 'status') decided = true;
  }
  return { way: '', at: 0, wait: false };
}
/** The newest of these that somebody said: { no, way, at }, or null. What a service writes into a conversation by itself, and a note of the team's, is said to nobody. Pure */
const lastSaid = items => { const m = items.find(x => x.way !== 'note'); return m ? { no: m.no || 0, way: m.way, at: m.at } : null; };

/** What was said in a conversation, of what `thread` gives of it (`items`): its messages, the oldest first, without the notes of its service and what happened between them.
    Whoever answers one by itself (an assistant on WhatsApp, Genie AI) asks this whether the last word is theirs. Pure */
const spoken = opened => ((opened && opened.items) || []).filter(x => x.type === 'msg' && x.way !== 'note');

const ROWS = require('../numbers')({ inbox: 'ConversationsInTheInboxAtOnce', thread: 'MessagesOfAGuestAtOnce', picked: 'ConversationsPickedAtOnce', shown: 'CharactersOfAMessageInTheList', snooze: 'DaysAConversationMaySnooze',
  sums: 'MessagesASummaryReads', sum: 'CharactersASummaryReads', put: 'MessagesTranslatedAtOnce', puts: 'CharactersTranslatedAtOnce', each: 'CharactersOfOneMessageAModelReads', about: 'ConversationsOfAReservation', text: 'CharactersInAMessage' });
const WRITES = require('../numbers')({ for: ['MinutesSomebodyIsWriting', 60000] });      // for how long somebody who last wrote something in an answer, and did not send it, is writing it
const TITLES = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'GuestName'];      // the fields that say what a home, a guest or a booking is called, the first of them that it has
// the way a thread of a kind comes that comes by nothing else, by the entity it is
const WAYS_BY = Object.fromEntries(Object.entries(M.KINDS).filter(([, x]) => x.way).map(([kind, x]) => [kind, M.WAYS[x.way]]));
module.exports = ({ q, pool, pub, engine, pms, genie = null, idsOf = null, staff = null, aside = null, own = () => null, chats = () => null, actions = () => null, menu = async () => null, reads = () => 'false', remove = null, rules = require('./7949897'), moved = () => {}, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say, marks = marksOf({ q, pool, idsOf: idsOf || (async () => ({})) }), fixed = fixedOf({ q, idsOf: idsOf || (async () => ({})), reads, now });
  const threadKinds = Object.keys(M.KINDS).filter(k => M.KINDS[k].thread);
  // the kinds of thread a property management system brings in about a listing (guest conversations, reviews): only those
  // about a property Genie is on for are listed, and the rest are left out altogether
  const aboutListing = new Set(threadKinds.filter(k => M.KINDS[k].rel && M.KINDS[k].rel.Listings));
  // the words of an intent
  const open = async p => String(p.body || '');
  // Which way each of these messages went, by the link that says so (apps/3900164.went.js): Map(intent → { way, by: the way the other side wrote by, or 0 }). A message never goes another way, so what was found is kept.
  // One that has no link is not among them, and is read by the arrow in its first line, as every message was: so is every one where the links cannot be asked for
  const wents = new Map();
  async function wentOf(ids) {
    const lack = [...new Set(ids.map(N))].filter(id => id && !wents.has(id)); if (!lack.length || !engine || !engine.ids) return wents;
    try {
      const side = new Map(Object.entries(went.listsOf(((await engine.ids()) || {}).extra || {})).filter(x => x[1]).map(([way, id]) => [id, way])); if (!side.size) return wents;
      if (wents.size > 200000) wents.clear();
      for (const l of await mench.links(q, { intent_in: lack, entity_type: LISTED, entity_out: [...side.keys()] }, 'l.intent_in, l.entity_out, l.entity_in')) wents.set(N(l.intent_in), { way: side.get(N(l.entity_out)), by: N(l.entity_in) || 0 });
    } catch (e) { log('[inbox] which way some messages went was not read, and their first lines say it: ' + String(e && e.message).slice(0, 120)); }
    return wents;
  }
  const readAs = (x, w) => (w ? { ...x, way: w.way } : x);
  // Is this member told how whoever writes through a connection is reached? Whoever made it, runs a space it is shared with or was given the key action @MayReadContacts there; anybody else reads the conversation without it (hush)
  const tellsOf = async me => { const how = me ? await spaces.of(me) : null, all = may(me, 'MayReadPrivateValues'); return s => all || (!!how && through(me, 'MayReadContacts', s, how)); }, quiet = (x, told) => (told === false ? { ...x, title: hush(x.title), who: hush(x.who) } : x);

  // ...and may they answer them? Who does is told who else is writing to the same guest, so that no two of them answer one
  const answersOf = async me => { const how = await spaces.of(me); return s => !!s && through(me, 'MayAnswerGuests', s, how); };
  const writesNow = r => (r.writing || []).map(w => ({ who: w.who, until: w.at + WRITES.for })).filter(w => w.until > now()), faces = async ids => new Map((ids.length ? await mench.entities(q, { id: [...new Set(ids)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
  const writingSaid = (r, who) => { const all = writesNow(r).filter(w => who.has(w.who)).map(w => ({ ...who.get(w.who), until: new Date(w.until).toISOString() })); return all.length ? all : undefined; };      // [{ handle, name, cover, until: when that is no longer so, should they write nothing more }]

  // The lists a thread is put on for one thing alone, by the handles they were born with, and what else its asides reference
  const MARK_HANDLES = ['ConversationAssigned', 'ConversationAside', 'ConversationSummary', 'translation', 'PrimaryLanguage', 'ConversationAnswered', 'AssistantSteppedBack', 'MessagesChannels', ...Object.values(WAYS_BY)];
  async function markIds() {
    const got = idsOf ? await idsOf(q, MARK_HANDLES).catch(() => ({})) : {}, k = {};
    for (const h of MARK_HANDLES) k[h] = N(got[h.toLowerCase()]) || 0;
    const L = await marks.lists(); return { ...k, L, ready: !!(L.read && L.priority && L.starred && L.snoozed && k.ConversationAssigned) };
  }
  // whose marks on a thread count: whoever made its connection, everyone who opens or runs a space it is shared with, and the member reading
  async function writersOf(me, sources) {
    const ws = [...new Set(sources.flatMap(s => (s.spaces || []).map(N)))], placed = [...(await spaces.readers(ws, { only: true })).keys()], p = await spaces.now();
    return [...new Set([me.id, ...ws.flatMap(id => [...spaces.runners(p, id)]), ...sources.map(s => N(s.creator)).filter(Boolean), ...ws, ...placed])];
  }
  // What is said of a thread, on it: read, a priority, snoozed until, assigned to and who answers it, each as whoever's word counts said it last (`who`), and the star of the member who reads
  function marked(me, who, k, r) {
    const last = new Map(), of = list => last.get(list) || { value: '', whom: 0, no: 0 }, t = now(); for (const l of r.said) if (who.has(l.by) && (l.list !== k.L.starred || l.by === me.id) && l.no > of(l.list).no) last.set(l.list, l);
    const read = of(k.L.read), sleeps = of(k.L.snoozed), given = of(k.ConversationAssigned), turn = of(k.ConversationAnswered); r.readAt = N(read.value) || 0; r.unreadBy = !!read.no && !r.readAt; r.priority = of(k.L.priority).value === '1'; r.starred = of(k.L.starred).value === '1'; r.over = N(of(k.L.done).value) || 0;      // (over: up to when it was dealt with, in seconds, where something in it asked after it was done: 3541686.fixed.js)
    r.snoozeUntil = Date.parse(sleeps.value) || 0; r.snoozeAt = sleeps.no; r.assigned = given.value === 'assigned' ? given.whom : 0; r.turn = TURN.of(turn.value) ? { who: TURN.of(turn.value), by: turn.whom, no: turn.no } : null;
    // (gone: a conversation its app no longer has, apps/3900164.pmsimport.js markGone, marked by its connection. It waits for nobody)
    if (r.gone) r.gone = N(r.gone) ? new Date(N(r.gone) * 1000).toISOString().slice(0, 10) : '-';
    r.snoozed = !r.done && r.snoozeUntil > t; const back = !r.snoozed && r.snoozeUntil && r.snoozeUntil <= t ? Math.floor(r.snoozeUntil / 1000) : 0;      // a snooze that ran out brings it back unread
    r.read = r.readAt > 0 && r.readAt >= Math.max(r.last || 0, back); return r;
  }
  const waits = r => !!r.waits, stateOf = r => r.waits ? 'pending' : r.snoozed ? 'snoozed' : 'done';      // (one of the three, always: what is snoozed is not done)

  // whether an intent of a thread says that its assistant passed the conversation on: its head references that, as its first lines do what they reference
  const handedOn = id => body => { const t = String(body || ''), cut = t.indexOf('\n\n'); return !!id && (cut < 0 ? t : t.slice(0, cut)).split('\n').includes('@' + id); };
  // Who spoke last in each of these threads, kept by its newest message: a message never changes, and what counts seldom does. The newest is read of each, and those before it only
  // where it is a line of the log or a note of the team's
  const ends = new Map(), DEEP = 25;
  async function spoke(rows, counts, trusted) {
    const said = [...counts].sort().join(), key = r => r.tail + '|' + said, lack = rows.filter(r => !ends.has(key(r))); if (!lack.length) return ends;
    if (ends.size > 50000) ends.clear();
    const handed = handedOn((await markIds()).AssistantSteppedBack), item = (p, at) => { const x = readAs(read(String(p.body || '')), wents.get(N(p.id))); return { no: N(p.id), way: x.way, by: trusted.has(N(p.creator)) ? 0 : N(p.creator), at, words: x.words, handed: handed(p.body) }; }, end = items => ({ ...endOf(items, counts), said: lastSaid(items) });
    const tails = new Map((await mench.intents(q, { id: lack.map(r => r.tail) }, 'id, entity_creator AS creator, body')).map(p => [N(p.id), p])), deeper = []; await wentOf([...tails.keys()]);
    for (const r of lack) { const p = tails.get(r.tail), x = p && item(p, r.last); if (x && x.way !== 'note') ends.set(key(r), end([x])); else deeper.push(r); }
    for (let i = 0; i < deeper.length; i += 200) { const part = deeper.slice(i, i + 200), of = new Map(part.map(r => [r.intent, []]));
      const ms = await q(`SELECT t.id AS thread, l.num, p.id, p.entity_creator AS creator, p.body FROM unnest($1::bigint[]) t(id) CROSS JOIN LATERAL (SELECT l.intent_in, l.num, l.id FROM mench.active_links l WHERE l.intent_out = t.id AND l.entity_type = ${REPLY} AND ${listOrder.WHEN('l')} AND l.entity_creator = ANY($2::bigint[])
          ORDER BY l.num DESC, l.id DESC LIMIT ${DEEP}) l JOIN mench.active_intents p ON p.id = l.intent_in ORDER BY l.num DESC, l.id DESC`, [part.map(r => r.intent), [...trusted]]);
      const firsts = new Map((await mench.intents(q, { id: part.map(r => r.intent) }, 'id, entity_creator AS creator, body')).map(p => [N(p.id), p])); await wentOf([...ms.map(m => N(m.id)), ...firsts.keys()]);
      for (const m of ms) of.get(N(m.thread)).push(item(m, N(m.num)));
      for (const r of part) { const list = of.get(r.intent), p = firsts.get(r.intent); if (p && list.length < DEEP) list.push(item(p, r.began)); ends.set(key(r), end(list)); } }
    return ends;
  }
  // The review of a reservation stands in the conversation about it: both name the reservation in their first intent
  function fold(rows) {
    const talk = new Map(); for (const r of rows) if (r.kind === 'Conversations') for (const b of r.bookings) { const had = talk.get(b); if (!had || r.last > had.last) talk.set(b, r); }
    for (const r of rows) if (r.kind === 'GuestReviews') { const to = r.bookings.map(b => talk.get(b)).find(Boolean); if (to) { (to.reviews || (to.reviews = [])).push(r); r.folded = true; } }
  }
  // How each thread stands: what is pending, as the rules on Mench have it, and what is unread. Gives the moment at which that is to be looked at again, since a day goes by and a snooze ends
  const reach = new Map();                                      // for how many days a message of theirs that nobody answered makes a thread of a kind pending: those older are not read for it
  async function settle(me, sources, rows) {
    const acts = actions(), counts = acts ? (await acts.levels()).counts : new Set(), since = acts ? (await acts.known()).sinceAt || Infinity : Infinity, t = now(), sec = Math.floor(t / 1000), trusted = new Set(sources.flatMap(s => [s.id, ...(s.kin || [])])), said$ = await rules.look();
    const by = Object.fromEntries(threadKinds.map(k => [k, rules.of(k).when('pending')])), none = { unanswered: 0, days: null, unseen: 0, named: 0, asks: 0, said: 0 }; if (reach.get('rules') !== said$) reach.clear(); reach.set('rules', said$);
    const far = k => { if (!reach.has(k)) { const on = days => by[k]({ ...none, unanswered: 1, unseen: 1, days }); let last = -1; for (let d = 0; d <= 400; d++) if (on(d)) last = d; reach.set(k, last === 400 ? Infinity : last + 1); } return reach.get(k); };
    fold(rows);
    // the tasks made of what was written in each that were finished, where that still helps whoever wrote it: they ask for whoever answers there, or only show, as Mench lists that action
    const days = Math.min(far('Conversations'), fixedOf.far()), done$ = acts && (counts.has('fixed') || (await acts.levels()).shows.has('fixed')) ? await fixed.of(me, days) : new Map(); for (const r of rows) r.fixed = r.gone || r.kind === 'GuestReviews' ? [] : fixedOf.near(done$.get(r.intent) || [], r.last, days);
    const ask = rows.filter(r => !r.gone && r.kind !== 'GuestReviews' && (r.fixed.length || (!r.done && (r.snoozeUntil || sec - r.last < far(r.kind) * 86400)))), end = await spoke(ask, counts, trusted), said = [...counts].sort().join(); let wake = t + 300000;
    const backAt = r => (r.snoozeUntil && r.snoozeUntil <= t ? Math.floor(r.snoozeUntil / 1000) : 0);      // when a snooze ran out, or it was made pending by hand
    for (const r of rows) if (r.kind === 'GuestReviews') r.waits = !r.done && !r.gone && !r.snoozed && by.GuestReviews({ ...none, unseen: N(!r.read), asks: N(counts.has('review') && r.last >= since), said: N(!!backAt(r)) });
    for (const r of rows) { const e = end.get(r.tail + '|' + said); r.spoke = (e && e.said) || { no: r.tail, way: '', at: r.last }; }      // the newest message somebody wrote, which an answer of Genie AI's is about (apps/7704294.js)
    for (const r of rows) {
      if (r.kind === 'GuestReviews') continue;
      const e = end.get(r.tail + '|' + said) || { way: '', at: 0, wait: false }; if (r.snoozed && e.wait && r.tail > r.snoozeAt) Object.assign(r, { snoozed: false, snoozeUntil: 0, read: r.readAt >= r.last });      // (they wrote again meanwhile: that ends a snooze)
      r.asks = counts.has('fixed') ? fixedOf.asks(r.fixed, e.at, r.over) : []; if (r.snoozed && r.asks.some(x => x.no > r.snoozeAt)) Object.assign(r, { snoozed: false, snoozeUntil: 0 });      // (and so does what they asked for, once it is done)
      const back = backAt(r), hand = !!back && !(e.way === 'out' && e.at > back), fresh = (r.reviews || []).filter(v => v.waits);      // (hand: not answered since)
      const news = [...fresh.map(v => v.last), ...r.asks.map(x => x.at)]; r.last = Math.max(r.last, ...(r.reviews || []).map(v => v.last), ...r.fixed.map(x => x.at));
      if (news.length && r.readAt < Math.max(...news)) r.read = false;
      r.waits = !r.gone && !r.snoozed && !!by[r.kind] && by[r.kind]({ ...none, unseen: N(!r.read), asks: fresh.length + r.asks.length, ...(r.done ? {} : { unanswered: N(e.wait), days: e.wait ? (sec - e.at) / 86400 : null, said: N(hand) }) });
    }
    for (const r of rows) { if (!r.waits && !r.unreadBy) r.read = true; if (r.snoozed) wake = Math.min(wake, r.snoozeUntil); }      // (what waits for nobody is not unread, whether or not somebody opened it)
    return wake;
  }
  // the team entities a thread can be given to: those Genie is on for that its connection brought in
  async function staffOf(me, source, wait) {
    if (!staff) return null;
    const all = await staff(me, wait).catch(() => null);
    return all ? all.filter(t => t.genie && (!source || t.via.includes(source.handle))) : null;
  }

  /* The filters somebody placed among those of Messages that are lists of entities, such as the channels guests write by: [{ key: its number, id, name, kids: [{ id, handle, name, cover }] }]. What is chosen from one
     finds the conversations that name it: a thread by its first intent, one of a member's own by whom it is with */
  const kidsOf = e => ((e || {}).kids || []).map(x => ({ id: N(x.id), handle: x.handle, name: x.name, cover: x.cover })), listsOf = async () => (((await menu('MessagesFilters')) || {}).kids || []).filter(e => /^\d+$/.test(e.key || '') && (e.kids || []).length).map(e => ({ key: e.key, id: N(e.id), name: e.name, kids: kidsOf(e) }));

  /* Every thread a member reads, newest first: { at, wake, sources, trusted, rows, byId, listings, kinds, lists, channels }. Made again once something is written that is of a connection they read, of one of these threads, or of a
     rule or a list it goes by, as a snooze ends, and once it is known which properties Genie is on for. Only the threads something was written about are read again (3541686.threads.js) */
  const threads = require('./3541686.threads')({ q, now, log }), index = me => made('the conversations the connections of ' + me.id + ' brought in', () => build(me), { of: ix => [me.id, ...ix.trusted], lasts: ix => Math.max(1, ix.wake - ix.at) });
  async function build(me) {
    const at = await engine.ids(), sources = await pms.readable(me), ready = !!(at.ready && at.done), trusted = [...new Set(sources.flatMap(s => [s.id, ...(s.kin || [])]))];
    if (!ready || !sources.length) return { at: now(), wake: now() + (ready ? 300000 : 1500), sources, trusted, rows: [], byId: new Map(), listings: new Map(), kinds: new Map(), lists: [], channels: [], ready };
    const kinds = threadKinds.map(k => at.kind.get(k)).filter(Boolean), kindOf = new Map(threadKinds.map(k => [at.kind.get(k), k])), k = await markIds(), lists = await listsOf(), channels = kidsOf(await menu('MessagesChannels')), id = what => N(at.kind.get(what)) || 0;
    const [all, on, who] = await Promise.all([threads({ kinds, conns: sources.map(s => s.id), trusted, at: at.field.get('MessageAt') || 0, done: at.done, part: at.field.get('PartNumber') || 0, gone: at.field.get('DeletedAt') || 0, listings: id('Listings'), guests: id('Guests'), reservations: id('Reservations'),
      lists: [...Object.entries(k.L).filter(([what]) => what !== 'begun').map(x => x[1]), k.ConversationAssigned, k.ConversationAnswered].filter(Boolean), ways: [...new Set([...channels, ...lists.flatMap(l => l.kids)].map(x => x.id))].sort((a, b) => a - b), wayList: k.MessagesChannels }), genie ? genie(me) : null, writersOf(me, sources)]);
    // only what is about a property Genie is on for (see aboutListing). Which those are may still be being read: none of theirs is listed meanwhile
    const keep = r => !genie || !aboutListing.has(r.kind) || (!!on && !!r.listing && on.has(r.listing)), counted = new Set(who), rows = [];
    for (const t of all.values()) { const kind = kindOf.get(t.kind) || '', r = { ...t, kind, ways: t.ways.slice() }; if (!keep(r)) continue; if (WAYS_BY[kind] && k[WAYS_BY[kind]]) r.ways.push(k[WAYS_BY[kind]]); rows.push(marked(me, counted, k, r)); }
    const [begun, writing, answers] = await Promise.all([marks.begun(me), marks.writing(me, who), answersOf(me)]), from = new Map(sources.map(s => [s.id, s])); for (const r of rows) { const d = begun.get(r.intent), w = writing.get(r.intent); if (d) r.begun = d.text; if (w && answers(from.get(r.source))) r.writing = w; }
    const shared = new Map(sources.map(s => [s.id, (s.spaces || []).map(N)])); for (const r of rows) { r.no = r.intent; r.shared = shared.get(r.source); }      // (their place in a list, as the member's own have one, and the spaces that read them)
    const wake = await settle(me, sources, rows), out = { at: now(), wake: genie && !on ? now() + 1500 : wake, sources, trusted, rows: rows.sort((a, b) => b.last - a.last || b.intent - a.intent), byId: new Map(rows.map(r => [r.intent, r])), listings: new Map(), kinds: new Map(), kindOf, lists, channels, ready, ...(genie && !on ? { waiting: true } : {}) };
    // the property each thread is about, by its title as the connection that holds it wrote it, and what each kind of thread is called
    const homes = [...new Set(out.rows.map(r => r.listing).filter(Boolean))];
    if (homes.length) { const titles = await named(at, homes, trusted); for (const u of await mench.entities(q, { id: homes }, 'id, handle')) out.listings.set(N(u.id), { handle: u.handle, name: (titles.get(N(u.id)) || {}).text || M.KINDS.Listings.one() }); }
    if (out.rows.length) for (const u of await mench.entities(q, { id: kinds }, `id, coalesce(nullif(name, ''), handle) AS name`)) out.kinds.set(kindOf.get(N(u.id)), u.name);
    return out;
  }
  const sourceSaid = s => ({ handle: s.handle, name: s.name, cover: s.cover || '', app: s.app ? s.app.name : '', own: !!s.own, lines: (s.app && s.app.lines) || undefined });      // (lines: a messaging connection, whose threads are answered from here)

  // A page of the inbox, the member's own conversations (3541686.own.js) among the ones their connections brought in. `state`: 'done', 'snoozed', 'all' or pending; `before`: where the page above ended
  // ("last.number", or "@n", the n-th of a grouped list). Fifty at a time, each with whom it is with, its newest message or action as it reads, and the property it is about. The review of a reservation whose
  // conversation is here stands in that conversation, and by itself only where reviews are asked for (`kind`).
  // What narrows it, each a filter of the list @MessagesFilters:
  //   source     a connection's handle, one of the member's own kinds ('~people', '~groups', '~ai', '~spaces', '~apps', '~between'), '~requests' (chats of people they do not follow, which stand in no
  //              other list), or nothing for all of them
  //   space      the handle of a space: its group and those of the spaces under it, whoever is in them, the guests of the connections shared with one of them, and what its people
  //              write to each other, for whoever runs it (3541686.own.js, viewOf). `spaces` counts what each would show
  //   who        one person ("@Ana"): every conversation they are in; or a few ("@Ana+@Bo"): the one of these people. `whom` counts what each would show
  //   by         of a list of entities somebody placed among the filters, one that it names: "7986732:Airbnb", several with a comma between. `lists` counts what each would show
  //   from, to   days in the reader's own clock (YYYY-MM-DD; `tz`, their getTimezoneOffset in minutes), by a thread's newest message
  //   words      every word of it stands in the names of a conversation, or in one message of it (3541686.find.js). Each that is there because of what somebody wrote says what (`hit`)
  //   kind       the kind of thread a connection brought in (Conversations, GuestReviews, PMSEmails...)
  //   listing    the handle of the property a thread is about, or 'none' for those about none
  //   group      'date', 'source', 'listing', 'kind' or 'state': the threads come group by group, each group in the order of
  //              its newest message, and `groups` says every group's name and count, not only this page's. `first`: the group that stands before the others
  // and beside them:
  //   view       a view by its number, or by the hashtag of its intent (3541686.views.js), which says all of these itself
  //   ids        every matching conversation's tag (as many as ConversationsPickedAtOnce), for selecting them all: no page, nothing opened
  // `listings` and `kinds` count what each choice would show with the other filters as they are. `tabs` counts what is pending, done and snoozed with no filter at all, and `views` gives
  // the views that are tabs of this member, each with what it says and how many it shows.
  const DAY = 86400000, GROUPS = new Set(['date', 'source', 'listing', 'kind', 'state']);
  const dayStart = (ymd, tz) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(ymd || '')); return m ? Date.UTC(N(m[1]), N(m[2]) - 1, N(m[3])) + tz * 60000 : null; };
  const today = (tz, nowMs) => { const d = new Date(nowMs - tz * 60000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + tz * 60000; };      // when the reader's day began
  // which date group a thread's newest message falls in, in the reader's clock: today, yesterday, the last 7 or 30 days, then its month
  function dateKey(last, tz, nowMs) {
    const day = today(tz, nowMs), t = last * 1000;
    if (t >= day) return 'today';
    if (t >= day - DAY) return 'yesterday';
    if (t >= day - 6 * DAY) return 'week';
    if (t >= day - 29 * DAY) return 'month';
    const d = new Date(t - tz * 60000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }
  // the days a choice of a view covers, as `from` and `to`: today, yesterday, the last so many days, or the two it says (inRange, 3541686.page.js)
  const daysOf = (w, tz, nowMs) => { const back = k => new Date(today(tz, nowMs) - k * DAY - tz * 60000).toISOString().slice(0, 10), d = w.date || ''; return d === 'today' ? { from: back(0), to: back(0) } : d === 'yesterday' ? { from: back(1), to: back(1) } : /^\d+$/.test(d) ? { from: back(N(d) - 1), to: '' } : { from: w.from || '', to: w.to || '' }; };
  //   order      'oldest': whoever has waited longest first, one page of them (Today, apps/7970729.js)
  //   mark       'unread', 'priority', 'starred' or 'assigned': only those; `marks` counts each
  //   assignee   the handle of the team entity they are given to
  // A snoozed conversation stands under Snoozed alone until its time comes.
  const MARKS = new Set(['unread', 'priority', 'starred', 'assigned']), KINDS = ['people', 'groups', 'ai', 'spaces', 'apps', 'between'], bareOf = h => String(h || '').replace(/^@/, '').toLowerCase();
  // the member's own, as rows of the same list: a number that puts them in order (`no`), as a thread has its intent. The groups nothing was written in yet (`bare`) stand last, in the order of the
  // member's spaces, and only where every conversation is asked for
  const ownRows = async me => { const o = own(); return o ? (await o.index(me)).rows.map(c => ({ ...c, no: c.top || 1e6 - (c.place || 0), source: '~' + c.kind, done: !c.waits })) : []; };
  const sort$ = r => (r.bare && !waits(r) && !r.snoozed ? 'bare' : stateOf(r));
  // whom a filter names: "@Ana", "@Ana+@Bo", as the numbers they have; null where one of them is nobody here. `folk`: Map(handle, in lower case → number)
  const whoOf = (v, folk) => { const all = String(v || '').split('+').map(bareOf).filter(Boolean).map(h => folk.get(h) || 0); return all.includes(0) ? null : all; };
  const pairsOf = v => new Map(String(v || '').split(',').map(x => /^(\d{1,18}):@?([A-Za-z0-9_]{1,80}|-)$/.exec(x.trim())).filter(Boolean).map(m => [m[1], m[2]]));
  /* What narrows a list of conversations, each filter apart, so that the choices of one can be counted with the others as they are. `w`: what is asked for, by a page or by a view; `view`: the space it names (viewOf);
     `given`: whom a conversation is given to; `folk`: whom the member's own are with; `hold`: the ones that hold the words that are looked for (holding). Null where it asks for a connection the member does not read, or for somebody or something that is not there */
  function sieve(ix, w, view, given, off, folk, hold = null) {
    const want = bareOf(w.source), asks = want === '~requests', kin = want[0] === '~' && !asks ? want : '', one = want && !asks && !kin ? ix.sources.find(s => s.handle.toLowerCase() === want) : null; if (want && !asks && !one && !KINDS.includes(kin.slice(1))) return null;
    const who = whoOf(w.who, folk), by = [...pairsOf(w.by)].map(([key, h]) => ((ix.lists.find(l => l.key === key) || { kids: [] }).kids.find(x => x.handle.toLowerCase() === h.toLowerCase()) || {}).id); if (!who || by.some(id => !id)) return null;
    const st = ['done', 'all', 'snoozed'].includes(w.state) ? w.state : 'pending', mk = MARKS.has(w.mark) ? w.mark : '', kind = String(w.kind || ''), lo = dayStart(w.from, off), hi = dayStart(w.to, off), home = bareOf(w.listing), whom = bareOf(w.assignee), listOf = r => (r.listing ? ix.listings.get(r.listing) : null);
    const f = {
      request: r => !!r.request === asks,
      space: r => holds(r, view) && (!!view || r.kind !== 'between' || kin === '~between' || who.length > 0),      // (what others write to each other shows where it is asked for, and in the view of its space)
      source: r => asks || (kin ? r.source === kin : !one || r.source === one.id),
      who: r => !who.length || (!!r.own && who.every(id => r.who.includes(id)) && (who.length === 1 || r.who.length === who.length)),
      by: r => by.every(id => (r.own ? r.who.includes(id) || r.space === id : r.ways.includes(id))),
      words: r => !hold || hold.has(r.own ? r.key : r.intent),
      date: r => (lo === null || r.last * 1000 >= lo) && (hi === null || r.last * 1000 < hi + DAY),
      kind: r => !kind || (!r.own && r.kind === kind),
      fold: r => !r.folded || kind === 'GuestReviews',
      listing: r => !home || (!r.own && (home === 'none' ? !listOf(r) : !!listOf(r) && listOf(r).handle.toLowerCase() === home)),
      state: r => asks || st === 'all' || sort$(r) === st,
      mark: r => !mk || (mk === 'unread' ? !r.read : mk === 'priority' ? r.priority : mk === 'starred' ? r.starred : !!r.assigned),
      assignee: r => !whom || (!!given(r) && String(given(r).handle).toLowerCase() === whom),
    }, idle = { source: asks || (!kin && !one), who: !who.length, by: !by.length, words: !hold, date: lo === null && hi === null, kind: !kind, fold: kind === 'GuestReviews', listing: !home, state: asks || st === 'all', mark: !mk, assignee: !whom };
    // thousands of conversations are asked by these, ten times over for one list: what narrows nothing is not asked, and which are is worked out once. `but('state')`: all the others
    const but = (...left) => { const on = Object.keys(f).filter(k => !idle[k] && !left.includes(k)).map(k => f[k]); return r => { for (const is of on) if (!is(r)) return false; return true; }; };
    return { kind, home, whom, listOf, pass: but(), but };
  }
  // Whom a member's own conversations are with, one by one, and each chat of a few: { names: Map(number → entity), folk: Map(handle → number), all: [[tag, name, the numbers]] }
  async function folkOf(mine) {
    const rows = mine.filter(r => ['people', 'groups', 'between'].includes(r.kind)), names = rows.length && own() ? await own().faces([...new Set(rows.flatMap(r => r.who))]) : new Map(), at = id => names.get(id), one = new Set(rows.flatMap(r => r.who)), few = rows.filter(r => r.kind === 'groups' && r.who.every(at));
    const all = [...[...one].filter(at).map(id => ['@' + at(id).handle, at(id).name, [id]]).sort((a, b) => a[1].localeCompare(b[1])), ...few.map(r => [r.who.map(id => '@' + at(id).handle).sort((a, b) => a.localeCompare(b)).join('+'), r.who.map(id => at(id).name).join(', '), r.who]).sort((a, b) => a[1].localeCompare(b[1]))];
    return { names, folk: new Map([...names].map(([id, u]) => [u.handle.toLowerCase(), id])), all };
  }
  // what there is to choose from in the filters that name something by its number: what a view is written with, and read back by
  const thereIs = (ix, places, staff, folk) => ({ space: places.map(({ t }) => [N(t.id), t.handle]), source: ix.sources.map(s => [N(s.id), s.handle]), listing: ix.waiting ? null : [...ix.listings].map(([id, l]) => [N(id), l.handle]), kind: [...(ix.kindOf || [])].map(([id, k]) => [N(id), k]), assignee: staff && staff.map(t => [N(t.id), t.handle]),
    who: [...folk.names].map(([id, u]) => [id, u.handle]), ...Object.fromEntries(ix.lists.map(l => [l.key, l.kids.map(x => [x.id, x.handle])])) });
  // the conversations of a member that hold some words, or null where none are looked for: kept until somebody writes in one of them
  const finds = findsOf({ q, read, chats, faces: ids => own().faces(ids) });
  async function holding(me, ix, mine, typed) {
    const words = findsOf.wordsOf(typed); if (!words.length || !own()) return null; const at = await engine.ids(), tells = await tellsOf(me), byId = new Map(ix.sources.map(s => [s.id, s])), fields = TITLES.map(k => N(at.field.get(k))).filter(Boolean);
    return made('the conversations of ' + me.id + ' that hold ' + words.join(' '), () => finds.holding(me, ix, mine, { words, fields, told: r => tells(byId.get(r.source)) }), { of: [me.id, ...ix.trusted, ...mine.filter(r => r.kind === 'spaces').flatMap(r => r.who)], lasts: 600000, behind: true });
  }
  const views$ = viewsOf({ q, pool, pub, idsOf, Say, reads, remove }), isTag = (v, t) => v.tag.toLowerCase() === String(t || '').replace(/^#/, '').toLowerCase();
  async function list(site, me, asked = {}) {
    if (!me) return null;
    const { before = '', tz = 0, ids = false, order = '', first = '' } = asked, off = Math.max(-840, Math.min(840, Math.round(N(tz) || 0))), nowMs = now();
    const [ix, mine, places, saved] = await Promise.all([index(me), ownRows(me), own() && (!ids || asked.view) ? own().listed(me) : [], ids && !asked.view ? [] : views$.of(me)]), folk = await folkOf(mine);
    // who each thread is given to: the team entities its connections brought in, by name
    const given = ix.rows.some(r => r.assigned) || asked.assignee || viewsOf.asks(saved, 'assignee') ? await staffOf(me, null, 3000) : null, staffName = new Map((given || []).map(t => [N(t.id), t])), givenTo = r => r.assigned ? staffName.get(r.assigned) || null : null;
    // the views that are their tabs, and the one that is asked for in place of filters. One that somebody else made and that names what this member does not have is no tab of theirs
    const there = saved.length ? thereIs(ix, places, given, folk) : null, made = saved.map(v => ({ no: v.id, tag: v.tag, name: v.name, mine: v.mine, share: v.space || undefined, ...viewsOf.read(v.lines, there) })).filter(v => v.mine || !v.gone), one = asked.view ? made.find(v => v.no === N(asked.view) || isTag(v, asked.view)) : null, w = one ? { ...one.w, ...daysOf(one.w, off, nowMs), words: [one.w.words, asked.words].filter(Boolean).join(' ') } : asked;
    if (asked.view && !one && !/^\d+$/.test(asked.view)) return { ok: false, error: Sx('SayThatViewIsNotThereAnyMore', "That view is not there any more") };      // (asked for by its hashtag, by an AI model that was given it. A page asks by its number, and shows what is pending where there is none)
    const spaceOf = async h => (h && own() ? own().viewOf(me, h) : null), view = await spaceOf(w.space), group = w.group || '', holds$ = new Map(); for (const v of [w, ...(ids ? [] : made.filter(v => !v.gone).map(v => v.w))]) if (v.words && !holds$.has(v.words)) holds$.set(v.words, await holding(me, ix, mine, v.words));
    const through = (w, view) => sieve(ix, w, view, givenTo, off, folk.folk, holds$.get(w.words) || null);
    const all = [...ix.rows, ...mine], byId = new Map(ix.sources.map(s => [s.id, s]));
    const every = through({ state: 'all' }, null), tabs = { pending: 0, done: 0, snoozed: 0 }, views = [];
    if (!ids) {
      for (const r of all) if (every.pass(r) && sort$(r) !== 'bare') tabs[sort$(r)]++;
      for (const v of made) { const at = v.gone ? null : through({ ...v.w, ...daysOf(v.w, off, nowMs) }, await spaceOf(v.w.space)); views.push({ ...v.w, no: v.no, tag: v.tag, name: v.name, mine: v.mine || undefined, share: v.share, gone: !at || undefined, count: at ? all.filter(at.pass).length : 0 }); }
    }
    const counts = new Map([...ix.sources.map(s => s.id), ...KINDS.map(k => '~' + k)].map(id => [id, { pending: 0, done: 0, snoozed: 0, bare: 0 }]));
    for (const r of all) if (!r.folded && !r.request && holds(r, view)) counts.get(r.source)[sort$(r)]++;
    const sources = [...KINDS.map(k => ({ handle: '~' + k, own: true, kin: true, ...counts.get('~' + k) })).filter(x => x.pending + x.done + x.snoozed + x.bare), ...ix.sources.map(s => ({ ...sourceSaid(s), ...counts.get(s.id) }))], requests = mine.filter(r => r.request).length || undefined;
    const homes = ix.listings, kindNames = ix.kinds, at$ = one && one.gone ? null : through(w, view);
    if (!at$) return { ok: true, sources, threads: [], more: '', pending: 0, done: 0, snoozed: 0, matching: 0, groups: [], listings: [], kinds: [], requests, tabs, views };
    const { kind, home: wantList, whom: wantWho, listOf, pass, but } = at$, less = { state: but('state'), space: but('space'), mark: but('mark'), assignee: but('assignee'), who: but('who', 'space'), listing: but('listing'), kind: but('kind'), review: but('kind', 'fold') }, total = { pending: 0, done: 0, bare: 0, snoozed: 0 }, own$ = [], from$ = new Map(), lc = new Map(), kc = new Map(), marks$ = { unread: 0, priority: 0, starred: 0, assigned: 0 }, ac = new Map(), wc = new Map(), bc = new Map(), more1 = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    const chosen = pairsOf(w.by), others = new Map(ix.lists.map(l => [l.key, through({ ...w, by: [...chosen].filter(([k]) => k !== l.key).map(x => x.join(':')).join() }, view)]));      // (each list of entities with the others as they are)
    for (const r of all) {
      if (less.state(r)) total[sort$(r)]++;
      if (less.space(r)) { if (r.own) own$.push(r); else more1(from$, r.source); }
      if (less.mark(r)) { if (!r.read) marks$.unread++; if (r.priority) marks$.priority++; if (r.starred) marks$.starred++; if (r.assigned) marks$.assigned++; }
      if (less.assignee(r) && givenTo(r)) { const t = givenTo(r); ac.set(t.handle, { handle: t.handle, name: t.name, count: ((ac.get(t.handle) || {}).count || 0) + 1 }); }
      for (const [key, at] of others) if (at && at.pass(r)) for (const id of new Set(r.own ? [...r.who, r.space] : r.ways)) more1(bc, key + ':' + id);
      if (r.own) { if (less.who(r) && holds(r, view)) { for (const id of r.who) more1(wc, String(id)); if (r.who.length > 1) more1(wc, r.who.join('+')); } continue; }
      if (less.listing(r)) { const l = listOf(r); more1(lc, l ? l.handle : ''); }
      if ((r.kind === 'GuestReviews' ? less.review : less.kind)(r)) more1(kc, r.kind);
    }
    // the property and the kind chosen stay among the choices, with none, where the other filters leave nothing of them
    if (wantList && ![...lc.keys()].some(h => (h || 'none').toLowerCase() === wantList)) { const l = wantList === 'none' ? null : [...homes.values()].find(x => x.handle.toLowerCase() === wantList); if (l || wantList === 'none') lc.set(l ? l.handle : '', 0); }
    if (kind && kindNames.has(kind) && !kc.has(kind)) kc.set(kind, 0);
    const isHe = (v, h) => String(v || '').replace(/@/g, '').toLowerCase() === String(h).replace(/@/g, '').toLowerCase(), whom = folk.all.map(([tag, name, who]) => ({ handle: tag, name, count: wc.get(who.join('+')) || 0 })).filter(x => x.count || isHe(w.who, x.handle));
    const lists = ix.lists.map(l => ({ key: l.key, choices: l.kids.map(x => ({ handle: x.handle, name: x.name, count: bc.get(l.key + ':' + x.id) || 0 })).filter(x => x.count || isHe(chosen.get(l.key), x.handle)) })).filter(l => l.choices.length);
    // the spaces to choose from, each with what it would show
    const spaces$ = []; for (const { t, depth } of places) { if (t.archived && !(view && view.space.id === t.id)) continue; const v = view && view.space.id === t.id ? view : await own().viewOf(me, t.id); if (v) spaces$.push({ handle: t.handle, name: t.name, depth, count: own$.filter(v.holds).length + ix.sources.reduce((n, s) => n + (inView(s, v) ? from$.get(s.id) || 0 : 0), 0) }); }
    let rows = all.filter(pass).sort((a, b) => b.last - a.last || b.no - a.no); if (order === 'oldest') rows.reverse();
    const matching = rows.length;
    const listings = [...lc].map(([h, n]) => { const l = h ? [...homes.values()].find(x => x.handle === h) : null; return { handle: h || 'none', name: l ? l.name : '', count: n }; })
      .sort((a, b) => (a.handle === 'none') - (b.handle === 'none') || a.name.localeCompare(b.name));
    const kinds = [...kc].map(([k, n]) => ({ kind: k, name: kindNames.get(k) || k, count: n })).sort((a, b) => b.count - a.count);
    // grouped: every group in the order of its newest message, each one's threads newest first
    const g = GROUPS.has(group) ? group : '', srcOf = r => r.own ? r.source : byId.get(r.source).handle;
    const keyOf = r => g === 'date' ? (r.last ? dateKey(r.last, off, nowMs) : 'none') : g === 'source' ? srcOf(r) : g === 'listing' ? (listOf(r) ? listOf(r).handle : 'none') : g === 'kind' ? (r.own ? r.source : r.kind) : g === 'state' ? stateOf(r) : '';
    let groups = [];
    if (g) {
      const at = new Map();
      for (const r of rows) { const k = keyOf(r), x = at.get(k); if (x) { x.count++; if (r.last > x.newest) x.newest = r.last; } else at.set(k, { key: k, count: 1, newest: r.last }); }
      groups = [...at.values()].sort((a, b) => (b.key === first) - (a.key === first) || b.newest - a.newest || String(a.key).localeCompare(String(b.key)));
      const rank = new Map(groups.map((x, i) => [x.key, i]));
      rows = rows.map(r => [rank.get(keyOf(r)), r]).sort((a, b) => a[0] - b[0] || b[1].last - a[1].last || b[1].no - a[1].no).map(x => x[1]);
      const name = k => k[0] === '~' ? '' : g === 'source' ? (ix.sources.find(s => s.handle === k) || {}).name || k : g === 'listing' ? (k === 'none' ? '' : (listings.find(x => x.handle === k) || {}).name || '') : g === 'kind' ? kindNames.get(k) || k : '';      // (the member's own kinds are named by the page: the menu MessagesWith)
      groups = groups.map(x => ({ key: x.key, name: name(x.key), count: x.count, newest: x.newest ? new Date(x.newest * 1000).toISOString() : undefined }));
    }
    if (ids) {
      const some = rows.slice(0, ROWS.picked), its = some.filter(r => !r.own), tags = its.length ? await mench.intents(q, { id: its.map(r => r.intent) }, 'id, hashtag') : [], tagOf = new Map(tags.map(p => [N(p.id), p.hashtag])), called = some.length > its.length ? await own().tags(some.filter(r => r.own)) : new Map();
      return { ok: true, matching, tags: some.map(r => r.own ? called.get(r.key) : tagOf.get(r.intent)).filter(Boolean), cut: rows.length > some.length };
    }
    let start = 0;
    const at = /^@(\d{1,7})$/.exec(String(before || '')), m = /^(\d{1,12})\.(\d{1,18})$/.exec(String(before || ''));
    if (g && at) start = Math.min(rows.length, N(at[1]));
    else if (!g && m) { const l = N(m[1]), p = N(m[2]); rows = rows.filter(r => r.last < l || (r.last === l && r.no < p)); }
    const page = rows.slice(start, start + ROWS.inbox), members = page.filter(r => r.own), [told, dressed] = await Promise.all([dress(me, ix, page.filter(r => !r.own), givenTo), members.length ? own().dress(me, members) : []]);
    const hold = holds$.get(w.words), hitOf = r => (hold && hold.get(r.own ? r.key : r.intent)) || 0, hits = hold ? await finds.shown(page.map(hitOf).filter(Boolean), findsOf.wordsOf(w.words), ROWS.shown) : new Map();
    const cards = new Map([...told, ...members.map((r, i) => [r.key, dressed[i]])]), threads = page.map(r => [r, cards.get(r.own ? r.key : r.intent)]).filter(x => x[1]).map(([r, card]) => ({ ...card, group: g ? keyOf(r) : undefined, hit: hits.get(hitOf(r)) }));
    const end = order === 'oldest' ? null : page[page.length - 1], more = g ? (start + ROWS.inbox < rows.length ? '@' + (start + ROWS.inbox) : '') : rows.length > ROWS.inbox && end ? end.last + '.' + end.no : '';
    const assignees = [...ac.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    if (wantWho && !assignees.some(a => a.handle.toLowerCase() === wantWho)) { const t = (given || []).find(x => String(x.handle).toLowerCase() === wantWho); if (t) assignees.push({ handle: t.handle, name: t.name, count: 0 }); }
    return { ok: true, sources, threads, more, ...total, matching, group: g || undefined, groups, listings, kinds, marks: marks$, assignees, whom, lists, requests, tabs, views, spaces: spaces$, space: view ? { handle: view.space.handle, name: view.space.name } : undefined, waiting: ix.waiting || undefined };
  }
  /* These threads as a page shows them: Map(first intent → { tag, title, called: the guest it is with, way: where they write, last, … }). A guest is called by name, and what they wrote stands by itself; what the
     team wrote is said to be by whom, and what the connection sent by itself by nobody */
  async function dress(me, ix, rows, givenTo) {
    if (!rows.length) return new Map(); const conns = new Set(ix.sources.flatMap(s => [s.id, ...(s.kin || [])])), byId = new Map(ix.sources.map(s => [s.id, s])), at = await engine.ids();
    const intents = new Map((await mench.intents(q, { id: [...new Set(rows.flatMap(r => [r.intent, r.tail]))], body: mench.SOME }, 'id, hashtag, entity_creator AS creator, body')).map(p => [N(p.id), p])), wrote = rows.map(r => N((intents.get(r.tail) || {}).creator)).filter(id => id && !conns.has(id));
    const who = [...new Set([...rows.map(r => r.guest), ...wrote].filter(Boolean))], [titles, names] = await Promise.all([named(at, who, [...conns]), wrote.length ? mench.entities(q, { id: [...new Set(wrote)] }, `id, coalesce(nullif(name, ''), handle) AS name`) : []]), plain = new Map(names.map(u => [N(u.id), u.name])), out = new Map();
    const writers = await faces(rows.flatMap(r => writesNow(r).map(w => w.who))), tells = await tellsOf(me), newest = r => (r.fixed || []).filter(x => x.at >= r.last).slice(-1), did = await fixed.told(rows.flatMap(newest)), W = await wentOf(rows.map(r => r.tail)); for (const r of rows) {
      const head = intents.get(r.intent), tail = intents.get(r.tail) || head; if (!head) continue;
      const src = byId.get(r.source), told = tells(src), h = quiet(read(await open(head)), told), t = readAs(tail === head ? h : quiet(read(await open(tail)), told), W.get(N(tail.id))), by = N(tail.creator), l = r.listing ? ix.listings.get(r.listing) : null, fresh = (r.reviews || []).filter(v => v.last >= r.last), w = givenTo(r), task = newest(r).map(x => did.get(x.id)).find(Boolean);
      const line = fresh.length ? 'review' : task ? 'fixed' : t.way === 'note' && conns.has(by) ? happened(t.words) || 'log' : '', short = words => words.replace(/\s+/g, ' ').slice(0, ROWS.shown), called = (titles.get(r.guest) || {}).text || '';      // (line: the newest thing is a line of the log, a review, or a task of it that is done: shown as the action it is)
      out.set(r.intent, { tag: head.hashtag, source: src.handle, kind: r.kind, title: h.title, called: called || undefined, way: wayOf(ix, r, t.via, (W.get(N(tail.id)) || {}).by), time: r.last ? new Date(r.last * 1000).toISOString() : null, done: !waits(r), gone: r.gone,
        read: !!r.read, begun: r.begun ? short(r.begun) : undefined, writing: writingSaid(r, writers), priority: !!r.priority, starred: !!r.starred, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined, assigned: w ? { handle: w.handle, name: w.name } : undefined, listing: l ? { handle: l.handle, name: l.name } : undefined,
        last: line === 'fixed' ? { act: { kind: line, ...task, said: Sx('SayTheTaskIsDone7uuk', "The {task} is done: {}", short(task.intent.title)) } } : line ? { act: { kind: line, said: line === 'review' ? '' : short(t.words) } } : { way: t.way, mine: by === me.id || undefined, who: called && (t.way === 'in' || conns.has(by)) ? '' : called ? (titles.get(by) || {}).text || plain.get(by) || t.who : t.who, via: t.via, text: short(t.words) } });
    }
    return out;
  }
  /** What there is to choose from as a member makes a view: everything their conversations are of, whatever the list shows now. { spaces, sources, whom, lists, listings, kinds, assignees, most: how long its name may be,
      shares: the spaces they run, each of which a view can be a tab of } */
  async function choices(me) {
    if (!me) return null;
    const [ix, places, staff, mine] = await Promise.all([index(me), own() ? own().listed(me) : [], staffOf(me, null, 3000), ownRows(me)]), folk = await folkOf(mine), kinds = new Set(ix.rows.map(r => r.kind)), homes = new Set(ix.rows.map(r => r.listing || 0)), byName = (a, b) => a.name.localeCompare(b.name), ways = new Set([...ix.rows.flatMap(r => r.ways), ...mine.flatMap(r => [...r.who, r.space])]), runs = new Set(await views$.runs(me)), spaces$ = places.filter(({ t }) => !t.archived).map(({ t, depth }) => ({ id: N(t.id), handle: t.handle, name: t.name, depth }));
    return { ok: true, most: viewsOf.MAY.name, spaces: spaces$.map(({ id, ...t }) => t), shares: spaces$.filter(t => runs.has(t.id)).map(({ handle, name }) => ({ handle, name })), sources: ix.sources.map(s => ({ handle: s.handle, name: s.name })), whom: folk.all.map(([handle, name]) => ({ handle, name })), lists: ix.lists.map(l => ({ key: l.key, choices: l.kids.filter(x => ways.has(x.id)).map(x => ({ handle: x.handle, name: x.name })) })).filter(l => l.choices.length),
      listings: [...ix.listings].filter(([id]) => homes.has(id)).map(([, l]) => ({ handle: l.handle, name: l.name })).sort(byName).concat(homes.has(0) ? [{ handle: 'none', name: '' }] : []), kinds: [...ix.kinds].filter(([k]) => kinds.has(k)).map(([kind, name]) => ({ kind, name })).sort(byName), assignees: (staff || []).map(t => ({ handle: t.handle, name: t.name })).sort(byName) };
  }
  /** A member makes a view, changes one of theirs or takes it away: { view: its number, or none for a new one, name, share: the handle of the space it is a tab of, or none for a tab of their own, state, space, source, who,
      by, date, from, to, kind, listing, mark, assignee, group }, or { view, remove, confirmed } */
  async function view(site, me, body = {}) {
    person(me); const no = N(body.view) || 0;
    if (body.remove) { if (!body.confirmed) throw new Say(Sx('SaySayOnceMoreThatTheViewIsToGo', "Say once more that the view is to go")); return views$.take(site, me, no); }
    const name = String(body.name || '').replace(/\s+/g, ' ').trim(), most = viewsOf.MAY.name; if (!name) throw new Say(Sx('SayGiveTheViewAName', "Give the view a name")); if (name.length > most) throw new Say(Sx('SayTheNameOfAViewHasCharactersAtMost2f0v', "The name of a view has {} characters at most", most));
    const [ix, places, staff, mine] = await Promise.all([index(me), own() ? own().listed(me) : [], body.assignee ? staffOf(me, null, 15000) : null, ownRows(me)]), lines = viewsOf.written({ ...body, state: body.state || 'pending', ...Object.fromEntries(pairsOf(body.by)) }, thereIs(ix, places, staff, await folkOf(mine)));
    if (!Array.isArray(lines)) throw new Say(Sx('SayWhatYouChoseIsNotThereAnyMoreChooseAgain1jrq', "What you chose is not there any more. Choose again"));
    const out = await views$.keep(site, me, no, { name, lines, share: String(body.share || '').replace(/^@/, '') }); log('[inbox] member ' + me.id + (no ? ' changed' : ' made') + ' view ' + out.view + ' of Messages'); return out;
  }
  // does a conversation stand in the view of a space (3541686.own.js, viewOf): one of the member's own as it says, and one a connection brought in where that connection is shared with a space in it
  const inView = (s, view) => (s.spaces || []).some(id => view.ids.has(N(id))), holds = (r, view) => !view || (r.own ? view.holds(r) : r.shared.some(id => view.ids.has(id)));
  /** What waits for this member, the newest first, as a widget of the left menu says it (apps/7661211.js): { total, rows: whom each is with and the newest of it } of `most` lines. null while it is not known which properties Genie is on for */
  async function waiting(me, most) {
    const [ix, mine] = await Promise.all([index(me), ownRows(me)]); if (ix.waiting) return null; const all = [...ix.rows.filter(r => !r.folded), ...mine].filter(waits).sort((a, b) => b.last - a.last || b.no - a.no), some = all.slice(0, most), its = some.filter(r => r.own);
    const [told, dressed] = await Promise.all([dress(me, ix, some.filter(r => !r.own), () => null), its.length ? own().dress(me, its) : []]), cards = new Map([...told, ...its.map((r, i) => [r.key, dressed[i]])]);
    return { total: all.length, rows: some.map(r => cards.get(r.own ? r.key : r.intent)).filter(Boolean).map(t => { const last = t.last || {}; return { line: 1, chat: t.tag, title: t.called || t.title, sub: t.begun || last.text || (last.act && last.act.said) || '', at: t.time || undefined }; }) };
  }
  // how many conversations wait for this member: every pending one, of every kind (the left menu's number for Messages)
  async function pending(me) { if (!me) return null; const [ix, mine] = await Promise.all([index(me), ownRows(me)]); return ix.waiting ? null : [...ix.rows.filter(r => !r.folded), ...mine].filter(waits).length; }      // no number while it is not known which properties Genie is on for

  // The threads of these hashtags that a member reads, each as it stands in their list: [{ ix, row, intent: its first, source, told: are they told how its other side is reached }]
  async function foundAll(me, tags) {
    const got = tags.length ? await mench.intents(q, { named: tags.map(t => String(t || '').replace(/^#/, '')) }, 'id, hashtag, entity_creator AS creator, body') : [], ix = got.length ? await index(me) : null;
    const tells = got.length ? await tellsOf(me) : null; return got.map(p => { const row = ix.byId.get(N(p.id)), source = row && ix.sources.find(s => s.id === row.source); return row && { ix, row, intent: p, source, told: tells(source) }; }).filter(Boolean);
  }
  const found = async (me, tag) => (await foundAll(me, [tag]))[0] || null;
  // What the entities a first intent names are called: their own title fields, opened with the key of the connection that holds each.
  async function named(at, ids, trusted) {
    const out = new Map(), fields = TITLES.map(k => at.field.get(k)).filter(Boolean);
    if (!ids.length) return out;
    for (const l of await mench.links(q, { entity_out: ids, entity_in: fields, entity_creator: trusted, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.value', 'l.id DESC')) {
      const rank = fields.indexOf(N(l.entity_in)), had = out.get(N(l.entity_out));
      if (had && had.rank <= rank) continue;
      if (l.value) out.set(N(l.entity_out), { rank, text: String(l.value) });
    }
    return out;
  }
  // The stay a thread is about, of the reservation its first intent names: { in, out: when it begins and ends, guests, sure: it was confirmed }, or nothing
  async function stayOf(at, about, trusted) {
    const F = ['CheckInDate', 'CheckOutDate', 'GuestsCount'].map(k => N(at.field.get(k)) || 0), f = {}; if (!about.length || !F[0]) return null;
    for (const l of await mench.links(q, { entity_out: about, entity_in: F, entity_creator: trusted, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.value', 'l.id')) f[F.indexOf(N(l.entity_in))] = String(l.value || '');
    const when = v => (v ? Date.parse(/T/.test(v) ? v : v.slice(0, 10) + 'T12:00:00Z') : NaN), from = when(f[0]), to = when(f[1]); if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
    const list = idsOf ? N((await idsOf(q, ['PMSReservationStatus']).catch(() => ({}))).pmsreservationstatus) : 0;
    const [s] = list ? await mench.links(q, { with: { l2: { on: { entity_out: 'entity_in' }, entity_in: list, entity_type: INCLUDE, alone: true }, u: 'entity_in' }, entity_out: about, entity_type: INCLUDE, alone: true }, `coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id + 0 DESC', 1) : [];
    await bookings.read(q); return { in: new Date(from).toISOString(), out: new Date(to).toISOString(), guests: N(f[2]) || undefined, sure: !!s && bookings.wasSure(s.name) };
  }
  // Who of the team looked at a thread, and when: each reading is a mark of its own (@ConversationRead), and what the marks before the last said stays in Mench's history. [{ who, at, upto: the second it was read at }]
  async function readsOf(me, f) {
    const k = await markIds(), who = await writersOf(me, f.ix.sources), had = new Map(); if (!k.ConversationRead) return [];
    const rows = (await mench.interactions(q, { intent_in: f.row.intent, entity_creator: who, value: { match: '^[1-9][0-9]{8,11}$' }, if: wasPut('c', ':list::bigint[]'), given: { list: [k.ConversationRead] } }, 'c.entity_creator AS creator, c.time, c.value', 'c.id')).map(r => ({ who: N(r.creator), at: r.time, upto: N(r.value) }));
    for (const u of rows.length ? await mench.entities(q, { id: [...new Set(rows.map(r => r.who))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []) had.set(N(u.id), { handle: u.handle, name: u.name, you: N(u.id) === me.id || undefined });
    return rows.filter(r => had.has(r.who)).map(r => ({ ...r, ...had.get(r.who) }));
  }
  // One thread, opened: what it is about, and its items, the oldest first. A message says which way it went, who its service says sent it, and whose intent it is on Mench; a line
  // of the log, the review, the check-in and the check-out stand among them as what happened (type 'act'). The newest two hundred messages; `before` goes further back.
  async function thread(site, me, tag, before, only = '') {
    if (!me) return null;
    const f = await found(me, tag); if (!f) { const v = (await views$.of(me)).find(v => isTag(v, tag)); return v ? { view: v.id } : { missing: true }; }      // (the hashtag of a view leads to that tab)
    const at = await engine.ids(), trusted = [f.source.id, ...f.source.kin], conns = new Set(trusted.map(N));
    const all = (await engine.threadRows(q, trusted, f.row.intent, f.source.id)).filter(r => r.blind);
    const cut = /^\d{1,6}$/.test(String(before || '')) ? Math.min(all.length, N(before)) : all.length, page = all.slice(Math.max(0, cut - ROWS.thread), cut), first = cut <= ROWS.thread ? 0 : page[0].at, next = cut < all.length ? all[cut].at : Infinity;
    const reviews = (f.row.reviews || []).filter(r => r.last >= first && r.last < next);
    const intents = new Map((page.length ? await mench.intents(q, { id: [...page.map(r => r.id), ...reviews.map(r => r.intent)], body: mench.SOME }, 'id, hashtag, entity_creator AS creator, body') : []).map(p => [N(p.id), p]));
    const entities = new Map(), who = [...new Set([...intents.values()].map(p => N(p.creator)))];
    // what the first intent names: the things the thread is about (a guest, a booking, a listing), and whom its messages are for
    const refs = (await mench.links(q, { intent_in: [f.row.intent, ...page.map(r => r.id)], entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, 'l.intent_in, l.entity_in', listOrder.LEADS('l')));
    const about = [...new Set(refs.filter(l => N(l.intent_in) === f.row.intent).map(l => N(l.entity_in)))].filter(id => id !== at.done);
    for (const u of await mench.entities(q, { id: [...new Set([...who, ...about, ...refs.map(l => N(l.entity_in))])] }, `id, handle, name, coalesce(cover, '') AS cover`)) entities.set(N(u.id), u);
    const opaque = id => { const u = entities.get(id); return !!u && /^S[0-9a-f]{14}$/.test(u.handle); };
    const [titles, stay, reads] = await Promise.all([named(at, [...entities.keys()].filter(opaque), trusted), f.row.kind === 'Conversations' ? stayOf(at, about.filter(opaque), trusted) : null, readsOf(me, f)]);
    const said = id => { const u = entities.get(id); return u ? { handle: u.handle, name: (titles.get(id) || {}).text || u.name || u.handle, cover: u.cover, kind: opaque(id) ? u.name || '' : '' } : null; };
    const head = quiet(read(await open(f.intent)), f.told), items = [], iso = sec => (sec ? new Date(sec * 1000).toISOString() : null), K = await markIds(), handed = handedOn(K.AssistantSteppedBack);
    const W = await wentOf(page.map(r => r.id));
    for (const r of page) {
      const p = intents.get(r.id); if (!p) continue;
      const x = readAs(quiet(read(await open(p)), f.told), W.get(N(r.id))), by = conns.has(N(p.creator)) ? null : said(N(p.creator)), what = x.way === 'note' && !by ? happened(x.words) || 'log' : '';
      if (what === 'silent' || (only === 'msgs' && what) || (only === 'acts' && !what)) continue;      // (a message with no words says nothing)
      items.push(what ? { type: 'act', kind: what, tag: p.hashtag, at: iso(r.at), sec: r.at, said: x.words } : { type: 'msg', no: r.id, tag: p.hashtag, time: iso(r.at), sec: r.at, way: x.way, who: x.who, via: x.via, text: x.words, by, handed: handed(p.body) || undefined, to: refs.filter(l => N(l.intent_in) === r.id && r.id !== f.row.intent && N(l.entity_in) !== K.AssistantSteppedBack).map(l => said(N(l.entity_in))).filter(Boolean).slice(0, 8) });
    }
    const spoken$ = items.filter(m => m.type === 'msg');
    if (only !== 'msgs') {
      for (const r of reviews) { const p = intents.get(r.intent), x = p && read(await open(p)); if (x) items.push({ type: 'act', kind: 'review', tag: p.hashtag, at: iso(r.last), sec: r.last, title: x.title, said: x.words }); }
      const tasks = (f.row.fixed || []).filter(x => x.at >= first && x.at < next), did = await fixed.told(tasks); for (const x of tasks) { const t = did.get(x.id); if (t) items.push({ type: 'act', kind: 'fixed', tag: t.intent.hashtag, at: iso(x.at), sec: x.at, ...t, mine: !!t.by && t.by.handle === me.handle || undefined }); }
      for (const [kind, t] of stay && stay.sure ? [['arrive', stay.in], ['depart', stay.out]] : []) { const sec = Math.floor(Date.parse(t) / 1000); if (sec * 1000 <= now() && sec >= first && sec < next) items.push({ type: 'act', kind, at: t, sec }); }
    }
    items.sort((a, b) => a.sec - b.sec); for (const x of items) { const one = new Map(); for (const r of reads) if (r.upto >= x.sec && !one.has(r.who) && !(x.by && x.by.handle === r.handle)) one.set(r.who, { handle: r.handle, name: r.name, you: r.you, at: r.at }); x.seen = [...one.values()]; }
    // its marks, who it can be given to, what was made of it, and the language its other side writes in
    const r = f.row, tm = await staffOf(me, f.source, 2500), given = r.assigned && tm ? tm.find(t => N(t.id) === r.assigned) : null, answered = Math.max(r.readAt, ...spoken$.filter(m => m.way === 'out').map(m => m.sec)), news = r.waits && !r.read ? items.find(x => x.sec > answered && (x.type === 'act' || x.way === 'in')) : null;
    const theirs = spoken$.filter(m => m.way === 'in').map(m => m.text).join('\n').slice(-4000), spoken = theirs.length >= 12 ? await pub.tongue(q, theirs) : null, newest$ = spoken$.filter(m => m.way !== 'note').pop();
    return { ok: true, tag: f.intent.hashtag, title: head.title, called: (titles.get(f.row.guest) || {}).text || undefined, way: wayOf(f.ix, f.row, (newest$ || {}).via, newest$ ? (W.get(N(newest$.no)) || {}).by : 0), kind: f.row.kind, source: sourceSaid(f.source), done: !r.waits, count: all.length, time: f.row.last ? new Date(f.row.last * 1000).toISOString() : null, only: only || undefined,
      about: about.filter(opaque).map(said).filter(Boolean).slice(0, 12), items, stay: stay || undefined, fresh: news ? news.sec : undefined, older: cut - ROWS.thread > 0 ? String(cut - ROWS.thread) : '', readers: await namesOf([f.source.id, ...(f.source.spaces || [])]),
      read: !!r.read, begun: r.begun || undefined, writing: writingSaid(r, await faces(writesNow(r).map(w => w.who))), keeps: !!K.L.begun || undefined, look: !r.readAt || r.readAt < r.last || undefined, priority: !!r.priority, starred: !!r.starred, gone: r.gone, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined,
      assigned: given ? { handle: given.handle, name: given.name } : r.assigned ? { handle: '', name: '' } : undefined,
      staff: tm ? tm.map(t => ({ handle: t.handle, name: t.name, job: t.job || undefined })) : undefined,
      ...(await asidesOf(me, f, all.length ? all[all.length - 1].id : 0)), primary: await primaryOf(me), spoken: spoken || undefined };
  }
  // where whoever is on the other side of a thread writes: of the channels it came by the one its last message says, or the first
  const wayOf = (ix, r, via, by = 0) => { const all = ix.channels.filter(x => r.ways.includes(x.id)), x = (by && all.find(x => x.id === by)) || all.find(x => x.name === via) || all[0]; return x && { handle: x.handle, name: x.name, cover: x.cover }; };
  // what a connection and its spaces are called: who may read what it brought in
  const namesOf = async ids => { const at = new Map((await mench.entities(q, { id: ids.map(N) }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name])); return ids.map(id => at.get(N(id))).filter(Boolean); };
  // What was made of a thread: its newest summary (stale where newer messages came since), and the languages it was put into
  async function asidesOf(me, f, newest) {
    const k = await markIds();
    if (!k.ConversationAside) return {};
    const links = await mench.links(q, { entity_type: LISTED, entity_out: k.ConversationAside, intent_out: f.row.intent, entity_in: [k.ConversationSummary, k.translation].filter(Boolean) }, 'l.intent_in, l.entity_in AS is, l.num, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time', 'l.id DESC', 60);      // (where Genie AI's readings stand is said on this list too, apps/7704294.js: they are not asked for here)
    const sum = links.find(l => N(l.is) === k.ConversationSummary), L = await pub.languages(q), langs = [...new Set(links.filter(l => N(l.is) === k.translation).map(l => (L.byId.get(N(l.num)) || {}).code).filter(Boolean))];
    let summary;
    if (sum) {
      const [p] = await mench.intents(q, { with: { u: 'entity_creator' }, id: N(sum.intent_in), body: mench.SOME }, `p.hashtag, p.body, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`);
      if (p) summary = { text: asideText(p.body), hashtag: p.hashtag, by: { handle: p.handle, name: p.name }, time: sum.time ? new Date(sum.time).toISOString() : null, stale: !!newest && N(sum.num) !== N(newest) };
    }
    return { summary, translated: langs };
  }
  // the words of an intent an AI app made of a thread: what follows its title, up to the lines that only say what it references
  const REF_LINE = /^\s*[-+!?:;.,|=_~^*]?@[A-Za-z0-9]+(\s.*)?$/;
  function asideText(body) {
    const lines = String(body || '').replace(/\r/g, '').split('\n').slice(1);
    while (lines.length && (REF_LINE.test(lines[lines.length - 1]) || !lines[lines.length - 1].trim())) lines.pop();
    return lines.join('\n').replace(/\u200b/g, '').trim();
  }
  // A member's primary language: the language they are placed under on their profile (@PrimaryLanguage), or none
  async function primaryOf(me) {
    const L = await pub.languages(q);
    if (!me || !L.ids.size) return null;
    const [l] = await mench.links(q, { entity_out: me.id, entity_type: [INCLUDE, PIN_ENTITY], entity_in: [...L.ids], alone: true }, 'entity_in', 'id + 0 DESC', 1);
    const x = l ? L.byId.get(N(l.entity_in)) : null;
    return x ? { handle: x.handle, name: x.name, code: x.code || 'en' } : null;
  }
  // every language, and the member's own
  async function languages(me) {
    const L = await pub.languages(q);
    return { ok: true, primary: await primaryOf(me), languages: [...L.byId.values()].map(x => ({ handle: x.handle, name: x.name, code: x.code || '' })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // A member makes a language their primary one, as their profile does: placed under it, and under no other language
  async function setPrimary(site, me, body = {}) {
    if (!me || me.viaKey) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const L = await pub.languages(q), want = String(body.language || '').replace(/^@/, '').toLowerCase();
    const to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguage', "Choose a language"));
    await together(pool, async run => {
      const had = await mench.links(run, { entity_out: me.id, entity_creator: me.id, entity_type: [INCLUDE, PIN_ENTITY], entity_in: [...L.ids], alone: true }, 'id, entity_in', 'id');
      if (!(had.length === 1 && N(had[0].entity_in) === to.id)) {
        for (const l of had) await mench.takeBack(run, site.id, me.id, N(l.id));
        await mench.write(run, site.id, me.id, INCLUDE, { entity_in: to.id, entity_out: me.id });
      }
    });
    log('[inbox] member ' + me.id + ' made ' + to.name + ' their primary language');
    return { ok: true, primary: { handle: to.handle, name: to.name, code: to.code || 'en' } };
  }

  // A thread's messages as an AI app is given them, oldest first: who wrote each, which way it went, when, and what it said
  async function wordsOf(f, most) {
    const all = (await engine.threadRows(q, [f.source.id, ...f.source.kin], f.row.intent, f.source.id)).filter(r => r.blind).slice(-most);
    const intents = new Map((all.length ? await mench.intents(q, { id: all.map(r => r.id), body: mench.SOME }, 'id, hashtag, body') : []).map(p => [N(p.id), p]));
    const out = [];
    const W = await wentOf(all.map(r => r.id));
    for (const r of all) { const p = intents.get(r.id); if (!p) continue; const x = readAs(quiet(read(await open(p)), f.told), W.get(N(r.id))); out.push({ id: r.id, tag: p.hashtag, way: x.way, who: x.who, time: r.at ? new Date(r.at * 1000).toISOString() : '', text: x.words }); }
    return out;
  }
  // the lines that limit a thread to its readers: what limits its first intent
  async function limitsOf(f) {
    return (await mench.links(q, { with: { u: 'entity_in' }, intent_in: f.row.intent, entity_type: ONLY, entity_out: mench.NONE, intent_out: mench.NONE }, 'u.handle', 'l.id')).map(r => ';@' + r.handle);
  }
  const handlesOf = async ids => new Map((await mench.entities(q, { id: ids.filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
  // what was made of a thread stands on the list @ConversationAside: `is` what it is, a summary (num the newest message it read) or a translation (num the language, value the messages it holds, each by its number)
  const asideLink = async (site, me, from, to, is, num, value = null) => mench.write(q, site.id, me.id, LISTED, { entity_out: (await markIds()).ConversationAside, entity_in: is, intent_in: from, intent_out: to, num, value });
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };

  // A summary of a thread, made by the member's own AI app at their press, in their primary language (or English)
  async function summarize(site, me, body = {}) {
    person(me);
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const k = await markIds();
    if (!aside || !k.ConversationAside || !k.ConversationSummary) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const words = await wordsOf(f, ROWS.sums);
    if (!words.length) throw new Say(Sx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet."));
    const tongue = (await primaryOf(me)) || { name: Sx('SayEnglish', "{English}"), code: 'en' }, head = quiet(read(await open(f.intent)), f.told);
    const messages = words.map(m => skill('ShowAMessageOfAConversation', { time: m.time.slice(0, 16).replace('T', ' '), 'from them': m.way === 'in', 'a note': m.way === 'note', 'to them': m.way !== 'in' && m.way !== 'note', who: m.who, words: m.text.slice(0, ROWS.each) })).join('\n\n').slice(-ROWS.sum);
    const h = await handlesOf([k.ConversationSummary]);
    const made = await aside(site, me, { title: Sx('SaySummaryOf8b7w', "Summary of {}", head.title), ...skill.both('SummarizeAGuestConversation', { language: tongue.name, title: head.title, app: f.source.name, messages }), refs: [h.get(k.ConversationSummary)], limits: await limitsOf(f), language: tongue.code || 'en', words: true });
    await asideLink(site, me, made.id, f.row.intent, k.ConversationSummary, words[words.length - 1].id);
    log('[inbox] member ' + me.id + ' had a conversation summarized as #' + made.hashtag);
    return { ok: true, summary: { text: made.text, hashtag: made.hashtag, by: made.by, time: new Date(now()).toISOString(), stale: false } };
  }
  // The translations of a thread's messages into one language that were made already: message hashtag → words
  async function translationOf(me, body = {}) {
    if (!me) return null;
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) return { ok: false, error: Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here") };
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase(), to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) return { ok: false, error: Sx('SayChooseALanguage', "Choose a language") };
    return { ok: true, to: { handle: to.handle, name: to.name, code: to.code || '' }, messages: Object.fromEntries(await translated(f, to.id)) };
  }
  async function translated(f, language) {
    const k = await markIds(), out = new Map();
    if (!k.ConversationAside || !k.translation) return out;
    const links = await mench.links(q, { entity_type: LISTED, entity_out: k.ConversationAside, entity_in: k.translation, intent_out: f.row.intent, num: language }, 'l.intent_in, l.value', 'l.id'), holds = l => [...String(l.value || '').matchAll(/#(\d+)/g)].map(m => N(m[1]));
    if (!links.length) return out;
    const intents = new Map((await mench.intents(q, { id: links.map(l => N(l.intent_in)), body: mench.SOME }, 'id, body')).map(p => [N(p.id), p.body])), tags = new Map((await mench.intents(q, { id: links.flatMap(holds) }, 'id, hashtag')).map(p => [N(p.id), p.hashtag]));
    for (const l of links) {
      const blocks = asideText(intents.get(N(l.intent_in)) || '').split(/\n———\n/);
      holds(l).forEach((id, i) => { if (tags.has(id) && blocks[i] !== undefined && blocks[i].trim()) out.set(tags.get(id), blocks[i].trim()); });
    }
    return out;
  }
  // A thread's latest messages put into a language by the member's own AI app: only the ones not put into it before
  async function translate(site, me, body = {}) {
    person(me);
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const k = await markIds();
    if (!aside || !k.ConversationAside || !k.translation) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase(), to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguageToTranslateInto', "Choose a language to translate into"));
    const had = await translated(f, to.id), words = (await wordsOf(f, ROWS.put)).filter(m => m.text.trim());
    let left = words.filter(m => !had.has(m.tag)), size = 0;
    left = left.reverse().filter(m => (size += Math.min(m.text.length, ROWS.each)) <= ROWS.puts).reverse();      // the newest first, as much as one question holds
    if (left.length) {
      const asked = left.map((m, i) => ({ n: i + 1, text: m.text.slice(0, ROWS.each) })), kept = [];
      const system = skill('TranslateAGuestConversation', { language: to.name });
      const reshape = said => {
        let j = null; try { j = JSON.parse(said.slice(said.indexOf('{'), said.lastIndexOf('}') + 1)); } catch (e) { return ''; }
        const got = new Map((Array.isArray(j && j.messages) ? j.messages : []).map(x => [N(x.n), String(x.text || '').replace(/\r/g, '').replace(/\n———\n/g, '\n').trim()]));
        for (const a of asked) if (got.get(a.n)) kept.push([left[a.n - 1].tag, got.get(a.n), left[a.n - 1].id]);
        return kept.map(x => x[1]).join('\n———\n');
      };
      const h = await handlesOf([k.translation, to.id]), head = quiet(read(await open(f.intent)), f.told);
      const made = await aside(site, me, { title: Sx('SayTranslationOf1tq8', "{} translation of {}", to.name, head.title), system, text: JSON.stringify({ messages: asked }), refs: [h.get(k.translation)], limits: await limitsOf(f), language: to.code || 'en', reshape });
      await asideLink(site, me, made.id, f.row.intent, k.translation, to.id, kept.map(x => '#' + x[2]).join(' '));
      for (const [t, w] of kept) had.set(t, w);
      log('[inbox] member ' + me.id + ' had ' + kept.length + ' messages of a conversation translated into ' + to.name + ' as #' + made.hashtag);
    }
    return { ok: true, to: { handle: to.handle, name: to.name, code: to.code || '' }, messages: Object.fromEntries(had), made: left.length };
  }

  // the conversations a request names: threads by their hashtag, and the member's own by who is in them ("@Ana+@Bo")
  const named$ = body => { const all = [...new Set((Array.isArray(body.threads) ? body.threads : [body.thread]).map(t => String(t || '').replace(/^#/, '')))].slice(0, 100); return { tags: all.filter(t => /^[A-Za-z0-9]{1,55}$/.test(t)), talks: all.filter(t => /^@[A-Za-z0-9_]{1,80}(\+@[A-Za-z0-9_]{1,80})*$/.test(t)) }; };
  // Pending by hand: a snooze that ran out this moment. One that was done is not any more
  const past = () => new Date(now() - 1000).toISOString(), second = () => String(Math.floor(now() / 1000)), say = (run, site, me, r, says) => marks.say(run, site, me, { intent: r.intent }, says, true);
  const undone = (run, site, me, r) => (r.done ? engine.retag(run, site.id, me.id, r.intent, false) : 0);
  // A person marks threads: read or unread, priority or not, starred or not (their own), snoozed until a time, given to a team entity Genie is on for of its connection, or to no one; or says who answers it: they
  // (`mine`), or its assistant again (`back`). Refused through an API key, as done is. { threads, do, hours | until, to }
  const GIVES = new Set(['assign', 'unassign', 'mine', 'back']), DOES = new Set(['read', 'unread', 'priority', 'unpriority', 'star', 'unstar', 'snooze', 'unsnooze', ...GIVES]);      // (GIVES: of a thread a connection brought in alone)
  async function act(site, me, body = {}) {
    person(me);
    const what = String(body.do || '');
    if (!DOES.has(what)) throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const k = await markIds();
    if (!k.ready || ((what === 'mine' || what === 'back') && !k.ConversationAnswered)) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const { tags, talks } = named$(body);
    if (!tags.length && !talks.length) throw new Say(Sx('SayChooseAConversation', "Choose {a conversation}"));
    let until = 0;
    if (what === 'snooze') {
      const at = body.until ? Date.parse(body.until) : NaN, hours = N(body.hours);
      until = Number.isFinite(at) ? at : hours > 0 ? now() + hours * 3600000 : 0;
      if (!until || until < now() + 60000) throw new Say(Sx('SayChooseWhenItComesBackATimeStillToCome8n52', "Choose when it comes back: a time still to come"));
      if (until > now() + ROWS.snooze * 86400000) throw new Say(Sx('SayAConversationIsSnoozedForDaysAtMost5lmp', "{A conversation} is snoozed for {} days at most", ROWS.snooze));
    }
    const out = { ok: true, changed: 0 }, lost = () => { throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here")); };
    if (talks.length && GIVES.has(what) && !tags.length) throw new Say(Sx('SayOnlyAConversationAConnectionBroughtInCanBeGi55eu', "Only {a conversation} {a connection} brought in can be given to somebody"));
    for (const key of talks) { const done = own() && !GIVES.has(what) ? await own().act(site, me, key, what, { until }) : null; if (done === null && !tags.length && talks.length === 1) lost(); if (done) out.changed++; }
    const got = await foundAll(me, tags); if (tags.length === 1 && !got.length) lost();
    // what each says from now on. What is unread waits: it stays pending until it is done or answered
    const says = { read: { read: second() }, unread: { read: '0' }, priority: { priority: '1' }, unpriority: { priority: '0' }, star: { starred: '1' }, unstar: { starred: '0' }, snooze: { snoozed: until ? new Date(until).toISOString() : '' }, unsnooze: { snoozed: past() } }[what];
    for (const f of got) {
      const r = f.row; let to = null;
      if (what === 'assign') {
        const tm = await staffOf(me, f.source, 15000);
        if (!tm) throw new Say(Sx('SayYourTeamIsStillBeingReadTryAgainInAMoment3qb0', "Your team is still being read. Try again in a moment"));
        to = tm.find(t => String(t.handle).toLowerCase() === String(body.to || '').replace(/^@/, '').toLowerCase());
        if (!to) throw new Say(Sx('SayChooseAMemberGenieIsOnForOfThisConversations5uih', "Choose {a member} {Genie} is on for, of this {conversation}'s {connection}"));
        if (r.assigned === N(to.id)) continue;
      }
      // what does not change is not written again
      if ((what === 'read' && r.read && r.readAt >= r.last) || (what === 'unread' && !r.read) || (what === 'priority' && r.priority) || (what === 'unpriority' && !r.priority) || (what === 'star' && r.starred) || (what === 'unstar' && !r.starred)
        || (what === 'unsnooze' && !r.snoozed) || (what === 'unassign' && !r.assigned)) continue;
      await together(pool, async run => {
        if (what === 'snooze' || (what === 'unread' && !r.waits)) await undone(run, site, me, r);
        if (says) await say(run, site, me, r, what === 'unread' && !r.waits ? { ...says, snoozed: past() } : says);
        else await mench.write(run, site.id, me.id, LISTED, { entity_in: to ? N(to.id) : me.id, entity_out: what === 'mine' || what === 'back' ? k.ConversationAnswered : k.ConversationAssigned, intent_in: r.intent, value: { assign: 'assigned', unassign: 'unassigned', mine: TURN.person, back: TURN.assistant }[what] });
      });
      out.changed++;
    }
    if (out.changed) moved();
    if (out.changed && what !== 'read') log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + what + (what === 'snooze' ? ' until ' + new Date(until).toISOString() : ''));
    return out;
  }

  /** What a member began to write in a conversation and did not send, kept there for every device of theirs, or taken away once it was sent or let go of: { thread, text }. Nobody else is told what it says. Whoever may answer the same guest
      is told that they are writing (`writing`) */
  async function begin(site, me, body = {}) {
    person(me); const { tags, talks } = named$(body), text = String(body.text || '').replace(/\r/g, '').slice(0, ROWS.text), said = text.trim() ? text : '';
    if (talks.length) return { ok: true, kept: own() ? await own().begin(site, me, talks[0], said) : false };
    const [f] = await foundAll(me, tags.slice(0, 1)); if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    return { ok: true, kept: await together(pool, run => marks.say(run, site, me, { intent: f.row.intent }, { begun: said || null })) > 0 };
  }

  // A person says a conversation is done, or pending again. Of a thread, its first intent gains or loses its reference to @PMSConversationDone, written by that
  // person, and so does the review that stands in it. Refused through an API key: an agent holds a key, a person signs in.
  async function mark(site, me, body) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteSaysAConversatio9lys', "Only a person signed in on the {site} says {a conversation} is done: it cannot be done through an API key"));
    const { tags, talks } = named$(body), on = body.done !== false;
    if (!tags.length && !talks.length) throw new Say(Sx('SayChooseAConversation', "Choose {a conversation}"));
    const out = { ok: true, done: on, changed: 0, interactions: 0 }, lost = () => { if (tags.length + talks.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here")); };
    for (const key of talks) { const did = own() ? await own().act(site, me, key, on ? 'done' : 'pending') : null; if (did === null) lost(); else if (did) { out.changed++; out.interactions++; } }
    const got = await foundAll(me, tags); if (tags.length && !got.length) lost();
    for (const { row: r } of got) {
      const n = await together(pool, async run => {
        if (!on) return !r.done && r.waits ? 0 : N(await undone(run, site, me, r)) + await say(run, site, me, r, { snoozed: past() });
        let n = 0; for (const x of [r, ...(r.reviews || [])]) if (!x.done) n += await engine.retag(run, site.id, me.id, x.intent, true);
        return n + await say(run, site, me, r, { ...(r.snoozeUntil ? { snoozed: null } : {}), ...(r.unreadBy ? { read: second() } : {}), ...((r.asks || []).length ? { done: second() } : {}) });      // (done, said by a person, ends a snooze, an unread by hand, and what asks in one that was done before)
      });
      if (n) { out.changed++; out.interactions += n; }
    }
    if (out.changed) { moved(); log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + (on ? 'done' : 'pending again') + ': ' + out.interactions + ' interactions'); }
    return out;
  }

  /* Since when a conversation is its assistant's to answer: the number of the last interaction that gave it back, or that said it was done. What was written or passed on before that is over.
     `person`: one of the team took it over since */
  async function turnOf(f) {
    const at = await engine.ids(), [d] = at.done ? await mench.interactions(q, { intent_in: f.row.intent, entity_in: at.done, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'max(c.id) AS id') : [], done = N(d && d.id) || 0, t = f.row.turn;
    return { since: Math.max(done, t && t.who === 'assistant' ? t.no : 0), person: t && t.who === 'person' && t.no > done ? t.by : 0 };
  }

  // (`found`, `opened` and `turnOf`: for apps/3541686.messaging.js and .assistant.js, which answer a thread through the number it runs through)
  // The conversations with a guest this member reads that are about any of these entities (a reservation, its guest): newest first, those about the first of them ahead, each with the hashtag that opens it in Messages
  // and which of the entities it names
  async function about(me, entityIds) {
    const ids = [...new Set((entityIds || []).map(N).filter(Boolean))]; if (!me || !ids.length) return [];
    const hit = (await index(me)).rows.filter(r => r.kind === 'Conversations').map(r => ({ r, names: ids.filter(id => id === r.guest || id === r.listing || r.bookings.includes(id)) })).filter(x => x.names.length).sort((a, b) => b.names.includes(ids[0]) - a.names.includes(ids[0]) || b.r.last - a.r.last).slice(0, ROWS.about);
    const tags = new Map((hit.length ? await mench.intents(q, { id: hit.map(x => x.r.intent) }, 'id, hashtag') : []).map(p => [N(p.id), p.hashtag]));
    return hit.map(({ r, names }) => ({ tag: tags.get(r.intent), time: r.last ? new Date(r.last * 1000).toISOString() : null, names, done: !r.waits })).filter(x => x.tag);
  }
  return { list, choices, view, pending, waiting, thread, mark, act, begin, summarize, translate, translationOf, languages, setPrimary, primaryOf, index, read, found, staffOf, about, opened: open, turnOf, went: wentOf };
};
Object.assign(module.exports, { read, endOf, lastSaid, happened, spoken, hush, hushed });
