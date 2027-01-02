// @ts-check
// https://mench.com/@4341 Interactions
// One change on Mench, all of it or none. What is written in `work` stands together or not at all, and is made under the writer
// lock, so nothing is written between what it reads and what it writes. What Mench is: https://mench.com/about
//
//   await together(pool, async run => { … })     run(sql, args) gives the rows. What the work gives back is given back once it stands
//
// What somebody writes goes ahead of what is brought in. The database lets one writer in at a time and takes them in the order they came, so a person who
// wrote behind five imports waited for all five. Here what is brought in, and what the server does by itself, stands in a line of its own: one of them at a
// time goes to the database, and only once nobody's own change waits or is being written, or after it stepped aside as long as it may. So a person waits
// for one piece of an import at most.
//
//   together.polite({ late: () => whether what runs now is brought in or the server's own, aside: () => the most milliseconds it steps aside })      said once, by the server
'use strict';
const state = { people: 0, /** @type {(() => void)[]} */ free: [], /** @type {Promise<any>} */ line: Promise.resolve(), late: () => false, aside: () => 0, waited: 0, stepped: 0 };
/** @template T @param {import('pg').Pool} pool @param {(run: Mench.Query) => Promise<T>} work @returns {Promise<T>} */
module.exports = async (pool, work) => {
  const late = !!state.late(); let next = () => {};
  if (late) {
    const before = state.line; state.line = new Promise(r => { next = () => r(null); }); await before;
    const until = Date.now() + state.aside(); if (state.people > 0) state.stepped++;
    while (state.people > 0 && Date.now() < until) await new Promise(r => { const t = setTimeout(r, Math.max(1, until - Date.now())); state.free.push(() => { clearTimeout(t); r(null); }); });
  } else state.people++;
  let client = null;
  try {
    const c = client = await pool.connect(), run = /** @param {string} sql @param {any[]} [args] */ async (sql, args) => (await c.query(sql, args)).rows;
    try { await run('BEGIN'); await run('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await run('COMMIT'); return out; }
    catch (e) { await run('ROLLBACK').catch(() => {}); throw e; }
  } finally { if (client) client.release(); if (late) next(); else if (!--state.people) for (const f of state.free.splice(0)) f(); }
};
Object.assign(module.exports, {
  /** @param {{ late: () => boolean, aside: () => number }} how */ polite: how => { state.late = how.late; state.aside = how.aside; },
  /** how many changes of people are waiting or being written now, and how often what is brought in stepped aside for one since the start */ standing: () => ({ people: state.people, stepped: state.stepped }) });
