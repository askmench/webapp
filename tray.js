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
    // Today (apps/7970729.js): its menus, what the number beside it counts, and how many lines a part of it shows
    { handle: 'TodayMenus', name: 'Today menus', cover: 'far fa-list-tree', named: 'Today', under: [['Menus', 40]], bio: 'Every menu, filter, column and name that {Today} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'TodayDays', name: 'Days of Today', cover: 'far fa-calendar-day', named: 'Today', under: [['TodayMenus', 1]], bio: 'The days {Today} can show.' },
    { handle: 'TodayDaysToday', name: 'Today', cover: 'far fa-sun', under: [['TodayDays', 1]], bio: 'The day it is now, by the clock where each home stands.' },
    { handle: 'TodayDaysTomorrow', name: 'Tomorrow', cover: 'far fa-sunrise', under: [['TodayDays', 2]], bio: 'The day after: who arrives and who leaves, and how the cleaning between them stands.' },
    { handle: 'TodayParts', name: 'Parts of Today', cover: 'far fa-table-layout', named: 'Today', under: [['TodayMenus', 2]], bio: 'The parts of {Today}, from the top.' },
    { handle: 'TodayPartsNeedsYou', name: 'Needs you', cover: 'far fa-bell', under: [['TodayParts', 1]], bio: 'What somebody has to settle today, each a press away from where that is done.' },
    { handle: 'TodayPartsArriving', name: 'Arriving', cover: 'far fa-right-to-bracket', under: [['TodayParts', 2]], bio: 'The {guests} who arrive that day, the earliest first.' },
    { handle: 'TodayPartsLeaving', name: 'Leaving', cover: 'far fa-right-from-bracket', under: [['TodayParts', 3]], bio: 'The {guests} who leave that day, and how the cleaning after each stands.' },
    { handle: 'TodayPartsGuestsWaiting', name: '{Guests} waiting', cover: 'far fa-comment', under: [['TodayParts', 4]], bio: 'The {conversations} whose {guest} waits for an answer, whoever has waited longest first.' },
    { handle: 'TodayPartsToFix', name: 'To fix', cover: 'far fa-screwdriver-wrench', under: [['TodayParts', 5]], bio: 'What was reported in {Fix} and is still open, what is due first.' },
    { handle: 'TodayPartsMoney', name: 'Money that is late', cover: 'far fa-money-bill-wave', under: [['TodayParts', 6]], bio: 'What {guests} who arrive or are staying have still to pay, and the payouts that should have come by now and did not.' },
    { handle: 'TodayNeeds', name: 'What needs somebody', cover: 'far fa-bell-exclamation', named: 'Today', under: [['TodayMenus', 3]], bio: 'What {Today} counts as needing somebody. The number beside it in the {left menu} is the sum of these.' },
    { handle: 'TodayNeedsGuests', name: '{Guests} waiting for an answer', cover: 'far fa-comment', under: [['TodayNeeds', 1]], bio: 'The {conversations} with {guests} that wait in {Messages}.' },
    { handle: 'TodayNeedsCleanings', name: 'Cleanings to sort out', cover: 'far fa-broom', under: [['TodayNeeds', 2]], bio: 'A {guest} leaves that day, and the cleaning is missing, there twice, due on another day, or given to nobody.' },
    { handle: 'TodayNeedsUnits', name: 'Arrivals with no unit', cover: 'far fa-diagram-subtask', under: [['TodayNeeds', 3]], bio: 'Booked in a building, and no unit of it given yet.' },
    { handle: 'TodayNeedsFix', name: 'To fix by now', cover: 'far fa-screwdriver-wrench', under: [['TodayNeeds', 4]], bio: 'Reported in {Fix}, and due by that day.' },
    { handle: 'TodayNeedsOwed', name: '{Guests} who still have to pay', cover: 'far fa-credit-card', under: [['TodayNeeds', 5]], bio: 'They arrive that day or are staying, and the {PMS} says that part of it is not paid. An {Airbnb} {guest} is not among them: they paid {Airbnb}.' },
    { handle: 'CountWhatNeedsYouToday', name: 'What needs you today: {guests} who wait, cleanings to sort out, arrivals with no unit, what is to be fixed by now, and {guests} who have not paid all of it', cover: 'far fa-hashtag', under: [['NumbersThatWait']], bio: 'The sum of what stands under @TodayNeeds, for the day it is now.' },
    { handle: 'LinesOfAPartOfToday', name: 'Lines of a Part of Today', cover: 'far fa-hashtag', under: [['HospitalityLimits', 111, '8']], bio: 'How many of the {guests} who wait, of what is to be fixed and of the payouts that are late {Today} shows, before the rest is opened where it is kept.' },
  ],
  /** @type {any[][]} */ links: [
    ['apps', 'Today'], ['RequireMemberApps', 'Today'], ['CountWhatNeedsYouToday', 'Today'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'BeginTheDayWithWhatNeedsYou', title: 'Begin the day with what needs you', refs: ['Today'], after: 'RunHomesAndLookAfterGuests',
      words: ['One page to read every morning, for whoever looks after homes: {Today} says what the day brings in every home {Genie} is on for, and what somebody has to settle first.', '',
        '- On top stands what needs you: {guests} who wait for an answer, cleanings that are missing or that nobody has, arrivals with no unit, what is to be fixed by now, and {guests} who have not paid all of it. Press one, and you are where it is settled. The number beside {Today} in the {left menu} is the sum of them.',
        '- Who arrives, the earliest first: when they said they come, for how many nights, and whether somebody leaves that home first.', '- Who leaves, with how the cleaning after them stands, who has it, and when the next {guest} comes.',
        '- The {guests} who wait, with what they wrote last. What is to be fixed. And the money that is late: what a {guest} still has to pay, and the payouts that did not come.',
        '- Press a {guest} for their {reservation}, a home for all that is known about it, and a cleaning for its {task}.', '- Look at tomorrow the same way, the evening before.', '',
        'Each home has the day it is where it stands. No {AI model} is asked anything for this page.'].join('\n') },
  ]
};
