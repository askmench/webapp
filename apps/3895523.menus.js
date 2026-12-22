'use strict';
// The menus of About: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('AboutParts', 'On this page', 'far fa-list',
    'The parts of the About page, in the order they stand in.', [
    ['overview', 'Overview'], ['harness', 'AI harness'], ['context', 'Context'], ['uses', 'Uses'], ['start', 'How to use'], ['signs', 'Notes and sources'],
    ['links', 'Links'], ['sequences', 'Sequences'], ['writing', 'Writing'], ['forms', 'Forms'], ['tasks', 'Tasks'], ['media', 'Photos and video'],
    ['ai', 'AI'], ['costs', 'AI costs'], ['privacy', 'Who reads what'], ['powers', 'Who may'], ['people', 'Following'], ['search', 'Search'],
    ['languages', 'Languages'], ['ledger', 'Ledger'], ['ideas', 'Ideas'], ['keys', 'Key sources'], ['sites', 'Sites'], ['apps', '@apps'],
    ['connectors', '@PMSImporter'], ['machines', 'For machines'], ['words', 'Glossary'], ['faq', 'Questions'], ['source', 'No owner'],
    ['status', 'Status']], { kind: 'choices' }),
  M('AboutKeyGroups', 'Groups of the key sources', 'far fa-layer-group',
    'The groups the sources that hold Mench together stand in, on the About page.', [
    ['ledger', 'The ledger'], ['ai', 'AI'], ['forms', 'Forms and files'], ['people', 'People, profiles and sites'], ['apps', 'Apps and menus']], { kind: 'names', names: true }),
];
