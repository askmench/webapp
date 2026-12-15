// @ts-check
'use strict';
// The order of a list on the ledger, written once for every reader (Shervin, 13 December 2026, 6:30 pm: "like anything else
// on Mench, the source of the truth and the ordering must be on-chain, meaning that the user must have the correct followers
// in the correct order. And that should be reflected everywhere else ... if I were to ever want to re-sort any menu, I
// should be able to do that directly on Mench by simply re-sorting the followers of that given user").
//
// Until this file, the same list was read in three orders: the page of a user's followers took a number of 0 as "never
// sorted" and the newest first, the dropdowns took a 0 as coming before 1, and the left menu took the oldest first among
// equal numbers. So the left menu, the Tasks menu and Drive could stand in another order than the followers of the user
// they are drawn from. Every query that reads a list orders it with one of the two below, and nothing else orders by a
// link's number by hand (ledgerorder.test.js reads every file to hold that).

// What stands under a user (its followers): first the ones numbered by hand, 1, 2, 3 ... (Sort followers writes those),
// then the ones with no number, or 0 (what Reset order writes), the newest first. Equal numbers: the newest first.
const at = a => (a ? a + '.' : '');                         // a column of the table named a, or of the only table
const UNDER = (a = 'l') => `nullif(${at(a)}num, 0) NULLS LAST, ${at(a)}id DESC`;
// What a post leads to, and the links at a post: in the order its author gave them, then the oldest first.
const LEADS = (a = 'l') => `${at(a)}num NULLS LAST, ${at(a)}id`;
// The same, from its end: the last of it first.
const BACK = (a = 'l') => `${at(a)}num DESC NULLS LAST, ${at(a)}id DESC`;

// The same order in JavaScript, for rows already read: [{ id, num }] sorted as UNDER sorts them.
const under = rows => rows.slice().sort((x, y) => {
  const a = Number(x.num) || 0, b = Number(y.num) || 0;
  if (a && b && a !== b) return a - b;
  if (a && !b) return -1;
  if (b && !a) return 1;
  return Number(y.id) - Number(x.id);
});

module.exports = { UNDER, LEADS, BACK, under };
