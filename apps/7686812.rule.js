// @ts-check
// App 7686812 on mench.com: Mass Edit Links (@MassEditLinks). A change of many values said once, as a rule. What Mench is, in full: https://mench.com/about
'use strict';
/* "Raise every cleaning price by 5" is one rule for many values. Somebody types it as a number with a sign, and no AI model is asked; or says it in words of their own, and a model puts those into rules (#PutAChangeOfManyIntoRules). It never says the new values
   themselves: they are worked out here, so no value is one that a model made up. Each rule is a line, which ones, a colon and what becomes of their number:

     * : +5                       every one, 5 more
     "1 bedroom", "studio" : +5% ~5     those whose title holds one of these, 5 percent more and then to the nearest 5
     !"hourly" & > 100 : x2       those without that word whose number is above 100, twice as much
     [3, 7] : =120                the third and the seventh that were shown, 120

   The first line that holds for a value is the one it goes by, and a value no line holds for stays as it is. Only the number in a value changes: "90 CAD" becomes "95 CAD". A value without one is only given another by an equals sign. */
const Sx = require('../say');
const N = Number, NUMBER = /-?\d[\d,]*(?:\.\d+)?/, num = (/** @type {any} */ v) => N(String(v).replace(/,/g, ''));
/** @typedef {{ op?: string, by?: number, percent?: boolean, text?: string }} How one thing that becomes of a number, or the words that take its place */
/** @typedef {{ n: number, title: string, value: string }} Row a value: its place among those shown, the title it stands in, what it is */

