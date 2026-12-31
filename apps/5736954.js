// App 5736954 on mench.com: Recently Created (@RecentlyCreated).
// Every entity and intent a member created, newest first.
'use strict';
const born = require('../born'), pub = require('../publish'), leftmenu = require('./3904759');

module.exports = ({ IS_FILE, ownWords, q }) => {
  async function createdBy(me, before, n, { only = '', noFiles = false } = {}) {      // only: 'entities' or 'intents'; noFiles: a file a member sent is an entity too, and Drive counts it among the files
    const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60);
    // the texts of the site are entities too, and so is every emoji, written in their writer's name by the server itself: they are nobody's making, and are left out, as is what holds the member's own left menu
    const apart = Object.values(await born.idsOf(q, ['Words', 'EmojiGroups']).catch(() => ({}))).map(Number), menus = leftmenu.unlisted(await born.idOf(q, leftmenu.KINDS.own).catch(() => 0)), own = a => `${a}.entity_creator = $1 AND ${a}.id <> $1 AND NOT EXISTS (SELECT 1 FROM mench.active_links w JOIN mench.active_links ww ON ww.entity_out = w.entity_in AND ww.entity_in = ANY('{${apart.join(',')}}'::bigint[]) AND ww.entity_type = ${pub.INCLUDE} AND ww.intent_in IS NULL AND ww.intent_out IS NULL
      WHERE w.entity_out = ${a}.id AND w.entity_type = ${pub.INCLUDE} AND w.intent_in IS NULL AND w.intent_out IS NULL)` + menus.entity(a + '.id') + (noFiles ? ` AND NOT ${IS_FILE().replace(/\bu\.id\b/g, a + '.id')}` : '');
    const [c] = await q(`SELECT (SELECT count(*) FROM mench.active_entities u WHERE ${own('u')}) AS entities, (SELECT count(*) FROM mench.active_intents WHERE entity_creator = $1) AS intents`, [me.id]);
    const rows = await q(`SELECT x.*, (SELECT time FROM mench.interactions c WHERE c.id = x.id) AS at FROM (
        SELECT u.id, 'entity' AS kind, u.handle AS tag, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, NULL::text AS body FROM mench.active_entities u WHERE ${own('u')}${only === 'intents' ? ' AND false' : ''}
        UNION ALL SELECT p.id, 'intent', p.hashtag, NULL, NULL, p.body FROM mench.active_intents p WHERE p.entity_creator = $1${only === 'entities' ? ' AND false' : ''}) x
      WHERE ($2::bigint = 0 OR x.id < $2) ORDER BY x.id DESC LIMIT $3`, [me.id, from, most + 1]);
    const line = b => (ownWords(b).split('\n').map(l => l.trim()).find(Boolean) || '').slice(0, 400), page = rows.slice(0, most).map(r => ({ ...r, line: r.kind === 'intent' ? line(r.body) : '' })); await pub.titled(q, page, 'line');
    return { ok: true, entities: Number(c.entities), intents: Number(c.intents), total: Number(c.entities) + Number(c.intents), more: rows.length > most ? String(rows[most - 1].id) : null,
      rows: page.map(r => r.kind === 'entity' ? { kind: 'entity', id: String(r.id), handle: r.tag, name: r.name, cover: r.cover, at: r.at } : { kind: 'intent', id: String(r.id), hashtag: r.tag, line: r.line.slice(0, 160) || '#' + r.tag, at: r.at }) };
  }
  return { createdBy };
};
