'use strict';
// The menus of People: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('PeopleFilters', 'People filters', 'far fa-filter',
    'What the people of People can be narrowed by.', [
    ['genie', 'Genie status', 'Whether Genie is on for the person.'],
    ['source', 'Brought in by', 'The connection that brought the person in.']], { kind: 'filters', names: true }),
  M('PeopleGenieStatus', 'Genie status', 'far fa-wand-magic-sparkles',
    'Whether Genie is on for a person, as People narrows by it.', [
    ['', 'On or off'], ['on', 'Active on Genie'], ['off', 'Not active on Genie']]),
  M('PeopleGenieStates', 'A person on Genie', 'far fa-wand-magic-sparkles',
    'How a person stands with Genie, as their row says it.', [
    ['auto', 'On Genie as a guest', 'A guest of a Genie listing: every one of them is enrolled.'],
    ['on', 'On Genie', 'Genie was turned on for this person.'],
    ['off', 'Not on Genie', 'Genie is off for this person.']], { kind: 'states', names: true }),
  M('PersonSections', 'Parts of a person\'s window', 'far fa-address-card',
    'What the window of a person holds, part by part.', [
    ['genie', '@GenieUserActivated'], ['listings', 'Listings they are linked to'], ['bookings', 'Bookings'], ['tasks', 'Tasks given to them'],
    ['owns', 'Listings they own']], { kind: 'facts', names: true }),
];
