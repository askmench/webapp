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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'AnswerCutShort', name: 'Cut-Off Answer', cover: 'far fa-stopwatch', under: [['AISettings', null, '']], bio: 'An answer that broke off before its end: too long for what it may take, or the line was lost. It goes on from its own last word, and says here that it did, or that it stands as far as it goes.' },
    { handle: 'TimesACutAnswerGoesOn', name: 'Times a Cut-Off Answer Goes On', cover: 'far fa-stopwatch', under: [['AskingLimits', 39, '2']], bio: 'How often {an AI model} whose answer was cut short is asked to go on from its own last words.' },
    { handle: 'CharactersOfACutAnswerWorthKeeping', name: 'Characters of a Cut-Off Answer Worth Keeping', cover: 'far fa-stopwatch', under: [['AskingLimits', 40, '400']], bio: 'How much of an answer has to be there for it to be kept when the rest never came. With less, it counts as no answer.' },
    { handle: 'DaysBeforeAStayItsKeyIsTold', name: 'Days Before a Stay Its Key Is Told', cover: 'far fa-bell-concierge', under: [['GenieLimits', 27, '3']], bio: 'How many days before a confirmed stay a {guest} may be told how to get in. Until the stay ends, and never before it is confirmed.' }
  ],
  /** @type {any[][]} */ links: [
    // what Genie AI may tell a guest, each field under who is told (portfolio.js)
    ...['PMSTitle', 'PMSPropertyType', 'PMSRoomType', 'PMSCity', 'PMSState', 'PMSCountry', 'PMSNeighborhood', 'PMSAccommodates', 'PMSBedrooms', 'PMSBeds', 'PMSBathrooms', 'PMSCheckInTime', 'PMSCheckOutTime', 'PMSMinNights', 'PMSMaxNights', 'PMSCancellationPolicy', 'PMSSummary', 'PMSSpace', 'PMSGuestAccess', 'PMSTransit', 'PMSHouseRules', 'PMSGuestInteraction', 'Amenities', 'PMSGuestName', 'PMSReservationStatus', 'Channels', 'PMSCheckInDate', 'PMSCheckOutDate', 'PMSNights', 'PMSGuestsCount'].map((h, i) => ['GenieMayTellAnyoneWhoAsks', h, i + 1]),
    ...['PMSConfirmationCode', 'PMSCheckIn', 'PMSCheckOut', 'PMSAdults', 'PMSChildren', 'PMSInfants', 'PMSPets', 'PMSPlannedArrival', 'PMSPlannedDeparture', 'PMSSpecialRequests', 'PMSCurrency', 'PMSAccommodationFare', 'PMSCleaningFare', 'PMSSubtotal', 'PMSTotalTaxes', 'PMSTotalPaid', 'PMSBalanceDue', 'PMSAddress'].map((h, i) => ['GenieMayTellAGuestWithAConfirmedBooking', h, i + 1]),
    ...['PMSKeyCode', 'PMSCheckInInstructions'].map((h, i) => ['GenieMayTellTheSameNearTheirStay', h, i + 1]),
    ['PMSEventProfile', 'PMSRecordPrint', 10]
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'LoginAs', was: 'Login As', now: 'Login As\nSign in as another {member}, to try the {site} as they see it.' },
    { handle: 'DiscoveryTree', was: 'Discovery Tree', now: 'Discovery Tree\nThe walk through a tree: press Start on {an intent} that leads somewhere.' },
    { handle: 'checkmy', was: 'Check My', now: 'Check My\nYour own {links}, under Following on your {profile}.' },
    { handle: 'community', was: 'Community', now: 'Community\nWhoever follows {an entity}, on its {profile}.' },
    { handle: 'up', was: 'UP', now: 'UP\nWhat {an entity} follows, on its {profile}.' },
    { handle: 'AppStoreGroupsLive', was: 'Working here now.', now: 'Working here now: every {app} this {Mench} draws, unless it stands in another of these groups.' },
    { handle: 'AppStoreGroupsReadyToBuild', was: 'They read what the {ledger} already holds.', now: 'They read what the {ledger} already holds. {An app} placed here is closed to everyone, with all it does, until it is taken out again.' },
    { handle: 'AppStoreGroupsWaiting', was: 'Each one names the piece it waits for.', now: 'Each one names the piece it waits for. {An app} placed here is closed to everyone, with all it does, until it is taken out again.' },
    { handle: 'AppStoreGroupsToRetire', was: 'Replaced by how this platform works.', now: 'Replaced by how this platform works. {An app} placed here is closed to everyone, with all it does, until it is taken out again.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'GoOnFromYourLastWords', title: 'Go on from the last word of an answer that was cut short, so nothing is said twice', when: 'When an answer of {an AI model} broke off before its end.', refs: ['AIApps'], after: 'AnswerEveryNoteWell', by: '', words: `
You had begun to answer this, and your answer was cut off before its end. Below is what you wrote, to its very last character.

Go on from there. Write only what comes next, beginning with the character after the last one below, until your answer is whole and in the same shape as it began. Say nothing of it a second time. Write no word about this, no greeting and no code fence.

What you wrote:

{{words}}
` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
