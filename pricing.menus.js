'use strict';
// The menus of Pricing: its tabs, the columns of its table and what a home can need a look for, each a source on the ledger placed
// under its menu (menus.js says how, and what M takes). A name here is what its source was born with, once, as @Shervin (22
// December 2026), and what the ledger says since is what shows. What Mench is: https://mench.com/about
module.exports = M => [
  M('PricingTabs', 'Tabs of Pricing', 'far fa-tag',
    'Which homes Pricing lists.', [['all', 'All homes'], ['look', 'Needs a look']], { kind: 'tabs' }),
  M('PricingColumns', 'Columns of Pricing', 'far fa-table-columns',
    'What Pricing says of each home.', [
    ['booked30', 'Next 30 nights', 'How much of them is booked, beside the home\'s market as your pricing tool gives it.'],
    ['free', 'Free nights', 'The nights of the next 30 with no booking on them.'],
    ['booked7', 'Next 7 nights', 'How much of them is booked, beside the market.'],
    ['base', 'Base price', 'The nightly price the tool starts from, and the one it recommends.'],
    ['range', 'Range', 'The lowest and the highest price the tool may set.'],
    ['last', 'Last booked', 'When the newest booking of it was made.']], { kind: 'columns', tips: true }),
  M('PricingFlags', 'What needs a look in Pricing', 'far fa-flag',
    'Why a home needs a look.', [
    ['behind', 'Behind its market', 'Booked at least 10 points less than its market over the next 30 nights.'],
    ['base', 'Base price is off', 'More than 10% away from the base price the tool recommends.'],
    ['stale', 'Prices not going out', 'The tool stopped sending its prices, or has not for 2 days.'],
    ['unpriced', 'No pricing tool', 'No pricing tool of yours prices this home.']], { kind: 'facts', names: true, tips: true }),
];
