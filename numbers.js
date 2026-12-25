// @ts-check
// The numbers Mench decides by: how often, how many, how long, how large. What Mench is, in full: https://mench.com/about
'use strict';
/* None is typed where it decides. Each is an entity on the ledger, in one of the lists under @NumbersThatDecide, and how much it is, is the
   value of the link that places it there. Whoever changes it there changes what the site does, on every server, a moment later.

     const MOST = require('./numbers')({ title: 'CharactersInTheTitleOfAnAnswer', wait: ['MinutesAnAnswerMayTake', 60000] });
     MOST.title                 the number, as the ledger has it now. Read it where it is needed, never once as a file is loaded
     ['Handle', times]          a number is kept as a person says it (minutes, MB, percent) and handed over so many times that (milliseconds, bytes, a share)
     often(() => MOST.hour)     where a function takes a number once, it is given what reads it
     numbers.live(module.exports, { get MOST() { return MAY.moved; } })      a file that hands one on: Object.assign, and it is still read each time

   A new one is laid in tray.js, with its number, and stands from the first start. One that is taken off its list, or no longer written as a number, goes on as
   the last the ledger had for it: a slip of the hand opens no door. Test Cases says which (@TestNumbersThatDecide). A test, which has no ledger, reads
   numbers.test.json: what they were on the day each was written. So does a copy to develop on (MENCH_DEV) that is older than a number. */
const born = require('./born'), { made } = require('./memory'), { INCLUDE } = require('./ids');

const LIST = 'NumbersThatDecide', N = Number, low = (/** @type {string} */ h) => String(h).toLowerCase();
/** @type {Map<string, string>} */ const asked = new Map();        // every number the code asks for, by the handle it was born with
/** @typedef {{ now: Map<string, number>, lost: string[], missing: string[] }} Read */
/** @type {Read} */ let read = { now: new Map(), lost: [], missing: [] };

// a number as a person writes it: 40, 0.5, 30,000. Anything else is none
const numberOf = (/** @type {any} */ v) => { let t = String(v ?? '').trim(); if (/^\d{1,3}(,\d{3})+(\.\d{1,9})?$/.test(t)) t = t.replace(/,/g, ''); return /^\d{1,15}(\.\d{1,9})?$/.test(t) ? N(t) : null; };
// what they were on the day each was written: for a test, and for a copy made to develop on that is older than a number
const held = () => new Map(Object.entries(require('./numbers.test.json')).map(([h, n]) => [low(h), n]));
const inTray = () => { const out = new Map(); for (const u of require('./tray').entities) for (const [, , value] of u.under || []) { const n = numberOf(value); if (n !== null) out.set(low(u.handle), n); } return out; };

/** @param {string} handle @returns {number} */
function of(handle) {
  const n = read.now.get(low(handle)); if (n !== undefined) return n;
  throw new Error('the ledger holds no number for @' + handle);
}
/** @param {Record<string, string | [string, number]>} which @returns {any} */
function numbers(which) {
  const out = {};
  for (const [key, x] of Object.entries(which)) { const [handle, times] = Array.isArray(x) ? x : [x, 1]; asked.set(low(handle), handle); Object.defineProperty(out, key, { enumerable: true, configurable: true, get: () => of(handle) * times }); }
  return out;
}

/** What the ledger says each of them is: everything on the lists, since a file may be loaded, and ask, later. @param {Mench.Query} q @returns {Promise<Read>} */
async function ask(q) {
  const list = (await born.idsOf(q, [LIST]))[low(LIST)] || 0, now = new Map(), lost = [], missing = [];
  // (its list is asked for too: that is how the memory knows that a change of one of its lines is a change of this)
  const rows = list ? await q(`SELECT l.entity_in AS list, l.entity_out AS id, ${born.BORN('u')} AS born, l.value FROM mench.links g JOIN mench.links l ON l.entity_in = g.entity_out JOIN mench.entities u ON u.id = l.entity_out
    WHERE g.entity_in = $1 AND g.type = ${INCLUDE} AND g.intent_in IS NULL AND g.intent_out IS NULL AND l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [list]) : [];
  for (const r of rows) { const n = numberOf(r.value); if (n !== null) now.set(low(r.born), n); }
  const without = [...asked.keys()].filter(h => !now.has(h));
  if (without.length) {                                        // the last the ledger ever had for one that has none today
    const ids = await born.idsOf(q, without), handleOf = new Map(without.filter(h => ids[h]).map(h => [ids[h], h]));
    if (handleOf.size) for (const r of await q(`SELECT c.entity_out AS id, c.value FROM mench.chains c WHERE c.type = ${INCLUDE} AND c.entity_out = ANY($1::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL AND c.value ~ '^\\s*[0-9]' ORDER BY c.id`, [[...handleOf.keys()]])) {
      const h = handleOf.get(N(r.id)) || '', n = numberOf(r.value); if (n === null) continue; if (!now.has(h)) lost.push(asked.get(h) || h); now.set(h, n); }
    const laid = new Map([...(process.env.MENCH_DEV ? held() : []), ...inTray()]); for (const h of without) if (!now.has(h)) { if (laid.has(h)) now.set(h, laid.get(h)); else missing.push(asked.get(h) || h); }
  }
  return { now, lost, missing };
}
/** Read them, or take them as they are kept: asked of the database again only once a chain changed one of them. @param {Mench.Query} q */
async function look(q) { read = await made('the numbers the site decides by', () => ask(q)); return state(); }
const state = () => ({ asked: asked.size, held: asked.size - read.lost.length - read.missing.length, lost: read.lost, missing: read.missing });

if (/\.test\.js$/.test(process.argv[1] || '')) read = { now: held(), lost: [], missing: [] };
const live = (/** @type {any} */ onto, /** @type {any} */ what) => Object.defineProperties(onto, Object.getOwnPropertyDescriptors(what));
module.exports = Object.assign(numbers, { LIST, live, of, look, ask, state, numberOf, asked, use: (/** @type {Read} */ r) => { const was = read; read = r; return was; } });
