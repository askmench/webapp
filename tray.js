// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named, by }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other. `by`: whose name it is written in, where that is not everyone's here (they have read this one)
     links     [the entity it stands under, the entity, its place, what the link says, instead]: two entities the ledger holds already.
               `instead`, an entity that stands there now: the link takes the place of its link
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], by?: string, named?: string }[]} */ entities: [
    // pinned in the left menu from the extended menu of any intent and any entity (page/leftmenupins.js): the first entry after the editors, in each of the eight, and in the menus of a task and of a space
    { handle: 'PinToLeftMenu', name: 'Pin to {Left Menu}', cover: 'far fa-thumbtack', under: [['IdeaDropdown', 4], ['IdeaLinkDropdown', 4], ['IdeaSourceDropdown', 5], ['IdeaReadsDropdown', 5], ['SourceDropdown', 4], ['SourceLinkDropdown', 2], ['SourceIdeaDropdown', 5], ['SourceReadsDropdown', 3], ['TaskMenu', 3], ['TaskTeamMenu', 3]],
      bio: 'Puts this {intent} or {entity} in your {left menu} on this {site}, after what is there. Carry it to its place among your {apps} with the mouse, or with the cog at the foot of the menu.' },
    { handle: 'UnpinFromLeftMenu', name: 'Unpin from {Left Menu}', cover: 'far fa-thumbtack-slash', under: [['IdeaDropdown', 4], ['IdeaLinkDropdown', 4], ['IdeaSourceDropdown', 5], ['IdeaReadsDropdown', 5], ['SourceDropdown', 4], ['SourceLinkDropdown', 2], ['SourceIdeaDropdown', 5], ['SourceReadsDropdown', 3], ['TaskMenu', 3], ['TaskTeamMenu', 3]],
      bio: 'Takes this {intent} or {entity} out of your {left menu} on this {site}. It stays where it is on {Mench}.' },
    // who waits for a reply: what the number beside Messages counts (menucount.js). Its number is Pending's too, and the newer of two stands first
    { handle: 'MessagesWaiting', name: 'Waiting', cover: 'far fa-hourglass-half', under: [['MessagesStatus', 1]],
      bio: '{Conversations} where the {guest} had the last word in the last 7 days, and nobody has answered them or marked them done. The number beside {Messages} counts these.' },
    // Who may change more of a left menu than their own pins and order, one step at a time (leftmenu.js access)
    { handle: 'LeftMenuAccess', name: '{Left Menu} Access', cover: 'far fa-key', under: [['LeftMenuEditor', 3]],
      bio: 'Every {member} pins and sorts in their own {left menu}. Who may do more, beside the holders of {Ideation}, who may change any, is said here. Each {entity} under this one is a step, open to whoever you place under it: a person, {a space}, {a site} (everyone signed in there) or Active Humans (every {member}). With nobody under it, it is closed. Take someone out, or block them under it, and it closes for them.' },
    { handle: 'SiteMenuAccess', name: '{Site} Menu Access', cover: 'far fa-browser', under: [['LeftMenuAccess', 1]],
      bio: 'The {left menu} of {a site}, changed by whoever runs that {site}: its {apps}, {intents} and {entities}, their order and its {widgets}. It takes both: they run the {site}, and they or the {site} stand under this {entity}. {An app} only {administrators} may open stays where {an administrator} put it.' },
    { handle: 'OwnMenuAccess', name: 'Own Menu Access', cover: 'far fa-user', under: [['LeftMenuAccess', 2]],
      bio: 'All of one\'s own {left menu} on {a site}: taking out what the {site} put in it, and choosing its {widgets}. While it is closed, what a {member} took out or chose is kept, and does not count. Opened again, it does.' },
    { handle: 'SpaceMenuAccess', name: '{Space} Menu Access', cover: 'far fa-people-group', under: [['LeftMenuAccess', 3]],
      bio: 'The {left menu} of {a space}, changed by whoever runs that {space} or {a space} above it. It takes both: they run the {space}, and they, one of their {spaces} or the {site} stand under this {entity}.' },
    { handle: 'SpaceLeftMenus', name: '{Space} {Left Menus}', cover: 'far fa-bars', under: [['LeftMenuEditor', 4]],
      bio: 'The {left menus} made for {spaces}, each for one {space} on one {site}: it follows the {space}, and what stands under it, in the order of its numbers, is the menu. The people of the {space} have it in place of the {site}\'s, and so have the {spaces} under it that have none of their own.' },
    // the widget that says what AI cost, by a name that says so: AI Settings is the app, and stood among the widgets until now
    { handle: 'AISpend', name: 'AI Spend', cover: 'far fa-coins', bio: 'What the answers of your {AI models} cost today and this month, under your {left menu}. {AI Settings} has the whole of it, by {model} and by day.' },
    // the kinds the Left Menu window lists the apps by: each a list of apps, in its order
    { handle: 'AppKinds', name: 'Kinds of {Apps}', cover: 'far fa-layer-group', under: [['LeftMenuEditor', 5]],
      bio: 'The kinds the window that changes {a left menu} lists the {apps} by, in this order. Place {an app} under one of them and it is listed there; one that stands under none is listed after them all.' },
    ...[['AppsEveryDay', 'Every day', 'far fa-sun', 'What people open every day.'], ['AppsProperties', 'Properties', 'far fa-house', 'The homes {a space} looks after, and who stays in them.'],
      ['AppsSpaceAndMoney', 'People and money', 'far fa-people-group', 'Who works together, and what is paid.'], ['AppsSetUp', 'Set up', 'far fa-plug', 'What is set up once and works by itself after that.'],
      ['AppsOfAI', 'AI', 'far fa-brain-circuit', '{AI models}, {agents}, and what they are told.'], ['AppsOfMench', 'Mench', 'far fa-hashtag', '{Mench} itself: what it is, its numbers, and what keeps it running.']]
      .map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio: '{Apps}, by kind. ' + bio, under: [['AppKinds', i + 1]] })),
    // the rows of choices of the Left Menu window (menus.js)
    { handle: 'LeftMenuWhose', name: 'Whose {left menu}', cover: 'far fa-list-tree', bio: 'Whose {left menu} the window changes. What each says of itself stands beside it in the window.' },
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
      .map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [['LeftMenuLibrary', i + 1]] }))
  ],
  /** @type {any[][]} */ links: [
    // every member is shown Connectors; connecting an app of its groups stays with administrators (apps/3900164.js gated)
    ['SuperpowerOfIdeation', 'ConnectorGroups', null, null, 'PMSImporter'],
    ['RequireMemberApps', 'PMSImporter'],      // and a visitor signs in first, as its page asks
    ['SitesMenus', 'LeftMenuWhose', null, null, 'SiteMenuParts'],      // the four lists of the old field go with it: the window's stand in their place
    // the widget AI Spend takes the place AI Settings had among the widgets
    ['LeftMenuWidgets', 'AISpend', null, '', 'AIUsage'],
    // the apps of each kind, by the handle each was born with, in the order people meet them
    ...Object.entries({
      AppsEveryDay: ['Search', 'Notifications', 'Messages', 'GenieAI', 'tasks', 'calendar', 'feed', 'saved', 'Drive', 'apps'],
      AppsProperties: ['Reservations', 'Listings', 'MultiCalendar', 'Channels', 'People', 'CustomFields', 'SupplyOrders', 'Agreements', 'Unassign'],
      AppsSpaceAndMoney: ['Workspaces', 'Payroll', 'PayPalInvoice'],
      AppsSetUp: ['PMSImporter', 'Skill', 'Credentials', 'Loops', 'TaskMapper', 'Domains', 'DuplicateContacts', 'ChromeExtension', 'FirstSteps'],
      AppsOfAI: ['AIUsage', 'CustomAgents', 'ModelArena', 'AllAIAgents', 'AllModels', 'Context', 'ContextServer', 'Distill', 'KnowledgeSources', 'MyData', 'ShareResults', 'AIChats'],
      AppsOfMench: ['API', 'stats', 'fork', 'history', 'BackgroundView', 'moderation', 'TestCases', 'LoginAs', 'SourceDuplicates', 'WhoToFollow', 'RecentlyCreated']
    }).flatMap(([kind, apps]) => apps.map((app, i) => [kind, app, i + 1]))
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // what a left menu is, whose it is and what stands in it (leftmenu.js)
    { handle: 'LeftMenu', was: 'The menu at the left of every page: its entries and its buttons, in order.', now: 'The {left menu} of everyone whose {site} or {space} has none of its own, and the buttons that stand under every menu, in order. {Members} pin {apps}, {intents} and {entities} over the one they have, and sort them all.' },
    { handle: 'LeftMenu', was: 'nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone;', now: 'nothing, it is in this menu; follow, it is in a menu only where somebody puts it in;' },
    { handle: 'SiteLeftMenus', was: "The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is an entity named after its site: the apps placed under it, in the order of their numbers, are the order of that site's menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own. An intent or an entity placed under one stands in that menu with the app that opens it.",
      now: 'The {left menus} of {sites}, one for each {site} that has its own. Each is {an entity} named after its {site}: what stands under it, {apps}, {intents} and {entities} in the order of their numbers, is the menu of everyone there with none closer to them, and the {widgets} under it are each on or off.' },
    { handle: 'PersonalLeftMenus', was: "The left menus members made for themselves, one for each site they shaped it on. Each is an entity named after its member and its site; the apps placed under it, in the order of their numbers, are that member's left menu there. An intent or an entity placed under one stands in that menu with the app that opens it. Open the cog at the foot of the open menu to make yours.",
      now: 'What {members} pinned and sorted in their {left menus}, one for each {site} they did it on. Each is {an entity} named after its {member} and its {site}, and holds what they changed of the menu they have there: the {apps}, {intents} and {entities} they pinned, and where they put things. Pin from the three dots of {an intent} or {an entity}, and sort with the cog at the foot of the menu.' },
    { handle: 'DefaultLeftMenu', was: "The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site's follows and blocks on the ledger.",
      now: 'The {left menu} of everyone who opens this {site}: its {apps}, {intents} and {entities}, in order. {Members} pin and sort over it.' },
    { handle: 'LeftMenuEditor', was: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, entities and intents in it, in one order, and the widgets under them.',
      now: 'The window that changes {a left menu}, opened by any {member} from the cog at the foot of the menu: the {apps}, {intents} and {entities} in it, in one order, and for who may choose them the {widgets} under them.' },
    { intent: 'ChooseYourMenu', was: 'A site\'s menu shows the apps the site follows. Members who hold the Superpower of Ideation put apps, people, intents and widgets in an order of their own, with the cog at the foot of the menu.',
      now: 'What you open often belongs in your {left menu}. Press the three dots beside any {intent} or any {entity}, {an app} among them, and pin it there. Then put it in its place among your {apps}: carry it up or down with the mouse, or press the cog at the foot of the menu, on a phone too. What the {site} puts in its menu later still reaches you.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ intents: [
    // (page/wholemenu.js, and railOverSet in page/shell.js)
    { key: 'OpenTheWholeMenu', title: 'Open the whole menu on a phone or a tablet',
      words: `The bar at the foot of a phone holds your {left menu}, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry shows with its name and what waits for you there. The field under them goes to {an app}, {a listing}, a person or {an intent} by its name.
On a tablet, press the arrow under the icons of the menu.`, after: 'MakeMenchYourOwn' }
  ]
};
