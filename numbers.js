// @ts-check
// https://mench.com/@7885069 Numbers That Decide
// The numbers Mench decides by: how often, how many, how long, how large. What Mench is, in full: https://mench.com/about
'use strict';
/* None is typed where it decides. Each is an entity on Mench, in one of the lists under @NumbersThatDecide, and how much it is, is the
   value of the link that places it there. Whoever changes it there changes what the site does, on every server, a moment later.

     const MOST = require('./numbers')({ title: 'CharactersInTheTitleOfAnAnswer', wait: ['MinutesAnAnswerMayTake', 60000] });
     MOST.title                 the number, as Mench has it now. Read it where it is needed, never once as a file is loaded
     ['Handle', times]          a number is kept as a person says it (minutes, MB, percent) and handed over so many times that (milliseconds, bytes, a share)
     often(() => MOST.hour)     where a function takes a number once, it is given what reads it
     numbers.live(module.exports, { get MOST() { return MAY.moved; } })      a file that hands one on: Object.assign, and it is still read each time
     "10, 100, 1000"            several numbers in one value are handed over as a list of them

   A choice may stand for a number too: "30 Seconds" under @AIResponseDelay, "Every Day" under @PMSUpdateSchedule. It is the value of the link that places the
   choice in its list, so whoever places another there with its number offers one more:

     const DELAYS = require('./numbers').choices('AIResponseDelay');      DELAYS()        [{ id, born, n, first }], in Mench's order; `first`: it holds where nothing was chosen ("7, default")
                                                                          DELAYS.of(born) the number of the one born with that handle

   A new one is laid in tray.js, with its number, and stands from the first start. One that is taken off its list, or no longer written as a number, goes on as
   the last Mench had for it: a slip of the hand opens no door. Test Cases says which (@TestNumbersThatDecide), and which stand on a list and decide
   nothing any more: whoever takes one out of the code takes it off its list in the tray (`apart`). A test, which has no database, reads
   numbers.test.json: what they were on the day each was written. So does a copy to develop on (MENCH_DEV) that is older than a number. */
const mench = require('./interactions');
const born = require('./born'), { made } = require('./memory'), { INCLUDE } = require('./ids'), { UNDER } = require('./listorder');

const LIST = 'NumbersThatDecide', N = Number, low = (/** @type {string} */ h) => String(h).toLowerCase();
/** @type {Map<string, string>} */ const asked = new Map();        // every number the code asks for, by the handle it was born with
/** @type {Map<string, string>} */ const lists = new Map();        // every list of choices it asks for that stand for a number
/** @typedef {{ id: number, born: string, n: number, first?: boolean }} Choice */
/** @typedef {{ now: Map<string, number | number[]>, of: Map<string, Choice[]>, lost: string[], missing: string[] }} Read */
/** @type {Read} */ let read = { now: new Map(), of: new Map(), lost: [], missing: [] };

// a number as a person writes it: 40, 0.5, 30,000. Anything else is none
const numberOf = (/** @type {any} */ v) => { let t = String(v ?? '').trim(); if (/^\d{1,3}(,\d{3})+(\.\d{1,9})?$/.test(t)) t = t.replace(/,/g, ''); return /^\d{1,15}(\.\d{1,9})?$/.test(t) ? N(t) : null; };
// ...or several of them, with a comma and a space between
const severalOf = (/** @type {any} */ v) => { const all = String(v ?? '').split(/,\s+/).map(numberOf); return all.length > 1 && all.every(n => n !== null) ? /** @type {number[]} */ (all) : null; };
const readOf = (/** @type {any} */ v) => numberOf(v) ?? severalOf(v), FIRST = /,\s*default$/i;
/** what the link of a choice says, and whether that choice holds where nothing was chosen: "7, default" @param {any} value */
const marked = value => { const v = String(value ?? '').trim(); return { said: v.replace(FIRST, ''), first: FIRST.test(v) }; };
// what they were on the day each was written: for a test, and for a copy made to develop on that is older than a number. A list of choices is { a choice: its number }
const was = () => Object.entries(/** @type {Record<string, any>} */ (require('./numbers.test.json'))), held = () => new Map(was().filter(([, n]) => typeof n !== 'object' || Array.isArray(n)).map(([h, n]) => [low(h), n]));
const heldOf = /** @returns {Map<string, Choice[]>} */ () => new Map(was().filter(([, n]) => typeof n === 'object' && !Array.isArray(n)).map(([h, of]) => [low(h), Object.entries(of).map(([b, n], i) => ({ id: -1 - i, born: low(b), n: N(n) }))]));
const inTray = () => { const out = new Map(); for (const u of require('./tray').entities) for (const [, , value] of u.under || []) { const n = readOf(value); if (n !== null) out.set(low(u.handle), n); } return out; };

