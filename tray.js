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
    // Operations: one app for the work of every day, each part of it a tab; and Inventory, the part that is new
    { handle: 'Operations', name: 'Operations', cover: 'far fa-briefcase', under: [['apps'], ['InputsNothing'], ['RequireMemberApps'], ['LeftMenu', 5], ['Terminology', 70]],
      bio: 'The work of every day in one place, a tab for each part of it: your {tasks}, a {calendar} of them, the supplies you order, the {expenses} you are paid back, what every {listing} has in stock, and {payroll}.' },
    { handle: 'Inventory', name: 'Inventory', cover: 'far fa-boxes-stacked', under: [['apps'], ['InputsNothing'], ['RequireMemberApps'], ['Terminology', 71]],
      bio: 'What every {listing} has in stock: the items you keep track of there, how many there are and how many there should be. Ask somebody for a report, and what they count is what stands there.' },
    { handle: 'OperationsMenus', name: 'Operations menus', cover: 'far fa-list-tree', named: 'Operations', under: [['Menus', 37]], bio: 'Every menu, filter, column and name that {Operations} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'OperationsTabs', name: 'Operations tabs', cover: 'far fa-table-columns', named: 'Operations', under: [['OperationsMenus', 1]], bio: 'The tabs of {Operations}, an {app} each. It opens on {Tasks}.' },
    { handle: 'InventoryMenus', name: 'Inventory menus', cover: 'far fa-list-tree', named: 'Inventory', under: [['Menus', 38]], bio: 'Every menu, filter, column and name that {Inventory} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'InventoryViews', name: 'Inventory views', cover: 'far fa-table-columns', named: 'Inventory', under: [['InventoryMenus', 1]], bio: 'The ways {Inventory} is shown: by {listing}, by item, and the reports.' },
    { handle: 'InventoryViewsItems', name: 'Items', cover: 'far fa-box', under: [['InventoryViews', 2]], bio: 'Every item you keep track of, with how many there are and how many there should be over all the {listings} it is in.' },
    { handle: 'InventoryReports', name: 'Reports', cover: 'far fa-clipboard-list-check', under: [['InventoryViews', 3]], bio: 'The reports that were asked for, with who counts and by when, and the ones that were sent, with what was counted.' },
    { handle: 'InventoryStock', name: 'Stock', cover: 'far fa-filter', under: [['InventoryMenus', 2]], bio: 'A filter over the {listings}: by whether everything that should be there is there.' },
    { handle: 'InventoryStockAll', name: 'All', cover: 'far fa-filter', under: [['InventoryStock', 1]], bio: 'Every {listing}.' },
    { handle: 'InventoryStockShort', name: 'Short', cover: 'far fa-filter', under: [['InventoryStock', 2]], bio: 'The {listings} that have fewer of an item than there should be.' },
    { handle: 'InventoryStockNotCounted', name: 'Not counted yet', cover: 'far fa-filter', under: [['InventoryStock', 3]], bio: 'The {listings} with an item nobody has counted yet.' },
    { handle: 'InventoryStockNothingTracked', name: 'Nothing tracked', cover: 'far fa-filter', under: [['InventoryStock', 4]], bio: 'The {listings} in which no item is kept track of.' },
    { handle: 'InventoryColumns', name: 'Inventory columns', cover: 'far fa-table-columns', named: 'Inventory', under: [['InventoryMenus', 3]], bio: 'What {Inventory} says of an item, a column each.' },
    { handle: 'InventoryColumnsItem', name: 'Item', cover: 'far fa-box', under: [['InventoryColumns', 1]], bio: 'What is kept track of. Each item is {an entity}, with a name and a picture of its own.' },
    { handle: 'InventoryColumnsThereNow', name: 'There now', cover: 'far fa-hashtag', under: [['InventoryColumns', 3]], bio: 'How many there were when somebody last counted.' },
    { handle: 'InventoryColumnsShouldBe', name: 'Should be', cover: 'far fa-bullseye', under: [['InventoryColumns', 4]], bio: 'How many there should always be.' },
    { handle: 'InventoryColumnsShort', name: 'Short', cover: 'far fa-arrow-down', under: [['InventoryColumns', 5]], bio: 'How many are missing until there are as many as there should be.' },
    { handle: 'InventoryItems', name: 'Inventory Items', cover: 'far fa-boxes-stacked', named: 'Inventory', under: [['PMSImporter', 42]],
      bio: 'What {members} keep track of in their {listings}, each {an entity} of its own. A {link} from an item to {a listing} says how many there should be, and one from the {listing} to the item how many there are.' },
    { handle: 'InventoryReport', name: 'Inventory Report', cover: 'far fa-clipboard-list-check', named: 'Inventory', under: [['PMSImporter', 43]],
      bio: '{A task} that references it asks whoever it is given to how many of each item there are in the {listing} it names. Their answer references it too, with each item and its number.' },
    { handle: 'ItemsOfOneListing', name: 'Items of One {Listing}', cover: 'far fa-hashtag', named: 'Listings', under: [['HospitalityLimits', 61, '200']], bio: 'How many items can be kept track of in one {listing}.' },
    { handle: 'InventoryReportsAskedForAtOnce', name: 'Inventory Reports Asked for at Once', cover: 'far fa-hashtag', named: 'Inventory', under: [['HospitalityLimits', 62, '50']], bio: 'Of how many {listings} a report is asked for at once, a {task} for each.' },
    { handle: 'LargestCountOfAnItem', name: 'Largest Count of an Item', cover: 'far fa-hashtag', under: [['HospitalityLimits', 63, '99999']], bio: 'The largest number an item is counted with.' },
    { handle: 'CharactersInTheNameOfAnItem', name: 'Characters in the Name of an Item', cover: 'far fa-hashtag', under: [['HospitalityLimits', 64, '60']], bio: 'How long the name of an {inventory} item may be.' },
    { handle: 'InventoryReportsShown', name: 'Inventory Reports Shown', cover: 'far fa-hashtag', named: 'Inventory', under: [['HospitalityLimits', 65, '100']], bio: 'How many reports {Inventory} lists, the newest first.' },
    // Apps holds every app, whatever it does (apps/6287.js): its tabs, where a connector stands, and what the page of an app says of each
    { handle: 'AppsTabs', name: 'Functions of {an App}', cover: 'far fa-grid-2', under: [['AppsMenus', 2]], bio: 'What {an app} can do, the tabs of {Apps}. {Connectors} and {views} are {entities}, each with its picture. {Skills} and {loops} are {intents}, read and changed like any other.' },
    { handle: 'AppsTabsAll', name: 'All', cover: 'far fa-grid-2', under: [['AppsTabs', 1]], bio: 'Every {app}, whatever it does.' },
    { handle: 'AppViews', name: 'Views', cover: 'far fa-window-maximize', under: [['AppsTabs', 3]], bio: 'Pages and windows that show or change something on {Mench}.' },
    { handle: 'ConnectorStands', name: 'Where {a Connector} Stands', cover: 'far fa-plug', under: [['AppsMenus', 3]], bio: 'Whether {a connector} is connected already, ready to be, or has to be asked for first.' },
    { handle: 'ConnectorStandsConnected', name: 'Connected', cover: 'far fa-circle-check', under: [['ConnectorStands', 1]], bio: 'You have {a connection} to each of these.' },
    { handle: 'ConnectorStandsReady', name: 'Ready to Connect', cover: 'far fa-plug', under: [['ConnectorStands', 2]], bio: '{Mench} speaks to these today. Add {a connection} and it stays in step by itself.' },
    { handle: 'ConnectorStandsOnRequest', name: 'On Request', cover: 'far fa-clock', under: [['ConnectorStands', 3]], bio: 'No {connector} is built for these yet. The first request for one sends it to {an administrator}, who has it built.' },
    { handle: 'AppFacts', name: 'Facts of {an App}', cover: 'far fa-circle-info', under: [['AppsMenus', 4]], bio: 'What the page of {a connector} or {a view} says of it, the same lines for each.' },
    { handle: 'AppFactsFunctions', name: 'Functions', cover: 'far fa-grid-2', under: [['AppFacts', 1]], bio: 'What it does: connect a service, show {a view}, or both.' },
    { handle: 'AppFactsCategory', name: 'Category', cover: 'far fa-folder', under: [['AppFacts', 2]], bio: 'The group of {connectors} it stands in.' },
    { handle: 'AppFactsAddress', name: 'Address', cover: 'far fa-link', under: [['AppFacts', 3]], bio: 'Where it opens on this {site}.' },
    { handle: 'AppFactsOpensWith', name: 'Opens With', cover: 'far fa-arrow-right-to-bracket', under: [['AppFacts', 4]], bio: 'What it asks for before it opens: {an intent}, {an entity}, or either.' },
    { handle: 'AppFactsOpenTo', name: 'Open To', cover: 'far fa-lock-open', under: [['AppFacts', 5]], bio: 'Who can open it.' },
    { handle: 'AppFactsMadeBy', name: 'Made By', cover: 'far fa-user', under: [['AppFacts', 6]], bio: 'Who wrote it on the {ledger}.' },
    { handle: 'AppFactsSince', name: 'Here Since', cover: 'far fa-calendar', under: [['AppFacts', 7]], bio: 'The day it was written on the {ledger}.' },
    { handle: 'AppFactsLedger', name: 'On the {Ledger}', cover: 'far fa-link', under: [['AppFacts', 8]], bio: 'The {entity} it is, where everything about it can be read and changed.' },
    // how long a number of the left menu stands once somebody else wrote something (menucount.js)
    { handle: 'SecondsAMenuNumberIsKept', name: 'Seconds a Number of the {Left Menu} Is Kept', cover: 'far fa-hashtag', under: [['IntentLimits', 47, '20']], bio: 'After how many seconds a number of the {left menu} is counted again when others wrote something meanwhile. What {a member} does themselves, and what names them, is counted at once.' },
    // whoever asks for it is erased (apps/7663199.erase.js), and a copy of the ledger is kept for so long (copies.js)
    { handle: 'EraseEntity', name: 'Erase', cover: 'far fa-user-slash', under: [[12887, 41]], bio: 'Blanks what somebody is and wrote here, on the day it names. Until then it can be taken back.' },
    { handle: 'ToBeErased', name: 'To Be Erased', cover: 'far fa-user-slash', under: [['PrivateValues']], bio: 'Whoever asked to be erased, with the day it will be done.' },
    { handle: 'StaysWhenErased', name: 'Stays When Somebody Is Erased', cover: 'far fa-file-signature', under: [['MENCHPlatform', 46]], bio: 'What is kept when its writer is erased, because somebody signed it or paid for it: {an intent} that references one of these, and a {link} of a type that stands here.' },
    { handle: 'MayEraseEntities', name: 'Erase Somebody Who Asks for It', cover: 'far fa-user-slash', under: [['KeyActions', 24]], bio: 'Have a person erased who asked for it by email: what they are and wrote here is blanked. Never {an administrator}, nor somebody who was given a key action.' },
    { handle: 'JobErase', name: 'Erase Who Asked for It', cover: 'far fa-user-slash', under: [['BackgroundJobs', 18, '3600']], bio: 'Once the day of somebody who asked to be erased has come, what they are and wrote here is blanked.' },
    { handle: 'DaysUntilErased', name: 'Days Until Somebody Is Erased', cover: 'far fa-gauge', under: [['MemberLimits', 44, '14']], bio: 'After how many days somebody who asked for it is erased. Until then they can take it back. The law of many countries allows a month at the most.' },
    { handle: 'DaysACopyIsKept', name: 'Days a Copy Is Kept', cover: 'far fa-server', under: [['ServerLimits', 9, '90']], bio: 'For how many days a nightly copy of the {ledger} is kept. What somebody had here before they were erased lies in it until then.' },
    { handle: 'TestClosedStays', name: 'What is closed to somebody who is gone stays closed', cover: '🔒', under: [['TestChain', 7]], bio: 'Once a night {intents} are looked for that name who reads them, stand open, and whose reader was deleted.' },
  ],
  /** @type {any[][]} */ links: [
    ['OperationsTabs', 'tasks', 1], ['OperationsTabs', 'calendar', 2], ['OperationsTabs', 'SupplyOrders', 3], ['OperationsTabs', 'Expenses', 4], ['OperationsTabs', 'Inventory', 5], ['OperationsTabs', 'Payroll', 6],
    ['InventoryViews', 'Listings', 1], ['InventoryColumns', 'Listings', 2],
    ['AppsTabs', 'PMSImporter', 2], ['AppsTabs', 'Skill', 4], ['AppsTabs', 'Loops', 5],
    ['StaysWhenErased', 'AgreementSign', 1], ['StaysWhenErased', 43758, 2], ['StaysWhenErased', 'GenieInvoice', 3], ['StaysWhenErased', 'Payroll', 4], ['StaysWhenErased', 'PayrollAdjustment', 5], ['StaysWhenErased', 'PayrollExpense', 6], ['StaysWhenErased', 44245, 7], ['StaysWhenErased', 26595, 8],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // every app is in Apps, the connectors, the skills and the loops among them; a skill and a loop are in place by themselves
    { handle: 'apps', was: 'Every app on this site. An app is an entity placed here, and its handle is its address.', now: 'Everything {Mench} can do, in one place. {Connectors} and {views} are {entities}: open one to connect it or to use it. {Skills} and {loops} are {intents}, in place by themselves: open one to read it, and edit it to change what is done.' },
    { handle: 'Skill', was: 'This app lists every skill you read, and adds one.', now: '{A skill} is in place from the moment it is written. Every one you read is in {Apps}, under the one that leads to it.' },
    { handle: 'Loops', was: "shown the whole tree it starts, on its writer's own keys.", now: "shown the whole tree it starts, on its writer's own keys. {A loop} is in place from the moment it is written: edit it to change what it does or when, or pause it on its own page." },
    { intent: 'OpenTheAppsYouNeed', was: 'These are open to you here, and', now: 'Everything {Mench} can do is {an app}, and {Apps} holds them all. Search them together, or one function at a time.\n\n- {A connector} connects a service outside {Mench}. Open it to add {a connection}.\n- {A view} shows or changes something on {Mench}. Open it to use it.\n- {A skill} is something {Mench} knows how to do. It is {an intent}, in place by itself: open it to read it and those it leads to, and edit it to change what is done.\n- {A loop} does its work again and again, by itself. It is {an intent} too: edit it to change what it does or when, or pause it.\n\nThese {views} are open to you here, and' },
    { intent: 'LookUpTheWordsMenchUses', was: 'App: a page of Mench that reads the ledger in its own way.\nConnector: what joins Mench to a service outside it.', now: '{App}: something {Mench} can do. {A connector} and {a view} are {entities} you open, {a skill} and {a loop} are {intents} in place by themselves.\n{Connector}: what joins {Mench} to a service outside it.\n{View}: a page or a window that shows or changes something on {Mench}.\n{Skill}: something held true, and how it is done.\n{Loop}: work that is done again and again, by itself.' },
    { intent: 'MakeMenchYourOwn', was: 'Every page of Mench is an app, and every app is an entity with a name, a picture and an address.', now: 'Everything {Mench} can do is {an app}: what it connects to, the pages it shows, what it knows how to do, and what it does by itself. All of it stands in {Apps}, to open or to edit.' },
    { intent: 'SeeWhatEachAppDoes', was: 'Everything you open on Mench is an app, and every app is an entity with a page of its own. Here each one says', now: 'Everything {Mench} can do is {an app}. Here each one you open says' },
    { intent: 'ConnectAServiceAndSetItsLimits', was: 'Connectors holds every service Mench can be connected to,', now: '{Connectors}, in {Apps}, holds every service {Mench} can be connected to,' },
    { intent: 'ConnectAServiceAndSetItsLimits', was: 'A connection is an entity you give a name.', now: 'Open one to add {a connection}, {an entity} you give a name, and to see the ones you have.' },
    { intent: 'WriteDownHowGuestsAreAnswered', was: '- Search them, sort them by what they are about, or see the ones that hold for one listing.\n- Mench works by skills too. They stand last: what it tells an AI model, and the rules it is built by.', now: '- {A skill} is in place from the moment it is written. Edit it, and {Genie AI} goes by what it says then.\n- They stand in {Apps}, under {Skills}. Search them, or see those of one {space}, for one {listing} or about one thing.\n- {Mench} works by {skills} too: what it tells {an AI model}, and the rules it is built by. They stand there as well, each under the one that leads to it.' },
    { intent: 'HaveWorkRepeatItself', was: '- Run it now, pause it, or open its history. A run cut off by a restart is made again.', now: '- {Loops} stand in {Apps}, each with how often it runs, when next, and whether its last run was done.\n- {A loop} opens on its own page. Edit it there, run it now, pause it, or look through its runs. A run cut off by a restart is made again.' },
    { handle: 'JobNightlyCopy', was: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}.', now: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}. A copy is kept for as many days as @DaysACopyIsKept says, and then deleted.' },
    { intent: 'BringYourHistoryFromOtherAI', was: '- Download everything of yours, for another AI service or as one document.', now: '- Download everything of yours, for another AI service or as one document.\n- Have yourself erased, from the dropdown of your own {profile}: on the day it names, who you are, what you wrote and what you sent are blanked. Until then you can take it back.' },
    { intent: 'WriteEverythingOnOneLedger', was: 'on one ledger, and erase nothing', now: 'on one {ledger}, one {chain} after another' },
    { intent: 'WriteEverythingOnOneLedger', was: 'so it is always known who wrote what, and when.', now: 'so it is always known who wrote what, and when. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.' },
    { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'so what anything was, who changed it and when can always be read.', now: 'so what anything was, who changed it and when can always be read. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.', by: '' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    // (what the feature Snap says, whichever of these it says today)
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a source.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as an entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
