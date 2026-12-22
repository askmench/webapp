'use strict';
// The menus of History: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('LedgerOrders', 'Orders of the ledger', 'far fa-arrow-down-wide-short',
    'The orders the chains of the Ledger page can stand in. Each stands after the name of the field it goes by.', [
    ['new', 'newest first', 'By the number of the chain.'],
    ['old', 'oldest first', 'By the number of the chain.'],
    ['late', 'latest first', 'By the time it was written.'],
    ['early', 'earliest first', 'By the time it was written.'],
    ['long', 'longest first', 'By how much it holds.']], { kind: 'choices' }),
  M('LedgerStanding', 'Whether a chain still stands', 'far fa-link-slash',
    'What the chains of the Ledger page can be narrowed to.', [
    ['', 'Any'], ['live', 'No: it still stands'], ['voided', 'Yes: a later chain voided it']], { kind: 'choices' }),
];
