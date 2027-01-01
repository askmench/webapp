// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors). What a word an app gives names on Mench: a currency, a language.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What a booking is paid in is one of @Currencies, and what a guest speaks is some of @Languages: entities Mench holds, whatever word an app has for them (CAD, en-CA). Such a field is a choice of a whole list. The link that places it
   under @DataSingleChoice, or under @DataMultipleChoice, says which list in its value: "@8453201". What a thing says in it is where the thing stands: under the entity the word names, by a link with no value, as under any other option of
   a choice. The connection that brought the thing in writes it, and whoever reads that connection reads it: the page of a language tells nobody else who speaks it (apps/5736774.js).

   A word that names nothing on its list stands as a word under the field, and so do all of them where one does not ("en, xx"). It is looked at again at each start of the server, and has its place once Mench holds what it names.

     read(q, fields)                which fields these are ([{ id, key, many, list }], apps/3900164.pmsmodel.js) and what their lists hold: what the rest is asked of
       .at(field, text)             the entities these words name, by their numbers; null where one names nothing, or the field is no such choice
       .fieldOf(entity)             the field an entity says of whatever stands under it; 0 for one on none of these lists
       .word(entity), .name(entity) its letters on the list (CAD), and what it is called
       .asks(fields)                these fields, and with them every entity that says one of them
     said(q, lists, fields, where)  what these fields say of things, however it stands: a word for each, the newest first. A field that holds several (3900164.several.js) says them together, a line each
     sweep(c)                       places what stands as a word and names something, a few hundred at a time

   A word is known by the letters its list gives an entity, by what the entity is called, or by the letters before a dash: en-CA is English. */
