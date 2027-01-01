// @ts-check
// https://mench.com/@3904955 Mench Tests
// A test stands in for the database: it is asked in the forms interactions.js asks and writes in, and answers from rows of its own. Both forms are read here.
// What Mench is, in full: https://mench.com/about
//
//   const { fits, writes } = require('./standin');
//   links.filter(fits(sql, args))                          the rows a question is about, by its plain conditions; a rule in it (EXISTS, OR) is left to the test
//   entities.filter(fits(sql, args, 'u'))                  the same for a table it reads beside, by its letter
//   writes(sql, args, c => { made.push(c); return 100; })     each interaction a statement writes, { site, by, type, entity_in, …, replaces }, in its order: gives the id of
//                                                          the interaction, and `writes` the rows the database would, or nothing where the statement writes none. A link of a
//                                                          type the code knows by its number is refused where it does not join what its kind joins, as the database refuses it
//   const { q, wrote } = remembers(asked)                  a memory, as the server has one: what the modules under test make of what they ask through this q is kept, and goes once
//                                                          the test says that something was written about these, or by them: wrote(id, …), or wrote() where it may be anything.
//                                                          `now`: a clock of its own, one that stands still where what is made behind whoever asks is to be made at once
'use strict';
const ID = /** @type {Record<string, any>} */ (require('../ids'));
/* What each kind of link joins (mench.joins, db/schema.sql), and the types of it that ids.js names */
const KINDS = /** @type {[(up: boolean, down: boolean, left: boolean, right: boolean) => boolean, string][]} */ ([
  [(u, d, l, r) => u && d && !l && !r, 'INCLUDE PIN_ENTITY FOLLOW SUBSCRIBE MUTE BLOCK SEEN_ENTITY LISTED_ENTITY LOCATE_ENTITY SEEN_APP'],
  [(u, d, l, r) => l && r && !u && !d, 'NEXT REPLY WARNING VIEWED_ANY VIEWED_ALL UNVIEWED_ANY UNVIEWED_ALL REPORT_INTENT'],
  [(u, d, l, r) => u && l && !d && !r, 'MENTION GRANT ENTITY_INCLUDE ENTITY_NOTIFY INCLUDES_ANY INCLUDES_ALL EXCLUDES_ANY EXCLUDES_ALL REPORT_ENTITY'],
  [(u, d, l, r) => (u || d) && (l || r), 'PIN SEEN_INTENT LISTED_INTENT LIKE DISLIKE SAVE START WENT SKIP CHOOSE INVOICED PAID']]);
