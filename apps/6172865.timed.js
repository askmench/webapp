// @ts-check
// What took the time of one page. An administrator who sends x-timing: 1 with a request for any address is told, in the header
// Server-Timing (a browser's own network panel draws it beside the request): the whole, the time in which the database was at work,
// how many questions it was asked, and the six longest, each with the line of the code that asks it and when it was asked. With
// x-timing: plan the log says besides how the database went about the longest of them ([plan]).
'use strict';
// what stands between the line that asks and the database: the files and the functions of the server's own way to it
const BETWEEN = ['interactions.js:', 'memory.js:', '6287.layer.js:', '6172865.timed.js:', 'node:', 'node_modules', 'asking (', 'ask (', 'q (', 'counted (', 'countOf ('];
/** @param {Error} e */
const lineOf = e => String(e.stack).split('\n').slice(1).filter(l => !BETWEEN.some(b => l.includes(b))).map(l => /((?:(?:apps|db|engine)[\\/])?[^()\s\\/]+\.js:\d+):\d+\)?$/.exec(l)).map(m => m && m[1]).filter(Boolean)[0] || 'the server';
/** @typedef {{ sql: string, args: any[], at: number, from: string, ms: number | null }} Asked */

module.exports = (now = Date.now) => {
  const began = now(), /** @type {Asked[]} */ list = [], longest = () => [...list].sort((a, b) => (b.ms || 0) - (a.ms || 0));
  return {
    /** a question goes to the database; what it gives back is called when the answer is there @param {string} sql @param {any[]} args @returns {() => void} */
    asks(sql, args) { const one = { sql, args, at: now(), from: lineOf(new Error()), ms: /** @type {number | null} */ (null) }; list.push(one); return () => { one.ms = now() - one.at; }; },
    /** the header @returns {string} */
    says() {
      let busy = 0, till = 0;                                   // questions asked side by side count once
      for (const x of list) { const end = x.at + (x.ms === null ? now() - x.at : x.ms); busy += Math.max(0, end - Math.max(x.at, till)); till = Math.max(till, end); }
      return [`whole;dur=${now() - began}`, `database;dur=${busy};desc="${list.length} questions"`,
        ...longest().slice(0, 6).map((x, i) => `q${i + 1};dur=${x.ms || 0};desc="${x.from}, ${x.at - began} ms in"`)].join(', ');
    },
    /** how the database goes about the longest question, for the log: only of a question that reads, and with no text it was asked about
     * @param {(sql: string, args: any[]) => Promise<any[]>} q @param {(line: string) => void} log */
    async plan(q, log) {
      const [x] = longest(); if (!x || !/^\s*(SELECT|WITH)\b/.test(x.sql) || /mench\.append|advisory|nextval|setval|random\(|FOR UPDATE/.test(x.sql)) return;
      const rows = await q('EXPLAIN (ANALYZE, BUFFERS) ' + x.sql, x.args).catch(e => [{ said: e.message }]);
      log(`[plan] ${x.from}, ${x.ms} ms\n` + rows.map(r => '[plan] ' + String(Object.values(r)[0]).replace(/'(?:[^']|'')*'::text(\[\])?/g, "'…'::text$1").replace(/'\{([^}]{60})[^}]*\}'/g, "'{$1…}'").slice(0, 600)).join('\n'));
    },
  };
};
