'use strict';
// The menus of Background View: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ServerFacts', 'The server in numbers', 'far fa-server',
    'What Background View says of the server itself.', [
    ['server', 'Server'], ['memory', 'Memory'], ['held', 'Held up'], ['answers', 'Answers'], ['tests', '@TestCases'], ['loops', '@Loops']], { kind: 'facts', names: true }),
];
