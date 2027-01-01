// @ts-check
// https://mench.com/@43006 Entity Filters
// What a type of link does to who may read an intent, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* A reference of some types closes the intent it stands in to whoever is not signed in, and says which members it opens to. Which types those are, and what each does, is said on Mench by where
   the type stands, and nowhere in the code:

     Entity Filters        the types that go by who somebody is: they name an entity, and mean who is in it
     Intent Filters        the types that go by what somebody has viewed: they name an intent
     List Exclusions       those of either that keep out. Every other one lets in
     "@AllOfThem"          what the link says that places a type under one of the first two, where it asks for all it names with that type. Every other one asks for one of them
     Intent Interactions   what means that somebody has viewed an intent, beside opening it (View Intent): they went on from it in a walk, answered it or passed it

   Who reads an intent is one rule, whoever asks (GRANTED in server.js is the same in a question to the database, everyone in readers.js the same for a list of people). By the marks the types have today:

     whoever wrote it, and whoever runs it (_@), whatever else it says
     whoever does its work (+@), where it does not leave them out
     everybody else where both hold:
       who     in none of what it names with ,@, and not in all it names with .@. Then, where it says whom it is for, in one it names with ;@ or in every one it names with :@. Where it says only
               whom it is not for, or nothing of who, every member
       when    they have viewed one of what it names with ;# and every one it names with :#, none it names with ,# and not all it names with .#
     and nobody who is not signed in: an intent that leaves somebody out would be theirs to read as soon as they sign out

   So a type of link that is new to Mench closes, lets in or keeps out as soon as it is placed there. What a type does is not said otherwise while a link of it stands: the database refuses it
   (append_via, db/schema.sql, MT005), so an intent that was closed stays closed, whoever changes what on these lists.

     const { LIMITS } = require('./limits')      every type that closes an intent, for `entity_type = ANY(…)`: one list, which changes in place when Mench does. Hand it on, never a copy of it
     limits.of({ by: 'entity', out: false, all: true })      the types that do this
     limits.lets()                                           those that say whom an intent is for. One that carries any of them is for those alone
     limits.does(type)                                       'entity', 'entity all', 'entity out', 'intent out all' …, or '' for a type that closes nothing
     limits.viewed()                                         the types that mean that somebody has viewed an intent
     await limits.whom(q, [ids of intents])                  { kept: intent → whom it is for, not: intent → whom it leaves out }, each a list of entities. An intent in neither is for everybody
     await limits.when(q, an intent, a member, who)          what they have yet to view before it opens to them, or what they viewed that ended it

   A Mench whose lists hold nothing, one that has no @AllOfThem, a test and the first moment of a start go by what the lists held when they were first read here (HELD). */
const mench = require('./interactions'), { made } = require('./memory'), ID = require('./ids');
const HOW = require('./named')({ every: 'AllOfThem' }), N = Number;
/** @typedef {{ by: 'entity' | 'intent', out: boolean, all: boolean }} Does */
/** @param {'entity' | 'intent'} by @param {number} any @param {number} all @param {number} notAny @param {number} notAll @returns {[number, Does][]} */
const four = (by, any, all, notAny, notAll) => [[any, { by, out: false, all: false }], [all, { by, out: false, all: true }], [notAny, { by, out: true, all: false }], [notAll, { by, out: true, all: true }]];
const HELD = [...four('entity', ID.INCLUDES_ANY, ID.INCLUDES_ALL, ID.EXCLUDES_ANY, ID.EXCLUDES_ALL), ...four('intent', ID.VIEWED_ANY, ID.VIEWED_ALL, ID.UNVIEWED_ANY, ID.UNVIEWED_ALL)];
/** @type {Map<number, Does>} */ let said = new Map(HELD);
/** @type {number[]} */ const LIMITS = [...said.keys()];
const VIEWED = [ID.SEEN_INTENT, ID.WENT, ID.CHOOSE, ID.SKIP, ID.START]; let saw = VIEWED;

/** The types that do this, as Mench has it now @param {{ by?: 'entity' | 'intent', out?: boolean, all?: boolean }} what @returns {number[]} */
const of = what => [...said].filter(([, does]) => Object.entries(what).every(([k, v]) => /** @type {any} */ (does)[k] === v)).map(([type]) => type);
/** The same as SQL: that a link is of one of these @param {string} col the type of the link, 'l.entity_type' @param {{ by?: 'entity' | 'intent', out?: boolean, all?: boolean }} what @param {number[]} [also] */
const is = (col, what, also = []) => { const all = [...also, ...of(what)]; return all.length === 1 ? col + ' = ' + all[0] : col + ' IN (' + (all.join(', ') || 0) + ')'; };
const lets = () => of({ by: 'entity', out: false }), viewed = () => saw;
/** @param {any} type */
const does = type => { const d = said.get(N(type)); return d ? [d.by, d.out ? 'out' : '', d.all ? 'all' : ''].filter(Boolean).join(' ') : ''; };

