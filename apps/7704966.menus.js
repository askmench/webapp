'use strict';
// The menus of Duplicate Contacts: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('DuplicateBecomes', 'What becomes of a duplicate', 'far fa-code-merge',
    'What Duplicate Contacts can do with one of the people that share an email or a phone number.', [['merge', 'Merge'], ['apart', 'Not a duplicate'], ['later', 'Later']], { kind: 'choices', names: true }),
  M('DuplicatesAllBecome', 'What becomes of all the others', 'far fa-code-merge',
    'The same, for everyone in the group but the one that is kept.', [['merge', 'Merge'], ['apart', 'Not duplicates'], ['later', 'Later']], { kind: 'choices', names: true }),
];
