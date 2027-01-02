// @ts-check
// https://mench.com/@4341 Interactions
// Two changes of one text that began from the same words. What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('./interactions');
/* Every change on Mench takes the place of the interaction it names (`replaces`), and the one before it is kept. So where two people change the same thing at once nothing is lost, but the one who saves last had their words stand
   alone, and the other one's change was gone from the page without a word to anybody. So whoever saves says which interaction they began from (`from`) and what it said (`was`). Where another stands by now, both changes are put together
   here, line by line, as far as they are of different lines. Where both changed the same lines, nobody but them can say which is right: they are shown the two and choose (page/newer.js).

     merge(was, theirs, mine)             { text } with what both changed, or { apart: [{ theirs, mine }] }, the places where the two are at odds, each in its own words
     merge(was, theirs, mine, 'mine')     { text } all the same: where the two are at odds the one they chose stands, 'mine' or 'theirs'
     onTop(run, me, id, body, now, mine)  what whoever changes an entity or an intent writes of it, where somebody else may have changed it since they began. `body` is what they send: `from`, `was` (its texts by name, as they were then), and once
                                          they were shown the two, `seen` (the interaction they were shown) and `stands` ('mine' or 'theirs'). `now()`: its texts of today, and `v`, the interaction they stand in. `mine`: what it is to say
                                            { v, texts }   write these on top of the interaction v. `texts` is missing where nobody changed it
                                            { newer }      nothing is written before they say which stands: { v, by: { id, handle, name }, own, at, apart: [{ field, theirs, mine }] }, as the page takes it
     sinceThen(run, id, from)             by itself: { v, by, at }, the interaction it stands in by now and whose that is, or null where it is as they began to change it

   Lines that both of them added at the same place stand one after the other, those that were there first: nobody took anything from anybody. */
const MAY = require('./numbers')({ lines: 'LinesOfTwoChangesPutTogether' });      // longer texts are not put together: the two are shown whole

