// @ts-check
// What took the time of one page. An administrator who sends x-timing: 1 with a request for any address is told, in the header
// Server-Timing (a browser's own network panel draws it beside the request): the whole, how long of it the server itself was computing (for whoever), the time in which the database was at work,
// how many questions it was asked, the six longest, each with the line of the code that asks it and when it was asked, and the six lines that ask the most in all. With
// x-timing: plan the log says besides how the database went about the longest of them ([plan]), and with x-timing: code which functions of the code the server computed in meanwhile ([code]).
'use strict';
const { performance } = require('perf_hooks');
// what stands between the line that asks and the database: the files and the functions of the server's own way to it
const BETWEEN = ['interactions.js:', 'memory.js:', '6287.layer.js:', '6172865.timed.js:', 'node:', 'node_modules', 'asking (', 'ask (', 'q (', 'counted (', 'countOf ('];
/** @param {Error} e */
const lineOf = e => String(e.stack).split('\n').slice(1).filter(l => !BETWEEN.some(b => l.includes(b))).map(l => /((?:(?:apps|db|engine)[\\/])?[^()\s\\/]+\.js:\d+):\d+\)?$/.exec(l)).map(m => m && m[1]).filter(Boolean)[0] || 'the server';
/** @typedef {{ sql: string, args: any[], at: number, from: string, ms: number | null }} Asked */
/** Where the server computes from now on. What it gives back ends that and says it, as lines for the log: the functions that took the most by themselves, and the ones of this code that took the most with all they called
 * @returns {() => Promise<string[]>} */
function watch() {
  const { Session } = require('inspector'), s = new Session(); s.connect(); /** @param {string} m @param {any} [p] @returns {Promise<any>} */ const post = (m, p) => new Promise((ok, no) => s.post(m, p, (e, r) => (e ? no(e) : ok(r))));
  const begun = post('Profiler.enable').then(() => post('Profiler.setSamplingInterval', { interval: 500 })).then(() => post('Profiler.start'));
  return async () => {
    await begun; const { profile } = await post('Profiler.stop'); s.disconnect(); /** @type {Map<number, any>} */ const by = new Map(profile.nodes.map((/** @type {any} */ n) => [n.id, n]));
    const each = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length), named = (/** @type {any} */ n) => (n.callFrame.functionName || 'a function') + (n.callFrame.url ? ' ' + n.callFrame.url.replace(/^.*?((?:(?:apps|db|engine)\/)?[^/]+)$/, '$1') + ':' + (n.callFrame.lineNumber + 1) : '');
    /** @type {Map<string, number>} */ const own = new Map(), all = new Map(), add = (/** @type {Map<string, number>} */ m, /** @type {string} */ k, /** @type {number} */ v) => m.set(k, (m.get(k) || 0) + v);
    (function walk(/** @type {any} */ n, /** @type {Set<string>} */ over) { const name = named(n), mine = !!n.callFrame.url && !['node:', 'node_modules'].some(x => n.callFrame.url.includes(x)), next = mine ? new Set([...over, name]) : over; if (n.hitCount) { add(own, name, n.hitCount * each); for (const o of next) add(all, o, n.hitCount * each); } for (const id of n.children || []) walk(by.get(id), next); })(profile.nodes[0], new Set());
    const top = (/** @type {Map<string, number>} */ m) => [...m].filter(([k]) => k !== '(idle)').sort((a, b) => b[1] - a[1]).slice(0, 15).filter(([, v]) => v >= 1).map(([k, v]) => Math.round(v) + ' ms ' + k);
    return ['by themselves: ' + top(own).join(', '), 'with all they called: ' + top(all).join(', ')];
  };
}

module.exports = (now = Date.now, how = '') => {
  const began = now(), loop = performance.eventLoopUtilization(), seen = how === 'code' ? watch() : null, /** @type {Asked[]} */ list = [], longest = () => [...list].sort((a, b) => (b.ms || 0) - (a.ms || 0));
  // the lines that ask more than once, each with how often and how long in all
  const often = () => { const by = new Map(); for (const x of list) { const b = by.get(x.from) || by.set(x.from, [x.from, 0, 0]).get(x.from); b[1]++; b[2] += x.ms || 0; } return [...by.values()].filter(b => b[1] > 1).sort((a, b) => b[2] - a[2]); };
  return {
    /** a question goes to the database; what it gives back is called when the answer is there @param {string} sql @param {any[]} args @returns {() => void} */
    asks(sql, args) { const one = { sql, args, at: now(), from: lineOf(new Error()), ms: /** @type {number | null} */ (null) }; list.push(one); return () => { one.ms = now() - one.at; }; },
    /** the header @returns {string} */
    says() {
      let busy = 0, till = 0;                                   // questions asked side by side count once
      for (const x of list) { const end = x.at + (x.ms === null ? now() - x.at : x.ms); busy += Math.max(0, end - Math.max(x.at, till)); till = Math.max(till, end); }
      return [`whole;dur=${now() - began}`, `server;dur=${Math.round(performance.eventLoopUtilization(loop).active)};desc="itself"`, `database;dur=${busy};desc="${list.length} questions"`,
        ...longest().slice(0, 6).map((x, i) => `q${i + 1};dur=${x.ms || 0};desc="${x.from}, ${x.at - began} ms in"`),
        ...often().slice(0, 6).map(([from, n, ms], i) => `l${i + 1};dur=${ms};desc="${from}, ${n} times"`)].join(', ');
    },
    /** which functions the server computed in meanwhile, for the log @param {(line: string) => void} log */
    async code(log) { if (seen) for (const line of await seen()) log('[code] ' + line); },
    /** how the database goes about the longest question, for the log: only of a question that reads, and with no text it was asked about
     * @param {(sql: string, args: any[]) => Promise<any[]>} q @param {(line: string) => void} log */
    async plan(q, log) {
      const [x] = longest(); if (!x || !/^\s*(SELECT|WITH)\b/.test(x.sql) || /mench\.append|advisory|nextval|setval|random\(|FOR UPDATE/.test(x.sql)) return;
      const rows = await q('EXPLAIN (ANALYZE, BUFFERS) ' + x.sql, x.args).catch(e => [{ said: e.message }]);
      log(`[plan] ${x.from}, ${x.ms} ms\n` + rows.map(r => '[plan] ' + String(Object.values(r)[0]).replace(/'(?:[^']|'')*'::text(\[\])?/g, "'…'::text$1").replace(/'\{([^}]{60})[^}]*\}'/g, "'{$1…}'").slice(0, 600)).join('\n'));
    },
  };
};
