// @ts-check
// https://mench.com/@4341 Interactions
// The tray: what the code needs and Mench does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are Mench's. A change that needs a new one lays it here, once. At its
   next start the server writes what Mench never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on, so that whoever renames the one is shown the other
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
               An entity in any of these is named by the handle it was born with, or by its number, where another was born with the same
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     waits     what the code looks for and is not to be written yet: { its handle: what it waits for }. Test Cases does not miss it, and nobody else can take the handle (born.js, kept)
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
   for members alone. One with a view, an interface to whoever reads, is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // what everybody names, and what is said of it for everybody to read (apps/5736774.facts.js)
    { handle: 'Encyclopedia', name: 'Encyclopedia', cover: 'far fa-book-atlas', bio: 'What people everywhere name: the places of the world, its languages, and whatever else everybody knows, each once, so it is there to be referenced. Each kind is a list of its own, the best known first: the number of each is a million divided by how many Wikipedias write of it.' },
    { handle: 'Facts', name: 'Facts', cover: 'far fa-list-check', under: [['Encyclopedia', 99]], bio: 'What is said of {an entity} for everybody to read, in this order: how many people live there, how large it is, when it began. What a link here says is what the numbers of that fact count.' },
    { handle: 'RankOfWhatEverybodyKnows', name: 'Rank of What Everybody Knows', cover: 'far fa-hashtag', under: [['IntentLimits', 24, '10000']], bio: 'While {a member} types a reference, what everybody knows comes ahead of whoever is on {Mench}: the {entities} whose number on a list of the Encyclopedia is this or less, those a hundred Wikipedias or more write of. The rest come after.' },
    // a task set to Finished while its checklist is not done (apps/3897375.js)
    { handle: 'MayFinishTasksEarly', name: 'Finish {Tasks} Early', cover: 'far fa-list-check', under: [['KeyActions', 36]], named: 'tasks', bio: 'Set {a task} to {Finished} while something on its checklist is still open. What is open stays open. It takes both, this and being somebody who may change the status of that {task}. Everybody else finishes the checklist first.' },
    // a task nobody has, told to whoever could take it (apps/3897375.free.js)
    { handle: 'WhenSomebodyStepsOffATask', name: 'Somebody Steps Off {a Task}', cover: 'far fa-person-walking-arrow-right', under: [['WhatAChangeSetsOff', 20]], bio: 'Somebody took themselves off {a task} they had.' },
    { handle: 'TellWhoCouldTakeIt', name: 'Tell Whoever Could Take It', cover: 'far fa-hand', under: [['WhenSomebodyStepsOffATask', 1]], bio: 'Where nobody has the {task} any more, the {agent} that welcomes on the {site} of its {space} says so under it, and tells everybody else in that {space} by email and on the phone or computer they chose. In {Messages} it stands with a button to take it.' },
    { handle: 'TaskAdministrators', name: 'Administrators of {a Task}', cover: 'far fa-user-shield', named: 'Administrators', bio: 'Whoever {a task} names with _@ is {an administrator} of it. They change it as whoever wrote it may, say who has it, and put it away. They do not have it by that: +@ gives it to somebody. On {a task} that is older than this {entity}, _@ gives it.' },
    { handle: 'ToldNobodyHasIt', name: 'Told That Nobody Has It', cover: 'far fa-bullhorn', named: 'UnassignedTasks', bio: '{A task} stands here once for each time the {agent} of its {site} told everybody in its {space} that nobody has it. A value says that it was told as somebody stepped off it.' },
    { handle: 'HoursBeforeAFreeTaskIsTold', name: 'Hours Before a Free {Task} Is Told', cover: 'far fa-hand', under: [['HospitalityLimits', 82, '24, 3']], bio: 'How many hours before {a task} starts the {agent} of the {site} tells its {space} that nobody has taken it. 24, 3 is a day before, and once more three hours before.' },
    { handle: 'HourMembersAreToldFrom', name: 'Hour Members Are Told From', cover: 'far fa-sunrise', under: [['HospitalityLimits', 83, '8']], bio: 'From which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 8 is 8:00, by the clock of that {space}. What falls into the night waits until then.' },
    { handle: 'HourMembersAreToldUntil', name: 'Hour Members Are Told Until', cover: 'far fa-sunset', under: [['HospitalityLimits', 84, '20']], bio: 'Until which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 20 is 20:00, by the clock of that {space}. Somebody who steps off {a task} is told of at once, at any hour.' },
    { handle: 'JobFreeTasks', name: 'Tell {a Space} of the {Tasks} Nobody Took', cover: 'far fa-hand', under: [['BackgroundJobs', 31]], bio: 'The work of the {loop} #TellAProjectWhatNobodyTook.' },
    { handle: 'EmailsYouGetFreeTasks', name: '{Tasks} nobody has', cover: 'far fa-hand', under: [['EmailsYouGet', 9]], bio: 'In {a space} you are in, somebody stepped off {a task}, or one starts soon and nobody took it.' },
    // Reviews: its tab Sentiment, what every tab is narrowed by, and the table of every review (apps/3900252.sentiment.js, apps/3900176.js)
    { handle: 'RatingsTabsSentiment', name: 'Sentiment', cover: 'far fa-face-smile', under: [['RatingsTabs', 1]], bio: 'How {guests} feel about their stays, added up: the {rating}, what they rate best and lowest and how it moves, what they write about, and which {reviews} to read first.' },
    { handle: 'ReviewCategories', name: 'What {guests} rate', cover: 'far fa-list-ol', named: 'Guests', under: [['ReviewsMenus', 9]], bio: 'What booking sites ask {a guest} to rate beside the whole stay. Each site asks for some of them.' },
    { handle: 'ReviewTrendBy', name: 'Over time', cover: 'far fa-chart-line', under: [['ReviewsMenus', 10]], bio: 'How long each stretch is in the chart of {Reviews} that shows how {ratings} move.' },
    { handle: 'ReviewTrendByWeek', name: 'Weekly', cover: 'far fa-chart-line', under: [['ReviewTrendBy', 1]], bio: 'A point for each week, from Monday to Sunday.' },
    { handle: 'ReviewTrendByMonth', name: 'Monthly', cover: 'far fa-chart-line', under: [['ReviewTrendBy', 2]], bio: 'A point for each month.' },
    { handle: 'ReviewTrendByQuarter', name: 'Quarterly', cover: 'far fa-chart-line', under: [['ReviewTrendBy', 3]], bio: 'A point for each three months.' },
    { handle: 'ReviewFilters', name: 'Filters', cover: 'far fa-filter', under: [['ReviewsMenus', 11]], bio: 'What {reviews} can be narrowed by. What is chosen holds for every tab: each chart, each number and the table.' },
    { handle: 'ReviewFiltersTags', name: 'Tags of the {listing}', cover: 'far fa-tags', named: 'Listings', under: [['ReviewFilters', 1]], bio: 'Only {listings} that carry every tag you tick.' },
    { handle: 'ReviewFiltersStatus', name: 'Status of the {listing}', cover: 'far fa-house-circle-check', named: 'Listings', under: [['ReviewFilters', 2]], bio: 'Whose {reviews} count.' },
    { handle: 'ReviewFiltersListings', name: '{Listings}', cover: 'far fa-house', named: 'Listings', under: [['ReviewFilters', 3]], bio: '{Reviews} of stays at the {listings} you tick.' },
    { handle: 'ReviewFiltersChannels', name: '{Channels}', cover: 'far fa-tower-broadcast', named: 'ListingChannels', under: [['ReviewFilters', 4]], bio: 'The booking sites they came from.' },
    { handle: 'ReviewFiltersConnections', name: '{Connections}', cover: 'far fa-plug', named: 'PMSConnections', under: [['ReviewFilters', 5]], bio: 'The {connections} that brought them in.' },
    { handle: 'ReviewFiltersCleaners', name: 'Cleaners', cover: 'far fa-broom', under: [['ReviewFilters', 6]], bio: '{Reviews} of the stays that followed their cleanings.' },
    { handle: 'ReviewFiltersDate', name: 'Date', cover: 'far fa-calendar-range', under: [['ReviewFilters', 7]], bio: 'Which day {a review} counts by, and between which days. The charts, the worst {reviews} and the order of the table all go by it.' },
    { handle: 'ReviewsOfWhichListings', name: 'Whose {reviews} count', cover: 'far fa-house-circle-check', named: 'Channels', under: [['ReviewsMenus', 12]], bio: 'Which {listings} the {reviews} are of.' },
    { handle: 'ReviewsOfWhichListingsGenie', name: '{Genie} is on', cover: 'far fa-house', named: 'GenieAI', under: [['ReviewsOfWhichListings', 1]], bio: 'The {listings} {Genie} is on for.' },
    { handle: 'ReviewsOfWhichListingsListed', name: 'Active and listed', cover: 'far fa-house', under: [['ReviewsOfWhichListings', 2]], bio: 'The {listings} that are active in their {PMS} and listed on their {channels}.' },
    { handle: 'ReviewsOfWhichListingsEvery', name: 'Every {listing}', cover: 'far fa-house', named: 'Listings', under: [['ReviewsOfWhichListings', 3]], bio: 'Every {listing} your {connections} brought in, the ones that are no longer active too.' },
    { handle: 'ReviewDates', name: 'The day {a review} counts by', cover: 'far fa-calendar', named: 'Channels', under: [['ReviewsMenus', 13]], bio: 'Whether {a review} counts from the day it was received or from the day it was written.' },
    { handle: 'ReviewDatesPublished', name: 'Published', cover: 'far fa-calendar', under: [['ReviewDates', 1]], bio: 'When your {PMS} received it from the booking site. On {Airbnb} that is once both of you wrote, or two weeks later.' },
    { handle: 'ReviewDatesWritten', name: 'Written', cover: 'far fa-calendar', under: [['ReviewDates', 2]], bio: 'When the {guest} wrote it.' },
    { handle: 'ReviewColumns', name: 'Columns of the {reviews}', cover: 'far fa-table-columns', named: 'Channels', under: [['ReviewsMenus', 14]], bio: 'What the table of every {review} can say of each, a column each, in this order.' },
    { handle: 'ReviewColumnsPublished', name: 'Published', cover: 'far fa-calendar-arrow-down', under: [['ReviewColumns', 1]], bio: 'When the {PMS} received the {review} from its booking site.' },
    { handle: 'ReviewColumnsWritten', name: 'Written', cover: 'far fa-calendar-pen', under: [['ReviewColumns', 2]], bio: 'When the {guest} wrote it.' },
    { handle: 'ReviewColumnsListing', name: '{Listing}', cover: 'far fa-house', named: 'Listings', under: [['ReviewColumns', 3]], bio: 'The {listing} the stay was at.' },
    { handle: 'ReviewColumnsCode', name: 'Confirmation code', cover: 'far fa-ticket', under: [['ReviewColumns', 4]], bio: 'What the booking site calls the {reservation}.' },
    { handle: 'ReviewColumnsRating', name: '{Rating}', cover: 'far fa-star', named: 'Rating', under: [['ReviewColumns', 5]], bio: 'The {rating} of the whole stay, out of 10.' },
    { handle: 'ReviewColumnsWords', name: '{Review}', cover: 'far fa-comment-lines', named: 'Channels', under: [['ReviewColumns', 6]], bio: 'What the {guest} wrote.' },
    { handle: 'ReviewColumnsChannel', name: '{Channel}', cover: 'far fa-tower-broadcast', named: 'ListingChannels', under: [['ReviewColumns', 7]], bio: 'The booking site it came from.' },
    { handle: 'ReviewColumnsGuest', name: '{Guest}', cover: 'far fa-user', named: 'Guests', under: [['ReviewColumns', 8]], bio: 'Who stayed.' },
    { handle: 'ReviewColumnsWhy', name: 'What lies behind it', cover: 'far fa-lightbulb', under: [['ReviewColumns', 18]], bio: 'What your {AI model} read in the words: what the {guest} praised, and what they missed.' },
    { handle: 'ReviewColumnsCleaned', name: 'Cleaned by', cover: 'far fa-broom', under: [['ReviewColumns', 19]], bio: 'Whoever cleaned the home before that stay.' },
    { handle: 'ReviewColumnsTask', name: 'Suggested {task}', cover: 'far fa-square-check', named: 'tasks', under: [['ReviewColumns', 20]], bio: 'What to do so that the next stay is a 10.' },
    { handle: 'ReviewColumnsKept', name: 'My columns of the {reviews}', cover: 'far fa-table-columns', named: 'Channels', under: [['PrivateValues']], bio: 'Which columns the table of {reviews} shows you, so that it is the same on every device.' },
    { handle: 'PMSReviewPublishedAt', name: 'Published On', cover: 'far fa-calendar-check', under: [['PMSReviewProfile', 4], [ID.DATA_TIME], [ID.FORM_SETTINGS]], bio: 'When {a PMS} received {a review} from its booking site.' },
    { handle: 'DaysAReviewTakesToArrive', name: 'Days {a Review} Takes to Arrive', cover: 'far fa-hashtag', named: 'Channels', under: [['HospitalityLimits', 11, '30']], bio: 'How long after it was written {a review} may reach {a PMS} and count from that day. One that took longer came in with a {listing} that was connected later: it counts from the day it was written.' },
    { handle: 'ReviewsAListingIsJudgedBy', name: '{Reviews} a {Listing} Is Judged By', cover: 'far fa-hashtag', named: 'Channels', under: [['HospitalityLimits', 11, '3']], bio: 'How many {reviews} {a listing} needs to be named as one of the lowest rated, so that one bad {review} does not decide it. Where no {listing} has as many, all of them are looked at.' },
    { handle: 'WorstReviewsShown', name: 'Worst {Reviews} Shown', cover: 'far fa-hashtag', named: 'Channels', under: [['HospitalityLimits', 11, '30']], bio: 'How many of the lowest {reviews} the tab Sentiment lists.' },
    { handle: 'LowestListingsShown', name: 'Lowest Rated {Listings} Shown', cover: 'far fa-hashtag', named: 'Listings', under: [['HospitalityLimits', 11, '10']], bio: 'How many of the lowest rated {listings} the tab Sentiment lists.' },
    { handle: 'RangeLast12Months', name: 'Last 12 months', cover: 'far fa-calendar', under: [['TimeRange', 5, 'last 365']], bio: 'Today and the 364 days before it.' }, { handle: 'RangeLast90Days', name: 'Last 90 days', cover: 'far fa-calendar', under: [['TimeRange', 5, 'last 90']], bio: 'Today and the 89 days before it.' },
    // the colors that tell the lines of a chart apart, in an order in which each stands clear of the one beside it, for whoever sees colors differently too
    { handle: 'ColorChart1', name: 'Chart 1', cover: 'far fa-chart-line', under: [['Colors', 23, '#257de0, #338ced']], bio: 'What the first line of a chart is drawn in: blue.' },
    { handle: 'ColorChart2', name: 'Chart 2', cover: 'far fa-chart-line', under: [['Colors', 24, '#f47230, #e76624']], bio: 'What the second line of a chart is drawn in: orange.' },
    { handle: 'ColorChart3', name: 'Chart 3', cover: 'far fa-chart-line', under: [['Colors', 25, '#00b894, #00a888']], bio: 'What the third line of a chart is drawn in: aqua.' },
    { handle: 'ColorChart4', name: 'Chart 4', cover: 'far fa-chart-line', under: [['Colors', 26, '#f2a600, #d28e05']], bio: 'What the fourth line of a chart is drawn in: yellow.' },
    { handle: 'ColorChart5', name: 'Chart 5', cover: 'far fa-chart-line', under: [['Colors', 27, '#ee7fac, #e24d8b']], bio: 'What the fifth line of a chart is drawn in: magenta.' },
    { handle: 'ColorChart6', name: 'Chart 6', cover: 'far fa-chart-line', under: [['Colors', 28, '#008a17, #0aac23']], bio: 'What the sixth line of a chart is drawn in: green.' },
    { handle: 'ColorChart7', name: 'Chart 7', cover: 'far fa-chart-line', under: [['Colors', 29, '#6a4ce2, #9887ef']], bio: 'What the seventh line of a chart is drawn in: violet.' },
    { handle: 'ColorChart8', name: 'Chart 8', cover: 'far fa-chart-line', under: [['Colors', 30, '#ec4647, #eb6263']], bio: 'What the eighth line of a chart is drawn in: red.' },
  ],
  /** @type {any[][]} */ links: [['ReviewCategories', 'PMSRatingCleanliness', 1], ['ReviewCategories', 'PMSRatingAccuracy', 2], ['ReviewCategories', 'PMSRatingCheckIn', 3], ['ReviewCategories', 'PMSRatingCommunication', 4], ['ReviewCategories', 'PMSRatingLocation', 5], ['ReviewCategories', 'PMSRatingValue', 6], ['ReviewCategories', 'PMSRatingComfort', 7], ['ReviewCategories', 'PMSRatingFacilities', 8], ['ReviewCategories', 'PMSRatingStaff', 9], ['ReviewColumns', 'PMSRatingCleanliness', 9], ['ReviewColumns', 'PMSRatingAccuracy', 10], ['ReviewColumns', 'PMSRatingCheckIn', 11], ['ReviewColumns', 'PMSRatingCommunication', 12], ['ReviewColumns', 'PMSRatingLocation', 13], ['ReviewColumns', 'PMSRatingValue', 14], ['ReviewColumns', 'PMSRatingComfort', 15], ['ReviewColumns', 'PMSRatingFacilities', 16], ['ReviewColumns', 'PMSRatingStaff', 17]],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [
    // what every tab of Reviews is narrowed by is @ReviewFilters now
    ['ReviewsMenus', 'RatingsNarrow'],
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840]],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // a task names its administrators, who say who has it as whoever wrote it does
    { intent: 'GiveWorkAndSeeItDone', was: 'who reads it and who has it are changed by whoever wrote it, and by whoever runs its project or a project above that one.', now: 'who reads it and who has it are changed by whoever wrote it, by whoever it names as its {administrator} with _@ before their name, and by whoever runs its {space} or {a space} above that one. Nobody else takes {a task} from somebody who has it.' },
    { handle: 'UnassignedTasks', was: 'A task is given to the members it names with _@; one that names none', now: '{A task} is given to the {members} it names with +@; one that names none' },
    // an administrator sets a task to Finished before its checklist is done
    { intent: 'GiveWorkAndSeeItDone', was: 'Once nothing on it is open, you are asked to set the {task} to {Finished}.', now: 'Once nothing on it is open, you are asked to set the {task} to {Finished}. {An administrator} can do so before that, and what is left on it stays open.' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What a person changed stays: a title somebody gave, a task somebody cancelled.', now: '- Each stands in the {space} its {listing} names, and is given to whoever that {listing} names beside it. Where it names the {space} alone, the cleaning is nobody\'s yet, and whoever in the {space} wants it takes it.\n- What a person changed stays: a title somebody gave, the day it is due, who has it, {a task} somebody cancelled.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'Every project has both of its own, and Unassigned shows what nobody has taken yet.', now: 'Every {space} has both of its own, and Unassigned shows what nobody has taken yet.\n- What nobody has taken in {a space} you are in stands in your own list too, under what you have to do. One press takes it, and from then on it is yours.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'everyone in its project is told in Messages, and one press takes it.', now: 'everyone in its {space} is told in {Messages}, and one press takes it. On {a site} with {an agent} that welcomes you, that {agent} tells them by email and on their phone too, and again when {a task} nobody took starts soon.' },
    // Reviews opens on how guests feel; every tab is narrowed in one place; and every review stands in a table (apps/3900252.sentiment.js)
    { intent: 'LearnFromEveryRating', was: '- See the latest 10, 100 or 1,000, how they spread from 1 to 10, and how each listing does on each channel.', now: '- {Reviews} opens on how your {guests} feel about their stays: the average, what they rate best and lowest and how each of it moves, what they write about, how their {ratings} spread, the worst {reviews}, and the {listings} they rate lowest. Press any of it to see the {reviews} behind it.\n- Count over the latest 10, 100 or 1,000, or over the days you choose. The numbers stand beside what they were just before.\n- Filters narrows every tab at once: to {listings} with the tags you tick, to some {listings}, {channels} or {connections}, or to whoever cleaned.\n- {Ratings} holds every {review} in a table: when it was published and when it was written, its {listing}, its confirmation code, its {rating} and what the {guest} wrote. Choose the columns, press a heading to put it in another order, and download it for a spreadsheet.\n- {Listings} shows how each {listing} does on each {channel}.' },
    { handle: 'RatingsTabsRatings', was: 'Every rating, the latest first.', now: 'Every {review} in a table, the latest first: its {rating}, what the {guest} wrote, its {listing} and its {reservation}.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'TellAProjectWhatNobodyTook', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Tell {a space} of the {tasks} nobody took', words: '{A task} that is given to {a space} and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the {agent} of the {site} tells everybody in that {space}: by email, on the phone or computer they chose, and in {Messages}, with a button to take it. @@HoursBeforeAFreeTaskIsTold says how long before, and nobody is told at night. It is the same {agent} that welcomes them on that {site}. Where the {site} chose none, nobody is told.\n\n@@Loops 300\n@@JobFreeTasks' },
  ]
};
