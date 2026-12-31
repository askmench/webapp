// @ts-check
// App 5736774 on mench.com: Profile (@Profile). What anybody may read of an entity beside its name and its description: where it is, and the facts said of it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What is said of an entity stands on a link that places it under a field, as the value of that link, and most of it is for that entity itself and whoever may read private values: an address, a setting, what a connection
   brought in. What anybody may read stands under a field of the list @Facts: how many people live in a country, how large it is, when a company began. The page of an entity shows those under its description, in the
   order of that list, and an AI model is told them. What the list says of a field is what its numbers count: km², m.

     "41651653"            a number, a day, an address: whichever type of data the field stands under
     "@3923" "@7 @12"      another entity, or several, each by its number: it is shown by its name, and leads there

   Where an entity is, is said by a link of the type Locate Entity: Vancouver is in British Columbia, that in Canada, that on Earth. The page shows the last three of those. A home a connection brought in lies in its city by such a link
   too (apps/3900164.places.js), and that is told to those alone who read the connection: whoever asks here for a record of one asks for them.

     fields(q)      the fields of the list, in its order: [{ id, handle, name, holds: the type of its data, and what its numbers count }]
     above(q, id)   the numbers of what it lies in, the nearest first
     of(q, id)      { where: [{ handle, name, cover }], facts: [{ handle, name, holds, value, to: [{ handle, name, cover }] }] }
     told(q, id)    the same as an AI model is told it: [{ field, value }]
     rank(q, u)     as SQL, how well known the entity `u` is, the smaller the better: its number on a list of @Encyclopedia, a million divided by how many Wikipedias write of it. Nothing for one that stands on none */
const mench = require('../interactions'), entities = require('../entities'), { idsOf } = require('../born'), { made } = require('../memory');
const { INCLUDE, LOCATE_ENTITY } = require('../ids'), /** @type {Record<number, string>} */ KIND = /** @type {any} */ (require('./4592')).KIND, { UNDER } = require('../listorder');
const N = Number, FAR = 8, SHOWN = 3;

/** @param {Mench.Query} q @returns {Promise<{ id: number, handle: string, name: string, holds: string }[]>} */
const fields = q => made('the fields anybody may read', async () => {
  const at = await idsOf(q, ['Facts']), list = at.facts ? await entities.under(q, N(at.facts)) : [], ids = list.map(f => f.id);
  const types = new Map((ids.length ? await mench.links(q, { entity_in: Object.keys(KIND).map(N), entity_out: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out', 'l.id') : []).map(l => [N(l.entity_out), KIND[N(l.entity_in)]]));
  return list.map(f => ({ id: f.id, handle: f.handle, name: f.name, holds: [types.get(f.id) || 'text', f.value].filter(Boolean).join(' ') }));
});

// what an entity lies in, the nearest first: the nearest is what one link says of it, and the next is what that lies in
const ABOVE = `WITH RECURSIVE up(id, far) AS (SELECT $1::bigint, 0 UNION ALL SELECT x.entity_in, up.far + 1 FROM up JOIN LATERAL (SELECT l.entity_in FROM mench.active_links l WHERE l.entity_out = up.id AND l.entity_type = ${LOCATE_ENTITY} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 1) x ON true WHERE up.far < ${FAR})`;
/** @param {Mench.Query} q @param {number} id @returns {Promise<number[]>} */
const above = async (q, id) => (await q(`${ABOVE} SELECT id FROM up WHERE far > 0 AND id <> $1 ORDER BY far`, [id])).map(r => N(r.id));

/** @param {Mench.Query} q @param {number} id @returns {Promise<{ where: any[], facts: any[] }>} */
async function of(q, id) {
  const list = await fields(q), place = new Map(list.map((f, i) => [f.id, i]));
  const [said, up] = await Promise.all([
    list.length ? mench.links(q, { entity_out: id, entity_in: [...place.keys()], entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.entity_in, l.value', 'l.id') : [],
    q(`${ABOVE} SELECT u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM up JOIN mench.active_entities u ON u.id = up.id WHERE up.far > 0 AND up.id <> $1 ORDER BY up.far DESC`, [id])]);
  const named = [...new Set(said.flatMap(s => [...String(s.value).matchAll(/@(\d+)/g)].map(m => N(m[1]))))], by = new Map((named.length ? await mench.entities(q, { id: named }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
  return { where: up.slice(-SHOWN).map(u => ({ handle: u.handle, name: u.name, cover: u.cover })),
    facts: said.map(s => ({ f: list[place.get(N(s.entity_in)) ?? 0], at: place.get(N(s.entity_in)) ?? 0, value: String(s.value) })).sort((a, b) => a.at - b.at)
      .map(({ f, value }) => { const to = /^@\d+(\s+@\d+)*$/.test(value) ? value.split(/\s+/).map(v => by.get(N(v.slice(1)))).filter(Boolean) : null; return /** @type {any} */ ({ handle: f.handle, name: f.name, holds: f.holds, ...(to ? { value: '', to } : { value }) }); }).filter(f => f.value || f.to.length) };
}

/** @param {Mench.Query} q @param {number} id */
async function told(q, id) {
  const { where, facts } = await of(q, id), [l] = where.length ? await mench.entities(q, { id: LOCATE_ENTITY }, `coalesce(nullif(name, ''), handle) AS name`) : [];
  return [...(l ? [{ field: String(l.name), value: where.map(u => '@' + u.handle).join(', ') }] : []), ...facts.map(f => ({ field: f.name, value: f.to ? f.to.map(u => '@' + u.handle).join(', ') : f.value + (f.holds.includes(' ') ? ' ' + f.holds.slice(f.holds.indexOf(' ') + 1) : '') }))];
}

/** @param {Mench.Query} q @param {string} u */
async function rank(q, u) {
  const kinds = await made('the kinds of what everybody knows', async () => { const at = await idsOf(q, ['Encyclopedia']); return at.encyclopedia ? (await mench.links(q, { entity_in: N(at.encyclopedia), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', UNDER('l'))).map(r => N(r.id)) : []; });
  return kinds.length ? `(SELECT min(r.num) FROM mench.active_links r WHERE r.entity_out = ${u}.id AND r.entity_in = ANY('{${kinds.join(',')}}'::bigint[]) AND r.entity_type = ${INCLUDE} AND r.num > 0 AND r.intent_in IS NULL AND r.intent_out IS NULL)` : 'NULL::bigint';
}
module.exports = { fields, above, of, told, rank };
