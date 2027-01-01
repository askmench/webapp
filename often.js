// @ts-check
// https://mench.com/@7885069 Numbers That Decide
// How often: so many times in an hour, for each member (or address, or connection). What Mench is: https://mench.com/about
//
//   const intents = often(30);  if (!intents(me.id)) throw …      may they once more? then it is counted
//   intents(id, 5)              another most, this time
//   intents.did(id)             when they did, within the hour: a list of times
//   intents.back(id)            the last one is not counted after all
//   often(30, { of: { type: INTENT, app: 'tasks' } })      what they wrote on Mench by which it is known what they did before this server was there
'use strict';
/* What somebody did is counted in this server's memory, and forgotten an hour later. An update of the site ends one server and begins another, many times a day. The new one asks none that was there before it: what somebody
   wrote within the hour stands on Mench, and is counted from there as the server starts, and once more when the one before it has ended (look; server.js). That is a little more or less than was counted then, since one
   press may write two things. What leaves nothing on Mench (a code that was wrong, a search, a page somebody looked at) is counted from the start of each server: nobody's doing is written down to be counted.

     type     which interactions say it, by their type            app     through which apps, by the handle each was born with; `not`: through any but these, and not by the server itself, which names no app
     anew     true: only what takes the place of something, false: only what does not         whom    whose doing it is, where not of whoever wrote it: 'entity_in'
     as       what it is counted under, where not under their number                          or, in place of all these, a question of its own: q → [{ who, at }], `at` in milliseconds */
const mench = require('./interactions');
const HOUR = 3600000, MOST = 10000;
/** @typedef {{ type: number | number[], app?: string | string[], not?: string[], anew?: boolean, whom?: string, as?: (who: number) => string | number }} Of */
/** @typedef {(q: Mench.Query) => Promise<{ who: any, at: any }[]>} Asks */
/** @type {{ of: (Of | Asks)[], times: Map<string | number, number[]>, did: (who: string | number) => number[] }[]} */ const known = [];
const list = (/** @type {any} */ x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]), N = Number;

/** What was done within the last hour, as Mench has it, for every count that says by what. Where a server has counted more itself, that stands. How many of whom something is known by it
    @param {Mench.Query} q @param {(q: Mench.Query, born: string[]) => Promise<Record<string, any>>} idsOf @returns {Promise<number>} */
async function look(q, idsOf) {
  const asks = known.flatMap(x => x.of.map(of => ({ x, of }))), plain = /** @type {{ x: any, of: Of }[]} */ (asks.filter(a => typeof a.of !== 'function')), ids = await idsOf(q, [...new Set(plain.flatMap(a => [...list(a.of.app), ...list(a.of.not)]))]), id = (/** @type {string} */ h) => N(ids[h.toLowerCase()]) || -1;
  const found = /** @type {Map<any, Map<string | number, number[]>>} */ (new Map()), put = (/** @type {any} */ x, /** @type {string | number} */ who, /** @type {number} */ at, n = 1) => { const of = found.get(x) || new Map(), had = of.get(who) || []; found.set(x, of); of.set(who, [...had, ...Array(Math.max(0, Math.min(n, MOST - had.length))).fill(at)]); };
  for (const whom of new Set(plain.map(a => a.of.whom || 'entity_creator'))) { const these = plain.filter(a => (a.of.whom || 'entity_creator') === whom);
    const rows = await mench.interactions(q, { entity_type: [...new Set(these.flatMap(a => list(a.of.type)))], if: `c.time > now() - interval '1 hour'`, by: '1, 2, 3, 4, 5' },
      `c.${whom === 'entity_in' ? 'entity_in' : 'entity_creator'} AS who, coalesce(c.entity_app, 0) AS app, c.entity_type AS type, c.replaces IS NOT NULL AS anew, floor(extract(epoch FROM c.time) / 60) * 60000 AS at, count(*) AS n`, '5');
    for (const { x, of } of these) { const types = new Set(list(of.type).map(N)), app = of.app && new Set(list(of.app).map(id)), not = new Set(list(of.not).map(id));
      for (const r of rows) if (r.who !== null && types.has(N(r.type)) && (!app || app.has(N(r.app))) && !(of.not && (!N(r.app) || not.has(N(r.app)))) && (of.anew === undefined || of.anew === r.anew)) put(x, of.as ? of.as(N(r.who)) : N(r.who), N(r.at), N(r.n)); } }
  for (const { x, of } of asks) if (typeof of === 'function') for (const r of await of(q)) put(x, N(r.who), N(r.at));
  let n = 0; for (const [x, by] of found) for (const [who, was] of by) if (was.length > x.did(who).length) { x.times.set(who, was); n++; } return n;
}
/** @param {number | (() => number)} [most] how many: a number, or what gives it (a number of Mench is read each time, numbers.js) @param {{ span?: number, now?: () => number, of?: Of | Asks | (Of | Asks)[] }} [how] */
function often(most = Infinity, { span = HOUR, now = Date.now, of } = {}) {
  /** @type {Map<string | number, number[]>} */ const times = new Map();
  /** @param {string | number} who */
  const did = who => { const t = now(); return (times.get(who) || []).filter(x => t - x < span); };
  /** @param {string | number} who @param {number | (() => number)} [upTo] @param {number} [n] how many at once */
  const may = (who, upTo = most, n = 1) => {
    const t = now(), had = did(who); if (had.length >= (typeof upTo === 'function' ? upTo() : upTo)) return false;
    if (times.size > 5000) for (const [k, v] of times) if (t - v[v.length - 1] >= span) times.delete(k);
    times.set(who, [...had, ...Array(n).fill(t)]); return true;
  };
  /** @param {string | number} who */
  const back = who => { const had = did(who).slice(0, -1); if (had.length) times.set(who, had); else times.delete(who); };
  if (of) known.push({ of: list(of), times, did });
  return Object.assign(may, { did, back });
}
module.exports = Object.assign(often, { look });
