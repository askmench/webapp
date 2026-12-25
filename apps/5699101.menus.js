// App 5699101 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app (TABS, page/start.js): each a kind of person, called what the server calls it (`kind`, portfolio.js)
  PeopleTabs: { TeamUsers: 'TeamUsers', HomeOwners: 'HomeOwners', Vendors: 'Vendors', PhoneBook: 'PhoneBook', Guests: 'Guests' },
  PeopleFilters: { _: 'names', genie: 'PeopleFiltersGenieStatus', source: 'PeopleFiltersBroughtInBy' },
  PeopleGenieStatus: { '': 'PeopleGenieStatusOnOrOff', on: 'PeopleGenieStatusActiveOnGenie', off: 'PeopleGenieStatusNotActiveOnGenie' },
  PeopleGenieStates: { _: 'names', auto: 'PeopleGenieStatesOnGenieAsAGuest', on: 'PeopleGenieStatesOnGenie', off: 'PeopleGenieStatesNotOnGenie' },
  PersonSections: { _: 'names', genie: 'GenieUserActivated', listings: 'PersonSectionsListingsTheyAreLinkedTo', bookings: 'PersonSectionsBookings',
    tasks: 'PersonSectionsTasksGivenToThem', owns: 'PersonSectionsListingsTheyOwn' },
};
