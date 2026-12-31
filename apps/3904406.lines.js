// @ts-check
// App 3904406 on mench.com: Loops (@Loops). What a loop says: when, only if, do, ask first. What Mench is, in full: https://mench.com/about
'use strict';
/* A loop is an intent, and everything it does is said by lines of it, each an entity with a value:

     When        @Loops 0 9 * * *             its times. What starts it besides stands under @Loops (3904406.starts.js)
     Only if     @SameGuestGoesOn = 0         a measure, and what it is compared with (apps/7949897.rules.js): a work is done for what fits every such line
     Do          @CheckoutCleaningSync        its works: the entities under @LoopLinesDo. One taken off that list is done by no loop
                 @DaysAheadForCleanings 21    a number such a work goes by, where this loop goes by another than the rest of the site (numbers.js)
     Ask first   @WaitForAYes                 at its times it only looks and says what it would do, and does it once its writer says yes

   The code knows what a work can measure and which numbers it goes by (`works`), and no rule. What holds where a loop says nothing is on Mench as well: "= 0" on
   the link that places a measure under its work, and the number everybody goes by. A line that cannot be read ("@SameGuestGoesOn perhaps") is said, and that
   work is not done: better left than done without a condition. Whoever changes these lines on the page changes the words of the intent (`changed`), so that it always says all of it. */
const mench = require('../interactions'), entities = require('../entities'), rules = require('./7949897.rules'), numbers = require('../numbers'), { MENTION } = require('../ids');
const { LoopLines: LINES } = require('./3904406.menus');
const N = Number, low = (/** @type {string} */ h) => String(h).toLowerCase(), ASK = 'WaitForAYes';
/** @typedef {{ measures?: Record<string, string>, yes?: string[], numbers?: Record<string, string> }} Work what it can measure and the numbers it goes by, each under what the code calls it; `yes`: the measures that say 1 for yes and 0 for no */
/** @typedef {{ key: string, op: string, n: number, own: boolean }} If */
/** @typedef {{ h: string, born: string, if: If[], by: Record<string, number>, odd: string[] }} Does */
const alone = (/** @type {string} */ h) => new RegExp('^\\s*@' + h + '(?![A-Za-z0-9_])', 'i');
/** The words of a loop with these lines in them: a handle → what is to follow it ('': nothing), or null where no line is to name it. One that is there is changed where it stands, a new one comes last
    @param {string} text @param {Record<string, string | null>} set */
function changed(text, set) {
  let lines = String(text).replace(/\s+$/, '').split('\n');
  for (const [h, v] of Object.entries(set)) { const is = alone(h), at = lines.findIndex(l => is.test(l)), line = '@' + h + (v ? ' ' + v : '');
    lines = v === null ? lines.filter(l => !is.test(l)) : at < 0 ? [...lines, line] : lines.flatMap((l, i) => (i === at ? [line] : is.test(l) ? [] : [l])); }
  return lines.join('\n');
}

