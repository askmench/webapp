// @ts-check
// https://mench.com/@42189 Link Types
// What a list says of one entity, one by one. What Mench is, in full: https://mench.com/about
'use strict';
/* Two entities are tied once by each type, so that nobody stands twice in a list. Some lists say several things of one entity that are each true by themselves: the addresses an app is asked at, the websites of a company,
   the apps a kind of rule holds in. They stand under @SaidOneByOne. In them each thing is a link of its own, so it is read, changed and taken back by itself, and a search finds it.

     lists(q)                      which lists those are, by their numbers
     parts(value)                  what was typed, one by one: "google.com gstatic.com" says two things
     names(rows)                   of the links of such a list, [{ entity_out, value }]: Map(an entity → those its links name by their numbers, none where it names nobody)
     sweep({ q, pool, site })      what one link says several of is said one by one, in the name of whoever said it; gives how many links that were. At each start of the server: for what stood there before its list did

   Whoever types several at once has them said one by one as they are saved (apps/31912.js, apps/31912.many.js), and the tray lays one beside another (registry.js). Whoever reads such a list reads every link
   (`values` of entities.js), and takes none of them apart. */
const mench = require('./interactions'), born = require('./born'), together = require('./together'), { made } = require('./memory'), { isRef } = require('./listed'), { INCLUDE } = require('./ids');
const N = Number, LIST = 'SaidOneByOne', SEVERAL = '[^[:space:],][[:space:],]+[^[:space:],]';

/** @param {Mench.Query} q @returns {Promise<Set<number>>} */
const lists = q => made('the lists that say one thing with each link', async () => { const at = Number(await born.idOf(q, LIST)) || 0; return new Set((at ? await mench.links(q, { entity_in: at, entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'entity_out') : []).map(l => N(l.entity_out))); });
/** @param {any} value @returns {string[]} */
const parts = value => [...new Set(String(value ?? '').split(/[\s,]+/).filter(Boolean))];
/** @param {any[]} rows @returns {Map<number, number[]>} */
const names = rows => { const out = new Map(); for (const r of rows) { const its = out.get(N(r.entity_out)) || []; if (isRef(r.value)) its.push(N(String(r.value).slice(1))); out.set(N(r.entity_out), its); } return out; };

/** @param {{ q: Mench.Query, pool: any, site: number }} at */
async function sweep({ q, pool, site }) {
  const of = [...await lists(q)], where = { entity_in: of, entity_out: mench.SOME, entity_type: INCLUDE, alone: true, value: { match: SEVERAL } }; let n = 0;
  for (const { id } of of.length ? await mench.links(q, where, 'id', 'id') : []) n += await together(pool, async run => {
    const [l] = await mench.links(run, { ...where, id: N(id) }, 'id, entity_in, entity_out, entity_creator AS creator, num, value'); if (!l) return 0;      // (read again under the lock: whoever changed it meanwhile is heard)
    const has = new Set((await mench.links(run, { entity_in: l.entity_in, entity_out: l.entity_out, entity_type: INCLUDE, alone: true }, 'value')).map(x => x.value)), fresh = parts(l.value).filter(v => !has.has(v));
    if (!fresh.length) await mench.takeBack(run, site, N(l.creator), N(l.id));
    await mench.writeAll(run, site, N(l.creator), fresh.map((value, i) => ({ type: INCLUDE, entity_in: l.entity_in, entity_out: l.entity_out, num: l.num, value, replaces: i ? undefined : N(l.id) }))); return 1;
  });
  return n;
}
module.exports = { LIST, lists, parts, names, sweep };
