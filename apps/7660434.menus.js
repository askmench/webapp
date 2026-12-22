'use strict';
// The menus of Agreements: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('AgreementsTabs', 'Agreements tabs', 'far fa-file-signature',
    'Whose signatures Agreements lists.', [
    ['collected', 'Collected by you'],
    ['signed', 'Signed by you'],
    ['all', 'Every note of the site', 'For administrators.']], { kind: 'tabs' }),
];
