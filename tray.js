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
    // Pace Report (apps/7930787.js): its views, orders, days and columns
    { handle: 'PaceMenus', name: 'Pace Report menus', cover: 'far fa-list-tree', named: 'PaceReport', under: [['Menus', 40]], bio: 'Every menu, filter, column and name that {Pace Report} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'PaceViews', name: 'Pace Report views', cover: 'far fa-table-columns', named: 'PaceReport', under: [['PaceMenus', 1]], bio: 'The ways {Pace Report} is shown. It opens on the first.' },
    { handle: 'PaceViewReport', name: 'Report', cover: 'far fa-chart-column', under: [['PaceViews', 1]], bio: 'All your {listings} as one: how much is booked beside your goal, the market and a year ago, what stands out, what to do about it, and a line for each {listing}.' },
    { handle: 'PaceViewCalendar', name: 'Calendar', cover: 'far fa-calendar-days', under: [['PaceViews', 2]], bio: 'Every night of the next three months, in blue where it is booked earlier than your goal needs, in amber where it is behind. Of one {listing} it says what each night costs.' },
    { handle: 'PaceViewPickup', name: 'Pickup', cover: 'far fa-chart-line', under: [['PaceViews', 3]], bio: 'What was booked and what was cancelled in the last days, day by day, by month and by {channel}.' },
    { handle: 'PaceViewSuggestions', name: 'Suggestions', cover: 'far fa-lightbulb', under: [['PaceViews', 4]], bio: 'What to change for each {listing}, and why. Each is reviewed before it is sent to the pricing tool, or set aside.' },
    { handle: 'PaceOrders', name: 'Order', cover: 'far fa-arrow-down-wide-short', under: [['PaceMenus', 2]], bio: 'In which order {Pace Report} lists the {listings}.' },
    { handle: 'PaceOrderBehind', name: 'Furthest behind', cover: 'far fa-arrow-down-wide-short', under: [['PaceOrders', 1]], bio: 'The ones furthest behind what their goal needs by now first.' },
    { handle: 'PaceOrderStake', name: 'Most at stake', cover: 'far fa-coins', under: [['PaceOrders', 2]], bio: 'By what the nights that should be booked by now, and are not, would earn.' },
    { handle: 'PaceOrderBooked', name: 'Most booked', cover: 'far fa-arrow-up-wide-short', under: [['PaceOrders', 3]], bio: 'The ones with the most of the next 30 nights booked first.' },
    { handle: 'PaceOrderName', name: 'By name', cover: 'far fa-arrow-down-a-z', under: [['PaceOrders', 4]], bio: 'By the name of the {listing}.' },
    { handle: 'PacePickupDays', name: 'Pickup days', cover: 'far fa-calendar-range', under: [['PaceMenus', 3]], bio: 'How many days back Pickup looks. The number on each is how many; it looks back 30 at the most.' },
    { handle: 'PacePickup7Days', name: '7 days', cover: 'far fa-calendar-range', under: [['PacePickupDays', 1, '7']], bio: 'What was booked and cancelled in the last 7 days.' },
    { handle: 'PacePickup14Days', name: '14 days', cover: 'far fa-calendar-range', under: [['PacePickupDays', 2, '14']], bio: 'What was booked and cancelled in the last 14 days.' },
    { handle: 'PacePickup30Days', name: '30 days', cover: 'far fa-calendar-range', under: [['PacePickupDays', 3, '30']], bio: 'What was booked and cancelled in the last 30 days.' },
    { handle: 'PaceColumns', name: 'Pace Report columns', cover: 'far fa-table-columns', named: 'PaceReport', under: [['PaceMenus', 4]], bio: 'What {Pace Report} says of {a listing}, a column each.' },
    { handle: 'PaceColumnsLast30', name: 'Last 30 nights', cover: 'far fa-calendar-check', under: [['PaceColumns', 2]], bio: 'How much of the last 30 nights was booked.' },
    { handle: 'PaceColumnsNext30', name: 'Next 30 nights', cover: 'far fa-calendar', under: [['PaceColumns', 3]], bio: 'How much of the next 30 nights is booked.' },
    { handle: 'PaceColumnsNext90', name: 'Next 90 nights', cover: 'far fa-calendars', under: [['PaceColumns', 4]], bio: 'How much of the next 90 nights is booked.' },
    { handle: 'PaceColumnsBooked7', name: 'Booked in 7 days', cover: 'far fa-calendar-plus', under: [['PaceColumns', 5]], bio: 'How many nights were booked in the last 7 days, and how many were cancelled.' },
    { handle: 'PaceColumnsPrice', name: 'Base price', cover: 'far fa-tag', under: [['PaceColumns', 6]], bio: 'The base price its pricing tool holds.' },
    { handle: 'PaceColumnsToDo', name: 'To do', cover: 'far fa-lightbulb', under: [['PaceColumns', 7]], bio: 'How many changes are suggested.' },
    { handle: 'PaceCompares', name: 'Beside a window of nights', cover: 'far fa-scale-balanced', under: [['PaceMenus', 5]], bio: 'What a window of nights of one {listing} is compared with, a column each.' },
    { handle: 'PaceComparesBooked', name: 'Booked', cover: 'far fa-calendar-check', under: [['PaceCompares', 1]], bio: 'How much of it is booked.' },
    { handle: 'PaceComparesNeeded', name: 'Needed', cover: 'far fa-bullseye', under: [['PaceCompares', 2]], bio: 'How much of it has to be booked by now for the goal.' },
    { handle: 'PaceComparesMarket', name: 'Market', cover: 'far fa-buildings', under: [['PaceCompares', 3]], bio: 'How much the homes around it are booked, as its pricing tool says.' },
    { handle: 'PaceComparesYearAgo', name: 'A year ago', cover: 'far fa-clock-rotate-left', under: [['PaceCompares', 4]], bio: 'How much of the same nights was booked a year ago today.' },
    { handle: 'PaceComparesRate', name: 'A night earns', cover: 'far fa-tag', under: [['PaceCompares', 5]], bio: 'What a booked night of it earns on average, before cleaning and tax.' },
    { handle: 'PaceComparesEarned', name: 'Earned', cover: 'far fa-sack-dollar', under: [['PaceCompares', 6]], bio: 'What its booked nights earn together, before cleaning and tax.' },
    // what a rule of Pace Report asks about, and what it may propose (rules.js)
    { handle: 'PaceMeasures', name: 'Pace measures', cover: 'far fa-gauge', under: [['PaceMenus', 6]], bio: 'What is measured of {a listing}, or of the units that are priced together. A rule of {Pace Report} asks about one by naming it with a number, such as at least 15.' },
    { handle: 'PaceLast30', name: 'Percent booked, last 30 nights', cover: 'far fa-calendar-check', under: [['PaceMeasures', 1]], bio: 'How many of 100 nights were booked, of the last 30 that could be sold.' },
    { handle: 'PaceNext7', name: 'Percent booked, next 7 nights', cover: 'far fa-calendar-day', under: [['PaceMeasures', 2]], bio: 'How many of 100 nights are booked, of the next 7 that can be sold.' },
    { handle: 'PaceNext30', name: 'Percent booked, next 30 nights', cover: 'far fa-calendar', under: [['PaceMeasures', 3]], bio: 'How many of 100 nights are booked, of the next 30 that can be sold.' },
    { handle: 'PaceNext90', name: 'Percent booked, next 90 nights', cover: 'far fa-calendars', under: [['PaceMeasures', 4]], bio: 'How many of 100 nights are booked, of the next 90 that can be sold.' },
    { handle: 'PaceBehindGoal30', name: 'Points behind the goal, next 30 nights', cover: 'far fa-bullseye', under: [['PaceMeasures', 5]], bio: 'How far the next 30 nights are behind what the goal needs to be booked by now, in points of a hundred. Below zero they are ahead. How much is needed by now is read from how early your own nights sold in the last year.' },
    { handle: 'PaceBehindGoal90', name: 'Points behind the goal, next 90 nights', cover: 'far fa-bullseye', under: [['PaceMeasures', 6]], bio: 'How far the next 90 nights are behind what the goal needs to be booked by now, in points of a hundred. Below zero they are ahead.' },
    { handle: 'PaceMarket30', name: 'Percent booked in the market, next 30 nights', cover: 'far fa-buildings', under: [['PaceMeasures', 7], ['PrivateValues']], bio: 'How many of 100 nights are booked in the homes around it, of the next 30, as its pricing tool says.' },
    { handle: 'PaceBehindMarket30', name: 'Points behind the market, next 30 nights', cover: 'far fa-buildings', under: [['PaceMeasures', 8]], bio: 'How far its next 30 nights are behind the homes around it, in points of a hundred. Below zero they are ahead.' },
    { handle: 'PaceBehindLastYear30', name: 'Points behind last year, next 30 nights', cover: 'far fa-clock-rotate-left', under: [['PaceMeasures', 9]], bio: 'How far its next 30 nights are behind where the same nights were a year ago today, in points of a hundred. Below zero they are ahead.' },
    { handle: 'PaceDaysWithoutABooking', name: 'Days without a booking', cover: 'far fa-hourglass', under: [['PaceMeasures', 10]], bio: 'How many days ago it was booked last.' },
    { handle: 'PaceNightsBooked7', name: 'Nights booked in 7 days', cover: 'far fa-calendar-plus', under: [['PaceMeasures', 11]], bio: 'How many nights were booked in the last 7 days, whenever they are.' },
    { handle: 'PaceNightsCancelled7', name: 'Nights cancelled in 7 days', cover: 'far fa-calendar-xmark', under: [['PaceMeasures', 12]], bio: 'How many nights were cancelled in the last 7 days, whenever they are.' },
    { handle: 'PaceOpenNights7', name: 'Open nights of the next 7', cover: 'far fa-calendar-day', under: [['PaceMeasures', 13]], bio: 'How many of its next 7 nights are open. Of several units it is the average of a unit.' },
    { handle: 'PaceGapNights30', name: 'Gap nights of the next 30', cover: 'far fa-brackets-square', under: [['PaceMeasures', 14]], bio: 'How many of its next 30 nights stand open between two stays, in gaps too short for most stays.' },
    { handle: 'PaceOpenWeekends30', name: 'Percent of weekend nights open, next 30', cover: 'far fa-champagne-glasses', under: [['PaceMeasures', 15]], bio: 'How many of 100 nights of a Friday or a Saturday are open, of the next 30.' },
    { handle: 'PaceOpenWeekdays30', name: 'Percent of weekday nights open, next 30', cover: 'far fa-briefcase', under: [['PaceMeasures', 16]], bio: 'How many of 100 nights from Sunday to Thursday are open, of the next 30.' },
    { handle: 'PaceAboveRecommended', name: 'Percent above the recommended base price', cover: 'far fa-arrows-up-down', under: [['PaceMeasures', 17]], bio: 'How far its base price is above the one its pricing tool recommends, in percent. Below zero it is lower.' },
    { handle: 'PaceAboveMinimum', name: 'Percent above the minimum price', cover: 'far fa-arrow-up-from-line', under: [['PaceMeasures', 18]], bio: 'How far its base price is above its minimum price, in percent.' },
    { handle: 'PaceDaysPricesNotSent', name: 'Days its prices were not sent', cover: 'far fa-paper-plane', under: [['PaceMeasures', 19]], bio: 'How many days ago its pricing tool sent its prices last. A very large number means that they are not sent at all.' },
    { handle: 'PaceNightsAtMinimum30', name: 'Percent of nights at the minimum price, next 30', cover: 'far fa-arrow-down-to-line', under: [['PaceMeasures', 20], ['PrivateValues']], bio: 'How many of 100 nights its pricing tool would let for less than the minimum allows, of the next 30.' },
    { handle: 'PaceRateAgainstLastYear30', name: 'Percent a night earns above last year, next 30', cover: 'far fa-tag', under: [['PaceMeasures', 21]], bio: 'How much more a booked night of the next 30 earns than one of the same nights did a year ago today, in percent. Below zero it earns less.' },
    { handle: 'PaceChanges', name: 'What a pace rule proposes', cover: 'far fa-sliders', under: [['PaceMenus', 7]], bio: 'What a rule of {Pace Report} may propose, by naming one of these: so many percent less or more, what it is set to, or the thing alone.' },
    { handle: 'PaceTowardRecommended', name: 'Base price, toward the recommended one', cover: 'far fa-arrows-up-down', under: [['PaceChanges', 2]], bio: 'Moves the base price toward the one the pricing tool recommends: so many percent of the way.' },
    { handle: 'PaceNights7', name: 'Open nights of the next 7', cover: 'far fa-calendar-day', under: [['PaceChanges', 6]], bio: 'The price of each night of the next 7 that is still open, by so many percent.' },
    { handle: 'PaceNights14', name: 'Open nights of the next 14', cover: 'far fa-calendar-week', under: [['PaceChanges', 7]], bio: 'The price of each night of the next 14 that is still open, by so many percent.' },
    { handle: 'PaceWeekendNights30', name: 'Open weekend nights', cover: 'far fa-champagne-glasses', under: [['PaceChanges', 8]], bio: 'The price of each night of a Friday or a Saturday that is still open in the next 30 days, by so many percent.' },
    { handle: 'PaceWeekdayNights30', name: 'Open weekday nights', cover: 'far fa-briefcase', under: [['PaceChanges', 9]], bio: 'The price of each night from Sunday to Thursday that is still open in the next 30 days, by so many percent.' },
    { handle: 'PaceGapNightsPriced', name: 'Nights between two stays', cover: 'far fa-brackets-square', under: [['PaceChanges', 10]], bio: 'The price of each open night between two stays, by so many percent, with a shortest stay as long as the gap, so that it can be booked at all.' },
    { handle: 'PaceLookAtTheListing', name: 'Look at the {listing}', cover: 'far fa-eye', named: 'Listings', under: [['PaceChanges', 11]], bio: 'No price: whoever runs it looks at its pictures, its text, its {rating} and its place on each {channel}.' },
    { handle: 'PaceRules', name: 'Pace rule', cover: 'far fa-scale-balanced', under: [['PaceMenus', 8]], bio: '{An intent} that references this is a rule {Pace Report} suggests by. A line of it that names a pace measure with a number says when it holds, and a line that names a change says what it proposes. The ones {an administrator} or the {site} wrote hold.' },
    // what is kept of a listing: its goal, a suggestion set aside, and what its pricing tool said of its market
    { handle: 'PaceGoal', name: 'Occupancy goal of {a listing}', cover: 'far fa-bullseye', named: 'Listings', under: [['PrivateValues']], bio: 'How many of 100 nights of {a listing}, or of all that a {connection} brought in, are to be booked.' },
    { handle: 'PaceSetAside', name: 'Suggestion set aside', cover: 'far fa-box-archive', under: [['PrivateValues']], bio: 'A suggestion of {Pace Report} that was set aside, or followed, with the rule it came from and the day it comes back.' },
    { handle: 'PaceMarket7', name: 'Percent booked in the market, next 7 nights', cover: 'far fa-buildings', under: [['PrivateValues']], bio: 'How many of 100 nights are booked in the homes around {a listing}, of the next 7, as its pricing tool says.' },
    { handle: 'PaceMarket90', name: 'Percent booked in the market, next 90 nights', cover: 'far fa-buildings', under: [['PrivateValues']], bio: 'How many of 100 nights are booked in the homes around {a listing}, of the next 90, as its pricing tool says.' },
    { handle: 'PaceMarketLast30', name: 'Percent booked in the market, last 30 nights', cover: 'far fa-buildings', under: [['PrivateValues']], bio: 'How many of 100 nights were booked in the homes around {a listing}, of the last 30, as its pricing tool says.' },
    { handle: 'PaceMarketRate30', name: 'What a night costs in the market, next 30', cover: 'far fa-buildings', under: [['PrivateValues']], bio: 'What a night of the next 30 costs on average in the homes around {a listing}, as its pricing tool says.' },
    { handle: 'PaceReading', name: 'Market Reading', cover: 'far fa-buildings', under: [['Loops', 9]], bio: 'Reference @PaceReading in {a loop}: each run asks the pricing tools you connected how booked the market around each of your {listings} is, for {Pace Report}.' },
    { handle: 'OccupancyGoal', name: 'Occupancy Goal', cover: 'far fa-bullseye', under: [['HospitalityLimits', 66, '75']], bio: 'How many of 100 nights are to be booked, where nobody gave {a listing} or a {connection} a goal of its own in {Pace Report}.' },
    { handle: 'DaysASuggestionIsSetAside', name: 'Days a Suggestion Is Set Aside', cover: 'far fa-hashtag', under: [['HospitalityLimits', 67, '30']], bio: 'For how many days a suggestion of {Pace Report} that was set aside is not shown again.' },
    { handle: 'DaysAPriceChangeIsGiven', name: 'Days a Price Change Is Given', cover: 'far fa-hashtag', under: [['HospitalityLimits', 68, '5']], bio: 'For how many days after a price of {a listing} was changed no other is suggested for it, so that the change can show.' },
    { handle: 'NightsThatSayAPace', name: 'Booked Nights That Say a Pace', cover: 'far fa-hashtag', under: [['HospitalityLimits', 69, '100']], bio: 'How many nights have to have been booked in the last year before {Pace Report} says how early nights sell, and so what a goal needs by now. A city is read by itself from three times as many.' },
    { handle: 'NightsAGapHas', name: 'Nights a Gap Has at the Most', cover: 'far fa-hashtag', under: [['HospitalityLimits', 70, '3']], bio: 'How many open nights between two stays are a gap. More than that is a window somebody books by itself.' },
    { handle: 'BookingsShownInPickup', name: '{Reservations} Shown in Pickup', cover: 'far fa-hashtag', named: 'Reservations', under: [['HospitalityLimits', 71, '30']], bio: 'How many {reservations} the pickup of {Pace Report} lists, the newest first.' },
    { handle: 'MarketReadsAnHour', name: 'Market Reads an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 72, '4']], bio: 'How often in one hour {a member} can have the market of their {listings} read again.' },
    // how long a number of the left menu stands once somebody else wrote something (menucount.js)
    { handle: 'SecondsAMenuNumberIsKept', name: 'Seconds a Number of the {Left Menu} Is Kept', cover: 'far fa-hashtag', under: [['IntentLimits', 47, '20']], bio: 'After how many seconds a number of the {left menu} is counted again when others wrote something meanwhile. What {a member} does themselves, and what names them, is counted at once.' },
    // a made-up account that a link opens (apps/27238.link.js)
    { handle: 'SignInLinks', name: 'Sign-In Links', cover: 'far fa-link', under: [['PrivateValues']], bio: 'Made-up accounts that a link opens, each until a last day. The link itself is shown once, to whoever made it, and is not kept.' },
    { handle: 'DaysASignInLinkLasts', name: 'Days a Sign-In Link Lasts', cover: 'far fa-gauge', under: [['MemberLimits', 45, '90']], bio: 'For how many days a link opens a made-up account, at the most. Whoever makes one chooses its last day.' },
  ],
  /** @type {any[][]} */ links: [
    ['PaceColumns', 'Listings', 1], ['PaceChanges', 'PMSBasePrice', 1], ['PaceChanges', 'PMSMinPrice', 3], ['PaceChanges', 'PMSMaxPrice', 4], ['PaceChanges', 'PMSPriceSync', 5],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'KeepTheMoneyOfYourHomesInOnePlace', was: '- {Expenses} and {Payroll} are the same as in {Operations}', now: '- {Pace Report} says how fast your nights sell, and what to change in your prices.\n- {Expenses} and {Payroll} are the same as in {Operations}' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    // a made-up account that a link opens (apps/27238.link.js)
    { handle: 'MayLogInAs', was: 'nor as somebody who was given a key action.', now: "nor as somebody who was given a key action. And make an account that is nobody's, with a link that signs in as it until a day." },
    { intent: 'SeeMenchAsAnotherMember', was: '- Each time it is done is noted in the log of the server.', now: "- Each time it is done is noted in the log of the server.\n- Somebody who has to try {Mench} and cannot be sent a code, such as the reviewer of an app store, gets an account that is nobody's: name it, choose the last day, and send them the link that signs in as it.\n- Close that link whenever you like. Whoever came in by it is signed out, on every device and in every browser." },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'SeeHowFastYourNightsSell', title: 'See how fast your nights sell, and what to change in your prices', refs: ['PaceReport'], leads: ['SuggestPricesByTheseRules'], after: 'RunHomesAndLookAfterGuests',
      words: '{Pace Report} says how much of the last 30, the next 30 and the next 90 nights of your {listings} is booked, and whether that is early or late.\n\n- Your goal says how many of 100 nights are to be booked. It is 75 until you change it, for all your {listings} or for one.\n- What the goal needs by now is read from how early your own nights sold in the last year. So 40 of 100 nights booked for next month can be ahead or behind.\n- Beside it stand the same nights as they were booked a year ago today, and how booked the homes around yours are, as your pricing tool says.\n- Calendar shows every night of the next three months, in blue where it is ahead and in amber where it is behind. Choose one {listing} to see what each night costs.\n- Pickup shows what was booked and what was cancelled in the last 7, 14 or 30 days: day by day, by month and by {channel}.\n- Suggestions says what to change for each {listing}, and why: the base price, the minimum, the open nights of this week, the nights between two stays.\n- A change is shown as it would be before it is sent, and only {an administrator} sends one to {PriceLabs}.\n- Set a suggestion aside, and it stays away for a month.\n\nIt is a tab of {Financials}, for whoever connected the {listings} and whoever runs {a space} they are shared with.' },
    { key: 'SuggestPricesByTheseRules', title: 'Suggest prices by these rules', refs: [], leads: ['LowerThePriceOfAHomeItsMarketLeftBehind', 'LowerThePriceOfAHomeFarBehindItsGoal', 'LowerThePriceALittleWhileTheMarketIsSlow', 'RaiseThePriceOfAHomeThatFillsTooEarly', 'RaiseThePriceWhenTheNightsFurtherAheadFillEarly', 'ComeBackToTheRecommendedPrice', 'GoHalfTheWayToAHigherRecommendedPrice', 'SellTheOpenNightsOfThisWeek', 'LetTheNightsBetweenTwoStaysBeBooked', 'FillWeekendsWhenOnlyWeekdaysSell', 'FillWeekdaysWhenOnlyWeekendsSell', 'LowerAMinimumPriceThatHoldsAHomeBack', 'SendThePricesThatAreNotSent', 'LookAtAHomeNobodyBooksAnyMore', 'FillAgainWhatWasCancelled'],
      words: 'Every suggestion of {Pace Report} comes from one of these, and each is {an intent} that references @@PaceRules.\n\n- A line that names one of the {entities} under @@PaceMeasures with a number, such as at least 15, says when the rule holds. It holds where all of these lines do.\n- A line that names one of the {entities} under @@PaceChanges says what it proposes: so many percent less or more, or what it is set to.\n- Change a number in one and what is suggested changes. Write one more, and it holds beside the others, once {an administrator} wrote it.\n- Where two rules move the same price, the one that moves it further holds, and never below the minimum price or above the maximum.' },
    // the rules themselves, in the site's own name until the owner has read them
    { key: 'LowerThePriceOfAHomeItsMarketLeftBehind', title: 'Lower the price of a home that its market has left behind', refs: ['PaceRules'], by: '',
      words: 'It is far behind what its goal needs by now, and the homes around it are booked faster: its price is the likely reason.\n\n@@PaceBehindGoal30 >= 15\n@@PaceBehindMarket30 >= 5\n@@PMSBasePrice -10%' },
    { key: 'LowerThePriceOfAHomeFarBehindItsGoal', title: 'Lower the price of a home that is far behind its goal', refs: ['PaceRules'], by: '',
      words: 'So many of its nights are still open that a small step would not bring them in, whatever the homes around it do.\n\n@@PaceBehindGoal30 >= 25\n@@PMSBasePrice -10%' },
    { key: 'LowerThePriceALittleWhileTheMarketIsSlow', title: 'Lower the price a little while the whole market is slow', refs: ['PaceRules'], by: '',
      words: 'It is behind its goal, and so are the homes around it. A small step keeps it among the first to be booked.\n\n@@PaceBehindGoal30 >= 10\n@@PaceBehindMarket30 < 5\n@@PMSBasePrice -5%' },
    { key: 'RaiseThePriceOfAHomeThatFillsTooEarly', title: 'Raise the price of a home that fills too early', refs: ['PaceRules'], by: '',
      words: 'Its nights sell long before they have to, so somebody would pay more for the ones that are left.\n\n@@PaceBehindGoal30 <= -15\n@@PaceNext30 < 95\n@@PMSBasePrice +8%' },
    { key: 'RaiseThePriceWhenTheNightsFurtherAheadFillEarly', title: 'Raise the price when the nights further ahead fill early', refs: ['PaceRules'], by: '',
      words: 'The next month sells as it should, and the ones after it sell sooner than that.\n\n@@PaceBehindGoal90 <= -12\n@@PaceBehindGoal30 > -15\n@@PMSBasePrice +5%' },
    { key: 'ComeBackToTheRecommendedPrice', title: 'Come back to the recommended price when a home above it is behind', refs: ['PaceRules'], by: '',
      words: 'Its base price is above the one its pricing tool recommends, and its nights stay open.\n\n@@PaceAboveRecommended >= 10\n@@PaceBehindGoal30 >= 5\n@@PaceTowardRecommended 100%' },
    { key: 'GoHalfTheWayToAHigherRecommendedPrice', title: 'Go half the way to a higher recommended price while a home sells well', refs: ['PaceRules'], by: '',
      words: 'Its pricing tool recommends more than it asks, and it is not behind its goal. Half the way shows whether it holds.\n\n@@PaceAboveRecommended <= -10\n@@PaceBehindGoal30 <= 0\n@@PaceTowardRecommended 50%' },
    { key: 'SellTheOpenNightsOfThisWeek', title: 'Sell the open nights of this week', refs: ['PaceRules'], by: '',
      words: 'A night that passes empty earns nothing, and there are only days left to sell these.\n\n@@PaceOpenNights7 >= 3\n@@PaceNext7 < 60\n@@PaceNights7 -15%' },
    { key: 'LetTheNightsBetweenTwoStaysBeBooked', title: 'Let the nights between two stays be booked', refs: ['PaceRules'], by: '',
      words: 'A gap shorter than the shortest stay cannot be booked by anybody. It is opened for a stay as long as the gap, for a little less.\n\n@@PaceGapNights30 >= 2\n@@PaceGapNightsPriced -10%' },
    { key: 'FillWeekendsWhenOnlyWeekdaysSell', title: 'Fill the weekends when only the weekdays sell', refs: ['PaceRules'], by: '',
      words: 'Its weekdays are booked and its weekends stay open: the weekend asks too much.\n\n@@PaceOpenWeekends30 >= 60\n@@PaceOpenWeekdays30 <= 50\n@@PaceWeekendNights30 -8%' },
    { key: 'FillWeekdaysWhenOnlyWeekendsSell', title: 'Fill the weekdays when only the weekends sell', refs: ['PaceRules'], by: '',
      words: 'Its weekends are booked and its weekdays stay open: a lower price from Sunday to Thursday brings in whoever travels for work or stays longer.\n\n@@PaceOpenWeekdays30 >= 65\n@@PaceOpenWeekends30 <= 35\n@@PaceWeekdayNights30 -8%' },
    { key: 'LowerAMinimumPriceThatHoldsAHomeBack', title: 'Lower a minimum price that holds a home back', refs: ['PaceRules'], by: '',
      words: 'On at least half of its nights its pricing tool would ask less than the minimum allows, and they stay open.\n\n@@PaceNightsAtMinimum30 >= 50\n@@PaceBehindGoal30 >= 10\n@@PMSMinPrice -10%' },
    { key: 'SendThePricesThatAreNotSent', title: 'Send the prices that are not sent', refs: ['PaceRules'], by: '',
      words: 'Its pricing tool works out a price for every night and sends none of them, so guests see an older one.\n\n@@PaceDaysPricesNotSent > 2\n@@PMSPriceSync 1' },
    { key: 'LookAtAHomeNobodyBooksAnyMore', title: 'Look at a home that nobody books any more', refs: ['PaceRules'], by: '',
      words: 'Nobody booked it in three weeks and most of its nights are open. A lower price alone seldom explains that: look at its pictures, its rating, and whether it is live on every channel.\n\n@@PaceDaysWithoutABooking >= 21\n@@PaceNext30 < 40\n@@PaceLookAtTheListing' },
    { key: 'FillAgainWhatWasCancelled', title: 'Fill again what was cancelled', refs: ['PaceRules'], by: '',
      words: 'Nights came back late, and the ones who would have booked them have booked elsewhere.\n\n@@PaceNightsCancelled7 >= 4\n@@PaceBehindGoal30 >= 5\n@@PaceNights14 -10%' },
  ]
};
