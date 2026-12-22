'use strict';
// The menus of Credentials: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('CredentialFields', 'Fields of a credential', 'far fa-key',
    'What a credential holds, in the order it is asked for.', [
    ['title', 'Name'], ['url', 'Site or address'], ['username', 'User name or email'], ['password', 'Password'], ['notes', 'Notes']], { kind: 'facts', names: true }),
  M('CredentialColumns', 'Columns found in a file', 'far fa-table-columns',
    'The columns looked for in a file of credentials that is brought in.', [
    ['title', 'Name'], ['url', 'Site'], ['username', 'User name'], ['password', 'Password'], ['notes', 'Notes']], { kind: 'columns' }),
];
