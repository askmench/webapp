// @ts-check
// https://mench.com/@12274 Entities
// Entities: what Mench says of an entity the code names by the handle it was born with, and of the lists that stand
// under it. What Mench is, in full: https://mench.com/about
'use strict';
/* The code holds no name, no picture, no description and no order of anything the site shows. It knows an entity by the handle it
   was born with, which never changes, and reads the rest here. `q` asks the database, or the memory (memory.js).

     named(q, handles)     { "taskstatus": entity } by the handle each was born with, in lower case
     under(q, id)          the entities under one, in the order of its followers, each once, with `value`, what the link that places it says. One that several links place there has what each
                           of them says in `values` (onebyone.js)
     tree(q, handle, deep) an entity with `kids`, what stands under it, and under those, `deep` levels down
     blocked(q, ids)       what each of these lists leaves out, by number: Map(list → Set). What is in a list is placed under it, and what is left out of it is
                           blocked from it (listed.js, leftOut)
     called(q, ids)        every name each was ever called, today's too: how a word met yesterday still finds it after a rename
     usual(q)              the choices that hold until somebody chooses another (@WhereNothingWasChosen), by their numbers: what a menu opens on, what a setting is. Where none of a menu's
                           choices stands there, the first of them holds
   An entity: { id, born, handle, name, cover, about, bio }: `about` is the first line of its description, `bio` all of it. */
const mench = require('./interactions');
const born = require('./born'), { UNDER } = require('./listorder'), { made } = require('./memory');
const { INCLUDE, ENTITY } = require('./ids'), { leftOut } = require('./listed');
const N = Number;
const shaped = r => ({ id: N(r.id), born: String(r.born || ''), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: String(r.bio || '').split('\n')[0], bio: r.bio || '', ...(r.value === undefined ? {} : { value: r.value || '' }) });

/** @param {Mench.Query} q @param {string[]} handles @returns {Promise<Record<string, any>>} */
async function named(q, handles) {
  const at = await born.idsOf(q, handles), ids = [...new Set(Object.values(at))].sort((a, b) => a - b), out = {};
  const byId = new Map((ids.length ? await mench.entities(q, { id: ids }, 'u.id, u.handle, u.name, u.cover, u.bio') : []).map(r => [N(r.id), r]));
  for (const [h, id] of Object.entries(at)) if (byId.has(id)) out[h] = shaped({ ...byId.get(id), born: h });
  return out;
}
/** @param {Mench.Query} q @param {number[]} ids @returns {Promise<Map<number, any[]>>} */
async function lists(q, ids) {
  const out = new Map(ids.map(id => [N(id), []]));
  if (ids.length) for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: ids, entity_type: INCLUDE, alone: true }, `l.entity_in AS list, u.id, u.handle, u.name, u.cover, u.bio, l.value, ${born.BORN('u')} AS born`, `l.entity_in, ${UNDER('l')}`)) { const at = out.get(N(r.list)), had = at.find(x => x.id === N(r.id)); if (!had) at.push(shaped({ ...r, value: r.value || '' })); else (had.values = had.values || [had.value]).push(r.value || ''); }
  return out;
}
const under = async (q, id) => N(id) ? (await lists(q, [N(id)])).get(N(id)) : [];
/** @param {Mench.Query} q @param {string} handle @param {number} [deep] */
async function tree(q, handle, deep = 1) {
  const root = (await named(q, [handle]))[String(handle).toLowerCase()]; if (!root) return null;
  for (let level = [root], d = 0; d < deep && level.length; d++) { const got = await lists(q, level.map(x => x.id)); for (const x of level) x.kids = got.get(x.id); level = level.flatMap(x => x.kids); }
  return root;
}
/** @param {Mench.Query} q @param {number[]} ids @returns {Promise<Map<number, Set<number>>>} */
async function blocked(q, ids) {
  const out = new Map(ids.map(id => [N(id), new Set()]));
  if (ids.length) for (const r of await mench.links(q, { if: leftOut('l', 'ANY(:ids::bigint[])'), given: { ids: ids.map(N) } }, 'l.entity_in AS list, l.entity_out AS id')) out.get(N(r.list)).add(N(r.id));
  return out;
}
/** @param {Mench.Query} q @param {number[]} ids @returns {Promise<Map<number, string[]>>} */
async function called(q, ids) {
  const out = new Map(ids.map(id => [N(id), []]));
  if (ids.length) for (const r of await mench.interactions(q, { entity_in: ids, entity_type: ENTITY, entity_out: mench.NONE, intent_in: mench.NONE, value: mench.SOME }, `DISTINCT c.entity_in AS id, split_part(c.value, E'\n', 3) AS name`)) {
    const at = out.get(N(r.id)), name = String(r.name || '').replace(/\s+/g, ' ').trim(); if (at && name) at.push(name); }
  return out;
}
/** @param {Mench.Query} q @returns {Promise<Set<number>>} */
const usual = q => made('the choices that hold where nothing was chosen', async () => { const list = await born.idOf(q, 'WhereNothingWasChosen'); return new Set((list ? await mench.links(q, { entity_in: list, entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.entity_out') : []).map(r => N(r.entity_out))); });
module.exports = { named, lists, under, tree, blocked, called, usual, shaped };
