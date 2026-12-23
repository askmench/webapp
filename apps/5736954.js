// App 5736954 on mench.com: Recently Created (@RecentlyCreated).
// Every source and note a member created, newest first.
'use strict';
const born = require('../born'), pub = require('../publish');

module.exports = ({ IS_FILE, ownWords, q }) => {
  async function createdBy(me, before, n, { only = '', noFiles = false } = {}) {      // only: 'users' or 'posts'; noFiles: a file a member sent is a user too, and Drive counts it among the files
    const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60);
    // the texts of the site are users too, written in their writer's name by the server's own start: they are nobody's making, and are left out
    const words = Number(await born.idOf(q, 'Words').catch(() => 0)) || 0, own = a => `${a}.creator = $1 AND ${a}.id <> $1 AND NOT EXISTS (SELECT 1 FROM mench.links w JOIN mench.links ww ON ww.user_out = w.user_in AND ww.user_in = ${words} AND ww.type = ${pub.INCLUDE} AND ww.post_in IS NULL AND ww.post_out IS NULL
      WHERE w.user_out = ${a}.id AND w.type = ${pub.INCLUDE} AND w.post_in IS NULL AND w.post_out IS NULL)` + (noFiles ? ` AND NOT ${IS_FILE.replace(/\bu\.id\b/g, a + '.id')}` : '');
    const [c] = await q(`SELECT (SELECT count(*) FROM mench.users u WHERE ${own('u')}) AS users, (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts`, [me.id]);
    const rows = await q(`SELECT x.*, (SELECT time FROM mench.chains c WHERE c.id = x.id) AS at FROM (
        SELECT u.id, 'user' AS kind, u.handle AS tag, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, NULL::text AS body FROM mench.users u WHERE ${own('u')}${only === 'posts' ? ' AND false' : ''}
        UNION ALL SELECT p.id, 'post', p.hashtag, NULL, NULL, p.body FROM mench.posts p WHERE p.creator = $1${only === 'users' ? ' AND false' : ''}) x
      WHERE ($2::bigint = 0 OR x.id < $2) ORDER BY x.id DESC LIMIT $3`, [me.id, from, most + 1]);
    const line = b => (ownWords(b).split('\n').map(l => l.trim()).find(Boolean) || '').slice(0, 160);
    return { ok: true, users: Number(c.users), posts: Number(c.posts), total: Number(c.users) + Number(c.posts), more: rows.length > most ? String(rows[most - 1].id) : null,
      rows: rows.slice(0, most).map(r => r.kind === 'user' ? { kind: 'user', id: String(r.id), handle: r.tag, name: r.name, cover: r.cover, at: r.at } : { kind: 'post', id: String(r.id), hashtag: r.tag, line: line(r.body) || '#' + r.tag, at: r.at }) };
  }
  return { createdBy };
};
