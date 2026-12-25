// App 3900242 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app: each the view it opens (TAB_OF, page/start.js)
  ListingsTabs: { listings: 'Listings', licenses: 'Licenses', listingchannels: 'ListingChannels', geniebilling: 'GenieBilling', directrentals: 'DirectRentals', mapping: 'Mapping' },
  // what ties two listings: the columns of Mapping, and what it is narrowed to. The entity of each is what a link's value names (apps/3900242.js)
  ListingLinks: { _: 'names', '': 'EveryListingLink', price: 'MirrorPricing', unit: 'SameRentalUnit', calendar: 'CalendarSync' },
  ListingsFilters: { _: 'names', tag: 'ListingsFiltersTags', genie: 'ListingsFiltersGenieStatus', pms: 'ListingsFiltersInThePMS', listed: 'ListingsFiltersListed',
    src: 'ListingsFiltersSource' },
  ListingsGenieStatus: { '': 'ListingsGenieStatusOnOrOff', on: 'ListingsGenieStatusOn', off: 'ListingsGenieStatusOff' },
  // (the two switches a PMS keeps on a listing: Multi Calendar is narrowed by them too)
  ListingsPMSStatus: { _: 'names', '': 'ListingsPMSStatusActiveOrInactive', active: 'ListingsPMSStatusActive', inactive: 'ListingsPMSStatusInactive', deleted: 'ListingsInThePMSDeletedThere' },
  ListingsListed: { '': 'ListingsListedOrNot', listed: 'ListingsListedListed', unlisted: 'ListingsListedUnlisted' },
  ListingFacts: { where: 'ListingFactsWhere', kind: 'ListingFactsKind', active: 'ListingFactsActiveInThePMS', listed: 'ListingFactsListedOnChannels',
    genie: 'ListingFactsGenie', sleeps: 'ListingFactsSleeps', price: 'ListingFactsBasePrice', channels: 'ListingFactsChannels', tags: 'ListingFactsTags',
    source: 'ListingFactsBroughtInBy' },
};