const mench = require('../interactions'), entities = require('../entities'), { INCLUDE, REMOVAL } = require('../ids'), Several = require('./3900164.several');
const N = Number, AT_ONCE = 200, flat = (/** @type {any} */ v) => String(v ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** @typedef {{ id: number, key: string, many: boolean, list: number }} Listed */
/** @typedef {{ fields: Map<number, Listed & { words: Map<string, number>, all: number[] }>, at: (field: any, text: any) => number[] | null, fieldOf: (entity: any) => number, word: (entity: any) => string, name: (entity: any) => string, asks: (fields: any[]) => number[], several?: Map<number, import('./3900164.several').Way> }} Lists */

/** @param {any} q @param {Listed[]} fields @returns {Promise<Lists>} */
async function read(q, fields) {
  const own = fields.filter(f => f.id && f.list), lists = own.length ? await entities.lists(q, [...new Set(own.map(f => N(f.list)))]) : new Map();
  /** @type {Map<number, any>} */ const at = new Map(), of = new Map();
  for (const f of own) {
    const its = lists.get(N(f.list)) || [], words = new Map(), know = (/** @type {any} */ word, /** @type {number} */ id) => { const w = flat(word); if (w && !words.has(w)) words.set(w, id); };
    for (const e of its) (e.values || [e.value]).forEach((/** @type {any} */ w) => know(w, e.id)); for (const e of its) { know(e.name, e.id); know(e.handle, e.id); }      // (the letters of all come before any name: "is" is Icelandic)
    for (const e of its) if (!of.has(e.id)) of.set(e.id, { field: N(f.id), word: String(e.value || '').trim() || e.name, name: e.name });
    at.set(N(f.id), { ...f, id: N(f.id), words, all: its.map((/** @type {any} */ e) => e.id) });
  }
  const one = (/** @type {any} */ f, /** @type {string} */ word) => f.words.get(flat(word)) || (/^[a-z]{2,3}[-_]/i.test(word) && f.words.get(flat(word).split(' ')[0])) || 0;
  return { fields: at,
    at: (field, text) => { const f = at.get(N(field)); if (!f) return null; const ids = (f.many ? String(text ?? '').split(/[,;|]/) : [String(text ?? '')]).map(w => w.trim()).filter(Boolean).map(w => one(f, w)); return ids.length && ids.every(Boolean) ? [...new Set(ids)] : null; },
    fieldOf: id => (of.get(N(id)) || { field: 0 }).field, word: id => (of.get(N(id)) || { word: '' }).word, name: id => (of.get(N(id)) || { name: '' }).name,
    asks: ids => { const all = ids.map(N); return [...new Set([...all, ...all.flatMap(id => (at.get(id) || { all: [] }).all)])]; } };
}

/** [{ id, field, obj, creator, value: the word, of: the entities, where it stands under those }]: one for each field a connection says of a thing @param {any} q @param {Lists} lists @param {any[]} fields @param {{ entity_out: any, entity_creator: any }} where */
async function said(q, lists, fields, where) {
  /** @type {any[]} */ const out = [], by = new Map(); if (!fields.length) return out;
  for (const l of await mench.links(q, { entity_out: where.entity_out, entity_in: lists.asks(fields), entity_creator: where.entity_creator, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value', 'l.id DESC').then(rows => Several.gather(lists.several || new Map(), rows))) {
    const e = N(l.entity_in), field = lists.fieldOf(e), row = /** @type {any} */ ({ id: N(l.id), field: field || e, obj: N(l.entity_out), creator: N(l.creator), value: l.value }); if (!field) { out.push(row); continue; } if (l.value) continue;
    const key = field + ' ' + row.obj + ' ' + row.creator, had = by.get(key); if (had) { had.of.unshift(e); had.value = had.of.map(lists.word).join(', '); } else { by.set(key, Object.assign(row, { value: lists.word(e), of: [e] })); out.push(row); }
  }
  return out;
}

/** @param {{ q: any, lists: Lists, write: (work: (run: any) => Promise<any>) => Promise<any>, add: any, rest?: () => Promise<any> }} c how the import writes (apps/3900164.pmsimport.js)
    @returns {Promise<{ placed: number, interactions: number, left: Map<string, number> }>} how many words were placed, and the ones that name nothing, each with how many say it */
async function sweep({ q, lists, write, add, rest = async () => {} }) {
  const out = { placed: 0, interactions: 0, left: new Map() };
  for (const f of lists.fields.values()) for (let last = 0; ;) {
    const rows = await mench.links(q, { entity_in: f.id, entity_out: mench.SOME, entity_type: INCLUDE, value: mench.SOME, alone: true, id: { over: last } }, 'l.id, l.entity_out AS obj, l.entity_creator AS creator, l.value, (SELECT c.entity_domain FROM mench.interactions c WHERE c.id = l.id) AS site', 'l.id', AT_ONCE); if (!rows.length) break; last = N(rows[rows.length - 1].id);
    const todo = rows.map(r => ({ id: N(r.id), obj: N(r.obj), by: N(r.creator), site: N(r.site), names: lists.at(f.id, r.value), word: String(r.value) })); for (const r of todo) if (!r.names) out.left.set(r.word, (out.left.get(r.word) || 0) + 1);
    const go = todo.filter(r => r.names); if (!go.length) continue;
    const wrote = await write(async run => {
      const still = new Set((await mench.links(run, { id: go.map(r => r.id) }, 'l.id')).map(l => N(l.id))), there = new Set((await mench.links(run, { entity_in: [...new Set(go.flatMap(r => r.names || []))], entity_out: go.map(r => r.obj), entity_type: INCLUDE, value: mench.NONE, alone: true }, 'l.entity_in, l.entity_out, l.entity_creator AS creator')).map(l => [l.entity_in, l.entity_out, l.creator].map(N).join())), who = new Map(); let n = 0;
      for (const r of go) { if (!still.has(r.id)) continue; const fresh = (r.names || []).filter(e => !there.has([e, r.obj, r.by].join())), k = r.site + ' ' + r.by, list = who.get(k) || who.set(k, { site: r.site, by: r.by, rows: [] }).get(k); n++; list.rows.push(...(fresh.length ? fresh.map((e, i) => ({ t: INCLUDE, a: e, b: r.obj, v: null, n: null, d: i ? undefined : r.id })) : [{ t: REMOVAL, d: r.id }])); }
      let interactions = 0; for (const x of who.values()) interactions += (await add(run, x.site, x.by, x.rows)).interactions; return { n, interactions };
    });
    out.placed += wrote.n; out.interactions += wrote.interactions; await rest();
  }
  return out;
}
module.exports = { read, said, sweep };
