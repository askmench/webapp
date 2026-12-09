// Notifications (Shervin, 7 December): what others did that concerns a member, read from the ledger as it stands. Nothing
// is written to make a notification. The ledger already holds each of them as a link:
//   a task that names the member         a post that references @todo and names them (any mark), by someone else
//   a message                            a sealed post limited with ;@ to a chat they are in, by someone else (the newest per chat)
//   a mention                            any other post that references them, by someone else (not a message of a
//                                        conversation a connection carries: that is read in Messages, and an AI assistant's
//                                        answer there names the member whose key it was asked with, every time)
//   a reply                              a public reply, community note or private reply to one of their posts
//   a follow                             a Follow link to them
// When the member opens @Notifications, a View User link to it is written (hidden, from them): what came after the newest
// of those is new. Only posts the member may open are listed, and nobody they muted or blocked, or who blocked them.
module.exports = ({ q, pool, LIMITS, OPEN, GRANTED, CARD, present, social, born, messageSql, messageUsers, noise }) => {
  const MARKS = [31835, 27984, 43513, 3453361];          // Mention, ;@ Includes Any, :@ Includes All, _@ Admin User
  const ANSWERS = [31834, 42337, 1734047];               // Public Reply, Community Notes, Private Reply
  const FOLLOW = 3453406, MOST = 60;
  const isOpen = at => OPEN.replace('$L', at);
  const N = Number;

  async function app() { return born.idOf(q, 'Notifications'); }
  async function lastOpen(me, id) {                      // the chain of the member's newest visit to @Notifications
    if (!id) return 0;
    const [r] = await q(`SELECT max(id) AS id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL`, [social.TYPE.seenUser, id, me.id]);
    return r && r.id ? N(r.id) : 0;
  }

  // every notification as a row: the chain that made it, its kind, who, and the post it is about
  async function rows(me, since = 0, most = MOST) {
    const todo = await born.idOf(q, 'todo'), said = await born.idOf(q, 'PMSMessageAt'), m = await messageSql(me);
    const base = m.args.length;                            // messageSql takes $1..$3; what follows here is numbered after them
    const P = i => '$' + (base + i);
    const sql = `${m.sql},
      named AS (SELECT DISTINCT ON (l.post_in) l.id, l.post_in AS post, p.creator AS by FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
        WHERE l.user_in = $1 AND l.type = ANY(${P(1)}::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL AND p.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2))}) OR ${GRANTED('p', '$1')})
          AND (${P(8)}::bigint IS NULL OR NOT EXISTS (SELECT 1 FROM mench.links cm WHERE cm.post_in = l.post_in AND cm.user_in = ${P(8)} AND cm.user_out IS NULL AND cm.post_out IS NULL)) ORDER BY l.post_in, l.id),
      answered AS (SELECT l.id, l.post_in AS post, r.creator AS by, l.post_out AS mine FROM mench.links l JOIN mench.posts o ON o.id = l.post_out AND o.creator = $1 JOIN mench.posts r ON r.id = l.post_in
        WHERE l.type = ANY(${P(3)}::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL AND r.creator <> $1 AND l.id > ${P(5)}
          AND ((${isOpen(P(2)).replace(/\bp\./g, 'r.')}) OR ${GRANTED('r', '$1')})),
      followed AS (SELECT l.id, l.user_out AS by FROM mench.links l WHERE l.type = ${P(4)} AND l.user_in = $1 AND l.user_out IS NOT NULL AND l.user_out <> $1 AND l.post_in IS NULL AND l.post_out IS NULL AND l.id > ${P(5)})
      SELECT * FROM (
        SELECT n.id, CASE WHEN EXISTS (SELECT 1 FROM msgs WHERE msgs.id = n.post) THEN 'message'
          WHEN ${P(6)}::bigint IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = n.post AND t.user_in = ${P(6)} AND t.user_out IS NULL AND t.post_out IS NULL) THEN 'task' ELSE 'mention' END AS kind,
          n.by, n.post, NULL::bigint AS mine, (SELECT who FROM msgs WHERE msgs.id = n.post) AS who FROM named n
        UNION ALL SELECT a.id, 'reply', a.by, a.post, a.mine, NULL FROM answered a WHERE NOT EXISTS (SELECT 1 FROM msgs WHERE msgs.id = a.post)      -- an answer inside a chat is told as the message it is, once
        UNION ALL SELECT f.id, 'follow', f.by, NULL, NULL, NULL FROM followed f
      ) x ORDER BY x.id DESC LIMIT ${P(7)}`;
    return q(sql, [...m.args, MARKS, LIMITS, ANSWERS, FOLLOW, since, todo || null, most * 3, said || null]);
  }

  async function list(site, me) {
    if (!me) return null;
    const id = await app(), seen = await lastOpen(me, id), away = await social.hidden(me);
    let all = (await rows(me)).filter(r => !away.has(N(r.by)));
    // a chat that is talking gives one line: its newest message, with how many came since the last visit
    const chats = new Map();
    all = all.filter(r => { if (r.kind !== 'message') return true; const k = (r.who || []).join('+'); const c = chats.get(k); if (c) { if (N(r.id) > seen) c.more++; return false; } chats.set(k, r); r.more = 0; return true; });
    all = all.slice(0, MOST);
    const posts = new Map((await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [[...new Set(all.flatMap(r => [r.post, r.mine]).filter(Boolean).map(N))]]))).map(c => [N(c.id), c]));
    const people = await messageUsers([...new Set(all.flatMap(r => [N(r.by), ...(r.who || []).map(N)]))]);
    const card = id => { const c = posts.get(N(id)); return c ? { hashtag: c.hashtag, title: c.title || '', closed: !!c.closed } : null; };
    const time = new Map((all.length ? await q(`SELECT id, time FROM mench.chains WHERE id = ANY($1::bigint[])`, [all.map(r => r.id)]) : []).map(r => [String(r.id), r.time]));
    return {
      app: id ? (await q(`SELECT handle, name, cover FROM mench.users WHERE id = $1`, [id]))[0] : null,
      items: all.map(r => ({ id: String(r.id), kind: r.kind, at: time.get(String(r.id)) || null, by: people.get(N(r.by)) || null, post: r.post ? card(r.post) : null, yours: r.mine ? card(r.mine) : null,
        chat: r.kind === 'message' ? (r.who || []).map(N).filter(x => x !== me.id).map(x => (people.get(x) || {}).handle).filter(Boolean).sort((a, b) => a.localeCompare(b)).join('+') : undefined,
        more: r.more || undefined, fresh: N(r.id) > seen })),
      unread: all.filter(r => N(r.id) > seen).length };
  }

  // how many are new, for the bell: the same reading, counted
  async function count(me) {
    if (!me) return { unread: 0 };
    const id = await app(), seen = await lastOpen(me, id), away = await social.hidden(me);
    if (!seen && !id) return { unread: 0 };
    const chats = new Set();
    const n = (await rows(me, seen, 40)).filter(r => !away.has(N(r.by))).filter(r => { if (r.kind !== 'message') return true; const k = (r.who || []).join('+'); if (chats.has(k)) return false; chats.add(k); return true; }).length;
    return { unread: Math.min(n, 99) };
  }

  // opened: a View User of @Notifications, from the member, so what is listed now is no longer new (only when something was)
  async function opened(site, me) {
    if (!me) return { ok: false };
    const id = await app(); if (!id) return { ok: true };
    if (!(await count(me)).unread) return { ok: true, chains: 0 };          // nothing new since the last visit: nothing to write
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $2, p_value => $5)`, [site.id, me.id, social.TYPE.seenUser, id, await noise(social.TYPE.seenUser)]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    return { ok: true, chains: 1 };
  }
  return { list, count, opened };
};
