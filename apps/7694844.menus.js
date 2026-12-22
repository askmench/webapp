'use strict';
// The menus of Share Results: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ShareHowMuch', 'How much of it', 'far fa-scissors',
    'How much of a conversation a shared copy holds.', [
    ['chat', 'The whole conversation it is in'], ['run', 'This note and everything under it'], ['post', 'This note only']], { kind: 'choices' }),
  M('ShareWith', 'Who can read the copy', 'far fa-eye',
    'Who a shared copy opens for.', [
    ['me', 'Only you'], ['project', 'A team'], ['people', 'Named people'], ['everyone', 'Everyone']], { kind: 'choices' }),
  M('WhoCanReadIt', 'Who can read it', 'far fa-eye',
    'Who can read a document or a fact that is kept.', [['1', 'Only you'], ['0', 'Everyone']], { kind: 'choices' }),
];
