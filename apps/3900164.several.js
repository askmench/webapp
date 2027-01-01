// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors). A field in which an app says several things of one: the pictures of a home, how it stands on each booking site, the other emails of a guest.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An app says such things together, in one text. On Mench each is a link of its own from the field to the home or the guest, and where there is more than one its number is its place among them. Which fields these are, Mench
   says, as of any list that says several things of one entity: they stand under @SaidOneByOne, and what that link says is the mark that stands between two of them, a comma, or ↵ where each has a line of its own (onebyone.js).
   And where each is said of something a choice offers (3900164.pmsmodel.js, SAYS_OF: how a listing stands, on each of its channels), its line begins with what that is called, and the link names it by its number:
   "Airbnb: COMPLETED, APPROVED" is two links, "@19976 COMPLETED" and "@19976 APPROVED".

   What has parts of its own, such as a block of nights (from, to, why), is said in a field for each part, and the number says which block each is of. Its adapter numbers them: { each: [{ n, text }] } in place of a text.

     read(q, fields)         how each of these fields is read and written, by its number: a Way. fields: [{ id, by, names }]
     split(way, v)           what an app says, one by one: [{ n, text }]. What stands alone has no number
     join(way, rows)         the same as the app says it, from what its links hold: [{ n, text }]
     gather(several, rows)   links, with those of one such field, one thing and one writer made one: its value is what join gives, `each` what they say
     part(c)                 what was written together before its field stood on that list, each in a link of its own. At a start of the server, some at a time. (A field with no mark is parted as any list: onebyone.js, sweep) */
const mench = require('../interactions'), entities = require('../entities'), { INCLUDE } = require('../ids'), { LINE, cut } = require('../onebyone');
const N = Number, AT_ONCE = 10, low = (/** @type {any} */ s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();
/** @typedef {{ n?: number, text: string }} One */
/** @typedef {{ by: string, names: number, find: (name: string) => number, name: (id: number) => string }} Way `by`: the mark that stands between two of them. `names`: the choice each is said of something of, 0 for none */

/** @param {Mench.Query} q @param {{ id: number, by?: string, names?: number }[]} fields @returns {Promise<Map<number, Way>>} */
async function read(q, fields) {
  const of = [...new Set(fields.map(f => N(f.names)).filter(Boolean))], now = new Map(), /** @type {Map<number, Map<string, number>>} */ ever = new Map(of.map(id => [id, new Map()])), is = (/** @type {number} */ list, /** @type {any} */ name, /** @type {number} */ id) => { const at = /** @type {Map<string, number>} */ (ever.get(list)), w = low(name); if (w && !at.has(w)) at.set(w, id); };
  const all = of.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: of, entity_type: INCLUDE, alone: true }, 'l.entity_in AS list, l.entity_out AS id, u.name', 'l.id') : []; for (const r of all) { is(N(r.list), r.name, N(r.id)); now.set(N(r.id), String(r.name || '')); }
  const names = all.length ? await entities.called(q, [...now.keys()]) : new Map(); for (const r of all) for (const n of names.get(N(r.id)) || []) is(N(r.list), n, N(r.id));      // (of two that go by one name the first is it, and what one is called today goes before what another was: as an import finds them)
  return new Map(fields.map(f => [N(f.id), { by: String(f.by || '').trim(), names: N(f.names) || 0, find: name => (ever.get(N(f.names)) || new Map()).get(low(name)) || 0, name: id => now.get(N(id)) || '' }]));
}
/** @param {Way} way @param {any} v @returns {One[]} */
function split(way, v) {
  if (v && typeof v === 'object' && Array.isArray(v.each)) return v.each;
  const all = cut(v, way.by).flatMap(line => {
    const at = way.names ? line.indexOf(': ') : -1, id = at > 0 ? way.find(line.slice(0, at)) : 0; return id ? line.slice(at + 2).split(', ').map(w => '@' + id + ' ' + w) : [line]; });
  return all.map((text, i) => (all.length > 1 ? { n: i + 1, text } : { text }));
}
/** @param {Way} way @param {{ n?: any, text: string }[]} rows */
function join(way, rows) {
  /** @type {string[]} */ const said = []; let last = '';
  for (const r of [...rows].sort((a, b) => N(a.n || 0) - N(b.n || 0))) {
    const m = way.names ? /^@(\d+) ([^]*)$/.exec(r.text) : null, who = m ? way.name(N(m[1])) || m[1] : '';
    if (m && who === last) said[said.length - 1] += ', ' + m[2]; else said.push(m ? who + ': ' + m[2] : r.text); last = who;
  }
  return said.join(way.by === LINE ? '\n' : way.by + ' ');
}
/** @template {{ entity_in: any, entity_out: any, creator: any, value: any, num: any }} T @param {Map<number, Way>} several @param {T[]} rows the newest first or last, as they were asked for @returns {(T & { each?: One[] })[]} */
function gather(several, rows) {
  /** @type {any[]} */ const out = [], by = new Map(); if (!several.size) return rows;
  for (const r of rows) {
    if (!several.has(N(r.entity_in)) || !r.value) { out.push(r); continue; }
    const key = [r.entity_in, r.entity_out, r.creator].join(), had = by.get(key), x = { n: N(r.num) || 0, text: String(r.value) };
    if (had) had.each.push(x); else { const one = { ...r, each: [x] }; by.set(key, one); out.push(one); }
  }
  for (const r of by.values()) { r.each.sort((/** @type {any} */ a, /** @type {any} */ b) => a.n - b.n); r.value = join(/** @type {Way} */ (several.get(N(r.entity_in))), r.each); }
  return out;
}
/** @param {{ q: Mench.Query, several: Map<number, Way>, write: (work: (run: any) => Promise<any>) => Promise<any>, add: any, rest?: () => Promise<any> }} c `several`: those whose adapter writes them as a text. How the import writes: apps/3900164.pmsimport.js
    @returns {Promise<{ parted: number, interactions: number }>} */
