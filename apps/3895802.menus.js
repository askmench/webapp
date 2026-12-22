'use strict';
// The menus of All Models: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ModelsColumns', 'Columns of All Models', 'far fa-table-columns',
    'The columns of the list of AI models. Pressing one orders the list by it.', [
    ['rank', 'Rank'], ['name', 'Model'], ['score', 'Total score'], ['released', '@ReleasedOn'], ['arena', '@ArenaScore'], ['iq', '@IntelligenceIndex'],
    ['tpt', '@TimePerTask'], ['cpt', '@CostPerTask'], ['input', 'Price per 1M tokens']], { kind: 'columns' }),
];
