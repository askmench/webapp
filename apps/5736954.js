// App 5736954 on mench.com: Recently Created (@RecentlyCreated).
// Every entity and intent a member created, newest first.
'use strict';
const mench = require('../interactions'), born = require('../born'), pub = require('../publish'), leftmenu = require('./3904759');

module.exports = ({ IS_FILE, ownWords, q }) => {
  async function createdBy(me, before, n, { only = '', noFiles = false } = {}) {      // only: 'entities' or 'intents'; noFiles: a file a member sent is an entity too, and Drive counts it among the files
    const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60);
    // the texts of the site are entities too, and so is every emoji, written in their writer's name by the server itself: they are nobody's making, and are left out, as is what holds the member's own left menu
    const apart = Object.values(await born.idsOf(q, ['Words', 'EmojiGroups']).catch(() => ({}))).map(Number), menus = leftmenu.unlisted(await born.idOf(q, leftmenu.KINDS.own).catch(() => 0)), own = a => `${a}.entity_creator = :me AND ${a}.id <> :me AND NOT EXISTS (SELECT 1 FROM mench.active_links w JOIN mench.active_links ww ON ww.entity_out = w.entity_in AND ww.entity_in = ANY('{${apart.join(',')}}'::bigint[]) AND ww.entity_type = ${pub.INCLUDE} AND ww.intent_in IS NULL AND ww.intent_out IS NULL
      WHERE w.entity_out = ${a}.id AND w.entity_type = ${pub.INCLUDE} AND w.intent_in IS NULL AND w.intent_out IS NULL)` + menus.entity(a + '.id') + (noFiles ? ` AND NOT ${IS_FILE().replace(/\bu\.id\b/g, a + '.id')}` : '');
    const given = { me: me.id }, c = await mench.counts(q, { entities: ['entities', { if: own('u'), given }], intents: ['intents', { entity_creator: me.id }] });
    const older = from && { id: { under: from } }, at = a => `(SELECT c.time FROM mench.interactions c WHERE c.id = ${a}.id) AS at`;
    const rows = await mench.several(q, [
      ['entities', { ...older, newest: { most: most + 1, if: own('u') }, given }, `u.id, 'entity' AS kind, u.handle AS tag, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, NULL::text AS body, ${at('u')}`],
      ['intents', { ...older, entity_creator: me.id, newest: most + 1 }, `p.id, 'intent' AS kind, p.hashtag AS tag, NULL::text AS name, NULL::text AS cover, p.body, ${at('p')}`]].filter(x => x[0] !== (only === 'intents' ? 'entities' : only === 'entities' ? 'intents' : '')), 'id DESC', most + 1);
    const line = b => (ownWords(b).split('\n').map(l => l.trim()).find(Boolean) || '').slice(0, 400), page = rows.slice(0, most).map(r => ({ ...r, line: r.kind === 'intent' ? line(r.body) : '' })); await pub.titled(q, page, 'line');
    return { ok: true, entities: c.entities, intents: c.intents, total: c.entities + c.intents, more: rows.length > most ? String(rows[most - 1].id) : null,
      rows: page.map(r => r.kind === 'entity' ? { kind: 'entity', id: String(r.id), handle: r.tag, name: r.name, cover: r.cover, at: r.at } : { kind: 'intent', id: String(r.id), hashtag: r.tag, line: r.line.slice(0, 160) || '#' + r.tag, at: r.at }) };
  }
  return { createdBy };
};
