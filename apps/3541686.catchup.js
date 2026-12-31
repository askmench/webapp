// App 3541686 on mench.com: Messages (@Messages). Once: by which ways guests wrote before that was written down.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A conversation with a guest stands on @MessagesChannels for every way its guest wrote by that is no booking site, from the day each came in on (apps/3900164.pmsimport.js, cameBy). Those from before are looked
   through here at a start, a few hundred at a time, by the line in brackets each of their messages opens with. What stands there already is not written again, so a start that is cut short is made good by the next.
   Once it has run on mench.com this file is taken away. */
const mench = require('../interactions'), together = require('../together'), M = require('./3900164.pmsmodel');
const { MENTION, REPLY, LISTED_INTENT: LISTED } = require('../ids'), { WHEN } = require('../listorder'), N = Number, bare = (/** @type {string} */ s) => s.toLowerCase();
// the last thing such a line says of a message that came from the other side, in letters alone: [← 2026-12-01 10:00 UTC · Guest, Ann · SMS]
const SAID = "regexp_replace(lower((regexp_match(replace(p.body, chr(8288), ''), '\\n\\n\\[\u2190[^\\]\\n]* \u00b7 ([^\u00b7\\]\\n]+)\\]'))[1]), '[^a-z0-9]', '', 'g')";

module.exports = async ({ q, pool, engine, many = 400, pause = 100 }) => {
  const at = await engine.ids(), list = N(at.extra.messageschannels), kind = N(at.kind.get('Conversations')), sent = N(at.field.get('MessageAt')), ways = Object.keys(M.WAYS), to = way => N(at.extra[bare(M.WAYS[way])]); if (!list || !kind || !sent) return 0;
  const heads = await mench.links(q, { with: { c: 'id' }, entity_in: kind, entity_type: MENTION, value: mench.SOME, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in AS head, l.entity_creator AS by, c.entity_domain AS site', 'l.intent_in'); let n = 0;
  for (let i = 0; i < heads.length; i += many) {
    const part = new Map(heads.slice(i, i + many).map(r => [N(r.head), r])), ids = [...part.keys()];
    const [came, had] = await Promise.all([q(`SELECT t.head, t.way, min(t.at)::bigint AS at FROM (
          SELECT l.intent_out AS head, l.num AS at, ${SAID} AS way FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = ${REPLY} AND ${WHEN('l')}
          UNION ALL SELECT m.intent_in, split_part(m.value, '.', 1)::bigint, ${SAID} FROM mench.active_links m JOIN mench.active_intents p ON p.id = m.intent_in WHERE m.intent_in = ANY($1::bigint[]) AND m.entity_in = $3 AND m.entity_type = ${MENTION} AND m.value ~ '^[0-9]{9,11}[.]') t
        WHERE t.way = ANY($2::text[]) GROUP BY 1, 2`, [ids, ways, sent]),
      mench.links(q, { intent_in: ids, entity_out: list, entity_type: LISTED }, 'l.intent_in AS head, l.entity_in AS way')]), there = new Set(had.map(r => N(r.head) + ' ' + N(r.way)));
    const by = new Map(); for (const r of came) { const h = part.get(N(r.head)), way = to(r.way); if (!h || !way || there.has(N(r.head) + ' ' + way)) continue; const k = N(h.site) + ' ' + N(h.by); (by.get(k) || by.set(k, []).get(k)).push({ type: LISTED, entity_in: way, entity_out: list, intent_in: N(r.head), num: N(r.at) }); }
    if (by.size) await together(pool, async run => { for (const [k, rows] of by) { const [site, who] = k.split(' ').map(N); n += (await mench.writeAll(run, site, who, rows)).length; } });
    await new Promise(r => setTimeout(r, pause));
  }
  return n;
};
