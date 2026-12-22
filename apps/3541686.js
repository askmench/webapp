// App 3541686 on mench.com: Messages (@Messages), as it was named on 15 December 2026. Until then this file was inbox.js.
// The inbox (Shervin, 9 December 2026): every conversation a connection brought in, read in Messages.
//
// A conversation with a guest, an email thread and a guest's review are each a thread of posts on the ledger
// (apps/3900164.pmsimport.js): the first post starts it and stands for the whole, every later one answers the one before, and each is
// written in the name of whoever sent it. This file reads them back for a member, and is where a person says one is done.
// Nothing here has a table of its own.
//
//   whose             a thread is read by the member who made its connection, and by the members of the company that
//                     connection imports for (apps/3900164.js, readable): the same rule as everything else a connection brings in
//   its source        the connection its posts are limited to. Messages filters by it: two Guesty accounts and a mailbox
//                     are three sources
//   newest first      by the link that keeps a thread's latest (@PMSLastMessageAt, written by its connection): the second
//                     its newest message was sent. A thread that gets a new message goes to the top
//   pending or done   a thread is pending until its first post references @PMSConversationDone, and pending again when that
//                     reference is taken away. Only a person signed in on the site sets it or takes it away: this file
//                     refuses an API key, nothing that runs by itself calls it, and no AI is given a way to
//   read, priority,   (Shervin, 14 December 2026, 5:40 pm) links on a thread's first post, of hidden types, each written by a
//   star, snooze,     person who reads its connection, the newest of each kind standing: @ConversationRead (the second it was
//   assigned          read, or 0: unread; a newer message, or a snooze that ran out, makes it unread again), @ConversationPriority
//                     (1 or 0), @ConversationSnoozed (the moment it comes back, or nothing: a snoozed thread counts as done until
//                     then, and is pending again after), @ConversationAssigned (from a team user Genie is on for, or from whoever
//                     took the assignment away), and @ConversationStarred, each member's own (from them, 1 or 0)
//   summaries and     what a member's own AI app made of a thread, kept as a post limited as the thread is, tied to it by a link
//   translations      @ConversationAside from that post to the thread (its value: summary:<the newest message it read>, or
//                     translation:<language code>:<the messages it holds, in order>)
//   what is trusted   a post counts as a connection's own only where that connection wrote the line that names its kind
//                     (for a first post) or its message (for a later one). A post somebody else wrote to look like one,
//                     or an answer a stranger tacked on, is not read
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({ SummarizeAGuestConversation: { needs: 'messages', may: 'language, title, app', both: true }, ShowAMessageOfAConversation: { needs: 'words', may: 'time, from them, a note, to them, who' }, TranslateAGuestConversation: { needs: 'language', holds: ['"messages"', '"n"', '"text"'] } });      // what a model is told, as the ledger has it
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const M = require('./3900164.pmsmodel');
const lang = require('../lang');                    // which language a text is in, told here with no service asked
const N = Number;
const MENTION = 31835, ONLY = 27984;
const WAYS = { '←': 'in', '→': 'out', '•': 'note' };

// A post of a thread as it was written, taken apart: the line in brackets that opens its words says which way it went and
// what its service said of it (when, who, how); the rest is what was said. `title` is the first line of the post.
function read(text) {
  const t = String(text || '').replace(/⁠/g, ''), cut = t.indexOf('\n\n'), head = cut < 0 ? t : t.slice(0, cut);
  let body = cut < 0 ? '' : t.slice(cut + 2).replace(/\n@\d+\s*$/, '').trim();      // the last line may name the language the site read it in
  const m = /^\[([^\]\n]*)\]\n?/.exec(body), said = m ? m[1].trim() : '', way = WAYS[said[0]] || '', parts = (way ? said.slice(1) : said).split(' · ').map(x => x.trim()).filter(Boolean);
  if (m) body = body.slice(m[0].length);
  const timed = parts.length && /^\d{4}-\d\d-\d\d/.test(parts[0]);
  return { title: head.split('\n')[0].trim(), way: way || 'out', who: parts[timed ? 1 : 0] || '', via: parts.slice(timed ? 2 : 1).join(' · '), words: body.trim() };
}

