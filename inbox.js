// The inbox (Shervin, 9 December 2026): every conversation a connection brought in, read in Messages.
//
// A conversation with a guest, an email thread and a guest's review are each a thread of posts on the ledger
// (pmsimport.js): the first post starts it and stands for the whole, every later one answers the one before, and each is
// written in the name of whoever sent it. This file reads them back for a member, and is where a person says one is done.
// Nothing here has a table of its own.
//
//   whose             a thread is read by the member who made its connection, and by the members of the company that
//                     connection imports for (pms.js, readable): the same rule as everything else a connection brings in
//   its source        the connection its posts are limited to. Messages filters by it: two Guesty accounts and a mailbox
//                     are three sources
//   newest first      by the link that keeps a thread's latest (@PMSLastMessageAt, written by its connection): the second
//                     its newest message was sent. A thread that gets a new message goes to the top
//   pending or done   a thread is pending until its first post references @PMSConversationDone, and pending again when that
//                     reference is taken away. Only a person signed in on the site sets it or takes it away: this file
//                     refuses an API key, nothing that runs by itself calls it, and no AI is given a way to
//   what is trusted   a post counts as a connection's own only where that connection wrote the line that names its kind
//                     (for a first post) or its message (for a later one). A post somebody else wrote to look like one,
//                     or an answer a stranger tacked on, is not read
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const M = require('./pmsmodel');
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

module.exports = ({ q, pool, pub, engine, pms, genie = null, moved = () => {}, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  const threadKinds = Object.keys(M.KINDS).filter(k => M.KINDS[k].thread);
  // the kinds of thread a property management system brings in about a listing (guest conversations, reviews): only those
  // about a property Genie is on for are listed, and the rest are left out altogether (Shervin, 14 December 2026, 10:53 am)
  const aboutListing = new Set(threadKinds.filter(k => M.KINDS[k].rel && M.KINDS[k].rel.Listings));
  // the words of a post
  const open = async p => String(p.body || '');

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

  // A page of the inbox. `source`: a connection's handle, or nothing for all of them; `state`: 'done', 'all' or pending;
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
  async function list(site, me, { source = '', state = '', before = '', from = '', to = '', kind = '', listing = '', group = '', tz = 0, ids = false } = {}) {
    if (!me) return null;
    const ix = await index(me), PER = 50, want = String(source || '').replace(/^@/, '').toLowerCase(), one = want ? ix.sources.find(s => s.handle.toLowerCase() === want) : null;
    const st = state === 'done' ? 'done' : state === 'all' ? 'all' : 'pending', off = Math.max(-840, Math.min(840, Math.round(N(tz) || 0)));
    const byId = new Map(ix.sources.map(s => [s.id, s]));
    const counts = new Map(ix.sources.map(s => [s.id, { pending: 0, done: 0 }]));
    for (const r of ix.rows) counts.get(r.source)[r.done ? 'done' : 'pending']++;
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
      state: r => st === 'all' || r.done === (st === 'done'),
    };
    const pass = (r, but) => Object.keys(f).every(k => k === but || f[k](r));
    const total = { pending: 0, done: 0 }, lc = new Map(), kc = new Map();
    for (const r of ix.rows) {
      if (pass(r, 'state')) total[r.done ? 'done' : 'pending']++;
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
    const keyOf = r => g === 'date' ? dateKey(r.last, off, nowMs) : g === 'source' ? byId.get(r.source).handle : g === 'listing' ? (listOf(r) ? listOf(r).handle : 'none') : g === 'kind' ? r.kind : g === 'state' ? (r.done ? 'done' : 'pending') : '';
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
      threads.push({ tag: head.hashtag, source: src.handle, kind: r.kind, title: h.title, time: r.last ? new Date(r.last * 1000).toISOString() : null, done: r.done,
        listing: l ? { handle: l.handle, name: l.name } : undefined, group: g ? keyOf(r) : undefined,
        last: { way: t.way, who: t.who, via: t.via, text: t.words.replace(/\s+/g, ' ').slice(0, 160) } });
    }
    const end = page[page.length - 1], more = g ? (start + PER < rows.length ? '@' + (start + PER) : '') : rows.length > PER && end ? end.last + '.' + end.post : '';
    return { ok: true, sources, threads, more, ...total, matching, group: g || undefined, groups, listings, kinds, waiting: ix.waiting || undefined };
  }
  // how many threads wait for this member: every pending one, of every source (the left menu's number for Messages)
  async function pending(me) { if (!me) return null; const ix = await index(me); return ix.ready && !ix.waiting ? ix.rows.filter(r => !r.done).length : null; }      // no number while it is not known which properties Genie is on for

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
    return { ok: true, tag: f.post.hashtag, title: head.title, kind: f.row.kind, source: sourceSaid(f.source), done: f.row.done, count: all.length, time: f.row.last ? new Date(f.row.last * 1000).toISOString() : null,
      about: about.filter(opaque).map(said).filter(Boolean).slice(0, 12), messages, older: cut - PER > 0 ? String(cut - PER) : '' };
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
        await client.query('COMMIT');
        if (n) { out.changed++; out.chains += n; }
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    }
    forget(me); moved();
    if (out.changed) log('[inbox] member ' + me.id + ' marked ' + out.changed + (out.changed === 1 ? ' conversation ' : ' conversations ') + (on ? 'done' : 'pending again') + ': ' + out.chains + ' chains');
    return out;
  }

  // (`found` and `opened`: for messaging.js, which answers a thread through the number it runs through)
  // The conversations this member reads that name any of these users (a reservation, its guest): newest first, each with the
  // hashtag that opens it in Messages and which of the users it names. A thread names what it is about in its first post
  // (pmsimport.js threadText), so only first posts are looked at, and only the ones the member reads.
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
  return { list, pending, thread, mark, index, forget, read, found, about, opened: open };
};
module.exports.read = read;
