// @ts-check
// App 7687070 on mench.com: Payroll (@Payroll). What stood when: a payroll says what stood on the day it was paid. What Mench is, in full: https://mench.com/about
'use strict';
/* A payroll is worked out each time it is opened, and nothing of it is kept apart. So that one that was paid stays as it was, everything in it is read as it stood when it closed: the last moment of its
   pay day, or the moment somebody marked it as paid, where that came first. What is approved, changed or taken back later counts from the next one on.

     closes(period, zone)       that moment; `period.paid` is when it was marked as paid
     spells(q, ids, states)     when each of these intents stood in one of these states, and who put it there: Map(intent → [{ state, from, until, by, id }], the oldest first)
     joined(spells, states, …)  several states that say the same, as one: those that follow each other at once are one long spell
     where(spells, x)           in which period something is paid that was finished, or approved, in these spells
     says(q, ids)               every reference each of these intents ever had to an entity, with when it was written and when it was taken back
     stood(interactions, …)           those of them that counted at a moment */
const mench = require('../interactions'), zones = require('../zones'), { wasPut, putOn } = require('../listed'), { addDays } = require('./7687070.skill');
const { INCLUDE } = require('../ids');
const N = Number, ms = (/** @type {any} */ t) => (t instanceof Date ? t.getTime() : Date.parse(t));
/** @typedef {{ start: string, end: string, pay: string, paid?: number }} Period */
/** @typedef {{ state: number, from: number, until: number, by: number, id: number }} Spell */
/** @typedef {{ id: number, by: number, at: number, gone: { id: number, by: number, at: number } | null }} Said an interaction, and the one that took it back */

/** @param {Period} p @param {string} zone */
const closes = (p, zone) => Math.min(zones.startOf(addDays(p.pay, 1), zone), p.paid || Infinity);

/** In which period something is paid: the one it was finished in, by its first spell that still stood when that period closed. So nothing is paid twice, whatever is opened again later. `since`: for what is
    approved, the moment it was logged: it is paid in the period of that day where it was approved before that one closed, and otherwise in the one it was approved in
    @param {Spell[]} list @param {{ of: (at: number) => Period, shut: (p: Period) => number, since?: number, counts?: (s: Spell) => boolean }} x @returns {{ period: Period, spell: Spell } | null} */
function where(list, { of, shut, since, counts = () => true }) {
  for (const s of list) { if (!counts(s)) continue;
    let p = of(since === undefined ? s.from : since); if (since !== undefined && s.from > shut(p)) p = of(s.from);
    if (s.until > shut(p) || s.until === Infinity) return { period: p, spell: s }; }
  return null;
}
/** Those spells of a list that stood in one of these states, where whoever put it there counts. One that takes the place of another at once goes on with it, by whoever said the first, where `goes` says that whoever put it there may: what
    was approved, and then paid, was approved all along @param {Spell[]} list @param {number[]} states @param {(s: Spell) => boolean} [counts] @param {(s: Spell) => boolean} [goes] @returns {Spell[]} */
function joined(list, states, counts = () => true, goes = counts) {
  const out = /** @type {Spell[]} */ ([]), ATONCE = 5000;      // (the one is taken back and the other written in one go, a few thousandths of a second apart)
  for (const s of list) { if (!states.includes(s.state)) continue; const last = out[out.length - 1], on = !!last && s.from - last.until < ATONCE; if (on && goes(s)) last.until = Math.max(last.until, s.until); else if (!on && counts(s)) out.push({ ...s }); }
  return out;
}
/** the spell something stood in at a moment, or in the end (`at`: Infinity) @param {Spell[]} list @param {number} at @param {(s: Spell) => boolean} [counts] */
const standing = (list, at, counts = () => true) => [...list].reverse().find(s => counts(s) && s.from <= at && (s.until > at || s.until === Infinity)) || null;

const gone = `(SELECT json_build_object('id', v.id, 'by', v.entity_creator, 'at', floor(extract(epoch FROM v.time) * 1000)) FROM mench.interactions v WHERE v.replaces = c.id ORDER BY v.id LIMIT 1) AS gone`;
/** @param {any} r @returns {Said} */
const saidOf = r => ({ id: N(r.id), by: N(r.creator), at: ms(r.time), gone: r.gone ? { id: N(r.gone.id), by: N(r.gone.by), at: N(r.gone.at) } : null });

/** @param {Mench.Query} q @param {number[]} ids @param {number[]} states @returns {Promise<Map<number, Spell[]>>} */
async function spells(q, ids, states) {
  const out = new Map(ids.map(id => [N(id), /** @type {Spell[]} */ ([])])); if (!ids.length || !states.length) return out;
  for (const r of await mench.interactions(q, { intent_in: ids, if: `c.intent_out = c.intent_in AND ${wasPut('c', ':states::bigint[]')}`, given: { states } }, `c.id, c.intent_in, c.entity_creator AS creator, c.time, ${putOn('c')} AS state, ${gone}`, 'c.id')) {
    const s = saidOf(r), until = s.gone ? s.gone.at : Infinity; if (until > s.at) out.get(N(r.intent_in)).push({ state: N(r.state), from: s.at, until, by: s.by, id: s.id }); }      // (one written anew under another type was taken back at the very moment it was written)
  return out;
}
/** @param {Mench.Query} q @param {number[]} ids @param {number[]} [of] these entities alone @returns {Promise<Map<number, (Said & { type: number, u: number, v: string })[]>>} */
async function says(q, ids, of) {
  const out = new Map(ids.map(id => [N(id), /** @type {any[]} */ ([])])); if (!ids.length) return out;
  for (const r of await mench.interactions(q, { intent_in: ids, entity_in: of || mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, `c.id, c.intent_in, c.entity_creator AS creator, c.time, c.entity_type AS type, c.entity_in, c.value, ${gone}`, 'c.id'))
    out.get(N(r.intent_in)).push({ ...saidOf(r), type: N(r.type), u: N(r.entity_in), v: String(r.value || '').trim() });
  return out;
}
/** What an amount set for each of these people was, whenever: Map(person → [{ …, v }]) @param {Mench.Query} q @param {number} field @param {number} space @param {number[]} people @returns {Promise<Map<number, (Said & { v: string })[]>>} */
async function setFor(q, field, space, people) {
  const out = new Map(); if (!field || !people.length) return out;
  for (const r of await mench.interactions(q, { entity_type: INCLUDE, entity_in: field, entity_out: people, num: space, intent_in: mench.NONE, intent_out: mench.NONE }, `c.id, c.entity_out, c.entity_creator AS creator, c.time, c.value, ${gone}`, 'c.id')) out.set(N(r.entity_out), [...(out.get(N(r.entity_out)) || []), { ...saidOf(r), v: String(r.value || '').trim() }]);
  return out;
}
/** Those that counted at a moment. `hand`: whose word counts whenever it was said (who runs the project); anybody else's only where it was said before `before`, the interaction that approved it
    @template {Said} T @param {T[]} list @param {{ at?: number, hand?: (by: number, interaction: number) => boolean, before?: number }} x @returns {T[]} */
const stood = (list, { at = Infinity, hand = () => true, before = 0 }) => {
  const holds = (/** @type {{ id: number, by: number, at: number }} */ c) => c.at <= at && (c.id < before || hand(c.by, c.id));
  return list.filter(c => holds(c) && !(c.gone && (c.gone.at <= c.at || holds(c.gone))));
};
module.exports = { closes, joined, where, standing, spells, says, setFor, stood };
