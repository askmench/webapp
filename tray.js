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
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // pinned in the left menu from the extended menu of any intent and any entity (page/leftmenupins.js): the first entry after the editors, in each of the eight, and in the menus of a task and of a space
    { handle: 'PinToLeftMenu', name: 'Pin to {Left Menu}', cover: 'far fa-thumbtack', under: [['IdeaDropdown', 4], ['IdeaLinkDropdown', 4], ['IdeaSourceDropdown', 5], ['IdeaReadsDropdown', 5], ['SourceDropdown', 4], ['SourceLinkDropdown', 2], ['SourceIdeaDropdown', 5], ['SourceReadsDropdown', 3], ['TaskMenu', 3], ['TaskTeamMenu', 3]],
      bio: 'Puts this {intent} or {entity} in your {left menu} on this {site}, after what is there. Carry it to its place among your {apps} with the mouse, or with the cog at the foot of the menu.' },
    { handle: 'UnpinFromLeftMenu', name: 'Unpin from {Left Menu}', cover: 'far fa-thumbtack-slash', under: [['IdeaDropdown', 4], ['IdeaLinkDropdown', 4], ['IdeaSourceDropdown', 5], ['IdeaReadsDropdown', 5], ['SourceDropdown', 4], ['SourceLinkDropdown', 2], ['SourceIdeaDropdown', 5], ['SourceReadsDropdown', 3], ['TaskMenu', 3], ['TaskTeamMenu', 3]],
      bio: 'Takes this {intent} or {entity} out of your {left menu} on this {site}. It stays where it is on {Mench}.' },
    // the parts around every left menu, each a place that holds one app (leftmenu.js FRAME), and what an entry of a menu says besides, by one of two entities (MARKS)
    { handle: 'LeftMenuFrame', name: 'Frame of the {Left Menu}', cover: 'far fa-border-outer', under: [['LeftMenuEditor', 3]],
      bio: 'What stands around every {left menu}, whoever\'s it is. Each {entity} under this one is a place that holds one {app}. Put another {app} there, and it stands there on every {site}.' },
    ...[['Profile', 'Your {Profile}', 'far fa-user', 'The last entry of every {member}\'s menu: their own {profile}, under their own name.'], ['Button', 'Big Button', 'far fa-rectangle-wide', 'The big button under the menu, for {a member}.'],
      ['VisitorsButton', 'Big Button for Visitors', 'far fa-rectangle-wide', 'The big button under the menu, for somebody who is not signed in.'], ['SecondButton', 'Second Button', 'far fa-rectangle-wide', 'The button under the big one, for every {member} who may open its {app}.'],
      ['Fold', 'Fold', 'far fa-chevron-left', 'What folds the menu to its icons, and opens it again.']].map(([h, name, cover, bio], i) => ({ handle: 'LeftMenuFrame' + h, name, cover, bio, under: [['LeftMenuFrame', i + 1]] })),
    { handle: 'LeftMenuSorted', name: 'Sorted', cover: 'far fa-arrow-up-arrow-down', under: [['LeftMenuEditor', 4]],
      bio: 'An entry of {a member}\'s own {left menu} that names this one is not pinned by them. It is an entry of the menu they have on that {site}, where they put it, and it goes when that menu lets it go.' },
    { handle: 'LeftMenuLeftOut', name: 'Left Out', cover: 'far fa-circle-minus', under: [['LeftMenuEditor', 5]],
      bio: 'An entry or {a widget} of {a left menu} that names this one is out of that menu, though the menu it would have otherwise has it.' },
    { handle: 'SpaceLeftMenus', name: '{Space} {Left Menus}', cover: 'far fa-bars', under: [['LeftMenuEditor', 6]],
      bio: 'The {left menus} made for {spaces}, each for one {space} on one {site}: it follows the {space}, and what stands under it, in the order of its numbers, is the menu. The people of the {space} have it in place of the {site}\'s, and so have the {spaces} under it that have none of their own.' },
    // who may change more of a left menu than their own pins and order, one step at a time (leftmenu.js rights)
    { handle: 'MayChangeTheirSitesMenu', name: 'Change the {Left Menu} of {a Site} They Run', cover: 'far fa-browser', under: [['KeyActions', 12]],
      bio: 'The {left menu} everyone has on {a site}, changed by somebody who runs that {site}: its {apps}, {intents} and {entities}, their order and its {widgets}. It takes both, this and running the {site}. {An app} only {administrators} may open stays where {an administrator} put it.' },
    { handle: 'MayChangeTheirSpacesMenu', name: 'Change the {Left Menu} of {a Space} They Run', cover: 'far fa-people-group', under: [['KeyActions', 12]],
      bio: 'The {left menu} of {a space}, changed by somebody who runs that {space} or {a space} above it. It takes both, this and running the {space}.' },
    { handle: 'MayChangeTheirWholeMenu', name: 'Change All of Their Own {Left Menu}', cover: 'far fa-user', under: [['KeyActions', 12]],
      bio: 'Taking out of one\'s own {left menu} what the {site} put in it, and choosing its {widgets}. Without it a {member} still pins and sorts there.' },
    // two widgets by names of their own: AI Settings and Saved are apps, and stood among the widgets as well until now
    { handle: 'AISpend', name: 'AI Spend', cover: 'far fa-coins', under: [['LeftMenuWidgets', 9]], bio: 'What the answers of your {AI models} cost today and this month, under your {left menu}. {AI Settings} has the whole of it, by {model} and by day.' },
    { handle: 'RecentlySaved', name: 'Recently Saved', cover: 'far fa-bookmark', under: [['LeftMenuWidgets', 7]], bio: 'The {intents} you saved last, under your {left menu}. Saved has all of them.' },
    // the kinds the Left Menu window lists the apps by: each a list of apps, in its order
    { handle: 'AppKinds', name: 'Kinds of {Apps}', cover: 'far fa-layer-group', under: [['LeftMenuEditor', 7]],
      bio: 'The kinds the window that changes {a left menu} lists the {apps} by, in this order. Place {an app} under one of them and it is listed there; one that stands under none is listed after them all.' },
    ...[['AppsEveryDay', 'Every day', 'far fa-sun', 'What people open every day.'], ['AppsProperties', 'Properties', 'far fa-house', 'The homes {a space} looks after, who stays in them, and the work around them.'],
      ['AppsPeopleAndMoney', 'People and money', 'far fa-people-group', 'Who works together, and what is paid.'], ['AppsSetUp', 'Set up', 'far fa-plug', 'What is set up once and works by itself after that.'],
      ['AppsOfAI', 'AI', 'far fa-brain-circuit', '{AI models}, {agents}, and what they are told.'], ['AppsOfMench', 'Mench', 'far fa-hashtag', '{Mench} itself: what it is, its numbers, and what keeps it running.']]
      .map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio: '{Apps}, by kind. ' + bio, under: [['AppKinds', i + 1]] })),
    // the rows of choices of the Left Menu window (menus.js)
    { handle: 'LeftMenuWhose', name: 'Whose {left menu}', cover: 'far fa-list-tree', under: [['SitesMenus', 1]], bio: 'Whose {left menu} the window changes. What each says of itself stands beside it in the window.' },
    { handle: 'LeftMenuWhoseMine', name: 'Mine', cover: 'far fa-user', bio: 'Yours alone, and only on this {site}', under: [['LeftMenuWhose', 1]] },
    { handle: 'LeftMenuWhoseEveryone', name: '{} everyone', cover: 'far fa-globe', bio: 'What everyone here has, with what they pinned and sorted themselves over it', under: [['LeftMenuWhose', 2]] },
    { handle: 'LeftMenuWhoseASpace', name: '{A space}', cover: 'far fa-people-group', bio: 'What the people of the {space} have here, and the {spaces} under it that have none of their own', under: [['LeftMenuWhose', 3]] },
    { handle: 'LeftMenuSeenAs', name: 'See it as', cover: 'far fa-eye', bio: 'Who the menu is shown as in the window that changes {a left menu}, before it is saved.', under: [['SitesMenus', 2]] },
    ...[['LeftMenuSeenAsWhoItIsFor', 'Who it is for', 'far fa-pen'], ['LeftMenuSeenAsAVisitor', 'A visitor', 'far fa-globe'], ['LeftMenuSeenAsAMember', '{A member}', 'far fa-user'], ['LeftMenuSeenAsASpace', 'In {a space}', 'far fa-people-group'], ['LeftMenuSeenAsAPerson', 'One person', 'far fa-id-badge']]
      .map(([handle, name, cover], i) => ({ handle, name, cover, under: [['LeftMenuSeenAs', i + 1]] })),
    { handle: 'LeftMenuViews', name: 'How the menu is shown', cover: 'far fa-sidebar', under: [['SitesMenus', 3]] },
    ...[['LeftMenuViewsOpen', 'Open', 'far fa-table-columns'], ['LeftMenuViewsMinimized', 'Minimized', 'far fa-sidebar'], ['LeftMenuViewsOnAPhone', 'On a phone', 'far fa-mobile']].map(([handle, name, cover], i) => ({ handle, name, cover, under: [['LeftMenuViews', i + 1]] })),
    { handle: 'LeftMenuLibrary', name: 'What {a left menu} can hold', cover: 'far fa-layer-group', bio: 'The parts of the library in the window that changes {a left menu}, beside the kinds of {apps}.', under: [['SitesMenus', 4]] },
    ...[['LeftMenuLibraryAll', 'All', 'far fa-layer-group'], ['LeftMenuLibraryMoreApps', 'More {apps}', 'far fa-grid'], ['LeftMenuLibraryPeopleSpacesAndNotes', '{Intents} and {entities}', 'far fa-hashtag'], ['LeftMenuLibraryWidgets', '{Widgets}', 'far fa-window-maximize', 'A few lines of {an app}, under the menu'], ['LeftMenuLibraryAppsByWhatTheyDo', '{Apps}, by what they do', 'far fa-magnifying-glass']]
      .map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [['LeftMenuLibrary', i + 1]] })),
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
    { handle: 'RecordsLookedUpAtOnce', name: 'Records Looked Up at Once', cover: 'far fa-hashtag', under: [['AskingLimits', 48, '40']], bio: 'How many {reservations}, {listings}, people, {tasks} or dates {an AI model} is given at the most when it looks them up on {Mench}. It is told how many more there are.' },
    { handle: 'NightsLookedUpAtOnce', name: 'Nights Looked Up at Once', cover: 'far fa-hashtag', under: [['AskingLimits', 49, '31']], bio: 'How many nights {an AI model} may ask about at once when it looks for free ones.' },
  ],
  /** @type {any[][]} */ links: [
    // what stands in each part of the frame of a left menu
    ['LeftMenuFrameProfile', 'MyProfile', 1], ['LeftMenuFrameButton', 'NewIdea', 1], ['LeftMenuFrameVisitorsButton', 'login', 1], ['LeftMenuFrameSecondButton', 'NewSource', 1], ['LeftMenuFrameFold', 'FoldMenu', 1],
    // the apps of each kind, by the handle each was born with, in the order people meet them
    ...Object.entries({
      AppsEveryDay: ['Search', 'Messages', 'GenieAI', 'tasks', 'calendar', 'feed', 'saved', 'Drive', 'apps', 'Home'],
      AppsProperties: ['Operations', 'Reservations', 'Listings', 'Channels', 'People', 'CustomFields', 'Agreements'],
      AppsPeopleAndMoney: ['Workspaces', 'Financials', 'PayPalInvoice'],
      AppsSetUp: ['Credentials', 'TaskMapper', 'Domains', 'DuplicateContacts', 'ChromeExtension'],
      AppsOfAI: ['AIUsage', 'CustomAgents', 'ModelArena', 'AllModels', 'Context', 'ContextServer', 'Distill', 'KnowledgeSources', 'MyData', 'ShareResults'],
      AppsOfMench: ['API', 'stats', 'fork', 'history', 'BackgroundView', 'moderation', 'TestCases', 'Superpowers', 'LoginAs']
    }).flatMap(([kind, apps]) => apps.map((app, i) => [kind, app, i + 1])),
    // what one of each is worth to an intent that trends, the logo of Mench, and the emoji offered first
    ...[[ID.REPLY, '4'], ['Reposted', '4'], [ID.WARNING, '3'], [ID.LIKE, '3'], [ID.SAVE, '3'], [ID.START, '2'], [ID.WENT, '2'], [ID.SEEN_INTENT, '1']].map(([type, worth], i) => ['WhatMakesAnIntentTrend', type, i + 1, worth]),
    ['WebsiteLogo', ID.MENCH, 1, 'https://s3foundation.s3.us-west-2.amazonaws.com/m/4aa0197da4c63ff0d11c63e070d5c86750f8036c1e589655b9c2cf273b4155fd.png'],
    ...['ThumbsUp', 'RedHeart', 'FaceWithTearsOfJoy', 'FaceWithOpenMouth', 'CryingFace', 'FoldedHands'].map((name, i) => ['QuickReactions', 'Emoji' + name, i + 1]),
    ['PicturesFromElsewhere', 'Cloudinary', 1, 'res.cloudinary.com'], ['PicturesFromElsewhere', 'Google', 2, 'google.com gstatic.com googleusercontent.com'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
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
    { intent: 'WorkInGitHub', by: '', was: `When an AI may act through a connection to GitHub. An action whose line is taken out is not offered.

repositories: Every repository the connection reaches, the most recently pushed first, with its default branch and whether it may be written to.
files: The files of a repository, each with its size in bytes. Ask for a folder when the repository is large.
  repository: its owner and name, as owner/name
  under: only the files under this folder
  branch: a branch, a tag or a commit: the default branch unless said
read_file: What a file holds. A long file is given {{lines}} lines at a time: ask for the next lines with from and to. Each line is given as it is, so that a passage can be quoted exactly when a change is proposed.
  repository: as owner/name
  path: the file
  branch: a branch, a tag or a commit: the default branch unless said
  from: the first line to read, from 1
  to: the last line to read
search_code: Where words are found in a repository's default branch: the files, with the passage around each find. GitHub allows ten searches a minute.
  repository: as owner/name
  words: what to look for
commits: The newest commits of a branch: what each says, who made it and when.
  repository: as owner/name
  branch: the default branch unless said
  path: only commits that changed this file or folder
  limit: how many, newest first: 15 unless said, 50 at most
commit: One commit: what it says and what it changed in each file.
  repository: as owner/name
  id: the id of the commit
branches: The branches of a repository, and the commit each is at.
  repository: as owner/name
pull_requests: The pull requests of a repository, the most recently changed first.
  repository: as owner/name
  state: open, closed or all: open unless said
pull_request: One pull request: what it says, whether it can be merged, and what it changes in each file.
  repository: as owner/name
  number: its number
commit_changes: Make one commit that changes, adds or deletes files. Read a file before changing it, and change it by passages: never send a whole file back to change a part of it.
  repository: as owner/name
  says: what the commit says: one line, then a blank line and more if needed
  changes: a list. Each names a "path" and gives either "find" (a passage of the file as it stands, quoted exactly and found once) with "replace" (what takes its place), or "content" (the whole of a new file), or "delete": true
  branch: the branch to commit to: the default branch unless said. One that does not exist yet is made
  from: for a new branch: the branch it starts from, the default branch unless said
open_pull_request: Open a pull request from one branch into another.
  repository: as owner/name
  from: the branch that holds the changes
  title: what it is called
  into: the branch it would be merged into: the default branch unless said
  says: what it is about
merge_pull_request: Merge an open pull request into its branch.
  repository: as owner/name
  number: its number
  method: merge, squash or rebase: merge unless said`, now: 'When {an AI model} may act through {a connection} to {GitHub}.\n\nEach {intent} below is one thing {an AI model} can do in {GitHub}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInRender', by: '', was: `When an AI may act through a connection to Render. An action whose line is taken out is not offered.

services: Every service of the account, with what it is, where it runs, what it is built from and whether it is suspended.
service: One service as it stands now, with its newest deploy.
  service: its name or its id
deploys: The newest deploys of a service: what started each, the commit, how it ended and when.
  service: its name or its id
  limit: how many, newest first: 10 unless said, 50 at most
logs: The newest lines of a service's log. Ask for a narrow stretch and for the words you are looking for: a log is long.
  service: its name or its id
  minutes: how far back to look: 60 unless said, 10080 at most
  says: only lines that hold these words
  type: app, build or request
  level: error, warning, info or debug
  limit: how many lines, newest first: 50 unless said, 100 at most
environment_names: The names of a service's environment variables. Their values are never read: nobody is told them here, you included.
  service: its name or its id
deploy: Build and deploy a service again, from the newest commit of its branch or from the one you name.
  service: its name or its id
  commit: the full id of a commit of its branch: its newest unless said
  clear_cache: true to build without what earlier builds kept
restart: Restart a service as it is deployed now, without building it again.
  service: its name or its id
rollback: Put an earlier deploy of a service back in place. Its branch is not changed, and it goes on deploying by itself if it did.
  service: its name or its id
  deploy: the id of an earlier deploy of it, from "deploys"
cancel_deploy: Stop a deploy that is still under way.
  service: its name or its id
  deploy: the id of the deploy: the newest one unless said
suspend: Suspend a service: it stops answering until it is resumed. Nothing of it is deleted.
  service: its name or its id
resume: Resume a service that was suspended.
  service: its name or its id`, now: 'When {an AI model} may act through {a connection} to {Render}.\n\nEach {intent} below is one thing {an AI model} can do in {Render}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInGoogleCalendar', by: '', was: `When an AI may act through a connection to Google Calendar. An action whose line is taken out is not offered.

list_events: The events of the calendars, from one day to another, earliest first: each with its id, when it starts and ends, where, and who is invited. A time is by the clock of the member's own calendar.
  from: the first day, as 2026-12-24
  to: the last day, as 2026-12-31
  words: only the events that hold these words
add_event: Propose an event. It is NOT added: it waits on your answer until the member approves it. Look at the days first with list_events, and say when something else is there at that time.
  title: what it is called
  start: when it starts: 2026-12-24 15:30, or 2026-12-24 alone for a whole day
  end: when it ends, written the same way: an hour later unless said
  place: where it is
  words: what it is about, as plain text
  guests: whom to invite, by their email addresses. Google does not email them
  calendar: the name of the calendar: the member's own unless said
change_event: Propose a change to an event. It is NOT changed until the member approves it. Say only what changes.
  event: the id of the event, as list_events gives it
  title: its new title
  start: when it starts now
  end: when it ends now
  place: where it is now
  words: what it is about now: these words replace the ones before
  guests: everyone invited now, by their email addresses
remove_event: Propose to remove an event. It is NOT removed until the member approves it.
  event: the id of the event, as list_events gives it`, now: 'When {an AI model} may act through {a connection} to {Google} {Calendar}.\n\nEach {intent} below is one thing {an AI model} can do in {Google} {Calendar}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInGmail', by: '', was: `When an AI may act through a connection to Gmail. An action whose line is taken out is not offered.

search_mail: The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.
  words: what to look for, as in Gmail's own search box: from:ann@x.com, subject:keys, is:unread, newer_than:7d, or plain words
  limit: how many, newest first: 10 unless said, 25 at most
read_thread: Every email of a thread, oldest first, with what each says (the part it quotes left out).
  thread: the id of a thread, as search_mail gives it
send_email: Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.
  to: who it goes to: one address or a list
  cc: who is copied
  subject: its subject: for a reply, the thread's own unless said
  body: what it says, as plain text, signed as the mailbox's owner would sign it
  thread: to answer a thread: its id, as search_mail gives it`, now: 'When {an AI model} may act through {a connection} to {Gmail}.\n\nEach {intent} below is one thing {an AI model} can do in {Gmail}, once its {member} connected a mailbox and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'LetAnAIModelActForYou', was: 'An AI model that answers you can look things up in the apps you connected.', now: '{An AI model} that answers you can look things up in the {apps} you connected, and in {Mench} itself: who arrives, which nights are free, which {tasks} are open, what stands in your {calendar}. In {Mench} it only reads, only what you can open, and only where nobody else reads the answer.' },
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
    // what an AI model may do through an app, an intent for each (skills.js, actions)
    { key: 'SeeEveryRepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See every repository {a connection} reaches, the newest work first', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Every repository the connection reaches, the most recently pushed first, with its default branch and whether it may be written to.` },
    { key: 'SeeTheFilesOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See which files a repository holds', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The files of a repository, each with its size in bytes. Ask for a folder when the repository is large.

repository: its owner and name, as owner/name
under: only the files under this folder
branch: a branch, a tag or a commit: the default branch unless said` },
    { key: 'ReadAFileOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Read a file of a repository, so a change can quote it exactly', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `What a file holds. A long file is given {{lines}} lines at a time: ask for the next lines with from and to. Each line is given as it is, so that a passage can be quoted exactly when a change is proposed.

repository: as owner/name
path: the file
branch: a branch, a tag or a commit: the default branch unless said
from: the first line to read, from 1
to: the last line to read` },
    { key: 'FindWordsInTheCode', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Find where words stand in the code of a repository', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Where words are found in a repository's default branch: the files, with the passage around each find. GitHub allows ten searches a minute.

repository: as owner/name
words: what to look for` },
    { key: 'SeeTheNewestCommits', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See what changed in a repository lately', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The newest commits of a branch: what each says, who made it and when.

repository: as owner/name
branch: the default branch unless said
path: only commits that changed this file or folder
limit: how many, newest first: 15 unless said, 50 at most` },
    { key: 'SeeWhatOneCommitChanged', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See what one commit says, and what it changed', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `One commit: what it says and what it changed in each file.

repository: as owner/name
id: the id of the commit` },
    { key: 'SeeTheBranchesOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See the branches of a repository', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The branches of a repository, and the commit each is at.

repository: as owner/name` },
    { key: 'SeeThePullRequests', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See which pull requests a repository has', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The pull requests of a repository, the most recently changed first.

repository: as owner/name
state: open, closed or all: open unless said` },
    { key: 'ReadOnePullRequest', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Read one pull request, and whether it can be merged', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `One pull request: what it says, whether it can be merged, and what it changes in each file.

repository: as owner/name
number: its number` },
    { key: 'CommitAChangeOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Commit a change to a repository, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Make one commit that changes, adds or deletes files. Read a file before changing it, and change it by passages: never send a whole file back to change a part of it.

repository: as owner/name
says: what the commit says: one line, then a blank line and more if needed
changes: a list. Each names a "path" and gives either "find" (a passage of the file as it stands, quoted exactly and found once) with "replace" (what takes its place), or "content" (the whole of a new file), or "delete": true
branch: the branch to commit to: the default branch unless said. One that does not exist yet is made
from: for a new branch: the branch it starts from, the default branch unless said` },
    { key: 'OpenAPullRequestOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Open a pull request, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Open a pull request from one branch into another.

repository: as owner/name
from: the branch that holds the changes
title: what it is called
into: the branch it would be merged into: the default branch unless said
says: what it is about` },
    { key: 'MergeAPullRequestOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Merge a pull request, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Merge an open pull request into its branch.

repository: as owner/name
number: its number
method: merge, squash or rebase: merge unless said` },
    { key: 'SeeEveryServiceAtRender', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See every service of an account at {Render}', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Every service of the account, with what it is, where it runs, what it is built from and whether it is suspended.` },
    { key: 'SeeOneServiceAtRender', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See how one service at {Render} stands, with its newest deploy', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `One service as it stands now, with its newest deploy.

service: its name or its id` },
    { key: 'SeeHowTheDeploysWent', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See how the newest deploys of a service went', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The newest deploys of a service: what started each, the commit, how it ended and when.

service: its name or its id
limit: how many, newest first: 10 unless said, 50 at most` },
    { key: 'ReadTheLogOfAService', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Read the lines of a log that matter', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The newest lines of a service's log. Ask for a narrow stretch and for the words you are looking for: a log is long.

service: its name or its id
minutes: how far back to look: 60 unless said, 10080 at most
says: only lines that hold these words
type: app, build or request
level: error, warning, info or debug
limit: how many lines, newest first: 50 unless said, 100 at most` },
    { key: 'SeeWhichVariablesAServiceHas', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See which environment variables a service has, and never what they hold', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The names of a service's environment variables. Their values are never read: nobody is told them here, you included.

service: its name or its id` },
    { key: 'DeployAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Deploy a service again, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Build and deploy a service again, from the newest commit of its branch or from the one you name.

service: its name or its id
commit: the full id of a commit of its branch: its newest unless said
clear_cache: true to build without what earlier builds kept` },
    { key: 'RestartAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Restart a service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Restart a service as it is deployed now, without building it again.

service: its name or its id` },
    { key: 'PutAnEarlierDeployBackOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Put an earlier deploy back, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Put an earlier deploy of a service back in place. Its branch is not changed, and it goes on deploying by itself if it did.

service: its name or its id
deploy: the id of an earlier deploy of it, from "deploys"` },
    { key: 'StopADeployOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Stop a deploy that is under way, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Stop a deploy that is still under way.

service: its name or its id
deploy: the id of the deploy: the newest one unless said` },
    { key: 'SuspendAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Suspend a service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Suspend a service: it stops answering until it is resumed. Nothing of it is deleted.

service: its name or its id` },
    { key: 'ResumeAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Resume a suspended service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Resume a service that was suspended.

service: its name or its id` },
    { key: 'SeeTheEventsOfSomeDays', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'See the events between two days', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `The events of the calendars, from one day to another, earliest first: each with its id, when it starts and ends, where, and who is invited. A time is by the clock of the member's own calendar.

from: the first day, as 2026-12-24
to: the last day, as 2026-12-31
words: only the events that hold these words` },
    { key: 'AddAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Add an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose an event. It is NOT added: it waits on your answer until the member approves it. Look at the days first with "list_events", and say when something else is there at that time.

title: what it is called
start: when it starts: 2026-12-24 15:30, or 2026-12-24 alone for a whole day
end: when it ends, written the same way: an hour later unless said
place: where it is
words: what it is about, as plain text
guests: whom to invite, by their email addresses. Google does not email them
calendar: the name of the calendar: the member's own unless said` },
    { key: 'ChangeAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Change an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose a change to an event. It is NOT changed until the member approves it. Say only what changes.

event: the id of the event, as "list_events" gives it
title: its new title
start: when it starts now
end: when it ends now
place: where it is now
words: what it is about now: these words replace the ones before
guests: everyone invited now, by their email addresses` },
    { key: 'RemoveAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Remove an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose to remove an event. It is NOT removed until the member approves it.

event: the id of the event, as "list_events" gives it` },
    { key: 'FindEmailsInAMailbox', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Find the emails that match what is looked for', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.

words: what to look for, as in Gmail's own search box: from:ann@x.com, subject:keys, is:unread, newer_than:7d, or plain words
limit: how many, newest first: 10 unless said, 25 at most` },
    { key: 'ReadEveryEmailOfAThread', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Read every email of a thread', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `Every email of a thread, oldest first, with what each says (the part it quotes left out).

thread: the id of a thread, as search_mail gives it` },
    { key: 'SendAnEmailOnceApproved', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Send an email, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.

to: who it goes to: one address or a list
cc: who is copied
subject: its subject: for a reply, the thread's own unless said
body: what it says, as plain text, signed as the mailbox's owner would sign it
thread: to answer a thread: its id, as search_mail gives it` },
    { key: 'LookIntoMench', by: '', after: 'ActOnlyWithApproval', refs: ['AIActions'], title: 'Look into {Mench} itself, as the {member} who asks and no further', when: 'What {an AI model} may look up here, with nothing to connect.',
      words: `Nobody has to connect {Mench}: {an AI model} may look up what its {member} can open here, and change nothing. It may do so where nobody but that {member} reads the answer. Name one of the {apps} in your {intent}, such as @@Reservations, and it is told at once what it may look up there. {A loop} looks there only where its {intent} names one.

Each {intent} below is one thing it may look up: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'SeeWhoArrivesAndLeaves', by: '', after: 'LookIntoMench', refs: ['Reservations'], title: 'See who arrives, stays and leaves, and in which {listing}', when: 'When {an AI model} is asked about guests or {reservations}, by the {member} whose {listings} they are.',
      words: `The {reservations} of the {listings} this {member} looks after, by day: the {listing}, the guest, when they arrive and leave, how many they are, the status, the {channel}, the total and the confirmation code. Today is said with it, so that "tomorrow" is a day.

by: arriving, leaving, staying or booked: which of their days lies between the two. Arriving unless said
from: the first day, as 2026-12-28: today unless said
to: the last day: the same as the first where only the first is given, and a week from today where neither is
words: part of a guest's name, of the {listing}'s, or a confirmation code
status: booked, all, or one status: booked unless said, which leaves out what was asked for or canceled` },
    { key: 'SeeWhichListingsThereAre', by: '', after: 'LookIntoMench', refs: ['Listings'], title: 'See which {listings} there are, and what each is', when: 'When {an AI model} is asked about homes, by the {member} who looks after them.',
      words: `The {listings} this {member} looks after, each with its name, where it is, how it is built (one home, a unit, a multi-unit), bedrooms, how many it sleeps, its base price, its {channels} and its tags.

words: only the ones whose name, place, kind, tag or {channel} holds these words
all: true for the ones that are not active any more too` },
    { key: 'SeeWhichNightsAreFree', by: '', after: 'LookIntoMench', refs: ['Listings', 'MultiCalendar'], title: 'See which nights of which {listing} are free', when: 'When {an AI model} is asked what is empty, by the {member} who looks after the {listings}.',
      words: `Which {listings} are free on which nights, the ones with the most free nights first, and how many of the others are booked or blocked. A night is free where no guest sleeps there and nobody blocked it. Its price stands with the pricing app and is not known here.

from: the first night, as 2026-12-31
to: the day after the last night, as 2027-01-02: one night unless said
words: only the {listings} whose name holds these words` },
    { key: 'FindSomebody', by: '', after: 'LookIntoMench', refs: ['people'], title: 'Find a guest, an owner or somebody who works there', when: 'When {an AI model} is asked about a person, by the {member} whose {listings} they stayed at, own or look after.',
      words: `The people of the {listings} this {member} looks after whose name holds the words: who each is, where they are from, how many {reservations} they had and how many {listings} are theirs. An email, a phone number and an address are never told: say that they stand in {People}.

words: a name, or part of one
who: guest, owner or staff: everybody unless said` },
    { key: 'SeeWhatIsToBeDone', by: '', after: 'LookIntoMench', refs: ['tasks'], title: 'See which {tasks} are open, and whose they are', when: 'When {an AI model} is asked what is to be done, by the {member} whose {tasks} they are.',
      words: `The {tasks} of this {member} and of the {spaces} they are in, by the day each is due: what it is called, its status, whom it is given to, its {space} and its address. One that is late says so.

state: open, done, all, or one status: open unless said
words: only the ones whose title or {space} holds these words
of: only the ones given to somebody of this name
from: only the ones due on this day or later, as 2026-12-28
to: only the ones due on this day or before` },
    { key: 'SeeWhatTheCalendarHolds', by: '', after: 'LookIntoMench', refs: ['calendar'], title: 'See what the {calendar} holds between two days', when: 'When {an AI model} is asked when something is, or whether somebody is free, by the {member} whose {calendar} it is.',
      words: `Everything with a day in the {calendar} of this {member}: the events of the calendars they connected, and every {intent} and {task} of theirs that has a date. Each with its day, its time, what it is called and what the day says of it.

from: the first day, as 2026-12-28: today unless said
to: the last day, four months later at the most: a week from today where neither is given` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // (page/wholemenu.js, and railOverSet in page/shell.js)
    { key: 'OpenTheWholeMenu', title: 'Open the whole menu on a phone or a tablet',
      words: `The bar at the foot of a phone holds your {left menu}, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry shows with its name and its number. The field under them goes to {an app}, {a listing}, a person or {an intent} by its name.
On a tablet, press the arrow under the icons of the menu.`, after: 'MakeMenchYourOwn' },
    { key: 'KeepThePicturesWeShow', by: '', title: 'Keep the pictures we show', words: "Where the picture of {an entity} is served by another company, it is copied into the storage of the {site}, and the {entity} shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Which companies these are, @@PicturesFromElsewhere says.\n\n@@Loops 600\n@@JobPictures", after: 'WatchWhatMenchDoesByItself' },
  ]
};
