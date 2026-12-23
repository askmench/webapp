// @ts-check
// What took the time of one page. An administrator who sends x-timing with a request for any address is told, in the header
// Server-Timing (a browser's own network panel draws it beside the request): the whole, the time in which the database was at work,
// how many questions it was asked, and the six longest, each with the line of the code that asks it and when it was asked.
'use strict';
// what stands between the line that asks and the database: the files and the functions of the server's own way to it
const BETWEEN = ['memory.js:', 'applayer.js:', 'timed.js:', 'node:', 'node_modules', 'asking (', 'ask (', 'q (', 'counted (', 'countOf ('];
/** @param {Error} e */
const lineOf = e => String(e.stack).split('\n').slice(1).filter(l => !BETWEEN.some(b => l.includes(b))).map(l => /((?:(?:apps|db|engine)[\\/])?[^()\s\\/]+\.js:\d+):\d+\)?$/.exec(l)).map(m => m && m[1]).filter(Boolean)[0] || 'the server';

module.exports = (now = Date.now) => {
  const began = now(), /** @type {{ at: number, from: string, ms: number | null }[]} */ list = [];
  return {
    /** a question goes to the database; what it gives back is called when the answer is there @returns {() => void} */
    asks() { const one = { at: now(), from: lineOf(new Error()), ms: /** @type {number | null} */ (null) }; list.push(one); return () => { one.ms = now() - one.at; }; },
    /** the header @returns {string} */
    says() {
      let busy = 0, till = 0;                                   // questions asked side by side count once
      for (const x of list) { const end = x.at + (x.ms === null ? now() - x.at : x.ms); busy += Math.max(0, end - Math.max(x.at, till)); till = Math.max(till, end); }
      return [`whole;dur=${now() - began}`, `database;dur=${busy};desc="${list.length} questions"`,
        ...[...list].sort((a, b) => (b.ms || 0) - (a.ms || 0)).slice(0, 6).map((x, i) => `q${i + 1};dur=${x.ms || 0};desc="${x.from}, ${x.at - began} ms in"`)].join(', ');
    },
  };
};
