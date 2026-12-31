// @ts-check
// https://mench.com/@4341 Interactions
// A thing that is made of others, said as a fact for each thing at its end, and put together again as it was. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is kept on Mench as one text of code that only a program reads. What some other app takes or gives may be made of anything all the same, one thing inside the other. Each thing at its end is then said by where it
   stands and what it is, so that whoever may read it can:

     { full: 'askmench/webapp', changes: [{ path: 'a.js', delete: true }], found: { 'apps/b.js': 'c0ffee' } }

     full: askmench/webapp      changes[0].path: a.js      changes[0].delete: true      found["apps/b.js"]: c0ffee

   Words stand as they are, and anything else as JSON has it; so do words that would be read as one of those. Each fact is a link of its own (apps/5699954.kept.js). Where all of them are about one thing that is gone in a
   moment they are the lines of one link: `lines`, in which no fact is longer than its line (the calls that wait, apps/3900164.js).

     facts(thing)      → ['full: askmench/webapp', …]
     given(facts)      → the thing */
const OTHER = /^(?:-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null|"[^]*"|\[\]|\{\})$/i;
const word = (/** @type {any} */ v, /** @type {boolean} */ line) => (typeof v === 'string' && !OTHER.test(v) && !(line && /[\r\n]/.test(v)) ? v : JSON.stringify(v === undefined ? null : v)), heard = (/** @type {string} */ t) => (OTHER.test(t) ? JSON.parse(t) : t);
const step = (/** @type {string | number} */ k) => (typeof k === 'number' ? '[' + k + ']' : /^[A-Za-z_][\w-]*$/.test(k) ? '.' + k : '[' + JSON.stringify(k) + ']');
/** @param {any} v @param {{ lines?: boolean }} [how] @param {string} [at] where it stands @returns {string[]} */
const facts = (v, how = {}, at = '') => { const inside = v && typeof v === 'object' ? (Array.isArray(v) ? v.map((x, i) => /** @type {[number, any]} */ ([i, x === undefined ? null : x])) : Object.entries(v).filter(([, x]) => x !== undefined)) : [];
  return inside.length ? inside.flatMap(([k, x]) => facts(x, how, at + step(k))) : at ? [at.replace(/^\./, '') + ': ' + word(v, !!how.lines)] : []; };
/** What is no fact among them says nothing @param {string[]} said @returns {any} */
function given(said) {
  const all = /** @type {any} */ ({}), put = (/** @type {any} */ o, /** @type {string | number} */ k, /** @type {any} */ value) => { Object.defineProperty(o, k, { value, writable: true, enumerable: true, configurable: true }); return value; };      // (a name is a name, whatever JavaScript knows by it)
  for (const line of said) {
    const path = /** @type {(string | number)[]} */ ([]); let rest = String(line);
    for (let m; (m = /^(?:\.?([A-Za-z_][\w-]*)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\])/.exec(rest)); rest = rest.slice(m[0].length)) path.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? Number(m[2]) : JSON.parse(m[3]));
    const m = /^:(?: ([^]*))?$/.exec(rest); if (!m || !path.length) continue;
    path.reduce((o, k, i) => (i === path.length - 1 ? put(o, k, heard(m[1] || '')) : Object.hasOwn(o, k) ? o[k] : put(o, k, typeof path[i + 1] === 'number' ? [] : {})), all);
  }
  return all;
}
module.exports = { facts, given };