const JOINS = new Map(KINDS.flatMap(([joins, names]) => names.split(' ').map(n => /** @type {const} */ ([ID[n], { n, joins }]))));
/** the parts of a rule that all have to hold @param {string} t */
const parts = t => { const out = ['']; let deep = 0; for (const w of t.split(/(\(|\)| AND )/)) { if (w === '(') deep++; if (w === ')') deep--; if (w === ' AND ' && !deep) out.push(''); else out[out.length - 1] += w; } return out; };
/** a form of text, as LIKE or ~ says it @param {string} how @param {string} v */
const reads = (how, v) => (/LIKE/.test(how) ? new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '[^]*') + '$') : new RegExp(v));
/** @param {string} sql @param {any[]} [args] @param {string} [letter] @returns {(row: any) => boolean} */
function fits(sql, args = [], letter = '') {
  const t = sql.replace(/\s+/g, ' '); let deep = 0, at = -1, end = t.length;
  for (let i = 0; i < t.length; i++) { if (t[i] === '(') deep++; else if (t[i] === ')') deep--; else if (!deep && at < 0 && t.startsWith(' WHERE ', i)) at = i + 7; else if (!deep && at >= 0 && /^ (GROUP BY|ORDER BY|LIMIT) /.test(t.slice(i, i + 10))) { end = i; break; } }
  const main = letter || (/ FROM mench\.\w+ (?!WHERE)(\w+)/.exec(t.slice(0, at < 0 ? t.length : at)) || [])[1]; if (!main) throw new Error('not a question of interactions.js: ' + t.slice(0, 120));
  const value = /** @param {string} v */ v => (/^\$/.test(v) ? args[Number(v.slice(1)) - 1] : /^'\{/.test(v) ? v.slice(2, -2).split(',') : /^'/.test(v) ? v.slice(1, -1) : v);
  const same = /** @param {any} a @param {any} b */ (a, b) => a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b), holds = at < 0 ? [] : parts(t.slice(at, end)).map(c => {
    // what a link says by naming an entity (named.js): the word of its value that has to be one of these
    const says = /^split_part\((\w+)\.(\w+), ' ', (\d)\) (?:IN \(([^)]*)\)|= (\$\d+|'[^']*'))$/.exec(c);
    if (says && says[1] === main) { const any = says[4] ? [...says[4].matchAll(/'([^']*)'/g)].map(x => x[1]) : [String(value(says[5]))]; return /** @param {any} r */ r => any.includes(String(r[says[2]] ?? '').split(' ')[Number(says[3]) - 1] || ''); }
    const m = /^(lower\()?(\w+)\.(\w+)\)? (IS NOT NULL|IS NULL|= ANY\(|<> ALL\(|NOT LIKE|LIKE|!~|~|=|<>|>=|<=|>|<)(?: ?(\$\d+|'[^']*'|-?\d+)(?:::\w+(?:\[\])?)?\)?)?$/.exec(c); if (!m || m[2] !== main) return null;
    const v = m[5] === undefined ? null : value(m[5]), of = /** @param {any} r */ r => { const x = r[m[3]] ?? r[m[3].replace(/^entity_(?=type$|creator$|domain$|app$)/, '')]; return m[1] && x ? String(x).toLowerCase() : x; };
    return /** @param {any} r */ r => { const x = of(r), none = x === null || x === undefined; return m[4] === 'IS NULL' ? none : m[4] === 'IS NOT NULL' ? !none : m[4] === '= ANY(' ? v.some((/** @type {any} */ y) => same(x, y)) : m[4] === '<> ALL(' ? !v.some((/** @type {any} */ y) => same(x, y)) : /LIKE|~/.test(m[4]) ? !none && !/NOT|!/.test(m[4]) === reads(m[4], v).test(x) : m[4] === '=' ? same(x, v) : m[4] === '<>' ? !none && !same(x, v) : m[4] === '>=' ? x >= v : m[4] === '<=' ? x <= v : m[4] === '>' ? x > v : x < v; }; }).filter(Boolean);
  return row => holds.every(h => /** @type {any} */ (h)(row));
}
const FIELDS = ['entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'value', 'replaces'];
/** @param {string} sql @param {any[]} [args] @param {(interaction: any) => any} [each] @returns {any[] | null} */
function writes(sql, args = [], each = () => 1) {
  if (!/\bmench\.append(?:_via|_at)?\(/.test(sql)) return null;
  const made = /** @param {any} c */ c => { const type = JOINS.get(Number(c.type)), [u, d, l, r] = FIELDS.slice(0, 4).map(k => c[k] !== null && c[k] !== undefined);
    if (type && !type.joins(u, d, l, r)) throw new Error('a link of type ' + type.n + ' does not join what this one would: ' + JSON.stringify(c)); return each(c); };
  const via = /append_at\(/.test(sql) ? 2 : /append_via\(/.test(sql) ? 1 : 0, at = /** @param {string} x */ x => (/^\$\d+$/.test(x) ? args[Number(x.slice(1)) - 1] : /^null$/i.test(x) ? null : Number(x));
  const [site, by, type] = (/** @type {RegExpExecArray} */ (/append(?:_via|_at)?\(([^)]*)/.exec(sql)))[1].split(', ').slice(via, via + 3), interaction = /** @param {any} says @param {any} [t] */ (says, t = at(type)) => ({ site: at(site), by: at(by), type: t, ...says });
  if (/jsonb_to_recordset/.test(sql)) return [{ ids: JSON.parse(args[2]).map((/** @type {any} */ c) => made(interaction(Object.fromEntries(FIELDS.filter(k => c[k] !== undefined && c[k] !== null).map(k => [k, c[k]])), c.type))) }];
  const list = /unnest\((\$\d+)/.exec(sql); if (list) { const ids = at(list[1]); for (const id of ids) made(interaction({ replaces: id })); return [{ n: ids.length }]; }
  return [{ id: made(interaction(Object.fromEntries([...sql.matchAll(/p_(\w+) => (\$?\w+)/g)].map(m => [m[1], at(m[2])])))) }];
}
/** @param {Mench.Query} asked @param {() => number} [now] */
function remembers(asked, now) {
  const memory = require('../memory'), kept = memory({ q: asked, now }); memory.use(kept);
  return { q: kept.asks, kept, wrote: /** @param {any[]} ids */ (...ids) => { kept.changed(null); kept.touched(ids.length ? ids : null, ids); }, ends: () => { memory.use(null); } };
}
/** What an action of an AI model is of (apps/5699954.js), as its skill says it: the handles its references were born with, in small letters. A test has no Mench: apps/5699954.test.json says it @param {{ is: string }} a */
const about = a => { const skills = require('../skills'); if (!skills.say.has(a.is)) skills.stub(); return skills.say.names(a.is).map(x => x.born); };
module.exports = { fits, writes, remembers, about };
