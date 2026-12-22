// App 3900242 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ListingsFilters: { _: 'names', tag: 'ListingsFiltersTags', genie: 'ListingsFiltersGenieStatus', type: 'ListingsFiltersTypeOfUnit', src: 'ListingsFiltersSource',
    pms: 'ListingsFiltersInThePMS' },
  ListingsGenieStatus: { '': 'ListingsGenieStatusOnOrOff', on: 'ListingsGenieStatusOn', off: 'ListingsGenieStatusOff' },
  ListingsUnitType: { main: 'ListingsUnitTypeSingleAndMultiUnit', single: 'ListingsUnitTypeSingleUnits', multi: 'ListingsUnitTypeMultiUnits',
    sub: 'ListingsUnitTypeUnitsOfMultiUnits' },
  ListingsInThePMS: { '': 'ListingsInThePMSActiveOrNotListedOrNot', 'active-listed': 'ListingsInThePMSActiveAndListed', 'active-unlisted': 'ListingsInThePMSActiveUnlisted',
    'inactive-listed': 'ListingsInThePMSInactiveListed', 'inactive-unlisted': 'ListingsInThePMSInactiveAndUnlisted', deleted: 'ListingsInThePMSDeletedThere' },
  ListingFacts: { where: 'ListingFactsWhere', kind: 'ListingFactsKind', active: 'ListingFactsActiveInThePMS', listed: 'ListingFactsListedOnChannels',
    genie: 'ListingFactsGenie', sleeps: 'ListingFactsSleeps', price: 'ListingFactsBasePrice', channels: 'ListingFactsChannels', tags: 'ListingFactsTags',
    source: 'ListingFactsBroughtInBy' },
};
