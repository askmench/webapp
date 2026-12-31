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
//   pending or done   a thread is pending while whoever is on its other side spoke last, or asked for a booking, and nobody said it is done: a
//                     guest for as many days as @DaysAGuestWaits says, a review since @ActionsThatCount came to be. Answered, it is done by itself.
//                     Done by hand is a reference of its first intent to @PMSConversationDone, which goes when the other side writes again. Only a
//                     person signed in on the site sets it or takes it away: this file refuses an API key, nothing that runs by itself calls it,
//                     and no AI is given a way to
//   what happened     a booking made, asked for, moved or called off comes from the PMS as a line of its log, among the messages. Which of these a line
//                     is, #KnowWhatOtherServicesMean says (theirwords.js). It is shown as an action between the messages (3541686.page.actions.js), and
//                     so are the check-in and the check-out once they are past, and the review of the same reservation, which is no row of its own then
//   read, priority, links on a thread's first intent, of hidden types, each written by a
//   star, snooze,     person who reads its connection, the newest of each kind standing: @ConversationRead (the second it was
//   assigned, answers read, or 0: unread; a newer message, or a snooze that ran out, makes it unread again), @ConversationPriority
//                     (1 or 0), @ConversationSnoozed (the moment it comes back, or nothing: a snoozed thread is neither pending nor done until
//                     then, or until they write again, and is pending after; a moment already past is how one is made pending by hand), @ConversationAssigned (from a team
//                     entity Genie is on for, or from whoever took the assignment away), @ConversationAnswered (whether its assistant
//                     answers, or one of the team does: apps/3541686.assistant.js), and @ConversationStarred, each member's own (from them, 1 or 0)
//   summaries and     what a member's own AI app made of a thread, kept as an intent limited as the thread is, tied to it by a link
//   translations      of the list @ConversationAside from that intent to the thread, for what it is (asideLink)
//   what is trusted   an intent counts as a connection's own only where that connection wrote the line that names its kind
//                     (for a first intent) or its message (for a later one). An intent somebody else wrote to look like one,
//                     or an answer a stranger tacked on, is not read
'use strict';
const mench = require('../interactions');
const together = require('../together');
const { wasPut } = require('../listed');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ SummarizeAGuestConversation: { needs: 'messages', may: 'language, title, app', both: true }, ShowAMessageOfAConversation: { needs: 'words', may: 'time, from them, a note, to them, who' }, TranslateAGuestConversation: { needs: 'language', holds: ['"messages"', '"n"', '"text"'] } });      // what a model is told, as Mench has it
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const spaces = require('../spaces');                  // who opens a space, those above it among them
const M = require('./3900164.pmsmodel');
const lang = require('./3287');                    // which language a text is in, told here with no service asked
const { means } = require('../theirwords');         // what a line of a PMS's log says happened
const bookings = require('./3900264.bookings');            // whether a stay was confirmed
const viewsOf = require('./3541686.views');                // the views a member made for themselves
const N = Number;
const { MENTION, INCLUDES_ANY: ONLY, INCLUDE, PIN_ENTITY, REMOVAL, REPLY, LISTED_INTENT: LISTED } = require('../ids');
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

/** What was said in a conversation, of what `thread` gives of it (`items`): its messages, the oldest first, without the notes of its service and what happened between them.
    Whoever answers one by itself (an assistant on WhatsApp, Genie AI) asks this whether the last word is theirs. Pure */
const spoken = opened => ((opened && opened.items) || []).filter(x => x.type === 'msg' && x.way !== 'note');

