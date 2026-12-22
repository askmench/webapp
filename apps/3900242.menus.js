'use strict';
// The menus of Listings: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ListingsFilters', 'Listings filters', 'far fa-filter',
    'What the listings of Listings can be narrowed by, one filter beside the other.', [
    ['tag', 'Tags', 'The tags a listing has in its PMS.'],
    ['genie', 'Genie status', 'Whether Genie is on for the listing.'],
    ['type', 'Type of unit', 'Whether the listing is a unit by itself, a multi-unit, or one of its units.'],
    ['src', 'Source', 'The connection that brought the listing in.'],
    ['pms', 'In the PMS', 'Whether the PMS calls the listing active and listed.']], { kind: 'filters', names: true }),
  M('ListingsGenieStatus', 'Genie status', 'far fa-wand-magic-sparkles',
    'Whether Genie is on for a listing, as Listings narrows by it.', [['', 'On or off'], ['on', 'On'], ['off', 'Off']]),
  M('ListingsUnitType', 'Type of unit', 'far fa-building',
    'The kinds of unit Listings can be narrowed to.', [
    ['main', 'Single and multi-unit', 'Every listing but the units of a multi-unit.'],
    ['single', 'Single units', 'The listings that are one unit.'],
    ['multi', 'Multi-units', 'The listings that stand for several units.'],
    ['sub', 'Units of multi-units', 'The units that belong to a multi-unit.']]),
  M('ListingsInThePMS', 'In the PMS', 'far fa-plug',
    'How a listing stands with its PMS\'s two switches, active and listed.', [
    ['', 'Active or not, listed or not'], ['active-listed', 'Active and listed'], ['active-unlisted', 'Active, unlisted'],
    ['inactive-listed', 'Inactive, listed'], ['inactive-unlisted', 'Inactive and unlisted'], ['deleted', 'Deleted there', 'A listing its PMS no longer has. It keeps what it held, and is in no other list.']]),
  M('ListingFacts', 'Facts of a listing', 'far fa-circle-info',
    'What the window of a listing says of it, line by line.', [
    ['where', 'Where'], ['kind', 'Kind'], ['active', 'Active in the PMS'], ['listed', 'Listed on channels'], ['genie', 'Genie'], ['sleeps', 'Sleeps'],
    ['price', 'Base price'], ['channels', 'Channels'], ['tags', 'Tags'], ['source', 'Brought in by']], { kind: 'facts' }),
];
