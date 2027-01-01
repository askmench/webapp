// @ts-check
// App 3904955 on mench.com: Test Cases (@TestCases). What was told of the ones that fail. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever is told by email that test cases fail is told once (3904955.watch.js), whichever server looks next. So what was told stands on Mench until it is told that all is well, each part of it a link of its own:

     @TestCasesTold        the site, since when (the value) and how many failed then (`num`), and each case that failed, by its own entity
     @TestCasesToldAgain   the site, once it was told that it grew */
const mench = require('../interactions'), born = require('../born');
const { INCLUDE } = require('../ids'), N = Number;
/** @typedef {{ since: number, count: number, grew: boolean }} Open */

/** @param {{ q: Mench.Query, home: () => number }} at */
module.exports = ({ q, home }) => {
  async function stands() {
    const at = await born.idsOf(q, ['TestCases', 'TestCasesTold', 'TestCasesToldAgain']), says = N(at.testcasestold) || 0, again = N(at.testcasestoldagain) || 0; if (!at.testcases || !says) return null;
    const rows = await mench.links(q, { entity_type: INCLUDE, entity_in: [says, again].filter(Boolean), entity_out: mench.SOME, alone: true }, 'entity_in, entity_out, num, value', 'id');
    return { app: N(at.testcases), says, again, rows: rows.map(l => ({ under: N(l.entity_in), of: N(l.entity_out), num: N(l.num) || 0, value: String(l.value || '') })) };
  }
  /** what was told and holds still, or null @returns {Promise<Open | null>} */
  async function read() {
    const t = await stands(), l = t && t.rows.filter(x => x.under === t.says && x.of === N(home())).pop(), since = l ? Date.parse(l.value.slice(0, 24)) : 0;      // (a moment: 24 letters)
    return t && l && since ? { since, count: l.num || 1, grew: t.rows.some(x => x.under === t.again) } : null;
  }
  /** `open`: what is told from now on, null once all is well; `cases`: the handles of those that fail @param {Open | null} open @param {string[]} cases */
  async function keep(open, cases) {
    const t = await stands(); if (!t) return 0; const fail = open && cases.length ? (await mench.entities(q, { named: cases }, 'id')).map(u => N(u.id)) : [], site = N(home());
    const fact = (/** @type {number} */ under, /** @type {number} */ of, /** @type {any} */ on, says = {}) => ({ type: INCLUDE, entity_in: under, entity_out: of, ...says, off: !on });
    return mench.facts(q, site, t.app, [fact(t.says, site, open, open ? { num: open.count, value: new Date(open.since).toISOString() } : {}), ...(t.again ? [fact(t.again, site, open && open.grew)] : []),
      ...fail.map(id => fact(t.says, id, true)), ...t.rows.filter(l => l.under === t.says && l.of !== site && !fail.includes(l.of)).map(l => fact(t.says, l.of, false))]);
  }
  return { read, keep };
};