const ROWS = require('../numbers')({ inbox: 'ConversationsInTheInboxAtOnce', thread: 'MessagesOfAGuestAtOnce', wait: ['DaysAGuestWaits', 86400] });
module.exports = ({ q, pool, pub, engine, pms, genie = null, idsOf = null, staff = null, aside = null, own = () => null, actions = () => null, moved = () => {}, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  const threadKinds = Object.keys(M.KINDS).filter(k => M.KINDS[k].thread);
  // the kinds of thread a property management system brings in about a listing (guest conversations, reviews): only those
  // about a property Genie is on for are listed, and the rest are left out altogether
  const aboutListing = new Set(threadKinds.filter(k => M.KINDS[k].rel && M.KINDS[k].rel.Listings));
  // the words of an intent
  const open = async p => String(p.body || '');

  // The lists a thread is put on, by the handles they were born with, and what else its asides reference
  const MARK_HANDLES = ['ConversationRead', 'ConversationPriority', 'ConversationStarred', 'ConversationSnoozed', 'ConversationAssigned', 'ConversationAside', 'ConversationSummary', 'translation', 'PrimaryLanguage', 'ConversationAnswered', 'AssistantSteppedBack'];
  async function markIds() {
    const got = idsOf ? await idsOf(q, MARK_HANDLES).catch(() => ({})) : {}, k = {};
    for (const h of MARK_HANDLES) k[h] = N(got[h.toLowerCase()]) || 0;
    k.ready = !!(k.ConversationRead && k.ConversationPriority && k.ConversationStarred && k.ConversationSnoozed && k.ConversationAssigned);
    return k;
  }
  // whose marks on a thread count: whoever made its connection, everyone who opens or runs a space it is shared with, and the member reading
  async function writersOf(me, sources) {
    const ws = [...new Set(sources.flatMap(s => (s.spaces || []).map(N)))], placed = [...(await spaces.readers(ws, { only: true })).keys()], p = await spaces.now();
    return [...new Set([me.id, ...ws.flatMap(id => [...spaces.runners(p, id)]), ...sources.map(s => N(s.creator)).filter(Boolean), ...ws, ...placed])];
  }
  // each thread's marks, read from the links on its first intent: read, priority, starred, snoozed until, assigned to
  async function marksOf(me, sources, rows) {
    const k = await markIds();
    for (const r of rows) Object.assign(r, { readAt: 0, unreadBy: false, priority: false, starred: false, snoozeUntil: 0, assigned: 0, turn: null });
    if (!k.ready || !rows.length) { for (const r of rows) { r.read = false; r.snoozed = false; } return; }
    const intents = rows.map(r => r.intent), by = new Map(rows.map(r => [r.intent, r])), who = await writersOf(me, sources);
    for (const l of await mench.links(q, { intent_in: intents, entity_type: LISTED, entity_out: [k.ConversationRead, k.ConversationPriority, k.ConversationSnoozed, k.ConversationAssigned, k.ConversationAnswered].filter(Boolean), intent_out: mench.NONE, entity_creator: who }, 'DISTINCT ON (l.intent_in, l.entity_out) l.id, l.intent_in, l.entity_out AS mark, l.entity_in, l.value', 'l.intent_in, l.entity_out, l.id DESC')) {
      const r = by.get(N(l.intent_in)), t = N(l.mark), v = String(l.value || '');
      if (!r) continue;
      if (t === k.ConversationRead) { r.readAt = N(v) || 0; r.unreadBy = !r.readAt; }
      else if (t === k.ConversationPriority) r.priority = v === '1';
      else if (t === k.ConversationSnoozed) { r.snoozeUntil = Date.parse(v) || 0; r.snoozeAt = N(l.id); }
      else if (t === k.ConversationAssigned) r.assigned = v === 'assigned' ? N(l.entity_in) : 0;
      else if (t === k.ConversationAnswered && TURN.of(v)) r.turn = { who: TURN.of(v), by: N(l.entity_in), no: N(l.id) };
    }
    for (const l of await mench.links(q, { intent_in: intents, entity_type: LISTED, entity_out: k.ConversationStarred, entity_creator: me.id, intent_out: mench.NONE }, 'DISTINCT ON (l.intent_in) l.intent_in, l.value', 'l.intent_in, l.id DESC')) {
      const r = by.get(N(l.intent_in)); if (r) r.starred = String(l.value) === '1';
    }
    const t = now();
    // a conversation its app no longer has (apps/3900164.pmsimport.js markGone): marked by its connection. It waits for nobody
    const goneAt = N(((await engine.ids()).field || new Map()).get('DeletedAt'));
    if (goneAt) for (const l of await mench.links(q, { intent_in: intents, entity_in: goneAt, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, entity_creator: [...new Set(sources.flatMap(s => [s.id, ...(s.kin || [])]))] }, 'l.intent_in, l.value')) { const r = by.get(N(l.intent_in)); if (r) r.gone = N(l.value) ? new Date(N(l.value) * 1000).toISOString().slice(0, 10) : '-'; }
    for (const r of rows) {
      r.snoozed = !r.done && r.snoozeUntil > t;
      const back = !r.snoozed && r.snoozeUntil && r.snoozeUntil <= t ? Math.floor(r.snoozeUntil / 1000) : 0;      // a snooze that ran out brings it back unread
      r.read = r.readAt > 0 && r.readAt >= Math.max(r.last || 0, back);
    }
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
    const handed = handedOn((await markIds()).AssistantSteppedBack), item = (p, at) => { const x = read(String(p.body || '')); return { way: x.way, by: trusted.has(N(p.creator)) ? 0 : N(p.creator), at, words: x.words, handed: handed(p.body) }; };
    const tails = new Map((await mench.intents(q, { id: lack.map(r => r.tail) }, 'id, entity_creator AS creator, body')).map(p => [N(p.id), p])), deeper = [];
    for (const r of lack) { const p = tails.get(r.tail), x = p && item(p, r.last); if (x && x.way !== 'note') ends.set(key(r), endOf([x], counts)); else deeper.push(r); }
    for (let i = 0; i < deeper.length; i += 200) { const part = deeper.slice(i, i + 200), of = new Map(part.map(r => [r.intent, []]));
      for (const m of await q(`SELECT t.id AS thread, l.num, p.entity_creator AS creator, p.body FROM unnest($1::bigint[]) t(id) CROSS JOIN LATERAL (SELECT l.intent_in, l.num, l.id FROM mench.active_links l WHERE l.intent_out = t.id AND l.entity_type = ${REPLY} AND ${listOrder.WHEN('l')} AND l.entity_creator = ANY($2::bigint[])
          ORDER BY l.num DESC, l.id DESC LIMIT ${DEEP}) l JOIN mench.active_intents p ON p.id = l.intent_in ORDER BY l.num DESC, l.id DESC`, [part.map(r => r.intent), [...trusted]])) of.get(N(m.thread)).push(item(m, N(m.num)));
      const firsts = new Map((await mench.intents(q, { id: part.map(r => r.intent) }, 'id, entity_creator AS creator, body')).map(p => [N(p.id), p]));
      for (const r of part) { const list = of.get(r.intent), p = firsts.get(r.intent); if (p && list.length < DEEP) list.push(item(p, r.began)); ends.set(key(r), endOf(list, counts)); } }
    return ends;
  }
  // The conversation the review of a reservation belongs to: both name the reservation in their first intent, which is kept once it was found
  const bookingOf = new Map(), threadOf = new Map();
  async function fold(at, rows) {
    const reviews = rows.filter(r => r.kind === 'GuestReviews'), talks = new Map(rows.filter(r => r.kind === 'Conversations').map(r => [r.intent, r])), kind = N(at.kind.get('Reservations')) || 0; if (!reviews.length || !talks.size || !kind) return;
    if (bookingOf.size > 100000) { bookingOf.clear(); threadOf.clear(); }
    const lack = reviews.filter(r => !bookingOf.has(r.intent)).map(r => r.intent);
    if (lack.length) for (const l of await q(`SELECT l.intent_in, l.entity_in FROM mench.active_links l JOIN mench.active_links k ON k.entity_in = $3 AND k.entity_out = l.entity_in AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL
        WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NULL ORDER BY l.id`, [lack, MENTION, kind])) if (!bookingOf.has(N(l.intent_in))) bookingOf.set(N(l.intent_in), N(l.entity_in));
    const about = [...new Set(reviews.map(r => bookingOf.get(r.intent)).filter(b => b && !talks.has(threadOf.get(b))))];
    if (about.length) for (const l of await mench.links(q, { entity_in: about, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, 'l.entity_in, l.intent_in', 'l.id')) if (talks.has(N(l.intent_in))) threadOf.set(N(l.entity_in), N(l.intent_in));
    for (const r of reviews) { const b = bookingOf.get(r.intent), to = b && talks.get(threadOf.get(b)); if (to) { (to.reviews || (to.reviews = [])).push(r); r.folded = true; } }
  }
  // How each thread stands: what waits, what is unread
  async function settle(at, sources, rows) {
    const acts = actions(), counts = acts ? (await acts.levels()).counts : new Set(), since = acts ? (await acts.known()).sinceAt || Infinity : Infinity, t = now(), sec = Math.floor(t / 1000), trusted = new Set(sources.flatMap(s => [s.id, ...(s.kin || [])]));
    await fold(at, rows);
    const old = r => aboutListing.has(r.kind) && r.last < sec - ROWS.wait, ask = rows.filter(r => !r.done && !r.gone && r.kind !== 'GuestReviews' && !old(r)), end = await spoke(ask, counts, trusted), said = [...counts].sort().join();
    for (const r of rows) r.waits = r.kind === 'GuestReviews' && !r.done && !r.gone && !r.snoozed && counts.has('review') && r.last >= since;
    for (const r of rows) {
      if (r.kind === 'GuestReviews') continue;
      const e = end.get(r.tail + '|' + said) || { way: '', at: 0, wait: false }; if (r.snoozed && e.wait && r.tail > r.snoozeAt) Object.assign(r, { snoozed: false, snoozeUntil: 0, read: r.readAt >= r.last });      // (they wrote again meanwhile: that ends a snooze)
      const back = r.snoozeUntil && r.snoozeUntil <= t ? Math.floor(r.snoozeUntil / 1000) : 0;
      const hand = !!back && !(e.way === 'out' && e.at > back), news = (r.reviews || []).filter(v => v.waits);      // hand: a snooze that ran out, or made pending by hand, and not answered since
      if (r.reviews) r.last = Math.max(r.last, ...r.reviews.map(v => v.last));
      r.waits = !r.gone && !r.snoozed && ((!r.done && (hand || (e.wait && !old({ kind: r.kind, last: e.at })))) || news.length > 0);
      if (news.length && r.readAt < Math.max(...news.map(v => v.last))) r.read = false;
    }
    for (const r of rows) if (!r.waits && !r.unreadBy) r.read = true;      // (what waits for nobody is not unread, whether or not somebody opened it)
  }
  // the team entities a thread can be given to: those Genie is on for that its connection brought in
  async function staffOf(me, source, wait) {
    if (!staff) return null;
    const all = await staff(me, wait).catch(() => null);
    return all ? all.filter(t => t.genie && (!source || t.via.includes(source.handle))) : null;
  }

  // Every thread a member reads, newest first: [{ intent, source, kind, last, tail, done }]. Read from the links alone (3541686.threads.js), nothing opened; kept five seconds for
  // a member, since a page of the inbox, its counts and a thread opened from it each ask for it.
  const kept = new Map(), building = new Map(), threads = require('./3541686.threads')({ q, now, log });
  async function index(me) {
    const had = kept.get(me.id);
    if (had && now() - had.at < 5000) return had;
    if (building.has(me.id)) return building.get(me.id);      // asked for by several requests at once (a page of the inbox, a thread opened beside it): built once for them all
    const work = build(me).finally(() => building.delete(me.id));
    building.set(me.id, work);
    return work;
  }
  async function build(me) {
    const at = await engine.ids(), sources = await pms.readable(me), out = { at: now(), sources, rows: [], ready: !!(at.ready && at.done) };
    if (!out.ready || !sources.length) { kept.set(me.id, out); return out; }
    const conns = sources.map(s => s.id), trusted = [...new Set(sources.flatMap(s => [s.id, ...s.kin]))], kinds = threadKinds.map(k => at.kind.get(k)).filter(Boolean), kindOf = out.kindOf = new Map(threadKinds.map(k => [at.kind.get(k), k]));
    out.rows = (await threads({ kinds, conns, trusted, at: at.field.get('MessageAt') || 0, done: at.done, part: at.field.get('PartNumber') || 0, listings: N(at.kind.get('Listings')) || 0 })).sort((a, b) => b.last - a.last || b.intent - a.intent);
    for (const r of out.rows) r.kind = kindOf.get(r.kind) || '';
    // only what Genie is on for (see aboutListing)
    if (genie) {
      const on = await genie(me), keep = r => !aboutListing.has(r.kind) || (!!on && !!r.listing && on.has(r.listing));
      if (!on) out.waiting = true;                                                      // which properties Genie is on for is still being read: none of theirs is listed meanwhile
      out.rows = out.rows.filter(keep);
    }
    await marksOf(me, sources, out.rows);
    await settle(at, sources, out.rows); out.rows.sort((a, b) => b.last - a.last || b.intent - a.intent);
    // the property each thread is about: the listing its first intent names, read from the links alone, with its title as the
    // connection that holds it wrote it
    out.listings = new Map(); out.kinds = new Map();
    if (out.rows.length) {
      const ids = [...new Set(out.rows.map(r => r.listing).filter(Boolean))];
      if (ids.length) {
        const titles = await named(at, ids, trusted);
        for (const u of await mench.entities(q, { id: ids }, 'id, handle')) out.listings.set(N(u.id), { handle: u.handle, name: (titles.get(N(u.id)) || {}).text || M.KINDS.Listings.one() });
      }
      for (const u of await mench.entities(q, { id: kinds }, `id, coalesce(nullif(name, ''), handle) AS name`)) out.kinds.set(kindOf.get(N(u.id)), u.name);
    }
    if (kept.size > 500) kept.clear();
    kept.set(me.id, out);
    return out;
  }
  const forget = me => { if (me) kept.delete(me.id); else kept.clear(); if (own()) own().forget(me); };
  const sourceSaid = s => ({ handle: s.handle, name: s.name, cover: s.cover || '', app: s.app ? s.app.name : '', own: !!s.own, lines: (s.app && s.app.lines) || undefined });      // (lines: a messaging connection, whose threads are answered from here)

  // A page of the inbox, the member's own conversations (3541686.own.js) among the ones their connections brought in. `source`: a connection's handle, one of the
  // member's own kinds ('~people', '~groups', '~ai', '~spaces', '~apps', '~between'), '~requests' (chats of people they do not follow, which stand in no other list), or nothing
  // for all of them; `state`: 'done', 'snoozed', 'all' or pending; `before`: where the page above ended ("last.number", or "@n", the n-th of a grouped list). Fifty at a
  // time, each with its title, its newest message or action as it reads, and the property it is about. The review of a reservation whose conversation is here stands in that
  // conversation, and by itself only where reviews are asked for (`kind`).
  // Filters and groups:
  //   space      the handle of a space: its group and those of the spaces under it, whoever is in them, the guests of the connections shared with one of them, and what its people
  //              write to each other, for whoever runs it (3541686.own.js, viewOf). `spaces` counts what each would show
  //   from, to   days in the reader's own clock (YYYY-MM-DD; `tz`, their getTimezoneOffset in minutes), by a thread's newest message
  //   kind       the kind of thread a connection brought in (Conversations, GuestReviews, PMSEmails...)
  //   listing    the handle of the property a thread is about, or 'none' for those about none
  //   group      'date', 'source', 'listing', 'kind' or 'state': the threads come group by group, each group in the order of
  //              its newest message, and `groups` says every group's name and count, not only this page's
  //   view       the number of a view the member made (3541686.views.js), which says all of these itself
  //   ids        every matching conversation's tag (at most 5,000), for selecting them all: no page, nothing opened
  // `listings` and `kinds` count what each choice would show with the other filters as they are. `tabs` counts what is pending, done and snoozed with no filter at all, and `views` gives
  // the member's own views, each with what it says and how many it shows.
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
  /* What narrows a list of conversations, each filter apart, so that the choices of one can be counted with the others as they are. `w`: what is asked for, by a page or by a view a member made; `view`:
     the space it names (viewOf); `who`: whom a conversation is given to. Null where it asks for a connection the member does not read */
  function sieve(ix, w, view, who, off) {
    const want = bareOf(w.source), asks = want === '~requests', kin = want[0] === '~' && !asks ? want : '', one = want && !asks && !kin ? ix.sources.find(s => s.handle.toLowerCase() === want) : null; if (want && !asks && !one && !KINDS.includes(kin.slice(1))) return null;
    const st = ['done', 'all', 'snoozed'].includes(w.state) ? w.state : 'pending', mk = MARKS.has(w.mark) ? w.mark : '', kind = String(w.kind || ''), lo = dayStart(w.from, off), hi = dayStart(w.to, off), home = bareOf(w.listing), whom = bareOf(w.assignee), listOf = r => (r.listing && ix.listings ? ix.listings.get(r.listing) : null);
    const f = {
      request: r => !!r.request === asks,
      space: r => holds(r, view) && (!!view || r.kind !== 'between' || kin === '~between'),      // (what others write to each other shows where it is asked for, and in the view of its space)
      source: r => asks || (kin ? r.source === kin : !one || r.source === one.id),
      date: r => (lo === null || r.last * 1000 >= lo) && (hi === null || r.last * 1000 < hi + DAY),
      kind: r => !kind || (!r.own && r.kind === kind),
      fold: r => !r.folded || kind === 'GuestReviews',
      listing: r => !home || (!r.own && (home === 'none' ? !listOf(r) : !!listOf(r) && listOf(r).handle.toLowerCase() === home)),
      state: r => asks || st === 'all' || sort$(r) === st,
      mark: r => !mk || (mk === 'unread' ? !r.read : mk === 'priority' ? r.priority : mk === 'starred' ? r.starred : !!r.assigned),
      assignee: r => !whom || (!!who(r) && String(who(r).handle).toLowerCase() === whom),
    }, all = Object.entries(f);
    return { kind, home, whom, listOf, pass: (r, ...but) => all.every(([k, is]) => but.includes(k) || is(r)) };
  }
  // what there is to choose from in the filters that name something by its number: what a view of a member's own is written with, and read back by
  const thereIs = (ix, places, staff) => ({ space: places.map(({ t }) => [N(t.id), t.handle]), source: ix.sources.map(s => [N(s.id), s.handle]), listing: ix.waiting ? null : [...(ix.listings || [])].map(([id, l]) => [N(id), l.handle]), kind: [...(ix.kindOf || [])].map(([id, k]) => [N(id), k]), assignee: staff && staff.map(t => [N(t.id), t.handle]) });
  const kept$ = viewsOf({ q, pool, idsOf, Say });
  async function list(site, me, asked = {}) {
    if (!me) return null;
    const { before = '', tz = 0, ids = false, order = '' } = asked, off = Math.max(-840, Math.min(840, Math.round(N(tz) || 0))), nowMs = now();
    const [ix, mine, places, saved] = await Promise.all([index(me), ownRows(me), own() && (!ids || asked.view) ? own().listed(me) : [], ids && !asked.view ? [] : kept$.of(me)]);
    // who each thread is given to: the team entities its connections brought in, by name
    const given = ix.rows.some(r => r.assigned) || asked.assignee || viewsOf.asks(saved, 'assignee') ? await staffOf(me, null, 3000) : null, staffName = new Map((given || []).map(t => [N(t.id), t])), whoOf = r => r.assigned ? staffName.get(r.assigned) || null : null;
    // the views they made, and the one that is asked for in place of filters
    const there = saved.length ? thereIs(ix, places, given) : null, made = saved.map(v => ({ no: v.no, ...viewsOf.read(v.value, there) })), one = asked.view ? made.find(v => v.no === N(asked.view)) : null, w = one ? { ...one.w, ...daysOf(one.w, off, nowMs) } : asked;
    const spaceOf = async h => (h && own() ? own().viewOf(me, h) : null), view = await spaceOf(w.space), group = w.group || '';
    const shared = new Map(ix.sources.map(s => [s.id, (s.spaces || []).map(N)])), all = [...ix.rows.map(r => ({ ...r, no: r.intent, shared: shared.get(r.source) })), ...mine], byId = new Map(ix.sources.map(s => [s.id, s]));
    const every = sieve(ix, { state: 'all' }, null, whoOf, off), tabs = { pending: 0, done: 0, snoozed: 0 }, views = [];
    if (!ids) {
      for (const r of all) if (every.pass(r) && sort$(r) !== 'bare') tabs[sort$(r)]++;
      for (const v of made) { const at = v.gone ? null : sieve(ix, { ...v.w, ...daysOf(v.w, off, nowMs) }, await spaceOf(v.w.space), whoOf, off); views.push({ no: v.no, name: v.name, ...v.w, gone: !at || undefined, count: at ? all.filter(r => at.pass(r)).length : 0 }); }
    }
    const counts = new Map([...ix.sources.map(s => s.id), ...KINDS.map(k => '~' + k)].map(id => [id, { pending: 0, done: 0, snoozed: 0, bare: 0 }]));
    for (const r of all) if (!r.folded && !r.request && holds(r, view)) counts.get(r.source)[sort$(r)]++;
    const sources = [...KINDS.map(k => ({ handle: '~' + k, own: true, kin: true, ...counts.get('~' + k) })).filter(x => x.pending + x.done + x.snoozed + x.bare), ...ix.sources.map(s => ({ ...sourceSaid(s), ...counts.get(s.id) }))], requests = mine.filter(r => r.request).length || undefined;
    const lists = ix.listings || new Map(), kindNames = ix.kinds || new Map(), at$ = one && one.gone ? null : sieve(ix, w, view, whoOf, off);
    if (!at$) return { ok: true, sources, threads: [], more: '', pending: 0, done: 0, snoozed: 0, matching: 0, groups: [], listings: [], kinds: [], requests, tabs, views };
    const { kind, home: wantList, whom: wantWho, listOf, pass } = at$, total = { pending: 0, done: 0, bare: 0, snoozed: 0 }, own$ = [], from$ = new Map(), lc = new Map(), kc = new Map(), marks = { unread: 0, priority: 0, starred: 0, assigned: 0 }, ac = new Map();
    for (const r of all) {
      if (pass(r, 'state')) total[sort$(r)]++;
      if (pass(r, 'space')) { if (r.own) own$.push(r); else from$.set(r.source, (from$.get(r.source) || 0) + 1); }
      if (pass(r, 'mark')) { if (!r.read) marks.unread++; if (r.priority) marks.priority++; if (r.starred) marks.starred++; if (r.assigned) marks.assigned++; }
      if (pass(r, 'assignee') && whoOf(r)) { const w = whoOf(r); ac.set(w.handle, { handle: w.handle, name: w.name, count: ((ac.get(w.handle) || {}).count || 0) + 1 }); }
      if (r.own) continue;
      if (pass(r, 'listing')) { const l = listOf(r), k = l ? l.handle : ''; lc.set(k, (lc.get(k) || 0) + 1); }
      if (pass(r, 'kind', r.kind === 'GuestReviews' ? 'fold' : 'kind')) kc.set(r.kind, (kc.get(r.kind) || 0) + 1);
    }
    // the property and the kind chosen stay among the choices, with none, where the other filters leave nothing of them
    if (wantList && ![...lc.keys()].some(h => (h || 'none').toLowerCase() === wantList)) { const l = wantList === 'none' ? null : [...lists.values()].find(x => x.handle.toLowerCase() === wantList); if (l || wantList === 'none') lc.set(l ? l.handle : '', 0); }
    if (kind && kindNames.has(kind) && !kc.has(kind)) kc.set(kind, 0);
    // the spaces to choose from, each with what it would show
    const spaces$ = []; for (const { t, depth } of places) { if (t.archived && !(view && view.space.id === t.id)) continue; const v = view && view.space.id === t.id ? view : await own().viewOf(me, t.id); if (v) spaces$.push({ handle: t.handle, name: t.name, depth, count: own$.filter(v.holds).length + ix.sources.reduce((n, s) => n + (inView(s, v) ? from$.get(s.id) || 0 : 0), 0) }); }
    let rows = all.filter(r => pass(r)).sort((a, b) => b.last - a.last || b.no - a.no); if (order === 'oldest') rows.reverse();
    const matching = rows.length;
    const listings = [...lc].map(([h, n]) => { const l = h ? [...lists.values()].find(x => x.handle === h) : null; return { handle: h || 'none', name: l ? l.name : '', count: n }; })
      .sort((a, b) => (a.handle === 'none') - (b.handle === 'none') || a.name.localeCompare(b.name));
    const kinds = [...kc].map(([k, n]) => ({ kind: k, name: kindNames.get(k) || k, count: n })).sort((a, b) => b.count - a.count);
    // grouped: every group in the order of its newest message, each one's threads newest first
    const g = GROUPS.has(group) ? group : '', srcOf = r => r.own ? r.source : byId.get(r.source).handle;
    const keyOf = r => g === 'date' ? (r.last ? dateKey(r.last, off, nowMs) : 'none') : g === 'source' ? srcOf(r) : g === 'listing' ? (listOf(r) ? listOf(r).handle : 'none') : g === 'kind' ? (r.own ? r.source : r.kind) : g === 'state' ? stateOf(r) : '';
    let groups = [];
    if (g) {
      const at = new Map();
      for (const r of rows) { const k = keyOf(r), x = at.get(k); if (x) { x.count++; if (r.last > x.newest) x.newest = r.last; } else at.set(k, { key: k, count: 1, newest: r.last }); }
      groups = [...at.values()].sort((a, b) => b.newest - a.newest || String(a.key).localeCompare(String(b.key)));
      const rank = new Map(groups.map((x, i) => [x.key, i]));
      rows = rows.map(r => [rank.get(keyOf(r)), r]).sort((a, b) => a[0] - b[0] || b[1].last - a[1].last || b[1].no - a[1].no).map(x => x[1]);
      const name = k => k[0] === '~' ? '' : g === 'source' ? (ix.sources.find(s => s.handle === k) || {}).name || k : g === 'listing' ? (k === 'none' ? '' : (listings.find(x => x.handle === k) || {}).name || '') : g === 'kind' ? kindNames.get(k) || k : '';      // (the member's own kinds are named by the page: the menu MessagesWith)
      groups = groups.map(x => ({ key: x.key, name: name(x.key), count: x.count, newest: x.newest ? new Date(x.newest * 1000).toISOString() : undefined }));
    }
    if (ids) {
      const some = rows.slice(0, 5000), its = some.filter(r => !r.own), tags = its.length ? await mench.intents(q, { id: its.map(r => r.intent) }, 'id, hashtag') : [], tagOf = new Map(tags.map(p => [N(p.id), p.hashtag])), called = some.length > its.length ? await own().tags(some.filter(r => r.own)) : new Map();
      return { ok: true, matching, tags: some.map(r => r.own ? called.get(r.key) : tagOf.get(r.intent)).filter(Boolean), cut: rows.length > some.length };
    }
    let start = 0;
    const at = /^@(\d{1,7})$/.exec(String(before || '')), m = /^(\d{1,12})\.(\d{1,18})$/.exec(String(before || ''));
    if (g && at) start = Math.min(rows.length, N(at[1]));
    else if (!g && m) { const l = N(m[1]), p = N(m[2]); rows = rows.filter(r => r.last < l || (r.last === l && r.no < p)); }
    const page = rows.slice(start, start + ROWS.inbox), brought = page.filter(r => !r.own), intentIds = [...new Set(brought.flatMap(r => [r.intent, r.tail]))], members = page.filter(r => r.own);
    const [found, dressed] = await Promise.all([intentIds.length ? mench.intents(q, { id: intentIds, body: mench.SOME }, 'id, hashtag, entity_creator AS creator, body') : [], members.length ? own().dress(me, members) : []]);
    const intents = new Map(found.map(p => [N(p.id), p])), dress = new Map(members.map((r, i) => [r.key, dressed[i]])), conns = new Set(ix.sources.flatMap(s => [s.id, ...(s.kin || [])]));
    const threads = [];
    for (const r of page) {
      if (r.own) { const d = dress.get(r.key); if (d) threads.push({ ...d, group: g ? keyOf(r) : undefined }); continue; }
      const head = intents.get(r.intent), tail = intents.get(r.tail) || head; if (!head) continue;
      const h = read(await open(head)), t = tail === head ? h : read(await open(tail)), src = byId.get(r.source), l = listOf(r), fresh = (r.reviews || []).filter(v => v.last >= r.last);
      const w = whoOf(r), line = fresh.length ? 'review' : t.way === 'note' && conns.has(N(tail.creator)) ? happened(t.words) || 'log' : '';      // (the newest thing is a line of the log, or a review: shown as the action it is)
      threads.push({ tag: head.hashtag, source: src.handle, kind: r.kind, title: h.title, time: r.last ? new Date(r.last * 1000).toISOString() : null, done: !waits(r), gone: r.gone,
        read: !!r.read, priority: !!r.priority, starred: !!r.starred, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined, assigned: w ? { handle: w.handle, name: w.name } : undefined,
        listing: l ? { handle: l.handle, name: l.name } : undefined, group: g ? keyOf(r) : undefined,
        last: line ? { act: { kind: line, said: line === 'review' ? '' : t.words.replace(/\s+/g, ' ').slice(0, 160) } } : { way: t.way, who: t.who, via: t.via, text: t.words.replace(/\s+/g, ' ').slice(0, 160) } });
    }
    const end = order === 'oldest' ? null : page[page.length - 1], more = g ? (start + ROWS.inbox < rows.length ? '@' + (start + ROWS.inbox) : '') : rows.length > ROWS.inbox && end ? end.last + '.' + end.no : '';
    const assignees = [...ac.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    if (wantWho && !assignees.some(a => a.handle.toLowerCase() === wantWho)) { const t = (given || []).find(x => String(x.handle).toLowerCase() === wantWho); if (t) assignees.push({ handle: t.handle, name: t.name, count: 0 }); }
    return { ok: true, sources, threads, more, ...total, matching, group: g || undefined, groups, listings, kinds, marks, assignees, requests, tabs, views, spaces: spaces$, space: view ? { handle: view.space.handle, name: view.space.name } : undefined, waiting: ix.waiting || undefined };
  }
  /** What there is to choose from as a member makes a view: everything their conversations are of, whatever the list shows now. { spaces, sources, listings, kinds, assignees, most: how long its name may be } */
  async function choices(me) {
    if (!me) return null;
    const [ix, places, staff] = await Promise.all([index(me), own() ? own().listed(me) : [], staffOf(me, null, 3000)]), kinds = new Set(ix.rows.map(r => r.kind)), homes = new Set(ix.rows.map(r => r.listing || 0)), byName = (a, b) => a.name.localeCompare(b.name);
    return { ok: true, most: viewsOf.MAY.name, spaces: places.filter(({ t }) => !t.archived).map(({ t, depth }) => ({ handle: t.handle, name: t.name, depth })), sources: ix.sources.map(s => ({ handle: s.handle, name: s.name })),
      listings: [...(ix.listings || [])].filter(([id]) => homes.has(id)).map(([, l]) => ({ handle: l.handle, name: l.name })).sort(byName).concat(homes.has(0) ? [{ handle: 'none', name: '' }] : []), kinds: [...(ix.kinds || [])].filter(([k]) => kinds.has(k)).map(([kind, name]) => ({ kind, name })).sort(byName), assignees: (staff || []).map(t => ({ handle: t.handle, name: t.name })).sort(byName) };
  }
  /** A member makes a view, changes one of theirs or takes it away: { view: its number, or none for a new one, name, state, space, source, date, from, to, kind, listing, mark, assignee, group }, or { view, remove, confirmed } */
  async function view(site, me, body = {}) {
    person(me); const no = N(body.view) || 0;
    if (body.remove) { if (!body.confirmed) throw new Say(Sx('SaySayOnceMoreThatTheViewIsToGo', "Say once more that the view is to go")); return kept$.keep(site, me, no, null); }
    const name = String(body.name || '').replace(/\s+/g, ' ').trim(), most = viewsOf.MAY.name; if (!name) throw new Say(Sx('SayGiveTheViewAName', "Give the view a name")); if (name.length > most) throw new Say(Sx('SayTheNameOfAViewHasCharactersAtMost2f0v', "The name of a view has {} characters at most", most));
    const [ix, places, staff] = await Promise.all([index(me), own() ? own().listed(me) : [], body.assignee ? staffOf(me, null, 15000) : null]), value = viewsOf.written(name, { ...body, state: body.state || 'pending' }, thereIs(ix, places, staff));
    if (typeof value !== 'string') throw new Say(Sx('SayWhatYouChoseIsNotThereAnyMoreChooseAgain1jrq', "What you chose is not there any more. Choose again"));
    const out = await kept$.keep(site, me, no, value); log('[inbox] member ' + me.id + (no ? ' changed' : ' made') + ' view ' + out.view + ' of Messages'); return out;
  }
  // does a conversation stand in the view of a space (3541686.own.js, viewOf): one of the member's own as it says, and one a connection brought in where that connection is shared with a space in it
  const inView = (s, view) => (s.spaces || []).some(id => view.ids.has(N(id))), holds = (r, view) => !view || (r.own ? view.holds(r) : r.shared.some(id => view.ids.has(id)));
  // how many conversations wait for this member: every pending one, of every kind (the left menu's number for Messages)
  async function pending(me) { if (!me) return null; const [ix, mine] = await Promise.all([index(me), ownRows(me)]); return ix.waiting ? null : [...ix.rows.filter(r => !r.folded), ...mine].filter(waits).length; }      // no number while it is not known which properties Genie is on for

  // The first intent of a thread this member reads, by its hashtag: its row of the index, or null.
  async function found(me, tag) {
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id, hashtag, entity_creator AS creator, body');
    if (!p) return null;
    const ix = await index(me), row = ix.rows.find(r => r.intent === N(p.id));
    return row ? { ix, row, intent: p, source: ix.sources.find(s => s.id === row.source) } : null;
  }
  // What the entities a first intent names are called: their own title fields, opened with the key of the connection that holds each.
  async function named(at, ids, trusted) {
    const out = new Map(), fields = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'GuestName'].map(k => at.field.get(k)).filter(Boolean);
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
    const [s] = list ? await q(`SELECT coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.active_links l JOIN mench.active_links k ON k.entity_in = $2 AND k.entity_out = l.entity_in AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL JOIN mench.active_entities u ON u.id = l.entity_in
      WHERE l.entity_out = ANY($1::bigint[]) AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id + 0 DESC LIMIT 1`, [about, list]) : [];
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
    const f = await found(me, tag);
    if (!f) return { missing: true };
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
    const head = read(await open(f.intent)), items = [], iso = sec => (sec ? new Date(sec * 1000).toISOString() : null), K = await markIds(), handed = handedOn(K.AssistantSteppedBack);
    for (const r of page) {
      const p = intents.get(r.id); if (!p) continue;
      const x = read(await open(p)), by = conns.has(N(p.creator)) ? null : said(N(p.creator)), what = x.way === 'note' && !by ? happened(x.words) || 'log' : '';
      if (what === 'silent' || (only === 'msgs' && what) || (only === 'acts' && !what)) continue;      // (a message with no words says nothing)
      items.push(what ? { type: 'act', kind: what, tag: p.hashtag, at: iso(r.at), sec: r.at, said: x.words } : { type: 'msg', no: r.id, tag: p.hashtag, time: iso(r.at), sec: r.at, way: x.way, who: x.who, via: x.via, text: x.words, by, handed: handed(p.body) || undefined, to: refs.filter(l => N(l.intent_in) === r.id && r.id !== f.row.intent && N(l.entity_in) !== K.AssistantSteppedBack).map(l => said(N(l.entity_in))).filter(Boolean).slice(0, 8) });
    }
    const spoken$ = items.filter(m => m.type === 'msg');
    if (only !== 'msgs') {
      for (const r of reviews) { const p = intents.get(r.intent), x = p && read(await open(p)); if (x) items.push({ type: 'act', kind: 'review', tag: p.hashtag, at: iso(r.last), sec: r.last, title: x.title, said: x.words }); }
      for (const [kind, t] of stay && stay.sure ? [['arrive', stay.in], ['depart', stay.out]] : []) { const sec = Math.floor(Date.parse(t) / 1000); if (sec * 1000 <= now() && sec >= first && sec < next) items.push({ type: 'act', kind, at: t, sec }); }
    }
    items.sort((a, b) => a.sec - b.sec); for (const x of items) { const one = new Map(); for (const r of reads) if (r.upto >= x.sec && !one.has(r.who) && !(x.by && x.by.handle === r.handle)) one.set(r.who, { handle: r.handle, name: r.name, you: r.you, at: r.at }); x.seen = [...one.values()]; }
    // its marks, who it can be given to, what was made of it, and the language its other side writes in
    const r = f.row, tm = await staffOf(me, f.source, 2500), given = r.assigned && tm ? tm.find(t => N(t.id) === r.assigned) : null, answered = Math.max(r.readAt, ...spoken$.filter(m => m.way === 'out').map(m => m.sec)), news = r.waits && !r.read ? items.find(x => x.sec > answered && (x.type === 'act' || x.way === 'in')) : null;
    const theirs = spoken$.filter(m => m.way === 'in').map(m => m.text).join('\n').slice(-4000), spoken = theirs.length >= 12 ? lang.detect(theirs) : null;
    return { ok: true, tag: f.intent.hashtag, title: head.title, kind: f.row.kind, source: sourceSaid(f.source), done: !r.waits, count: all.length, time: f.row.last ? new Date(f.row.last * 1000).toISOString() : null, only: only || undefined,
      about: about.filter(opaque).map(said).filter(Boolean).slice(0, 12), items, stay: stay || undefined, fresh: news ? news.sec : undefined, older: cut - ROWS.thread > 0 ? String(cut - ROWS.thread) : '', readers: await namesOf([f.source.id, ...(f.source.spaces || [])]),
      read: !!r.read, look: !r.readAt || r.readAt < r.last || undefined, priority: !!r.priority, starred: !!r.starred, gone: r.gone, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined,
      assigned: given ? { handle: given.handle, name: given.name } : r.assigned ? { handle: '', name: '' } : undefined,
      staff: tm ? tm.map(t => ({ handle: t.handle, name: t.name, job: t.job || undefined })) : undefined,
      ...(await asidesOf(me, f, all.length ? all[all.length - 1].id : 0)), primary: await primaryOf(me), spoken: spoken || undefined };
  }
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
    for (const r of all) { const p = intents.get(r.id); if (!p) continue; const x = read(await open(p)); out.push({ id: r.id, tag: p.hashtag, way: x.way, who: x.who, time: r.at ? new Date(r.at * 1000).toISOString() : '', text: x.words }); }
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
    const words = await wordsOf(f, 200);
    if (!words.length) throw new Say(Sx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet."));
    const tongue = (await primaryOf(me)) || { name: Sx('SayEnglish', "{English}"), code: 'en' }, head = read(await open(f.intent));
    const messages = words.map(m => skill('ShowAMessageOfAConversation', { time: m.time.slice(0, 16).replace('T', ' '), 'from them': m.way === 'in', 'a note': m.way === 'note', 'to them': m.way !== 'in' && m.way !== 'note', who: m.who, words: m.text.slice(0, 3000) })).join('\n\n').slice(-50000);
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
    const had = await translated(f, to.id), words = (await wordsOf(f, 60)).filter(m => m.text.trim());
    let left = words.filter(m => !had.has(m.tag)), size = 0;
    left = left.reverse().filter(m => (size += Math.min(m.text.length, 3000)) <= 30000).reverse();      // the newest first, as much as one question holds
    if (left.length) {
      const asked = left.map((m, i) => ({ n: i + 1, text: m.text.slice(0, 3000) })), kept = [];
      const system = skill('TranslateAGuestConversation', { language: to.name });
      const reshape = said => {
        let j = null; try { j = JSON.parse(said.slice(said.indexOf('{'), said.lastIndexOf('}') + 1)); } catch (e) { return ''; }
        const got = new Map((Array.isArray(j && j.messages) ? j.messages : []).map(x => [N(x.n), String(x.text || '').replace(/\r/g, '').replace(/\n———\n/g, '\n').trim()]));
        for (const a of asked) if (got.get(a.n)) kept.push([left[a.n - 1].tag, got.get(a.n), left[a.n - 1].id]);
        return kept.map(x => x[1]).join('\n———\n');
      };
      const h = await handlesOf([k.translation, to.id]), head = read(await open(f.intent));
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
  async function back(run, site, me, k, r) { if (r.done) await engine.retag(run, site.id, me.id, r.intent, false); await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.ConversationSnoozed, intent_in: r.intent, value: new Date(now() - 1000).toISOString() }); }
  // A person marks threads: read or unread, priority or not, starred or not (their own), snoozed until a time (it counts
  // as done until then: a done thread is made pending first, so that it comes back), or given to a team entity Genie is on
  // for of its connection, or to no one; or say who answers it: they (`mine`), or its assistant again (`back`). Refused through an API key, as done is. { threads, do, hours | until, to }
  const GIVES = new Set(['assign', 'unassign', 'mine', 'back']), DOES = new Set(['read', 'unread', 'priority', 'unpriority', 'star', 'unstar', 'snooze', 'unsnooze', ...GIVES]);      // (GIVES: of a thread a connection brought in alone)
  async function act(site, me, body = {}) {
    person(me);
    const what = String(body.do || '');
    if (!DOES.has(what)) throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const k = await markIds();
    if (!k.ready) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const { tags, talks } = named$(body);
    if (!tags.length && !talks.length) throw new Say(Sx('SayChooseAConversation', "Choose {a conversation}"));
    let until = 0;
    if (what === 'snooze') {
      const at = body.until ? Date.parse(body.until) : NaN, hours = N(body.hours);
      until = Number.isFinite(at) ? at : hours > 0 ? now() + hours * 3600000 : 0;
      if (!until || until < now() + 60000) throw new Say(Sx('SayChooseWhenItComesBackATimeStillToCome8n52', "Choose when it comes back: a time still to come"));
      if (until > now() + 90 * 86400000) throw new Say(Sx('SayAConversationIsSnoozedFor90DaysAtMost20yf', "{A conversation} is snoozed for 90 days at most"));
    }
    forget(me);
    const out = { ok: true, changed: 0 };
    if (talks.length && GIVES.has(what) && !tags.length) throw new Say(Sx('SayOnlyAConversationAConnectionBroughtInCanBeGi55eu', "Only {a conversation} {a connection} brought in can be given to somebody"));
    for (const key of talks) { const done = own() && !GIVES.has(what) ? await own().act(site, me, key, what, { until }) : null; if (done === null && !tags.length && talks.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here")); if (done) out.changed++; }
    for (const tag of tags) {
      const f = await found(me, tag);
      if (!f) { if (tags.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here")); continue; }
      const r = f.row;
      let to = null;
      if (what === 'assign') {
        const tm = await staffOf(me, f.source, 15000);
        if (!tm) throw new Say(Sx('SayYourTeamIsStillBeingReadTryAgainInAMoment3qb0', "Your team is still being read. Try again in a moment"));
        to = tm.find(t => String(t.handle).toLowerCase() === String(body.to || '').replace(/^@/, '').toLowerCase());
        if (!to) throw new Say(Sx('SayChooseAStaffMemberGenieIsOnForOfThisConversa5k86', "Choose a staff {member} {Genie} is on for, of this {conversation}'s {connection}"));
        if (r.assigned === N(to.id)) continue;
      }
      // what does not change is not written again
      if ((what === 'read' && r.read && r.readAt >= r.last) || (what === 'unread' && !r.read) || (what === 'priority' && r.priority) || (what === 'unpriority' && !r.priority) || (what === 'star' && r.starred) || (what === 'unstar' && !r.starred)
        || (what === 'unsnooze' && !r.snoozed) || (what === 'unassign' && !r.assigned)) continue;
      if ((what === 'mine' || what === 'back') && !k.ConversationAnswered) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
      const list = { read: k.ConversationRead, unread: k.ConversationRead, priority: k.ConversationPriority, unpriority: k.ConversationPriority, star: k.ConversationStarred, unstar: k.ConversationStarred, snooze: k.ConversationSnoozed, unsnooze: k.ConversationSnoozed, assign: k.ConversationAssigned, unassign: k.ConversationAssigned, mine: k.ConversationAnswered, back: k.ConversationAnswered }[what];
      const value = { read: String(Math.floor(now() / 1000)), unread: '0', priority: '1', unpriority: '0', star: '1', unstar: '0', snooze: new Date(until).toISOString(), unsnooze: new Date(now() - 1000).toISOString(), assign: 'assigned', unassign: 'unassigned', mine: TURN.person, back: TURN.assistant }[what];
      await together(pool, async run => {
        if (what === 'snooze' && r.done) await engine.retag(run, site.id, me.id, r.intent, false);      // snoozed: done until its time, then back
        await mench.write(run, site.id, me.id, LISTED, { entity_in: to ? N(to.id) : me.id, entity_out: list, intent_in: r.intent, value: value || null });
        if (what === 'unread' && !r.waits) await back(run, site, me, k, r);      // (what is unread waits: it stays pending until it is done or answered)
      });
      out.changed++;
    }
    forget(me); if (out.changed) moved();
    if (out.changed && what !== 'read') log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + what + (what === 'snooze' ? ' until ' + new Date(until).toISOString() : ''));
    return out;
  }

  // A person says a conversation is done, or pending again. Of a thread, its first intent gains or loses its reference to @PMSConversationDone, written by that
  // person, and so does the review that stands in it. Refused through an API key: an agent holds a key, a person signs in.
  async function mark(site, me, body) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteSaysAConversatio9lys', "Only a person signed in on the {site} says {a conversation} is done: it cannot be done through an API key"));
    const { tags, talks } = named$(body), on = body.done !== false;
    if (!tags.length && !talks.length) throw new Say(Sx('SayChooseAConversation', "Choose {a conversation}"));
    forget(me);
    const out = { ok: true, done: on, changed: 0, interactions: 0 }, lost = () => { if (tags.length + talks.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here")); };
    for (const key of talks) { const did = own() ? await own().act(site, me, key, on ? 'done' : 'pending') : null; if (did === null) lost(); else if (did) { out.changed++; out.interactions++; } }
    for (const tag of tags) {
      const f = await found(me, tag);
      if (!f) { lost(); continue; }
      const n = await together(pool, async run => {
        const k = await markIds(); let n = 0;
        if (!on) { if (!f.row.done && f.row.waits) return 0; if (k.ConversationSnoozed) { await back(run, site, me, k, f.row); return 1; } return engine.retag(run, site.id, me.id, f.row.intent, false); }
        for (const r of [f.row, ...(f.row.reviews || [])]) if (!r.done) n += await engine.retag(run, site.id, me.id, r.intent, true);
        // done, said by a person, ends a snooze, and an unread by hand
        if (k.ConversationSnoozed && f.row.snoozeUntil) { await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.ConversationSnoozed, intent_in: f.row.intent }); n++; }
        if (k.ConversationRead && f.row.unreadBy) { await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.ConversationRead, intent_in: f.row.intent, value: String(Math.floor(now() / 1000)) }); n++; }
        return n;
      });
      if (n) { out.changed++; out.interactions += n; }
    }
    forget(me); moved();
    if (out.changed) log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + (on ? 'done' : 'pending again') + ': ' + out.interactions + ' interactions');
    return out;
  }

  /* Since when a conversation is its assistant's to answer: the number of the last interaction that gave it back, or that said it was done. What was written or passed on before that is over.
     `person`: one of the team took it over since */
  async function turnOf(f) {
    const at = await engine.ids(), [d] = at.done ? await mench.interactions(q, { intent_in: f.row.intent, entity_in: at.done, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'max(c.id) AS id') : [], done = N(d && d.id) || 0, t = f.row.turn;
    return { since: Math.max(done, t && t.who === 'assistant' ? t.no : 0), person: t && t.who === 'person' && t.no > done ? t.by : 0 };
  }

  // (`found`, `opened` and `turnOf`: for apps/3541686.messaging.js and .assistant.js, which answer a thread through the number it runs through)
  // The conversations this member reads that name any of these entities (a reservation, its guest): newest first, each with the
  // hashtag that opens it in Messages and which of the entities it names. A thread names what it is about in its first intent
  // (apps/3900164.pmsimport.js threadText), so only first intents are looked at, and only the ones the member reads.
  async function about(me, entityIds) {
    const ids = [...new Set((entityIds || []).map(N).filter(Boolean))];
    if (!me || !ids.length) return [];
    const ix = await index(me), mine = new Map(ix.rows.filter(r => r.kind === 'Conversations').map(r => [r.intent, r]));
    if (!mine.size) return [];
    const named = await mench.links(q, { entity_in: ids, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in AS intent, l.entity_in AS entity');
    const hit = new Map(); for (const x of named) { const p = N(x.intent); if (!mine.has(p)) continue; (hit.get(p) || hit.set(p, new Set()).get(p)).add(N(x.entity)); }
    if (!hit.size) return [];
    const tags = new Map((await mench.intents(q, { id: [...hit.keys()] }, 'id, hashtag')).map(p => [N(p.id), p.hashtag]));
    return [...hit].map(([p, us]) => ({ tag: tags.get(p), time: mine.get(p).last ? new Date(mine.get(p).last * 1000).toISOString() : null, names: [...us], done: !mine.get(p).waits, rank: us.has(ids[0]) ? 0 : 1, last: mine.get(p).last }))
      .filter(x => x.tag).sort((a, b) => a.rank - b.rank || b.last - a.last).slice(0, 10).map(({ rank, last, ...x }) => x);
  }
  return { list, choices, view, pending, thread, mark, act, summarize, translate, translationOf, languages, setPrimary, primaryOf, index, forget, read, found, about, opened: open, turnOf };
};
Object.assign(module.exports, { read, endOf, happened, spoken });
