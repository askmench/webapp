// @ts-check
// App 3895802 on mench.com, All Models: the AI models their makers shut down, and who answers in their place. What Mench is, in full: https://mench.com/about
'use strict';
/* The ledger says it of each model in two links, as it says the day one came out (@ReleasedOn), each with one value:
     @RetiredOn       the day its maker shut the model down, or says it will: 2026-12-11
     @ReplacedBy      the model that takes its place, by the number of its entity: @3895835
   Until that day the model answers as ever, and All Models says until when. From that day on it is asked nothing: an intent or a loop that
   references it, and a member who chose it in their AI Settings, are answered by the model that took its place, and where the ledger names none
   by the one its app answers with. It keeps its place on its app's list of versions: what it wrote is still an AI's, and it is never taken for
   a new model.
     @OtherModelIDs   another id its maker lists the model by ("gemini-3.1-flash-image" is gemini-nano-banana-2 as well), so that no model is
                      written twice, and a new one is known as newer
   The days are written by the loop that looks for new models, as an administrator whose loop it is (ends), and by hand. */
const born = require('../born'), { made } = require('../memory');
const { INCLUDE } = require('../ids');
const N = Number, FIELDS = ['RetiredOn', 'ReplacedBy', 'OtherModelIDs'], NAMED = /^\s*@([A-Za-z0-9_]+)/;
/** the day it is where the makers are, who say theirs in Pacific time @param {Date} [now] */
const today = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
/** a day as the ledger keeps one, or '' @param {any} v */
const dayOf = v => (/^\s*(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')) || ['', ''])[1];

/** @typedef {{ day: string, next: number, also: string }} Known  its last day, the entity of the model that takes its place, its other id */
/** Of these models, the ones whose day has come, each with the model that answers in its place: 0 where there is none. One that took a place and is
 * retired since hands it on @param {Map<number, Known>} of @param {string} day @returns {Map<number, number>} */
function over(of, day) {
  const next = (/** @type {number} */ id) => (of.get(id) || { next: 0 }).next, gone = (/** @type {number} */ id) => { const m = of.get(id); return !!m && !!m.day && m.day <= day; }, out = new Map();
  for (const id of of.keys()) if (gone(id)) {
    const seen = new Set([id]); let to = next(id);
    while (to && gone(to) && !seen.has(to)) { seen.add(to); to = next(to); }
    out.set(id, to && !gone(to) ? to : 0);
  }
  return out;
}

/** @param {{ q: Mench.Query, write?: (work: (run: Mench.Query) => Promise<any>) => Promise<any> }} at */
module.exports = ({ q, write = async () => {} }) => {
  /** every model of which the ledger says one of the three, by its entity @returns {Promise<Map<number, Known>>} */
  const all = () => made('the AI models that are retired', async () => {
    const at = await born.idsOf(q, FIELDS), [days, after, other] = FIELDS.map(h => N(at[h.toLowerCase()]) || 0), of = new Map(), fields = [days, after, other].filter(Boolean);
    const rows = fields.length ? await q(`SELECT entity_in, entity_out, value FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND type = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL ORDER BY id`, [fields, INCLUDE]) : [];
    // (whoever adds the link by hand may name the model by its handle: it is found by either)
    const named = (/** @type {any} */ v) => (NAMED.exec(String(v || '')) || ['', ''])[1].toLowerCase(), names = rows.filter(r => N(r.entity_in) === after).map(r => named(r.value)).filter(h => h && !/^\d+$/.test(h));
    const ids = new Map((names.length ? await q(`SELECT id, lower(handle) AS h FROM mench.entities WHERE lower(handle) = ANY($1)`, [names]) : []).map(u => [u.h, N(u.id)]));
    for (const r of rows) {
      const id = N(r.entity_out), field = N(r.entity_in), m = of.get(id) || { day: '', next: 0, also: '' }; of.set(id, m);
      if (field === days) m.day = dayOf(r.value); else if (field === other) m.also = String(r.value || '').trim().toLowerCase(); else m.next = /^\d+$/.test(named(r.value)) ? N(named(r.value)) : ids.get(named(r.value)) || 0;
    }
    return of;
  });
  /** the ones whose day has come, each with who answers in its place */
  const off = async () => over(await all(), today());
  /** the other id each of these goes by: the id its app lists it under → the other @param {{ id: number, model: string }[]} rows @returns {Promise<Map<string, string>>} */
  const also = async rows => { const of = await all(); return new Map(rows.map(v => [String(v.model).toLowerCase(), (of.get(v.id) || { also: '' }).also]).filter(x => x[1]).map(x => [x[0], x[1]])); };
  /** What a maker's own list says of the end of the models its app lists, written where the ledger does not say so yet: the day the list gives of one
   * (`last`), or today for one it has no more (`still`) and that the maker does not know by its id (`gone`). A list that says the day of each
   * (`days`) ends none without one @param {{ id: number }} site @param {{ id: number }} me @param {{ id: number, handle: string, name: string, model: string }[]} rows
   * @param {{ offered: { id: string, last?: string }[], days?: boolean, still: (id: string) => boolean, gone: (id: string) => Promise<boolean> }} list */
  async function ends(site, me, rows, { offered, days = false, still, gone }) {
    const field = N((await born.idsOf(q, FIELDS)).retiredon) || 0, known = await all(), out = []; if (!field) return out;
    for (const v of rows) {
      const had = (known.get(v.id) || { day: '' }).day, m = offered.find(x => String(x.id) === v.model);
      const day = m ? m.last || '' : (!had || had > today()) && !days && !still(v.model) && await gone(v.model) ? today() : '';
      if (day && day !== had) out.push({ id: v.id, handle: v.handle, name: v.name, model: v.model, day });
    }
    if (out.length) await write(async run => { for (const e of out) {
      const [old] = await run(`SELECT id FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL ORDER BY id + 0 DESC LIMIT 1`, [field, e.id, INCLUDE]);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7)`, [site.id, me.id, INCLUDE, field, e.id, e.day, old ? old.id : null]);
    } });
    return out;
  }
  /** ...said to a reader of one model's page, or null where it has no last day: { day, over, next: { handle, name } }  @param {number} id */
  async function said(id) {
    const m = (await all()).get(N(id)); if (!m || !m.day) return null;
    const gone = await off(), next = gone.has(N(id)) ? gone.get(N(id)) : m.next, [u] = next ? await q(`SELECT handle, name FROM mench.entities WHERE id = $1`, [next]) : [];
    return { day: m.day, over: gone.has(N(id)) || undefined, next: u ? { handle: u.handle, name: u.name || u.handle } : undefined };
  }
  return { all, off, also, ends, said };
};
Object.assign(module.exports, { FIELDS, today, dayOf, over });
