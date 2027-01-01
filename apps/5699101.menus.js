// App 5699101 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app (TABS, page/start.js): each a kind of person, called what the server calls it (`kind`, apps/3900176.js). Projects stands before them, an app that Mench places there
  PeopleTabs: { TeamUsers: 'TeamUsers', HomeOwners: 'HomeOwners', Guests: 'Guests', Landlords: 'Landlords', LicenseHolders: 'LicenseHolders', Leads: 'Leads' },
  PeopleFilters: { _: 'names', genie: 'PeopleFiltersGenieStatus', source: 'PeopleFiltersBroughtInBy' },
  PeopleGenieStatus: { _: 'names', '': 'PeopleGenieStatusOnOrOff', on: 'PeopleGenieStatusActiveOnGenie', off: 'PeopleGenieStatusNotActiveOnGenie' },
  PeopleGenieStates: { _: 'names', auto: 'PeopleGenieStatesOnGenieAsAGuest', on: 'PeopleGenieStatesOnGenie', off: 'PeopleGenieStatesNotOnGenie' },
  PersonSections: { _: 'names', account: 'PersonSectionsTheirAccount', pay: 'PersonSectionsPay', genie: 'GenieUserActivated', listings: 'PersonSectionsListingsTheyAreLinkedTo', bookings: 'PersonSectionsBookings',
    tasks: 'PersonSectionsTasksGivenToThem', owns: 'PersonSectionsListingsTheyOwn' },
  // Leads (apps/5699101.leads.js): what one would be, how it stands, which of them are shown, and what is asked of one
  LeadKinds: { _: 'names all', '': 'LeadKindsAll', TeamUsers: 'TeamUsers', HomeOwners: 'HomeOwners', Guests: 'Guests', Landlords: 'Landlords', LicenseHolders: 'LicenseHolders' },
  LeadStages: { _: 'names all', new: 'LeadNew', contacted: 'LeadContacted', talks: 'LeadInConversation', won: 'LeadWon', lost: 'LeadNotNow' },
  LeadsShown: { _: 'names', open: 'LeadsShownOpen', all: 'LeadsShownAll' },
  LeadFields: { _: 'names', name: 'LeadName', email: 'LeadEmail', phone: 'LeadPhone', place: 'LeadPlace', link: 'LeadLink', next: 'LeadNextStep', details: 'LeadDetails', homes: 'LeadHomes' },
  // the pages a space has for whoever has no account (apps/5699101.pages.js)
  LeadPages: { _: 'names tips', join: 'Join', earn: 'Earn', guestlist: 'GuestList' },
  // how often an agent is asked: once, or as a loop does (apps/5699101.page.agents.js)
  AskedHowOften: { once: 'AskedOnce', day: 'AskedEveryDay', week: 'AskedEveryWeek' }
};
