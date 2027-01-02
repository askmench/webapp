// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What a PMS import writes on Mench. apps/3900164.js
// knows a member's connections and asks the
// PMS; an adapter (apps/43017.js) turns each answer into a record of the one shape (apps/3900164.pmsmodel.js); this file writes those
// records as entities and links, and reads them back for the member they belong to. Nothing here has a table of its own.
//
//   who writes       every interaction of an import is written by the connection's own entity. That is how each data point says
//                    which connection it came from, and "everything this connection brought in" is one read
//   an object        an entity with a random handle, its kind's cover and name, and a description of what it is. It is
//                    placed under its kind, which gives it the kind's profiles (apps/42145.js)
//   its identity     that link under the kind: its num is a blind index of the PMS, the account and the record's id
//                    there, so the same record is found again and never written twice; its value is that id
//                    and a fingerprint of the record as last written
//   its values       the value of the link that places it under each field, a private value, read only by the members of the connection
//   its choices      it is placed under the option (a status, a channel, a tag, an amenity): a link with no value. A currency
//                    or a language is one of a whole list Mench holds, and what the app calls it a word for it (apps/3900164.named.js)
//   what it is of    it is placed under what it belongs to: a booking under its listing and its guest, a listing
//                    under its owners, a sub-unit under its listing
//   where it is      a listing lies in its city, by a link of the type Locate Entity, and so in its province and its country; and
//                    so does whoever lives there (apps/3900164.places.js)
//   one person       someone met again with the same email or phone and the same name is the same entity, whatever
//                    account or part (guest, owner, team) they are met in. Relay addresses of booking sites do not count
//   the same account an account connected again (a connection removed, then made anew) meets what the earlier connection
//                    brought in: the same objects, now also under the new connection, with its own values. Nothing twice
//   a second run     a record whose fingerprint has not changed writes nothing. One that changed writes only the
//                    values that changed: the new link, and a removal of the old one
//   who holds it Every entity an import makes is
//                    placed under its connection, and under nothing else: one link. The connection itself is placed
//                    under its site, its company and the member who made it. So whose a thing is reads through its
//                    connection, and an intent names its connection alone.
//   (before)         every run had three holders: the site its connection was made on, which is an
//                    entity (@TalkToGenieAI for talktogenie.ai); the company the connection imports for; and the member the
//                    run is made for. Each interaction of the run carries the site as its domain, and every entity the import
//                    makes (an object, an option, a field) is placed under each of the three, the way a member who signs
//                    up on a site is placed under it. That is what says, on Mench, whose it is. An object met again
//                    that one of them does not hold yet is placed under it, even when nothing else changed. Where the
//                    company is the site's own entity there are two holders, and nothing is placed twice
//   reading          only the member who made the connection, through apps/3900164.js. A value opens with its writer's key
//   an intent           what is conversational and takes space is an intent, not an entity: a conversation
//                    with its messages, a guest's review, a saved reply. It is written by the connection through the site's
//                    own way of publishing (publish.js), so it is an intent like any other: its words, then a line for each
//                    thing it names. It names its site and its company with a plain @; it is limited to the connection's
//                    own entity with ;@, which keeps it to the connection's members; and the member the run is made for is added to it with +@. That
//                    member is placed under the connection, once, by the connection: the members under the entity an intent
//                    is limited to are the ones the site opens it for. (Naming the member with _@ on every intent would
//                    open it too, and would also tell them of each one: thousands of notifications.) The company's
//                    members read through PMS Importer, by the same rule as for objects: an intent limited to the company
//                    would open to whoever signed up on the company's own site.
//                    The objects it is about (its booking, its listing, its guest) are named with a plain @, and each
//                    value it carries (a rating, a status) is the value of a line that opens with the field. Its identity
//                    is the line that names its kind, whose value is the same fingerprint an object's link carries, and
//                    @PMSRecordPrint holds a number that changes when the record does. Both are numbers, which a limited
//                    intent shows in a list; neither says anything about the record. Words that came from a PMS are made
//                    inert first: an @ or a # in what a guest wrote names nobody and makes no intent. A saved reply too
//                    long for one intent goes on in parts, each answering the first
//   a thread         A conversation is not one intent but a thread of them: each message is an intent of
//                    its own, written in the name of whoever sent it, and each answers the first one. The first message
//                    starts the thread and stands for the whole: it names what the thread is about. A review is a thread
//                    too: the guest's words, then the host's answer.
//     three interactions   a message is its intent, who may read it, and its reply to the first message. That one link says which thread it
//                    is of, when it was sent (its number, a second) and which message of the service it is (its value: the second,
//                    then a blind index of the message's own id, by which it is never written twice). So a thread is read in its order,
//                    and its newest message found, by one index (active_links_thread), and nothing else is kept of either. The first message
//                    says the same of itself with @PMSMessageAt
//     who wrote it   the intent's creator is the sender, found among what the connection brought in (the guest, the team
//                    member). A message the service sent by itself, or one whose sender Mench does not hold, is the
//                    connection's own. The links of every such intent are still written by the connection (publish.js, `as`):
//                    that is how an intent is known to be this connection's, whoever it is written in the name of
//     who it is for  the first message names them, with a plain @; a later one names only somebody it is for whom that one does not (an
//                    email to one more address). What the guest writes is for the connection, which every intent of the thread is limited to
//     done           a person tags the first intent @PMSConversationDone (apps/3541686.js). An import never sets it. It keeps the tag
//                    when it writes a first intent again, and takes it away when the other side writes once more
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const entities = require('../entities');
const crypto = require('crypto');
const M = require('./3900164.pmsmodel'), theirs = require('../theirwords');
const { idsOf } = require('../born');
const spaces = require('../spaces');                    // which spaces there are
const N = Number;
const { INCLUDE, REMOVAL, ENTITY, FORM_SETTINGS: FORM, MENTION, REPLY, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED, IMAGE, VIDEO, AUDIO } = require('../ids'), places = require('./3900164.places'), fromList = require('./3900164.named'), Several = require('./3900164.several'), went = require('./3900164.went');
const givenTo = require('../given');                            // the marks that put a member on a task: +@ gives it to them, _@ makes them its administrator
// An intent belongs to the connection it is limited to, whoever wrote it first: one an earlier connection to the same account
// brought in is taken up by the next, which changes it in place and limits it to itself.
const OWNED = (intent, conn) => `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = ${intent} AND o.entity_in = ${conn} AND o.entity_type = ${ONLY} AND o.entity_out IS NULL AND o.intent_out IS NULL)`;
const KEEPS = require('../numbers')({ part: 'CharactersInAnImportedPart', value: 'CharactersInAnImportedField', ops: 'MessagesWrittenInOneChange' });                                          // the most characters of a PMS's words one intent holds: what is longer goes on in a next part
const HOURS = require('../numbers').choices('PMSUpdateSchedule');
const WJ = '\u2060';                                         // a word joiner: nothing to the eye, and enough for the intent grammar not to read what follows an @ or a # as a name
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const DELETED = 'gone';                                       // in the place of a record's fingerprint: its app no longer has it (markGone)
const low = s => String(s).toLowerCase();
const whole = s => String(s).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000/g, '');      // half a character left by a cut, or sent that way, is dropped, and so is a zero byte

/* ---------- what can be said without Mench ---------- */
// A value as it is written: text, a number as it reads, Yes or No, a list with commas. Nothing for what holds nothing.
const say = v => v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '')
  : Array.isArray(v) ? v.map(say).filter(Boolean).join(', ') : typeof v === 'object' ? '' : whole(String(v).replace(/\r/g, '').replace(/\u0000/g, '').trim().slice(0, KEEPS.value));
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const names = list => [...new Map((Array.isArray(list) ? list : []).map(n => whole(String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)).trim()).filter(Boolean).map(n => [low(n), n])).values()];
// an address a booking site stands in for a guest with, or one that is nobody's, is never a reason to call two people one: which are, a line of #KnowWhatOtherServicesMean says (theirwords.js), and with no such line none is
const realEmail = e => !!e && theirs.says('nobody') && !theirs.means('nobody', low(e).replace('@', ' at ').replace(/[^\p{L}\p{N}]+/gu, ' '), true);
const realPhone = p => !!p && !/^\+?(\d)\1+$/.test(p) && !/^\+?1?(0{7,}|1234567890|5555555555)$/.test(p);
// Two names that can be one person's: the same first and last word, or one inside the other. No name on one side passes.
function sameName(a, b) {
  const words = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9À-￿ ]+/g, ' ').split(/\s+/).filter(Boolean);
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return true;
  if (x[0] === y[0] && x[x.length - 1] === y[y.length - 1]) return true;
  const inside = (s, t) => s.every(w => t.includes(w));
  return inside(x, y) || inside(y, x);
}
const camel = s => String(s).normalize('NFKD').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 36);

