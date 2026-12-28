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
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // what the numbers of the left menu count (menucount.js): each thing the site can count, in one of two lists; the apps that show its number stand under it (links, below)
    { handle: 'MenuNumbers', name: 'Numbers in the {Left Menu}', cover: 'far fa-hashtag', under: [['LeftMenuEditor', 8]],
      bio: 'What the number beside each {app} of the {left menu} counts. Each {entity} in the first two lists is something the {site} can count, and the {apps} that show its number stand under it. Place {an app} under another one, and it shows that number.' },
    { handle: 'NumbersThatWait', name: 'Numbers That Say Something Waits', cover: 'far fa-bell', under: [['MenuNumbers', 1]], bio: 'What is counted because it waits for whoever reads the {left menu}. The bar of a phone shows these numbers alone.' },
    { handle: 'NumbersOfHowMany', name: 'Numbers That Say How Many There Are', cover: 'far fa-list-ol', under: [['MenuNumbers', 2]], bio: 'What is counted to say how many there are, or how large a share. The {left menu} shows them, and the bar of a phone does not.' },
    { handle: 'AppsWithoutANumber', name: '{Apps} without a Number', cover: 'far fa-ban', under: [['MenuNumbers', 3]], bio: '{Apps} with nothing of their own to count. A new {app} stands here or under its number, and {Test Cases} names one that stands in neither place.' },
    ...[['ConversationsWaiting', '{Conversations} that wait for you', 'In {Messages}: something that counts came from the other side after your last word, whoever or whatever each is with.'],
      ['TestCasesFailed', '{Test cases} that failed at the last run', 'For whoever may run the {test cases}. It reads 0 while all is well.']]
      .map(([h, name, bio], i) => ({ handle: 'Count' + h, name, cover: 'far fa-hashtag', bio, under: [['NumbersThatWait', i + 1]] })),
    ...[['EntitiesAndIntents', 'Active {entities} and {intents} on {Mench}', 'Everything a search can find: what stands on the {ledger} today, without what was taken back.'],
      ['IntentsSaved', '{Intents} you saved', 'Each {intent} you saved and may still read.'],
      ['TasksOpen', 'Your open {tasks}, not finished or cancelled', 'The {tasks} you are to do. One that is archived is not counted, nor is one of an archived {space}.'],
      ['Apps', '{Apps} you can open', 'Every {app} that Apps lists for you, whatever it does: a {connector}, {a view}, {a skill} or {a loop}.'],
      ['AgentsConnected', '{AI agents} you have connected', 'Each {AI agent} you gave a key of your own, or brought {Mench} into.'],
      ['IntentsWritten', '{Intents} you have written', 'Every {intent} whose writer you are, on every {site}.'],
      ['Connections', 'Your {connections}, of every kind', 'Every service you connected, every key you gave {an AI agent}, and every {agent} that brought {Mench} in.'],
      ['Listings', '{Listings} with {Genie} on', 'Of the {listings} your {connections} brought in, the ones {Genie} is on for.'],
      ['People', '{Guests} and {home owners} of your {Genie} {listings}, and your staff', 'The people your {connections} brought in, each counted once.'],
      ['ReservationsUpcoming', 'Upcoming confirmed {reservations} of your {Genie} {listings}, {guests} staying now included', 'Each confirmed {reservation} that checks out after today.'],
      ['Credentials', '{Credentials} in your {vault}', 'Everything you keep there, each counted once.'],
      ['BrowsersConnected', 'Browsers connected', 'The browsers in which {Mench for Chrome} works for you.'],
      ['MembersToSignInAs', '{Members} you may sign in as', 'For whoever was given it: the {members} whose {Mench} they may look at as those see it.'],
      ['KeyActions', 'Things only some {members} may do', 'Each key action on the {ledger}, whoever may take it.'],
      ['Agreements', '{Intents} of yours that ask for a signature', 'The {agreements} you wrote or look after.'],
      ['InvoicesNotPaid', '{Invoices} not paid yet', 'The ones you still owe, and the ones you are still owed.'],
      ['Files', 'Files, {sheets}, {documents} and {presentations} in your {Drive}', 'Your own files, and the {sheets}, {documents} and {presentations} you opened.'],
      ['EventsUpcoming', 'Your upcoming events, those still running included', 'Every {intent} with a date that bears on you and is not over yet, on your own day.'],
      ['TasksUpcoming', 'Your open {tasks} with a day still to come', 'Of your upcoming events, the ones that are {tasks} of yours.'],
      ['ConversationsBroughtIn', '{Conversations} you brought in from other AI services', 'Each {conversation} of a file you imported, counted once.'],
      ['ConversationsWithAI', '{Conversations} you started with {AI agents}', 'Each {conversation} that an {intent} of yours to {an AI model} or {an AI agent} began.'],
      ['EverythingCreated', '{Entities} and {intents} you created', 'Everything you made on {Mench}, and that still stands.'],
      ['Spaces', '{Spaces} you belong to, your own included', 'The {spaces} you open, without the archived ones.'],
      ['GenieInvoices', '{Genie} {invoices} of your {spaces} still to be paid', 'The {invoices} of {Genie} to the companies you run that are not paid yet.'],
      ['ChannelsLive', 'Share of your {channels} that are live', 'Of the {channels} of your {listings} that {Genie} is on for and that are active and listed in the {PMS}, the share that is live, as the {PMS} says.'],
      ['CustomFields', '{Custom fields} that hold a value on {a listing} {Genie} is on for', 'A field no such {listing} has a value for is not counted.'],
      ['CheckoutsToLookAt', 'Checkouts to come, and cleaning {tasks} cancelled or moved, that need a look', 'How many days ahead they are looked at is a number on the {ledger}.'],
      ['Licensed', 'Share of your {listings} with {a license}', 'Of the {listings} {Genie} is on for that are active and listed in the {PMS}, the share that has one.'],
      ['LinesWaiting', 'Lines your apps outside {Mench} sent, which wait for your yes', 'Each stands apart, and tells nobody anything, until you take it in or throw it away.'],
      ['CopiesShared', 'Copies you shared', 'Each copy that whoever has its address can still open.'],
      ['IntentsInTheArena', '{Intents} several {models} answered for you', 'Each {intent} that two {models} or more answered side by side.'],
      ['Distillations', 'Distillations on your list', 'Each long text you had taken apart into {intents} and {entities}.'],
      ['DocumentsKnown', 'Documents you added', 'Each document you keep as knowledge: a file, a page of the web, or one of {a repository} or a folder that is kept up to date.'],
      ['CustomAgents', '{Agents} you made', 'The {AI agents} whose instructions are yours.'],
      ['Duplicates', 'Groups of {entities} that share an email address or a phone number, still to look over', 'For whoever may merge them. One that was said to be two people is not counted again.'],
      ['Domains', 'Your own {domains}, live or on their way', 'Each address you connected, and each you began to.'],
      ['Expenses', 'Your {expenses}, or everybody\'s where you run the {space}', 'The ones the {app} opens on.'],
      ['PayoutsReconciled', 'Past payouts that are reconciled', 'Of the payouts that should have come by now, for the homes {Genie} is on for, the share that is matched with what arrived.'],
      ['ItemsInStock', 'Items you keep track of in your {listings}', 'Whoever reads no {listing} is told how many reports they are asked for.'],
      ['ListingsRented', '{Listings} you look after that are rented from a landlord', 'The homes the {space} rents itself, and lets by the night.'],
      ['PriceChanges', 'What to change in the prices of your {listings}', 'Each suggestion for the homes {Genie} is on for that nobody has dealt with yet.'],
      ['Mappings', '{Mappings} between the {listings} you look after', 'Each line of {listings} tied together, by whatever ties them.'],
      ['GenieAnswers', 'Answers of {Genie AI} that wait for you', 'Each answer to {a guest} that is to be sent or set aside.'],
      ['SkillsInForce', '{Skills} in force in your {spaces}', 'What {Genie AI} answers by there.'],
      ['ReservationsWithoutAUnit', '{Reservations} parked on {a multi-unit}, waiting for a unit', 'Among the {reservations} you read, the ones that still need a home.'],
      ['PeopleOnPayroll', 'People in your {payroll}', 'In the first {payroll} you run, the people whose pay is set.'],
      ['GuestsStaying', '{Guests} staying now in the {listings} {Genie} is on for', 'Each confirmed {reservation} that checked in by today and checks out after it.'],
      ['Ratings', 'Average of the latest {ratings} of your {Genie} {listings}', 'As a share of a perfect 10: an average of 8.1 reads 81%. How many of the latest it takes in is a number on the {ledger}.'],
      ['Loops', 'Your {loops}: {intents} that run on a schedule', 'Whoever may manage every {loop} is told how many there are in all.'],
      ['AIModels', '{AI models} listed and ranked', 'Every version the {app} lists.'],
      ['BackgroundJobs', '{Background jobs} the server runs by itself', 'For whoever may run them by hand.']]
      .map(([h, name, bio], i) => ({ handle: 'Count' + h, name, cover: 'far fa-hashtag', bio, under: [['NumbersOfHowMany', i + 1]] })),
    { handle: 'TestMenuNumbers', name: 'Every number of the {left menu} can be counted', cover: 'far fa-hashtag', under: [['TestLists', 10]], bio: 'Each number under @MenuNumbers is looked up among the ones the server can count. Each {app} with a page has to stand under one of them, or under {Apps} without a number.' },
    // whom a member's next intent starts with (apps/44403.js), and the fields whose number names a second entity (merge.js)
    { handle: 'NextIntentReaders', name: 'Next Intent Readers', cover: 'far fa-eye', bio: 'Whom {a member}\'s next {intent} starts with, as they chose for the last one: themselves, {spaces} of theirs, or everyone and the {spaces} it is for. Said of the {member}, and the value names whom.', under: [['PrivateValues']] },
    { handle: 'SaysOfTwo', name: 'Says of Two', cover: 'far fa-arrows-left-right', bio: 'The fields and lists whose number names a second {entity}: the channel {a listing} does not qualify for, the {space} a person is paid in. Where {an entity} is merged into another, what they say of it follows.', under: [['links']] },
    // how long, how many and when: the last of what the code held itself
    { handle: 'HourACleaningStarts', name: 'Hour a Cleaning Starts', cover: 'far fa-house-chimney', under: [['HospitalityLimits', 80, '11']], bio: 'When the cleaning after a checkout may start, as an hour of the day: 11 is 11:00, 16.5 is 16:30. Where the {guest} leaves later, it starts then.' },
    { handle: 'HourACleaningIsDue', name: 'Hour a Cleaning Is Due', cover: 'far fa-house-chimney', under: [['HospitalityLimits', 81, '16']], bio: 'By when the cleaning after a checkout has to be done, as an hour of the day: 16 is 16:00. One that starts at this hour or later is due an hour after it starts.' },
    { handle: 'DaysToAWeeklyPayday', name: 'Days to a Weekly Payday', cover: 'far fa-money-check-dollar', under: [['PaymentLimits', 16, '7']], bio: 'How many days after a week its {payroll} is paid, where {a space} does not say.' },
    { handle: 'DaysToABiweeklyPayday', name: 'Days to a Biweekly Payday', cover: 'far fa-money-check-dollar', under: [['PaymentLimits', 17, '7']], bio: 'How many days after two weeks their {payroll} is paid, where {a space} does not say.' },
    { handle: 'PaydaysTwiceAMonth', name: 'Paydays Twice a Month', cover: 'far fa-money-check-dollar', under: [['PaymentLimits', 18, '22, 7']], bio: 'The day of the month the 1st to the 15th is paid, and the day of the next month the rest is paid, where {a space} does not say.' },
    { handle: 'PaydayOnceAMonth', name: 'Payday Once a Month', cover: 'far fa-money-check-dollar', under: [['PaymentLimits', 19, '7']], bio: 'The day of the next month a whole month is paid, where {a space} does not say.' },
    { handle: 'DaysADomainIsWaitedFor', name: 'Days {a Domain} Is Waited For', cover: 'far fa-gauge', under: [['MemberLimits', 47, '14']], bio: 'How many days {a domain} on its way to {Mench} is looked at again before its owner is told and it is left.' },
    { handle: 'SearchesAMinuteFromOneAddress', name: 'Searches a Minute From One Address', cover: 'far fa-gauge', under: [['MemberLimits', 48, '240']], bio: 'How many searches and suggestions one internet address gets in a minute.' },
    { handle: 'CharactersToldOfAPhoneConversation', name: 'Characters Told of a Phone {Conversation}', cover: 'far fa-book-open', under: [['ContextLimits', 41, '16000']], bio: 'How much of a {conversation} on a phone, such as {WhatsApp}, the assistant that answers it is told. The newest {messages} whole, the ones before in short.' },
    { handle: 'CharactersToldOfEachPhoneMessage', name: 'Characters Told of Each Phone {Message}', cover: 'far fa-book-open', under: [['ContextLimits', 42, '4000']], bio: 'How much of any one {message} of a {conversation} on a phone the assistant that answers it is told.' },
    { handle: 'CharactersInAnIntent', name: 'Characters in {an Intent}', cover: 'far fa-hashtag', under: [['IntentLimits', 49, '20000']], bio: 'How long {an intent} may be.' },
    { handle: 'ReferencesInAnIntent', name: 'References in {an Intent}', cover: 'far fa-hashtag', under: [['IntentLimits', 50, '500']], bio: 'How many {entities} and {intents} one {intent} may reference.' },
    { handle: 'CharactersInADescription', name: 'Characters in a Description', cover: 'far fa-hashtag', under: [['IntentLimits', 51, '5000']], bio: 'How long the description of {an entity} may be.' },
    { handle: 'CharactersInAMessage', name: 'Characters in {a Message}', cover: 'far fa-hashtag', under: [['IntentLimits', 52, '8000']], bio: 'How long {a message} may be, and a comment on {a task}.' },
    { handle: 'MembersInAChat', name: '{Members} in a Chat', cover: 'far fa-hashtag', under: [['IntentLimits', 53, '50']], bio: 'How many {members} one chat holds at the most, whoever starts it included.' },
    { handle: 'HoursThatMakeATrend', name: 'Hours That Make a Trend', cover: 'far fa-hashtag', under: [['IntentLimits', 54, '24']], bio: 'How many hours back it is counted what happened to an {intent}, to say which of them trend.' },
    { handle: 'WorthOfAnIntentOnTheMove', name: 'Worth of {an Intent} on the Move', cover: 'far fa-hashtag', under: [['IntentLimits', 55, '12']], bio: 'From what worth on a trending {intent} is said to be moving on its {site}. What each like, {reply} and view is worth: @WhatMakesAnIntentTrend.' },
    { handle: 'PicturesCopiedAtOnce', name: 'Pictures Copied at Once', cover: 'far fa-server', under: [['ServerLimits', 11, '300']], bio: 'How many pictures of other companies are copied here in one go. The next follow at the next run.' },
    { handle: 'PixelsOfAPictureCopied', name: 'Pixels of a Picture Copied', cover: 'far fa-file-arrow-up', under: [['FileLimits', 5, '2000']], bio: 'How many pixels wide or high a photo is at the most that is copied here from another company, where its file is a large one.' },
    { handle: 'LargestPictureCopiedAsItIsInMB', name: 'Largest Picture Copied as It Is in MB', cover: 'far fa-file-arrow-up', under: [['FileLimits', 6, '1.5']], bio: 'From how many MB on a photo is made smaller as it is copied here from another company.' },
    { handle: 'WhatMakesAnIntentTrend', name: 'What Makes {an Intent} Trend', cover: 'far fa-fire', under: [['MENCHPlatform', 61]], bio: 'What counts when {intents} are ranked by how much happens to them: each {type of link} here, and the number on it is how much one of them is worth. Place another here with a number, and it counts too.' },
    { handle: 'AddressOfTheServer', name: 'Address of the Server', cover: 'far fa-server', under: [['MENCHPlatform', 62, '216.24.57.1']], bio: "The number the A record of somebody's own {domain} leads to, so that the {domain} opens here. It is {Render}'s, one for every {site} {Render} serves." },
    { handle: 'WebsiteLogo', name: 'Website Logo', cover: 'far fa-circle-half-stroke', under: [['WebsiteSettings', 2], [ID.FORM_SETTINGS], [ID.DATA_URL]], bio: "The logo of {a site}: at its top, in a browser's tab and on a phone. A square picture. {A site} with none wears the picture of its own {entity}." },
    { handle: 'QuickReactions', name: 'Quick Reactions', cover: 'far fa-face-smile', under: [['MessagesMenus', 14]], bio: 'The emoji offered first to whoever reacts to {a message}. Place another here, or take one out.' },
    // the pictures other companies serve, copied into the site's own storage (pictures.js)
    { handle: 'PicturesFromElsewhere', name: 'Pictures From Elsewhere', cover: 'far fa-images', under: [['MENCHPlatform', 60]], bio: 'The companies whose pictures are copied into the storage of the {site}, so that nobody who looks at one is sent there, and it stays when it is taken down there. Each stands here with its addresses. Place another here, and its pictures are copied too.' },
    { handle: 'JobPictures', name: 'Copy Pictures Here', cover: 'far fa-image', under: [['BackgroundJobs', 23]], bio: 'The work of the {loop} #KeepThePicturesWeShow.' },
    // what is late, what ends soon and what asks to be looked at (warns.js): the kind a rule goes by, what it measures and what it says
    { handle: 'AttentionMenus', name: 'What Asks for Attention', cover: 'far fa-bell', under: [['Menus', 41]], bio: 'When something is late, ends soon or asks to be looked at is said by rules, each {an intent}. Here is what such a rule can measure, and what it can say.' },
    { handle: 'AttentionRules', name: 'Attention Rule', cover: 'far fa-scale-balanced', under: [['AttentionMenus', 1]], bio: '{An intent} that references this says when something is late, ends soon or asks to be looked at. A line of it names what it is about, one with a number says when it holds, and one says what follows. The ones {an administrator} or the site wrote hold.' },
    { handle: 'AttentionMeasures', name: 'Attention Measures', cover: 'far fa-gauge', under: [['AttentionMenus', 2]], bio: 'What an attention rule can ask about, by naming it with a number, such as more than 30.' },
    { handle: 'DaysPastDue', name: 'Days Past Its Day', cover: 'far fa-calendar-xmark', under: [['AttentionMeasures', 1]], bio: 'How many days the day something was due is past: 0 on the day itself. Of {a task} or {an invoice}.' },
    { handle: 'PacesSinceItsLastRun', name: 'Paces Since Its Last Run', cover: 'far fa-arrows-rotate', under: [['AttentionMeasures', 2]], bio: 'How many times its own pace has gone by since {a loop} ran last. One that runs every hour and ran three hours ago is at 3.' },
    { handle: 'MinutesAtOneRun', name: 'Minutes at One Run', cover: 'far fa-stopwatch', under: [['AttentionMeasures', 3]], bio: 'How many minutes {a loop} has been at the run it is at now.' },
    { handle: 'PacesAtOneRun', name: 'Paces at One Run', cover: 'far fa-stopwatch', under: [['AttentionMeasures', 4]], bio: 'How many times its own pace {a loop} has been at the run it is at now.' },
    { handle: 'LiveRatingInPercent', name: 'Live {Rating} in Percent', cover: 'far fa-star-half-stroke', under: [['AttentionMeasures', 5]], bio: 'How many percent of a perfect one the live {rating} of {a listing} is on {a channel}: 4.5 of 5 is 90.' },
    { handle: 'DaysUntilALicenseExpires', name: 'Days Until {a License} Expires', cover: 'far fa-id-card', under: [['AttentionMeasures', 7]], bio: 'How many days are left until {a license} expires: 0 on its last day.' },
    { handle: 'RatingOutOfTen', name: '{Rating} out of 10', cover: 'far fa-star', under: [['AttentionMeasures', 8]], bio: 'How {a guest} rated their stay, out of 10, whatever the {channel} counts by.' },
    { handle: 'AttentionSays', name: 'What an Attention Rule Says', cover: 'far fa-bell', under: [['AttentionMenus', 3]], bio: 'What follows where an attention rule holds.' },
    { handle: 'IsLate', name: 'Late', cover: 'far fa-clock', under: [['AttentionSays', 1]], bio: 'It is late, and is shown so.' },
    { handle: 'IsStuck', name: 'Stuck', cover: 'far fa-hourglass', under: [['AttentionSays', 2]], bio: 'It has been at one run for too long: a {test case} fails, and {a task} is made of it.' },
    { handle: 'NeedsAReset', name: 'Needs a Reset', cover: 'far fa-rotate-left', under: [['AttentionSays', 3]], bio: 'The {listing} is to be made anew on that {channel}, so that its {rating} starts fresh.' },
    { handle: 'NobodyBooksThere', name: 'Nobody Books There', cover: 'far fa-bed-empty', under: [['AttentionSays', 4]], bio: 'The {channel} is live, and brings no {reservation}: one to look at.' },
    { handle: 'FewerBookThere', name: 'Fewer Book There', cover: 'far fa-arrow-trend-down', under: [['AttentionSays', 5]], bio: 'The {channel} is live, and has brought no {reservation} for a while: a first sign.' },
    { handle: 'EndsSoon', name: 'Ends Soon', cover: 'far fa-hourglass-end', under: [['AttentionSays', 6]], bio: 'It is still valid, and is to be renewed.' },
    { handle: 'SuggestATask', name: 'Suggest {a Task}', cover: 'far fa-lightbulb', under: [['AttentionSays', 7]], bio: '{A task} is suggested for it. It is made once somebody says so.' },
  ],
  /** @type {any[][]} */ links: [
    // the apps that show each number of the left menu, and the ones that show none, by the handle each was born with
    ...Object.entries({ CountConversationsWaiting: 'Messages', CountTestCasesFailed: 'TestCases', CountEntitiesAndIntents: 'Search', CountIntentsSaved: 'saved', CountTasksOpen: 'tasks Operations', CountApps: 'apps', CountAgentsConnected: 'AllAIAgents', CountIntentsWritten: 'MyProfile',
      CountConnections: 'PMSImporter', CountListings: 'Listings', CountPeople: 'People', CountReservationsUpcoming: 'Reservations', CountCredentials: 'Credentials', CountBrowsersConnected: 'ChromeExtension', CountMembersToSignInAs: 'LoginAs', CountKeyActions: 'Superpowers', CountAgreements: 'Agreements',
      CountInvoicesNotPaid: 'PayPalInvoice', CountFiles: 'Drive', CountEventsUpcoming: 'calendar', CountTasksUpcoming: 'TaskCalendar', CountConversationsBroughtIn: 'MyData', CountConversationsWithAI: 'AIChats', CountEverythingCreated: 'RecentlyCreated', CountSpaces: 'Workspaces', CountGenieInvoices: 'GenieBilling',
      CountChannelsLive: 'ListingChannels', CountCustomFields: 'CustomFields', CountCheckoutsToLookAt: 'TaskMapper', CountLicensed: 'Licenses', CountLinesWaiting: 'ContextServer', CountCopiesShared: 'ShareResults', CountIntentsInTheArena: 'ModelArena', CountDistillations: 'Distill', CountDocumentsKnown: 'KnowledgeSources',
      CountCustomAgents: 'CustomAgents', CountDuplicates: 'DuplicateContacts', CountDomains: 'Domains', CountExpenses: 'Expenses', CountPayoutsReconciled: 'Reconciliation Financials', CountItemsInStock: 'Inventory', CountListingsRented: 'DirectRentals', CountPriceChanges: 'PaceReport', CountMappings: 'Mapping',
      CountGenieAnswers: 'GenieAI', CountSkillsInForce: 'Skill', CountReservationsWithoutAUnit: 'Unassign', CountPeopleOnPayroll: 'Payroll', CountGuestsStaying: 'MultiCalendar', CountRatings: 'Channels', CountLoops: 'Loops', CountAIModels: 'AllModels', CountBackgroundJobs: 'BackgroundView',
      AppsWithoutANumber: 'WhoToFollow moderation history stats API feed AIUsage FirstSteps fork Context SourceDuplicates login logout' }).flatMap(([count, apps]) => apps.split(' ').map((app, i) => [count, app, i + 1])),
    // what one of each is worth to an intent that trends, the logo of Mench, and the emoji offered first
    ...[[ID.REPLY, '4'], ['Reposted', '4'], [ID.WARNING, '3'], [ID.LIKE, '3'], [ID.SAVE, '3'], [ID.START, '2'], [ID.WENT, '2'], [ID.SEEN_INTENT, '1']].map(([type, worth], i) => ['WhatMakesAnIntentTrend', type, i + 1, worth]),
    ['WebsiteLogo', ID.MENCH, 1, 'https://s3foundation.s3.us-west-2.amazonaws.com/m/4aa0197da4c63ff0d11c63e070d5c86750f8036c1e589655b9c2cf273b4155fd.png'],
    ...['ThumbsUp', 'RedHeart', 'FaceWithTearsOfJoy', 'FaceWithOpenMouth', 'CryingFace', 'FoldedHands'].map((name, i) => ['QuickReactions', 'Emoji' + name, i + 1]),
    ['PicturesFromElsewhere', 'Cloudinary', 1, 'res.cloudinary.com'], ['PicturesFromElsewhere', 'Google', 2, 'google.com gstatic.com googleusercontent.com'],
    ['AttentionMeasures', 'DaysWithoutAReservation', 6],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // what a link is about is said by the entity it names, and by no type of its own (listed.js, db/types.js)
    { handle: 'ProfileView', was: '{An intent} was shown to {a member} in a list. Hidden.', now: '{An intent} stands on a list: the steps that are done, the runs of {a loop}, what an answer was told. The link names the list, whom the {intent} stands there for, and what a number and a value say of it. Hidden.' },
    { handle: 'Follow2', was: 'Every list, membership, menu and setting is made of these links, in the order of their numbers.', now: 'Every list, membership, menu and setting is made of these links, in the order of their numbers. What is said of {an entity} is one too, from the {entity} that says it, with what it says as its value.' },
    { handle: 'Follow', was: '{A member} follows {an entity} or a hashtag: their {intents} come into the {member}\'s Following.', now: '{A member} follows {an entity} or a hashtag: their {intents} come into the {member}\'s Following. A value that names {an entity} says what one {entity} follows another for: its name comes from it, say.' },
    { handle: 'Pin', was: '{An entity} pins {an intent} so that it shows first on their {profile} or their site\'s home page.', now: '{An entity} pins {an intent} so that it shows first on their {profile} or their site\'s home page. {An intent} {a member} pins as their own is a repost: whoever follows them sees it.' },
    { handle: 'Agree', was: '{A member} liked {an intent}: the heart under every {intent}.', now: '{A member} liked {an intent}: the heart under every {intent}. On a message in a chat, its value is the emoji they chose.' },
    { handle: 'Disagree', was: '{A member} disagreed with {an intent}.', now: '{A member} disagreed with {an intent}, or asked For You for fewer like it.' },
    { handle: 'FollowerAdd', was: 'as a task adds the people it is given to.', now: 'as a task adds the people it is given to: they set its status, check its steps and track time on it, and read it whatever its limits. They do not rewrite it.' },
    { handle: 'PrivateValues', was: 'The fields and link types whose values stay private.', now: 'The fields whose values stay private.' },
    { handle: 'ConversationAside', was: 'a link from that {intent} to the {conversation}\'s first {intent}, its value saying what it is.', now: 'that {intent} stands here with the {conversation}\'s first {intent}, and the value says what it is.' },
    { handle: 'ConversationAssigned', was: 'a link from the {team user} at its first {intent} (value assigned), or from whoever took it away (value unassigned).', now: 'its first {intent} stands here for whom it is given to (value assigned), or for whoever took it away (value unassigned).' },
    { handle: 'ConversationSnoozed', was: 'a link from whoever snoozed it at its first {intent}, its value the moment it comes back (none: no snooze).', now: 'its first {intent} stands here for whoever snoozed it, the value the moment it comes back (none: no snooze).' },
    { handle: 'ConversationStarred', was: 'a link from them at its first {intent}, 1 or 0. Each {member}\'s own; their newest stands.', now: 'its first {intent} stands here for them, the value 1 or 0. Each {member}\'s own; their newest stands.' },
    { handle: 'ConversationPriority', was: 'a link from whoever flagged it at its first {intent}, 1 or 0.', now: 'its first {intent} stands here for whoever flagged it, the value 1 or 0.' },
    { handle: 'ConversationRead', was: 'a link from whoever read it at its first {intent}, its value the second it was read (0: marked unread).', now: 'its first {intent} stands here for whoever read it, the value the second it was read (0: marked unread).' },
    { handle: 'RatingReason', was: 'a link from the {rating} to one of the {Rating} Patterns…', now: 'the {rating} stands here for one of the {Rating} Patterns, as the {member} says whose AI read it. The number says whether the {guest} praised it (1) or found it lacking (-1), and the value, a private one, says why.' },
    { handle: 'RatingTaskDismissed', was: 'a link from them to the suggestion…', now: 'the suggestion stands here for them, until they bring it back.' },
    { handle: 'BestAnswer', was: 'a link from the {member} at the answer.', now: 'it stands here for them.' },
    { handle: 'A2AAsked', was: 'a link from the connection at {an intent}…', now: '{an intent} stands here for the connection, written by the {member} who asked. While the agent works it is the {intent} that asked, numbered 1; once the agent has answered it is the answer, numbered 2, or 5 when the agent asks for more. The value is the task and the context the agent gave.' },
    { handle: 'A2ATask', was: 'a link from that {member} at the {intent} the message became…', now: 'the {intent} the message became stands here for that {member}, the number the context it belongs to, the value the id its sender gave it and who was asked.' },
    { handle: 'LoopPaused', was: 'a link at the {intent}, written by who paused it…', now: 'its {intent} stands here, written by who paused it. Meanwhile the {loop} does not run when its time comes; taken back, it goes on.' },
    { handle: 'LoopRun', was: 'One run of {a loop}, as a view of its {intent}.', now: 'One run of {a loop}: its {intent} stands here, or on the list that says how the run stands (one of @LoopViewKinds), with the minute as the number.' },
    { handle: 'LoopRun', was: 'A blank one looked and found nothing to add or change; otherwise it names how the run stands (one of @LoopViewKinds), and its value says what was added or changed, or why the run was not done. One of the hidden types.', now: 'One with no value looked and found nothing to add or change; otherwise the value says what was added or changed, or why the run was not done.' },
    { handle: 'SharedLink', was: 'A hidden link from {a member} to a copy they shared with Share Results: while it stands, whoever has its address reads the copy', now: 'A copy {a member} shared with Share Results stands here for them: while it does, whoever has its address reads it' },
    { handle: 'SharedCopy', was: 'A hidden link from {a member} to a copy they shared with Share Results. Its number is the {intent} the copy was made from, and its value says', now: 'A copy {a member} shared with Share Results stands here for them. The number is the {intent} the copy was made from, and the value says' },
    { handle: 'Distilled', was: 'A hidden link from {a member} to a distillation of theirs:', now: 'A distillation of {a member}\'s stands here for them:' },
    { handle: 'Distilled', was: 'Its value says what was read and what kind each piece is.', now: 'The value says what was read and what kind each piece is.' },
    { handle: 'DriveShortcut', was: 'A type of link, a view: the {member} at {an intent} they opened as a sheet, a document or a presentation. Its number is the app. It keeps', now: '{An intent} {a member} opened as a sheet, a document or a presentation stands here for them, the app as the number. It keeps' },
    { handle: 'BillingPayment', was: 'a link from the {invoice} to its company, written by whoever charged it, whose value says what came of it, how much, and on which card (its brand and last four digits). One of the hidden types.', now: 'the {invoice} stands here for its company, written by whoever charged it, and the value says what came of it, how much, and on which card (its brand and last four digits).' },
    { handle: 'BatchRun', was: 'a link from its {member} at the {intent}…', now: 'it stands here for its {member}, the number the {AI model}, the value the version and the maker\'s name for the batch, until the batch comes back and is answered.' },
    { handle: 'AITold', was: '{An entity} or {an intent} an answer was told: a link from the {member} who asked, at that {entity} or {intent}. Its number is the answer, its value the characters told', now: 'What an answer was told: the answer stands here for {an entity} it was told, or for whoever asked, with {an intent} it was told. The value is the characters told' },
    { handle: 'AITold', was: ' One of the hidden types.', now: '' },
    { handle: 'SentToList', was: 'a link at the {intent} to that list…', now: 'the {intent} stands here for that list. The number is how many people it was for, and the value says by which way, how it stands and how many got it.' },
    { handle: 'SentToMember', was: 'Who got {an intent} that was sent to a list: a link at the {intent} to each person, whose value says by which way it went, or why it did not. One of the hidden types.', now: 'Who got {an intent} that was sent to a list: the {intent} stands here for each person. The number is the sending, and the value says by which way it went, or why it did not.' },
    { handle: 'TimeTracked', was: 'What a stretch of tracked time belongs to…', now: 'What a stretch of tracked time belongs to: its task stands here for the stretch, and whoever wrote the stretch spent the time.' },
    { handle: 'ArchivedTasks', was: 'Also the link written when a task is archived.', now: 'An archived task stands here for whoever put it away.' },
    { handle: 'FailedAnswer', was: 'a link from the {member} at the {intent}, its number the {AI model}, its value the version,', now: 'the {intent} stands here for the {member}, the number the {AI model}, the value the version,' },
    { handle: 'FailedAnswer', was: ' One of the hidden types.', now: '' },
    { handle: 'EmailStopped', was: 'a link to them from what they stopped…', now: 'said of them, the number what they stopped: a kind of email, every email, or the list that sends it. {A loop} whose emails they stopped stands here for them. Taken back when they want it again.' },
    { handle: 'Draft', was: 'A link at the {member}…', now: 'Said of the {member}, the words as the value, which only they read, and, for a scheduled {intent}, its time as the number.' },
    { handle: 'EmailBounced', was: 'a link to the {member} whose address it is, or to the site where it is nobody\'s. Nothing more is sent there. Its value, the address, is private. One of the hidden types.', now: 'said of the {member} whose address it is, or of the site where it is nobody\'s. Nothing more is sent there. The value is the address.' },
    { handle: 'EmailReported', was: 'a link to the {member} whose address it is, or to the site where it is nobody\'s. Nothing more is sent there but the sign-in code they ask for. Its value, the address, is private. One of the hidden types.', now: 'said of the {member} whose address it is, or of the site where it is nobody\'s. Nothing more is sent there but the sign-in code they ask for. The value is the address.' },
    { handle: 'TextStopped', was: 'a link to the connection whose number it answered. No text goes there until it sends START. Its value, the number, is private. One of the hidden types.', now: 'said of the connection whose number it answered. No text goes there until it sends START. The value is the phone\'s number.' },
    { handle: 'SignInText', was: 'a link to the {member} it was for, or to the site for someone new. Its value says whether it arrived and, if not, the number {Twilio} gives the reason. One of the hidden types.', now: 'said of the {member} it was for, or of the site for someone new. The value says whether it arrived and, if not, the number {Twilio} gives the reason.' },
    { handle: 'AIAgentBudget', was: 'a link from its maker to the agent, the amount its value. Past it, the agent answers nobody. One of the hidden types.', now: 'said of the agent by its maker, the amount as the value. Past it, the agent answers nobody.' },
    { handle: 'GenieAutoReply', was: 'a link from whoever runs the {space} to the {space}, whose value is how sure {Genie} AI must be, from 50 to 100, or off. With no such link it sends nothing by itself:', now: 'said of the {space} by whoever runs it, the value how sure {Genie} AI must be, from 50 to 100, or off. Until it is, nothing is sent by itself:' },
    { handle: 'TestCasesTold', was: 'Its value says which cases. One of the hidden types.', now: 'The value says which cases.' },
    { handle: 'PayrollPayDays', was: 'the value of a link from the {space} to @Payroll.', now: 'said of the {space}, the days as the value.' },
    { handle: 'PayrollStartsOn', was: 'the value of a link from the {space} to @Payroll, as YYYY-MM-DD.', now: 'said of the {space}, the day as the value, as YYYY-MM-DD.' },
    { handle: 'PayrollNotes', was: 'the value of a link from the {space} to @Payroll.', now: 'said of the {space}, the words as the value.' },
    { handle: 'ChannelDeactivated', was: 'a link from the {space} ({a member}\'s own {entity} for their personal one) to the channel, written by {a member} who reads that {space}\'s connections.', now: 'said of the {space} ({a member}\'s own {entity} for their personal one), the channel as the number, by {a member} who reads that {space}\'s connections.' },
    { handle: 'ChannelDeactivated', was: 'ticked again, the link is voided. One of the hidden types.', now: 'ticked again, it is taken back.' },
    { handle: 'ChannelNotApplicable', was: 'a link from the {listing} to the channel, written by {a member} who reads the {listing}.', now: 'said of the {listing}, the channel as the number, by {a member} who reads the {listing}.' },
    { handle: 'ChannelNotApplicable', was: ' One of the hidden types.', now: '' },
    { handle: 'ChannelApplicable', was: 'a link from the {listing} to the channel, written by {a member} who reads the {listing}.', now: 'said of the {listing}, the channel as the number, by {a member} who reads the {listing}.' },
    { handle: 'ChannelApplicable', was: ' One of the hidden types.', now: '' },
    { handle: 'ChannelAccepts', was: 'a link from the channel to each room type it accepts.', now: 'said of the channel once for each, the room type as the number.' },
    { handle: 'ChannelPage', was: 'a link from the {listing} to the channel, the address as its value.', now: 'said of the {listing}, the channel as the number and the address as the value.' },
    { handle: 'ChannelPageGone', was: 'a link from the {listing} to the channel, what the page answered as its value.', now: 'said of the {listing}, the channel as the number and what the page answered as the value.' },
    { handle: 'ChannelLiveRating', was: 'a link from the {listing} to the channel, whose number is how many reviews make it and whose value is the {rating} and what it is out of (4.66/5), with none when it has no reviews yet.', now: 'said of the {listing}, the channel as the number, and as the value the {rating}, what it is out of and how many reviews make it (4.66/5 213), or 0/5 0 while it has none.' },
    { handle: 'LicenseSeen', was: 'a link from the {listing} to the channel, the numbers it looked for as its value and, as its number, 1 where the local one was there and 2 where the other was (3: both).', now: 'said of the {listing}, the channel as the number. The value begins with 1 where the local one was there and 2 where the other was (3: both), and goes on with the numbers it looked for.' },
    { handle: 'LicenseHolder', was: 'a link from the {listing} to {a team user} or {a home owner} its {PMS} brought in. Every other part of the license is a link to the same holder.', now: 'said of the {listing}, the holder as the number: one of the people its {PMS} brought in. Every other part of the license names the same holder.' },
    { handle: 'LicenseLocalNumber', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'LicenseLocalExpires', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'LicenseFederalNumber', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'LicenseFederalExpires', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'LicenseEmail', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'LicensePhone', was: 'the value of a link from the {listing} to its license holder.', now: 'said of the {listing} as the value, its license holder as the number.' },
    { handle: 'ProjectCurrency', was: 'a link from the {space} to a currency under @Currency.', now: 'said of the {space}, a currency under @Currency as the number.' },
    { handle: 'ProjectLanguage', was: 'a link from the {space} to a language.', now: 'said of the {space}, the language as the number.' },
    { handle: 'StripeCustomer', was: 'a link from the company to the {Stripe} connection, whose value is the id {Stripe} gave the customer. One of the hidden types.', now: 'said of the company, the {Stripe} connection as the number and the id {Stripe} gave the customer as the value.' },
    { handle: 'BillingCards', was: 'a link from the company to the {Stripe} connection, whose value lists the ids {Stripe} gave its cards, the default first.', now: 'said of the company, the {Stripe} connection as the number, and as the value the ids {Stripe} gave its cards, the default first.' },
    { handle: 'BillingCards', was: ' One of the hidden types.', now: '' },
    { handle: 'AIAppBudget', was: 'a link from the {member} to the model, the amount its value.', now: 'said of the {member}, the model as the number and the amount as the value.' },
    { handle: 'AIModelBudget', was: 'a link from the {member} to the version, the amount its value.', now: 'said of the {member}, the version as the number and the amount as the value.' },
    { handle: 'AgentModel', was: 'a link from the agent to {an AI model} its maker connected, or to one version of it. With none, the maker\'s Default AI answers. One of the hidden types.', now: 'said of the agent, the number {an AI model} its maker connected, or one version of it. Until it is, the maker\'s Default AI answers.' },
    { handle: 'AgentConnections', was: 'a link from the agent to each of them, and one to the list of all connections, which says that it may use those and no others. With no such link it may use whichever connection its {member} may. One of the hidden types.', now: 'said of the agent once for each, the connection as the number, and once with the list of all connections, which says that it may use those and no others. Until it is, the agent may use whichever connection its {member} may.' },
    { handle: 'ContextServed', was: 'A hidden link from {a member} to {an entity}: themselves, {a space} of theirs, or the line of their connections.', now: 'Said of {a member}, {an entity} as the number: themselves, {a space} of theirs, or the line of their connections.' },
    { handle: 'ContextServed', was: 'Its number is the app it is for, none for every app.', now: 'The value is the app it is for, none for every app.' },
    { handle: 'TeamOrder', was: 'a link from the {member} to the {space}, whose number is its place. The {spaces} under {a space} stand in one order for everyone, by the number on their Subproject link.', now: 'said of the {member}, the {space} as the number and its place as the value. The {spaces} under {a space} stand in one order for everyone, by the number of the link that puts each there.' },
    { handle: 'MessageAccepted', was: 'A link from the {member} to that {entity}; one of the hidden types.', now: 'Said of the {member}, that {entity} as the number.' },
    { handle: 'GenieTells', was: 'a link from the field to the {space}, written by whoever runs the {space}, whose value is anyone,', now: 'said of the {space} by whoever runs it, the field as the number and as the value anyone,' },
    { handle: 'GenieTells', was: 'With no such link the field is told to nobody.', now: 'Until it is, the field is told to nobody.' },
    { handle: 'ProjectTeamUser', was: 'a link from the {space} to them. Without one,', now: 'said of them, the {space} as the number. Without it,' },
    { handle: 'PayrollHourlyRate', was: 'the value of a link from the {space} to them.', now: 'said of them, the {space} as the number and the amount as the value.' },
    { handle: 'PayrollRent', was: 'the value of a link from the {space} to them.', now: 'said of them, the {space} as the number and the amount as the value.' },
    { handle: 'PayrollFrequency', was: 'a link from the {space} to one of the {entities} under this, written by who runs it.', now: 'the {space} stands under one of the {entities} under this, as whoever runs it says.' },
    { handle: 'SubTeam', was: 'a link from the {space} above to the {space} under it.', now: 'an Include from the {space} above to the {space} under it, whose value names this.' },
    { handle: 'NamedAfter', was: '{An entity} whose name comes from another follows it with this link:', now: '{An entity} whose name comes from another follows it, and the value of that Follow names this:' },
    { handle: 'Invited', was: 'a link from the {member} who shared an invite link to the {member} who joined through it.', now: 'the {member} who joined through an invite link follows the one who shared it, and the value of that Follow names this.' },
    { handle: 'AppReads', was: 'a link from an app to {an entity}.', now: 'the app follows {an entity}, and the value of that Follow names this.' },
    { handle: 'LoginAsTakeover', was: 'a link from them to that {member}, written by them. Its value is "in" when they signed in as that {member}, and "back" when they came back to themselves. One of the hidden types.', now: 'a view of that {member} by them, whose value names this and says "in" when they signed in as that {member}, and "back" when they came back to themselves.' },
    { handle: 'Reposted', was: 'saying who reposted it.', now: 'saying who reposted it. It is a Pin of their own.' },
    { handle: 'ShowFewer', was: '{A member} asked to see fewer {intents} like this one in For You. Hidden.', now: '{A member} asked to see fewer {intents} like this one in For You: a Vote Down. Hidden.' },
    { handle: 'MessageReaction', was: 'A link from the {member} at the message, with the emoji as its value; one of the hidden types.', now: 'It is a Vote Up, with the emoji as its value.' },
    { intent: 'KnowWhoOpensALimitedIntent', was: '@GivenTo whoever does its work', now: '@FollowerAdd whoever does its work' },
    { intent: 'TurnAnIntentIntoATask', was: 'Give it to somebody with =@ and their name', now: 'Give it to somebody with +@ and their name' },
    { handle: 'WorkflowRun', was: 'a link from its {member}, by the {intent} that set it off, at the workflow, naming how it stands. Its value says why it waits or ended,…', now: 'the workflow stands, by the {intent} that set it off, for its {member} on the list of how the run stands (under way, waiting, done or ended), and the value says why it waits or ended. Each {step} that is done stands here, with what came of it and the number of the run, and an answer or {a task} that came of one references this and says which {step} that was. The plan of an AI job stands for its {member} on the same lists, with the most it may cost in US dollars and why it waits.' },
    { handle: 'VaultEntry', was: 'a link from the {member} to themselves whose value is locked, read by no page, search or export. One of the hidden types.', now: 'said of the {member}, the value locked, and read by no page, search or export. One {a space} shares is said of whoever shared it, the {space} as the number.' },
    { intent: 'KeepTheTypesOfLinkFew', by: '', was: 'a field with its value, the intent it answers, the entity it stands under.', now: 'a field with its value, the {intent} it answers, the {entity} it stands under, the list {an intent} stands on. What is said of {an entity} is an Include from the field that says it, and {an intent} stands on a list by a List {Intent} that names the list.' },
    // what a left menu is, whose it is and what stands in it (leftmenu.js)
    { handle: 'LeftMenu', was: "The menu at the left of every page: its entries and its buttons, in order. An entry is an app with a view, something to open: a connector, a skill or a loop alone is in no menu. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member's own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, the second one, for every member who may open its app); fold, the control that folds the menu; foot, listed at its foot.",
      now: "The {left menu} of everyone whose {site} or {space} has none of its own. What stands under it, in order, is the menu: its {apps}, then its {widgets}. {An app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu. {Members} pin {apps}, {intents} and {entities} over the one they have, and sort them all." },
    { handle: 'SiteLeftMenus', was: "The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is an entity named after its site: the apps placed under it, in the order of their numbers, are the order of that site's menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own. An intent or an entity placed under one stands in that menu with the app that opens it.",
      now: 'The {left menus} of {sites}, one for each {site} that has its own. Each is {an entity} named after its {site}: what stands under it, in the order of its numbers, is the menu of everyone there with none closer to them, its {apps}, {intents} and {entities}, then its {widgets}.' },
    { handle: 'PersonalLeftMenus', was: "The left menus members made for themselves, one for each site they shaped it on. Each is an entity named after its member and its site; the apps placed under it, in the order of their numbers, are that member's left menu there. An intent or an entity placed under one stands in that menu with the app that opens it. Open the cog at the foot of the open menu to make yours.",
      now: 'What {members} pinned and sorted in their {left menus}, one for each {site} they did it on. Each is {an entity} named after its {member} and its {site}, and holds what they changed of the menu they have there: the {apps}, {intents} and {entities} they pinned, and where they put things. Pin from the three dots of {an intent} or {an entity}, and sort with the cog at the foot of the menu.' },
    { handle: 'DefaultLeftMenu', was: "The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site's follows and blocks on the ledger.",
      now: 'The {left menu} of everyone who opens this {site}: its {apps}, {intents} and {entities}, in order, and its {widgets}. {Members} pin and sort over it.' },
    { handle: 'LeftMenuEditor', was: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, entities and intents in it, in one order, and the widgets under them.',
      now: 'The window that changes {a left menu}, opened by any {member} from the cog at the foot of the menu: the {apps}, {intents} and {entities} in it, in one order, and for who may choose them the {widgets} under them.' },
    { handle: 'LeftMenuWidgets', was: 'One whose link here says "on" is shown until a member turns it off; any other is shown once a member turns it on, for themselves, on that site.', now: 'One placed under {a left menu} is on in that menu. Under {Left Menu} itself it is on for everyone whose {site} or {space} says nothing else.' },
    { handle: 'MayChangeMenus', was: 'Customize the Left Menu\nPut apps, entities, intents and widgets in an order of their own in their left menu.', now: 'Change Any {Left Menu}\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it.' },
    { handle: 'FoldMenu', was: 'The choice is kept in the browser.', now: 'The choice goes with you to every device.' },
    { intent: 'ChooseYourMenu', was: "A site's menu shows the apps the site follows. Members who were given it, as Superpowers says, put apps, people, intents and widgets in an order of their own, with the cog at the foot of the menu. While theirs differs from the site's, the window it opens has Reset to default. To be in a menu",
      now: "What you open often belongs in your {left menu}. Press the three dots beside any {intent} or any {entity}, {an app} among them, and pin it there. Then put it in its place among your {apps}: carry it up or down with the mouse, or press the cog at the foot of the menu, on a phone too. What the {site} puts in its menu later still reaches you. While yours differs from the {site}'s, the window of the cog has Reset to default. To be in a menu" },
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on the {ledger} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    { intent: 'WorkInGmail', by: '', was: `When an AI may act through a connection to Gmail. An action whose line is taken out is not offered.

search_mail: The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.
  words: what to look for, as in Gmail's own search box: from:ann@\u2060x.com, subject:keys, is:unread, newer_than:7d, or plain words
  limit: how many, newest first: 10 unless said, 25 at most
read_thread: Every email of a thread, oldest first, with what each says (the part it quotes left out).
  thread: the id of a thread, as search_mail gives it
send_email: Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.
  to: who it goes to: one address or a list
  cc: who is copied
  subject: its subject: for a reply, the thread's own unless said
  body: what it says, as plain text, signed as the mailbox's owner would sign it
  thread: to answer a thread: its id, as search_mail gives it`, now: 'When {an AI model} may act through {a connection} to {Gmail}.\n\nEach {intent} below is one thing {an AI model} can do in {Gmail}, once its {member} connected a mailbox and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { handle: 'DaysWithoutAReservation', was: 'After how many days without a reservation from a booking site, and none ahead, a live listing is said to be quiet there.', now: 'How many days ago the last {reservation} of {a listing} came from {a channel}, where none is ahead. Of one that is live there, from the day it was made.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'KnowWhatPayPalMeans', title: "Know what {PayPal} means by its own words, so a new word of its is answered here", by: '', after: 'KnowWhatOtherServicesMean', refs: ['Paypal', 'PayPalInvoice'], when: 'When {PayPal} says how {an invoice} stands.', words: `Each line says how {an invoice} stands, and the words {PayPal} has for it. Where {PayPal} begins to say it otherwise, add its word to the line. {An invoice} whose word stands on no line was sent and is not paid yet.

The words of a line are all that is said, with a comma between one way to say it and the next. Capitals and the marks between words make no difference.

an invoice is @@InvoiceStatesPaid: paid, marked as paid, paid external
an invoice is @@InvoiceStatesPartlyPaid: partially paid
an invoice is @@InvoiceStatesOnItsWay: payment pending
an invoice is @@InvoiceStatesPartlyRefunded: partially refunded
an invoice is @@InvoiceStatesRefunded: refunded, marked as refunded, refunded external
an invoice is @@InvoiceStatesCancelled: cancelled, auto cancelled` },
    { key: 'TellWhoKeepsTheDNSOfADomain', title: 'Tell who keeps the DNS of {a domain} by its name servers', by: '', after: 'KnowWhatOtherServicesMean', refs: ['Domains'], when: "When somebody's own {domain} is on its way to {Mench}, and they are led to where its records are changed.", words: `Each line is a company that keeps the DNS of {domains}, and what its name servers are called. To know one more, place it under @@DomainProviders, with the address where records are changed as the first line of its description, and add a line for it here.

The words of a line are all that is said, with a comma between one way to say it and the next: a/b stands for either word, and three dots for more words of any kind. Capitals and the marks between words make no difference.

DNS is kept by @@DomainProvidersCloudflare: ... ns cloudflare com
DNS is kept by @@DomainProvidersGoDaddy: ... domaincontrol com
DNS is kept by @@DomainProvidersNamecheap: ... registrar servers com
DNS is kept by @@DomainProvidersAmazonRoute53: ... awsdns ...
DNS is kept by @@DomainProvidersSquarespace: ... googledomains/squarespacedns com
DNS is kept by @@DomainProvidersPorkbun: ... porkbun com
DNS is kept by @@DomainProvidersWix: ... wixdns net
DNS is kept by @@DomainProvidersHostinger: ... dns parking com, ... hostinger com
DNS is kept by @@DomainProvidersIONOS: ... ui dns com/org/de/biz
DNS is kept by @@DomainProvidersDigitalOcean: ... digitalocean com` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'KeepThePicturesWeShow', by: '', title: 'Keep the pictures we show', words: "Where the picture of {an entity} is served by another company, it is copied into the storage of the {site}, and the {entity} shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Which companies these are, @@PicturesFromElsewhere says.\n\n@@Loops 600\n@@JobPictures", after: 'WatchWhatMenchDoesByItself' },
    // the rules by which something is late or asks to be looked at, in the site's own name until the owner has read them
    { key: 'CallThingsLateByTheseRules', by: '', after: 'RunEveryDayFromOnePlace', refs: [], leads: ['CallATaskLateOnceItsDayIsOver', 'CallAnInvoiceLateOnceItsDayIsOver', 'CallItsOwnWorkLateOnceItMissedARun', 'CallItsOwnWorkStuckOnceARunGoesOnTooLong', 'ResetAListingWhoseRatingFell', 'LookAtAChannelNobodyBooksThrough', 'WatchAChannelThatWentQuiet', 'RenewALicenseBeforeItEnds', 'SuggestATaskForARatingBelowTen'], title: 'Say what is late, what ends soon and what to look at, by these rules',
      words: 'Each is {an intent} that references @@AttentionRules.\n\n- One line names what it is about, such as {tasks} or {licenses}.\n- A line that names one of the {entities} under @@AttentionMeasures with a number, such as more than 30, says when it holds. It holds where all of these lines do.\n- A line that names one of the {entities} under @@AttentionSays says what follows.\n- Change a number in one and what is called late changes within a minute. Write one more, and it holds beside the others, once {an administrator} wrote it. Delete one, and nothing is said by it any more.' },
    { key: 'CallATaskLateOnceItsDayIsOver', by: '', refs: ['AttentionRules', 'tasks'], title: 'Call {a task} late once the day it was due is over',
      words: 'On the day it is due {a task} is still in time, whatever the hour. From the next day on it stands under what is overdue in {Tasks}, and in red in the {calendar}.\n\n@@DaysPastDue >= 1\n@@IsLate' },
    { key: 'CallAnInvoiceLateOnceItsDayIsOver', by: '', refs: ['AttentionRules', 'InvoiceDueDate'], title: 'Call {an invoice} late once the day it was due is over',
      words: 'It moves from what is owed to what is late, in the list of your {invoices}. Nobody is written to.\n\n@@DaysPastDue >= 1\n@@IsLate' },
    { key: 'CallItsOwnWorkLateOnceItMissedARun', by: '', refs: ['AttentionRules', 'BackgroundJobs'], title: 'Call the work {Mench} does by itself late once it missed a run',
      words: 'One run may wait until another is done. Once more than two of its paces went by since its last run, something is wrong: a {test case} fails, and {a task} is made of it.\n\n@@PacesSinceItsLastRun > 2\n@@IsLate' },
    { key: 'CallItsOwnWorkStuckOnceARunGoesOnTooLong', by: '', refs: ['AttentionRules', 'BackgroundJobs'], title: 'Call the work {Mench} does by itself stuck once a run goes on far too long',
      words: 'A run that copies the whole {ledger} takes its time. One that goes on for longer than half an hour, and for longer than two of its paces, hangs.\n\n@@MinutesAtOneRun > 30\n@@PacesAtOneRun > 2\n@@IsStuck' },
    { key: 'ResetAListingWhoseRatingFell', by: '', refs: ['AttentionRules', 'ListingChannels'], title: 'Reset {a listing} on {a channel} where its live {rating} fell too low',
      words: 'One that starts fresh is booked sooner than one that carries a low {rating}. {A channel} placed under @@ChannelsWithoutReset is left out: it does not allow it.\n\n@@LiveRatingInPercent < 75\n@@NeedsAReset' },
    { key: 'LookAtAChannelNobodyBooksThrough', by: '', refs: ['AttentionRules', 'ListingChannels'], title: 'Look at {a channel} nobody books {a listing} through any more',
      words: 'It is live there, no {reservation} came from it for so many days, and none is ahead. Its page, its price or its place in the search may be the reason.\n\n@@DaysWithoutAReservation > 90\n@@NobodyBooksThere' },
    { key: 'WatchAChannelThatWentQuiet', by: '', refs: ['AttentionRules', 'ListingChannels'], title: 'Watch {a channel} that went quiet for {a listing}',
      words: 'A first sign, before it is one to look at.\n\n@@DaysWithoutAReservation > 30\n@@FewerBookThere' },
    { key: 'RenewALicenseBeforeItEnds', by: '', refs: ['AttentionRules', 'Licenses'], title: 'Renew {a license} before it ends',
      words: 'A city may take weeks, and {a channel} takes {a listing} down whose {license} is over.\n\n@@DaysUntilALicenseExpires <= 60\n@@EndsSoon' },
    { key: 'SuggestATaskForARatingBelowTen', by: '', refs: ['AttentionRules', 'Channels'], title: 'Suggest {a task} for every {rating} below 10',
      words: 'What kept a stay from a 10 is worth a step, however small. One without words asks the {guest} what it was.\n\n@@RatingOutOfTen < 10\n@@SuggestATask' },
  ]
};
