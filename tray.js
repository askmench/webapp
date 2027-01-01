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
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'). It says where a name comes from, which an AI model is
               told beside what an entity is. A rename changes nothing but the one that is renamed
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with, and name more of them the same way. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on
     blocked   [a list, the entity]: what that list leaves out from now on (listed.js, leftOut), such as what the feed does not show
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
     moved     [the entity it stands under, the entity, the place it had, its place from now on]: one that stands at another place in a list Mench holds. Only where it stands at the one it had still
               A fifth: what that link says from now on, as in `links`
               An entity in any of these is named by the handle it was born with, or by its number, where another was born with the same
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     waits     what the code looks for and is not to be written yet: { its handle: what it waits for }. Mench Tests does not miss it, and nobody else can take the handle (born.js, kept)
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
    // what one run of a loop that ties what belongs together may take of its member's key (apps/3904406.ties.js)
    { handle: 'DollarsOfARunOfLinks', name: 'Dollars of One Run That Ties', cover: 'far fa-dollar-sign', under: [['LoopLimits', 53, '0.15']], bio: 'How many US dollars one run of {a loop} that ties what belongs together takes of the key of its {member}. What is left then has its turn in the next run.' },
    // icons the pages draw where one of several is chosen, and one of a key result that takes its number by itself (page/icons.js)
    { handle: 'IconBolt', name: 'Done by itself', cover: 'far fa-bolt', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconWrench', name: 'To be mended', cover: 'far fa-wrench', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconVolume', name: 'Something to hear', cover: 'far fa-volume', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconHourglassHalf', name: 'Waits for somebody', cover: 'far fa-hourglass-half', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconArrowDown', name: 'Gone down', cover: 'far fa-arrow-down', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconBookOpen', name: 'Open to every reader', cover: 'far fa-book-open', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconComments', name: 'Talked about here', cover: 'far fa-comments', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconPaste', name: 'Pasted in', cover: 'far fa-paste', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconUserGroup', name: 'Some people', cover: 'far fa-user-group', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    // the numbers a key result takes by itself, from the bookings, the ratings and the homes (apps/9884069.numbers.js), the days they look back over, and the work that reads them each day
    { handle: 'KeyResultNumbers', name: 'What a key result can count', cover: 'far fa-bolt', under: [['GoalsMenus', 3]], named: 'Goals', bio: 'The numbers a key result takes by itself, from your bookings, your {ratings} and your homes. Each is read again once a day.' },
    { handle: 'CancellationRate', name: 'Cancellation rate', cover: 'far fa-calendar-xmark', under: [['KeyResultNumbers', 1]], bio: 'Of 100 {reservations} that were to begin, how many were cancelled.' },
    { handle: 'OccupancyOfTheLastDays', name: 'Occupancy', cover: 'far fa-bed', under: [['KeyResultNumbers', 2]], bio: 'Of 100 nights your homes could be booked, how many were.' },
    { handle: 'DirectNights', name: 'Direct bookings', cover: 'far fa-handshake', under: [['KeyResultNumbers', 3]], bio: 'Of 100 nights that {guests} stayed, how many they booked with you, with no booking site between.' },
    { handle: 'IncomeOfTheLastDays', name: 'Income', cover: 'far fa-sack-dollar', under: [['KeyResultNumbers', 4]], bio: 'What {guests} paid for the nights they stayed, before taxes.' },
    { handle: 'PriceOfANight', name: 'Price of a night', cover: 'far fa-tag', under: [['KeyResultNumbers', 5]], bio: 'What a night brought in on average, without the cleaning and the fees.' },
    { handle: 'ReservationsMade', name: 'New {reservations}', cover: 'far fa-calendar-plus', under: [['KeyResultNumbers', 6]], bio: 'How many {reservations} were made, without the ones that were cancelled since.' },
    { handle: 'NightsOfAStay', name: 'Nights of a stay', cover: 'far fa-moon', under: [['KeyResultNumbers', 7]], bio: 'How many nights a stay has on average.' },
    { handle: 'AverageRatingOfHomes', name: 'Average {rating}', cover: 'far fa-star', under: [['KeyResultNumbers', 8]], bio: 'How {guests} rated your homes on average, out of 10.' },
    { handle: 'RatingsReceived', name: 'New {ratings}', cover: 'far fa-comment-dots', under: [['KeyResultNumbers', 9]], bio: 'How many {guests} rated your homes.' },
    { handle: 'HomesOnMench', name: 'Homes', cover: 'far fa-house', under: [['KeyResultNumbers', 10]], bio: 'How many homes you look after. One that is listed twice counts once.' },
    { handle: 'DaysOfStaysInAKeyResult', name: 'Days of Stays in a Key Result', cover: 'far fa-bolt', under: [['IntentLimits', 85, '30']], bio: 'How many days back a key result looks that counts your bookings by itself.' },
    { handle: 'DaysOfRatingsInAKeyResult', name: 'Days of {Ratings} in a Key Result', cover: 'far fa-bolt', under: [['IntentLimits', 86, '90']], bio: 'How many days back a key result looks for the average {rating} of your homes.' },
    { handle: 'JobGoalNumbers', name: 'Read the Numbers of {Goals}', cover: 'far fa-bolt', under: [['BackgroundJobs', 36]], bio: 'The work of the {loop} #TakeTheNumbersOfGoals.' },
    { handle: 'FoundAsItIsTyped', name: 'Found as It Is Typed', cover: 'far fa-at', named: 'users', bio: 'The kinds of {entities} whose names are found in {an intent} while it is written, with no @ before them: companies, places, and whatever else has a name of its own. Place a kind here, and its names are offered. Take it away, and each of them has to be typed with an @. A link that says 2 counts the lists under it too.' },
    { handle: 'FirstDayOff', name: 'First Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The first of the days somebody is off.' },
    { handle: 'LastDayOff', name: 'Last Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The last of the days somebody is off.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // what a guest wrote in an app of somebody else's, answered by Genie AI through the API (apps/7704294.js, guest)
    // an AI model of whoever allows it builds new apps for members who have connected none (apps/3895805.js, apps/3900164.builds.js)
    { handle: 'BuildAppsForOthers', name: 'Build New {Apps} for Others', cover: 'far fa-hand-holding-heart', under: [['AIFeatures', 4, '90']], bio: 'Somebody who has connected no {AI model} connects {an app} nobody had connected before. Yours finds out how it is asked, on your key, for a few dollars at the most. What they typed is never shown to it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },

    // what an agent costs a month (apps/7694826.price.js): its numbers. What says it waits (below)
    { handle: 'LeastAnAgentCosts', name: 'Least {an Agent} Costs a Month', cover: 'far fa-tag', under: [['AgentLimits', 43, '1']], bio: 'The smallest price a month that whoever made {an agent} can ask for it, in the currency they choose.' },
    { handle: 'MostAnAgentCosts', name: 'Most {an Agent} Costs a Month', cover: 'far fa-tag', under: [['AgentLimits', 44, '5000']], bio: 'The largest price a month that whoever made {an agent} can ask for it, in the currency they choose.' },
    { handle: 'DaysAnAgentAnswersUnpaid', name: 'Days {an Agent} Answers Unpaid', cover: 'far fa-calendar-days', under: [['AgentLimits', 45, '3']], bio: 'For how many days {an agent} goes on answering whoever pays for it by the month once a payment did not go through, while the card is tried again.' },
    { handle: 'MinutesBetweenLooksAtAPayment', name: 'Minutes Between Looks at a Payment', cover: 'far fa-clock', under: [['AgentLimits', 46, '10']], bio: 'How many minutes lie between two times {Stripe} is asked how one payment for {an agent} stands.' },
  ],
  /** @type {any[][]} */ links: [
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [
    // the plus menu of New offers the marks there is a use for. What does no more than a plain name, and what a press writes by itself, is read as ever where it is typed, and not offered
    ['NewNoteToSource', 3484644], ['NewNoteToSource', 3464720], ['NewNoteToSource', 41949], ['NewNoteToSource', 26600], ['NewNoteToSource', 10573], ['NewNoteToSource', 26599],
    ['NewNoteToNote', 3464734], ['NewNoteToNote', 44162], ['NewNoteToNote', 32304], ['NewNoteToNote', 32247]
  ],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000'],
    // how many names a model is shown in one question on links (apps/3904406.ties.js)
    ['LoopLimits', 'NamesInAQuestionOnLinks', 48, 48, '400']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { HomeCodeAsksGenie: 'the owner reads what the privacy policy is to say of a question asked by the code of a home first (apps/11542291.md)', ...Object.fromEntries(['AgentPrice', 'AgentPaidInto', 'AgentPayments', 'AgentPaidUntil'].map(h => [h, 'the owner reads what whoever pays for an agent and whoever is paid agree to first (apps/7694826.md)'])) },
  /** @type {any[]} */ changes: [
    { intent: 'ReachWhatYouSetOutToReach', was: '- Type the new number where the key result stands, and the', now: '- Many numbers fill themselves, with nothing to type: choose what it counts, such as your cancellation rate, your occupancy or your average {rating}. The key result begins where your bookings stand today, and is read again each day. Of a {goal} of {a space} these are the homes of that {space}, and everybody who reads the {goal} sees the number.\n- Type any other number where the key result stands, and the' },
    // the kind of thing a skill of an app works on is answered by its number, by an AI model that thinks first (apps/3904406.ties.js)
    { intent: 'SayWhatEachSkillWorksOn', by: '', was: 'it is none.\n\nAnswer with one line for each, in their order, and nothing else: its number, a colon, what it is done to in one word, an equals sign, and the kind by its name above, or none. Such as 12: van = Vehicles', now: 'the answer is 0.\n\nAnswer with one line for each, in their order, and nothing else: its number, a colon, and the number of the kind. Such as 12:4' },
    // what About says of Link Map, of a question with every view on it and of an article that many write (apps/11716750.js, apps/11716751.js, apps/44348.articles.js)
    { intent: 'SeeAllThatIsLinked', was: 'Whoever made or runs one chooses which of these lists its page shows.', now: 'Choose {Link Map} in its three dots, and it stands in the middle with all of this around it, each with the reason why. Whoever made or runs one chooses which of these lists its page shows.' },
    { intent: 'GatherPeopleAroundWhatMatters', was: 'Open {an intent} to everyone, or only to the group you name.', now: 'Open {an intent} to everyone, or only to the group you name.\nWhere people see a question differently, reference {@EverySide} in it. The views on it then stand side by side, each with who holds it and why.' },
    { intent: 'GiveEveryIdeaAnAddress', was: 'Link to it, answer it and build on it, years later.', now: 'Link to it, answer it and build on it, years later.\nMany can write about one thing: the article about a city, a law or a company is made of short {intents}, each with the page that says so and with who wrote it. Anyone puts a part right or adds one.' },
    // Day Plan leaves out whoever is off that day, as Workload says (apps/11663436.js)
    { intent: 'PlanWhoGoesWhereOnADay', was: '- Press Plan this day, and say who works.', now: '- Press Plan this day, and say who works. Whoever is off, as Workload has it, is not ticked, and what they have goes to somebody else.' },
    // what is kept of a text that was sent (apps/7817864.reach.js). Read by the owner before it went up: #KeepThePrivacyPolicyTrue
    { intent: 'PrivacyWhatWeKeep', was: '- Emails and texts we send you: which one it was and when it went. Not what it said.', now: '- Emails and texts we send you: which one it was, when it went and, for a text, whether it arrived. Not what it said.' },
    // what is switched on for a phone number is said of the number itself (apps/3541686.lines.js)
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // on a phone the whole menu comes up from the bar only where that cannot show every entry at once (page/wholemenu.js)
    { intent: 'OpenTheWholeMenu', was: 'holds your left menu, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry', now: 'holds your {left menu}. Where the menu has more entries than are in view at once, a small handle stands on its middle. Pull the menu up by it, or press it: every entry' },
    { intent: 'KeepTheLeftMenuSteady', by: '', was: 'Each has the same room, and no line stands between them.', now: 'Each has the same room, and no line stands between them.\n- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.' },
    // what was decided about each app stands in rules of its own (AGENTS.md)
    { intent: 'KeepEachAppAsItWasDecided', by: '', was: 'What holds for every page stands under #MakeEveryScreenBehaveTheSame.', now: 'What holds for every page is said elsewhere (https://mench.com/MakeEveryScreenBehaveTheSame).' },
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // the day a connected browser was last used is kept as a key's is (apps/7722704.js)
    { handle: 'KeyLastUsed', was: 'The day each key a member made for the API, and each connection an agent signed in for, was last used.', now: 'The day each key {a member} made for the API, each connection an agent signed in for, and each browser {a member} connected was last used.' },
    // how pay, the fee of Genie and what a rented home leaves are worked out is a line of a skill (sums.js)
    { handle: 'SuperpowerOfErasingOnRequest', was: 'Say yes or no to whoever asks to be erased. After a yes, what they are and wrote here is blanked for good.', now: 'Confirm that whoever asks to be erased is erased. Nobody can refuse it. What they are and wrote here is then blanked for good.' },
    { handle: 'LeftMenuFrameSecondButton', was: 'The button under the big one, for every member who may open its app.', now: 'The button under the big one, for {members} who were given it, as {Superpowers} says.' },
    // what a limit says alone (limits.js)
    { handle: ID.INTENT_FILTERS, was: 'An intent that has one of these is closed as one with a filter of the other kind is, and having viewed the other opens it to nobody yet.', now: 'These say when, as @' + ID.ENTITY_FILTERS + ' say who, and where {an intent} has both, both have to fit. With these alone it opens to every {member} who has viewed, or has not viewed yet, what they name.' },
    { handle: ID.ENTITY_FILTERS, was: 'and whom its links let in. Place a type here', now: 'and whom its links let in. Where they say only whom it is not for, those are all the other {members}. Place a type here' },
    { handle: ID.EXCLUDES_ANY, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { handle: ID.EXCLUDES_ALL, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { intent: 'LimitAnIntentToAGroup', was: 'nobody who read all of them', now: 'nobody who read all of them\nThe first four say who, the last four say when. Where you use both, both have to fit. {An intent} that says only who must not read it, or only when, opens to every other {member}, and to nobody who is not signed in, who may be the very person you leave out.' },
    { intent: 'KnowWhoOpensALimitedIntent', was: 'and the members of a group it names. Nobody else', now: 'and the {members} of a group it names. Where it says only who must not read it, that is every other {member}. Nobody else' },
    // where nothing answers what a guest asks, the app that asked is told so (apps/7704294.js, guest)
    // which homes the form of a report offers (apps/3900242.homes.js)
    { intent: 'ReportWhatYourHomesNeed', was: 'The first four open over every cleaning task too, with its home already chosen.', now: 'The first four open over every cleaning {task} too, with its home already chosen.\n- You choose from the homes your {space} cleans, as their {listings} say, and from those of the same cities that name no {space} yet. Whoever is in the {space} the {listings} came in for chooses from all of them.' },
    // a list of bare numbers, each asked for at an address of its own (apps/3900164.said.js)
    { handle: 'ConnectorEach', was: '(a dash where the answer itself is the list), then what is taken of each.', now: '(a dash where the answer itself is the list), then what is taken of each (a dash where each is nothing but its ID, as in a list of bare numbers). A number at the end says how many of them are asked for at the most, the first ones.' },
    { handle: 'ConnectorRows', was: 'Without this line the answer itself is the list.', now: 'Without this line the answer itself is the list. A dot alone where the answer is one thing and no list, as where something is asked for one at a time, and a dot at the end where that one thing lies deeper.' },
    // ...and it is said to whoever connects one, and to whoever could allow it
    { intent: 'ConnectAServiceAndSetItsLimits', was: 'an AI model of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected.', now: 'an {AI model} of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected. Where you have connected none, one of somebody who lets theirs do this for others is asked, at no cost to you.' },
    { intent: 'SetOnceHowAIWorksForYou', was: 'Each is off until you turn it on, and says what it costs.', now: 'Each is off until you turn it on, and says what it costs. One of them builds new {apps} for {members} who have no {AI model} of their own, on your key.' },
    // an open sheet follows Mench (apps/13790.live.js)
    { intent: 'ReadEveryAnswerInOneSheet', was: 'and the history of the question still has what was answered first.', now: 'and the history of the question still has what was answered first.\n- It stays up to date by itself. What somebody answers or changes while you have it open shows about a second later and shines for a moment, and a cell you are typing in is left alone.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'which says how many changes it sends to your booking system.', now: 'which says how many changes it sends to your booking system. It stays up to date by itself: what somebody else changes, here or in your booking system, shows about a second after it is on {Mench}.' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // somebody with an account shows as their own entity does, and is changed from their line (apps/5699101.page.js)
    { intent: 'KnowEveryGuestAndOwner', was: '- Each line says what ties somebody to you:', now: '- Somebody with an account shows with the photo and the name of their own {entity}, before what your booking system has. Press the pen beside their handle to change either right there, if you may change {entities}.\n- Each line says what ties somebody to you:' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // a message becomes a task in one press (apps/3897375.said.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'What you chose stays for the next task.', now: 'What you chose stays for the next {task}.\n- {A message} becomes {a task} with one press on the list beside it, whether a {guest} wrote it or {a member}. Its words, the home and the booking are in the {task} already, and so is the {space} that looks after that home. The {task} leads back to the {message}, and the {message} opens its {task}.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- Press the list beside {a message} to make {a task} of it. A green one says that it became one, and opens it." },
    // Genie AI answers from the listing and the stay where no skill fits, leaves only the rest to a person, and says which facts it went by (apps/7704294.js)
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
    // whoever may only confirms that somebody is erased (apps/7663199.erase.js)
    { handle: 'AsksToBeErased', was: 'waits for an administrator to say yes or no, with the day they asked.', now: 'waits for {an administrator} to confirm it, with the day they asked.' },
    { handle: 'ToBeErased', was: 'Whoever asked to be erased and was told yes, with', now: 'Whoever is to be erased, once it was confirmed, with' },
    { handle: 'MayEraseEntities', was: 'Say yes or no to whoever asks to be erased, here or by email. After a yes, what', now: 'Confirm that whoever asked for it is erased, here or by email. Nobody can refuse it. After that, what' },
    { handle: 'EmailWhoMayErase', was: 'An email to everybody who may say yes or no to it, as', now: 'An email to everybody who may confirm it, as' },
    { handle: 'ActionErasingWaits', was: 'waits for a yes or a no, from you or anybody else who may say it. It waits until one of you did,', now: 'waits until you or anybody else who may confirms it,' },
    { handle: 'WhenErasingWaitsForAYes', was: 'waits for an administrator to say yes or no. It', now: 'waits for {an administrator} to confirm it. It' },
    { handle: 'SuperpowerOfErasingOnRequest', was: 'Say yes or no to whoever asks to be erased. After a yes, what', now: 'Confirm that whoever asked for it is erased. Nobody can refuse it. After that, what' },
    // and where nobody confirms it, it goes ahead by itself
    { handle: 'ActionErasingWaits', was: 'or until they take it back.', now: 'or until they take it back. If nobody confirms it, it goes ahead by itself.' },
    { handle: 'DaysErasingMayTake', was: 'Where an administrator says yes late, the days they can still take it back are fewer.', now: 'Where {an administrator} confirms it late, the days they can still take it back are fewer. Where nobody confirms it, it goes ahead by itself and is done by then.' },
    { handle: 'DaysUntilErased', was: 'How many days after the yes of an administrator somebody who asked for it is erased. Until then', now: 'How many days after {an administrator} confirmed it somebody who asked for it is erased. Where nobody confirms it, they are told that many days before. Until then' },
    { intent: 'EraseWhoAskedForIt', was: 'Where somebody still waits for an administrator to say yes, whoever may say it is written to again each week.', now: 'Where somebody still waits for {an administrator} to confirm it, whoever may is written to again each week. Where nobody confirms it, it goes ahead by itself, and they are told the day.' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'An administrator says yes first, and who you are,', now: '{An administrator} confirms it first, and cannot refuse it. Who you are,' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'confirms it first, and cannot refuse it. Who you are,', now: 'confirms it first, and cannot refuse it. If nobody does, it goes ahead by itself. Who you are,' },
    // (read by the owner before it goes up: #KeepThePrivacyPolicyTrue)
    { intent: 'PrivacyYourChoices', was: 'An administrator confirms it first, or tells you why not. Two weeks after that', now: '{An administrator} confirms it first, and cannot refuse it. Two weeks after that' },
    { intent: 'PrivacyYourChoices', was: 'It is done within 30 days of your asking.', now: 'It is done within 30 days of your asking. If nobody confirms it within 30 days, it happens by itself.' },
    // what a phone app keeps (apps/3901682.phone.js)
    { intent: 'PrivacyPolicy', was: 'This covers mench.com, the other sites that run on Mench, and Mench for Chrome, our browser extension.', now: 'This covers mench.com, the other sites that run on {Mench}, our phone apps, and {Mench} for {Chrome}, our browser extension.' },
    { intent: 'PrivacyWhatWeKeep', was: 'We use cookies only to keep you signed in.', now: 'We use cookies only to keep you signed in.\nOur phone apps keep a copy of your {tasks}, your {messages} and what they need for them on your phone, so that they work without signal. The copy is deleted when you sign out, and after 3 days without contact the app stops showing it. A photo you take in the app says when it was taken, and never where.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [


    // what is changed shows at once (page/atonce.js, docs/site.md)
    { key: 'ShowAChangeAtOnce', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'], title: 'Show a change at once, and save it behind', when: 'Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.',
      words: 'What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.\n\n- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.\n- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.\n- What is read from the server never takes back what was changed after the reading began.\n- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what {an AI model} says, what another service took. It says that it is waiting.\n\nOne shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.\nShervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'TakeTheNumbersOfGoals', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Read each day where the key results stand that take their number from your bookings', words: 'A key result can take its number by itself: how many bookings are cancelled, how full the homes are, how {guests} rate them (@@KeyResultNumbers). Once a day each is read again, as whoever wrote it, and where it is another number than the day before it is said in the {goal}, with its day.\n\n@@Loops 3600\n@@JobGoalNumbers' },
    { key: 'BeginTheTasksOfAgents', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Begin the {tasks} that {agents} were given', words: '{A task} that was given to {an agent} is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of.\n\n@@Loops 600\n@@JobTasksOfAgents\n@@tasks' },
  ]
};
