// App 33292 on mench.com: Stats (@stats).
// How many interactions are active on Mench, and under that number the parts they are made of; beside it, how many are archived and how many both make. What Mench is, in full: https://mench.com/about
'use strict';
/* Every interaction there is counts once. One that says how something stands today is a row of mench.active_entities, mench.active_intents or mench.active_links, and is counted there: the nodes and the
   links, which together are what is active. Every other one is archived: an earlier version, what was taken back, the removal that took it back, and the emails and texts of the earlier
   platform. All of it is counted in one question, so the parts always add up to what is active, and that and what is archived to all there are. Which parts the page shows, and in what
   order, is what Mench lists under @stats. */
const mench = require('../interactions');
const born = require('../born'), N = v => Number(v) || 0;

module.exports = ({ LEGEND, asWord, legend, q, quiet, typesNow, under }) => {
  // No interaction is ever deleted, and each is written after the one before it: what was counted once stays counted, and only what came since is counted
  const ever = { upto: 0, n: 0 };
  async function counted() {
    const from = { ...ever }, [r] = await q(`SELECT (SELECT max(id) FROM mench.interactions) AS upto, (SELECT count(*) FROM mench.interactions WHERE id > $1) AS since, (SELECT count(*) FROM mench.active_entities) AS entities, (SELECT count(*) FROM mench.active_intents) AS intents,
        (SELECT json_object_agg(l.type, l.n) FROM (SELECT entity_type AS type, count(*) AS n FROM mench.active_links GROUP BY entity_type) l) AS links`, [from.upto]);
    const total = from.n + N(r.since), by = new Map(Object.entries(r.links || {}).map(([type, n]) => [N(type), N(n)])); if (N(r.upto) > ever.upto) Object.assign(ever, { upto: N(r.upto), n: total });
    return { total, by, entities: N(r.entities), intents: N(r.intents), links: [...by.values()].reduce((t, n) => t + n, 0) };
  }
  let memo = { key: '', at: 0, data: null, busy: null };
  async function stats() {
    const [last] = await mench.interactions(q, {}, 'id, time', 'id DESC', 1), fresh = Date.now() - memo.at < 600000, had = memo.data;
    if (had && fresh && memo.key === last.id) return had;
    // counting takes a moment, and nearly every reader finds that something was written since: the last count is given at once while a
    // new one is made, which the page asks for by itself a moment later
    if (!memo.busy) memo.busy = (async () => {
      const [{ total, by, entities, intents, links }, tree, of] = await Promise.all([counted(), typesNow(), born.idsOf(q, ['ActiveInteractions', 'ArchivedInteractions'])]), ACTIVE = N(of.activeinteractions), ARCHIVED = N(of.archivedinteractions), active = entities + intents + links;
      const words = await mench.entities(q, { id: [LEGEND.stats, LEGEND.interactions, ACTIVE, ARCHIVED].filter(Boolean) }, 'id, handle, name, cover, bio'), [app, all, now, past] = [LEGEND.stats, LEGEND.interactions, ACTIVE, ARCHIVED].map(id => { const u = words.find(x => N(x.id) === id); return u ? asWord(u) : null; });
      const line = (x, is, count) => ({ id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is, count });
      const parts = []; for (const p of await under(LEGEND.stats)) {
        if (p.id === LEGEND.nodes) parts.push({ ...line(p, 'nodes', entities + intents), rows: (await under(p.id)).filter(x => x.id === LEGEND.entities || x.id === LEGEND.intents).map(x => x.id === LEGEND.entities ? line(x, 'entities', entities) : line(x, 'intents', intents)) });
        else if (p.id === LEGEND.links) parts.push({ ...line(p, 'links', links), rows: (await under(p.id)).flatMap(x => { const k = tree.kinds.find(y => y.id === x.id); return k ? [line(x, k.key, k.types.reduce((t, y) => t + (by.get(y.id) || 0), 0))] : []; }) });
      }
      memo = { key: last.id, at: Date.now(), busy: null, data: { app, active: { ...(now || all), count: active }, archived: past ? { ...past, count: total - active } : null, total: { ...all, count: total }, every: (await legend()).statsEvery, parts, last: { id: String(last.id), time: last.time } } };
      return memo.data;
    })().catch(e => { memo.busy = null; throw e; });
    if (had && fresh) { memo.busy.catch(e => console.error('[stats] not counted again: ' + quiet(e))); return had; }
    return memo.busy;
  }
  return { stats };
};
