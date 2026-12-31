// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors). Which city a home lies in, as Mench has the places of the world.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A listing comes in with its address in words: a city, a state or a province, a country. Each of these is an entity on Mench, and each lies in the next, by a link of the type Locate Entity. So a home lies in its city by one such link, and
   from there the links lead on to its province and its country. What holds in a place is found by going up from the home, and no word is compared again: the law Genie AI keeps to (apps/9347229.js), and what changed in it.

     finder(q)                a function (city, state, country) that says the nearest of the three Mench holds, by its number: the city, else the state or the province, else the country; 0 where it holds none. Each is looked up once
     due(homes, links, by)    which links are missing, and which takes the place of another. Pure
     lay(q, c, homes)         writes those: at the end of each run of the import that read listings, and at the first look at the listings after each start of the server (glance, apps/3900164.js)

   A country and a state go by their name, or by the letters ISO has for them (@ISOCode: US, and CA-BC, of which a state says the last part); a city by its name, among those that lie in its state. Where Mench does not hold a city
   its homes lie in the state, until somebody adds it.

   The link is written by the connection that brought the home in, as everything else of it is, and is read by whoever reads that connection: the page of a city shows nobody else which homes lie there (apps/5736774.js). Where
   somebody said by hand where a home lies, that stands. */
const mench = require('../interactions'), { idsOf } = require('../born'), { INCLUDE, REMOVAL, LOCATE_ENTITY: LIES } = require('../ids');
const N = Number, AT_ONCE = 100, flat = (/** @type {any} */ v) => String(v ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The one of these places that some words name: by its name, or by its letters. Pure @param {{ id: number, name: string, codes: string[] }[]} places @param {any} words */
const called = (places, words) => { const w = flat(words), code = String(words ?? '').trim().toUpperCase(); return (w && (places.find(p => flat(p.name) === w) || places.find(p => p.codes.includes(code)))) || null; };
/** Which links are to be written @param {{ id: number, at: number }[]} homes where each lies, 0 where that is not known @param {{ id: number, home: number, at: number, by: number }[]} links what stands of them
    @param {number[]} by the connection, and those that were made to the same account before it @returns {{ home: number, at: number, old: number }[]} `old`: the link this one takes the place of; `at` 0: it is only taken back */
function due(homes, links, by) {
  const out = [];
  for (const h of homes) {
    const its = links.filter(l => l.home === h.id), own = its.filter(l => by.includes(l.by)), at = its.length > own.length ? 0 : h.at, same = own.find(l => l.at === at), rest = own.filter(l => l !== same);      // (somebody said it by hand: the connection says nothing)
    if (at && !same) out.push({ home: h.id, at, old: rest.length ? /** @type {any} */ (rest.shift()).id : 0 }); for (const l of rest) out.push({ home: h.id, at: 0, old: l.id });
  }
  return out;
}

/** Which place a home lies in: of(city, state, country) @param {any} q */
function finder(q) {
  /** @type {Map<string, any>} */ const held = new Map(), once = (/** @type {string} */ key, /** @type {() => Promise<any>} */ work) => { if (!held.has(key)) held.set(key, work()); return held.get(key); };
  const coded = async (/** @type {any[]} */ rows) => {
    const at = N((await idsOf(q, ['ISOCode'])).isocode), ids = rows.map(r => N(r.id)), codes = new Map(at && ids.length ? (await mench.links(q, { entity_in: at, entity_out: ids, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.entity_out, l.value')).map(l => [N(l.entity_out), String(l.value).split(',').map(c => (c.trim().split('-').pop() || '').toUpperCase())]) : []);
    return rows.map(r => ({ id: N(r.id), name: r.name, codes: codes.get(N(r.id)) || [] }));
  };
  const under = (/** @type {number} */ id, /** @type {number} */ type) => once(type + ':' + id, async () => (id ? coded(await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: type, alone: true }, `u.id, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id')) : []));
  return (/** @type {any} */ city, /** @type {any} */ state, /** @type {any} */ country) => once([city, state, country].map(flat).join('|'), async () => {
    const land = called(await under(N((await idsOf(q, ['Countries'])).countries), INCLUDE), country), region = land && called(await under(land.id, LIES), state), town = land && called(await under((region || land).id, LIES), city); return (town || region || land || { id: 0 }).id;
  });
}

/** Lays each of these homes in its place, by the address a connection holds of it, and says how many interactions that took @param {any} q @param {number[]} homes
    @param {{ site: number, by: number, kin: number[], field: (key: string) => number, write: (work: (run: any) => Promise<any>) => Promise<any>, add: any }} c its site, itself, those made to the same account before it, its fields, and how it writes (apps/3900164.pmsimport.js) */
async function lay(q, c, homes) {
  const all = [...new Set(homes)], keys = ['City', 'State', 'Country'].map(c.field), said = new Map(), of = finder(q), at = []; let wrote = 0; if (!all.length || keys.includes(0)) return 0;
  for (const l of await mench.links(q, { entity_creator: c.by, entity_type: INCLUDE, entity_in: keys, entity_out: all, alone: true, value: mench.SOME }, 'l.entity_in, l.entity_out, l.value')) said.set(N(l.entity_out), { ...said.get(N(l.entity_out)), [N(l.entity_in)]: l.value });
  for (const id of all) { const x = said.get(id); at.push({ id, at: x ? await of(x[keys[0]], x[keys[1]], x[keys[2]]) : 0 }); }
  for (let i = 0; i < at.length; i += AT_ONCE) {
    const some = at.slice(i, i + AT_ONCE), links = async (/** @type {any} */ run) => due(some, (await mench.links(run, { entity_type: LIES, entity_out: some.map(h => h.id), entity_in: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator', 'l.id')).map(l => ({ id: N(l.id), home: N(l.entity_out), at: N(l.entity_in), by: N(l.creator) })), [c.by, ...c.kin]);
    if ((await links(q)).length) wrote += (await c.write(async run => c.add(run, c.site, c.by, (await links(run)).map(x => (x.at ? { t: LIES, a: x.at, b: x.home, d: x.old || undefined } : { t: REMOVAL, d: x.old }))))).interactions;
  }
  return wrote;
}
module.exports = { called, due, finder, lay };
