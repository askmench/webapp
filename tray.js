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
    // Upcoming, the first tab of Financials (apps/7930776.js), and what each currency is worth (rates.js)
    { handle: 'Upcoming', name: 'Upcoming', cover: 'far fa-calendar-check', under: [['FinancialsTabs', 1]],
      bio: 'What your {reservations} still bring in: every confirmed one whose {guest} is staying now or still to arrive, the same that {Reservations} counts. Each with its total income, what the homeowner gets of it, its cleaning fee and its taxes, and all of them added up by currency, by {channel} and in US dollars.' },
    { handle: 'ExchangeRates', name: 'Exchange Rates', cover: 'far fa-money-bill-transfer', under: [['FinancialsMenus', 2]],
      bio: 'How many US dollars one of each currency is worth, and on which day it was so. Read every few hours from Frankfurter (frankfurter.dev), which makes one average of what the central banks of the world published for the day. {Financials} adds money in several currencies up by them: an estimate, and not what a bank would pay.\nA currency stands here once somebody has {a reservation} in it.' },
    { handle: 'JobExchangeRates', name: 'Read the {Exchange Rates}', cover: 'far fa-money-bill-transfer', under: [['BackgroundJobs', 28]], bio: 'The work of the {loop} #ReadWhatEachCurrencyIsWorth.' },
    { handle: 'UpcomingColumns', name: 'Columns of Upcoming', cover: 'far fa-table-columns', under: [['FinancialsMenus', 3]], bio: 'What Upcoming says of {a reservation} before its amounts, a column for each.' },
    { handle: 'UpcomingColumnsStay', name: 'Stay', cover: 'far fa-calendar', under: [['UpcomingColumns', 1]], bio: 'The day of the check-in and the day of the check-out, and how many nights lie between them.' },
    { handle: 'UpcomingColumnsGuest', name: '{Guest}', cover: 'far fa-user', under: [['UpcomingColumns', 2]], bio: 'Who booked it. A press on the name opens the {reservation}.' },
    { handle: 'UpcomingColumnsListing', name: '{Listing}', cover: 'far fa-house', under: [['UpcomingColumns', 3]], bio: 'Where they stay.' },
    { handle: 'UpcomingColumnsChannel', name: '{Channel}', cover: 'far fa-globe', under: [['UpcomingColumns', 4]], bio: 'Where it was booked.' },
    { handle: 'UpcomingAmounts', name: 'Amounts of Upcoming', cover: 'far fa-coins', under: [['FinancialsMenus', 4]], bio: 'What Upcoming adds up of every {reservation}: by currency, by {channel} and all together.' },
    { handle: 'UpcomingAmountsTotalIncome', name: 'Total income', cover: 'far fa-coins', under: [['UpcomingAmounts', 1]], bio: 'What the whole stay comes to, its cleaning, its fees and its taxes with it, as the {PMS} says it. The same total that {Reservations} shows.' },
    { handle: 'UpcomingAmountsHomeownerPayout', name: 'Homeowner payout', cover: 'far fa-house-user', under: [['UpcomingAmounts', 2]], bio: 'What the homeowner gets of it, as the {PMS} works it out.' },
    { handle: 'UpcomingAmountsCleaningFee', name: 'Cleaning fee', cover: 'far fa-broom', under: [['UpcomingAmounts', 3]], bio: 'What the {guest} pays for the cleaning. It is part of the total income.' },
    { handle: 'UpcomingAmountsTaxes', name: 'Taxes', cover: 'far fa-landmark', under: [['UpcomingAmounts', 4]], bio: 'The taxes of the stay, part of the total income. Below zero where the {channel} keeps a tax on its own fee back.' },
    { handle: 'CountUpcomingIncome', name: 'What your upcoming and current {reservations} bring in, in US dollars, estimated', cover: 'far fa-hashtag', under: [['NumbersOfHowMany']], bio: 'The total income of every {reservation} that {Reservations} counts, of the {listings} whose settings you may change. What is in another currency is counted at the average market rate of the day.' },
  ],
  /** @type {any[][]} */ links: [
    // the number beside Upcoming is that of Reservations, and the one beside Financials what those reservations bring in
    ['CountReservationsUpcoming', 'Upcoming'], ['CountUpcomingIncome', 'Financials'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'Financials', was: 'a tab for each part of it: every payout beside', now: 'a tab for each part of it: what your coming {reservations} bring in, every payout beside' },
    { handle: 'FinancialsTabs', was: 'an {app} each. It opens on the first.', now: 'the first of them what your coming {reservations} bring in, and each of the others {an app}. It opens on the first.' },
    { intent: 'KeepTheMoneyOfYourHomesInOnePlace', was: '- Reconciliation says how many of your past payouts', now: '- Upcoming says what your coming {reservations} bring in, all together in US dollars.\n- Reconciliation says how many of your past payouts' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'SeeWhatYourComingStaysBringIn', title: 'See what your coming {reservations} bring in', refs: ['Upcoming'], after: 'KeepTheMoneyOfYourHomesInOnePlace',
      words: ['{Financials} opens on Upcoming: the money of every confirmed {reservation} whose {guest} is staying now or still to arrive. They are the same that {Reservations} counts beside its name in the {left menu}.', '',
        '- One sum says what all of them bring in, in US dollars. It is the number beside {Financials} in the {left menu}.',
        '- Under it stand the sums of each currency. What is not in US dollars is counted at the average market rate of the day, which is shown with its day. So the sum in US dollars is an estimate.',
        '- Then what each {channel} brings in, and its share of the whole.',
        '- Then every {reservation}, the soonest check-in first, in the currency it was booked in: its total income, what the homeowner gets of it, its cleaning fee and its taxes. The total income is the same total that {Reservations} shows, with the taxes in it.',
        '- Search the list, or keep to one {channel} or one currency. Press a line to open the {reservation}.', '',
        'It is for whoever connected the {listings}, and for whoever runs {a space} they are shared with.'].join('\n') },
    // what the server reads by itself (rates.js)
    { key: 'ReadWhatEachCurrencyIsWorth', by: '', title: 'Read what each currency is worth', after: 'WatchWhatMenchDoesByItself',
      words: 'The server reads how many US dollars one of each currency under @@ExchangeRates is worth today, so that {Financials} can add money in several currencies up. It asks frankfurter.dev, which makes one average of what the central banks of the world published for the day, and tells it nothing but which currencies.\n\n@@Loops 10800\n@@JobExchangeRates' },
  ]
};
