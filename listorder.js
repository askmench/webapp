// @ts-check
// https://mench.com/@4341 Interactions
'use strict';
const { REPLY } = require('./ids');
// The order of a list on Mench, written once for every reader.
//
// Every query that reads a list orders it with one of the two below, and nothing else orders by a link's number by hand
// (listorder.test.js reads every file to hold that): so the left menu, the Tasks menu and Drive stand in the order of the
// followers of the entity they are drawn from.

// What stands under an entity (its followers): first the ones numbered by hand, 1, 2, 3 ... (Sort followers writes those),
// then the ones with no number, or 0 (what Reset order writes), the newest first. Equal numbers: the newest first.
const at = a => (a ? a + '.' : '');                         // a column of the table named a, or of the only table
const UNDER = (a = 'l') => `nullif(${at(a)}num, 0) NULLS LAST, ${at(a)}id DESC`;
// The same where what stands under several of them is one line (`by`, interactions.js): by the first of its places.
const UNDER_ALL = (a = 'l') => `min(nullif(${at(a)}num, 0)) NULLS LAST, max(${at(a)}id) DESC`;
// What an intent leads to, and the links at an intent: in the order its author gave them, then the oldest first.
const LEADS = (a = 'l') => `${at(a)}num NULLS LAST, ${at(a)}id`;
// The same, from its end: the last of it first.
const BACK = (a = 'l') => `${at(a)}num DESC NULLS LAST, ${at(a)}id DESC`;

// A reply that says when it was sent has that second for its number, and no place in its intent's text ("+#Thread 1766690400.52188"): so the
// messages of a thread, each a reply to its first, are read in their order by one index (active_links_thread, db/schema.sql), the newest first.
const WHEN = (a = 'l') => `${at(a)}num > 1000000000`;
const sent = value => Number((/^(\d{10})(?:\.|$)/.exec(String(value || '')) || [])[1]) || 0;
// ...and the newest of the thread that `head` begins, of what `writers` wrote (SQL for each): its intent, or whatever else `what` says of that reply.
const NEWEST = (head, writers, what = a => a + '.intent_in') => `(SELECT ${what('nw')} FROM mench.active_links nw WHERE nw.intent_out = ${head} AND nw.entity_type = ${REPLY} AND ${WHEN('nw')} AND nw.entity_creator = ANY(${writers}::bigint[]) ORDER BY nw.num DESC, nw.id DESC LIMIT 1)`;
// ...and the one sent before a message, in its thread, by what the same connection wrote; `l` is the link by which the message answers the first.
const BEFORE = (l = 'l') => `(SELECT bf.intent_in FROM mench.active_links bf WHERE ${WHEN(l)} AND bf.intent_out = ${l}.intent_out AND bf.entity_type = ${l}.entity_type AND ${WHEN('bf')} AND bf.entity_creator = ${l}.entity_creator AND (bf.num, bf.id) < (${l}.num, ${l}.id) ORDER BY bf.num DESC, bf.id DESC LIMIT 1)`;

// The same order in JavaScript, for rows already read: [{ id, num }] sorted as UNDER sorts them.
const under = rows => rows.slice().sort((x, y) => {
  const a = Number(x.num) || 0, b = Number(y.num) || 0;
  if (a && b && a !== b) return a - b;
  if (a && !b) return -1;
  if (b && !a) return 1;
  return Number(y.id) - Number(x.id);
});

// Names in the order a reader expects, capitals and accents aside; titles besides read a number in them as one, so Unit 2 comes
// before Unit 10. One collator for each: told how each time, localeCompare makes a new one for every pair, and 25,000 names take
// more than a second, in which the server answers nobody, and not twenty milliseconds.
const { compare: names } = new Intl.Collator(undefined, { sensitivity: 'base' }), { compare: titles } = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

module.exports = { UNDER, UNDER_ALL, LEADS, BACK, WHEN, sent, NEWEST, BEFORE, under, names, titles };