/** What Mench says, from the links that place the types there @param {{ list: any, type: any, value: any }[]} rows @returns {Map<number, Does> | null} null where it says nothing, or not yet which ask for all they name */
function read(rows) {
  if (!HOW.id('every')) return null;
  const out = new Set(rows.filter(r => N(r.list) === ID.EXCLUSIONS).map(r => N(r.type))), now = new Map();
  for (const [by, on] of /** @type {['entity' | 'intent', number][]} */ ([['entity', ID.ENTITY_FILTERS], ['intent', ID.INTENT_FILTERS]])) for (const r of rows) if (N(r.list) === on) now.set(N(r.type), { by, out: out.has(N(r.type)), all: HOW.of(r.value) === 'every' });
  return now.size ? now : null;
}
/** @param {Mench.Query} q @param {any[]} ids @returns {Promise<{ kept: Map<number, number[]>, not: Map<number, number[]> }>} */
async function whom(q, ids) {
  const kept = new Map(), not = new Map();
  for (const l of ids.length ? await mench.links(q, { intent_in: ids, entity_type: of({ by: 'entity' }), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, entity_type AS type') : []) { const to = (said.get(N(l.type)) || { out: false }).out ? not : kept, k = N(l.intent_in); to.set(k, [...(to.get(k) || []), N(l.entity_in)]); }
  return { kept, not };
}
/** What keeps somebody out of an intent for now, where it is for them (`who`: whether it is, as SQL over its row p): { first: what they have yet to view, one of each of these lists of hashtags, past: what they viewed, which ended it }
 *  @param {Mench.Query} q @param {any} id @param {number} me @param {string} who @returns {Promise<{ first: string[][], past: string[] }>} */
async function when(q, id, me, who) {
  const rows = await mench.links(q, { with: { p: 'intent_in', p2: 'intent_out' }, intent_in: id, entity_type: of({ by: 'intent' }), entity_in: mench.NONE, entity_out: mench.NONE, if: who, given: { me } }, `l.entity_type AS type, p2.hashtag, EXISTS (SELECT 1 FROM mench.active_links v WHERE v.entity_in = :me AND v.intent_in = l.intent_out AND v.entity_type IN (${saw.join(', ')})) AS has`, 'l.id');
  const its = (/** @type {boolean} */ out, /** @type {boolean} */ all) => rows.filter((/** @type {any} */ r) => { const d = said.get(N(r.type)); return !!d && d.out === out && d.all === all; }), tags = (/** @type {any[]} */ xs) => xs.map(r => r.hashtag);
  const one = its(false, false), last = its(true, true);
  return { first: [...its(false, true).filter(r => !r.has).map(r => [r.hashtag]), ...(one.length && !one.some(r => r.has) ? [tags(one)] : [])], past: tags([...its(true, false).filter(r => r.has), ...(last.every(r => r.has) ? last : [])]) };
}
/** @param {Map<number, Does>} now */
function use(now) { said = now; LIMITS.splice(0, LIMITS.length, ...now.keys()); return { closes: LIMITS.length, out: of({ out: true }).length, all: of({ all: true }).length }; }
/** Read them, or take them as they are kept: asked of the database again only once an interaction changed one of these lists. @param {Mench.Query} q */
async function look(q) {
  const rows = await made('what a type of link does to who may read', () => mench.links(q, { entity_in: [ID.ENTITY_FILTERS, ID.INTENT_FILTERS, ID.EXCLUSIONS, ID.INTENT_FORMS], entity_type: ID.INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_in AS list, l.entity_out AS type, l.value', 'l.id'));
  const went = rows.filter((/** @type {any} */ r) => N(r.list) === ID.INTENT_FORMS).map((/** @type {any} */ r) => N(r.type)); saw = went.length ? [ID.SEEN_INTENT, ...went] : VIEWED;
  return use(read(rows) || new Map(HELD));
}
module.exports = { LIMITS, of, is, lets, viewed, does, whom, when, look, read, use, HELD: () => new Map(HELD) };