/** @param {{ q: Mench.Query, made: any, works: Record<string, Work> }} x */
module.exports = ({ q, made, works }) => {
  const all = Object.entries(works).map(([h, w]) => ({ h, born: low(h), measures: w.measures || {}, numbers: w.numbers || {}, yes: w.yes || [] }));
  // the works that stand under Do, each with what stands under it, and every entity such a line can name
  const held = () => made('what a loop can say', async () => { const top = await entities.tree(q, LINES.do, 2), who = await entities.named(q, [ASK, ...all.flatMap(w => [w.h, ...Object.values(w.measures), ...Object.values(w.numbers)])]);
    return { on: top && top.kids.length ? new Map(top.kids.map((/** @type {any} */ w) => [w.born, w])) : null, at: (/** @type {string} */ h) => who[low(h)] || null }; });
  const id = (/** @type {any} */ h, /** @type {string} */ of) => (h.at(of) || { id: 0 }).id;
  /** One work as a loop says it, by the lines of that loop: what a stay, a listing, whatever it works on has to be, and the loop's own numbers @param {any} h @param {any} w @param {Map<number, string>} said @returns {Does} */
  function one(h, w, said) {      // (a measure Mench does not hold yet is a condition nobody can read: until it stands there, its work is not done)
    const under = new Map((((h.on && h.on.get(w.born)) || {}).kids || []).map((/** @type {any} */ k) => [k.id, k.value])), x = /** @type {Does} */ ({ h: w.h, born: w.born, if: [], by: {}, odd: [] }), odd = (/** @type {string} */ of) => x.odd.push('@' + h.at(of).handle + ' ' + said.get(id(h, of)));
    for (const [key, of] of Object.entries(w.measures)) { if (!h.at(String(of))) { x.odd.push('@' + of); continue; } const own = said.get(id(h, String(of))), c = rules.asked(key, own || under.get(id(h, String(of))) || ''); if (c) x.if.push({ ...c, own: !!own }); else if (own) odd(String(of)); }
    for (const [key, of] of Object.entries(w.numbers)) { const own = said.get(id(h, String(of))), n = numbers.numberOf(own); if (own && n === null) odd(String(of)); else if (own) x.by[key] = /** @type {number} */ (n); }
    return x;
  }
  // the lines of a loop: an entity → what follows it
  async function linesOf(/** @type {number} */ intent) {
    const said = new Map(); if (!intent) return said;
    for (const r of await mench.links(q, { intent_in: intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in, entity_type, value', 'id')) if (N(r.entity_type) === MENTION || !said.has(N(r.entity_in))) said.set(N(r.entity_in), String(r.value || '').trim());
    return said;
  }
  /** What a loop says: { asks: it waits for a yes, does: its works, each with what it is to be done for and its own numbers, refs: every entity it names } @param {number} intent */
  async function read(intent) {
    const [h, said] = await Promise.all([held(), linesOf(intent)]);
    return { asks: said.has(id(h, ASK)), does: all.filter(w => said.has(id(h, w.h)) && (!h.on || h.on.has(w.born))).map(w => one(h, w, said)), refs: [...said.keys()] };
  }
  /** The same as the page shows it, each by its entity: { asks, ask, does: [{ handle, name, cover, odd, if: [{ handle, name, about, yes, op, n, own }], by: [{ handle, name, about, n, own }] }] }. A measure with no `op` is not asked @param {number} intent */
  async function shown(intent) {
    const { at } = await held(), x = await read(intent), of = (/** @type {string} */ h) => { const e = at(h); return e && { handle: e.handle, name: e.name, cover: e.cover, about: e.about }; };
    return { asks: x.asks, ask: of(ASK), does: x.does.map(d => { const w = /** @type {any} */ (all.find(y => y.h === d.h));
      return { ...of(d.h), odd: d.odd, if: Object.entries(w.measures).map(([key, h]) => { const c = d.if.find(y => y.key === key); return of(String(h)) && { ...of(String(h)), yes: w.yes.includes(key) || undefined, op: c ? c.op : '', n: c ? c.n : null, own: !!c && c.own }; }).filter(Boolean),
        by: Object.entries(w.numbers).map(([key, h]) => of(String(h)) && { ...of(String(h)), n: d.by[key] ?? numbers.of(String(h)), own: key in d.by }).filter(Boolean) }; }) };
  }
  /** The lines a member asked for, as `changed` takes them, or null where one of them is none this loop can say @param {number} intent @param {any} want a handle → a condition, a number, true or false, or '' for what everybody goes by */
  async function wanted(intent, want) {
    const may = await shown(intent), out = /** @type {Record<string, string | null>} */ ({}), names = (/** @type {any} */ x, /** @type {string} */ h) => !!x && low(x.handle) === low(h);
    for (const [h, v] of Object.entries(want || {})) {
      const said = String(v ?? '').trim(), one = may.does.flatMap(d => d.if).find(y => names(y, h)), n = may.does.flatMap(d => d.by).find(y => names(y, h));
      if (names(may.ask, h)) out[may.ask.handle] = v === true ? '' : null;
      else if (one && (!said || rules.asked('is', said))) out[one.handle] = said || null; else if (n && (!said || numbers.numberOf(said) !== null)) out[n.handle] = said || null;
      else return null;
    }
    return Object.keys(out).length ? out : null;
  }
  return { read, one: async (/** @type {number} */ intent, /** @type {string} */ work) => one(await held(), all.find(w => w.h === work), await linesOf(intent)), shown, wanted };
};
Object.assign(module.exports, { changed });
