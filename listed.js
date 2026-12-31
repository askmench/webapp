// @ts-check
// https://mench.com/@42189 Link Types
'use strict';
/* What a link says without a type of its own. What Mench is, in full: https://mench.com/about

   A type of link says how two things are connected, and there are few of them: the ones Mench was born with, under the four
   kinds (Follows, Views, Mentions, Ideas). What a link is about is said by an entity it names. So a setting, a state or a note
   needs an entity and never a type, and whoever renames that entity renames what is said.

     of an entity    it is placed under what is said of it: Include. entity_in what is said (a field, under @PrivateValues where only
                     its member and administrators read it), entity_out whom it is said of, num a second entity it names or a place,
                     value the rest. A second entity follows a merge (apps/7688806.js, by the list @SaysOfTwo)
     of an intent    it stands on a list: List Intent, one of the hidden types. entity_out the list, entity_in for whom or for what it
                     stands there, the intent in intent_in or intent_out (the other one says within which), num and value the rest
     of two entities  it is the type that says how they are connected, and the value references the entity that says what for: a project under
                     another is an Include whose value is @SubTeam, a name that comes from another a Follow whose value is @NamedAfter
     that something  was looked at, by a person, a loop or a job: View Entity and View Intent, hidden too

     what a list leaves out    what is in a list is placed under it, and what is left out of it is blocked from it: a Block from the list to that entity. No
                     link that places something says that it is not there

   What a member does with a press has the type that says it: Follow, Mute, Block, Vote Up, Vote Down, Save, Pin. */
const { INCLUDE, BLOCK, REMOVAL, LISTED_INTENT: LISTED } = require('./ids');

/** `l` puts an intent on the list `list`, as SQL: `l` names a link, `list` is an id, a column or the place of a parameter
    @param {string} l @param {string | number} list */
const onList = (l, list) => `${l}.entity_type = ${LISTED} AND ${l}.entity_out = ${list}`;
/** the same of any of these lists @param {string} l @param {string} lists */
const onLists = (l, lists) => `${l}.entity_type = ${LISTED} AND ${l}.entity_out = ANY(${lists})`;
/** `l` says `what` of an entity (its entity_out) @param {string} l @param {string | number} what */
const saysOf = (l, what) => `${l}.entity_type = ${INCLUDE} AND ${l}.entity_in = ${what} AND ${l}.entity_out IS NOT NULL AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL`;
/** `l` leaves an entity (its entity_out) out of `list`, by whoever may place there. The Block somebody presses on an entity is their own, and keeps it from them alone (apps/3453406.js)
    @param {string} l @param {string | number} list */
const leftOut = (l, list) => `${l}.entity_type = ${BLOCK} AND ${l}.entity_in = ${list} AND ${l}.entity_out IS NOT NULL AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL AND ${l}.entity_creator <> ${l}.entity_out`;
/** the same of any of these @param {string} l @param {string} whats */
const saysAnyOf = (l, whats) => saysOf(l, `ANY(${whats})`);
/** `l` says `what` for `whom`: at an intent, which stands on that list for them, or of them alone @param {string} l @param {string | number} what @param {string} whom */
const saysFor = (l, what, whom) => `((${onList(l, what)} AND ${l}.entity_in = ${whom}) OR (${saysOf(l, what)} AND ${l}.entity_out = ${whom}))`;
/** `l` connects two entities by a type whose value references `what`, a number: the value it has is '@' and that number
    @param {string} l @param {number} type @param {string | number} what */
const for$ = (l, type, what) => `${l}.entity_type = ${type} AND ${l}.value = '@' || ${what} AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL`;
/** does this value only name the entity a link is for? @param {any} value */
const isRef = value => /^@\d+$/.test(String(value || ''));
/** `c`, an interaction, put an intent on one of the lists `lists`, whatever became of it since: as it is said now, or by a link that had the list as its
    type and was not written again since @param {string} c @param {string} lists */
const wasPut = (c, lists) => `((${c}.entity_type = ${LISTED} AND ${c}.entity_out = ANY(${lists})) OR (${c}.entity_type = ANY(${lists}) AND NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = ${c}.id AND v.entity_type = ${LISTED})))`;
/** the list it put it on @param {string} c */
const putOn = c => `CASE WHEN ${c}.entity_type = ${LISTED} THEN ${c}.entity_out ELSE ${c}.entity_type END`;
/** the number by which a link came before or after others, `c` its interaction: its own, or, where it only says anew what stood there, that of the first link that did. A link is written anew
    at the moment it was written, or was given its type of today: no other names the interaction whose place it takes at the very time of that one @param {string} c */
const firstId = c => `coalesce((WITH RECURSIVE f AS (SELECT o.id, o.replaces, o.entity_type, o.time FROM mench.interactions o WHERE o.id = ${c}.replaces AND (o.entity_type <> ${c}.entity_type OR o.time = ${c}.time) AND o.entity_type <> ${REMOVAL}
  UNION ALL SELECT o.id, o.replaces, o.entity_type, o.time FROM f JOIN mench.interactions o ON o.id = f.replaces AND (o.entity_type <> f.entity_type OR o.time = f.time) AND o.entity_type <> ${REMOVAL}) SELECT min(f.id) FROM f), ${c}.id)`;
module.exports = { onList, onLists, saysOf, saysAnyOf, leftOut, saysFor, for$, isRef, wasPut, putOn, firstId };