/** Which line of `b` each line of `a` still is, or -1: the longest row of lines they have in common @param {string[]} a @param {string[]} b */
function same(a, b) {
  const w = b.length + 1, len = new Uint16Array((a.length + 1) * w), out = new Array(a.length).fill(-1);
  for (let i = a.length - 1; i >= 0; i--) for (let k = b.length - 1; k >= 0; k--) len[i * w + k] = a[i] === b[k] ? len[(i + 1) * w + k + 1] + 1 : Math.max(len[(i + 1) * w + k], len[i * w + k + 1]);
  for (let i = 0, k = 0; i < a.length && k < b.length;) { if (a[i] === b[k]) out[i++] = k++; else if (len[(i + 1) * w + k] >= len[i * w + k + 1]) i++; else k++; }
  return out;
}
// what stands before and after these lines in others that hold all of them, or null @param {string[]} x @param {string[]} y
const around = (/** @type {string[]} */ x, /** @type {string[]} */ y) => { for (let n = 0; x.length && n + x.length <= y.length; n++) if (x.every((l, i) => y[n + i] === l)) return [y.slice(0, n), y.slice(n + x.length)]; return null; };
/** @param {string} was @param {string} theirs @param {string} mine @param {string} [stands] @returns {{ text: string, apart?: undefined } | { text?: undefined, apart: { theirs: string, mine: string }[] }} */
function merge(was, theirs, mine, stands = '') {
  if (theirs === mine || was === mine) return { text: theirs }; if (was === theirs) return { text: mine };
  const a = was.split('\n'), b = theirs.split('\n'), c = mine.split('\n'); if (Math.max(a.length, b.length, c.length) > MAY.lines) return stands ? { text: stands === 'mine' ? mine : theirs } : { apart: [{ theirs, mine }] };
  const odds = (/** @type {string[]} */ y, /** @type {string[]} */ z) => { if (stands) out.push(...(stands === 'mine' ? z : y)); else apart.push({ theirs: y.join('\n'), mine: z.join('\n') }); };
  const inB = same(a, b), inC = same(a, c), out = /** @type {string[]} */ ([]), apart = /** @type {{ theirs: string, mine: string }[]} */ ([]), is = (/** @type {string[]} */ x, /** @type {string[]} */ y) => x.length === y.length && x.every((l, i) => l === y[i]);
  for (let i = 0, j = 0, k = 0; i < a.length || j < b.length || k < c.length;) {
    if (i < a.length && inB[i] === j && inC[i] === k) { out.push(a[i]); i++; j++; k++; continue; }      // a line both of them left
    let e = i; while (e < a.length && (inB[e] < 0 || inC[e] < 0)) e++;      // ...and the next one both left: what stands before it is another in one of them, or in both
    const to = e < a.length ? [e, inB[e], inC[e]] : [a.length, b.length, c.length], [x, y, z] = [a.slice(i, to[0]), b.slice(j, to[1]), c.slice(k, to[2])]; [i, j, k] = to;
    if (is(y, x)) { out.push(...z); continue; } if (is(z, x) || is(y, z)) { out.push(...y); continue; } if (!x.length) { out.push(...y, ...z); continue; }
    const more = around(x, y), also = around(x, z); if (more || also) { const [[before, after], own] = more ? [more, z] : [/** @type {string[][]} */ (also), y]; out.push(...before, ...own, ...after); continue; }      // (one of them added lines beside those the other one changed)
    if (y.length !== x.length || z.length !== x.length) { odds(y, z); continue; }
    for (let n = 0; n < x.length; n++) if (y[n] === x[n] || y[n] === z[n]) out.push(z[n]); else if (z[n] === x[n]) out.push(y[n]); else odds([y[n]], [z[n]]);      // (as many lines as there were: each is one thing, such as a day or a person, and stands or is changed by itself)
  }
  return apart.length ? { apart } : { text: out.join('\n') };
}
/** @typedef {{ id: number, handle: string, name: string }} Who @param {Mench.Query} run @param {number | string} id @param {any} from @returns {Promise<{ v: number, by: Who, at: string } | null>} */
async function sinceThen(run, id, from) {
  const N = Number, of = { id: N(id) }, [x] = [...await mench.entities(run, of, 'version'), ...await mench.intents(run, of, 'version')], v = x ? N(x.version) : 0; if (!v || !N(from) || v <= N(from)) return null;
  const [c] = await mench.interactions(run, { with: { u: 'entity_creator' }, id: v }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, c.time`); return c ? { v, by: { id: N(c.id), handle: c.handle, name: c.name }, at: new Date(c.time).toISOString() } : null;
}
/** @typedef {Record<string, string>} Texts @typedef {{ v: number, by: Who, own: boolean, at: string, apart: { field: string, theirs: string, mine: string }[] }} Newer
 *  @param {Mench.Query} run @param {{ id: number | string }} me @param {number | string} id @param {{ from?: any, was?: any, seen?: any, stands?: any }} body @param {() => any} now @param {Texts} mine @returns {Promise<{ v?: number, texts?: Texts, newer?: Newer }>} */
async function onTop(run, me, id, { from, was, seen, stands }, now, mine) {
  const newer = was && typeof was === 'object' ? await sinceThen(run, id, from) : null; if (!newer) return { v: Number(from) || undefined };
  const is = await now(); if (!is) return {}; if (is.v !== undefined && Number(is.v) !== newer.v) return { v: -1 };      // (one that is not theirs to change is refused as it is written; and one that was changed between the two looks is looked at again)
  const says = Number(seen) === newer.v && ['mine', 'theirs'].includes(stands) ? stands : '', texts = /** @type {Texts} */ ({}), apart = /** @type {Newer['apart']} */ ([]);
  for (const k of Object.keys(mine)) { const m = merge(String(was[k] ?? ''), String(is[k] ?? ''), mine[k], says); if (m.apart) apart.push(...m.apart.map(x => ({ field: k, ...x }))); else texts[k] = m.text; }
  return apart.length ? { newer: { v: newer.v, by: newer.by, own: newer.by.id === Number(me.id), at: newer.at, apart } } : { v: newer.v, texts };
}
module.exports = { merge, sinceThen, onTop };