module.exports = ({ q, pool, pub, engine, pms, genie = null, idsOf = null, team = null, aside = null, admins = new Set(), moved = () => {}, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  const threadKinds = Object.keys(M.KINDS).filter(k => M.KINDS[k].thread);
  // the kinds of thread a property management system brings in about a listing (guest conversations, reviews): only those
  // about a property Genie is on for are listed, and the rest are left out altogether (Shervin, 14 December 2026, 10:53 am)
  const aboutListing = new Set(threadKinds.filter(k => M.KINDS[k].rel && M.KINDS[k].rel.Listings));
  // the words of a post
  const open = async p => String(p.body || '');

  // The kinds of link that mark a thread, by the handles they were born with (registry.js)
  const MARK_HANDLES = ['ConversationRead', 'ConversationPriority', 'ConversationStarred', 'ConversationSnoozed', 'ConversationAssigned', 'ConversationAside', 'ConversationSummary', 'translation', 'PrimaryLanguage'];
  let markKept = null;
  async function markIds() {
    if (markKept && now() - markKept.at < 600000 && markKept.ready) return markKept;
    const got = idsOf ? await idsOf(q, MARK_HANDLES).catch(() => ({})) : {}, k = { at: now() };
    for (const h of MARK_HANDLES) k[h] = N(got[h.toLowerCase()]) || 0;
    k.ready = !!(k.ConversationRead && k.ConversationPriority && k.ConversationStarred && k.ConversationSnoozed && k.ConversationAssigned);
    markKept = k; return k;
  }
  // who may mark a thread: whoever made its connection, the members of the projects it is shared with, the administrators, and the member reading
  async function writersOf(me, sources) {
    const ws = [...new Set(sources.flatMap(s => (s.workspaces || []).map(N)))];
    const placed = ws.length ? (await q(`SELECT DISTINCT user_out FROM mench.links WHERE type = 4230 AND user_in = ANY($1::bigint[]) AND value IN ('member', 'admin') AND post_in IS NULL AND post_out IS NULL`, [ws])).map(r => N(r.user_out)) : [];
    return [...new Set([me.id, ...[...admins].map(N), ...sources.map(s => N(s.creator)).filter(Boolean), ...ws, ...placed])];
  }
  // each thread's marks, read from the links on its first post: read, priority, starred, snoozed until, assigned to
  async function marksOf(me, sources, rows) {
    const k = await markIds();
    for (const r of rows) Object.assign(r, { readAt: 0, priority: false, starred: false, snoozeUntil: 0, assigned: 0 });
    if (!k.ready || !rows.length) { for (const r of rows) { r.read = false; r.snoozed = false; } return; }
    const posts = rows.map(r => r.post), by = new Map(rows.map(r => [r.post, r])), who = await writersOf(me, sources);
    for (const l of await q(`SELECT DISTINCT ON (l.post_in, l.type) l.post_in, l.type, l.user_in, l.value FROM mench.links l
        WHERE l.post_in = ANY($1::bigint[]) AND l.type = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator = ANY($3::bigint[]) ORDER BY l.post_in, l.type, l.id DESC`,
      [posts, [k.ConversationRead, k.ConversationPriority, k.ConversationSnoozed, k.ConversationAssigned], who])) {
      const r = by.get(N(l.post_in)), t = N(l.type), v = String(l.value || '');
      if (!r) continue;
      if (t === k.ConversationRead) r.readAt = N(v) || 0;
      else if (t === k.ConversationPriority) r.priority = v === '1';
      else if (t === k.ConversationSnoozed) r.snoozeUntil = Date.parse(v) || 0;
      else if (t === k.ConversationAssigned) r.assigned = v === 'assigned' ? N(l.user_in) : 0;
    }
    for (const l of await q(`SELECT DISTINCT ON (l.post_in) l.post_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.creator = $3 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.post_in, l.id DESC`, [posts, k.ConversationStarred, me.id])) {
      const r = by.get(N(l.post_in)); if (r) r.starred = String(l.value) === '1';
    }
    const t = now();
    // a conversation its app no longer has (22 December 2026, apps/3900164.pmsimport.js markGone): marked by its connection. It waits for nobody
    const goneType = N(((await engine.ids()).field || new Map()).get('DeletedAt'));
    if (goneType) for (const l of await q(`SELECT l.post_in, l.value FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out = l.post_in AND l.user_out IS NULL AND l.creator = ANY($3::bigint[]) ORDER BY l.id`, [posts, goneType, [...new Set(sources.flatMap(s => [s.id, ...(s.kin || [])]))]])) { const r = by.get(N(l.post_in)); if (r) r.gone = String(l.value || '').slice(0, 10) || '-'; }
    for (const r of rows) {
      r.snoozed = !r.done && r.snoozeUntil > t;
      const back = !r.snoozed && r.snoozeUntil && r.snoozeUntil <= t ? Math.floor(r.snoozeUntil / 1000) : 0;      // a snooze that ran out brings it back unread
      r.read = r.readAt > 0 && r.readAt >= Math.max(r.last || 0, back);
    }
  }
  const stateOf = r => r.done || r.gone ? 'done' : r.snoozed ? 'snoozed' : 'pending', waits = r => stateOf(r) === 'pending';      // (one its app no longer has can be answered by nobody: it stands with the done ones)
  // the team users a thread can be given to: those Genie is on for that its connection brought in
  async function teamOf(me, source, wait) {
    if (!team) return null;
    const all = await team(me, wait).catch(() => null);
    return all ? all.filter(t => t.genie && (!source || t.via.includes(source.handle))) : null;
  }

  /* The last word of a conversation (Shervin, 22 December 2026, 1:18 pm: "Change the number beside Messages. Guests waiting
     for a reply, instead of about 10,000 open conversations"). A PMS writes notes of its own into a conversation (a booking
     changed, a message was scheduled), and for about one conversation in four such a note is the newest post. Who waits,
     and which message an answer is about, go by what somebody said: the newest post that is no note. Read for what moved in
     the last 30 days, once for each newest post, since what came before a post never changes.
     A guest waits for a reply where they had the last word within the last 7 days and nobody closed the conversation. */
  const WORD = { days: 30, owed: 7, back: 60 }, wordKept = new Map();      // a thread's newest post → { post, way, at }: the newest that somebody said, which way it went and when
  const waysOf = async ids => new Map((ids.length ? await q(`SELECT id, left(body, 6000) AS body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [ids]) : []).map(p => [N(p.id), read(p.body).way]));
  async function lastWords(sources, rows) {
    const t = now() / 1000, byId = new Map(sources.map(s => [s.id, s])), near = rows.filter(r => r.last >= t - WORD.days * 86400);
    if (wordKept.size > 20000) wordKept.clear();
    const ask = near.filter(r => !wordKept.has(r.tail)), noted = [];
    for (let i = 0; i < ask.length; i += 500) {
      const part = ask.slice(i, i + 500), way = await waysOf(part.map(r => r.tail));
      for (const r of part) if (way.get(r.tail) === 'note') noted.push(r); else wordKept.set(r.tail, { post: r.tail, way: way.get(r.tail) || 'out', at: r.last });
    }
    for (let i = 0; i < noted.length; i += 8) await Promise.all(noted.slice(i, i + 8).map(async r => {
      const s = byId.get(r.source), all = (await engine.threadRows(q, [s.id, ...s.kin], r.post, s.id)).filter(x => x.blind).sort((a, b) => b.at - a.at || b.depth - a.depth || b.id - a.id).slice(0, WORD.back);
      const way = await waysOf(all.map(x => x.id)), said = all.find(x => way.has(x.id) && way.get(x.id) !== 'note');
      wordKept.set(r.tail, said ? { post: said.id, way: way.get(said.id), at: said.at } : { post: r.tail, way: 'note', at: r.last });
    }));
    for (const r of rows) {
      const w = r.last >= t - WORD.days * 86400 ? wordKept.get(r.tail) : null;
      Object.assign(r, { said: w ? w.post : r.tail, way: w ? w.way : '', saidAt: w ? w.at : r.last });
      r.owed = waits(r) && r.way === 'in' && r.kind !== 'GuestReviews' && r.saidAt >= t - WORD.owed * 86400;
    }
  }

  // Every thread a member reads, newest first: [{ post, source, kind, last, tail, done }], and how many each source still
  // holds in the one-post form of before threads (`old`). Read from the links alone, nothing opened; kept five seconds for
  // a member, since a page of the inbox, its counts and a thread opened from it each ask for it.
  const kept = new Map(), building = new Map();
  async function index(me) {
    const had = kept.get(me.id);
    if (had && now() - had.at < 5000) return had;
    if (building.has(me.id)) return building.get(me.id);      // asked for by several requests at once (a page of the inbox, a thread opened beside it): built once for them all
    const work = build(me).finally(() => building.delete(me.id));
    building.set(me.id, work);
    return work;
  }
  async function build(me) {
    const at = await engine.ids(), sources = await pms.readable(me), out = { at: now(), sources, rows: [], old: new Map(), ready: !!(at.ready && at.done) };
    if (!out.ready || !sources.length) { kept.set(me.id, out); return out; }
    const conns = sources.map(s => s.id), trusted = [...new Set(sources.flatMap(s => [s.id, ...s.kin]))], kinds = threadKinds.map(k => at.kind.get(k)).filter(Boolean), kindOf = new Map(threadKinds.map(k => [at.kind.get(k), k]));
    const rows = await q(`SELECT l.post_in AS post, l.user_in AS kind,
        (SELECT o.user_in FROM mench.links o WHERE o.post_in = l.post_in AND o.type = $3 AND o.user_in = ANY($4::bigint[]) AND o.user_out IS NULL AND o.post_out IS NULL ORDER BY o.id DESC LIMIT 1) AS source,
        (SELECT a.num || ':' || coalesce(a.post_in, 0) FROM mench.links a WHERE a.post_out = l.post_in AND a.type = $6 AND a.user_in = ANY($5::bigint[]) AND a.user_out IS NULL ORDER BY a.id DESC LIMIT 1) AS act,
        EXISTS (SELECT 1 FROM mench.links d WHERE d.post_in = l.post_in AND d.user_in = $7 AND d.type = $2 AND d.user_out IS NULL AND d.post_out IS NULL) AS done
      FROM mench.links l
      WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.value IS NOT NULL AND l.creator = ANY($5::bigint[])
        AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = l.post_in AND x.user_in = $8 AND x.type = $2 AND x.user_out IS NULL AND x.post_out IS NULL)`,
      [kinds, MENTION, ONLY, conns, trusted, at.field.get('LastMessageAt') || 0, at.done, at.field.get('PartNumber') || 0]);
    const old = [];
    for (const r of rows) {
      const source = N(r.source); if (!source) continue;                              // limited to a connection this member does not read
      if (!r.act) { old.push({ post: N(r.post), source, kind: kindOf.get(N(r.kind)) || '' }); continue; }   // one post for the whole conversation, as it was brought in before threads: it becomes a thread at its connection's next update
      const [last, tail] = String(r.act).split(':').map(N);
      out.rows.push({ post: N(r.post), source, kind: kindOf.get(N(r.kind)) || '', last, tail: tail || N(r.post), done: !!r.done });
    }
    out.rows.sort((a, b) => b.last - a.last || b.post - a.post);
    // the property each thread is about, then only what Genie is on for (see aboutListing)
    if (out.rows.length || old.length) {
      const LISTING = M.KINDS.Listings.one, all = [...out.rows, ...old], byPost = new Map(all.map(r => [r.post, r]));
      for (const l of await q(`SELECT l.post_in AS post, l.user_in AS u FROM mench.links l JOIN mench.users u ON u.id = l.user_in
          WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_out IS NULL AND l.post_out IS NULL AND l.value IS NULL AND u.name = $3 AND u.handle ~ '^S[0-9a-f]{14}$' ORDER BY l.id`, [all.map(r => r.post), MENTION, LISTING])) {
        const r = byPost.get(N(l.post)); if (r && !r.listing) r.listing = N(l.u);
      }
    }
    if (genie) {
      const on = await genie(me), keep = r => !aboutListing.has(r.kind) || (!!on && !!r.listing && on.has(r.listing));
      if (!on) out.waiting = true;                                                      // which properties Genie is on for is still being read: none of theirs is listed meanwhile
      out.rows = out.rows.filter(keep);
      for (let i = old.length - 1; i >= 0; i--) if (!keep(old[i])) old.splice(i, 1);
    }
    for (const r of old) out.old.set(r.source, (out.old.get(r.source) || 0) + 1);
    await marksOf(me, sources, out.rows);
    await lastWords(sources, out.rows);
    // the property each thread is about (Shervin, 14 December 2026, 3:27 am: messages filtered and grouped "even by property"):
    // the listing its first post names, read from the links alone, with its title as the connection that holds it wrote it
    out.listings = new Map(); out.kinds = new Map();
    if (out.rows.length) {
      const LISTING = M.KINDS.Listings.one;
      const ids = [...new Set(out.rows.map(r => r.listing).filter(Boolean))];
      if (ids.length) {
        const titles = await named(at, ids, trusted);
        for (const u of await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [ids])) out.listings.set(N(u.id), { handle: u.handle, name: (titles.get(N(u.id)) || {}).text || LISTING });
      }
      for (const u of await q(`SELECT id, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [kinds])) out.kinds.set(kindOf.get(N(u.id)), u.name);
    }
    if (kept.size > 500) kept.clear();
    kept.set(me.id, out);
    return out;
  }
  const forget = me => { if (me) kept.delete(me.id); else kept.clear(); };
  const sourceSaid = s => ({ handle: s.handle, name: s.name, cover: s.cover || '', app: s.app ? s.app.name : '', own: !!s.own, lines: (s.app && s.app.lines) || undefined });      // (lines: a messaging connection, whose threads are answered from here)

  // A page of the inbox. `source`: a connection's handle, or nothing for all of them; `state`: 'waiting' (someone waits for a reply), 'done', 'all' or pending;
  // `before`: where the page above ended ("last.post", or "@n", the n-th of a grouped list). Fifty at a time, each with its
  // title, its newest message as it reads, and the property it is about.
  // Filters and groups (Shervin, 14 December 2026, 3:27 am: "filter those messages based on date, status, etc., and even
  // property or connection ... grouped in different ways"):
  //   from, to   days in the reader's own clock (YYYY-MM-DD; `tz`, their getTimezoneOffset in minutes), by a thread's newest message
  //   kind       the kind of thread a connection brought in (Conversations, GuestReviews, PMSEmails...)
  //   listing    the handle of the property a thread is about, or 'none' for those about none
  //   group      'date', 'source', 'listing', 'kind' or 'state': the threads come group by group, each group in the order of
  //              its newest message, and `groups` says every group's name and count, not only this page's
  //   ids        every matching thread's hashtag (at most 5,000), for selecting them all: no page, nothing opened
  // `listings` and `kinds` count what each choice would show with the other filters as they are.
  const DAY = 86400000, GROUPS = new Set(['date', 'source', 'listing', 'kind', 'state']);
  const dayStart = (ymd, tz) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(ymd || '')); return m ? Date.UTC(N(m[1]), N(m[2]) - 1, N(m[3])) + tz * 60000 : null; };
  // which date group a thread's newest message falls in, in the reader's clock: today, yesterday, the last 7 or 30 days, then its month
  function dateKey(last, tz, nowMs) {
    const local = nowMs - tz * 60000, today = Date.UTC(new Date(local).getUTCFullYear(), new Date(local).getUTCMonth(), new Date(local).getUTCDate()) + tz * 60000, t = last * 1000;
    if (t >= today) return 'today';
    if (t >= today - DAY) return 'yesterday';
    if (t >= today - 6 * DAY) return 'week';
    if (t >= today - 29 * DAY) return 'month';
    const d = new Date(t - tz * 60000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }
  //   mark       'unread', 'priority', 'starred' or 'assigned': only those (Shervin, 14 December 2026, 5:40 pm); `marks` counts each
  //   assignee   the handle of the team user they are given to
  // A snoozed thread is listed with the done ones, and under Snoozed (state 'snoozed'), until its time comes.
  const MARKS = new Set(['unread', 'priority', 'starred', 'assigned']);
  async function list(site, me, { source = '', state = '', before = '', from = '', to = '', kind = '', listing = '', group = '', tz = 0, ids = false, mark = '', assignee = '' } = {}) {
    if (!me) return null;
    const ix = await index(me), PER = 50, want = String(source || '').replace(/^@/, '').toLowerCase(), one = want ? ix.sources.find(s => s.handle.toLowerCase() === want) : null;
    const st = ['waiting', 'done', 'all', 'snoozed'].includes(state) ? state : 'pending', off = Math.max(-840, Math.min(840, Math.round(N(tz) || 0)));
    const mk = MARKS.has(mark) ? mark : '';
    const byId = new Map(ix.sources.map(s => [s.id, s]));
    const counts = new Map(ix.sources.map(s => [s.id, { pending: 0, done: 0 }]));
    for (const r of ix.rows) counts.get(r.source)[waits(r) ? 'pending' : 'done']++;
    // who each thread is given to: the team users its connections brought in, by name
    const given = ix.rows.some(r => r.assigned) || assignee ? await teamOf(me, null, 3000) : null, teamName = new Map((given || []).map(t => [N(t.id), t]));
    const wantWho = String(assignee || '').replace(/^@/, '').toLowerCase(), whoOf = r => r.assigned ? teamName.get(r.assigned) || null : null;
    const sources = ix.sources.map(s => ({ ...sourceSaid(s), ...counts.get(s.id), old: ix.old.get(s.id) || 0 }));
    const lists = ix.listings || new Map(), kindNames = ix.kinds || new Map();
    if (want && !one) return { ok: true, sources, threads: [], more: '', pending: 0, done: 0, matching: 0, groups: [], listings: [], kinds: [] };
    // each filter, apart, so that a choice can be counted with the others as they are
    const lo = dayStart(from, off), hi = dayStart(to, off), wantList = String(listing || '').replace(/^@/, '').toLowerCase(), listOf = r => r.listing ? lists.get(r.listing) : null;
    const f = {
      source: r => !one || r.source === one.id,
      date: r => (lo === null || r.last * 1000 >= lo) && (hi === null || r.last * 1000 < hi + DAY),
      kind: r => !kind || r.kind === kind,
      listing: r => !wantList || (wantList === 'none' ? !listOf(r) : !!listOf(r) && listOf(r).handle.toLowerCase() === wantList),
      state: r => st === 'all' || (st === 'waiting' ? r.owed : st === 'snoozed' ? r.snoozed : st === 'done' ? !waits(r) : waits(r)),
      mark: r => !mk || (mk === 'unread' ? !r.read : mk === 'priority' ? r.priority : mk === 'starred' ? r.starred : !!r.assigned),
      assignee: r => !wantWho || (!!whoOf(r) && String(whoOf(r).handle).toLowerCase() === wantWho),
    };
    const pass = (r, but) => Object.keys(f).every(k => k === but || f[k](r));
    const total = { waits: 0, pending: 0, done: 0, snoozed: 0 }, lc = new Map(), kc = new Map(), marks = { unread: 0, priority: 0, starred: 0, assigned: 0 }, ac = new Map();
    for (const r of ix.rows) {
      if (pass(r, 'state')) { total[waits(r) ? 'pending' : 'done']++; if (r.snoozed) total.snoozed++; if (r.owed) total.waits++; }
      if (pass(r, 'mark')) { if (!r.read) marks.unread++; if (r.priority) marks.priority++; if (r.starred) marks.starred++; if (r.assigned) marks.assigned++; }
      if (pass(r, 'assignee') && whoOf(r)) { const w = whoOf(r); ac.set(w.handle, { handle: w.handle, name: w.name, count: ((ac.get(w.handle) || {}).count || 0) + 1 }); }
      if (pass(r, 'listing')) { const l = listOf(r), k = l ? l.handle : ''; lc.set(k, (lc.get(k) || 0) + 1); }
      if (pass(r, 'kind')) kc.set(r.kind, (kc.get(r.kind) || 0) + 1);
    }
    // the property and the kind chosen stay among the choices, with none, where the other filters leave nothing of them
    if (wantList && ![...lc.keys()].some(h => (h || 'none').toLowerCase() === wantList)) { const l = wantList === 'none' ? null : [...lists.values()].find(x => x.handle.toLowerCase() === wantList); if (l || wantList === 'none') lc.set(l ? l.handle : '', 0); }
    if (kind && kindNames.has(kind) && !kc.has(kind)) kc.set(kind, 0);
    let rows = ix.rows.filter(r => pass(r));
    const matching = rows.length;
    const listings = [...lc].map(([h, n]) => { const l = h ? [...lists.values()].find(x => x.handle === h) : null; return { handle: h || 'none', name: l ? l.name : '', count: n }; })
      .sort((a, b) => (a.handle === 'none') - (b.handle === 'none') || a.name.localeCompare(b.name));
    const kinds = [...kc].map(([k, n]) => ({ kind: k, name: kindNames.get(k) || k, count: n })).sort((a, b) => b.count - a.count);
    // grouped: every group in the order of its newest message, each one's threads newest first
    const g = GROUPS.has(group) ? group : '', nowMs = now();
    const keyOf = r => g === 'date' ? dateKey(r.last, off, nowMs) : g === 'source' ? byId.get(r.source).handle : g === 'listing' ? (listOf(r) ? listOf(r).handle : 'none') : g === 'kind' ? r.kind : g === 'state' ? stateOf(r) : '';
    let groups = [];
    if (g) {
      const at = new Map();
      for (const r of rows) { const k = keyOf(r), x = at.get(k); if (x) { x.count++; if (r.last > x.newest) x.newest = r.last; } else at.set(k, { key: k, count: 1, newest: r.last }); }
      groups = [...at.values()].sort((a, b) => b.newest - a.newest || String(a.key).localeCompare(String(b.key)));
      const rank = new Map(groups.map((x, i) => [x.key, i]));
      rows = rows.map(r => [rank.get(keyOf(r)), r]).sort((a, b) => a[0] - b[0] || b[1].last - a[1].last || b[1].post - a[1].post).map(x => x[1]);
      const name = k => g === 'source' ? (ix.sources.find(s => s.handle === k) || {}).name || k : g === 'listing' ? (k === 'none' ? '' : (listings.find(x => x.handle === k) || {}).name || '') : g === 'kind' ? kindNames.get(k) || k : '';
      groups = groups.map(x => ({ key: x.key, name: name(x.key), count: x.count, newest: new Date(x.newest * 1000).toISOString() }));
    }
    if (ids) {
      const some = rows.slice(0, 5000), tags = some.length ? await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [some.map(r => r.post)]) : [], tagOf = new Map(tags.map(p => [N(p.id), p.hashtag]));
      return { ok: true, matching, tags: some.map(r => tagOf.get(r.post)).filter(Boolean), cut: rows.length > some.length };
    }
    let start = 0;
    const at = /^@(\d{1,7})$/.exec(String(before || '')), m = /^(\d{1,12})\.(\d{1,18})$/.exec(String(before || ''));
    if (g && at) start = Math.min(rows.length, N(at[1]));
    else if (!g && m) { const l = N(m[1]), p = N(m[2]); rows = rows.filter(r => r.last < l || (r.last === l && r.post < p)); }
    const page = rows.slice(start, start + PER), postIds = [...new Set(page.flatMap(r => [r.post, r.tail]))];
    const posts = new Map((postIds.length ? await q(`SELECT id, hashtag, creator, body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [postIds]) : []).map(p => [N(p.id), p]));
    const threads = [];
    for (const r of page) {
      const head = posts.get(r.post), tail = posts.get(r.tail) || head; if (!head) continue;
      const h = read(await open(head)), t = tail === head ? h : read(await open(tail)), src = byId.get(r.source), l = listOf(r);
      const w = whoOf(r);
      threads.push({ tag: head.hashtag, source: src.handle, kind: r.kind, title: h.title, time: r.last ? new Date(r.last * 1000).toISOString() : null, done: r.done, waits: r.owed || undefined, gone: r.gone,
        read: !!r.read, priority: !!r.priority, starred: !!r.starred, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined, assigned: w ? { handle: w.handle, name: w.name } : undefined,
        listing: l ? { handle: l.handle, name: l.name } : undefined, group: g ? keyOf(r) : undefined,
        last: { way: t.way, who: t.who, via: t.via, text: t.words.replace(/\s+/g, ' ').slice(0, 160) } });
    }
    const end = page[page.length - 1], more = g ? (start + PER < rows.length ? '@' + (start + PER) : '') : rows.length > PER && end ? end.last + '.' + end.post : '';
    const assignees = [...ac.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    if (wantWho && !assignees.some(a => a.handle.toLowerCase() === wantWho)) { const t = (given || []).find(x => String(x.handle).toLowerCase() === wantWho); if (t) assignees.push({ handle: t.handle, name: t.name, count: 0 }); }
    return { ok: true, sources, threads, more, ...total, matching, group: g || undefined, groups, listings, kinds, marks, assignees, waiting: ix.waiting || undefined };
  }
  // how many people wait for a reply from this member's connections: the left menu's number for Messages (22 December 2026; until
  // then every pending conversation was counted, 10,031 of them)
  async function waiting(me) { if (!me) return null; const ix = await index(me); return ix.ready && !ix.waiting ? ix.rows.filter(r => r.owed).length : null; }      // no number while it is not known which properties Genie is on for

  // The first post of a thread this member reads, by its hashtag: its row of the index, or null.
  async function found(me, tag) {
    const [p] = await q(`SELECT id, hashtag, creator, body FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(tag || '').replace(/^#/, '')]);
    if (!p) return null;
    const ix = await index(me), row = ix.rows.find(r => r.post === N(p.id));
    return row ? { ix, row, post: p, source: ix.sources.find(s => s.id === row.source) } : null;
  }
  // What the users a first post names are called: their own title fields, opened with the key of the connection that holds each.
  async function named(at, ids, trusted) {
    const out = new Map(), fields = ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'GuestName'].map(k => at.field.get(k)).filter(Boolean);
    if (!ids.length) return out;
    for (const l of await q(`SELECT l.user_in, l.user_out, l.creator, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = 4230 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id DESC`, [ids, fields, trusted])) {
      const rank = fields.indexOf(N(l.user_in)), had = out.get(N(l.user_out));
      if (had && had.rank <= rank) continue;
      if (l.value) out.set(N(l.user_out), { rank, text: String(l.value) });
    }
    return out;
  }
  // One thread, opened: what it is about, and its messages, oldest first, each with which way it went, who its service
  // says sent it, and whose post it is on the ledger. The newest two hundred; `before` goes further back.
  async function thread(site, me, tag, before) {
    if (!me) return null;
    const f = await found(me, tag);
    if (!f) return { missing: true };
    const at = await engine.ids(), trusted = [f.source.id, ...f.source.kin], PER = 200;
    const all = (await engine.threadRows(q, trusted, f.row.post, f.source.id)).filter(r => r.blind).sort((a, b) => a.at - b.at || a.depth - b.depth || a.id - b.id);
    const cut = /^\d{1,6}$/.test(String(before || '')) ? Math.min(all.length, N(before)) : all.length, page = all.slice(Math.max(0, cut - PER), cut);
    const posts = new Map((page.length ? await q(`SELECT id, hashtag, creator, body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [page.map(r => r.id)]) : []).map(p => [N(p.id), p]));
    const users = new Map(), who = [...new Set([...posts.values()].map(p => N(p.creator)))];
    // what the first post names: the things the thread is about (a guest, a booking, a listing), and whom its messages are for
    const refs = (await q(`SELECT l.post_in, l.user_in FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.value IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [[f.row.post, ...page.map(r => r.id)], MENTION]));
    const about = [...new Set(refs.filter(l => N(l.post_in) === f.row.post).map(l => N(l.user_in)))].filter(id => id !== at.done);
    for (const u of await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set([...who, ...about, ...refs.map(l => N(l.user_in))])]])) users.set(N(u.id), u);
    const opaque = id => { const u = users.get(id); return !!u && /^S[0-9a-f]{14}$/.test(u.handle); };
    const titles = await named(at, [...users.keys()].filter(opaque), trusted);
    const said = id => { const u = users.get(id); return u ? { handle: u.handle, name: (titles.get(id) || {}).text || u.name || u.handle, cover: u.cover, kind: opaque(id) ? u.name || '' : '' } : null; };
    const head = read(await open(f.post)), messages = [];
    for (const r of page) {
      const p = posts.get(r.id); if (!p) continue;
      const x = read(await open(p)), by = N(p.creator) === f.source.id ? null : said(N(p.creator));
      messages.push({ tag: p.hashtag, time: r.at ? new Date(r.at * 1000).toISOString() : null, way: x.way, who: x.who, via: x.via, text: x.words, by, to: refs.filter(l => N(l.post_in) === r.id && r.id !== f.row.post).map(l => said(N(l.user_in))).filter(Boolean).slice(0, 8) });
    }
    // its marks, who it can be given to, what was made of it, and the language its other side writes in
    const r = f.row, tm = await teamOf(me, f.source, 2500), given = r.assigned && tm ? tm.find(t => N(t.id) === r.assigned) : null;
    const theirs = messages.filter(m => m.way === 'in').map(m => m.text).join('\n').slice(-4000), spoken = theirs.length >= 12 ? lang.detect(theirs) : null;
    return { ok: true, tag: f.post.hashtag, title: head.title, kind: f.row.kind, source: sourceSaid(f.source), done: f.row.done, count: all.length, time: f.row.last ? new Date(f.row.last * 1000).toISOString() : null,
      about: about.filter(opaque).map(said).filter(Boolean).slice(0, 12), messages, older: cut - PER > 0 ? String(cut - PER) : '',
      read: !!r.read, priority: !!r.priority, starred: !!r.starred, gone: r.gone, snoozed: r.snoozed ? new Date(r.snoozeUntil).toISOString() : undefined,
      assigned: given ? { handle: given.handle, name: given.name } : r.assigned ? { handle: '', name: '' } : undefined,
      team: tm ? tm.map(t => ({ handle: t.handle, name: t.name, job: t.job || undefined })) : undefined,
      ...(await asidesOf(me, f, all.length ? all[all.length - 1].id : 0)), primary: await primaryOf(me), spoken: spoken || undefined };
  }
  // What was made of a thread: its newest summary (stale where newer messages came since), and the languages it was put into
  async function asidesOf(me, f, newest) {
    const k = await markIds();
    if (!k.ConversationAside) return {};
    const links = await q(`SELECT l.post_in, l.value, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time FROM mench.links l WHERE l.type = $1 AND l.post_out = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND (l.value LIKE 'summary:%' OR l.value LIKE 'translation:%') ORDER BY l.id DESC LIMIT 60`, [k.ConversationAside, f.row.post]);      // (where Genie AI's readings stand is said by links of this type too, apps/7704294.js: they are not asked for here)
    const sum = links.find(l => /^summary:/.test(String(l.value || ''))), langs = [...new Set(links.map(l => (/^translation:([a-z-]{2,8}):/.exec(String(l.value || '')) || [])[1]).filter(Boolean))];
    let summary;
    if (sum) {
      const [p] = await q(`SELECT p.hashtag, p.body, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE p.id = $1 AND p.body IS NOT NULL`, [N(sum.post_in)]);
      const [nt] = newest ? await q(`SELECT hashtag FROM mench.posts WHERE id = $1`, [newest]) : [];
      if (p) summary = { text: asideText(p.body), hashtag: p.hashtag, by: { handle: p.handle, name: p.name }, time: sum.time ? new Date(sum.time).toISOString() : null, stale: !!nt && String(sum.value).slice(8) !== nt.hashtag };
    }
    return { summary, translated: langs };
  }
  // the words of a post an AI app made of a thread: what follows its title, up to the lines that only say what it references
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
    const [l] = await q(`SELECT user_in FROM mench.links WHERE user_out = $1 AND type = ANY($2::bigint[]) AND user_in = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [me.id, [4230, 41011], [...L.ids]]);
    const x = l ? L.byId.get(N(l.user_in)) : null;
    return x ? { handle: x.handle, name: x.name, code: x.code || 'en' } : null;
  }
  // every language, and the member's own
  async function languages(me) {
    const L = await pub.languages(q);
    return { ok: true, primary: await primaryOf(me), languages: [...L.byId.values()].map(x => ({ handle: x.handle, name: x.name, code: x.code || '' })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  // A member makes a language their primary one, as their profile does: placed under it, and under no other language
  async function setPrimary(site, me, body = {}) {
    if (!me || me.viaKey) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the site first"));
    const L = await pub.languages(q), want = String(body.language || '').replace(/^@/, '').toLowerCase();
    const to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguage', "Choose a language"));
    const client = await pool.connect(), run = async (t, a) => (await client.query(t, a)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const had = await run(`SELECT id, user_in FROM mench.links WHERE user_out = $1 AND creator = $1 AND type = ANY($2::bigint[]) AND user_in = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [me.id, [4230, 41011], [...L.ids]]);
      if (!(had.length === 1 && N(had[0].user_in) === to.id)) {
        for (const l of had) await run(`SELECT mench.append($1, $2, 44395, p_voids => $3)`, [site.id, me.id, N(l.id)]);
        await run(`SELECT mench.append($1, $2, 4230, p_user_in => $3, p_user_out => $4)`, [site.id, me.id, to.id, me.id]);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    log('[inbox] member ' + me.id + ' made ' + to.name + ' their primary language');
    return { ok: true, primary: { handle: to.handle, name: to.name, code: to.code || 'en' } };
  }

  // A thread's messages as an AI app is given them, oldest first: who wrote each, which way it went, when, and what it said
  async function wordsOf(f, most) {
    const all = (await engine.threadRows(q, [f.source.id, ...f.source.kin], f.row.post, f.source.id)).filter(r => r.blind).sort((a, b) => a.at - b.at || a.depth - b.depth || a.id - b.id).slice(-most);
    const posts = new Map((all.length ? await q(`SELECT id, hashtag, body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [all.map(r => r.id)]) : []).map(p => [N(p.id), p]));
    const out = [];
    for (const r of all) { const p = posts.get(r.id); if (!p) continue; const x = read(await open(p)); out.push({ tag: p.hashtag, way: x.way, who: x.who, time: r.at ? new Date(r.at * 1000).toISOString() : '', text: x.words }); }
    return out;
  }
  // the lines that limit a thread to its readers: what limits its first post
  async function limitsOf(f) {
    return (await q(`SELECT u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.type = $2 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [f.row.post, ONLY])).map(r => ';@' + r.handle);
  }
  const handlesOf = async ids => new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [ids.filter(Boolean)])).map(u => [N(u.id), u.handle]));
  const asideLink = async (site, me, from, to, value) => {
    const k = await markIds();
    await q(`SELECT mench.append($1, $2, $3, p_post_in => $4, p_post_out => $5, p_value => $6)`, [site.id, me.id, k.ConversationAside, from, to, value]);
  };
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the site does that")); };

  // A summary of a thread, made by the member's own AI app at their press, in their primary language (or English)
  async function summarize(site, me, body = {}) {
    person(me);
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here"));
    const k = await markIds();
    if (!aside || !k.ConversationAside || !k.ConversationSummary) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const words = await wordsOf(f, 200);
    if (!words.length) throw new Say(Sx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet."));
    const tongue = (await primaryOf(me)) || { name: 'English', code: 'en' }, head = read(await open(f.post));
    const messages = words.map(m => skill('ShowAMessageOfAConversation', { time: m.time.slice(0, 16).replace('T', ' '), 'from them': m.way === 'in', 'a note': m.way === 'note', 'to them': m.way !== 'in' && m.way !== 'note', who: m.who, words: m.text.slice(0, 3000) })).join('\n\n').slice(-50000);
    const h = await handlesOf([k.ConversationSummary]);
    const made = await aside(site, me, { title: Sx('SaySummaryOf8b7w', "Summary of {}", head.title), ...skill.both('SummarizeAGuestConversation', { language: tongue.name, title: head.title, app: f.source.name, messages }), refs: [h.get(k.ConversationSummary)], limits: await limitsOf(f), language: tongue.code || 'en' });
    await asideLink(site, me, made.id, f.row.post, 'summary:' + words[words.length - 1].tag);
    log('[inbox] member ' + me.id + ' had a conversation summarized as #' + made.hashtag);
    return { ok: true, summary: { text: made.text, hashtag: made.hashtag, by: made.by, time: new Date(now()).toISOString(), stale: false } };
  }
  // The translations of a thread's messages into one language that were made already: message hashtag → words
  async function translationOf(me, body = {}) {
    if (!me) return null;
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) return { ok: false, error: Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here") };
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase(), to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) return { ok: false, error: Sx('SayChooseALanguage', "Choose a language") };
    return { ok: true, to: { handle: to.handle, name: to.name, code: to.code || '' }, messages: Object.fromEntries(await translated(f, to.code || to.handle)) };
  }
  async function translated(f, code) {
    const k = await markIds(), out = new Map();
    if (!k.ConversationAside) return out;
    const links = await q(`SELECT l.post_in, l.value FROM mench.links l WHERE l.type = $1 AND l.post_out = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND l.value LIKE $3 ORDER BY l.id`, [k.ConversationAside, f.row.post, 'translation:' + code + ':%']);
    if (!links.length) return out;
    const posts = new Map((await q(`SELECT id, body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [links.map(l => N(l.post_in))])).map(p => [N(p.id), p.body]));
    for (const l of links) {
      const tags = String(l.value).split(':').slice(2).join(':').split(',').filter(Boolean), blocks = asideText(posts.get(N(l.post_in)) || '').split(/\n———\n/);
      tags.forEach((t, i) => { if (blocks[i] !== undefined && blocks[i].trim()) out.set(t, blocks[i].trim()); });
    }
    return out;
  }
  // A thread's latest messages put into a language by the member's own AI app: only the ones not put into it before
  async function translate(site, me, body = {}) {
    person(me);
    const f = await found(me, String(body.thread || '').replace(/^#/, ''));
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here"));
    const k = await markIds();
    if (!aside || !k.ConversationAside || !k.translation) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const L = await pub.languages(q), want = String(body.to || '').replace(/^@/, '').toLowerCase(), to = [...L.byId.values()].find(x => x.handle.toLowerCase() === want || x.code === want);
    if (!to) throw new Say(Sx('SayChooseALanguageToTranslateInto', "Choose a language to translate into"));
    const code = to.code || to.handle, had = await translated(f, code), words = (await wordsOf(f, 60)).filter(m => m.text.trim());
    let left = words.filter(m => !had.has(m.tag)), size = 0;
    left = left.reverse().filter(m => (size += Math.min(m.text.length, 3000)) <= 30000).reverse();      // the newest first, as much as one question holds
    if (left.length) {
      const asked = left.map((m, i) => ({ n: i + 1, text: m.text.slice(0, 3000) })), kept = [];
      const system = skill('TranslateAGuestConversation', { language: to.name });
      const reshape = said => {
        let j = null; try { j = JSON.parse(said.slice(said.indexOf('{'), said.lastIndexOf('}') + 1)); } catch (e) { return ''; }
        const got = new Map((Array.isArray(j && j.messages) ? j.messages : []).map(x => [N(x.n), String(x.text || '').replace(/\r/g, '').replace(/\n———\n/g, '\n').trim()]));
        for (const a of asked) if (got.get(a.n)) kept.push([left[a.n - 1].tag, got.get(a.n)]);
        return kept.map(x => x[1]).join('\n———\n');
      };
      const h = await handlesOf([k.translation, to.id]), head = read(await open(f.post));
      const made = await aside(site, me, { title: Sx('SayTranslationOf1tq8', "{} translation of {}", to.name, head.title), system, text: JSON.stringify({ messages: asked }), refs: [h.get(k.translation)], limits: await limitsOf(f), language: to.code || 'en', reshape });
      await asideLink(site, me, made.id, f.row.post, 'translation:' + code + ':' + kept.map(x => x[0]).join(','));
      for (const [t, w] of kept) had.set(t, w);
      log('[inbox] member ' + me.id + ' had ' + kept.length + ' messages of a conversation translated into ' + to.name + ' as #' + made.hashtag);
    }
    return { ok: true, to: { handle: to.handle, name: to.name, code: to.code || '' }, messages: Object.fromEntries(had), made: left.length };
  }

  // A person marks threads: read or unread, priority or not, starred or not (their own), snoozed until a time (it counts
  // as done until then: a done thread is made pending first, so that it comes back), or given to a team user Genie is on
  // for of its connection, or to no one. Refused through an API key, as done is. { threads, do, hours | until, to }
  const DOES = new Set(['read', 'unread', 'priority', 'unpriority', 'star', 'unstar', 'snooze', 'unsnooze', 'assign', 'unassign']);
  async function act(site, me, body = {}) {
    person(me);
    const what = String(body.do || '');
    if (!DOES.has(what)) throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this app does"));
    const k = await markIds();
    if (!k.ready) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const tags = [...new Set((Array.isArray(body.threads) ? body.threads : [body.thread]).map(t => String(t || '').replace(/^#/, '')).filter(t => /^[A-Za-z0-9]{1,55}$/.test(t)))].slice(0, 100);
    if (!tags.length) throw new Say(Sx('SayChooseAConversation', "Choose a conversation"));
    let until = 0;
    if (what === 'snooze') {
      const at = body.until ? Date.parse(body.until) : NaN, hours = N(body.hours);
      until = Number.isFinite(at) ? at : hours > 0 ? now() + hours * 3600000 : 0;
      if (!until || until < now() + 60000) throw new Say(Sx('SayChooseWhenItComesBackATimeStillToCome8n52', "Choose when it comes back: a time still to come"));
      if (until > now() + 90 * 86400000) throw new Say(Sx('SayAConversationIsSnoozedFor90DaysAtMost20yf', "A conversation is snoozed for 90 days at most"));
    }
    forget(me);
    const ix = await index(me), out = { ok: true, changed: 0 };
    for (const tag of tags) {
      const f = await found(me, tag);
      if (!f) { if (tags.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here")); continue; }
      const r = f.row;
      let to = null;
      if (what === 'assign') {
        const tm = await teamOf(me, f.source, 15000);
        if (!tm) throw new Say(Sx('SayYourTeamIsStillBeingReadTryAgainInAMoment3qb0', "Your team is still being read. Try again in a moment"));
        to = tm.find(t => String(t.handle).toLowerCase() === String(body.to || '').replace(/^@/, '').toLowerCase());
        if (!to) throw new Say(Sx('SayChooseAStaffMemberGenieIsOnForOfThisConversa5k86', "Choose a staff member Genie is on for, of this conversation's connection"));
        if (r.assigned === N(to.id)) continue;
      }
      // what does not change is not written again
      if ((what === 'read' && r.read) || (what === 'unread' && !r.read) || (what === 'priority' && r.priority) || (what === 'unpriority' && !r.priority) || (what === 'star' && r.starred) || (what === 'unstar' && !r.starred)
        || (what === 'unsnooze' && !r.snoozeUntil) || (what === 'unassign' && !r.assigned)) continue;
      const type = { read: k.ConversationRead, unread: k.ConversationRead, priority: k.ConversationPriority, unpriority: k.ConversationPriority, star: k.ConversationStarred, unstar: k.ConversationStarred, snooze: k.ConversationSnoozed, unsnooze: k.ConversationSnoozed, assign: k.ConversationAssigned, unassign: k.ConversationAssigned }[what];
      const value = { read: String(Math.floor(now() / 1000)), unread: '0', priority: '1', unpriority: '0', star: '1', unstar: '0', snooze: new Date(until).toISOString(), unsnooze: '', assign: 'assigned', unassign: 'unassigned' }[what];
      const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
      try {
        await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
        if (what === 'snooze' && r.done) await engine.retag(run, site.id, me.id, r.post, false);      // snoozed: done until its time, then back
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_value => $6)`, [site.id, me.id, type, to ? N(to.id) : me.id, r.post, value || null]);
        await client.query('COMMIT'); out.changed++;
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    }
    forget(me); if (out.changed) moved();
    if (out.changed && what !== 'read') log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + what + (what === 'snooze' ? ' until ' + new Date(until).toISOString() : ''));
    return out;
  }

  // A person says a thread is done, or pending again: its first post gains or loses its reference to @PMSConversationDone,
  // written by that person. Refused through an API key: an agent holds a key, a person signs in.
  async function mark(site, me, body) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteSaysAConversatio9lys', "Only a person signed in on the site says a conversation is done: it cannot be done through an API key"));
    const tags = [...new Set((Array.isArray(body.threads) ? body.threads : [body.thread]).map(t => String(t || '').replace(/^#/, '')).filter(t => /^[A-Za-z0-9]{1,55}$/.test(t)))].slice(0, 100), on = body.done !== false;
    if (!tags.length) throw new Say(Sx('SayChooseAConversation', "Choose a conversation"));
    forget(me);
    const out = { ok: true, done: on, changed: 0, chains: 0 };
    for (const tag of tags) {
      const f = await found(me, tag);
      if (!f) { if (tags.length === 1) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here")); continue; }
      const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
      try {
        await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
        const n = await engine.retag(run, site.id, me.id, f.row.post, on);
        // done or pending again, said by a person, ends a snooze
        const k = await markIds();
        if (k.ConversationSnoozed && f.row.snoozeUntil) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_value => NULL)`, [site.id, me.id, k.ConversationSnoozed, me.id, f.row.post]);
        await client.query('COMMIT');
        if (n) { out.changed++; out.chains += n; }
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    }
    forget(me); moved();
    if (out.changed) log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + (on ? 'done' : 'pending again') + ': ' + out.chains + ' chains');
    return out;
  }

  // (`found` and `opened`: for apps/3541686.messaging.js, which answers a thread through the number it runs through)
  // The conversations this member reads that name any of these users (a reservation, its guest): newest first, each with the
  // hashtag that opens it in Messages and which of the users it names. A thread names what it is about in its first post
  // (apps/3900164.pmsimport.js threadText), so only first posts are looked at, and only the ones the member reads.
  async function about(me, userIds) {
    const ids = [...new Set((userIds || []).map(N).filter(Boolean))];
    if (!me || !ids.length) return [];
    const ix = await index(me), mine = new Map(ix.rows.filter(r => r.kind === 'Conversations').map(r => [r.post, r]));
    if (!mine.size) return [];
    const named = await q(`SELECT DISTINCT l.post_in AS post, l.user_in AS user FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL`, [ids, MENTION]);
    const hit = new Map(); for (const x of named) { const p = N(x.post); if (!mine.has(p)) continue; (hit.get(p) || hit.set(p, new Set()).get(p)).add(N(x.user)); }
    if (!hit.size) return [];
    const tags = new Map((await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...hit.keys()]])).map(p => [N(p.id), p.hashtag]));
    return [...hit].map(([p, us]) => ({ tag: tags.get(p), time: mine.get(p).last ? new Date(mine.get(p).last * 1000).toISOString() : null, names: [...us], done: mine.get(p).done, rank: us.has(ids[0]) ? 0 : 1, last: mine.get(p).last }))
      .filter(x => x.tag).sort((a, b) => a.rank - b.rank || b.last - a.last).slice(0, 10).map(({ rank, last, ...x }) => x);
  }
  return { list, waiting, thread, mark, act, summarize, translate, translationOf, languages, setPrimary, primaryOf, index, forget, read, found, about, opened: open };
};
module.exports.read = read;
