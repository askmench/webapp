// @ts-check
// https://mench.com/@7704290 Skills
// How a number is worked out from others, as a line of a skill says it. What Mench is, in full: https://mench.com/about
'use strict';
/* What somebody is paid, what Genie costs and what a rented home leaves are worked out by a skill, which whoever may changes on Mench:

     - @GenieFeeOfAMonth = @IncomeOfAMonth × @PartOfTheMonthWithGenie × @GenieCommissionRate
     - @IncomeOfAStay = @PMSSubtotal, or @PMSAccommodationFare + @PMSCleaningFare

   Each name is an entity: the number before the sign =, and those it rests on. Between them stand + − × ÷ and ( ), with numbers as somebody writes them (40, 0.5, 3%). What stands after ", or" counts where a number before
   it is not known. There is nothing else such a line can do. skills.js finds the lines and says which numbers the code knows; this file reads one line, works it out, and says it again in words or in numbers.

     read(words)                  { ways, names, error }: the line read once. names: the handles in it, in lower case; error: what in it is not understood, or ''
     of(sum, values)              the number, or null where one it needs is not known. values: by handle, in lower case
     parts(sum, values)           what it adds and takes away, each by itself: [{ node, value }]
     said(node or sum, name)      its words, each number as `name(handle)` says it; what that leaves empty is left out with the sign before it */
/** @typedef {{ n?: number, text?: string, name?: string, op?: string, a?: any, b?: any, of?: any }} Node */
/** @typedef {{ ways: Node[], names: Set<string>, error: string }} Sum */
const TOKEN = /\s*(?:@([A-Za-z0-9_]+)|(\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\d+(?:\.\d+)?%?)|([+\-−–×*÷/()])|(,?\s+or\s+)|(\S))/gy;
const SIGN = { '-': '−', '–': '−', '*': '×', '/': '÷' }, N = Number;

/** @param {string} words @returns {Sum} */
function read(words) {
  const names = new Set(), all = [], text = String(words || '').replace(/[\u200b\u2060]/g, '').replace(/[.;]?\s*$/, ''); let error = '';
  TOKEN.lastIndex = 0; for (let m; TOKEN.lastIndex < text.length && (m = TOKEN.exec(text));) {
    if (m[1]) { names.add(m[1].toLowerCase()); all.push({ name: m[1].toLowerCase() }); } else if (m[2]) all.push({ n: N(m[2].replace(/[,%]/g, '')) / (m[2].endsWith('%') ? 100 : 1), text: m[2] });
    else if (m[3]) all.push({ sign: SIGN[m[3]] || m[3] }); else if (m[4]) all.push({ or: true }); else { error = error || m[5]; break; }
  }
  let at = 0; const peek = () => all[at] || {}, take = () => all[at++] || {};
  const one = () => {
    const t = take(); if (t.name !== undefined || t.n !== undefined) return t; if (t.sign === '−') return { op: '−', a: { n: 0, text: '' }, b: one() };
    if (t.sign === '(') { const of = sum(); if (take().sign !== ')') error = error || '('; return { of }; }
    error = error || t.sign || (t.or ? 'or' : '='); return { n: 0, text: '0' };
  };
  const product = () => { let a = one(); while (!error && ['×', '÷'].includes(peek().sign)) a = { op: take().sign, a, b: one() }; return a; };
  const sum = () => { let a = product(); while (!error && ['+', '−'].includes(peek().sign)) a = { op: take().sign, a, b: product() }; return a; };
  const ways = [sum()]; while (!error && peek().or) { take(); ways.push(sum()); } if (!error && at < all.length) { const t = take(); error = t.name ? '@' + t.name : t.text || t.sign || 'or'; }
  return { ways, names, error };
}
/** @param {Node} x @param {Record<string, any>} values @returns {number | null} */
function work(x, values) {
  if (x.n !== undefined) return x.n; if (x.of) return work(x.of, values);
  if (x.name !== undefined) { const v = values[x.name]; return v === null || v === undefined || v === '' || !Number.isFinite(N(v)) ? null : N(v); }
  const a = work(x.a, values), b = work(x.b, values); if (a === null || b === null) return null;
  return x.op === '+' ? a + b : x.op === '−' ? a - b : x.op === '×' ? a * b : b === 0 ? null : a / b;
}
/** the way that counts with these values @param {Sum} sum @param {Record<string, any>} values @returns {Node | undefined} */
const wayOf = (sum, values) => sum.ways.find(w => work(w, values) !== null);
/** @param {Sum} sum @param {Record<string, any>} values @returns {number | null} */
const of = (sum, values) => { const w = wayOf(sum, values); return w ? work(w, values) : null; };
/** @param {Sum} sum @param {Record<string, any>} values @returns {{ node: Node, value: number }[]} */
function parts(sum, values) {
  const out = [], walk = (/** @type {Node} */ x, /** @type {number} */ by) => { if (x.op === '+' || x.op === '−') { walk(x.a, by); walk(x.b, x.op === '+' ? by : -by); } else if (x.of) walk(x.of, by); else if (x.text !== '') out.push({ node: x, value: by * (work(x, values) || 0) }); };
  const w = wayOf(sum, values); if (w) walk(w, 1); return out;
}
/** @param {Sum | Node} x @param {(name: string) => string} name @returns {string} */
function said(x, name) {
  if ('ways' in x) return x.ways.map(w => said(w, name)).join(', or '); if (x.n !== undefined) return x.text || ''; if (x.name !== undefined) return name(x.name); if (x.of) { const t = said(x.of, name); return t ? '(' + t + ')' : ''; }
  const a = said(x.a, name), b = said(x.b, name); return !b ? a : !a ? (x.op === '−' ? '−' + b : b) : a + ' ' + x.op + ' ' + b;
}
/** The lines of a skill that say how a number is worked out: [{ of: the handle before the sign =, words: what follows it }] @param {string} words */
const linesOf = words => [...String(words || '').matchAll(/^[ \t]*(?:[-*•][ \t]+)?@([A-Za-z0-9_]+)[ \t]*=[ \t]*(\S.*)$/gm)].map(m => ({ of: m[1].toLowerCase(), words: m[2].trim() }));

module.exports = { read, of, parts, said, linesOf, wayOf };
