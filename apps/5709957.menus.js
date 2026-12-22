'use strict';
// The menus of Channels: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ChannelsOrder', 'Order', 'far fa-arrow-down-wide-short',
    'The orders the listings of Channels can stand in.', [
    ['', 'By name', 'The listings stand by their names.'],
    ['few', 'Fewest live channels first', 'The listings that are live on the fewest channels stand first.'],
    ['many', 'Most live channels first', 'The listings that are live on the most channels stand first.'],
    ['need', 'Most needing attention first', 'The listings with the most channels that need attention stand first.']]),
  M('ChannelsFilters', 'Channels filters', 'far fa-filter',
    'What the listings of Channels can be narrowed by.', [
    ['channel', 'Channel', 'One channel at a time.'],
    ['state', 'Show', 'How a listing stands on its channels.']], { kind: 'filters', names: true }),
  M('ChannelsShow', 'Show', 'far fa-filter',
    'How a listing stands on its channels, as Channels narrows by it.', [
    ['', 'Every listing'], ['live', 'With a live channel'], ['off', 'With a channel not live'], ['attention', 'With a channel needing attention'],
    ['soon', 'With a channel with no reservation in {} days'], ['quiet', 'With a channel with no reservation in {} days'],
    ['missing', 'Missing from a channel that counts'], ['na', 'With a channel not applicable'], ['none', 'With no channel']], { names: true }),
  M('ChannelsCellBecomes', 'What the picked cells become', 'far fa-table-cells',
    'What the cells picked in the grid of Channels can be set to.', [
    ['na', 'Not applicable', 'The channel is not for this listing: it counts nowhere.'],
    ['counts', 'Applicable', 'The channel counts for this listing.'],
    ['auto', 'Automatic: as the channel\'s rule says', 'The rule of the channel decides.']], { kind: 'choices' }),
  M('ChannelsTotals', 'Totals of the grid', 'far fa-table-columns',
    'The headings the grid of Channels has beside the channels themselves.', [
    ['listing', 'Listing'],
    ['live', 'Live', 'How many channels the listing is live on.'],
    ['need', 'Needs attention', 'How many channels of the listing need attention.'],
    ['on', 'Activated', 'Whether the channel counts.']], { kind: 'columns', names: true }),
  M('ChannelsSums', 'Sums of the grid', 'far fa-sigma',
    'The two lines over the grid of Channels that add every listing up.', [
    ['live', 'Live, of {} listings', 'How many of the listings shown are live on each channel.'],
    ['one', 'Live, of 1 listing', 'The same, where one listing is shown.'],
    ['need', 'Need attention', 'How many of them need attention on each channel.']], { kind: 'facts', names: true }),
];
