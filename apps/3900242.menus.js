// App 3900242 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app: each the view it opens (TAB_OF, page/start.js)
  ListingsTabs: { listings: 'Listings', mapping: 'Mapping', licenses: 'Licenses', listingchannels: 'ListingChannels', directrentals: 'DirectRentals', listingtags: 'ListingsByTag', listingstudio: 'ListingStudio', homefile: 'HomeFile', listingeditor: 'ListingEditor' },
  // what ties listings to one another: the row of tabs of Mappings, all of them first. The entity of each of the others is what a link's value names (apps/3900242.js)
  ListingLinks: { _: 'names tips', '': 'EveryListingLink', calendar: 'CalendarSync', price: 'MirrorPricing', unit: 'SameRentalUnit' },
  // the sheets of the tab Editor (PARTS, apps/3900242.editor.js). What stands under one are its columns, but for the checklist and the custom fields, which are kinds of their own
  EditorParts: { _: 'names', content: 'ListingContent', financials: 'ListingFinancials', property: 'ListingProperty', stay: 'ListingStay', checklist: 'ListingChecklist', custom: 'CustomFieldsOfListings' },
  ListingsFilters: { _: 'names', tag: 'ListingsFiltersTags', genie: 'ListingsFiltersGenieStatus', pms: 'ListingsFiltersInThePMS', listed: 'ListingsFiltersListed',
    src: 'ListingsFiltersSource' },
  ListingsGenieStatus: { _: 'names', '': 'ListingsGenieStatusOnOrOff', on: 'ListingsGenieStatusOn', off: 'ListingsGenieStatusOff' },
  // (the two switches a PMS keeps on a listing: Multi Calendar is narrowed by them too)
  ListingsPMSStatus: { _: 'names', '': 'ListingsPMSStatusActiveOrInactive', active: 'ListingsPMSStatusActive', inactive: 'ListingsPMSStatusInactive', deleted: 'ListingsInThePMSDeletedThere' },
  ListingsListed: { _: 'names', '': 'ListingsListedOrNot', listed: 'ListingsListedListed', unlisted: 'ListingsListedUnlisted' },
  ListingFacts: { where: 'ListingFactsWhere', kind: 'ListingFactsKind', active: 'ListingFactsActiveInThePMS', listed: 'ListingFactsListedOnChannels',
    genie: 'ListingFactsGenie', sleeps: 'ListingFactsSleeps', price: 'ListingFactsBasePrice', channels: 'ListingFactsChannels', tags: 'ListingFactsTags',
    source: 'ListingFactsBroughtInBy' },
};
