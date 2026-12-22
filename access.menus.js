'use strict';
// The menu of Access: what a guest's way in can be, each a source on the ledger placed under it (menus.js says how, and what M
// takes). A name here is what its source was born with, once, as @Shervin (22 December 2026), and what the ledger says since is
// what shows. What Mench is: https://mench.com/about
module.exports = M => [
  M('AccessStates', 'States of a way in', 'far fa-key',
    'Whether an arriving guest has a way in written down.', [
    ['set', 'Way in written down', 'Genie AI can tell the guest from three days before they arrive.'],
    ['none', 'No way in', 'Nothing says how this guest gets in: no check-in instructions, no key code, and none of the fields you chose.'],
    ['unit', 'No unit yet', 'Booked on a building, and not given a unit of it yet.']], { kind: 'states', names: true, tips: true }),
];
