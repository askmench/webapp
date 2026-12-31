// @ts-check
// https://mench.com/@43006 Entity Filters
// What a type of link does to who may read an intent, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* A reference of some types closes the intent it stands in: from then on it opens to whoever wrote it, to whoever runs it or has its work (given.js), and to whom these references let in.
   Which types those are, and what each does, is said on Mench by where the type stands, and nowhere in the code:

     Entity Filters    the types that go by who somebody is: they name an entity, and mean who is in it
     Intent Filters    the types that go by what somebody has viewed: they name an intent
     List Exclusions   those of either that keep out. Every other one lets in
     "@AllOfThem"      what the link says that places a type under one of the first two, where it asks for all it names with that type. Every other one asks for one of them

   So a type of link that is new to Mench closes, lets in or keeps out as soon as it is placed there. What a type does is not said otherwise while a link of it stands: the database refuses it
   (append_via, db/schema.sql, MT005), so an intent that was closed stays closed, whoever changes what on these lists.

     const { LIMITS } = require('./limits')      every type that closes an intent, for `entity_type = ANY(…)`: one list, which changes in place when Mench does. Hand it on, never a copy of it
     limits.of({ by: 'entity', out: false, all: true })      the types that do this
     limits.does(type)                                       'entity', 'entity all', 'entity out', 'intent out all' …, or '' for a type that closes nothing

   What somebody has viewed opens nothing to them yet: the types under Intent Filters close, and that is all (GRANTED, server.js).
   A Mench whose lists hold nothing, one that has no @AllOfThem, a test and the first moment of a start go by what the lists held when they were first read here (HELD). */
const mench = require('./interactions'), { made } = require('./memory'), ID = require('./ids');
const HOW = require('./named')({ every: 'AllOfThem' }), N = Number;
/** @typedef {{ by: 'entity' | 'intent', out: boolean, all: boolean }} Does */
/** @param {'entity' | 'intent'} by @param {number} any @param {number} all @param {number} notAny @param {number} notAll @returns {[number, Does][]} */
const four = (by, any, all, notAny, notAll) => [[any, { by, out: false, all: false }], [all, { by, out: false, all: true }], [notAny, { by, out: true, all: false }], [notAll, { by, out: true, all: true }]];
const HELD = [...four('entity', ID.INCLUDES_ANY, ID.INCLUDES_ALL, ID.EXCLUDES_ANY, ID.EXCLUDES_ALL), ...four('intent', ID.VIEWED_ANY, ID.VIEWED_ALL, ID.UNVIEWED_ANY, ID.UNVIEWED_ALL)];
/** @type {Map<number, Does>} */ let said = new Map(HELD);
/** @type {number[]} */ const LIMITS = [...said.keys()];

/** The types that do this, as Mench has it now @param {{ by?: 'entity' | 'intent', out?: boolean, all?: boolean }} what @returns {number[]} */
const of = what => [...said].filter(([, does]) => Object.entries(what).every(([k, v]) => /** @type {any} */ (does)[k] === v)).map(([type]) => type);
/** The same as SQL: that a link is of one of these @param {string} col the type of the link, 'l.entity_type' @param {{ by?: 'entity' | 'intent', out?: boolean, all?: boolean }} what @param {number[]} [also] */
const is = (col, what, also = []) => { const all = [...also, ...of(what)]; return all.length === 1 ? col + ' = ' + all[0] : col + ' IN (' + (all.join(', ') || 0) + ')'; };
/** @param {any} type */
const does = type => { const d = said.get(N(type)); return d ? [d.by, d.out ? 'out' : '', d.all ? 'all' : ''].filter(Boolean).join(' ') : ''; };

/** What Mench says, from the links that place the types there @param {{ list: any, type: any, value: any }[]} rows @returns {Map<number, Does> | null} null where it says nothing, or not yet which ask for all they name */
function read(rows) {
  if (!HOW.id('every')) return null;
  const out = new Set(rows.filter(r => N(r.list) === ID.EXCLUSIONS).map(r => N(r.type))), now = new Map();
  for (const [by, on] of /** @type {['entity' | 'intent', number][]} */ ([['entity', ID.ENTITY_FILTERS], ['intent', ID.INTENT_FILTERS]])) for (const r of rows) if (N(r.list) === on) now.set(N(r.type), { by, out: out.has(N(r.type)), all: HOW.of(r.value) === 'every' });
  return now.size ? now : null;
}
/** @param {Map<number, Does>} now */
function use(now) { said = now; LIMITS.splice(0, LIMITS.length, ...now.keys()); return { closes: LIMITS.length, out: of({ out: true }).length, all: of({ all: true }).length }; }
/** Read them, or take them as they are kept: asked of the database again only once an interaction changed one of these lists. @param {Mench.Query} q */
async function look(q) {
  const rows = await made('what a type of link does to who may read', () => mench.links(q, { entity_in: [ID.ENTITY_FILTERS, ID.INTENT_FILTERS, ID.EXCLUSIONS], entity_type: ID.INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_in AS list, l.entity_out AS type, l.value', 'l.id'));
  return use(read(rows) || new Map(HELD));
}
module.exports = { LIMITS, of, is, does, look, read, use, HELD: () => new Map(HELD) };
