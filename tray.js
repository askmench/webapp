// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities the ledger holds already
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // Direct Rentals: the app, its mark on a listing, what it keeps of one, and the columns it says them in
    { handle: 'DirectRentals', name: 'Direct Rentals', cover: 'far fa-file-signature', under: [['apps'], ['InputsNothing'], ['RequireMemberApps'], ['LeftMenu', 35, 'follow']],
      bio: 'The {listings} {Genie} is on for that are rented from a landlord: the rent of each, what hydro costs a month, the deposit withheld and how to reach the landlord. Beside each, what its last six months left: what the {PMS} says its owner earned on every {reservation} that checked in that month, less the rent and the hydro. For whoever runs {a space} the {listings} belong to.' },
    { handle: 'DirectRental', name: 'Direct Rental', cover: 'far fa-file-signature', named: 'DirectRentals', under: [['PMSImporter', 41]],
      bio: 'Placed over {a listing} that is rented from its landlord, by {a member} who runs {a space} it belongs to. Its rent, its hydro, its deposit and its landlord are kept beside it.' },
    { handle: 'DirectRentalRent', name: 'Monthly Rent', cover: 'far fa-money-bill', under: [['PrivateValues']], bio: 'What the landlord of a direct rental is paid each month, in the currency of the {listing}.' },
    { handle: 'DirectRentalHydro', name: 'Monthly Hydro', cover: 'far fa-bolt', under: [['PrivateValues']], bio: 'What hydro costs a direct rental each month, in the currency of the {listing}.' },
    { handle: 'DirectRentalDeposit', name: 'Deposit Withheld', cover: 'far fa-lock', under: [['PrivateValues']], bio: 'The deposit the landlord of a direct rental holds.' },
    { handle: 'DirectRentalLandlord', name: 'Landlord Contact', cover: 'far fa-address-card', under: [['PrivateValues']], bio: 'Who the landlord of a direct rental is and how to reach them: a name, an email, a phone number, and whatever else is good to have at hand.' },
    { handle: 'DirectRentalsMenus', name: 'Direct Rentals menus', cover: 'far fa-list-tree', named: 'DirectRentals', under: [['Menus', 36]], bio: 'Every menu, filter, column and name that Direct Rentals shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'DirectRentalsColumns', name: 'Direct Rentals columns', cover: 'far fa-table-columns', named: 'DirectRentals', under: [['DirectRentalsMenus', 1]], bio: 'What Direct Rentals says of each {listing}, a column each.' },
    { handle: 'DirectRentalsMonths', name: 'Last 6 months', cover: 'far fa-chart-simple', under: [['DirectRentalsColumns', 6]], bio: 'What each of the last six months left: what the owner earned on the {reservations} that checked in that month, less the rent and the hydro.' },
    // the nights a listing is blocked in its PMS: a kind of what a connection reads, the field it is kept in, and why a night is blocked
    { handle: 'PMSBlocks', name: 'Calendar Blocks', cover: 'far fa-ban', named: 'calendar', under: [['PMSObjects', 27]],
      bio: 'The nights {a listing} is blocked in the {PMS} with no {reservation} of its own on them, and why: another {listing} of the same home is booked, somebody blocked them, or they are kept free around a stay. Read brings them into Multi Calendar.' },
    { handle: 'PMSCalendarBlocks', name: 'Calendar Blocks', cover: 'far fa-ban', named: 'calendar', under: [['PMSListingProfile', 71], ['DynamicInputField'], [4255]],
      bio: 'The nights the {listing} is blocked with no {reservation} of its own on them, a line for each block: its first night, its last night and why.' },
    { handle: 'MultiCalendarMenus', name: 'Multi Calendar menus', cover: 'far fa-list-tree', named: 'MultiCalendar', under: [['Menus', 35]], bio: 'Every menu, filter, column and name that Multi Calendar shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'MultiCalendarBlocks', name: 'Why a night is blocked', cover: 'far fa-ban', under: [['MultiCalendarMenus', 1]], bio: 'Why nobody can book {a listing} on a night that has no {reservation} of its own.' },
    { handle: 'MultiCalendarBlocksLinkedListing', name: 'Linked listing', cover: 'far fa-link', named: 'Listings', under: [['MultiCalendarBlocks', 1]], bio: 'Another {listing} of the same home is booked.' },
    { handle: 'MultiCalendarBlocksByHand', name: 'Blocked by hand', cover: 'far fa-hand', under: [['MultiCalendarBlocks', 2]], bio: 'Somebody blocked these nights in the {PMS}.' },
    { handle: 'MultiCalendarBlocksAroundAStay', name: 'Kept free around a stay', cover: 'far fa-broom', under: [['MultiCalendarBlocks', 3]], bio: 'The {PMS} keeps these nights free before or after a stay, to prepare the {listing}.' },
    { handle: 'MultiCalendarBlocksOwnersStay', name: "Owner's stay", cover: 'far fa-house-user', under: [['MultiCalendarBlocks', 4]], bio: 'The {home owner} keeps these nights.' },
    { handle: 'MultiCalendarBlocksImported', name: 'Imported calendar', cover: 'far fa-calendar-arrow-down', named: 'calendar', under: [['MultiCalendarBlocks', 5]], bio: 'A {calendar} the {PMS} brings in from elsewhere holds these nights.' },
    { handle: 'MultiCalendarBlocksYearlyLimit', name: 'Yearly limit', cover: 'far fa-gauge-max', under: [['MultiCalendarBlocks', 6]], bio: 'The {listing} has had all the nights it may be booked in a year.' },
    { handle: 'MultiCalendarBlocksClosed', name: 'Closed', cover: 'far fa-door-closed', under: [['MultiCalendarBlocks', 7]], bio: 'The {listing} is closed on every night that is not opened in the {PMS}.' },
    { handle: 'MultiCalendarKept', name: 'Multi Calendar filters', cover: 'far fa-filter', named: 'MultiCalendar', under: [['PrivateValues']], bio: 'What you narrowed Multi Calendar to last, so that it opens on the same {listings} on every device.' },
    // the two switches a PMS keeps on a listing, each a filter of its own in Listings and in Multi Calendar
    { handle: 'ListingsFiltersListed', name: 'Listed', cover: 'far fa-filter', under: [['ListingsFilters', 6]], bio: 'Whether the {listing} is listed on its {channels}.' },
    { handle: 'ListingsPMSStatus', name: 'PMS status', cover: 'far fa-plug', named: 'PMSApps', under: [['ListingsMenus', 4]], bio: 'Whether {a listing} is active in its {PMS}, as {listings} are narrowed by it.' },
    { handle: 'ListingsPMSStatusActiveOrInactive', name: 'Active or inactive', cover: 'far fa-plug', under: [['ListingsPMSStatus', 1]], bio: 'Every {listing} the {PMS} holds.' },
    { handle: 'ListingsPMSStatusActive', name: 'Active', cover: 'far fa-plug', under: [['ListingsPMSStatus', 2]], bio: 'The {listing} is active in its {PMS}.' },
    { handle: 'ListingsPMSStatusInactive', name: 'Inactive', cover: 'far fa-plug', under: [['ListingsPMSStatus', 3]], bio: 'The {listing} is turned off in its {PMS}.' },
    { handle: 'ListingsListed', name: 'Listed', cover: 'far fa-tower-broadcast', under: [['ListingsMenus', 4]], bio: 'Whether {a listing} is listed on its {channels}, as {listings} are narrowed by it.' },
    { handle: 'ListingsListedOrNot', name: 'Listed or not', cover: 'far fa-tower-broadcast', under: [['ListingsListed', 1]], bio: 'Every {listing}, on its {channels} or not.' },
    { handle: 'ListingsListedListed', name: 'Listed', cover: 'far fa-tower-broadcast', under: [['ListingsListed', 2]], bio: 'The {PMS} has the {listing} listed on its {channels}.' },
    { handle: 'ListingsListedUnlisted', name: 'Unlisted', cover: 'far fa-tower-broadcast', under: [['ListingsListed', 3]], bio: 'The {PMS} has the {listing} on none of its {channels}.' }
  ],
  /** @type {any[][]} */ links: [['DirectRentalsColumns', 'Listings', 1], ['DirectRentalsColumns', 'DirectRentalRent', 2], ['DirectRentalsColumns', 'DirectRentalHydro', 3], ['DirectRentalsColumns', 'DirectRentalDeposit', 4], ['DirectRentalsColumns', 'DirectRentalLandlord', 5],
    ['ListingsPMSStatus', 'ListingsInThePMSDeletedThere', 4]],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ intents: []
};
