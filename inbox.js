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

module.exports = ({ q, pool, pub, engine, pms, moved = () => {}, log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say;
  const threadKinds = Object.keys(M.KINDS).filter(k => M.KINDS[k].thread);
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
    for (const r of rows) {
      const source = N(r.source); if (!source) continue;                              // limited to a connection this member does not read
      if (!r.act) { out.old.set(source, (out.old.get(source) || 0) + 1); continue; }   // one post for the whole conversation, as it was brought in before threads: it becomes a thread at its connection's next update
      const [last, tail] = String(r.act).split(':').map(N);
      out.rows.push({ post: N(r.post), source, kind: kindOf.get(N(r.kind)) || '', last, tail: tail || N(r.post), done: !!r.done });
    }
    out.rows.sort((a, b) => b.last - a.last || b.post - a.post);
    if (kept.size > 500) kept.clear();
    kept.set(me.id, out);
    return out;
  }
  const forget = me => { if (me) kept.delete(me.id); else kept.clear(); };
  const sourceSaid = s => ({ handle: s.handle, name: s.name, cover: s.cover || '', app: s.app ? s.app.name : '', own: !!s.own, lines: (s.app && s.app.lines) || undefined });      // (lines: a messaging connection, whose threads are answered from here)

  // A page of the inbox. `source`: a connection's handle, or nothing for all of them; `state`: 'done' or pending;
  // `before`: where the page above ended ("last.post"). Fifty at a time, each with its title and its newest message as it reads.
  async function list(site, me, { source = '', state = '', before = '' } = {}) {
    if (!me) return null;
    const ix = await index(me), PER = 50, want = String(source || '').replace(/^@/, '').toLowerCase(), one = want ? ix.sources.find(s => s.handle.toLowerCase() === want) : null, done = state === 'done';
    const byId = new Map(ix.sources.map(s => [s.id, s]));
    const counts = new Map(ix.sources.map(s => [s.id, { pending: 0, done: 0 }]));
    for (const r of ix.rows) counts.get(r.source)[r.done ? 'done' : 'pending']++;
    const sources = ix.sources.map(s => ({ ...sourceSaid(s), ...counts.get(s.id), old: ix.old.get(s.id) || 0 }));
    if (want && !one) return { ok: true, sources, threads: [], more: '', pending: 0, done: 0 };
    let rows = ix.rows.filter(r => r.done === done && (!one || r.source === one.id));
    const total = { pending: ix.rows.filter(r => !r.done && (!one || r.source === one.id)).length, done: ix.rows.filter(r => r.done && (!one || r.source === one.id)).length };
    const m = /^(\d{1,12})\.(\d{1,18})$/.exec(String(before || ''));
    if (m) { const l = N(m[1]), p = N(m[2]); rows = rows.filter(r => r.last < l || (r.last === l && r.post < p)); }
    const page = rows.slice(0, PER), ids = [...new Set(page.flatMap(r => [r.post, r.tail]))];
    const posts = new Map((ids.length ? await q(`SELECT id, hashtag, creator, body FROM mench.posts WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [ids]) : []).map(p => [N(p.id), p]));
    const threads = [];
    for (const r of page) {
      const head = posts.get(r.post), tail = posts.get(r.tail) || head; if (!head) continue;
      const h = read(await open(head)), t = tail === head ? h : read(await open(tail)), src = byId.get(r.source);
      threads.push({ tag: head.hashtag, source: src.handle, kind: r.kind, title: h.title, time: r.last ? new Date(r.last * 1000).toISOString() : null, done: r.done,
        last: { way: t.way, who: t.who, via: t.via, text: t.words.replace(/\s+/g, ' ').slice(0, 160) } });
    }
    const end = page[page.length - 1];
    return { ok: true, sources, threads, more: rows.length > PER && end ? end.last + '.' + end.post : '', ...total };
  }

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
  return { list, thread, mark, index, forget, read, found, about, opened: open };
};
module.exports.read = read;
