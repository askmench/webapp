'use strict';
// The menus of Teams: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('TeamRoles', 'How a person is in a team', 'far fa-user-tag',
    'What the people of a team are called, by how each of them is in it.', [
    ['staff', 'Staff member', 'Brought in by a connection, as staff in a PMS.'],
    ['maker', 'Made it', 'Whoever made the team.'],
    ['admin', 'Administrator', 'Runs the team.'],
    ['member', 'Member', 'Belongs to the team.']], { kind: 'states', names: true }),
  M('TeamDefaults', 'Defaults of a team', 'far fa-sliders',
    'What a team sets for its members.', [['currency', 'Currency'], ['language', 'Language']], { kind: 'facts', names: true }),
];
