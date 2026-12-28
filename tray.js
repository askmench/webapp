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
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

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
    // the three sheets of Editor, and Tags, two tabs of Listings (apps/3900242.md)
    { handle: 'ListingContent', name: 'Content', cover: 'far fa-align-left', under: [['EditorParts', 1]], bio: 'What the {PMS} keeps of every {listing}: what it is called, where it is, what is said of it, its size, its times and its fees.\nWhat stands under this are the columns of that part of Editor, in this order. Place another field of {a listing} here and there is one more; sort them, and the columns follow.' },
    { handle: 'ListingChecklist', name: 'Checklist', cover: 'far fa-square-check', under: [['EditorParts', 2]], bio: 'What every {listing} has and has not, a box for each: its amenities, then its tags. A tick puts one on the {listing} in its {PMS}, and no tick takes it off.' },
    { handle: 'CustomFieldsOfListings', name: '{Custom Fields}', cover: 'far fa-puzzle-piece', under: [['EditorParts', 3]], bio: 'The {custom fields} of every {listing}: what an operator added to theirs in the {PMS}, such as a parking stall or a garbage day.' },
    { handle: 'ListingsByTag', name: 'Tags', cover: 'far fa-tags', under: [['ListingsTabs', 5]], bio: 'Every tag the {listings} have in their {PMS}, and how many have it. Press one to see which.' },
    { handle: 'CountListingTags', name: 'Tags of the {listings} {Genie} is on for', cover: 'far fa-hashtag', under: [['NumbersOfHowMany']], bio: 'Each tag once, however many {listings} have it.' },
  ],
  /** @type {any[][]} */ links: [
    ['CountListingTags', 'ListingsByTag'],
    // the columns of Content, in their order
    ...['PMSNickname', 'PMSTitle', 'PMSAddress', 'PMSSummary', 'PMSSpace', 'PMSGuestAccess', 'PMSNeighborhood', 'PMSTransit', 'PMSListingNotes', 'PMSGuestInteraction', 'PMSHouseRules', 'PMSCheckInInstructions', 'PMSCleaningInstructions', 'PMSPropertyType', 'PMSRoomType', 'PMSAccommodates',
      'PMSBedrooms', 'PMSBeds', 'PMSBathrooms', 'PMSArea', 'PMSCheckInTime', 'PMSCheckOutTime', 'PMSMinNights', 'PMSMaxNights', 'PMSCleaningFee', 'PMSSecurityDeposit', 'PMSGuestsIncluded', 'PMSExtraPersonFee', 'PMSBasePrice', 'PMSWeekendPrice', 'PMSWeeklyFactor', 'PMSMonthlyFactor', 'PMSCancellationPolicy', 'PMSTimezone'].map((field, i) => ['ListingContent', field, i + 1]),
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'ListingEditor', was: 'Every listing a line and what its PMS holds of it in the columns, to change many at once: descriptions, times and fees, custom fields, amenities and tags. A column can be changed in every listing shown, and a table goes into a spreadsheet and comes back. Nothing is sent before you have reviewed every change.',
      now: 'Every {listing} a line and what its {PMS} holds of it in the columns: its content, a checklist of its amenities and its tags, and its {custom fields}. Press a cell to change it, paste one into as many as you like, change a column in every {listing} shown, or take it all to a spreadsheet and back. Save says how many changes it sends to the {PMS}, and sends them.' },
    { handle: 'Listings', was: 'a sheet to change many at once, their licenses, the channels they are on,', now: 'a sheet to change many at once, their tags, their {licenses}, the {channels} they are on,' },
    { handle: 'EditorParts', was: 'Columns of the sheet', now: 'Parts of Editor' }, { handle: 'EditorParts', was: 'Which columns the tab Editor of Listings shows, one choice at a time.', now: 'What the tab Editor of {Listings} shows, one part at a time.' },
    { intent: 'KeepEveryListingInOnePlace', was: '- Editor changes many listings at once, as a sheet does: their descriptions, times and fees, custom fields, amenities and tags. Press a cell, change a whole column, or copy the table into a spreadsheet and paste it back. You review every change before any is sent to your booking system.',
      now: '- Editor changes many {listings} at once, as a spreadsheet does, over the whole screen: what each is called and says of itself, a checklist of its amenities and tags, and its {custom fields}. Press a cell to see all it holds and to change it, paste it into as many others as you like, or change a whole column. What you changed waits for you until you press Save, which says how many changes it sends to your booking system.\n- Tags lists every tag your {listings} have there, with how many have each.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // a page as wide as the window (page/columns.js, "the width of a page" in web/styles.css)
    { key: 'GiveEveryPageTheWholeWidth', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'],
      title: 'Give every page the whole width of the window, so it shows as much as it can', when: 'Whenever a page, or something on a page, is laid out.',
      words: ['The left menu stands at the far left of the window on every page, and the page has all the rest, whatever app it is. No page sets a width of its own.', '',
        'What is on a page uses the width in one of these ways, the same everywhere:', '',
        '- Things of different heights stand in columns, as many as fit: {intents}, {entities}, {records}, the boxes of a page of settings.', '- Lines that are all alike stand side by side: {listings}, people, {reservations}, files.',
        '- Two parts of one thing stand beside each other: somebody and what is theirs, {an intent} and what was said to it, a form and what it made.', '- A table, a calendar, a sheet and the box of a search are as wide as the page.', '- Words stay as long as one reads with ease.', '',
        'On a phone all of it is one column, in the same order, and nothing runs past the edge.', 'Before a page goes live it is looked at on a wide screen, a laptop, a tablet and a phone. How the code does each is in `docs/site.md`, under What a page does with its width.'].join('\n') },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // About: what a wide window and a phone show
    { key: 'SeeMoreAtOnceOnAWideScreen', after: 'MakeMenchYourOwn', title: 'See more at once on a wide screen', refs: ['LeftMenu'],
      words: ['Your left menu stands at the far left of the window, and the page has all the rest, whatever you open. The wider the window, the more of it you see at once:', '',
        '- {Intents} and {entities} stand in columns side by side.', '- Somebody stands beside what is theirs, and {an intent} beside what was said to it.', '- {Listings}, people and {reservations} stand several to a row, and a calendar shows its days as wide as there is room.', '',
        'Minimize Menu gives the page more still. On a phone the same page is one column, with your menu in the bar at its foot.'].join('\n') },
  ]
};
