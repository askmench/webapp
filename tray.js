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
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity (@@6683 to one the code knows by its number, ids.js) and ##Name to an intent, one of this tray too; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // the apps of Talk To Genie that are being made, each written before its code so that its files can be named by its number. Each is placed under apps with its code
    { handle: 'Today', name: 'Today', cover: 'far fa-sun', under: [['AppsProperties', 1]],
      bio: 'What needs you this morning, on one page: who arrives and who leaves, which cleans are done and which nobody has, the {guests} who wait for an answer, what is to be fixed, and the money that is late. It is of the {listings} of your {spaces}, by the clock where each home stands.' },
    { handle: 'HomeFile', name: 'Home File', cover: 'far fa-house-circle-check', under: [['ListingsMenus']],
      bio: 'Everything that is known about a home, on one page: what its {PMS} says, what its {custom fields} hold, the {skills} and the {intents} about it, and every question {Genie} could not answer there. It says what is missing, and what nobody has looked at for long.' },
    { handle: 'ListingStudio', name: 'Listing Studio', cover: 'far fa-star-half-stroke', under: [['ListingsMenus']],
      bio: 'How good each {listing} is on each {channel}, as a score: its title, its photos, its amenities, its rules and its {ratings}, and what to change first.' },
    { handle: 'GenieScorecard', name: 'Genie Scorecard', cover: 'far fa-gauge-high', under: [['GenieAIMenus']],
      bio: 'How well {Genie} answers: what it answered by itself, how often it was right, what it cost, and which topics may go out without anybody looking first.' },
    { handle: 'Upsells', name: 'Upsells', cover: 'far fa-cart-plus', under: [['ReservationsMenus']],
      bio: 'What a {guest} can have more of: an early check-in, a late checkout, the empty nights beside their stay and a longer stay. {Genie} offers it where the home is free, and the {guest} pays by card.' },
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