// Words from a PMS as an intent can hold them: an @ or a # that a guest typed is kept as they typed it and names nothing.
const bare = v => String(v ?? '').replace(/\u2060/g, '').trim();      // and what was written so, as it was given: an id that holds an address is asked for by it
const inert = v => whole(String(v ?? '').replace(/\r/g, '').replace(/\u0000/g, '').replace(/\u2060/g, '')).replace(/([@#])(?=\S)/g, '$1' + WJ);
const oneLine = (v, most = 200) => whole(inert(v).replace(/\s+/g, ' ').trim().slice(0, most)).trim();
// The words of a record, cut into as many intents as they need. `parts` are pieces that stay whole (the messages of a
// conversation); one piece longer than an intent is cut where it must be.
function cut(rec) {
  const units = (Array.isArray(rec.parts) ? rec.parts : [rec.text]).map(u => inert(u).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()).filter(Boolean), out = [];
  let cur = '';
  for (let u of units) {
    while (u.length > KEEPS.part) { if (cur) { out.push(cur); cur = ''; } out.push(whole(u.slice(0, KEEPS.part))); u = whole(u.slice(KEEPS.part)); }
    if (cur && cur.length + 2 + u.length > KEEPS.part) { out.push(cur); cur = ''; }
    cur = cur ? cur + '\n\n' + u : u;
  }
  if (cur || !out.length) out.push(cur);
  return out;
}

// A record of a kind that is an entity or an intent as Mench says (3900164.pmsmodel.js, `either`) is handed over as of an entity. As an intent, what it is called is its title, what it says of itself its words, and the rest a line each
function worded(spec, rec) {
  if (!spec.either || spec.as !== 'intent' || !rec || rec.unchanged || rec.title !== undefined) return rec;
  const { About: text = '', ...fields } = rec.fields || {}, key = spec.title.find(k => say(fields[k]) !== ''), title = key ? say(fields[key]) : ''; if (key === 'Title') delete fields.Title;
  return { ...rec, title, text, fields };
}
// How many links a field comes to: one for each thing, where it holds several
const linksOf = ([key, v]) => { const f = M.fieldOf.get(key); return f && f.several ? Several.split({ by: f.by, names: 0, find: () => 0, name: () => '' }, v && v.each ? v : say(v)).length : say(v) !== '' ? 1 : 0; }, linksIn = fields => Object.entries(fields || {}).reduce((n, x) => n + linksOf(x), 0);

// What one record would write: entities and links, and `held`: how many entities it makes that the run's connection is then
// placed over, one link apiece. Those links are not in `links`. Counted the way the import writes it, so a preview can
// say it beforehand.
function weigh(born, rec) {
  const k = M.KINDS[born];
  if (!k || !rec || rec.unchanged) return { entities: 0, links: 0, held: 0 };
  if (k.as === 'intent') {
    rec = worded(k, rec);
    // each intent names its connection, its kind and its print; the first also what it is about and what it carries; a later part its number and the first
    const filled = Object.values(rec.fields || {}).filter(v => say(v) !== '').length, chosen = Object.values(rec.options || {}).reduce((n, list) => n + names(list).length, 0);
    const tied = Object.values(rec.links || {}).reduce((n, list) => n + new Set((list || []).filter(Boolean).map(String)).size, 0), n = cut(rec).length;
    // a thread: its first intent names its connection, its kind, its message and its print, with what it is about; every later one its connection, its message and the intent it answers; one from our side also who it is for; each says which way it went (3900164.went.js); and the thread's latest is one link more
    if (k.thread) { const ms = (Array.isArray(rec.msgs) ? rec.msgs : []).filter(m => m && String(m.text || '').trim()); return ms.length ? { entities: 0, intents: ms.length, links: 5 + filled + chosen + tied + (ms.length - 1) * 3 + ms.length + ms.filter(m => m.side !== 'in' && m.side !== 'note').length, held: 0 } : { entities: 0, intents: 0, links: 0, held: 0 }; }
    return { entities: 0, intents: n, links: 3 + filled + chosen + tied + (n - 1) * 5, held: 0 };
  }
  if (k.as === 'part') return { entities: 0, links: linksIn(rec.fields), held: 0 };      // fields on a record its kind brought in
  if (k.as === 'option') return { entities: 1, links: 1, held: 1 };
  if (k.as === 'field') return { entities: 1, links: 3, held: 1 };
  const filled = linksIn(rec.fields) + (rec.custom || []).filter(c => say(c.value) !== '').length;
  if (k.as === 'self') return { entities: 0, links: filled, held: 0 };
  const chosen = Object.values(rec.options || {}).reduce((n, list) => n + names(list).length, 0), tied = Object.values(rec.links || {}).reduce((n, list) => n + new Set((list || []).filter(Boolean).map(String)).size, 0);
  return { entities: 1, links: 1 + filled + chosen + tied, held: 1 };
}

/* What changes of the links that tie two records (tie, below): { add: [{ a, b, value }], ended: [the ids of links], stand: how many there are then }.
     recs    what was read, each { id, ties, booked }. ties: { a kind of tie: the ids of the records that lead this one }, all there are of it
     now     the links Mench holds: { id, a: the one that leads, b: the one that follows, value: what ties them }
     names   Map(a value → the kind of tie it says);  of: the object a record's id stands for;  few: a record read by itself, and not all there are
   `booked` is said where a tie shows only while the one that leads is booked (a calendar): one that shows no more ended once the listing it comes from is
   booked again and the other is not closed for it. Until then nothing says that it did */
function tiesDue(recs, now, names, of, few = false) {
  const read = new Map(recs.map(r => [of(r.id), r]).filter(([id]) => id)), want = new Map(), held = new Set(), ended = [], key = x => x.a + ' ' + x.b + ' ' + x.value, always = recs.every(r => r.booked === undefined);
  for (const [b, r] of read) for (const [value, k] of names) for (const id of r.ties[k] || []) { const x = { a: of(id), b, value }; if (x.a && x.a !== b) want.set(key(x), x); }
  const over = l => { const r = read.get(l.b), lead = read.get(l.a); return !r ? always && !few : always || !!(lead && lead.booked); };      // (a tool that lists all it has says of one it lists no more that nothing ties it)
  for (const l of now) if (held.has(key(l)) || (!want.has(key(l)) && over(l))) ended.push(l.id); else held.add(key(l));
  const add = [...want].filter(([k]) => !held.has(k)).map(([, x]) => x);
  return { add, ended, stand: held.size + add.length };
}

/* ---------- many interactions at once ---------- */
// Many interactions at once, in the order given: [{ t: type, a: entity_in, b: entity_out, n: num, v: value, d: the interaction it replaces }]. Gives their ids in that order.
// A link that is taken back while the same link is written anew with another value is one interaction: the new one says which it takes the place of. (Both
// have the same place among the ids that are given back; `interactions`: how many were written.)
async function addMany(run, site, by, rows) {
  if (!rows.length) return Object.assign([], { interactions: 0 });
  const dead = rows.filter(r => r.t === REMOVAL && r.d), fresh = rows.filter(r => r.t !== REMOVAL && !r.d && r.a && r.b), of = (t, x, y) => N(t) + ':' + N(x) + ':' + N(y), taken = new Map(), place = new Map(), out = [];
  if (dead.length && fresh.length) {
    const free = new Map(); for (const l of await mench.links(run, { id: dead.map(r => r.d), entity_in: mench.SOME, entity_out: mench.SOME, alone: true }, 'id, entity_type AS type, entity_in, entity_out', 'id')) { const k = of(l.type, l.entity_in, l.entity_out); free.set(k, [...(free.get(k) || []), N(l.id)]); }
    for (const r of fresh) { const old = (free.get(of(r.t, r.a, r.b)) || []).shift(); if (old) taken.set(r, old); }
  }
  const gone$ = new Map([...taken].map(([r, old]) => [old, r])); for (const r of rows) if (!(r.t === REMOVAL && gone$.has(N(r.d)))) { place.set(r, out.length); out.push(r); }
  const ids = await mench.writeAll(run, site, by, out.map(c => ({ type: c.t, entity_in: c.a, entity_out: c.b, intent_in: c.p, num: c.n, value: c.v, replaces: c.d ?? taken.get(c) })));      // (p: the intent it stands at)
  return Object.assign(rows.map(c => ids[place.get(place.has(c) ? c : gone$.get(N(c.d)))]), { interactions: ids.length });
}

const ROWS = require('../numbers')({ records: 'ImportedRecordsOnAPage', texts: 'ImportedTextsOnAPage' });
// Another way whoever is on the other side of a thread wrote by than the booking site it names: its first intent stands on @MessagesChannels for each, once, with the second they first did. `X`: the entities by the
// handle they were born with; `ways`: Map(way → that second). Gives how many links were written
async function cameBy(run, X, site, by, head, ways) {
  const list = X.messageschannels; if (!list) return 0; let n = 0;
  const had = (await mench.links(run, { intent_in: head, entity_out: list, entity_type: LISTED, entity_creator: by }, 'l.entity_in')).map(r => N(r.entity_in));
  for (const [way, at] of ways) { const to = X[low(M.WAYS[way] || '')]; if (to && !had.includes(to)) { await mench.write(run, site, by, LISTED, { entity_in: to, entity_out: list, intent_in: head, num: at }); n++; } }
  return n;
}
module.exports = ({ pool, q, pub = null, sitekey, keys, freeHandle, log = () => {}, moved = () => {}, batch = 10, rest = 20 }) => {
  let heardBy = null;                                        // who is told of a message from the other side as it is written (onInbound)
  let filesBy = null;                                        // who fetches the photos and files that came with messages (onFiles)
  // Who is told of what an app brought in that is new, or changed of what Mench held: { conn, site, born, list: [{ id or intent, made, gone?, says: [{ f, text } or { f, a }], of: [what it belongs to] }] }, once it is written (onNews). A loop may wait
  // for it (apps/3904406.news.js). Nothing is said of a first reading, of which everything is new, nor of what was read back after a change made here (`quiet`); and what somebody writes in a talk is told as a message (onInbound)
  let newsBy = null;
  const news = (c, born, list) => { if (newsBy && list && list.length && !c.quiet) try { newsBy({ conn: c.by, site: c.site, born, list }); } catch (e) { /* told, not waited for */ } };
  class Stop extends Error {}
  // `batch`: how many records one change holds (some three hundred interactions, written in well under a second); `rest`: the
  // milliseconds left between two of them, so the site's own writes and reads get through while an import goes on
  const breathe = () => rest > 0 ? new Promise(r => setTimeout(r, rest)) : null;

  /* ---------- the model's entities, by the handles they were born with ---------- */
  const ids = () => made('the model of the connections', idsRead);
  // @Loops, found by the handle it was born with: an intent that references it is a loop
  const loopsId = async () => N((await idsOf(q, ['Loops'])).loops) || 0;
  // Brought in by a loop's run: a new record's first intent answers the loop with a +# line, so it is traced to the loop that
  // brought it, as every intent a loop's agent writes is. Written again later (`intent`, the intent it was), it keeps the loops it
  // answered, as it keeps who has a task. Like those lines, they are no part of its print: the PMS's record is the same with them
  // or without them.
  async function loopLines(run, c, intent) {
    if (!intent) return c.loop && c.loop.hashtag ? ['+#' + c.loop.hashtag] : [];
    const rows = await mench.links(run, { with: { p: 'intent_out' }, intent_in: N(intent), entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.body': mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in = :x AND x.entity_out IS NULL AND x.intent_out IS NULL)', given: { x: await loopsId() } }, 'DISTINCT p.hashtag');
    return [...new Set((rows.rows || rows).map(r => '+#' + r.hashtag))];
  }
  // The files the intent of a message shows (attach), for writing it anew: nothing its app says of it names them
  async function fileLines(run, intent) {
    if (!intent) return []; const of = [IMAGE, VIDEO, AUDIO, N((await idsOf(q, ['PDFDocument'])).pdfdocument)].filter(Boolean);
    return [...new Set((await mench.links(run, { intent_in: N(intent), entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = l.entity_in AND k.entity_in = ANY(:of::bigint[]) AND k.entity_type = :include AND k.intent_in IS NULL AND k.intent_out IS NULL)', given: { of, include: INCLUDE } }, 'l.entity_in', 'l.id')).map(l => '@' + N(l.entity_in)))];
  }
  /** What came with a message, shown by its intent from now on: a line that references each of these files. As the connection that brought it in. Gives how many interactions that took @param {any} site @param {number} by @param {number} intent @param {number[]} files */
  const attach = (site, by, intent, files) => write(async run => { let n = 0; for (const id of files) n += await lined(run, site, by, intent, '@' + N(id), true); return n; });
  // the lines put in an intent's head, before its body: what follows its first blank line
  const intoHead = (text, lines) => { if (!lines.length) return text; const at = text.indexOf('\n\n'); return at < 0 ? text + '\n' + lines.join('\n') : text.slice(0, at) + '\n' + lines.join('\n') + text.slice(at); };
  async function idsRead() {
    await M.look(q);                                         // the fields, as Mench lists them today
    const want = [...[...M.fieldOf.values()].map(f => f.handle), ...[...M.choiceOf.values()].map(c => c.handle), ...Object.keys(M.KINDS), ...M.OWN, ...M.TIES, 'PMSConnections'];
    const got = await idsOf(q, want), id = h => got[low(h)] || 0;
    const field = new Map([...M.fieldOf.values()].map(f => [f.key, id(f.handle)])), choice = new Map([...M.choiceOf.values()].map(c => [c.key, id(c.handle)])), kind = new Map(Object.keys(M.KINDS).map(k => [k, id(k)]));
    const lacks = [...field].filter(x => !x[1]).map(x => x[0]).concat([...choice].filter(x => !x[1]).map(x => x[0]), [...kind].filter(x => !x[1]).map(x => x[0]));
    // the entities of the task engine and Mench's skill entity: found by the handle they were born with, or the one they have today
    const extra = {}, wantX = [M.TASK.todo, M.TASK.space, M.TASK.due, M.TASK.start, ...M.TASK.states, ...Object.values(M.KINDS).flatMap(k => k.names || []), 'MessagesChannels', ...Object.values(M.WAYS), ...Object.values(M.WENT)], gotX = await idsOf(q, wantX);
    const lost = wantX.map(low).filter(h => !gotX[h]);
    if (lost.length) for (const r of await mench.entities(q, { named: lost, by: '1' }, 'lower(handle) AS h, min(id) AS id')) gotX[r.h] = N(r.id);
    for (const h of wantX) extra[low(h)] = N(gotX[low(h)]) || 0;
    const several = await Several.read(q, [...M.fieldOf.values()].filter(f => f.several && id(f.handle)).map(f => ({ id: id(f.handle), by: f.by, names: f.names ? id(M.choiceOf.get(f.names).handle) : 0 })));      // the fields that hold several things of one (3900164.several.js)
    const lists = Object.assign(await fromList.read(q, [...M.fieldOf.values()].filter(f => f.list).map(f => ({ id: id(f.handle), key: f.key, many: f.many, list: f.list }))), { several });      // the fields that choose from a whole list, and what stands on each
    return { field, choice, kind, lists, several, extra, connections: id('PMSConnections'), done: id('PMSConversationDone'), tie: new Map(M.TIES.map(k => [k, id(k)])), ready: !lacks.length && !!id('PMSRunning') && !!id('PMSImportReports'), lacks };
  }

  /* ---------- writing ---------- */
  // One change: under the writer lock, which every write of the site waits for. So an import writes in small
  // parts, a few hundred interactions at the most, and lets the others through between them.
  async function write(work) {
    return together(pool, work);
  }
  const link = (a, b, v, n) => ({ t: INCLUDE, a, b, v: v ?? null, n: n ?? null }), gone = d => ({ t: REMOVAL, d });
  const opaque = () => 'S' + crypto.randomBytes(7).toString('hex');

  /* ---------- what one run of an import knows ---------- */
  // conn: { id, handle }; pmsId: the PMS's entity; account: its account's id at the PMS; others: the member's other connections.
  // adopt: for a connection that makes nothing of its own (a pricing tool), the PMS connections of the same company whose objects
  // its records stand for: [{ id, pmsId, account, names }]. Its records are written on those objects, and never as new ones.
  async function open({ site, me, conn, company = 0, pmsId, account, others = [], kin = [], state, wanted: picked = null, adopt = null, few = false, quiet = false, turn = null, leave = null }) {
    const at = await ids();
    if (!at.ready) throw new Error('Mench does not hold the PMS model yet: ' + at.lacks.slice(0, 5).join(', '));
    const k = await keys();
    const covers = new Map((await mench.entities(q, { id: [...at.kind.values(), ...at.choice.values()].filter(Boolean) }, `id, coalesce(cover, '') AS cover`)).map(r => [N(r.id), r.cover]));
    // what this run brings in is placed under its connection, and under nothing else: the connection is what sits under
    // its site, its company and its member
    const mineAll = [...new Set([conn.id, ...others, ...kin])], holders = [N(conn.id)];
    if (N(me && me.id) && !(await mench.links(q, { entity_in: N(me.id), entity_out: conn.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length)
      await write(run => addMany(run, site.id, N(me.id), [link(N(me.id), conn.id)]));      // a connection made before this was so: placed under its member, by the member
    // what the member's connections have placed under each of them so far: nothing is placed there twice
    const under = new Map(holders.map(h => [h, new Set()]));
    for (const r of await mench.links(q, { entity_in: holders, entity_creator: mineAll, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_in, l.entity_out')) under.get(N(r.entity_in)).add(N(r.entity_out));
    // the connection itself sits under its site: placed there when it was made, and here for one made before that was so
    if (!(await mench.links(q, { entity_in: site.id, entity_out: conn.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) await write(run => addMany(run, site.id, conn.id, [link(site.id, conn.id)]));
    // the member the run is made for is placed under the connection, by the connection, when the run brings in intents: an intent is
    // limited to the connection's own entity, and the site opens such an intent for the members under that entity
    if (N(me && me.id) && (!picked || [...picked].some(b => (M.KINDS[b] || {}).as === 'intent')) && !(await mench.links(q, { entity_in: conn.id, entity_out: N(me.id), entity_type: INCLUDE, alone: true }, '1', '', 1)).length)
      await write(run => addMany(run, site.id, conn.id, [link(conn.id, N(me.id))]));
    // `others`: the member's other connections, whose people may be the same people. `kin`: the member's earlier connections to this same account, removed since: what they brought in is taken up, not written again
    const c = { site: site.id, company: N(company) || 0, me, conn, by: conn.id, pmsId, account: String(account), mine: mineAll, kin: [...new Set(kin)].filter(id => id !== conn.id), at, k, covers, state,
      ident: new Map(), elder: new Map(), opts: new Map(), cf: null, people: new Map(), intents: new Map(), space: 0, interactions: 0, placed: 0, holders, under, stop: () => !!(state && state.stop),
      adopt: Array.isArray(adopt) ? adopt : null, unmet: [], few: !!few, quiet: !!quiet, news: null,
      // a whole run writes a few records at a time and lets what is read on its own through between them (`turn`), and leaves alone whatever was read on its own since it began (`leave`): that is newer than what its list said
      leave: leave || (() => false), said: { in: 0, team: 0, own: 0, lost: 0 }, lost: new Map(), marks: new Map(),      // lost: { a kind → the ids, at the app, of the records its whole list left out }
      // a kind left unticked is not brought in through another: no tags on a listing when tags were left out
      left: new Set(picked ? Object.keys(M.KINDS).filter(k => !picked.has(k)) : []) };
    let mine = false;                                          // (what is written within a turn, such as somebody a message names, is of the same turn)
    c.turn = fn => !turn || mine ? fn() : turn(async () => { mine = true; try { return await fn(); } finally { mine = false; } });
    return c;
  }
  const blindOf = (c, kindId, id) => sitekey.blind(c.k, kindId, c.pmsId + ':' + c.account + ':' + id);
  // The links that place these entities under each holder of the run, where it does not hold them yet: each once.
  const lacks = (c, id) => !!id && c.holders.some(h => !c.under.get(h).has(id));
  const sited = (c, list) => { const out = []; for (const id of list) if (id) for (const h of c.holders) { const has = c.under.get(h); if (!has.has(id)) { has.add(id); out.push(link(h, id)); } } c.placed += out.length; return out; };
  // The same for entities already written (an object brought in before its holders were kept, an option this connection
  // made earlier): in changes of their own, a few hundred at a time. Gives how many links were written.
  async function place(c, list) {
    const todo = [...new Set(list)].filter(id => lacks(c, id));
    let n = 0;
    for (let i = 0; i < todo.length; i += 100) { const rows = sited(c, todo.slice(i, i + 100)); n += rows.length; await write(run => addMany(run, c.site, c.by, rows)); await breathe(); }
    c.interactions += n;
    return n;
  }

  // The marks by which this connection knows its records of a kind (`blinds`: of these alone), as they stand: blind → [{ id, link, fp, pid }], the newest last. A record has one. It
  // has two where two servers wrote it in the same moment, as two answer for a while at each update of the site
  async function marksIn(run, c, kindId, blinds = null) {
    const out = new Map();
    for (const r of await mench.links(run, { entity_in: kindId, entity_creator: c.by, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, ...(blinds ? { num: blinds } : {}) }, 'l.id, l.entity_out, l.num, l.value', 'l.id')) {
      const [pid = '', fp = ''] = String(r.value || '').split('\n'), k = String(r.num); out.set(k, [...(out.get(k) || []), { id: N(r.entity_out), link: N(r.id), fp, pid }]);
    }
    return out;
  }
  // Every record of a kind this connection has brought in: { blind → { id, link, fp } }, read once for a run and kept up as it writes. `twice`: it has more than one mark, so it is written again with one.
  async function identOf(c, born) {
    if (c.ident.has(born)) return c.ident.get(born);
    const map = new Map(), all = new Set();
    for (const [blind, marks] of await marksIn(q, c, c.at.kind.get(born))) { const last = marks.at(-1); map.set(blind, { ...last, twice: marks.length > 1 && marks.every(x => x.id === last.id) }); for (const x of marks) all.add(x.id); }
    const held = { map, all };
    c.ident.set(born, held);
    return held;
  }

  // What earlier connections to the same account brought in of a kind: { blind → the object }. The newest wins.
  async function elderOf(c, born) {
    if (c.elder.has(born)) return c.elder.get(born);
    const map = new Map();
    if (c.kin.length) for (const r of await mench.links(q, { entity_in: c.at.kind.get(born), entity_creator: c.kin, entity_type: INCLUDE, entity_out: mench.SOME, num: mench.SOME, alone: true }, 'l.entity_out, l.num', 'l.id')) map.set(String(r.num), N(r.entity_out));
    c.elder.set(born, map);
    return map;
  }

  /* ---------- a connection that makes nothing of its own ---------- */
  // A pricing tool prices the listings of a PMS: what it holds is written on the listing a PMS connection of the same
  // company already brought in, and never as a new one. A record of it says which PMS its listing is of and the id that PMS
  // gave it (`rec.at`); the listing is found by the blind index the PMS connection wrote for it. What each of these
  // connections holds of a kind: { connection → { blind → the object } }.
  async function heldBy(kindId, conns) {
    const by = new Map(conns.map(id => [N(id), new Map()]));
    if (by.size && kindId) for (const r of await mench.links(q, { entity_in: kindId, entity_creator: [...by.keys()], entity_type: INCLUDE, entity_out: mench.SOME, num: mench.SOME, alone: true }, 'l.entity_out, l.num, l.entity_creator AS creator', 'l.id'))
      by.get(N(r.creator)).set(String(r.num), N(r.entity_out));
    return by;
  }
  const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  // The object a record stands for, and through which connection it was found: { obj, entity }, or null. The connections
  // whose PMS goes by the name the record gives are asked; where none does, all of them, since the index holds the PMS,
  // the account and the id together and so cannot meet another PMS's listing by chance.
  function metIn(k, kindId, sources, by, rec) {
    const at = rec && rec.at;
    if (!at || at.id === undefined || at.id === null || at.id === '') return null;
    const named = at.pms ? sources.filter(s => (s.names || []).includes(plain(at.pms))) : [];
    for (const s of named.length ? named : sources) { const obj = (by.get(N(s.id)) || new Map()).get(String(sitekey.blind(k, kindId, s.pmsId + ':' + s.account + ':' + at.id))); if (obj) return { obj, source: N(s.id) }; }
    return null;
  }
  const adoptOf = async (c, born) => { if (!c.adopted) c.adopted = new Map(); if (!c.adopted.has(born)) c.adopted.set(born, await heldBy(c.at.kind.get(born), c.adopt.map(s => s.id))); return c.adopted.get(born); };
  const leftOut = rec => ({ name: whole(String((rec && rec.name) || '').replace(/\s+/g, ' ').trim().slice(0, 80)), pms: String((rec && rec.at && rec.at.pms) || '').slice(0, 40), where: whole(String((rec && rec.where) || '').replace(/\s+/g, ' ').trim().slice(0, 60)) });
  // For a preview: how many of these records stand for an object the entities hold, through which of them, and which do not.
  async function fits(sources, born, recs) {
    const at = await ids(), k = await keys(), kindId = at.kind.get(born), by = await heldBy(kindId, sources.map(s => s.id)), out = { matched: 0, through: {}, missing: [], objects: [], met: [] };
    for (const rec of recs || []) { const m = metIn(k, kindId, sources, by, rec); out.met.push(m ? m.obj : 0); if (m) { out.matched++; out.through[m.source] = (out.through[m.source] || 0) + 1; out.objects.push(m.obj); } else out.missing.push(leftOut(rec)); }
    return out;
  }

  /* ---------- options: the entities a choice offers ---------- */
  // Under the writer lock: the named entities placed under a list since this run read it, added to what the run knows. Two
  // imports at once (two connections started together, or two updates the schedule starts in the same minute) each keep
  // their own list for the whole run; without this a name both meet for the first time (a channel, a status, a property
  // type, a custom field) would be written once by each. Asked only when a run is about to write a name it does not know.
  async function since(run, listId, byName, ids = null) {
    for (const r of await mench.links(run, { with: { u: 'entity_out' }, entity_in: listId, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, u.name', 'l.id')) {
      const name = low(String(r.name || '').replace(/\s+/g, ' ').trim());
      if (name && !byName.has(name)) byName.set(name, N(r.id));
      if (ids) ids.add(N(r.id));
    }
  }
  async function optionsOf(c, choiceKey) {
    if (c.opts.has(choiceKey)) return c.opts.get(choiceKey);
    const fieldId = c.at.choice.get(choiceKey), o = { field: fieldId, byName: new Map(), ids: new Set(), mine: new Set(), made: new Set() };
    for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: fieldId, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, u.name, l.entity_creator AS creator, u.entity_creator AS maker', 'l.id')) {
      const name = low(String(r.name || '').replace(/\s+/g, ' ').trim());
      if (name && !o.byName.has(name)) o.byName.set(name, N(r.id));
      o.ids.add(N(r.id)); if (N(r.creator) === c.by) o.mine.add(N(r.id));
      if (N(r.maker) === c.by) o.made.add(N(r.id));          // an option this connection wrote itself, which its site holds; one that was there already is nobody's to place
    }
    // and by every name it was ever called: an entity renamed on Mench ("Canceled", a tag, a channel) is the one a PMS's word still means, and is not written a second time
    for (const [id, names] of await entities.called(q, [...o.ids])) for (const n of names) if (!o.byName.has(low(n))) o.byName.set(low(n), id);
    c.opts.set(choiceKey, o);
    return o;
  }
  // The options these names stand for, written where Mench does not hold them yet, and each marked as one this
  // connection has (a link under the choice, by the connection). Gives { ids, made, marked }.
  async function ensureOptions(c, choiceKey, list, about = null) {
    const spec = M.choiceOf.get(choiceKey), o = await optionsOf(c, choiceKey), want = names(list), out = { ids: [], made: 0, marked: 0 };
    const fresh = want.filter(n => !o.byName.has(low(n)));
    for (let i = 0; i < fresh.length; i += 12) await write(async run => {
      await since(run, o.field, o.byName, o.ids);              // what another import wrote under this choice meanwhile: that one is taken, not written again
      for (const name of fresh.slice(i, i + 12)) {
        if (o.byName.has(low(name))) continue;
        const handle = await freeHandle(run, spec.prefix + (camel(name) || 'Option'));
        const [id] = await addMany(run, c.site, c.by, [{ t: ENTITY, v: '@' + handle + '\n' + (c.covers.get(c.at.choice.get(choiceKey)) || '') + '\n' + name.replace(/\n/g, ' ') + '\n' + ((about && about.get(low(name))) || spec.about()) }]);
        const placing = sited(c, [id]);
        await addMany(run, c.site, c.by, [link(o.field, id), ...placing]);
        o.byName.set(low(name), id); o.ids.add(id); o.mine.add(id); o.made.add(id); out.made++; c.interactions += 2 + placing.length;
      }
    });
    // worked out after the new ones are written: an option another import wrote meanwhile is marked as one this connection has, like any that was there
    const mark = want.filter(n => o.byName.has(low(n)) && !o.mine.has(o.byName.get(low(n))));
    for (let i = 0; i < mark.length; i += 100) await write(async run => {
      const part = mark.slice(i, i + 100).map(n => o.byName.get(low(n))).filter(id => !o.mine.has(id));
      await addMany(run, c.site, c.by, part.map(id => link(o.field, id)));
      for (const id of part) o.mine.add(id);
      out.marked += part.length; c.interactions += part.length;
    });
    out.ids = want.map(n => o.byName.get(low(n))).filter(Boolean);
    await place(c, out.ids.filter(id => o.made.has(id)));
    return out;
  }

  /* ---------- fields an operator added in their PMS ---------- */
  // Two kinds of them: on a listing (ListingCustomFields) and on a booking (ReservationCustomFields). A field is an entity
  // under its kind's list; a connection marks the fields it has with a link from the list to the field, written by the
  // connection, its value the field's id at the PMS on the first line and the name the PMS gives it on the second. That
  // mark is the field's mapping: the entity it is marked on is the entity its values are written from. The same name in
  // another connection is the same entity, until a member maps it to another.
  const markOf = v => { const [id = '', name = ''] = String(v || '').split('\n'); return { id: id.trim(), name: name.trim() }; };
  // { the field's id at the PMS → its entity }, for this connection and this kind: read from the links that mark each one as its own.
  async function customOf(c, born = 'ListingCustomFields') {
    if (!c.cf || typeof c.cf.get !== 'function') c.cf = new Map();
    if (c.cf.has(born)) return c.cf.get(born);
    const list = c.at.kind.get(born), cf = { born, list, byId: new Map(), byName: new Map(), names: new Map(), marks: new Map(), ids: new Set(), made: new Set() };
    if (list) for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, 'l.id AS link, l.entity_out AS id, u.name, l.entity_creator AS creator, u.entity_creator AS maker, l.value', 'l.id')) {
      const name = low(String(r.name || '').replace(/\s+/g, ' ').trim());
      if (name && !cf.byName.has(name)) cf.byName.set(name, N(r.id));
      if (N(r.maker) === c.by) cf.made.add(N(r.id));
      if (N(r.creator) !== c.by) continue;
      cf.ids.add(N(r.id));
      const m = markOf(r.value);
      if (m.id) { cf.byId.set(m.id, N(r.id)); cf.marks.set(m.id, N(r.link)); if (m.name) cf.names.set(m.id, m.name); }
    }
    c.cf.set(born, cf);
    return cf;
  }
  // defs: [{ id, name, type: text | decimal | date }]
  async function ensureCustom(c, defs, born = 'ListingCustomFields') {
    const cf = await customOf(c, born), spec = M.KINDS[born], out = { made: 0, marked: 0, same: 0, moved: 0 };
    // a field this connection marked under the other kind before the two were told apart: its mark is moved here, on the same
    // entity, so the values it holds stay where they are
    const others = await Promise.all(Object.keys(M.KINDS).filter(b => b !== born && M.KINDS[b].as === 'field' && c.at.kind.get(b)).map(b => customOf(c, b)));
    const todo = defs.map(d => ({ id: String(d.id), name: whole(String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 80)).trim(), type: M.TYPE[d.type] || M.TYPE.text })).filter(d => d.id && d.name);
    for (let i = 0; i < todo.length; i += 10) await write(async run => {
      if (todo.slice(i, i + 10).some(d => !cf.byId.has(d.id) && !cf.byName.has(low(d.name)))) await since(run, cf.list, cf.byName);      // a field of that name another import wrote meanwhile is taken, not written again
      for (const d of todo.slice(i, i + 10)) {
        if (cf.byId.has(d.id)) {
          // a mark written before the name was kept with it gets it, so the window that maps the fields can say what the PMS calls it
          if (cf.names.get(d.id) === d.name) { out.same++; continue; }
          const was = cf.marks.get(d.id), entity = cf.byId.get(d.id);
          const [, mark] = await addMany(run, c.site, c.by, [gone(was), link(cf.list, entity, d.id + '\n' + d.name)]);
          cf.marks.set(d.id, N(mark)); cf.names.set(d.id, d.name); c.interactions += 2; out.same++;
          continue;
        }
        const elsewhere = others.find(o => o.byId.has(d.id));
        let entity = elsewhere ? elsewhere.byId.get(d.id) : cf.byName.get(low(d.name));
        if (elsewhere) {
          await addMany(run, c.site, c.by, [gone(elsewhere.marks.get(d.id))]);
          elsewhere.byId.delete(d.id); elsewhere.marks.delete(d.id); elsewhere.names.delete(d.id);
          if (![...elsewhere.byId.values()].includes(entity)) elsewhere.ids.delete(entity);
          out.moved++; c.interactions++;
        } else if (!entity) {
          const handle = await freeHandle(run, spec.prefix + (camel(d.name) || 'Field'));
          [entity] = await addMany(run, c.site, c.by, [{ t: ENTITY, v: '@' + handle + '\n' + (c.covers.get(cf.list) || '') + '\n' + d.name + '\n' + spec.about() }]);
          const placing = sited(c, [entity]);
          await addMany(run, c.site, c.by, [link(FORM, entity), link(d.type, entity), ...placing]);
          cf.byName.set(low(d.name), entity); cf.made.add(entity); out.made++; c.interactions += 3 + placing.length;
        } else out.marked++;
        const [mark] = await addMany(run, c.site, c.by, [link(cf.list, entity, d.id + '\n' + d.name)]);
        cf.byId.set(d.id, entity); cf.marks.set(d.id, N(mark)); cf.names.set(d.id, d.name); cf.ids.add(entity); c.interactions++;
      }
    });
    await place(c, todo.map(d => cf.byId.get(d.id)).filter(id => cf.made.has(id)));
    return out;
  }

  /* ---------- mapping a connection's custom fields ----------
     "The custom field mapping is essentially giving the entity a clear view of what corresponding entities have been created in
     the Mench protocol to represent those custom fields." For one connection and one kind of field: each field as the PMS
     calls it, the entity it is mapped to, its type, how many of the connection's records hold a value in it, and the fields of
     other connections mapped to the same entity. A member can map a field to another entity: one of the same kind that a
     field of any connection is mapped to, or an entity of its own. */
  const TYPE_OF = new Map(Object.entries(M.TYPE).map(([k, v]) => [N(v), k]));
  const marksOf = (list, connId) => mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_creator: connId, entity_type: INCLUDE, alone: true }, `l.id AS link, l.entity_out AS id, l.value, u.handle, u.name, coalesce(u.cover, '') AS cover`, 'l.id');
  // the records of the kinds a field kind's values are held on, that this connection brought in, as SQL taking $2 (the connection), $3 (Include), $4 (the lists of those kinds)
  const OBJECTS = `SELECT k.entity_out FROM mench.active_links k WHERE k.entity_in = ANY($4::bigint[]) AND k.entity_creator = $2 AND k.entity_type = $3 AND k.entity_out IS NOT NULL AND ${LIVE('k')}`;
  async function customMap(connId, born) {
    const at = await ids(), spec = M.KINDS[born], list = at.kind.get(born), objKind = spec && spec.of ? at.kind.get(spec.of) : 0;
    if (!spec || spec.as !== 'field' || !list) return { fields: [], shared: [], choices: [] };
    const marks = await marksOf(list, connId), entities = [...new Set(marks.map(r => N(r.id)))];
    const counts = new Map(entities.length && objKind ? (await q(`SELECT l.entity_in AS id, count(*)::int AS n FROM mench.active_links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_creator = $2 AND l.entity_type = $3 AND l.value IS NOT NULL AND ${LIVE('l')}
      AND l.entity_out IN (${OBJECTS}) GROUP BY 1`, [entities, connId, INCLUDE, [objKind]])).map(r => [N(r.id), N(r.n)]) : []);
    const types = new Map(entities.length ? (await mench.links(q, { entity_out: entities, entity_in: [...TYPE_OF.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.entity_in AS t')).map(r => [N(r.id), TYPE_OF.get(N(r.t))]) : []);
    const shared = entities.length ? await mench.links(q, { entity_in: list, entity_out: entities, entity_creator: { not: connId }, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.entity_creator AS conn, l.value', 'l.id') : [];
    const choices = await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `DISTINCT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover`);
    return {
      fields: marks.map(r => { const m = markOf(r.value); return m.id ? { id: m.id, name: m.name || r.name || r.handle, entity: { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover }, type: types.get(N(r.id)) || 'text', values: counts.get(N(r.id)) || 0 } : null; }).filter(Boolean),
      shared: shared.map(r => ({ entity: N(r.id), conn: N(r.conn), name: markOf(r.value).name })).filter(x => x.conn),
      choices: choices.map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover })).sort((a, b) => listOrder.names(a.name, b.name))
    };
  }
  // The fields of a kind that these connections have, each with what its PMS calls it: [{ id: its entity, by: the connection, name }], in the order they came
  const calledBy = async (born, conns) => { const list = (await ids()).kind.get(born); return list && conns.length ? (await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_creator: conns, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id, l.entity_creator AS creator, l.value', 'l.id')).map(r => ({ id: N(r.id), by: N(r.creator), name: markOf(r.value).name })) : []; };
  // The fields of one kind that a connection has: [{ id: as its PMS knows it, entity, type }]
  async function fieldsHeld(connId, born) {
    const at = await ids(), list = at.kind.get(born), marks = list ? (await marksOf(list, connId)).map(r => ({ id: markOf(r.value).id, entity: N(r.id) })).filter(x => x.id) : [];
    const types = new Map(marks.length ? (await mench.links(q, { entity_out: marks.map(x => x.entity), entity_in: [...TYPE_OF.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.entity_in AS t')).map(r => [N(r.id), TYPE_OF.get(N(r.t))]) : []);
    return marks.map(x => ({ ...x, type: types.get(x.entity) || 'text' }));
  }
  // The options of a choice (its tags, its amenities) a connection has, and which of them it says of these things: { all: [{ id, handle, name }], on: thing → Set of options }
  async function optionsHeld(connId, choiceKey, objIds) {
    const at = await ids(), choice = at.choice.get(choiceKey), all = choice ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: choice, entity_creator: N(connId), entity_type: INCLUDE, alone: true }, `DISTINCT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : [], on = new Map();
    if (all.length && objIds.length) for (const l of await mench.links(q, { entity_in: all.map(u => N(u.id)), entity_out: objIds.map(N), entity_creator: N(connId), entity_type: INCLUDE, value: mench.NONE, alone: true }, 'l.entity_in, l.entity_out')) (on.get(N(l.entity_out)) || on.set(N(l.entity_out), new Set()).get(N(l.entity_out))).add(N(l.entity_in));
    return { all: all.map(u => ({ id: N(u.id), handle: u.handle, name: u.name })), on };
  }
  // The entity a connection keeps a record of a kind as, by the id its PMS gave it (the first line of the link that places it under the kind). 0 when it holds none.
  async function objOf(connId, born, pmsId) {
    const at = await ids(), kindId = at.kind.get(born);
    const [r] = kindId ? await mench.links(q, { entity_in: kindId, entity_creator: N(connId), entity_type: INCLUDE, num: mench.SOME, alone: true, if: `split_part(l.value, E'\\n', 1) = :x`, given: { x: String(pmsId) } }, 'l.entity_out', 'l.id DESC', 1) : [];
    return r ? N(r.entity_out) : 0;
  }
  // the fields of a kind that choose from a whole list (its currency, its language)
  const listedOf = (at, born) => M.keysOf(born).map(k => N(at.field.get(k))).filter(id => at.lists.fields.has(id));
  // What a connection holds of every record of a kind, for a look that compares its PMS's list with Mench and writes nothing:
  // { the record's id at the PMS → { obj, values: { field entity → [text] } } }, the values the connection itself wrote. What stands under an entity of a list is said by its number ("@26092").
  async function heldOf(connId, born) {
    const at = await ids(), kindId = at.kind.get(born), out = new Map(), byObj = new Map();
    if (!kindId) return out;
    for (const r of await mench.links(q, { entity_in: kindId, entity_creator: N(connId), entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id')) {
      const e = { obj: N(r.entity_out), values: new Map() }; out.set(String(r.value || '').split('\n')[0], e); byObj.set(e.obj, e);
    }
    for (const l of byObj.size ? await mench.links(q, { entity_creator: N(connId), entity_type: INCLUDE, value: mench.SOME, entity_in: mench.SOME, alone: true, if: `l.value <> '' AND l.entity_out IN (SELECT k.entity_out FROM mench.active_links k WHERE k.entity_in = :kindId AND k.entity_creator = :connId AND k.entity_type = :include AND k.num IS NOT NULL AND ${LIVE('k')})`, given: { kindId, connId: N(connId), include: INCLUDE } }, 'l.entity_in, l.entity_out, l.num, l.value', listOrder.LEADS('l')) : []) {
      const e = byObj.get(N(l.entity_out)); if (!e) continue;
      const f = N(l.entity_in); e.values.set(f, [...(e.values.get(f) || []), String(l.value)]);      // (of a field that holds several, each by itself, in their order)
    }
    for (const l of byObj.size ? await fromList.said(q, at.lists, listedOf(at, born), { entity_out: [...byObj.keys()], entity_creator: N(connId) }) : []) if (l.of) byObj.get(l.obj).values.set(l.field, l.of.map(id => '@' + id));      // (what it chooses from a list: where it stands, and not in which word)
    return out;
  }
  // And what each of those records is placed under: its tags, amenities, channels and types, and the owners and the multi-unit it
  // belongs to. `apart(rec, obj)` gives '' where the record as the app gives it is placed as Mench has it, else the name of
  // the choice, or of the kind, that differs. `kinds`: the kinds the connection reads: a choice its member left out of the import
  // is not compared.
  async function placesOf(connId, born, kinds) {
    const at = await ids(), kindId = at.kind.get(born), spec = M.KINDS[born], under = new Map(), choices = [], kin = [];
    if (!kindId || !spec || spec.as !== 'object') return () => '';
    const reads = new Set(kinds), list = `SELECT k.entity_out FROM mench.active_links k WHERE k.entity_in = $1 AND k.entity_creator = $2 AND k.entity_type = $3 AND k.num IS NOT NULL AND ${LIVE('k')}`;
    for (const r of await q(`SELECT l.entity_in, l.entity_out FROM mench.active_links l WHERE l.entity_creator = $2 AND l.entity_type = $3 AND l.value IS NULL AND l.entity_in IS NOT NULL AND ${LIVE('l')} AND l.entity_out IN (${list})`, [kindId, N(connId), INCLUDE])) (under.get(N(r.entity_out)) || under.set(N(r.entity_out), new Set()).get(N(r.entity_out))).add(N(r.entity_in));
    for (const key of M.keysOf(born).filter(k => M.choiceOf.has(k) && at.choice.get(k) && !(M.KINDS[k] && M.KINDS[k].as === 'option' && !reads.has(k)))) {
      const byName = new Map(), all = new Set();
      for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.choice.get(key), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, u.name', 'l.id')) { const n = low(String(r.name || '').replace(/\s+/g, ' ').trim()); if (n && !byName.has(n)) byName.set(n, N(r.id)); all.add(N(r.id)); }
      choices.push({ key, byName, all });
    }
    for (const target of Object.keys(spec.rel || {}).filter(t => !spec.rel[t].over && at.kind.get(t))) {
      const byId = new Map(), all = new Set();
      for (const r of await mench.links(q, { entity_in: at.kind.get(target), entity_creator: N(connId), entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id')) { byId.set(String(r.value || '').split('\n')[0], N(r.entity_out)); all.add(N(r.entity_out)); }
      kin.push({ key: target, byId, all });
    }
    const same = (want, all, on) => [...want].every(id => on.has(id)) && ![...on].some(id => all.has(id) && !want.has(id));
    return (rec, obj) => {
      const on = under.get(N(obj)) || new Set();
      for (const { key, byName, all } of choices) {
        if (!rec.options || rec.options[key] === undefined) continue;
        const want = names(rec.options[key]).map(n => byName.get(low(n)));
        if (want.some(id => !id) || !same(new Set(want), all, on)) return key;
      }
      for (const { key, byId, all } of kin) {
        if (!rec.links || rec.links[key] === undefined) continue;      // (one Mench does not hold yet cannot be tied to: it is no difference)
        const want = new Set((rec.links[key] || []).filter(Boolean).map(id => byId.get(String(id))).filter(id => id && id !== N(obj)));
        if (!same(want, all, new Set([...on].filter(id => id !== N(obj))))) return key;
      }
      return '';
    };
  }
  // { the id of a field at the PMS → the entity it is mapped to }, for one connection and one kind of field
  async function customEntities(connId, born) {
    const at = await ids(), list = at.kind.get(born), out = new Map();
    if (list) for (const r of await marksOf(list, connId)) { const m = markOf(r.value); if (m.id) out.set(m.id, N(r.id)); }
    return out;
  }
  // The ids, at the PMS, of the fields of one kind this connection has mapped. Null where the kind is not on Mench.
  async function customIds(connId, born) {
    const at = await ids(), list = at.kind.get(born);
    return list ? new Set((await marksOf(list, connId)).map(r => markOf(r.value).id).filter(Boolean)) : null;
  }
  // The counts the lines of these connections show: Map(connection → { born → how many fields it has of that kind })
  async function customCounts(connIds) {
    const at = await ids(), lists = new Map(Object.keys(M.KINDS).filter(b => M.KINDS[b].as === 'field').map(b => [N(at.kind.get(b)), b]).filter(([id]) => id)), out = new Map();
    for (const r of lists.size && connIds.length ? await mench.links(q, { entity_in: [...lists.keys()], entity_creator: connIds, entity_type: INCLUDE, alone: true, by: '1, 2' }, 'l.entity_creator AS conn, l.entity_in AS list, count(*)::int AS n') : []) out.set(N(r.conn), { ...out.get(N(r.conn)), [lists.get(N(r.list))]: N(r.n) });
    return out;
  }
  // Map a field of one connection to another entity. `to`: an entity a field of the same kind is mapped to, or 'new' for an entity of
  // its own, named as the PMS names the field. The member's taking back of the old mark is written as the member; the new mark,
  // and the values moved from the old entity to the new one on this connection's records, as the connection, as an import writes them.
  // Gives { from, to, moved } or { why: 'missing' | 'same' | 'taken' | 'notfield' }.
  async function remapCustom({ site, by, conn, born, field, to }) {
    const at = await ids(), spec = M.KINDS[born], list = at.kind.get(born), objKind = spec && spec.of ? at.kind.get(spec.of) : 0;
    if (!spec || spec.as !== 'field' || !list || !objKind) return { why: 'missing' };
    const marks = await marksOf(list, conn), mark = marks.find(r => markOf(r.value).id === String(field));
    if (!mark) return { why: 'missing' };
    const from = N(mark.id), m = markOf(mark.value), name = whole(String(m.name || mark.name || mark.handle).replace(/\s+/g, ' ').trim().slice(0, 80)).trim() || Sx('SayField', "Field");
    let target = 0;
    if (to !== 'new') {
      target = N(to);
      if (!target || !(await mench.links(q, { entity_in: list, entity_out: target, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) return { why: 'notfield' };
      if (target === from) return { why: 'same' };
      const other = marks.find(r => N(r.id) === target && markOf(r.value).id !== String(field));
      if (other) return { why: 'taken', other: markOf(other.value).name || other.name };      // one entity, one field of a connection: its values could not be told apart
    }
    const type = (await mench.links(q, { entity_out: from, entity_in: [...TYPE_OF.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_in AS t', '', 1))[0];
    await write(async run => {
      if (!target) {
        const handle = await freeHandle(run, spec.prefix + (camel(name) || 'Field'));
        const [look] = await mench.entities(run, { id: list }, `coalesce(cover, '') AS cover`);
        [target] = await addMany(run, site, conn, [{ t: ENTITY, v: '@' + handle + '\n' + (look ? look.cover : '') + '\n' + name + '\n' + spec.about() }]);
        await addMany(run, site, conn, [link(FORM, target), link(type ? N(type.t) : M.TYPE.text, target), link(conn, target)]);
      }
      await addMany(run, site, by, [gone(N(mark.link))]);
      await addMany(run, site, conn, [link(list, target, m.id + '\n' + (m.name || name))]);
    });
    // the values: of this connection's records of the kind, and of those that may hold them too, a few hundred at a time
    let moved = 0; const on = [spec.of, spec.also].map(k => N(at.kind.get(k))).filter(Boolean);
    for (;;) {
      const vals = await q(`SELECT l.id, l.entity_out, l.value FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_creator = $2 AND l.entity_type = $3 AND l.value IS NOT NULL AND ${LIVE('l')} AND l.entity_out IN (${OBJECTS}) ORDER BY l.id LIMIT 250`,
        [from, conn, INCLUDE, on]);
      if (!vals.length) break;
      await write(run => addMany(run, site, conn, vals.flatMap(v => [gone(N(v.id)), link(target, N(v.entity_out), v.value)])));
      moved += vals.length;
      await breathe();
    }
    return { from, to: target, moved };
  }

  /* ---------- one record, as it stands against Mench ---------- */
  // What a record's choices and ties come to on Mench now: option ids, and the objects it belongs to that are there.
  async function settle(c, born, rec) {
    const spec = M.KINDS[born], opt = {}, rel = {};
    let waits = false;
    for (const [key, list] of Object.entries(rec.options || {})) { if (!c.at.choice.get(key) || c.left.has(key)) continue; opt[key] = (await ensureOptions(c, key, list)).ids.sort((a, b) => a - b); }
    for (const [target, list] of Object.entries(rec.links || {})) {
      if (!spec.rel || !spec.rel[target]) continue;
      const means = M.KINDS[target].as === 'intent', held = means ? await intentsOf(c, target) : (await identOf(c, target)).map, found = [];
      for (const id of new Set((list || []).filter(Boolean).map(String))) { const h = held.get(blindOf(c, c.at.kind.get(target), id)); if (h) found.push(means ? h.intent : h.id); else if (target === born) waits = true; }
      rel[target] = [...new Set(found)].sort((a, b) => a - b);
    }
    // Tied together, not only brought in. What names a booking belongs to that booking's listings and guest as well, and
    // what names a unit of a multi-unit belongs to the multi-unit too, whether the PMS repeated them on this record or not:
    // a conversation is found from its booking, from the listing itself and from the guest.
    const takes = t => !!(spec.rel && spec.rel[t] && !spec.rel[t].over);
    if (born !== 'Reservations' && (rel.Reservations || []).length && (takes('Listings') || takes('Guests'))) {
      const booked = await bookedOf(c, rel.Reservations);
      for (const b of booked) { if (takes('Listings')) rel.Listings = [...(rel.Listings || []), ...b.listings]; if (takes('Guests')) rel.Guests = [...(rel.Guests || []), ...b.guests]; }
    }
    if (born !== 'Listings' && takes('Listings') && (rel.Listings || []).length) { const above = await aboveOf(c); rel.Listings = [...rel.Listings, ...rel.Listings.flatMap(id => above.get(id) || [])]; }
    for (const t of ['Listings', 'Guests']) if (rel[t]) rel[t] = [...new Set(rel[t])].sort((a, b) => a - b);
    return { opt, rel, waits };
  }
  // The multi-unit each unit belongs to: { a listing → the listings it is placed under }, as Mench has them (a link that
  // says something is no such place: it is what ties two listings, below). Read once for a run, when the first record that names
  // a listing is met: listings are written before whatever names them.
  async function aboveOf(c) {
    if (c.above) return c.above;
    const all = [...(await identOf(c, 'Listings')).all], map = new Map();
    if (all.length) for (const r of await mench.links(q, { entity_in: all, entity_out: all, entity_creator: [c.by, ...c.kin], entity_type: INCLUDE, value: mench.NONE, alone: true }, 'l.entity_in, l.entity_out')) if (N(r.entity_in) !== N(r.entity_out)) map.set(N(r.entity_out), [...new Set([...(map.get(N(r.entity_out)) || []), N(r.entity_in)])]);
    c.above = map;
    return map;
  }
  // The listings and the guest each of these bookings is placed under, as Mench has them: bookings are written
  // before whatever names them. Kept for the run, a booking asked for once.
  async function bookedOf(c, list) {
    if (!c.booked) c.booked = new Map();
    const need = list.filter(id => !c.booked.has(id));
    if (need.length) {
      const ls = (await identOf(c, 'Listings')).all, gs = (await identOf(c, 'Guests')).all;
      for (const id of need) c.booked.set(id, { listings: [], guests: [] });
      for (const r of await mench.links(q, { entity_out: need, entity_creator: [c.by, ...c.kin], entity_type: INCLUDE, entity_in: mench.SOME, value: mench.NONE, alone: true }, 'l.entity_in, l.entity_out')) { const a = N(r.entity_in), b = c.booked.get(N(r.entity_out)); if (ls.has(a)) b.listings.push(a); else if (gs.has(a)) b.guests.push(a); }
    }
    const out = list.map(id => c.booked.get(id)).filter(Boolean);
    if (c.booked.size > 200000) c.booked.clear();
    return out;
  }
  // The fields an operator added whose values a record of this kind may hold (M.CUSTOM), of the kinds of them that are read, in one: { byId, ids }, as customOf has them; null where none is read. And what a record says in them
  const customKinds = (c, born) => (M.CUSTOM[born] || []).filter(k => !c.left.has(k) && c.at.kind.get(k)), customs = (c, born, rec) => (customKinds(c, born).length ? rec.custom || [] : []);
  async function customsOf(c, born) { const all = await Promise.all(customKinds(c, born).map(k => customOf(c, k))); return all.length < 2 ? all[0] || null : { byId: new Map(all.flatMap(f => [...f.byId])), ids: new Set(all.flatMap(f => [...f.ids])) }; }
  // A record's fingerprint: what is written of it, and nothing else. A value in a field the connection has not mapped (one its
  // operator added at the PMS since the fields were last read) is not written, so it
  // is not counted either. Counted, it would leave a listing read in that gap with a fingerprint that holds the value while
  // Mench does not: every later read would find it "the same", and the value would never arrive. `cf`: the connection's fields
  // a record of this kind may hold (customsOf), or null where they are not read.
  // `rec.resting`: what was written until it was found to say nothing new (a date nothing reads, what the bookings say already). It is not written any more,
  // and a record written with it stands as it is until something else about it changes: then it is written anew, and that is taken back.
  const print = (c, born, rec, s, cf = null) => hash(JSON.stringify([Object.entries(rec.fields || {}).map(([k, v]) => [k, say(v)]).filter(x => x[1] !== '').sort(),
    customs(c, born, rec).filter(x => cf && cf.byId.has(String(x.id))).map(x => [String(x.id), say(x.value)]).filter(x => x[1] !== '').sort(), s.opt, s.rel]));

  // The links a record asks for on its object: [{ a: entity_in, b: entity_out, v: text, n, f: the field it says, where that is one that chooses from a list }] before sealing.
  async function wanted(c, born, rec, s, obj) {
    const out = [], spec = M.KINDS[born], many = await manyOf(c);
    for (const [key, v] of Object.entries(rec.fields || {})) {
      const f = c.at.field.get(key), text = say(v), chosen = c.at.lists.at(f, text), way = many.get(f);
      if (way) { for (const x of each(way, v)) out.push({ a: f, b: obj, text: x.text, n: x.n, its: true }); continue; }      // each of several things by itself, with its place among them (`its`)
      if (!f || text === '') continue;
      if (chosen) { for (const a of chosen) out.push({ a, b: obj, f }); continue; }      // one of a list: it stands under what the word names. The print holds the word as the app said it
      const norm = key === 'Email' ? sitekey.email(text) : key === 'Phone' ? sitekey.phone(text) : null;
      out.push({ a: f, b: obj, text, n: norm ? sitekey.blind(c.k, f, norm) : null });
    }
    if (customs(c, born, rec).length) { const cf = await customsOf(c, born); for (const x of customs(c, born, rec)) { const f = cf.byId.get(String(x.id)), text = say(x.value); if (f && text !== '') out.push({ a: f, b: obj, text }); } }
    for (const list of Object.values(s.opt)) for (const o of list) out.push({ a: o, b: obj });
    for (const [target, list] of Object.entries(s.rel)) if (M.KINDS[target].as !== 'intent') for (const t of list) out.push(spec.rel[target].over ? { a: obj, b: t } : { a: t, b: obj });
    return out;
  }
  // What an entity belongs to that is an intent (a payment and its order): that intent stands on the list its kind is, for it (List Intent, listed.js). Only where the record says what it belongs to
  async function under(run, c, born, rec, s, obj) {
    const kindId = c.at.kind.get(born), targets = Object.keys(rec.links || {}).filter(t => s.rel[t] && M.KINDS[t].as === 'intent'); if (!targets.length) return [];
    const want = new Set(targets.flatMap(t => s.rel[t])), all = new Set((await Promise.all(targets.map(async t => [...(await intentsOf(c, t)).values()].map(h => h.intent)))).flat());
    const now = await mench.links(run, { entity_type: LISTED, entity_in: obj, entity_out: kindId, entity_creator: c.by }, 'l.id, l.intent_in'), has = new Set(now.map(l => N(l.intent_in)));
    return [...now.filter(l => all.has(N(l.intent_in)) && !want.has(N(l.intent_in))).map(l => gone(N(l.id))), ...[...want].filter(id => !has.has(id)).map(id => ({ t: LISTED, a: obj, b: kindId, p: id }))];
  }
  const valued = (c, w) => link(w.a, w.b, w.text === undefined ? null : w.text, w.n);
  // The fields that hold several things of one, and how each is read and written in this run: what their lines name is found among what the run itself has made of that choice as well
  async function manyOf(c) {
    if (!c.many) { c.many = new Map(); for (const [f, way] of c.at.several) { const [key] = (way.names && [...c.at.choice].find(x => N(x[1]) === way.names)) || [], o = key && !c.left.has(key) ? await optionsOf(c, key) : null; c.many.set(f, o ? { ...way, find: name => o.byName.get(low(name)) || 0 } : way); } }
    return c.many;
  }
  const each = (way, v) => Several.split(way, v && v.each ? v : say(v));

  // Someone already on Mench with one of these emails or phones and a name that can be theirs, among the member's own
  // connections. Looked up for a whole page at once, then kept for the run.
  async function knownPeople(c, recs) {
    const fe = c.at.field.get('Email'), fp = c.at.field.get('Phone'), fn = c.at.field.get('FullName'), asks = new Map();
    const blinds = rec => [...new Set((rec.emails || []).map(e => sitekey.email(e)).filter(realEmail))].map(e => sitekey.blind(c.k, fe, e)).concat([...new Set((rec.phones || []).map(p => sitekey.phone(p)).filter(realPhone))].map(p => sitekey.blind(c.k, fp, p)));
    for (const rec of recs) { rec.blinds = blinds(rec); for (const b of rec.blinds) if (!c.people.has(b)) asks.set(b, null); }
    if (!asks.size) return;
    const rows = await mench.links(q, { entity_in: [fe, fp], num: [...asks.keys()], entity_creator: c.mine, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.num', 'l.id');
    const who = [...new Set(rows.map(r => N(r.id)))], called = new Map();
    if (who.length) for (const r of await mench.links(q, { entity_in: fn, entity_out: who, entity_creator: c.mine, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id, l.entity_creator AS creator, l.value', 'l.id DESC')) {
      if (called.has(N(r.id))) continue;
      called.set(N(r.id), r.value || '');
    }
    for (const r of rows) if (!c.people.has(String(r.num))) c.people.set(String(r.num), { id: N(r.id), name: called.get(N(r.id)) || '' });
  }

  /* ---------- the kinds, each written its own way ---------- */
  async function objects(c, born, row, pages) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), held = await identOf(c, born), elder = await elderOf(c, born), seen = new Set(), again = [];
    const theirs = c.adopt ? await adoptOf(c, born) : null;      // a connection that makes nothing of its own: what the PMS connections of its company hold of this kind
    const value = '\n' + (c.covers.get(kindId) || '') + '\n' + spec.one() + '\n' + spec.about();
    for (const target of Object.keys(spec.rel || {})) await (M.KINDS[target].as === 'intent' ? intentsOf(c, target) : identOf(c, target));
    const parted = M.partKeys(born), fieldIds = new Set(M.keysOf(born).filter(k => !parted.has(k)).map(k => c.at.field.get(k)).filter(Boolean));      // what a part of this kind writes (a listing's license) is left to that part
    const size = Math.max(1, batch), touched = new Set();
    const cf = await customsOf(c, born);
    // the values Mench holds, by this connection, in the mapped fields of the records of one page: { object → { field entity →
    // [text] } } (a listing is checked in every field it holds: there are few, and they are what Genie acts on. The other kinds
    // are checked in their custom fields)
    const many = await manyOf(c), whole = born === 'Listings', checked = [...new Set([...(cf ? cf.byId.values() : []), ...(whole ? c.at.lists.asks([...fieldIds]) : [])])];
    const heldCustom = async recs => {
      const out = new Map();
      if (!checked.length) return out;
      const objs = [...new Set(recs.filter(rec => rec && !rec.unchanged && (whole || (rec.custom || []).some(x => cf.byId.has(String(x.id)) && say(x.value) !== ''))).map(rec => held.map.get(blindOf(c, kindId, String(rec.id)))).filter(Boolean).map(h => h.id))];
      for (const l of objs.length ? await mench.links(q, { entity_creator: c.by, entity_type: INCLUDE, entity_in: checked, entity_out: objs, alone: true }, 'l.entity_in, l.entity_out, l.num, l.value') : []) {
        const of = out.get(N(l.entity_out)) || new Map(), f = N(l.entity_in); out.set(N(l.entity_out), of);
        of.set(f, [...(of.get(f) || []), (many.has(f) ? N(l.num || 0) + ' ' : '') + String(l.value ?? '')]);
      }
      return out;
    };
    const page = async (recs, second) => {
      const todo = [], unplaced = [], has = await heldCustom(recs);
      // does Mench lack a value this record holds in a mapped field? Asked of a record whose fingerprint has not changed
      const lacking = (rec, obj) => (!!cf && customs(c, born, rec).some(x => { const u = cf.byId.get(String(x.id)), text = say(x.value); return !!u && text !== '' && !((has.get(obj) || new Map()).get(u) || []).includes(text); }))
        || (whole && Object.entries(rec.fields || {}).some(([key, v]) => { const f = c.at.field.get(key), text = say(v), its = has.get(obj) || new Map(), chosen = f && c.at.lists.at(f, text), way = many.get(f);
          if (way) { const now = its.get(f) || []; return fieldIds.has(f) && !now.includes('0 ' + text) && each(way, v).some(x => !now.includes((x.n || 0) + ' ' + x.text)); }      // (what was written together is parted at the next start: 3900164.js, settled$)
          return !!f && fieldIds.has(f) && text !== '' && !(its.get(f) || []).includes(text) && !(chosen && chosen.every(id => its.has(id))); }));
      for (const rec of recs) {
        if (!rec || rec.id === undefined || rec.id === null || rec.id === '') { row.failed++; continue; }
        if (rec.unchanged) { const b = blindOf(c, kindId, String(rec.id)); seen.add(b); if (!second) { row.same++; row.past = (row.past || 0) + 1; } const h = held.map.get(b); if (h && lacks(c, h.id)) unplaced.push(h.id); continue; }      // not read again: this same import wrote it before a restart
        const blind = blindOf(c, kindId, String(rec.id)), had = held.map.get(blind);
        seen.add(blind);
        // its record stands for an object a PMS connection brought in, or one an earlier connection of its own account wrote on; one that stands for neither is left out, and said
        let met = 0;
        if (theirs && !had) { const m = metIn(c.k, kindId, c.adopt, theirs, rec); met = m ? m.obj : elder.get(blind) || 0; if (!met) { if (!second) { row.left = (row.left || 0) + 1; if (c.unmet.length < 60) c.unmet.push(leftOut(rec)); } continue; } }
        const s = await settle(c, born, rec), fp = print(c, born, rec, s, cf), before = rec.resting ? print(c, born, { ...rec, fields: { ...rec.fields, ...rec.resting } }, s, cf) : fp;
        if (s.waits && !second) again.push(rec);
        // nothing changed: all it may still lack is its place under a holder. One whose fingerprint stands while Mench lacks a
        // value of a mapped field is written again all the same (see print): what is missing is added, the rest is kept
        if (had && !had.twice && (had.fp === fp || had.fp === before) && !lacking(rec, had.id)) { if (!second) row.same++; if (lacks(c, had.id)) unplaced.push(had.id); continue; }
        todo.push({ rec, blind, had, s, fp, same: had ? 0 : met || elder.get(blind) || 0 });      // what an earlier connection to this account brought in is taken up
      }
      if (unplaced.length) { const before = c.placed, n = await place(c, unplaced); row.placed = (row.placed || 0) + c.placed - before; row.interactions = (row.interactions || 0) + n; }
      if (spec.people) await knownPeople(c, todo.filter(t => !t.had).map(t => t.rec));
      for (let i = 0; i < todo.length;) {
        if (c.stop()) throw new Stop();
        // a few at a time. Someone met before, in this run or on Mench, with a name that can be theirs, is that person;
        // two in the same few who may be one person are not decided together: the second waits for the first to be written
        const part = [], pending = new Set();
        while (i < todo.length && part.length < size) {
          const t = todo[i];
          if (!t.had && !t.same && spec.people) {
            const mine = t.rec.blinds || [], m = mine.map(b => c.people.get(b)).find(p => p && sameName(p.name, t.rec.name));
            if (m) t.same = m.id; else if (mine.some(b => pending.has(b))) break; else for (const b of mine) pending.add(b);
          }
          part.push(t); i++;
        }
        const wrote = await c.turn(async () => {
          for (let n = part.length - 1; n >= 0; n--) if (c.leave(born, part[n].rec.id)) { part.splice(n, 1); if (!second) row.same++; }
          return !part.length ? null : write(async run => {
          // by which marks this connection knows these records this moment: what another server wrote of one since this reading began is neither written a second time nor left standing beside
          const marked = await marksIn(run, c, kindId, part.map(t => t.blind));
          for (const t of part) if (marked.has(t.blind)) { t.had = marked.get(t.blind).at(-1); t.same = 0; }
          const fresh = part.filter(t => !t.had && !t.same);
          if (theirs && fresh.length) throw new Error('A connection that makes nothing of its own was about to write a new ' + spec.one());      // never: such a record is left out above
          const made = await addMany(run, c.site, c.by, fresh.map(() => ({ t: ENTITY, v: '@' + opaque() + value })));
          fresh.forEach((t, n) => { t.obj = made[n]; });
          const rows = [], marks = [], before = c.placed;
          for (const t of part) {
            const obj = t.had ? t.had.id : t.same || t.obj, want = await wanted(c, born, t.rec, t.s, obj), from = rows.length; t.says = []; t.of = want.filter(w => w.text === undefined && !w.f && w.b === obj).map(w => w.a);
            const say$ = w => { rows.push(valued(c, w)); if (w.b === obj && !t.of.includes(w.a)) t.says.push(w.text === undefined ? { f: w.f, a: w.a } : { f: w.a, text: w.text }); };
            // what this connection holds on the object now: a value that reads the same is kept, the rest of this kind's is replaced or taken back
            const now = t.had || t.same ? await mench.links(run, { entity_creator: c.by, entity_type: INCLUDE, entity_in: mench.SOME, entity_out: mench.SOME, alone: true, if: '(l.entity_out = :obj OR l.entity_in = :obj)', given: { obj } }, 'l.id, l.entity_in, l.entity_out, l.num, l.value', 'l.id') : [];
            for (const h of c.holders) if (now.some(l => N(l.entity_in) === h && N(l.entity_out) === obj)) c.under.get(h).add(obj);
            rows.push(...sited(c, [obj]));                      // under each holder of the run: a new object, or one met again that one of them does not hold yet
            if (t.had || t.same) {
              if (c.kin.length) for (const l of await mench.links(run, { entity_out: obj, entity_in: c.at.field.get('DeletedAt') || 0, entity_creator: c.kin, entity_type: INCLUDE, alone: true }, 'l.id', 'l.id')) rows.push(gone(N(l.id)));      // an earlier connection to this account marked it as deleted
              const cf = t.rec.custom ? await customsOf(c, born) : null, keep = new Set(), kindIds = new Set(c.at.kind.values()), saysOf = l => (l.value ? N(l.entity_in) : c.at.lists.fieldOf(l.entity_in));      // (saysOf: the field a link says, its word or what stands under an entity of its list; 0 for any other)
              // one entity under two records (a guest who is also an owner): what this record does not say is left to the other
              const shared = !!t.same || new Set(now.filter(l => N(l.entity_out) === obj && kindIds.has(N(l.entity_in))).map(l => l.entity_in + ' ' + l.num)).size > 1, says = new Set(want.filter(w => w.f || w.text !== undefined).map(w => w.f || w.a));
              const mine = l => {                              // is this link one this kind's record speaks for?
                const a = N(l.entity_in), b = N(l.entity_out);
                if (b === obj && (fieldIds.has(a) || fieldIds.has(saysOf(l)) || a === N(c.at.field.get('DeletedAt')) || (cf && cf.ids.has(a)))) return true;      // (its app gives it again: the mark that said it had gone goes, whatever its kind)
                if (b === obj) for (const key of Object.keys(t.rec.options || {})) { const o = c.left.has(key) ? null : c.opts.get(key); if (o && o.ids.has(a)) return true; }
                if (!l.value) for (const [target, r] of Object.entries(spec.rel || {}).filter(([t]) => M.KINDS[t].as !== 'intent')) { const all = c.ident.get(target).all; if (r.over ? (a === obj && all.has(b)) : (b === obj && all.has(a) && a !== kindId)) return true; }
                return false;
              };
              for (const w of want) {
                const same = now.find(l => !keep.has(N(l.id)) && N(l.entity_in) === w.a && N(l.entity_out) === w.b && (w.text === undefined ? !l.value : l.value === w.text) && (!w.its || N(l.num || 0) === (w.n || 0)));
                if (same) keep.add(N(same.id)); else say$(w);
              }
              for (const l of now) if (!keep.has(N(l.id)) && mine(l) && !(shared && saysOf(l) && !says.has(saysOf(l)) && N(l.entity_in) !== c.at.field.get('DeletedAt'))) rows.push(gone(N(l.id)));
            } else for (const w of want) say$(w);
            rows.push(...await under(run, c, born, t.rec, t.s, obj));
            const its = (marked.get(t.blind) || []).filter(m => m.id === obj), stays = its.find(m => m.pid === String(t.rec.id) && m.fp === t.fp);      // one mark is left, and it says what the record is now
            rows.push(...its.filter(m => m !== stays).map(m => gone(m.link))); const at = stays ? -1 : rows.length;
            if (!stays) rows.push(link(kindId, obj, (String(t.rec.id) + '\n' + t.fp), t.blind));
            marks.push([t, at, stays && stays.link, rows.length > from]);
          }
          const ids = await addMany(run, c.site, c.by, rows);
          return { interactions: made.length + ids.interactions, placed: c.placed - before, marks: marks.map(([t, at, stood, any]) => [t, at < 0 ? stood : ids[at], any]) };
          });
        });
        if (!wrote) continue;
        c.interactions += wrote.interactions; row.placed = (row.placed || 0) + wrote.placed;
        for (const [t, id, any] of wrote.marks) {
          const obj = t.had ? t.had.id : t.same || t.obj;
          held.map.set(t.blind, { id: obj, link: id, fp: t.fp, pid: String(t.rec.id) }); held.all.add(obj); touched.add(obj);
          if (spec.people) for (const b of t.rec.blinds || []) if (!c.people.has(b)) c.people.set(b, { id: obj, name: t.rec.name || '' });
          if (second) continue;
          if (!any) row.same++; else if (t.had) row.changed++; else if (t.same) row.matched++; else row.made++;
          if (c.news && any && !t.same && (!t.had || t.says.length)) c.news.push({ id: obj, made: !t.had, says: t.says, of: t.of });
        }
        row.interactions = (row.interactions || 0) + wrote.interactions;
        await breathe();
      }
    };
    const tied = [];
    for await (const recs of pages) { row.read += recs.length; tied.push(...recs.filter(r => r && r.ties)); await page(recs, false); if (c.stop()) throw new Stop(); }
    if (again.length) await page(again, true);                // what belongs to one of its own kind that came later (a sub-unit before its listing)
    const left = [...held.map].filter(([b, h]) => !seen.has(b) && h.fp !== DELETED);      // (one already marked as deleted at its app is said no more)
    row.gone = left.length;
    if (!c.few) c.lost.set(born, left.map(([, h]) => h.pid).filter(Boolean));
    await tie(c, born, tied, row);
    // a home lies in its city, and whoever lives there too: of the homes all of them after a whole list, so that a city somebody added since is found; of the people those whose record was written
    if ((whole || spec.people) && !theirs) { const n = await places.lay(q, { site: c.site, by: c.by, kin: c.kin, field: k => c.at.field.get(k) || 0, write: work => c.turn(() => write(work)), add: addMany }, c.few || spec.people ? [...touched] : [...held.map.values()].filter(h => h.fp !== DELETED).map(h => h.id)); c.interactions += n; row.interactions = (row.interactions || 0) + n; }
  }

  // A part of another kind's records (PMSLicenses on Listings): each record names the object of that kind its connection
  // brought in, by its id at the PMS, and its fields are written on it as the connection's, the same values kept and the
  // rest replaced or taken back. A record whose object this connection did not bring in is left out, and counted.
  async function parts(c, born, row, pages) {
    const spec = M.KINDS[born], ofId = c.at.kind.get(spec.of), held = await identOf(c, spec.of);
    const fids = new Map(spec.keys.map(k => [k, c.at.field.get(k)]).filter(([, id]) => id)), types = [...new Set(fids.values())], tied = [], many = await manyOf(c);
    for await (const recs of pages) {
      row.read += recs.length; tied.push(...recs.filter(r => r && r.ties));
      const todo = [], at = new Set();
      for (const rec of recs) {
        if (!rec || rec.id === undefined || rec.id === null || rec.id === '') { row.failed++; continue; }
        const h = ofId ? held.map.get(blindOf(c, ofId, String(rec.id))) : null;
        if (!h || at.has(h.id)) { if (!h) row.left = (row.left || 0) + 1; continue; }
        at.add(h.id); todo.push({ rec, obj: h.id });
      }
      if (c.stop()) throw new Stop();
      if (!todo.length || !types.length) continue;
      const wrote = await c.turn(() => write(async run => {
        for (let n = todo.length - 1; n >= 0; n--) if (c.leave(born, todo[n].rec.id)) todo.splice(n, 1);
        if (!todo.length) return { interactions: 0, changed: 0, same: 0 };
        const now = await mench.links(run, { entity_out: todo.map(t => t.obj), entity_in: types, entity_creator: c.by, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.num, l.value', 'l.id');
        const rows = []; let changed = 0, same = 0;
        for (const t of todo) {
          const mine = now.filter(l => N(l.entity_out) === t.obj), keep = new Set(), add = [];
          for (const [key, v] of Object.entries(t.rec.fields || {})) {
            const f = fids.get(key), way = many.get(f), text = say(v); if (!f || (!way && text === '')) continue;
            for (const x of way ? each(way, v) : [{ text }]) {
              const hit = mine.find(l => !keep.has(N(l.id)) && N(l.entity_in) === f && l.value === x.text && (!way || N(l.num || 0) === (x.n || 0)));
              if (hit) keep.add(N(hit.id)); else add.push(link(f, t.obj, x.text, x.n));
            }
          }
          const drop = mine.filter(l => !keep.has(N(l.id))).map(l => gone(N(l.id)));
          if (add.length || drop.length) { rows.push(...drop, ...add); changed++; } else same++;
        }
        const ids = await addMany(run, c.site, c.by, rows);
        return { interactions: ids.interactions, changed, same };
      }));
      c.interactions += wrote.interactions; row.interactions = (row.interactions || 0) + wrote.interactions; row.changed += wrote.changed; row.same += wrote.same;
      await breathe();
    }
    await tie(c, spec.of, tied, row);
  }
  /* What ties two records of a kind besides one being a unit of the other: a pricing tool gives one listing the other's prices, a PMS closes one while the
     other is booked. Each is an Include link from the listing that leads to the one that follows, written as the connection, as every link between two
     entities is; its value says what ties them: the entity that names it (M.TIES), by its number, which no rename changes. So one type of link holds every
     kind, and one more kind is one more entity. */
  async function tie(c, born, recs, row) {
    const names = new Map([...c.at.tie].filter(([k, id]) => id && recs.some(r => r.ties[k])).map(([k, id]) => ['@' + id, k])); if (!names.size) return;
    const { map, all } = await identOf(c, born), kindId = c.at.kind.get(born), of = id => (map.get(blindOf(c, kindId, String(id))) || {}).id;
    const wrote = await write(async run => {
      const now = await mench.links(run, { entity_out: [...all], entity_in: [...all], entity_creator: c.by, entity_type: INCLUDE, value: [...names.keys()], alone: true }, 'l.id, l.entity_in AS a, l.entity_out AS b, l.value', 'l.id');
      const due = tiesDue(recs, now.map(l => ({ id: N(l.id), a: N(l.a), b: N(l.b), value: l.value })), names, of, c.few);
      return { ...due, interactions: (await addMany(run, c.site, c.by, [...due.ended.map(gone), ...due.add.map(x => link(x.a, x.b, x.value))])).interactions };
    });
    c.interactions += wrote.interactions; row.interactions = (row.interactions || 0) + wrote.interactions;
    if (wrote.interactions) log('[pms] linked ' + born + ' of connection ' + c.by + ' (' + [...names.values()].join(', ') + '): ' + wrote.add.length + ' new, ' + wrote.ended.length + ' ended, ' + wrote.stand + ' now');
  }

  async function options(c, born, row, pages) {
    const key = M.KINDS[born].choice;
    for await (const recs of pages) {
      row.read += recs.length;
      const about = new Map(recs.filter(r => r && r.name && r.about).map(r => [low(String(r.name).replace(/\s+/g, ' ').trim()), whole(String(r.about).replace(/\s+/g, ' ').trim().slice(0, 300))]));
      const before = c.interactions, p0 = c.placed, list = names(recs.map(r => r && r.name)), o = await optionsOf(c, key), had = list.filter(n => o.byName.has(low(n)) && o.mine.has(o.byName.get(low(n)))).length;
      const done = await ensureOptions(c, key, list, about);
      row.placed = (row.placed || 0) + c.placed - p0;
      row.made += done.made; row.matched += done.marked; row.same += had + (recs.length - list.length > 0 ? recs.length - list.length : 0); row.interactions = (row.interactions || 0) + c.interactions - before;
      if (c.stop()) throw new Stop();
    }
  }
  async function fields(c, born, row, pages) {
    for await (const recs of pages) {
      row.read += recs.length;
      const before = c.interactions, p0 = c.placed, done = await ensureCustom(c, recs.filter(Boolean), born);
      row.placed = (row.placed || 0) + c.placed - p0;
      row.made += done.made; row.matched += done.marked + done.moved; row.same += done.same; row.interactions = (row.interactions || 0) + c.interactions - before;
      if (c.stop()) throw new Stop();
    }
  }
  // The account: its values are kept on the connection itself.
  async function self(c, born, row, pages) {
    for await (const recs of pages) for (const rec of recs) {
      row.read++;
      const want = await wanted(c, born, rec, { opt: {}, rel: {} }, c.by), mineIds = new Set(M.keysOf(born).map(k => c.at.field.get(k)).filter(Boolean));
      const wrote = await write(async run => {
        const now = (await mench.links(run, { entity_out: c.by, entity_creator: c.by, entity_type: INCLUDE, entity_in: [...mineIds], alone: true }, 'l.id, l.entity_in, l.value', 'l.id'));
        const rows = [], keep = new Set();
        for (const w of want) { const same = now.find(l => N(l.entity_in) === w.a && l.value === w.text); if (same) keep.add(N(same.id)); else rows.push(valued(c, w)); }
        for (const l of now) if (!keep.has(N(l.id))) rows.push(gone(N(l.id)));
        return { interactions: (await addMany(run, c.site, c.by, rows)).interactions, first: !now.length };
      });
      c.interactions += wrote.interactions; row.interactions = (row.interactions || 0) + wrote.interactions;
      if (!wrote.interactions) row.same++; else if (wrote.first) row.made++; else row.changed++;
    }
  }
  /* ---------- intents: a conversation, a review, a saved reply ---------- */
  // Every intent of a kind that this connection wrote, or an earlier connection to the same account: { blind → { intent, tag, author, print } }.
  // The blind index is the value of the line that names the kind; the print, of the line that names @PMSRecordPrint.
  // An intent is this connection's own when the connection (or an earlier one to the same account) wrote the line that names
  // its kind: an intent written in the name of a guest is still found, and one somebody else wrote to look like it is not.
  // `only`: for a run that writes one record by itself, the blind indexes asked for, read without the rest.
  async function intentsOf(c, born, only = null) {
    if (!only && c.intents.has(born)) return c.intents.get(born);
    const map = new Map(), args = [c.at.kind.get(born), c.at.field.get('RecordPrint'), MENTION, [c.by, ...c.kin], c.by];
    for (const r of await q(`SELECT l.intent_in AS intent, l.value AS blind, p.entity_creator AS author, p.hashtag, ${OWNED('l.intent_in', '$5')} AS own,
        (SELECT x.value FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_in = $2 AND x.entity_type = $3 AND x.entity_out IS NULL AND x.intent_out IS NULL ORDER BY x.id DESC LIMIT 1) AS print
      FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in
      WHERE l.entity_in = $1 AND l.entity_type = $3 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NOT NULL AND l.entity_creator = ANY($4::bigint[]) AND p.body IS NOT NULL${only ? ' AND l.value = ANY($6::text[])' : ''}
      ORDER BY (l.entity_creator = $5), l.id`, only ? [...args, [...only].map(String)] : args)) map.set(String(r.blind), { intent: N(r.intent), tag: r.hashtag, author: N(r.author), own: !!r.own, print: String(r.print || '') });      // this connection's own come last, and win
    if (!only) c.intents.set(born, map);
    return map;
  }
  // Does this connection hold this record already, of a kind that is an entity, or an intent like any other?
  async function has(c, born, id) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born);
    return !!spec && !!kindId && (spec.as === 'object' ? (await identOf(c, born)).map : spec.either && spec.as === 'intent' ? await intentsOf(c, born) : new Map()).has(blindOf(c, kindId, String(id)));
  }
  // For the editor of an entity (apps/42145.js): the kind an import keeps this entity as, when one does: it sits under that kind
  // by a link that carries its blind index. Null for every other entity.
  async function bornOf(objId) {
    const at = await ids(), kinds = [...at.kind].filter(([born]) => M.KINDS[born] && M.KINDS[born].as === 'object');
    if (!kinds.length) return null;
    const [r] = await mench.links(q, { entity_out: N(objId), entity_in: kinds.map(([, id]) => id), entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_in', 'l.id', 1);
    return r ? (kinds.find(([, id]) => id === N(r.entity_in)) || [null])[0] : null;
  }
  // The connections that keep this entity as that kind (each wrote the link that places it under the kind), and the id the PMS
  // gave it through one of them, opened from that link.
  async function keepers(objId, born) {
    const at = await ids(), kindId = at.kind.get(born);
    return kindId ? (await mench.links(q, { entity_in: kindId, entity_out: N(objId), entity_type: INCLUDE, num: mench.SOME, alone: true }, 'DISTINCT l.entity_creator AS creator')).map(r => N(r.creator)) : [];
  }
  async function pmsIdOf(connId, born, objId) {
    const at = await ids(), kindId = at.kind.get(born), spec = M.KINDS[born] || {};
    if (spec.as === 'intent') { const f = kindId && at.field.get(spec.known || ''), [l] = f ? await mench.links(q, { intent_in: N(objId), entity_in: f, entity_type: MENTION, entity_creator: N(connId), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.value', 'l.id DESC', 1) : []; return l ? bare(l.value) : ''; }      // (an intent says it on a line of its own)
    const [r] = kindId ? await mench.links(q, { entity_in: kindId, entity_out: N(objId), entity_creator: N(connId), entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.value', 'l.id + 0 DESC', 1) : [];
    if (!r) return '';
    return String(r.value || '').split('\n')[0];
  }
  // What a connection holds on an entity under these fields, opened: { field id → text }. The newest of each.
  const valuesOf = async (connId, objId, fieldIds) => (await valuesHeld(connId, [objId], fieldIds)).get(N(objId)) || new Map();
  // The same of several things at once: thing → { field id → text }
  async function valuesHeld(connId, objIds, fieldIds) {
    const out = new Map();
    for (const l of fieldIds.length && objIds.length ? await fromList.said(q, (await ids()).lists, fieldIds, { entity_out: objIds.map(N), entity_creator: N(connId) }) : []) {
      const of = out.get(l.obj) || out.set(l.obj, new Map()).get(l.obj);
      if (!of.has(l.field) && l.value !== null && l.value !== '') of.set(l.field, String(l.value));
    }
    return out;
  }
  // What one thing says in the fields that choose from a list, whoever brought it in, each as the link that says it in words would be, by what it is called: [{ id, type, entity_in: the field, entity_out, creator, value, handle and name of the field }]
  async function chosen(objId) {
    const { lists } = await ids(), rows = (await fromList.said(q, lists, [...lists.fields.keys()], { entity_out: N(objId), entity_creator: mench.SOME })).filter(l => l.of), of = new Map(rows.length ? (await mench.entities(q, { id: [...new Set(rows.map(l => l.field))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u]) : []);
    return rows.filter(l => of.has(l.field)).map(l => ({ id: l.id, type: INCLUDE, entity_in: l.field, entity_out: l.obj, creator: l.creator, value: l.of.map(lists.name).join(', '), handle: of.get(l.field).handle, name: of.get(l.field).name }));
  }
  // And the values these links hold on it, as the connection that wrote each keeps them, for the
  // connections given (the ones the reader may read). links: [{ id, field, creator, value }]. Gives { link id → { value, by } }.
  // A link someone else wrote is never opened here, whatever it is on: a connection's own credentials are its member's links.
  async function opens(conns, objId, links) {
    const out = new Map(), may = new Set(conns.map(N));
    for (const l of links) {
      if (!may.has(N(l.creator)) || l.value === null || l.value === '') continue;
      out.set(String(l.id), { value: String(l.value), by: N(l.creator) });
    }
    return out;
  }
  // One object a connection holds of a kind, by the handle it has on Mench: { obj, handle, id }, where `id` is the
  // record's id at the service, opened from the identity the connection wrote. Null when the connection does not hold it.
  async function holds(connId, born, handle) {
    const at = await ids(), kindId = at.kind.get(born), spec = M.KINDS[born];
    if (!spec || spec.as !== 'object' || !kindId || !handle) return null;
    const [r] = await mench.links(q, { with: { u: 'entity_out' }, entity_in: kindId, entity_creator: connId, entity_type: INCLUDE, 'u.named': String(handle), alone: true }, 'l.entity_out AS obj, l.value, u.handle', 'l.id DESC', 1);
    if (!r) return null;
    const id = String(r.value || '').split('\n')[0];
    return id ? { obj: N(r.obj), handle: r.handle, id } : null;
  }
  // What the PMS's own list says of a record, as twelve digits kept after the print: when it reads the same on a later
  // run, the record is not asked for again (a conversation's messages take a request of their own).
  const stampOf = (c, kindId, stamp) => stamp === undefined || stamp === null || stamp === '' ? '' : sitekey.blind(c.k, kindId, 'stamp:' + String(stamp)).padStart(12, '0').slice(0, 12);
  // Is this record on Mench, and does the PMS's list still say of it what it said? 'new', 'same' or 'changed'. Of a thread, whose list
  // says nothing of its messages, only whether it is there.
  async function known(c, born, id, stamp) {
    const kindId = c.at.kind.get(born), spec = M.KINDS[born];
    if (!kindId || !spec || spec.as !== 'intent') return 'new';
    const h = (await intentsOf(c, born)).get(blindOf(c, kindId, String(id)));
    if (spec.thread) return !h || !h.own ? 'new' : 'same';
    // one an earlier connection brought in and this one has not taken up yet is read again, so it is
    const st = stampOf(c, kindId, stamp);
    return !h ? 'new' : h.own && (h.print.split('.')[1] || '') === st && st ? 'same' : 'changed';
  }
  // One intent of a record as the site's own publishing reads it: its title, a line for each thing it names, then its words.
  // `k` is which part it is, from 1; `head` the first part's intent, which a later part answers.
  function intentLines(c, born, rec, s, k, body, blind, head) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), lines = [];
    const title = oneLine(rec.title, 160) || spec.one(); lines.push(k > 1 ? Sx('SayPart499w', "{}, part {}", title, k) : title);
    // it names its connection, and nothing else of whose it is: the connection is what sits under its site, its company and
    // its member. Limited to the connection's own entity, which is what keeps it to them, and who is under that entity reads it
    lines.push(';@' + c.by);
    const X = c.at.extra;
    for (const id of new Set((spec.names || []).map(h => X[low(h)]).filter(Boolean).slice(0, 1))) lines.push('@' + id);      // what it is known for: a saved reply is a skill
    if (spec.task && k === 1) {
      lines.push('@' + X.todo);                               // what makes it a task
      if (c.space) lines.push('@' + c.space);                 // its space: the connection's own
      const day = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '')); return m ? m[1] + (m[2] ? ' ' + m[2] : '') : ''; };
      if (X.duedate && day(rec.due)) lines.push('@' + X.duedate + ' ' + day(rec.due));
      if (X.startafter && day(rec.start)) lines.push('@' + X.startafter + ' ' + day(rec.start));
    }
    lines.push('@' + kindId + ' ' + blind);
    if (k > 1) { lines.push('@' + c.at.field.get('PartNumber') + ' ' + k); lines.push('+#' + head); }
    else {
      for (const [target, list] of Object.entries(s.rel)) for (const t of list) lines.push((M.KINDS[target].as === 'intent' ? '+#' : '@') + t);      // (what it belongs to that is an intent, it answers: an order its deal, an answer its form)
      for (const list of Object.values(s.opt)) for (const o of list) lines.push('@' + o);
      for (const key of M.keysOf(born)) { const f = c.at.field.get(key), v = key === 'RecordPrint' ? '' : oneLine(say((rec.fields || {})[key])); if (f && v !== '') lines.push('@' + f + ' ' + v); }
    }
    return lines.join('\n') + (body ? '\n\n' + body : '');
  }
  // The space a connection's tasks are in: one of its own, made by the connection and placed on the list of spaces. The
  // member is not placed under it: the task list shows a member the newest five hundred of their tasks, and a PMS holds
  // thousands. Who wants them there follows the space.
  async function spaceOf(c) {
    if (c.space) return c.space;
    const ws = c.at.extra.workspaces, whose = [c.by, ...c.kin], had = [...(await spaces.now()).byId.values()].filter(t => whose.includes(t.creator)).sort((a, b) => (b.creator === c.by) - (a.creator === c.by) || a.id - b.id)[0];
    if (had) { c.space = N(had.id); await place(c, [c.space]); return c.space; }
    c.space = await write(async run => {
      const handle = await freeHandle(run, (camel(c.conn.handle) || 'PMS') + 'Tasks'), name = Sx('SayTasks5z3d', "{} {Tasks}", whole(String(c.conn.name || c.conn.handle).replace(/\s+/g, ' ').trim().slice(0, 60)));
      const [id] = await addMany(run, c.site, c.by, [{ t: ENTITY, v: '@' + handle + '\n' + picture('PictureOfASpace') + '\n' + name + '\n' + Sx('SayTheTasksAPMSConnectionBroughtInEachIsATaskLi6vow', "The {tasks} {a PMS} {connection} brought in. Each is {a task} like any other: follow this {space} to have them in your {task} list.") }]);
      const placing = sited(c, [id]);
      await addMany(run, c.site, c.by, [link(ws, id), ...placing]); c.interactions += 2 + placing.length;
      return id;
    });
    return c.space;
  }
  async function intents(c, born, row, pages) {
    if (!pub || !pub.writeOne) throw new Error('Intents cannot be written here: the import was not given the site\'s way of publishing');
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), printField = c.at.field.get('RecordPrint'), held = await intentsOf(c, born), seen = new Set(), size = Math.max(1, Math.min(batch, 5));
    if (!printField || !c.at.field.get('PartNumber')) throw new Error('Mench does not hold the fields an intent is kept by yet');
    for (const target of Object.keys(spec.rel || {})) await (M.KINDS[target].as === 'intent' ? intentsOf(c, target) : identOf(c, target));
    row.intents = row.intents || 0;
    if (spec.task) {
      if (!c.at.extra.todo || !c.at.extra.workspaces) throw new Error('Mench does not hold the task engine\'s entities yet');
      await spaceOf(c);
    }
    const printOf = text => sitekey.blind(c.k, kindId, 'print:' + hash(text));
    for await (const given$ of pages) {
      const recs = given$.map(rec => worded(spec, rec)); row.read += recs.length;
      const back = await goneMarks(c, recs.map(rec => rec && rec.id ? (held.get(blindOf(c, kindId, String(rec.id))) || {}).intent : 0));      // marked as deleted, and given again: written as it is, and the mark taken back
      for (let i = 0; i < recs.length; i += size) {
        if (c.stop()) throw new Stop();
        const todo = [];
        for (const rec of recs.slice(i, i + size)) {
          if (!rec || rec.id === undefined || rec.id === null || rec.id === '') { row.failed++; continue; }
          const id = String(rec.id), first = blindOf(c, kindId, id);
          seen.add(first);
          const mark = back.has((held.get(first) || {}).intent);
          if (rec.unchanged && !mark) { row.same++; row.past = (row.past || 0) + 1; continue; }       // the PMS's list says nothing about it changed
          // what it names: its options are written where Mench lacks them, and the objects it is about are found among what was brought in
          const full = await settle(c, born, rec), s = { opt: full.opt, rel: Object.fromEntries(Object.entries(full.rel).map(([t, list]) => [t, list.slice(0, spec.most || 40)])) };
          const bodies = cut(rec), stamp = stampOf(c, kindId, rec.stamp);
          todo.push({ rec, id, s, stamp, mark, had: held.get(first), parts: bodies.map((body, n) => ({ k: n + 1, body, blind: n ? blindOf(c, kindId, id + '#' + (n + 1)) : first })) });
        }
        const done = todo.length ? await c.turn(() => write(async run => {
          const out = [];
          for (const t of todo) {
            if (c.leave(born, t.id)) { row.same++; continue; }
            await run('SAVEPOINT pms_intent');
            try {
              const wrote = { t, interactions: 0, made: 0, changed: 0, keep: [], head: 0 };
              let head = t.had ? t.had.intent : 0;
              for (const part of t.parts) {
                const had = held.get(part.blind), text = intentLines(c, born, t.rec, t.s, part.k, part.body, part.blind, head);
                const print = printOf(text) + (part.k === 1 && t.stamp ? '.' + t.stamp : '');
                if (had && had.print === print) { if (part.k === 1) { head = had.intent; if (t.mark) wrote.changed++; } continue; }      // (given again after it was deleted: its words stand, its state is set below)
                // written the way a member's intent is: read, limited, and wired by the site's own publishing. One brought in by an
                // earlier connection to this account is changed in place. A task someone took: being given a task is a +@ line on
                // its intent, added by the member, not by the connection. When the PMS changes the task and it is written again,
                // those lines are written with it, at its end where they were, so who has it stays as it was. They are no part of
                // its print.
                const given = spec.task && had && part.k === 1 ? (await mench.links(run, { intent_in: had.intent, entity_type: givenTo.TYPES(), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, entity_creator: { not: [c.by, ...c.kin] } }, 'l.entity_in, l.entity_type AS type', listOrder.LEADS('l'))).map(r => (N(r.type) === givenTo.RUNS ? '_@' : givenTo.now.mark) + N(r.entity_in)) : [];
                // the loop whose run brought it in, answered by its first intent (loopLines)
                const loops = part.k !== 1 ? [] : await loopLines(run, c, had && had.intent);
                const lineAt = text.indexOf('\n\n'), whole$ = (lineAt < 0 ? text : text.slice(0, lineAt)) + '\n@' + printField + ' ' + print + (loops.length ? '\n' + loops.join('\n') : '') + (lineAt < 0 ? '' : text.slice(lineAt)) + (given.length ? '\n' + [...new Set(given)].join('\n') : '');
                const res = await pub.writeOne(run, { site: { id: c.site }, me: { id: c.by, admin: true }, text: whole$, edit: had ? had.intent : undefined, language: t.rec.lang || undefined });
                if (!res.limited) throw new Error('An intent from a PMS was not limited to its readers');      // never written in the open: the change is taken back
                if (part.k === 1) head = res.id;
                wrote.interactions += res.interactions; if (had) wrote.changed++; else wrote.made++;
                wrote.keep.push([part.blind, { intent: res.id, tag: res.hashtag, author: had ? had.author : c.by, own: true, print }]);
              }
              // a task's state, as the PMS gives it: the connection puts it on the list of that state, at the task, in the task. The one before is taken back
              if (spec.task && head && (wrote.made || wrote.changed)) {
                const want = c.at.extra[low(t.rec.state || '')] || 0, stateIds = M.TASK.states.map(x => c.at.extra[low(x)]).filter(Boolean);
                const now = await mench.links(run, { intent_out: head, intent_in: head, entity_in: c.by, entity_type: LISTED, entity_out: stateIds }, 'l.id, l.entity_out AS state', 'l.id');
                const rows = now.filter(l => N(l.state) !== want).map(l => gone(N(l.id)));
                await addMany(run, c.site, c.by, rows); wrote.interactions += rows.length;
                if (want && want !== c.at.extra.pending && !now.some(l => N(l.state) === want)) { await mench.write(run, c.site, c.by, LISTED, { entity_in: c.by, entity_out: want, intent_in: head, intent_out: head }); wrote.interactions++; }
              }
              if (t.mark) wrote.interactions += await lined(run, c.site, c.by, head, '@' + c.at.field.get('DeletedAt'), false);
              await run('RELEASE SAVEPOINT pms_intent'); wrote.head = head;
              out.push(wrote);
            } catch (e) {
              await run('ROLLBACK TO SAVEPOINT pms_intent');
              if (!(e instanceof pub.Say)) throw e;
              row.failed++; log('[pms] a ' + spec.one() + ' of connection ' + c.by + ' was not written: ' + String(e.message).slice(0, 120));
            }
          }
          return out;
        })) : [];
        for (const w of done) {
          for (const [blind, h] of w.keep) held.set(blind, h);
          c.interactions += w.interactions; row.interactions = (row.interactions || 0) + w.interactions; row.intents += w.made;
          if (!w.made && !w.changed) row.same++; else if (w.t.had) { if (w.t.had.own) row.changed++; else row.matched++; } else row.made++;      // one an earlier connection to this account brought in is taken up: already on Mench
          if (c.news && w.head && (w.made || w.changed) && !(w.t.had && !w.t.had.own)) c.news.push({ intent: w.head, made: !w.t.had });
        }
        if (todo.length) await breathe();
      }
    }
    // the ones Mench holds that the PMS no longer gave: counted by their first intent
    const parts = new Set((await mench.links(q, { entity_in: c.at.field.get('PartNumber'), entity_type: MENTION, intent_in: [...held.values()].map(h => h.intent), entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in')).map(r => N(r.intent_in)));
    await leftOf(c, born, row, [...held].filter(([blind, h]) => !parts.has(h.intent) && !seen.has(blind)).map(([, h]) => h.intent));
  }

  /* ---------- a record its app has deleted ---------- */
  // Nothing is taken off Mench: the record keeps all it held, and is marked with when it was found gone, on the list
  // @PMSDeletedAt. What was active or listed is neither from then on, and a task is cancelled. One its app gives again is written
  // as it is then, and the mark goes. A mark is only ever set on what the app itself says it no longer has (apps/3900164.js,
  // goneNow): never on a list's silence. The mark is a value under that field, as any other the record holds: on an object, and on an intent a line of
  // it, "@PMSDeletedAt 1766690400" (a second, as a message's moment is: a date there would stand in its reader's calendar). Which of these intents carry it, by this connection or an earlier one to the same account: a Set.
  async function goneMarks(c, list) {
    const f = c.at.field.get('DeletedAt'), want = [...new Set((list || []).filter(Boolean).map(N))];
    return new Set(f && want.length ? (await mench.links(q, { intent_in: want, entity_in: f, entity_type: MENTION, entity_creator: [c.by, ...c.kin], entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in')).map(r => N(r.intent_in)) : []);
  }
  // The intents a whole list left out: how many are not marked yet, and the ids they go by at the app, where a line of theirs says it
  async function leftOf(c, born, row, intents) {
    const marked = await goneMarks(c, intents), open = intents.filter(id => !marked.has(id)), f = c.at.field.get((M.KINDS[born] || {}).known || '');
    row.gone = open.length;
    if (!c.few && f && open.length) c.lost.set(born, [...new Set((await mench.links(q, { intent_in: open, entity_in: f, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.value', 'l.intent_in')).map(r => bare(r.value)).filter(Boolean))]);
  }
  // The ids, as their app gives them, of every record of one kind these connections hold that is not marked as gone
  async function idsHeld(makers, born) {
    const at = await ids(), f = at.ready && at.field.get((M.KINDS[born] || {}).known || ''); if (!f) return [];
    return [...new Set((await mench.links(q, { entity_in: f, entity_type: MENTION, entity_creator: makers.map(N), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = l.intent_in AND g.entity_in = :x AND g.entity_type = :mention AND g.entity_out IS NULL AND g.intent_out IS NULL)', given: { x: at.field.get('DeletedAt') || 0, mention: MENTION } }, 'l.value')).map(r => bare(r.value)).filter(Boolean))];
  }
  // Mark one record. Gives { marked: 1 where it is marked now, was: true where it was already, interactions }: neither where Mench does not hold it.
  async function markGone(c, born, id, when) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), f = c.at.field.get('DeletedAt'), none = { marked: 0, was: false, interactions: 0 };
    if (!spec || !kindId || !f) return none;
    const blind = blindOf(c, kindId, String(id)), at = String(when || new Date().toISOString());
    if (spec.as === 'object') {
      const h = (await identOf(c, born)).map.get(blind);
      if (!h || h.fp === DELETED) return { ...none, was: !!h };
      const interactions = await write(async run => {
        const now = await mench.links(run, { entity_out: h.id, entity_creator: c.by, entity_type: INCLUDE, entity_in: mench.SOME, alone: true }, 'l.id, l.entity_in, l.num, l.value', 'l.id');
        const of = x => now.filter(l => N(l.entity_in) === x), kinds = new Set(c.at.kind.values()), rows = of(kindId).filter(l => String(l.num) === blind).map(l => gone(N(l.id)));
        // someone this connection holds as something else too (a guest who is also an owner) is still there as that
        if (!now.some(l => kinds.has(N(l.entity_in)) && N(l.entity_in) !== kindId)) {
          rows.push(...of(f).map(l => gone(N(l.id))), link(f, h.id, at));
          for (const key of ['Active', 'Listed']) { const t = c.at.field.get(key), had = t ? of(t) : []; if (had.length && had.some(l => l.value !== 'No')) rows.push(...had.map(l => gone(N(l.id))), link(t, h.id, 'No')); }
        }
        const ids = await addMany(run, c.site, c.by, [...rows, link(kindId, h.id, String(id) + '\n' + DELETED, blind)]);
        h.link = ids[ids.length - 1]; h.fp = DELETED;
        return ids.interactions;
      });
      c.interactions += interactions; news(c, born, [{ id: h.id, made: false, gone: true, says: [], of: [] }]);
      return { marked: 1, was: false, interactions };
    }
    if (spec.as !== 'intent') return none;
    const h = (await intentsOf(c, born, [blind])).get(blind);
    if (!h) return none;
    if ((await goneMarks(c, [h.intent])).size) return { ...none, was: true };
    const interactions = await write(async run => {
      const n = await lined(run, c.site, c.by, h.intent, '@' + f + ' ' + (secondOf(at) || secondOf(Date.now())), true);
      if (!spec.task) return n;
      const off = c.at.extra.cancelled, stateIds = M.TASK.states.map(x => c.at.extra[low(x)]).filter(Boolean);
      const now = await mench.links(run, { intent_out: h.intent, intent_in: h.intent, entity_in: c.by, entity_type: LISTED, entity_out: stateIds }, 'l.id, l.entity_out AS state', 'l.id');
      const rows = now.filter(l => N(l.state) !== off).map(l => gone(N(l.id)));
      await addMany(run, c.site, c.by, rows);
      if (!off || now.some(l => N(l.state) === off)) return n + rows.length;
      await mench.write(run, c.site, c.by, LISTED, { entity_in: c.by, entity_out: off, intent_in: h.intent, intent_out: h.intent });
      return n + 1 + rows.length;
    });
    c.interactions += interactions; news(c, born, [{ intent: h.intent, made: false, gone: true }]);
    return { marked: 1, was: false, interactions };
  }

  /* ---------- a thread: one intent a message, written in the name of whoever sent it ---------- */
  const secondOf = v => { const t = typeof v === 'number' ? (v < 1e11 ? v * 1000 : v) : Date.parse(String(v ?? '')); return Number.isFinite(t) && t > 0 ? Math.floor(t / 1000) : 0; };
  // The messages of a record as they are written, oldest first: [{ key, at, side, from, to, body }]. `side` is 'in' (from the
  // other side: a guest, whoever wrote to a mailbox), 'out' (from ours) or 'note' (for the team alone). A message with no id
  // of its own is told apart by when it was sent and what it says. One longer than an intent holds is cut, and says so.
  // Every message opens with a line in brackets: an arrow for which way it went (← to us, → from us, • a note of the team's),
  // then what its service says of it (when, who, how). Whatever reads a thread back tells the two sides apart by that arrow.
  const WAY = { in: '\u2190', out: '\u2192', note: '\u2022' };
  const messagesOf = rec => (Array.isArray(rec.msgs) ? rec.msgs : []).filter(m => m && typeof m === 'object').map(m => {
    const side = m.side === 'in' || m.side === 'note' ? m.side : 'out';
    let body = inert(m.text).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    if (!body) return null;
    if (body.length > KEEPS.part) body = whole(body.slice(0, KEEPS.part)).trimEnd() + '\n' + Sx('SayTheMessageGoesOnItIsLongerThanAnIntentHolds9bc6', "(the {message} goes on: it is longer than {an intent} holds)");
    const key = m.id !== undefined && m.id !== null && m.id !== '' ? String(m.id) : 'h' + hash(String(m.at ?? '') + '\n' + body);
    body = /^\[[^\]\n]*\]/.test(body) ? '[' + WAY[side] + ' ' + body.slice(1) : '[' + WAY[side] + ']\n' + body;
    // (`lines`: what the intent of this one message references besides, each "@handle words", or a handle alone: as which agent it was answered, who asked an AI for it and what the answer took. Given by this server's own code alone)
    // (`files`: where what came with it lies, as its app says. Fetched once the message stands: onFiles)
    return { key, at: secondOf(m.at), side, way: M.WAYS[m.way] ? m.way : '', files: Array.isArray(m.files) ? m.files.filter(Boolean) : [], from: m.from || null, to: Array.isArray(m.to) ? m.to : [], body, lines: (Array.isArray(m.lines) ? m.lines : []).map(String).filter(l => /^@[A-Za-z0-9]{1,55}(?: [^\n@#]{1,80})?$/.test(l)).slice(0, 10) };
  }).filter(Boolean).map((m, i) => ({ ...m, i })).sort((a, b) => a.at - b.at || a.i - b.i);
  // Whoever a message names, as an entity on Mench: something this connection (or an earlier one to the same account)
  // brought in, by its kind and its id at the service; or an entity given outright. 0 when Mench does not hold them.
  async function partyOf(c, ref) {
    if (!ref) return 0;
    if (N(ref.entity)) return N(ref.entity);
    if (ref.email) return mailed(c, ref);
    if (ref.phone || ref.wa) return phoned(c, ref);
    const kindId = ref.kind && M.KINDS[ref.kind] && M.KINDS[ref.kind].as === 'object' ? c.at.kind.get(ref.kind) : 0;
    if (!kindId || ref.id === undefined || ref.id === null || ref.id === '') return 0;
    const b = blindOf(c, kindId, String(ref.id)), h = (await identOf(c, ref.kind)).map.get(b);
    return h ? h.id : (await elderOf(c, ref.kind)).get(b) || 0;
  }
  // Whoever an email names, by their address (an email has no booking to go by, so its sender is looked for on Mench).
  // Someone one of the member's connections already holds under that address is that same entity: a guest a PMS connection
  // brought in who writes to the mailbox, a team member, an owner. Nobody is made twice. Someone Mench does not hold
  // yet becomes a contact of this connection's own, with the address kept as a guest's is.
  async function mailed(c, ref) {
    const email = sitekey.email(ref.email);
    if (!email) return 0;
    if (!c.mailed) c.mailed = new Map();
    if (c.mailed.has(email)) return c.mailed.get(email);
    const fe = c.at.field.get('Email'), kindId = c.at.kind.get('PhoneBook');
    let [r] = await mench.links(q, { entity_in: fe, num: sitekey.blind(c.k, fe, email), entity_creator: c.mine, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', 'l.id', 1);
    if (!r && kindId) {
      const id = 'mail:' + email, name = whole(String(ref.name || '').replace(/\s+/g, ' ').trim().slice(0, 80)), row = { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, interactions: 0 };
      await objects(c, 'PhoneBook', row, (async function* () { yield [{ id, name, emails: [email], phones: [], fields: { FullName: name || undefined, Email: email }, options: {}, links: {} }]; })());
      const h = (await identOf(c, 'PhoneBook')).map.get(blindOf(c, kindId, id));
      r = h ? { id: h.id } : null;
    }
    c.mailed.set(email, r ? N(r.id) : 0);
    return r ? N(r.id) : 0;
  }
  // Whoever a text, a call or a chat message names, by their number (Twilio and WhatsApp). As with an email: someone one of the
  // member's connections already holds under that number (a guest a PMS brought in, a contact) is that same entity, and nobody is
  // made twice. Someone Mench does not hold becomes a contact of this connection's own, the number kept as a guest's is.
  // Where WhatsApp does not share a person's number, the contact is kept by the id WhatsApp gives that person for this business
  // (`wa`), so their chat stays one person's.
  // A number is never matched to a member of Mench here: who signs in with a number is not something an import may learn
  // from writing to it. Whether whoever wrote in is a member is looked up when it is asked (apps/3541686.messaging.js), and kept nowhere.
  async function phoned(c, ref) {
    const phone = sitekey.phone(ref.phone), real = !!phone && realPhone(phone), wa = String(ref.wa || '').trim().slice(0, 160), key = real ? phone : wa ? 'wa:' + wa : '';
    if (!key) return 0;
    if (!c.phoned) c.phoned = new Map();
    if (c.phoned.has(key)) return c.phoned.get(key);
    const fp = c.at.field.get('Phone'), kindId = c.at.kind.get('PhoneBook');
    let id = 0;
    if (real && fp) { const [r] = await mench.links(q, { entity_in: fp, num: sitekey.blind(c.k, fp, phone), entity_creator: c.mine, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', 'l.id', 1); id = r ? N(r.id) : 0; }
    if (!id && kindId) {
      const rec = real ? 'tel:' + phone : 'wa:' + wa, b = blindOf(c, kindId, rec), name = whole(String(ref.name || '').replace(/\s+/g, ' ').trim().slice(0, 80));
      // one the connection made before, by the same id, is found again and left as it is: a name is not written over by a later message
      const had = (await identOf(c, 'PhoneBook')).map.get(b), elder = had ? 0 : (await elderOf(c, 'PhoneBook')).get(b) || 0;
      if (had) id = N(had.id) || 0;
      else if (elder) id = N(elder) || 0;
      else {
        const row = { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, interactions: 0 };
        await objects(c, 'PhoneBook', row, (async function* () { yield [{ id: rec, name, emails: [], phones: real ? [phone] : [], fields: { FullName: name || undefined, Phone: real ? phone : undefined }, options: {}, links: {} }]; })());
        const h = (await identOf(c, 'PhoneBook')).map.get(b);
        id = h ? N(h.id) : 0;
      }
    }
    c.phoned.set(key, id);
    return id;
  }
  // The intents of a thread, the oldest first: [{ id, at, blind, own }]. Its first one says itself when it was sent; every later message is a reply
  // to that one, whose number is the second it was sent, and whose value says which message of the service it is. Only what one of these
  // connections wrote is a message of it: anybody can answer an intent they read. The `blind` of the first is '' where the whole conversation was
  // brought in as one intent, before threads.
  async function threadRows(run, conns, head, own = 0) {
    const at = await ids(), rows = await run(`SELECT DISTINCT ON (t.id) t.id, t.value, ${OWNED('t.id', '$6')} AS own FROM (
        SELECT $1::bigint AS id, (SELECT m.value FROM mench.active_links m WHERE m.intent_in = $1 AND m.entity_in = $3 AND m.entity_type = $4 AND m.entity_out IS NULL AND m.intent_out IS NULL AND m.entity_creator = ANY($5::bigint[]) ORDER BY m.id DESC LIMIT 1) AS value
        UNION ALL SELECT l.intent_in, l.value FROM mench.active_links l WHERE l.intent_out = $1 AND l.entity_type = $2 AND ${listOrder.WHEN('l')} AND l.entity_creator = ANY($5::bigint[])) t`, [N(head), REPLY, at.field.get('MessageAt'), MENTION, conns.map(N), N(own) || 0]);
    return rows.map(r => { const v = String(r.value || '').split('.'); return { id: N(r.id), at: N(v[0]) || 0, blind: v[1] || '', own: !!r.own }; }).sort((a, b) => a.at - b.at || a.id - b.id);
  }
  // Is the first intent of a thread tagged @PMSConversationDone?
  const doneOn = async (run, intent) => { const at = await ids(); return !!at.done && (await mench.links(run, { intent_in: N(intent), entity_in: at.done, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0; };
  // An intent a connection brought in as it stands, with one line added to the lines that wire it, or taken out of them: "@id" or "@id value". Gives
  // the interactions written: none where it stood so already.
  async function lined(run, site, by, intent, line, on) {
    const [p] = await mench.intents(run, { id: N(intent) }, 'body'); if (!p || !p.body) return 0;
    const text = String(p.body), cutAt = text.indexOf('\n\n'), was = (cutAt < 0 ? text : text.slice(0, cutAt)).split('\n'), id = line.split(' ')[0], lines = was.filter(l => l.trim().split(' ')[0] !== id);
    if (on ? was.some(l => l.trim() === line) : lines.length === was.length) return 0;
    if (on) lines.push(line);
    const res = await pub.writeOne(run, { site: { id: N(site) }, me: { id: N(by), admin: true }, text: lines.join('\n') + (cutAt < 0 ? '' : text.slice(cutAt)), edit: N(intent), language: 'en' });
    if (!res.limited) throw new Error('An intent from a PMS was not limited to its readers');
    return res.interactions;
  }
  // Tag the first intent of a thread @PMSConversationDone, or take the tag away. `by` writes it: a person (apps/3541686.js), or the connection when the other
  // side writes again and the thread is pending once more.
  async function retag(run, site, by, intent, on) {
    const at = await ids(); if (!at.done) throw new Error('Mench does not hold @PMSConversationDone yet');
    return lined(run, site, by, intent, '@' + at.done, on);
  }
  // An intent of a thread and every link to it and from it, taken back: the one intent a conversation was before threads.
  async function dropIntent(run, c, intent) {
    const links = (await mench.links(run, { if: '(intent_in = :intent OR intent_out = :intent)', given: { intent } }, 'id', 'id')).map(x => gone(N(x.id))), [p] = await mench.intents(run, { id: intent }, 'version');
    const rows = [...links, ...(p ? [gone(N(p.version))] : [])];
    await addMany(run, c.site, c.by, rows);
    return rows.length;
  }
  // One intent of a thread as the site's own publishing reads it. `first`: the blind index of the record when this is the
  // intent that starts the thread; `head`: that intent, otherwise, which this one answers, with when it was sent; `to`: who it is for, where the
  // first intent does not name them; `done`: the tag a person set, kept.
  const saidBy = body => oneLine(((/^\[([^\]\n]{1,300})\]/.exec(body || '') || [])[1] || '').split(' · ').slice(1).join(' · '), 160);
  function threadText(c, born, rec, s, m, { first = '', head = 0, to = [], done = false }) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), X = c.at.extra, lines = [];
    lines.push(first ? oneLine(rec.title, 160) || spec.one() : saidBy(m.body) || spec.one());      // a later intent is titled by who wrote it and how, which its own first line says in brackets
    lines.push(';@' + c.by);                                    // limited to the connection, which is what keeps it to them and what says where it came from
    if (first) { for (const id of new Set((spec.names || []).map(h => X[low(h)]).filter(Boolean).slice(0, 1))) lines.push('@' + id); lines.push('@' + kindId + ' ' + first, '@' + c.at.field.get('MessageAt') + ' ' + m.at + '.' + m.blind); }
    const named = new Set(first ? Object.values(s.rel).flat() : []);
    for (const t of to) if (t && t !== c.by && !named.has(t)) { named.add(t); lines.push('@' + t); }
    for (const l of m.lines || []) lines.push(l);
    if (first) {
      for (const list of Object.values(s.rel)) for (const t of list) lines.push('@' + t);
      for (const list of Object.values(s.opt)) for (const o of list) lines.push('@' + o);
      for (const key of M.keysOf(born)) { const f = c.at.field.get(key), v = key === 'RecordPrint' || key === 'MessageAt' ? '' : oneLine(say((rec.fields || {})[key])); if (f && v !== '') lines.push('@' + f + ' ' + v); }
    } else lines.push('+#' + head + ' ' + m.at + '.' + m.blind);
    const top = lines.join('\n'), print = first ? sitekey.blind(c.k, kindId, 'print:' + hash(top + '\n\n' + m.body)) : '';
    return { print, text: top + (first ? '\n@' + c.at.field.get('RecordPrint') + ' ' + print : '') + (first && done && c.at.done ? '\n@' + c.at.done : '') + '\n\n' + m.body };
  }
  // Which way a message went, by a link (3900164.went.js). What fails here leaves the message standing: the server's own work says it of that one later
  async function wentOf(run, c, spec, m, intent) {
    await run('SAVEPOINT pms_went');
    try { const n = await went.said(run, c.at.extra, c.site, c.by, spec, [{ intent, side: m.side, way: m.way }]); await run('RELEASE SAVEPOINT pms_went'); return n; }
    catch (e) { await run('ROLLBACK TO SAVEPOINT pms_went'); log('[pms] which way a message of connection ' + c.by + ' went was not said: ' + String(e && e.message).slice(0, 120)); return 0; }
  }
  const wentBack = went.back({ q, write, ids, log });
  // Write one record as a thread. What Mench holds of it already is left as it is: only the messages it lacks are
  // written, each answering the first. Counts go on `row`; gives 'made', 'changed', 'matched' or 'same'.
  async function thread(c, born, row, rec, held) {
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), fMsg = c.at.field.get('MessageAt'), id = String(rec.id), first = blindOf(c, kindId, id), conns = [c.by, ...c.kin];
    let when = 0; const msgs = messagesOf(rec).map(m => { when = m.at || when || secondOf(Date.now()); return { ...m, at: when, blind: blindOf(c, fMsg, id + '#' + m.key) }; });      // (one its service gives no time was sent when the one before it was)
    let had = held.get(first), intents = had ? await threadRows(q, conns, had.intent, c.by) : [], wrote = 0, interactions = 0, made = 0, fresh = false, was = had ? (had.own ? 'changed' : 'matched') : 'made';
    const add = n => { interactions += n; c.interactions += n; row.interactions = (row.interactions || 0) + n; };
    // brought in before threads: its one intent, and the parts a long one went on in, are taken back, and it is written anew
    if (had && !intents.some(p => p.id === had.intent && p.blind)) {
      const old = [had.intent];
      for (let k = 2; k < 500; k++) { const b = blindOf(c, kindId, id + '#' + k), h = held.get(b); if (!h) break; old.push(h.intent); held.delete(b); }
      for (const intent of old) add(await write(run => dropIntent(run, c, intent)));
      held.delete(first); had = undefined; intents = []; wrote++; fresh = true;
    }
    if (!msgs.length) return wrote ? 'changed' : 'same';           // nothing was said in it: there is no thread to write
    const full = await settle(c, born, rec), s = { opt: full.opt, rel: Object.fromEntries(Object.entries(full.rel).map(([t, list]) => [t, list.slice(0, spec.most || 40)])) };
    const byBlind = new Map(intents.map(p => [p.blind, p])), headRow = had ? intents.find(p => p.id === had.intent) : null;
    // who each message is from and for, as entities on Mench
    for (const m of msgs) {
      const from = await partyOf(c, m.from);
      m.by = from || c.by; m.toIds = [];
      if (m.side === 'out') for (const t of m.to.slice(0, 8)) { const u = await partyOf(c, t); if (u && u !== m.by) m.toIds.push(u); }
      if (!byBlind.has(m.blind)) c.said[m.side === 'in' ? (from ? 'in' : 'lost') : from ? 'team' : m.from ? 'lost' : 'own']++;
    }
    // what is to be written, in order: the first intent where it changed, the intents another connection to this account wrote (limited to this one now), then each message Mench lacks
    const ops = [], done = had ? await doneOn(q, had.intent) : false;
    let head = had ? had.intent : 0, reopened = false;
    // whom the first intent names says for all of them who they are from and for: a later one names only somebody else it is for
    const named = head ? (await mench.links(q, { intent_in: head, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, 'l.entity_in')).map(r => N(r.entity_in)) : msgs[0].toIds;
    const known = new Set([head ? had.author : msgs[0].by, ...named, ...Object.values(s.rel).flat()]), others = m => m.toIds.filter(t => !known.has(t));
    if (headRow) {
      const m = msgs.find(x => x.blind === headRow.blind);
      if (m) { const t = threadText(c, born, rec, s, m, { first, to: m.toIds, done }); if (!had.own || had.print !== t.print) ops.push({ m, edit: had.intent, text: t.text, print: t.print, first: true }); }
      for (const p of intents) { if (p.own || p === headRow) continue; const m$ = msgs.find(x => x.blind === p.blind); if (m$) ops.push({ m: m$, edit: p.id, text: threadText(c, born, rec, s, m$, { head, to: others(m$) }).text }); }
    }
    for (const m of msgs) if (!byBlind.has(m.blind)) ops.push({ m, first: !headRow && !ops.some(o => o.first) });
    for (let i = 0; i < ops.length; i += KEEPS.ops) {
      if (c.stop()) throw new Stop();
      const part = ops.slice(i, i + KEEPS.ops);
      await write(async run => {
        for (const o of part) {
          await run('SAVEPOINT pms_intent');
          try {
            if (!o.edit && !o.first && !head) throw new pub.Say(Sx('SayTheIntentThatStartsItsConversationWasNotWrit6o1i', "The {intent} that starts its {conversation} was not written"));
            const t = o.text ? o : threadText(c, born, rec, s, o.m, o.first ? { first, to: o.m.toIds } : { head, to: others(o.m) });
            if (o.first) t.text = intoHead(t.text, [...await loopLines(run, c, o.edit), ...await fileLines(run, o.edit)]);      // the loop whose run brought it in, answered by the thread's first intent
            // written the way a member's intent is: read, limited, and wired by the site's own publishing; in the name of whoever sent it, the links the connection's own
            const res = await pub.writeOne(run, { site: { id: c.site }, me: { id: c.by, admin: true }, as: o.edit || o.m.by === c.by ? undefined : o.m.by, text: t.text, edit: o.edit || undefined, language: o.first ? rec.lang || 'en' : 'en' });
            if (!res.limited) throw new Error('An intent from a PMS was not limited to its readers');      // never written in the open: the change is taken back
            await run('RELEASE SAVEPOINT pms_intent');
            add(res.interactions); wrote++;
            if (!o.edit) add(await wentOf(run, c, spec, o.m, res.id));
            if (!o.edit) { made++; o.m.intent = res.id; if (o.first) { head = res.id; held.set(first, { intent: res.id, tag: res.hashtag, author: o.m.by, own: true, print: t.print }); } if (o.m.side === 'in' && done && !o.first) reopened = true; }
            else if (o.first) { const h = held.get(first); if (h) { h.own = true; h.print = t.print; } }
          } catch (e) {
            await run('ROLLBACK TO SAVEPOINT pms_intent');
            if (!(e instanceof pub.Say)) throw e;
            row.failed++; log('[pms] a message of a ' + spec.one() + ' of connection ' + c.by + ' was not written: ' + String(e.message).slice(0, 120));
          }
        }
      });
      await breathe();
    }
    if (!head) return wrote ? 'changed' : 'same';
    const by = new Map(); for (const m of msgs) if (m.intent && m.side === 'in' && m.way && m.way !== spec.way && !by.has(m.way)) by.set(m.way, m.at); if (by.size) add(await write(run => cameBy(run, c.at.extra, c.site, c.by, head, by)));
    if (reopened) add(await write(run => retag(run, c.site, c.by, head, false)));      // a person's tag is taken away when the other side writes again: the thread is pending once more
    row.intents = (row.intents || 0) + made;
    // A message from the other side that Mench did not hold until now is said to whoever listens, once it is written
    // (Genie AI reads a guest's new message: apps/7704294.js). The listener is told and never waited for: nothing it does,
    // and nothing that goes wrong in it, reaches an import.
    // what came with its messages, those Mench held already among them: whoever fetches files is told and never waited for, and leaves out what is there
    if (filesBy) { const sent = msgs.filter(m => m.files.length).map(m => ({ intent: m.intent || N((byBlind.get(m.blind) || {}).id), at: m.at, files: m.files })).filter(m => m.intent); if (sent.length) try { filesBy({ conn: c.by, site: c.site, head, msgs: sent }); } catch (e) { /* told, not waited for */ } }
    if (heardBy) { const came = msgs.filter(m => m.intent && m.side === 'in'); if (came.length) { const last = came.reduce((a, b) => (b.at >= a.at ? b : a)), newest = ![...intents, ...msgs.filter(m => m.intent)].some(x => x.at > last.at); try { heardBy({ conn: c.by, site: c.site, born, head, intent: last.intent, at: last.at, newest }); } catch (e) { /* told, not waited for */ } } }
    if (c.news && spec.thing && wrote && !fresh && was !== 'matched') c.news.push({ intent: head, made: was === 'made' });
    return wrote ? (fresh ? 'changed' : was) : 'same';
  }
  async function threads(c, born, row, pages) {
    if (!pub || !pub.writeOne) throw new Error('Intents cannot be written here: the import was not given the site\'s way of publishing');
    const spec = M.KINDS[born], kindId = c.at.kind.get(born), seen = new Set();
    if (!c.at.field.get('RecordPrint') || !c.at.field.get('MessageAt')) throw new Error('Mench does not hold the fields a thread is kept by yet');
    for (const target of new Set([...Object.keys(spec.rel || {}), 'Guests', 'TeamUsers'])) if (c.at.kind.get(target) && M.KINDS[target].as === 'object') { await identOf(c, target); await elderOf(c, target); }
    row.intents = row.intents || 0;
    const before = { ...c.said }, told = k => c.said[k] - before[k];
    const tally = () => told('in') + ' in the name of the other side, ' + told('team') + ' in the name of a team member, ' + told('own') + ' the service sent by itself, ' + told('lost') + ' whose sender Mench does not hold (written as the connection)';
    let written = 0, early = false;
    for await (const recs of pages) {
      row.read += recs.length;
      const good = recs.filter(rec => rec && rec.id !== undefined && rec.id !== null && rec.id !== '');
      row.failed += recs.length - good.length;
      // a run for one record by itself reads that record's first intent alone; a whole run reads them all once
      const held = c.few ? await intentsOf(c, born, good.map(rec => blindOf(c, kindId, String(rec.id)))) : await intentsOf(c, born);
      const back = await goneMarks(c, good.map(rec => (held.get(blindOf(c, kindId, String(rec.id))) || {}).intent));      // marked as deleted, and given again: the mark is taken back
      for (const id of back) { const n = await write(run => lined(run, c.site, c.by, id, '@' + c.at.field.get('DeletedAt'), false)); c.interactions += n; row.interactions = (row.interactions || 0) + n; }
      for (const rec of good) {
        if (c.stop()) throw new Stop();
        seen.add(blindOf(c, kindId, String(rec.id)));
        if (rec.unchanged) { row.same++; row.past = (row.past || 0) + 1; continue; }         // the service's list says nothing about it changed
        const how = await c.turn(() => c.leave(born, rec.id) ? 'same' : thread(c, born, row, rec, held));      // (one read on its own meanwhile is newer than what the list said)
        if (how === 'made') row.made++; else if (how === 'matched') row.matched++; else if (how === 'changed') row.changed++; else row.same++;
        // said once, early in a long run, so whose name the messages are being written in can be looked at while it can still be stopped
        if (how !== 'same' && ++written === 25 && !c.few && !early) { early = true; log('[pms] the first 25 ' + spec.one() + ' threads of connection ' + c.by + ' are written, ' + (row.intents || 0) + ' intents: ' + tally()); }
      }
    }
    if (told('in') + told('team') + told('own') + told('lost')) log('[pms] ' + spec.one() + ' messages written for connection ' + c.by + ': ' + tally());
    // the ones Mench holds that the service no longer gave: counted by their first intent
    if (!c.few && !spec.arrives) {
      const all = await intentsOf(c, born), parts = new Set((await mench.links(q, { entity_in: c.at.field.get('PartNumber') || 0, entity_type: MENTION, intent_in: [...all.values()].map(h => h.intent), entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in')).map(r => N(r.intent_in)));
      await leftOf(c, born, row, [...all].filter(([blind, h]) => !parts.has(h.intent) && !seen.has(blind)).map(([, h]) => h.intent));
    }
  }

  const WAYS = { object: objects, part: parts, option: options, field: fields, self, intent: (c, born, row, pages) => (M.KINDS[born].thread ? threads : intents)(c, born, row, pages) };
  // Write one kind: `pages` gives arrays of records. Counts go on `row`: read, made, matched, changed, same, failed, gone, interactions.
  async function kind(c, born, row, pages) {
    const as = M.KINDS[born].as, first = !c.few && !(as === 'object' ? (await identOf(c, born)).map : as === 'intent' ? await intentsOf(c, born) : new Map([[0, 0]])).size;
    c.news = first ? null : []; try { await WAYS[as](c, born, row, pages); } finally { news(c, born, c.news); c.news = null; }
  }

  /* ---------- reading back, for the member the connection belongs to ---------- */
  // How many of each kind a connection has brought in, counted on Mench each time: { kinds: { born: n }, properties, people, reservations }.
  async function totals(connId) {
    const at = await ids(), out = { kinds: {}, properties: 0, people: 0, reservations: 0 };
    if (!at.ready) return out;
    const kindIds = [...at.kind].filter(([k]) => M.KINDS[k].as !== 'self'), rows = await mench.links(q, { entity_creator: connId, entity_in: kindIds.map(x => x[1]), entity_type: INCLUDE, entity_out: mench.SOME, alone: true, by: '1' }, 'l.entity_in AS kind, count(DISTINCT l.entity_out) AS n');
    for (const [k, id] of kindIds) { const r = rows.find(x => N(x.kind) === id); out.kinds[k] = r ? N(r.n) : 0; }
    // a part: the records of its kind that hold any of its fields (the listings with a license)
    for (const [k, spec] of Object.entries(M.KINDS)) if (spec.as === 'part') { const fs = spec.keys.map(x => at.field.get(x)).filter(Boolean);
      out.kinds[k] = fs.length ? N((await mench.links(q, { entity_creator: connId, entity_in: fs, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'count(DISTINCT l.entity_out) AS n'))[0].n) : 0; }
    const [acct] = await mench.links(q, { entity_creator: connId, entity_out: connId, entity_in: at.field.get('AccountName'), entity_type: INCLUDE, alone: true }, '1', '', 1);
    out.kinds.PMSAccount = acct ? 1 : 0;
    // what was brought in as intents: the intents limited to this connection that name the kind, a long one counted once (by its first part)
    const intentKinds = [...at.kind].filter(([k]) => M.KINDS[k].as === 'intent'), part = at.field.get('PartNumber') || 0;
    const posted = intentKinds.length ? await q(`SELECT l.entity_in AS kind, count(DISTINCT l.intent_in) AS n FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in
      WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${OWNED('l.intent_in', '$3')} AND p.body IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_in = $4 AND x.entity_type = $2 AND x.entity_out IS NULL AND x.intent_out IS NULL) GROUP BY 1`, [intentKinds.map(x => x[1]), MENTION, connId, part]) : [];
    out.intents = 0;
    for (const [k, id] of intentKinds) { const r = posted.find(x => N(x.kind) === id); out.kinds[k] = r ? N(r.n) : 0; out.intents += out.kinds[k]; }
    const people = Object.keys(M.KINDS).filter(k => M.KINDS[k].people).map(k => at.kind.get(k));
    const [p] = await mench.links(q, { entity_creator: connId, entity_in: people, entity_type: INCLUDE, alone: true }, 'count(DISTINCT l.entity_out) AS n');
    out.people = N(p.n); out.properties = out.kinds.Listings || 0; out.reservations = out.kinds.Reservations || 0;
    return out;
  }

  // How many of the objects a connection brought in a holder does not hold yet, kind by kind: { born: { holder: n } }.
  // What a preview adds to its count of links, since the next run places them there.
  async function unplaced(connId, holders) {
    const at = await ids(), out = {}, hs = [...new Set((holders || []).map(N).filter(Boolean))];
    if (!at.ready || !hs.length) return out;
    const kindIds = [...at.kind].filter(([k]) => M.KINDS[k].as === 'object');
    const rows = await q(`SELECT l.entity_in AS kind, h.id AS holder, count(DISTINCT l.entity_out) AS n FROM mench.active_links l CROSS JOIN unnest($4::bigint[]) AS h(id)
      WHERE l.entity_creator = $1 AND l.entity_in = ANY($2::bigint[]) AND l.entity_type = $3 AND l.entity_out IS NOT NULL AND ${LIVE('l')}
        AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = h.id AND s.entity_out = l.entity_out AND s.entity_type = $3 AND ${LIVE('s')}) GROUP BY 1, 2`, [connId, kindIds.map(x => x[1]), INCLUDE, hs]);
    for (const [k, id] of kindIds) for (const r of rows.filter(x => N(x.kind) === id)) (out[k] = out[k] || {})[N(r.holder)] = N(r.n);
    return out;
  }

  // The objects of one kind a connection brought in, newest first, 30 at a time, each with what the member's connections
  // hold on it, opened. `mine`: the ids of all the member's connections (a person met in two accounts has values from both).
  async function browse(connId, mine, born, skip = 0, holders = []) {
    const at = await ids(), spec = M.KINDS[born], kindId = at.kind.get(born);
    if (spec && spec.as === 'intent' && kindId) return browseIntents(at, connId, mine, born, skip, holders);
    if (!spec || spec.as !== 'object' || !kindId) return { rows: [], more: false };
    const got = await q(`SELECT l.entity_out AS id, max(l.id) AS at FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_creator = $2 AND l.entity_type = $3 AND l.entity_out IS NOT NULL AND ${LIVE('l')} GROUP BY 1 ORDER BY 2 DESC LIMIT $4 OFFSET $5`, [kindId, connId, INCLUDE, ROWS.records + 1, Math.max(0, N(skip) || 0)]);
    const ids$ = got.slice(0, ROWS.records).map(r => N(r.id));
    if (!ids$.length) return { rows: [], more: false };
    const holds = Object.values(spec.rel || {}).some(r => r.over);      // a listing's bookings are not listed under it here: there can be thousands
    const raw = await q(`SELECT l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value FROM mench.active_links l WHERE (l.entity_out = ANY($1::bigint[])${holds ? ' OR l.entity_in = ANY($1::bigint[])' : ''}) AND l.entity_creator = ANY($2::bigint[]) AND l.entity_type = $3 AND l.entity_in IS NOT NULL AND l.entity_out IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [ids$, mine, INCLUDE]);
    // (of several things, one that is an entity is said by what that is called: why a night is closed)
    const isOne = l => (at.several.has(N(l.entity_in)) && N((/^@(\d+)$/.exec(l.value || '') || [])[1])) || 0, ones = [...new Set(raw.map(isOne).filter(Boolean))], calls = new Map((ones.length ? await mench.entities(q, { id: ones }, `id, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u.name]));
    const links = Several.gather(at.several, raw.map(l => (calls.has(isOne(l)) ? { ...l, value: calls.get(isOne(l)) } : l)));
    // every entity at the other end of a link, the objects of this page among them: a unit and its multi-unit are both listings, and each is shown tied to the other's name
    const others = [...new Set([...links.flatMap(l => [N(l.entity_in), N(l.entity_out)]), ...listedOf(at, born)])];
    const entities = new Map((others.length ? await mench.entities(q, { id: others }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator`) : []).map(u => [N(u.id), u]));
    const fieldKey = new Map([...at.field].map(([k, id]) => [id, k])), kindOf = new Map([...at.kind].map(([k, id]) => [id, k]));
    // who holds what these connections bring in: the connections themselves, and for what was brought in before that, their
    // sites. An object's place under one is said apart: it is not a choice of the object
    const sites = new Set([...mine.map(N).filter(Boolean), ...(await mench.interactions(q, { id: mine }, 'DISTINCT entity_domain AS domain')).map(r => N(r.domain)), ...holders.map(N).filter(Boolean)]);
    // what the objects at the other end are called: their own title fields, opened
    const far = others.filter(id => { const u = entities.get(id); return u && /^S[0-9a-f]{14}$/.test(u.handle); });      // whoever first wrote the object (an earlier connection to the same account, perhaps): what it is called is among the values these connections hold on it
    const titles = new Map(), titleFields = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => at.field.get(k));
    if (far.length) for (const l of await mench.links(q, { entity_out: far, entity_in: titleFields, entity_creator: mine, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.value', 'l.id DESC')) {
      const rank = titleFields.indexOf(N(l.entity_in)), had = titles.get(N(l.entity_out));
      if (had && had.rank <= rank) continue;
      if (l.value) titles.set(N(l.entity_out), { rank, text: l.value });
    }
    const handles = new Map((await mench.entities(q, { id: ids$ }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const rows = [];
    for (const id of ids$) {
      const values = new Map(), chosen = [], tied = [], under = [];
      for (const l of links) {
        const a = N(l.entity_in), b = N(l.entity_out);
        if (b === id && !l.value && sites.has(a)) { const u = entities.get(a); if (u && !under.some(x => x.handle === u.handle)) under.push({ handle: u.handle, name: u.name || u.handle, cover: u.cover }); }
        else if (b === id && l.value) {
          if (kindOf.has(a)) continue;                         // its identity
          const text = l.value || '';
          const u = entities.get(a);
          // the newest link of a field wins, but what the connection being read wrote itself is not replaced by another's: a PMS and a pricing tool each hold a base price of the same listing
          const own = N(l.creator) === N(connId), had = values.get(a);
          if (text && u && (own || !had || !had.own)) values.set(a, { key: fieldKey.get(a) || '', handle: u.handle, name: u.name || u.handle, cover: u.cover, value: text, own });
        } else if (b === id && at.lists.fieldOf(a)) {              // one of a list: said as its field says it, by what it is called
          const f = at.lists.fieldOf(a), u = entities.get(f), own = N(l.creator) === N(connId), had = values.get(f), beside = had && had.by === N(l.creator);
          if (u && (own || !had || !had.own)) values.set(f, { key: fieldKey.get(f) || '', handle: u.handle, name: u.name || u.handle, cover: u.cover, value: (beside ? had.value + ', ' : '') + at.lists.name(a), own, by: N(l.creator) });
        } else if (b === id && !l.value && !kindOf.has(a)) {
          const u = entities.get(a); if (!u) continue;
          if (titles.has(a) || /^S[0-9a-f]{14}$/.test(u.handle)) tied.push({ handle: u.handle, name: u.name || '', cover: u.cover, title: (titles.get(a) || {}).text || '' });
          else chosen.push({ handle: u.handle, name: u.name || u.handle, cover: u.cover });
        } else if (holds && a === id && !l.value) { const u = entities.get(b); if (u) tied.push({ handle: u.handle, name: u.name || '', cover: u.cover, title: (titles.get(b) || {}).text || '' }); }      // what it holds, for a kind that holds (a complex its listings)
      }
      const by = key => { const v = [...values.values()].find(x => x.key === key); return v ? v.value : ''; };
      const order = M.keysOf(born), list = [...values.values()].sort((x, y) => (order.indexOf(x.key) < 0 ? 999 : order.indexOf(x.key)) - (order.indexOf(y.key) < 0 ? 999 : order.indexOf(y.key)));
      rows.push({ handle: handles.get(id) || '', title: spec.title.map(by).find(Boolean) || '', sub: (spec.sub || []).map(by).filter(Boolean).join(' · ').slice(0, 160), values: list.map(v => ({ handle: v.handle, name: v.name, cover: v.cover, value: v.value })),
        chosen: [...new Map(chosen.map(o => [o.handle, o])).values()], tied: [...new Map(tied.map(o => [o.handle, o])).values()], under });
    }
    return { rows, more: got.length > ROWS.records };
  }

  // The intents of one kind a connection brought in, newest first, fifteen at a time, opened: its title, its words (every
  // part of a long one, in order), the values it carries and what it names. Rows are shaped as an object's are.
  async function browseIntents(at, connId, mine, born, skip = 0, holders = []) {
    const kindId = at.kind.get(born), part = at.field.get('PartNumber') || 0, print = at.field.get('RecordPrint') || 0;
    const got = await q(`SELECT p.id, p.hashtag, p.entity_creator AS creator, p.body FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in
      WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${OWNED('p.id', '$3')} AND p.body IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_in = $4 AND x.entity_type = $2 AND x.entity_out IS NULL AND x.intent_out IS NULL)
      ORDER BY p.id DESC LIMIT $5 OFFSET $6`, [kindId, MENTION, connId, part, ROWS.texts + 1, Math.max(0, N(skip) || 0)]);
    const heads = got.slice(0, ROWS.texts), ids$ = heads.map(r => N(r.id));
    if (!ids$.length) return { rows: [], more: false };
    // an intent's words, opened with its author's key; what the site's publishing added (a line for each name) is left out
    const words = async r => String(r.body || '');
    const split = text => { const at$ = text.indexOf('\n\n'), head = at$ < 0 ? text : text.slice(0, at$), body = at$ < 0 ? '' : text.slice(at$ + 2).replace(/\n@\d+\s*$/, '');      // the last line may name the language the site read it in
      return { title: head.split('\n')[0].replace(/\u2060/g, ''), body: body.replace(/\u2060/g, '').trim() }; };
    const more = await q(`SELECT l.intent_out AS head, p.id, p.entity_creator AS creator, p.body, (SELECT x.value FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in = $3 AND x.entity_type = $4 AND x.entity_out IS NULL AND x.intent_out IS NULL ORDER BY x.id DESC LIMIT 1) AS n
      FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND ${OWNED('p.id', '$5')} AND p.body IS NOT NULL`, [ids$, REPLY, part, MENTION, connId]);
    const links = await mench.links(q, { intent_in: ids$, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.entity_type AS type, l.value', listOrder.LEADS('l'));
    const entities = new Map((await mench.entities(q, { id: [...new Set(links.map(l => N(l.entity_in)))] }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator`)).map(u => [N(u.id), u]));
    const fieldKey = new Map([...at.field].map(([k, id]) => [id, k])), kindOf = new Map([...at.kind].map(([k, id]) => [id, k]));
    const held = new Set([...(await mench.interactions(q, { id: mine }, 'DISTINCT entity_domain AS domain')).map(r => N(r.domain)), ...holders.map(N).filter(Boolean)]);
    // what the objects it names are called: their own title fields, opened
    const far = [...entities.values()].filter(u => /^S[0-9a-f]{14}$/.test(u.handle)).map(u => N(u.id)), titles = new Map(), titleFields = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => at.field.get(k));
    if (far.length) for (const l of await mench.links(q, { entity_out: far, entity_in: titleFields, entity_creator: mine, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.value', 'l.id DESC')) {
      const rank = titleFields.indexOf(N(l.entity_in)), had = titles.get(N(l.entity_out));
      if (had && had.rank <= rank) continue;
      if (l.value) titles.set(N(l.entity_out), { rank, text: l.value });
    }
    const rows = [], order = M.keysOf(born);
    for (const r of heads) {
      const id = N(r.id), first = split(await words(r)), bodies = [first.body], values = [], chosen = [], tied = [], under = [];
      if (M.KINDS[born].thread) {      // a thread: every message after the first, in the order they were sent
        const later = (await threadRows(q, mine, id, connId)).filter(x => x.id !== id).slice(0, 400), got$ = new Map((later.length ? await mench.intents(q, { id: later.map(x => x.id), body: mench.SOME }, 'id, entity_creator AS creator, body') : []).map(x => [N(x.id), x]));
        for (const x of later) if (got$.has(x.id)) bodies.push(split(await words(got$.get(x.id))).body);
      } else
      for (const m of more.filter(x => N(x.head) === id).sort((a, b) => N(a.n) - N(b.n))) bodies.push(split(await words(m)).body);
      for (const l of links.filter(x => N(x.intent_in) === id)) {
        const a = N(l.entity_in), u = entities.get(a);
        if (!u || kindOf.has(a) || a === print || a === connId || mine.includes(a)) continue;      // its identity, its print and its limit are the import's own
        if (held.has(a) || N(l.type) !== MENTION) { if (held.has(a) && !under.some(x => x.handle === u.handle)) under.push({ handle: u.handle, name: u.name || u.handle, cover: u.cover }); continue; }
        if (fieldKey.has(a)) {
          let text = String(l.value ?? '');
          if (text) values.push({ key: fieldKey.get(a), handle: u.handle, name: u.name || u.handle, cover: u.cover, value: text.replace(/\u2060/g, '') });
        } else if (/^S[0-9a-f]{14}$/.test(u.handle)) tied.push({ handle: u.handle, name: u.name || '', cover: u.cover, title: (titles.get(a) || {}).text || '' });
        else chosen.push({ handle: u.handle, name: u.name || u.handle, cover: u.cover });
      }
      values.sort((x, y) => (order.indexOf(x.key) < 0 ? 999 : order.indexOf(x.key)) - (order.indexOf(y.key) < 0 ? 999 : order.indexOf(y.key)));
      const text = bodies.filter(Boolean).join('\n\n');
      rows.push({ handle: '', intent: r.hashtag, title: first.title, sub: text.replace(/\s+/g, ' ').slice(0, 140), text, values: values.map(v => ({ handle: v.handle, name: v.name, cover: v.cover, value: v.value })),
        chosen: [...new Map(chosen.map(o => [o.handle, o])).values()], tied: [...new Map(tied.map(o => [o.handle, o])).values()], under });
    }
    return { rows, more: got.length > ROWS.texts };
  }

  // The options of the update schedule, as Mench names them: [{ id, born, handle, name, cover, every: milliseconds }]. Each stands for so many hours, the number of its link (HOURS)
  async function schedules() {
    const at = await ids(), field = at.choice.get('UpdateSchedule');
    if (!field) return { field: 0, options: [] };
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: field, entity_type: INCLUDE, alone: true }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, lower(substr(split_part((SELECT bc.value FROM mench.interactions bc WHERE bc.id = u.id), E'\n', 1), 2)) AS born`, listOrder.UNDER('l'));
    return { field, options: rows.filter(r => HOURS.of(r.born)).map(r => ({ id: N(r.id), born: r.born, handle: r.handle, name: r.name || r.handle, cover: r.cover, every: (HOURS.of(r.born) || 0) * 36e5 })) };
  }
  // Which option each connection is placed under, and by whom: [{ conn, option, by }].
  async function scheduled(connIds = null) {
    const s = await schedules();
    if (!s.options.length) return [];
    return (await q(`SELECT l.id, l.entity_in AS option, l.entity_out AS conn, l.entity_creator AS by FROM mench.active_links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND ${LIVE('l')}${connIds ? ' AND l.entity_out = ANY($3::bigint[])' : ''} ORDER BY l.id`,
      connIds ? [s.options.map(o => o.id), INCLUDE, connIds] : [s.options.map(o => o.id), INCLUDE])).map(r => ({ link: N(r.id), conn: N(r.conn), by: N(r.by), option: s.options.find(o => o.id === N(r.option)) }));
  }
  // Set a connection's schedule: what it was placed under before is taken back, and it is placed under the new option, as its member.
  async function setSchedule(site, by, connId, optionId) {
    const s = await schedules(), option = optionId ? s.options.find(o => o.id === optionId) : null, had = await scheduled([connId]);
    if (had.length === 1 && option && had[0].option.id === option.id) return option;
    await write(async run => { await addMany(run, site, by, [...had.map(h => gone(h.link)), ...(option ? [link(option.id, connId)] : [])]); });
    return option;
  }

  // The second of the newest message a connection holds in any of its threads; 0 when it holds none.
  async function newest(connId) {
    const at = await ids(), f = at.ready && at.field.get('MessageAt'); if (!f) return 0;
    const [r] = await q(`SELECT greatest((SELECT max(l.num) FROM mench.active_links l WHERE l.entity_type = $3 AND ${listOrder.WHEN('l')} AND l.entity_creator = $1),
      (SELECT max(split_part(m.value, '.', 1)::bigint) FROM mench.active_links m WHERE m.entity_in = $2 AND m.entity_type = $4 AND m.entity_creator = $1 AND m.value ~ '^[0-9]{10}[.]')) AS n`, [N(connId), f, REPLY, MENTION]);
    return N(r && r.n) || 0;
  }
  return { idsHeld, calledBy, fieldsHeld, optionsHeld, valuesHeld, chosen, customMap, customCounts, customIds, customEntities, heldOf, placesOf, objOf, remapCustom, ids, open, kind, known, has, totals, unplaced, browse, markGone, schedules, scheduled, setSchedule, weigh, fits, holds, bornOf, opens, keepers, pmsIdOf, valuesOf, threadRows, retag, doneOn, messagesOf, newest, Stop, wentBack: () => wentBack.turn(),
    attach, onInbound: fn => { heardBy = typeof fn === 'function' ? fn : null; }, onFiles: fn => { filesBy = typeof fn === 'function' ? fn : null; }, onNews: fn => { newsBy = typeof fn === 'function' ? fn : null; } };
};
module.exports.weigh = weigh;
module.exports.say = say;
module.exports.sameName = sameName;
module.exports.realEmail = realEmail;
module.exports.realPhone = realPhone;
module.exports.names = names;
module.exports.inert = inert;
module.exports.cut = cut;
Object.defineProperty(module.exports, 'PART', { get: () => KEEPS.part });
module.exports.tiesDue = tiesDue;
module.exports.addMany = addMany;
module.exports.cameBy = cameBy;
