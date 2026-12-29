// App 33292 on mench.com: Stats (@stats).
// Mench in numbers: every active record counted by what it is, each kind of link by its types, and whatever is not active in one number.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A record is active while it says how something stands: the newest version of an entity or an intent that is still there, and a link nobody took back. These are the rows of
   mench.entities, mench.intents and mench.links, so what the page says of each is what those tables hold. Every other chain is inactive: an earlier version, what was taken back, and the
   chain that took it back. The two make up every chain there is, and what the page is made of is counted in one question, so that its parts always add up. */
const mench = require('../ledger');
const born = require('../born'), N = v => Number(v) || 0;

module.exports = ({ LEDGER, asWord, legend, q, quiet, typesNow, under }) => {
  let statsMemo = { key: '', at: 0, data: null, busy: null };
  // Laid out as the ledger lays it out: @stats lists its parts (the nodes, the links, @InactiveRecords), each part lists what it holds, and every name, cover and
  // description shown is that entity's own. Recounted only when the pulse has moved.
  async function stats() {
    const [last] = await mench.chains(q, {}, 'id, time', 'id DESC', 1);
    const key = last.id;
    if (statsMemo.data && statsMemo.key === key && Date.now() - statsMemo.at < 600000) return statsMemo.data;
    // counting every chain takes a second, and nearly every reader finds that one was written since: the last count is given at
    // once while a new one is made, which the page asks for by itself a moment later (it asks again every few seconds)
    const last$ = statsMemo.data && Date.now() - statsMemo.at < 600000 ? statsMemo.data : null;
    if (!statsMemo.busy) statsMemo.busy = (async () => {
      const typeTree = await typesNow(), of = await born.idsOf(q, ['ActiveRecords', 'InactiveRecords']), ACTIVE = N(of.activerecords), INACTIVE = N(of.inactiverecords);
      const [n] = await q(`SELECT (SELECT count(*) FROM mench.entities) AS entities, (SELECT count(*) FROM mench.intents) AS intents,
        (SELECT json_object_agg(l.type, l.n) FROM (SELECT type, count(*) AS n FROM mench.links GROUP BY type) l) AS links, (SELECT json_object_agg(c.type, c.n) FROM (SELECT type, count(*) AS n FROM mench.chains GROUP BY type) c) AS chains`);
      const counts = o => new Map(Object.entries(o || {}).map(([type, c]) => [N(type), N(c)])), sum = m => [...m.values()].reduce((t, c) => t + c, 0);
      const by = counts(n.links), ever = counts(n.chains), entities = N(n.entities), intents = N(n.intents), links = sum(by), active = entities + intents + links, all = sum(ever);
      // the inactive, by what they were: earlier versions and what is gone, and the chains that took it back
      const off = new Map([[LEDGER.entities, N(ever.get(LEDGER.entities)) - entities], [LEDGER.intents, N(ever.get(LEDGER.intents)) - intents], [LEDGER.links, 0], [LEDGER.voided, N(ever.get(LEDGER.voided))]]); off.set(LEDGER.links, all - active - sum(off));
      const kinds = typeTree.kinds.map(k => ({ key: k.key, id: k.id, handle: k.handle, name: k.name, cover: k.cover, about: k.about, count: k.types.reduce((sum, t) => sum + (by.get(t.id) || 0), 0),
        types: k.types.map(t => ({ id: t.id, handle: t.handle, name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign, icon: t.icon, about: t.about, count: by.get(t.id) || 0 })) }));
      const heads = new Map((await mench.entities(q, { id: [LEDGER.stats, ACTIVE || LEDGER.chains, LEDGER.forms, LEDGER.groups, ...off.keys()] }, 'id, handle, name, cover, bio')).map(u => [Number(u.id), asWord(u)]));
      const ids = async id => (await under(id)).map(x => x.id);
      // under intents: its forms, each with the intents that mention it. Under entities: its groups, each with the entities placed under it,
      // or under any of its members where the ledger says to count a group that way.
      const forms = await under(LEDGER.forms), groups = await under(LEDGER.groups), through = new Set(await ids(LEDGER.byMembers));
      const mentionOf = await ids(LEDGER.mentionOf), placedBy = await ids(LEDGER.placedBy);
      const formCount = new Map((await mench.links(q, { type: mentionOf, entity_in: forms.map(f => f.id), intent_in: mench.SOME, by: '1' }, 'entity_in, count(*) AS n')).map(r => [Number(r.entity_in), Number(r.n)]));
      const groupRows = [];
      for (const g of groups) {
        const targets = through.has(g.id) ? await ids(g.id) : [g.id];
        const [c] = targets.length ? await mench.links(q, { type: placedBy, entity_in: targets, entity_out: mench.SOME, alone: true }, 'count(*) AS n') : [{ n: 0 }];
        groupRows.push({ ...g, value: undefined, count: Number(c.n) });
      }
      const sections = [];
      for (const part of await under(LEDGER.stats)) {
        const sec = { id: part.id, handle: part.handle, name: part.name, cover: part.cover, about: part.about };
        if (part.id === LEDGER.nodes) {
          sec.is = 'nodes';
          sec.items = (await under(part.id)).filter(x => x.id === LEDGER.entities || x.id === LEDGER.intents).map(x => x.id === LEDGER.entities
            ? { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'entities', count: entities, list: heads.get(LEDGER.groups) || null, rows: groupRows }
            : { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'intents', count: intents, list: heads.get(LEDGER.forms) || null, rows: forms.map(f => ({ ...f, value: undefined, count: formCount.get(f.id) || 0 })) });
          sec.count = entities + intents;
        } else if (part.id === LEDGER.links) {
          sec.is = 'links';
          sec.kinds = (await under(part.id)).map(x => x.id).filter(id => kinds.some(k => k.id === id));
          sec.count = links;
        } else if (part.id === INACTIVE) { sec.is = 'inactive'; sec.count = all - active; sec.rows = [...off].map(([id, count]) => ({ id, handle: '', name: '', ...heads.get(id), count })); }
        else if (part.id === ACTIVE || (part.id === LEDGER.voided && INACTIVE)) continue;      // the number over the page; and what takes a record back, which is one of the inactive
        else sec.is = '';                                        // a part this code does not know how to count is still named
        sections.push(sec);
      }
      const { statsEvery } = await legend();
      statsMemo = { key, at: Date.now(), busy: null,
        data: { app: heads.get(LEDGER.stats) || null, total: heads.get(ACTIVE || LEDGER.chains) || null, every: statsEvery, sections,
          active, inactive: all - active, chains: all, entities, intents, links, last: { id: String(last.id), time: last.time }, kinds } };
      return statsMemo.data;
    })().catch(e => { statsMemo.busy = null; throw e; });
    if (last$) { statsMemo.busy.catch(e => console.error('[stats] not counted again: ' + quiet(e))); return last$; }
    return statsMemo.busy;
  }
  return { stats };
};
