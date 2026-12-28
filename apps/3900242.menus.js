// App 3900242 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app: each the view it opens (TAB_OF, page/start.js)
  ListingsTabs: { listings: 'Listings', listingeditor: 'ListingEditor', mapping: 'Mapping', licenses: 'Licenses', listingchannels: 'ListingChannels', directrentals: 'DirectRentals' },
  // what ties listings to one another: the row of tabs of Mappings, all of them first. The entity of each of the others is what a link's value names (apps/3900242.js)
  ListingLinks: { _: 'names tips', '': 'EveryListingLink', calendar: 'CalendarSync', price: 'MirrorPricing', unit: 'SameRentalUnit' },
  // which columns the tab Editor shows, one choice at a time (PARTS, apps/3900242.editor.js)
  EditorParts: { words: 'ListingDescriptions', numbers: 'ListingTerms', custom: 'ListingCustomFields', amenities: 'Amenities', tags: 'ListingTags' },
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