/** @param {string} handle @returns {any} a number, or a list of them */
function of(handle) {
  const n = read.now.get(low(handle)); if (n !== undefined) return n;
  throw new Error('Mench holds no number for @' + handle);
}
/** @param {Record<string, string | [string, number]>} which @returns {any} */
function numbers(which) {
  const out = {};
  for (const [key, x] of Object.entries(which)) { const [handle, times] = Array.isArray(x) ? x : [x, 1]; asked.set(low(handle), handle); Object.defineProperty(out, key, { enumerable: true, configurable: true, get: () => { const n = of(handle); return Array.isArray(n) ? n.map(x => x * times) : n * times; } }); }
  return out;
}
/** The choices of a list, each of which stands for a number @param {string} list @returns {{ (): Choice[], of: (born: string) => number | undefined }} */
function choices(list) {
  lists.set(low(list), list); const all = () => read.of.get(low(list)) || [];
  return Object.assign(all, { of: (/** @type {string} */ h) => (all().find(x => x.born === low(h)) || { n: undefined }).n });
}

/** What Mench says each of them is: everything on the lists, since a file may be loaded, and ask, later. @param {Mench.Query} q @returns {Promise<Read>} */
async function ask(q) {
  const at = await born.idsOf(q, [LIST, ...lists.values()]), list = at[low(LIST)] || 0, now = new Map(), lost = [], missing = [], listAt = new Map([...lists.keys()].filter(h => at[h]).map(h => [N(at[h]), h]));
  /** @type {Map<string, Choice[]>} */ const of = new Map([...lists.keys()].map(h => [h, []]));
  for (const r of listAt.size ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...listAt.keys()], entity_type: INCLUDE, alone: true }, `l.entity_in AS list, l.entity_out AS id, ${born.BORN('u')} AS born, l.value`, UNDER('l')) : []) {
    const { said, first } = marked(r.value), n = numberOf(said), on = of.get(listAt.get(N(r.list)) || '') || [];
    if (n !== null && !on.some(x => x.id === N(r.id))) on.push({ id: N(r.id), born: low(r.born), n, ...(first ? { first } : {}) });
  }
  // (a list none of whose choices has a number goes on as it last was; on a copy to develop on that is older than them, as the test has it)
  for (const [h, on] of of) if (!on.length) {
    const last = read.of.get(h) || []; if (last.length) { of.set(h, last); lost.push(lists.get(h) || h); continue; }
    const laid = (process.env.MENCH_DEV && heldOf().get(h)) || [], ids = laid.length ? await born.idsOf(q, laid.map(x => x.born)) : {}; of.set(h, laid.filter(x => ids[x.born]).map(x => ({ ...x, id: N(ids[x.born]) }))); if (!(of.get(h) || []).length) missing.push(lists.get(h) || h);
  }
  // (its list is asked for too: that is how the memory knows that a change of one of its lines is a change of this)
  const rows = list ? await q(`SELECT l.entity_in AS list, l.entity_out AS id, ${born.BORN('u')} AS born, l.value FROM mench.active_links g JOIN mench.active_links l ON l.entity_in = g.entity_out JOIN mench.active_entities u ON u.id = l.entity_out
    WHERE g.entity_in = $1 AND g.entity_type = ${INCLUDE} AND g.intent_in IS NULL AND g.intent_out IS NULL AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [list]) : [];
  for (const r of rows) { const n = readOf(r.value); if (n !== null) now.set(low(r.born), n); }
  const without = [...asked.keys()].filter(h => !now.has(h));
  if (without.length) {                                        // the last Mench ever had for one that has none today
    const ids = await born.idsOf(q, without), handleOf = new Map(without.filter(h => ids[h]).map(h => [ids[h], h]));
    if (handleOf.size) for (const r of await mench.interactions(q, { entity_type: INCLUDE, entity_out: [...handleOf.keys()], alone: true, value: { match: '^\\s*[0-9]' } }, 'c.entity_out AS id, c.value', 'c.id')) {
      const h = handleOf.get(N(r.id)) || '', n = readOf(r.value); if (n === null) continue; if (!now.has(h)) lost.push(asked.get(h) || h); now.set(h, n); }
    const laid = new Map([...(process.env.MENCH_DEV ? held() : []), ...inTray()]); for (const h of without) if (!now.has(h)) { if (laid.has(h)) now.set(h, laid.get(h)); else missing.push(asked.get(h) || h); }
  }
  return { now, of, lost, missing };
}
/** Read them, or take them as they are kept: asked of the database again only once an interaction changed one of them. @param {Mench.Query} q */
async function look(q) { read = await made('the numbers the site decides by', () => ask(q)); return state(); }
// (`idle`: on a list, and asked for by no line of the code)
const state = () => ({ asked: asked.size + lists.size, held: asked.size + lists.size - read.lost.length - read.missing.length, lost: read.lost, missing: read.missing, idle: [...read.now.keys()].filter(h => !asked.has(h)) });

if (/\.test\.js$/.test(process.argv[1] || '')) read = { now: held(), of: heldOf(), lost: [], missing: [] };
const live = (/** @type {any} */ onto, /** @type {any} */ what) => Object.defineProperties(onto, Object.getOwnPropertyDescriptors(what));
module.exports = Object.assign(numbers, { LIST, live, choices, marked, of, look, ask, state, numberOf, asked, use: (/** @type {any} */ r) => { const had = read; read = { of: had.of, ...r }; return had; } });