async function part({ q, several, write, add, rest = async () => {} }) {
  const out = { parted: 0, interactions: 0 };
  for (const [field, way] of several) for (let last = 0; way.by;) {
    const rows = await mench.links(q, { entity_in: field, entity_out: mench.SOME, entity_type: INCLUDE, num: mench.NONE, alone: true, id: { over: last }, if: way.names ? `l.value LIKE '%: %' AND l.value !~ '^@[0-9]+ '` : 'position(:mark in l.value) > 0', given: way.names ? {} : { mark: way.by === LINE ? '\n' : way.by } },
      'l.id, l.entity_out AS obj, l.entity_creator AS creator, l.value, (SELECT c.entity_domain FROM mench.interactions c WHERE c.id = l.id) AS site', 'l.id', AT_ONCE); if (!rows.length) break; last = N(rows[rows.length - 1].id);
    const todo = rows.map(r => ({ id: N(r.id), obj: N(r.obj), site: N(r.site), by: N(r.creator), its: split(way, r.value), was: r.value })).filter(r => r.its.length && (r.its.length > 1 || r.its[0].text !== r.was)); if (!todo.length) continue;
    const wrote = await write(async run => {
      const still = new Set((await mench.links(run, { id: todo.map(r => r.id) }, 'l.id')).map(l => N(l.id))), who = new Map(); let n = 0, interactions = 0;
      for (const r of todo) { if (!still.has(r.id)) continue; n++; const k = r.site + ' ' + r.by, of = who.get(k) || who.set(k, { site: r.site, by: r.by, rows: [] }).get(k); of.rows.push(...r.its.map((x, i) => ({ t: INCLUDE, a: field, b: r.obj, v: x.text, n: x.n ?? null, d: i ? undefined : r.id }))); }
      for (const x of who.values()) interactions += (await add(run, x.site, x.by, x.rows)).interactions; return { n, interactions };
    });
    out.parted += wrote.n; out.interactions += wrote.interactions; await rest();
  }
  return out;
}
module.exports = { read, split, join, gather, part };
