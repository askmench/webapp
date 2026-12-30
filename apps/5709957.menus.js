// App 5709957 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ChannelsOrder: { '': 'ChannelsOrderByName', few: 'ChannelsOrderFewestLiveChannelsFirst', many: 'ChannelsOrderMostLiveChannelsFirst',
    need: 'ChannelsOrderMostNeedingAttentionFirst' },
  ChannelsFilters: { _: 'names', channel: 'ChannelsFiltersChannel', state: 'ChannelsFiltersShow' },
  ChannelsShow: { _: 'names', '': 'ChannelsShowEveryListing', live: 'ChannelsShowWithALiveChannel', off: 'ChannelsShowWithAChannelNotLive',
    attention: 'ChannelsShowWithAChannelNeedingAttention', soon: 'ChannelsShowWithAChannelWithNoReservationInDays', quiet: 'ChannelsShowWithAChannelWithNoReservatioQuiet',
    missing: 'ChannelsShowMissingFromAChannelThatCounts', na: 'ChannelsShowWithAChannelNotApplicable', none: 'ChannelsShowWithNoChannel' },
  ChannelsCellBecomes: { na: 'ChannelsCellBecomesNotApplicable', counts: 'ChannelsCellBecomesApplicable', auto: 'ChannelsCellBecomesAutomaticAsTheChannelsRuleSays' },
  ChannelsTotals: { _: 'names', listing: 'ChannelsTotalsListing', live: 'ChannelsTotalsLive', need: 'ChannelsTotalsNeedsAttention', on: 'ChannelsTotalsActivated' },
  ChannelsSums: { _: 'names', live: 'ChannelsSumsLiveOfListings', one: 'ChannelsSumsLiveOf1Listing', need: 'ChannelsSumsNeedAttention' },
};
