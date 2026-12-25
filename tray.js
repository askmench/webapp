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
    { handle: 'ListingsTabs', name: 'Listings tabs', cover: 'far fa-table-columns', bio: 'The tabs of {Listings}: the {listings} themselves, and what is kept and shown about them.', under: [['ListingsMenus', 6]], named: 'Listings' },
    { handle: 'Mapping', name: 'Mapping', cover: 'far fa-link', bio: 'The links between two {listings}, and where each comes from: a price that follows another, two {listings} of one rental unit, and {calendars} that close one another.', under: [['ListingsTabs', 6]] },
    { handle: 'ListingLinks', name: 'Link type', cover: 'far fa-link', bio: 'What ties two {listings}, besides one being a unit of the other. Each is an Include link from one {listing} to the other, and the value of that link names one of these.', under: [['ListingsMenus', 7]] },
    { handle: 'EveryListingLink', name: 'Every link', cover: 'far fa-link', bio: 'Every link between two {listings}, whatever its type.', under: [['ListingLinks', 1]] },
    { handle: 'MirrorPricing', name: 'Mirror Pricing', cover: 'far fa-tags', bio: 'The second {listing} gets the prices of the first. It is set where the prices are made, at {PriceLabs}, read from there every hour, and changed there alone.', under: [['ListingLinks', 2]] },
    { handle: 'SameRentalUnit', name: 'Same Rental Unit', cover: 'far fa-door-open', bio: 'Two {listings} of one rental unit, listed more than once. {Members} who may change both map them, in {Direct Rentals} or in {Mapping}, as many as there are. In {Direct Rentals} they share one rent and one hydro, and what they earn is added up. Everywhere else each stays on its own.', under: [['ListingLinks', 3]] },
    { handle: 'CalendarSync', name: 'Calendar Sync', cover: 'far fa-calendar-check', bio: '{A reservation} of the first {listing} closes the same nights of the second. It is set in the {PMS}, at {Guesty} by a smart calendar rule, read from there every hour, and changed there alone.', under: [['ListingLinks', 4]] }
  ],
  /** @type {any[][]} */ links: [
    ['ListingsTabs', 'Listings', 1], ['ListingsTabs', 'Licenses', 2], ['ListingsTabs', 'ListingChannels', 3], ['ListingsTabs', 'GenieBilling', 4], ['ListingsTabs', 'DirectRentals', 5],
    // tabs of Listings now, and apps of no shelf of their own
    ['HiddenApp', 'Licenses'], ['HiddenApp', 'ListingChannels'], ['HiddenApp', 'GenieBilling'], ['HiddenApp', 'DirectRentals']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'Listings', was: 'The properties a PMS holds: single units, multi-unit properties and their sub-units.', now: 'The properties {a PMS} holds: single units, {multi-unit} properties and their sub-units. Beside them, each in a tab: their {licenses}, the {channels} they are on, what {Genie} costs, which of them are rented from a landlord and what each month leaves, and which are linked to one another.' },
    { handle: 'DirectRentals', was: 'less the rent and the hydro.', now: 'less the rent and the hydro. {Listings} that are mapped to one another as the same rental unit are one line.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ intents: []
};
