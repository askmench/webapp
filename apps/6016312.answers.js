// @ts-check
'use strict';
// The answers to an intent that asks several things at once. What Mench is, in full: https://mench.com/about
//
// An intent may be of several forms at the same time: it collects words, an address and a date, and a member goes through it only
// by giving all of them together. An intent that asks for one written thing keeps its answer as the words themselves, the value of
// the link that says the member went through it (apps/44328.js). One that asks for more keeps each as a link of its own (listed.js):
// the intent stands on the list of the form that asked, within the tree they started, for the member, and the value is the answer:
//
//     @Text   We arrive late                    @URL   https://example.com/booking                    @Number   3
//
// A signature stays the value of the link that says they went through, as where nothing else is asked (apps/7660434.js); what an
// intent picks among (its choices) and a file it is sent are links of their own too. Whoever may read what a member answered
// reads all of it together: SAID gives it as one text, and unpack its parts.
const { LISTED_INTENT: LISTED, TEXT, DATE, NUMBER, URL: ADDRESS } = require('../ids');
const N = Number, MARK = '\u2063';                              // (invisible, and nothing a member writes begins with it, so what stands together is never mistaken for their words)
const PARTS = ['text', 'date', 'number', 'url', 'sign'];      // what is written, in the order it is shown
const FORM = /** @type {Record<string, number>} */ ({ text: TEXT, date: DATE, number: NUMBER, url: ADDRESS });      // the list each stands on

/** As SQL: what somebody answered at an intent they went through, `l` being that link: their words, or everything they gave together @param {string} l */
const SAID = l => `coalesce((SELECT '${MARK}' || (jsonb_object_agg(CASE pt.entity_out ${Object.entries(FORM).map(([k, id]) => `WHEN ${id} THEN '${k}'`).join(' ')} END, pt.value)
  || CASE WHEN coalesce(${l}.value, '') <> '' AND left(${l}.value, 1) <> '${MARK}' THEN jsonb_build_object('sign', ${l}.value) ELSE '{}'::jsonb END)::text
  FROM mench.active_links pt WHERE pt.entity_type = ${LISTED} AND pt.intent_in = ${l}.intent_in AND pt.entity_in = ${l}.entity_in AND pt.intent_out = ${l}.intent_out AND pt.entity_out IN (${Object.values(FORM).join(', ')})), ${l}.value)`;
/** As SQL: whether what somebody answered there says something, whichever part of it: `holds` says of a value whether it does @param {string} l @param {(value: string) => string} holds */
const SAYS = (l, holds) => `(${holds(l + '.value')} OR EXISTS (SELECT 1 FROM mench.active_links pt WHERE pt.entity_type = ${LISTED} AND pt.intent_in = ${l}.intent_in AND pt.entity_in = ${l}.entity_in AND pt.intent_out = ${l}.intent_out AND pt.entity_out IN (${Object.values(FORM).join(', ')}) AND ${holds('pt.value')}))`;
/** The links that hold them, for one member, one intent and one tree: what is asked of mench.active_links @param {any} me @param {any} intent @param {any} root */
const AT = (me, intent, root) => ({ entity_type: LISTED, entity_out: Object.values(FORM), entity_in: N(me), intent_in: N(intent), intent_out: N(root) });
/** What several answers are written as: { value: of the link that says the member went through, rest: [[the list it stands on, the answer], …] } @param {Record<string, any>} parts */
const written = parts => ({ value: String(parts.sign || ''), rest: PARTS.filter(k => FORM[k] && parts[k] !== undefined && parts[k] !== null && String(parts[k]) !== '').map(k => /** @type {[number, string]} */ ([FORM[k], String(parts[k])])) });

/** What SAID gave: its parts where several were given together, null when it is the plain words of one answer @param {any} value @returns {Record<string, string> | null} */
function unpack(value) {
  const v = String(value ?? '');
  if (!v.startsWith(MARK + '{')) return null;
  try { const o = JSON.parse(v.slice(1)); if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const out = /** @type {Record<string, string>} */ ({}); for (const k of PARTS) if (typeof o[k] === 'string' && o[k]) out[k] = o[k]; return out; } catch (e) { return null; }
}
/** one part, whichever way it is kept: `kind` of several, or the value itself where there is one answer @param {any} value @param {string} kind */
const partOf = (value, kind) => { const u = unpack(value); return u ? u[kind] || '' : String(value ?? ''); };
/** all of it in words, for a list or a sheet: its parts one after another (a signature by the name signed with) @param {any} value */
function plain(value) {
  const u = unpack(value);
  if (!u) return String(value ?? '');
  return PARTS.filter(k => u[k]).map(k => k === 'sign' ? u[k].split('\n')[0] : u[k]).join(' · ');
}
/** whether two of them say the same @param {any} a @param {any} b */
const same = (a, b) => JSON.stringify(unpack(a) || String(a ?? '')) === JSON.stringify(unpack(b) || String(b ?? ''));
module.exports = { MARK, PARTS, FORM, SAID, SAYS, AT, written, unpack, partOf, plain, same };
