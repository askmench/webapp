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
    // Reports (apps/7966592.js): the ways it adds a month up, and what it says of one
    { handle: 'ReportViews', name: 'Ways a Month Is Added Up', cover: 'far fa-table-list', under: [['FinancialsMenus', 5]], bio: 'How {Reports} adds a month up: home by home, by city, by owner, by where the {guests} booked, or one month after the other. It opens on the first.' },
    { handle: 'ReportViewsByHome', name: 'By home', cover: 'far fa-house', under: [['ReportViews', 1]], bio: 'A line for each home. One that is listed twice is one home.' },
    { handle: 'ReportViewsByCity', name: 'By city', cover: 'far fa-city', under: [['ReportViews', 2]], bio: 'A line for each city, with all of its homes.' },
    { handle: 'ReportViewsByOwner', name: 'By owner', cover: 'far fa-user-tie', under: [['ReportViews', 3]], bio: 'A line for each owner, with all of their homes.' },
    { handle: 'ReportViewsByChannel', name: 'By {channel}', cover: 'far fa-tower-broadcast', under: [['ReportViews', 4]], bio: 'A line for each place the {guests} of the month booked at.' },
    { handle: 'ReportViewsByMonth', name: 'By month', cover: 'far fa-calendar', under: [['ReportViews', 5]], bio: 'The month, and the eleven before it.' },
    { handle: 'ReportFigures', name: 'What Is Said of a Month', cover: 'far fa-chart-simple', under: [['FinancialsMenus', 6]], bio: 'The figures of {Reports}, each beside the same month a year before.' },
    { handle: 'ReportFiguresIncome', name: 'Income', cover: 'far fa-coins', under: [['ReportFigures', 1]], bio: 'What {guests} pay before taxes: the nights, the cleaning and the fees. A stay over two months earns in each by its nights there.' },
    { handle: 'ReportFiguresOccupancy', name: 'Occupancy', cover: 'far fa-percent', under: [['ReportFigures', 2]], bio: 'The nights sold out of the nights that could be. The mark on the bar is the goal.' },
    { handle: 'ReportFiguresGoal', name: 'Goal', cover: 'far fa-bullseye', under: [['ReportFigures', 3]], bio: 'How full the home is to be, as {Pace Report} has it, where it is set. With it stands how many nights are missing.' },
    { handle: 'ReportFiguresAverageNight', name: 'Average night', cover: 'far fa-moon', under: [['ReportFigures', 4]], bio: 'What a night was sold for, without the cleaning and the fees.' },
    { handle: 'ReportFiguresNightsSold', name: 'Nights', cover: 'far fa-bed', under: [['ReportFigures', 5]], bio: 'The nights sold.' },
    { handle: 'ReportFiguresStays', name: 'Stays', cover: 'far fa-suitcase-rolling', under: [['ReportFigures', 6]], bio: 'The stays with a night in the month.' },
    { handle: 'ReportFiguresSinceLastYear', name: 'Since last year', cover: 'far fa-arrow-trend-up', under: [['ReportFigures', 7]], bio: 'Its income beside the same month a year before. A month that is not over stands beside what was booked of it by the same day.' },
  ],
  /** @type {any[][]} */ links: [
    ['apps', 'HostReports'], ['RequireMemberApps', 'HostReports'], ['FinancialsTabs', 'HostReports', 3], ['AppsWithoutANumber', 'HostReports'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'HostReports', was: 'how your homes do, a month at a time and beside last year. Income, occupancy and the average night, by home, by channel, by owner and by month.', now: 'how your homes do, a month at a time, beside their goals and last year. Income, occupancy and the average night, by home, by city, by owner, by {channel} and by month.' },
    { intent: 'KeepTheMoneyOfYourHomesInOnePlace', was: '- Pace Report says how fast your nights sell, and what to change in your prices.', now: '- Pace Report says how fast your nights sell, and what to change in your prices.\n- {Reports} says what your homes earned in a month, how full they were beside their goals, and how that was a year before.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'SeeWhatYourHomesEarn', title: 'See what your homes earn, a month at a time', refs: ['HostReports'], after: 'KeepTheMoneyOfYourHomesInOnePlace',
      words: ['Income, how full your homes are beside the goal you set for them, what a night is sold for, the nights and the stays, each beside last year. {Reports} is a tab of {Financials}.', '',
        '- Add a month up by home, by city, by owner or by where the {guests} booked, or see twelve months one after the other. Press a city or an owner for their homes alone.',
        '- The goal of a home is the one in {Pace Report}: change it there. A home that is behind says how many nights are missing.', '- Income is what {guests} pay before taxes: the nights, the cleaning and the fees.',
        '- A month that is not over stands beside what was booked of the same month by the same day last year.', '- A home that is listed twice counts once. Each currency stands on its own, and all of it together is estimated in US dollars at the average rate of the day.',
        '- It is for whoever connected the {listings}, and whoever runs {a space} they are shared with.'].join('\n') },
  ]
};
