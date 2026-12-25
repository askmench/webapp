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
    { handle: 'HalfAnswer', name: 'Half Answer', cover: 'far fa-hand', under: [['AIUsage', null, '']], bio: 'An answer that broke off before its end and did not go on. Whoever it was written for reads it alone, and either publishes it as it is or drops it.' },
    { handle: 'AIAnswerTroublesShort', name: 'its answer broke off', cover: 'far fa-stopwatch', under: [['AIAnswerTroubles', 12]], bio: 'It stopped before its end, and what had come was dropped. Ask again, or ask another {AI model}.' }
  ],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'tree', was: 'Discovery Tree', now: 'Discovery Tree\nThe walk through a tree: press Start on {an intent} that leads somewhere.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'KnowWhatGuestyMeans', title: "Know what {Guesty} means by its own words, so a new word of its is answered here", when: "When {Guesty} hands over {a listing}, {a reservation}, a review, a message or a task.", refs: ['Guesty', 'PMSImporter'], words: `Each line says one thing, and the words Guesty has for it. Where Guesty begins to say it otherwise, add its word to the line. A word that stands on no line is taken as it is.

The words of a line are all that is said, with a comma between one way to say it and the next: a/b stands for either word, [a] for a word that may be missing, a* for every word that begins so, and three dots for more words of any kind. Capitals, accents and the marks between words make no difference. Where two lines have a word, the upper one counts.

booked through @@PMSChannelDirect: direct, website, websitebookings, website bookings, booking engine, bookingengine, be, guesty website, guestywebsite
booked through @@PMSChannelManual: manual
booked through @@Airbnb: ... airbnb* ...
booked through @@Bookingcom: ... booking* ...
booked through @@VRBO: ... homeaway* ..., ... home away* ..., ... vrbo* ...
booked through @@Expedia: ... expedia* ...
booked through @@Tripadvisor: ... tripadvisor* ..., ... trip advisor* ...
booked through @@RentalsUnited: ... rentals united* ..., ... rentalsunited* ...
booked through @@Agoda: ... agoda* ...
booked through @@ChannelGoogle: ... google* ...

a listing is @@PMSListingTypeSingle: single
a listing is @@PMSListingTypeMulti: mtl
a listing is @@PMSListingTypeSub: mtl child

a reservation is @@PMSReservationCanceled: canceled, cancelled

a guest rates @@PMSRatingCleanliness: ... clean* ...
a guest rates @@PMSRatingAccuracy: ... accura* ...
a guest rates @@PMSRatingCheckIn: ... check in ..., ... checkin* ...
a guest rates @@PMSRatingCommunication: ... communic* ...
a guest rates @@PMSRatingLocation: ... location* ...
a guest rates @@PMSRatingValue: ... value* ...
a guest rates @@PMSRatingComfort: ... comfort* ...
a guest rates @@PMSRatingFacilities: ... facilit* ...
a guest rates @@PMSRatingStaff: ... staff* ..., ... service* ...

a night is closed by @@MultiCalendarBlocksLinkedListing: sr
a night is closed by @@MultiCalendarBlocksByHand: m
a night is closed by @@MultiCalendarBlocksAroundAStay: pt
a night is closed by @@MultiCalendarBlocksOwnersStay: o
a night is closed by @@MultiCalendarBlocksImported: ic
a night is closed by @@MultiCalendarBlocksYearlyLimit: abl
a night is closed by @@MultiCalendarBlocksClosed: bd
a night is booked: b

a task is finished: completed, done, finished
a task is called off: canceled, cancelled
a task is under way: in progress, inprogress, started, working

a message is from the guest: guest
a message is from the host: host, user
a message is for the host alone: note
a message is a line of the log: log

a field holds a number: number
a field holds a date: date
a field belongs to a reservation: reserv*

a license form asks for an exemption: ... exempt* ...
a license form asks for the first name: ... f name, ... fname
a license form asks for the last name: ... l name, ... lname
a license form asks for a registration: ... reg num, ... regnum
a license form asks for its last day: ... expir* ...
a license form asks for an address: ... street/unit/u num/number, ... zip* ..., ... postal* ..., ... street name ..., ... approval* ...
a license form asks for its number: ... num/number, ... license number ..., ... lic num ...` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
