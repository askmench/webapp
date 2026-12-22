'use strict';
// The menus of Licenses: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('LicensesTabs', 'Licenses tabs', 'far fa-id-card',
    'The tabs of Licenses: by listing, or by who holds the license.', [
    ['listings', '@Listings'],
    ['holders', 'License holders', 'Everyone who holds a license, each with the listings it covers.']]),
  M('LicensesShow', 'Licenses filters', 'far fa-filter',
    'What the listings of Licenses can be narrowed to, by how each one\'s license stands.', [
    ['', 'Every listing', 'Every listing, whatever its license.'],
    ['none', 'No license', 'The listings that need a license and have none.'],
    ['soon', 'Expires soon', 'The listings whose license expires soon.'],
    ['expired', 'Expired', 'The listings whose license has expired.'],
    ['unseen', 'Not shown live', 'The listings whose license is not shown on a channel where they are live.'],
    ['exempt', 'License exempt', 'The listings that need no license.'],
    ['unread', 'Not read', 'The listings whose license could not be read.'],
    ['required', 'License Required', 'The listings that need a license.'],
    ['set', 'License Set', 'The listings that have a license.']]),
  M('LicensesColumns', 'Columns of the licenses', 'far fa-table-columns',
    'The columns of the licenses, before the channels themselves.', [
    ['listing', '@Listings'],
    ['holder', 'License holder'],
    ['local', 'Local', 'The number of the city or the municipality.'],
    ['federal', 'Provincial or federal', 'The number of the province, the state or the country.']], { kind: 'columns', names: true }),
];