/** One thing that becomes of a number, or null. Pure @param {string} s @returns {How | null} */
function readOne(s) {
  const m = /^([+\-x~=])\s*(-?\d[\d,]*(?:\.\d+)?)\s*(%)?$/i.exec(s), by = m ? num(m[2]) : NaN; if (!m || !isFinite(by) || (m[3] && !/[+-]/.test(m[1])) || (m[1] === '~' && by <= 0)) return null;
  return { op: m[1].toLowerCase(), by, percent: !!m[3] };
}
/** What becomes of a value, one thing after another, or null. Pure @param {string} text @returns {How[] | null} */
function readHow(text) {
  const s = String(text || '').trim(), all = s ? s.split(/,\s+|\s+(?=[+\-x~=]\s*-?\d)/i).map(x => readOne(x.trim())) : []; if (all.length && all.every(Boolean)) return /** @type {How[]} */ (all);
  const t = /^=\s*(?:"([^"]*)"|(\S.*))$/.exec(s); return t ? [{ text: (t[1] ?? t[2]).trim() }] : null;
}
/** Which ones a rule is for: whether it holds for a row, or null. Pure @param {string} text @returns {((x: Row) => boolean) | null} */
function readWhich(text) {
  const tests = /** @type {((x: Row) => boolean)[]} */ ([]);
  for (const s of String(text || '').split('&').map(s => s.trim())) {
    const words = /^(!)?\s*("[^"]+"(?:\s*,\s*"[^"]+")*)$/.exec(s), than = /^([<>=])\s*(-?[\d.,]+)$/.exec(s), places = /^\[\s*\d+(?:[\s,]+\d+)*\s*\]$/.test(s) ? new Set((s.match(/\d+/g) || []).map(N)) : null;
    if (s === '*') tests.push(() => true);
    else if (words) { const list = (words[2].match(/"[^"]+"/g) || []).map(w => w.slice(1, -1).toLowerCase()); tests.push(x => list.some(w => x.title.toLowerCase().includes(w)) !== !!words[1]); }
    else if (than) { const by = num(than[2]); tests.push(x => { const m = NUMBER.exec(x.value), v = m ? num(m[0]) : NaN; return than[1] === '>' ? v > by : than[1] === '<' ? v < by : v === by; }); }
    else if (places) tests.push(x => places.has(x.n));
    else return null;
  }
  return x => tests.every(t => t(x));
}
/** What an AI model answered, line by line: some write the lines into a list, or between three backticks. Pure @param {any} text @returns {string} */
const plain = text => { const s = String(text || '').trim().replace(/^```\w*\n|\n?```$/g, '').trim(); if (s[0] === '[') try { const l = JSON.parse(s); if (Array.isArray(l) && l.every(x => typeof x === 'string')) return l.join('\n'); } catch (e) { /* lines that begin so */ } return s; };
/** The rules a text holds, a line for each. A line that is none is passed over, and a change alone is for every one. Pure @param {string} text */
function readRules(text) {
  const out = /** @type {{ which: (x: Row) => boolean, how: How[], line: string }[]} */ ([]); text = plain(text);
  for (const line of text.split('\n').map(s => s.replace(/^[\s>`-]+(?=["![<>=*])|`+$/g, '').trim())) { const i = line.lastIndexOf(': '), which = i > 0 ? readWhich(line.slice(0, i)) : null, how = which ? readHow(line.slice(i + 1)) : null; if (which && how) out.push({ which, how, line }); }
  const alone = out.length ? null : readHow(text); return alone ? [{ which: () => true, how: alone, line: '* : ' + String(text).trim() }] : out;
}
/** A value once a rule went over it: its number changed, and nothing else. Pure @param {string} value @param {How[]} how */
function applied(value, how) {
  const s = String(value ?? ''), m = NUMBER.exec(s); if (how[0].text !== undefined) return how[0].text; if (!m && how[0].op !== '=') return s; let v = m ? num(m[0]) : 0;
  for (const h of how) { const by = N(h.by), part = h.percent ? Math.abs(v) * by / 100 : by; v = h.op === '+' ? v + part : h.op === '-' ? v - part : h.op === 'x' ? v * by : h.op === '~' ? Math.round(v / by) * by : by; }
  // (as many decimals as it had, two at the most where it had none: 87.50 and 5 more are 92.50)
  const of = (/** @type {any} */ x) => (String(x).split('.')[1] || '').length, had = m ? of(m[0]) : 0, to = N((v + Number.EPSILON).toFixed(Math.max(2, had))), at = Number.isInteger(to) ? 0 : Math.max(had, of(to)), says = to.toLocaleString('en-US', { useGrouping: !!m && m[0].includes(','), minimumFractionDigits: at, maximumFractionDigits: at });
  return m ? s.slice(0, m.index) + says + s.slice(m.index + m[0].length) : says;
}
/** What these rules make of these values: the ones that come out otherwise, each with what it becomes. Pure @template {Row} T @param {ReturnType<typeof readRules>} rules @param {T[]} rows @returns {(T & { to: string })[]} */
const worked = (rules, rows) => rows.flatMap(x => { const r = rules.find(r => r.which(x)), to = r ? applied(x.value, r.how) : x.value; return to === x.value ? [] : [{ ...x, to }]; });
/** What becomes of a value, in words @param {How[]} how @returns {string} */
const sayHow = how => how.map(h => { const by = h.text === undefined ? N(h.by).toLocaleString('en-US') : h.text;
  return h.text !== undefined || h.op === '=' ? (by ? Sx('SayBecomes4ubw', "becomes “{}”", by) : Sx('SayIsEmptied1kam', "is emptied")) : h.op === '+' ? (h.percent ? Sx('SayPercentMore5vio', "{} percent more", by) : Sx('SayMore4ihj', "{} more", by))
    : h.op === '-' ? (h.percent ? Sx('SayPercentLess3nf1', "{} percent less", by) : Sx('SayLess0y2d', "{} less", by)) : h.op === 'x' ? Sx('SayTimesAsMuch2cz8', "{} times as much", by) : Sx('SayToTheNearest9zpb', "to the nearest {}", by); }).join(', ');
module.exports = { plain, readHow, readWhich, readRules, applied, worked, sayHow };
