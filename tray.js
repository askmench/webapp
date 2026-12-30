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
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
// Whom each thing of the site is open to (apps/10957.js): under the list it stands in, the handle each is born with, what it is called, the entity its name comes
// from, and what it says of itself where the name does not say it all
const OPEN_TO = {
  OpenToEveryone: [['MaySeeMe', 'Open the {site}', '', 'Its words, its menus and who is signed in. Every page needs them, so this stays open to everyone.'], ['MaySeeIntent', 'Read {an intent}', '', 'Who reads {an intent} is said on each one by whoever wrote it, so this stays open to everyone.'],
    ['MaySeeEntity', 'Open {an entity}', '', 'What is private of {an entity} is shown to nobody else, so this stays open to everyone.'], ['MaySeeTimeline', 'Open the front page'], ['MaySeeFeed', 'Open {Feed}', 'feed'], ['MaySeeSearch', 'Search'], ['MaySeeApps', 'Open the list of {apps}'],
    ['MaySeePMS', 'Open {a connector}'], ['MaySeeDiscover', 'Go through a tree of {intents}'], ['MaySeeStats', 'Open {Stats}', 'stats'], ['MaySeeDoc', 'Open {Documents}', 'doc'], ['MaySeeSheet', 'Open {Sheet}', 'sheet'], ['MaySeeWhoToFollow', 'Open {Who to Follow}', 'WhoToFollow'],
    ['MaySeeContext', 'Open {Context}', 'Context'], ['MaySeeAgents', 'See how an outside {AI agent} connects'], ['MaySeeAPI', 'Open {API}', 'API'], ['MaySeeAllModels', 'Open {All Model Versions}', 'AllModels'], ['MaySeeFork', 'Open {Fork}', 'fork'],
    ['MayDoLogin', 'Sign in', '', 'Without it nobody could sign in to open it again, so this stays open to everyone.'], ['MayDoLogout', 'Sign out', '', 'This stays open to everyone.'], ['MayDoSignup', 'Create an account', '', 'Closed to everyone, nobody new can join by themselves.'],
    ['MayDoLoginLink', 'Open a made-up account by its link', '', 'For somebody who has to try {Mench} and cannot be sent a code. Whoever may use {Login As} makes the link.'],
    ['MaySeeGenieHome', 'Open {Genie Home}', 'GenieHome'], ['MayDoYourStay', 'Write on the page of a stay', 'YourStay', 'A {guest} opens that page by a link of their own, with no account.']],
  OpenToMembers: [['MaySeeTasks', 'Open {Tasks}', 'tasks'], ['MaySeeMessages', 'Open {Messages}', 'Messages'], ['MaySeeCalendar', 'Open {Calendar}', 'calendar'], ['MaySeeListings', 'Open {Listings}', 'Listings'], ['MaySeeReservations', 'Open {Reservations}', 'Reservations'],
    ['MaySeeMultiCalendar', 'Open {Multi Calendar}', 'MultiCalendar'], ['MaySeePeople', 'Open {People}', 'People'], ['MaySeeChannels', 'Open {Reviews}', 'Channels'], ['MaySeeListingChannels', 'Open {Channels}', 'ListingChannels'], ['MaySeeLicenses', 'Open {Licenses}', 'Licenses'],
    ['MaySeeTaskMapper', 'Open {Task Mapper}', 'TaskMapper'], ['MaySeeCustomFields', 'Open {Custom Fields}', 'CustomFields'], ['MaySeePayroll', 'Open {Payroll}', 'Payroll'], ['MaySeePayPalInvoice', 'Open {PayPal Invoice}', 'PayPalInvoice'], ['MaySeeGenieBilling', 'Open {Billing}', 'GenieBilling'],
    ['MaySeeLoops', 'Open {Loops}', 'Loops'], ['MaySeeSpaces', 'Open {Spaces}', 'Workspaces'], ['MaySeeAgreements', 'Open {Agreements}', 'Agreements'], ['MaySeeDrive', 'Open {Drive}', 'Drive'], ['MaySeeAIUsage', 'Open {AI Settings}', 'AIUsage'],
    ['MaySeeAI', 'See what the {AI models} they connected offer'], ['MaySeeAIChats', 'Open {AI Chats}', 'AIChats'], ['MaySeeContextServer', 'Open {Context Server}', 'ContextServer'], ['MaySeeSaved', 'Open {Saved}', 'saved'], ['MaySeeRecentlyCreated', 'Open {Recently Created}', 'RecentlyCreated'],
    ['MaySeeFirstSteps', 'Open {First Steps}', 'FirstSteps'], ['MaySeeDrafts', 'Open their {drafts}', 'Drafts'], ['MaySeeLeftMenu', 'Open the window of their {left menu}', 'LeftMenu'], ['MaySeeManage', 'Open the window that changes {an entity}'], ['MaySeeSuperpowers', 'Open {Superpowers}', 'Superpowers'],
    ['MayDoIntents', 'Write and change {intents}'], ['MayDoAct', 'Like, save, follow, mute and block'], ['MayDoReact', 'React to {a message}'], ['MayDoStep', 'Check off {a step}'], ['MayDoSeen', 'Be counted among who saw {an intent}'], ['MayDoReport', 'Report {an intent} or {an entity}'],
    ['MayDoKeep', 'Keep their own choices on every device'], ['MayDoManage', 'Change {entities}, {intents} and {links} by hand', '', 'Their own. What somebody else made needs a key action.'], ['MayDoOrder', 'Put the {entities} under one in order'],
    ['MayDoTasks', 'Write, change and finish {tasks}', 'tasks'], ['MayDoMessages', 'Send and answer {messages}', 'Messages'], ['MayDoReservations', 'Make {a reservation}', 'Reservations'], ['MayDoPMSConnect', 'Connect and disconnect {an app}'], ['MayDoPMS', 'Choose what {a connection} brings in'],
    ['MayDoAIConnect', 'Connect and disconnect {an AI model}'], ['MayDoAI', 'Use the {AI models} they connected'], ['MayDoAIUsage', 'Choose the {AI model} and the limit of each AI feature', 'AIUsage'], ['MayDoLoops', 'Run and pause their {loops}', 'Loops'],
    ['MayDoPayPalInvoice', 'See the {invoices} of a form they filled in', 'PayPalInvoice'], ['MayDoAgreements', 'Take {an agreement} off their list', 'Agreements'], ['MayDoDrive', 'Take a file out of {Drive}', 'Drive'], ['MayDoWebsite', 'Show that a website is theirs'],
    ['MayDoContextServerRemember', 'Let an outside {AI agent} write something down for them'], ['MayDoChromeExtension', 'Save pages with {Mench for Chrome}', 'ChromeExtension'], ['MaySeeToday', 'Open {Today}', 'Today'], ['MaySeeSupplyOrders', 'Open {Supplies}', 'SupplyOrders'], ['MaySeeFix', 'Open {Fix}', 'Fix'],
    ['MaySeeIntentsChoices', 'See what a setting of {an intent} can be', '', 'Such as the currencies a price can be in.']],
  OpenToMembersHere: [['MayDoLeftMenu', 'Change their own {left menu}', 'LeftMenu'], ['MaySeeMyData', 'Open {My Data}', 'MyData'], ['MaySeeShareResults', 'Open {Share Results}', 'ShareResults'], ['MaySeeModelArena', 'Open {Model Arena}', 'ModelArena'], ['MaySeeDistill', 'Open {Distill}', 'Distill'], ['MaySeeKnowledgeSources', 'Open {Knowledge}', 'KnowledgeSources'],
    ['MaySeeCustomAgents', 'Open {Custom Agents}', 'CustomAgents'], ['MaySeeSkill', 'Open {Skills}', 'Skill'], ['MaySeeGenieAI', 'Open {Genie AI}', 'GenieAI'], ['MaySeeDomains', 'Open {Domains}', 'Domains'], ['MaySeeInventory', 'Open {Inventory}', 'Inventory'],
    ['MaySeeExpenses', 'Open {Expenses}', 'Expenses'], ['MaySeeDirectRentals', 'Open {Arbitrage}', 'DirectRentals'], ['MaySeeReconciliation', 'Open {Reconciliation}', 'Reconciliation'], ['MaySeePaceReport', 'Open {Pace Report}', 'PaceReport'],
    ['MayDoSpaces', 'Make, join and run {spaces}', 'Workspaces'], ['MayDoConnect', 'Let an outside {AI agent} act for them'], ['MayDoKeys', 'Make and take back keys of the {API}'], ['MayDoPMSAct', 'Say yes or no to what {an AI model} asks to do'], ['MayDoCalendar', 'Change their {calendar} and its events', 'calendar'],
    ['MayDoListings', 'Switch {Genie} on for {a listing}, and match {listings}', 'Listings'], ['MayDoListingChannels', 'Choose where {a listing} is offered', 'ListingChannels'], ['MayDoLicenses', 'Change {licenses}', 'Licenses'], ['MayDoPeople', 'Choose the people {Genie} knows', 'People'],
    ['MayDoChannels', 'Read {ratings} again, and make {a task} of one', 'Channels'], ['MayDoGenieAI', 'Answer {guests} with {Genie}', 'GenieAI'], ['MayDoSkill', 'Write {skills}', 'Skill'], ['MayDoGenieBilling', 'Pay for {Genie}, and keep a card', 'GenieBilling'], ['MayDoPayroll', 'Run {payroll}', 'Payroll'],
    ['MayDoExpenses', 'Write and approve {expenses}', 'Expenses'], ['MayDoReconciliation', 'Match payouts with the bank', 'Reconciliation'], ['MayDoPaceReport', 'Act on what {Pace Report} suggests', 'PaceReport'], ['MayDoInventory', 'Change the {inventory}', 'Inventory'], ['MayDoSupplyOrders', 'Order supplies', 'SupplyOrders'],
    ['MayDoDirectRentals', 'Change what {Arbitrage} holds', 'DirectRentals'], ['MayDoDomains', 'Connect and close {domains}', 'Domains'], ['MayDoCustomAgents', 'Make {AI agents} of their own', 'CustomAgents'], ['MayDoInvoicesSell', 'Sell again what an earlier {invoice} closed'],
    ['MaySeeForms', 'Open {Forms}', 'Forms'], ['MaySeeHomes', 'Find a home by its name or its address, for a form'], ['MaySeeFinancials', 'Open {Financials}', 'Financials'], ['MaySeeHostReports', 'Open {Reports}', 'HostReports'], ['MaySeeListingStudio', 'Open {Listing Studio}', 'ListingStudio'],
    ['MaySeeHomeFile', 'Open {Home File}', 'HomeFile'], ['MayDoHomeFile', 'Change what {Home File} says of a home', 'HomeFile'], ['MaySeeGenieScorecard', 'Open {Genie Scorecard}', 'GenieScorecard'], ['MaySeeUpsells', 'Open {Upsells}', 'Upsells'], ['MayDoUpsells', 'Offer more with a stay, and answer who asks for it', 'Upsells'],
    ['MaySeeYourStay', 'Open {Guest Stay}', 'YourStay'], ['MayDoGuestStaySet', 'Choose what the page of a stay shows', 'YourStay'], ['MayDoFix', 'Ask for something to be fixed', 'Fix']],
  OpenToPeople: [['MayDoLogoutEverywhere', 'Sign out on every device'], ['MayDoMyData', 'Bring in their past, and erase it', 'MyData'], ['MayDoContext', 'Choose what {AI models} are told', 'Context'], ['MayDoContextServer', 'Choose what outside {AI agents} may read', 'ContextServer'],
    ['MayDoKnowledgeSources', 'Add to {Knowledge}', 'KnowledgeSources'], ['MayDoDistill', 'Distill what they paste', 'Distill'], ['MayDoShareResults', 'Share what {AI models} answered', 'ShareResults'], ['MayDoAIEdit', 'Have {AI models} rewrite {an intent}'], ['MayDoVersions', 'Bring back an earlier {version} of {an intent}'],
    ['MayDoToList', 'Send {an intent} to a list of people']]
};
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'IconFileImport', name: 'File import', cover: 'far fa-file-import', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' }, { handle: 'IconTable', name: 'Table', cover: 'far fa-table', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    // what everybody names, and what is said of it for everybody to read (apps/5736774.facts.js)
    { handle: 'Encyclopedia', name: 'Encyclopedia', cover: 'far fa-book-atlas', bio: 'What people everywhere name: the places of the world, its languages, and whatever else everybody knows, each once, so it is there to be referenced. Each kind is a list of its own, the best known first: the number of each is a million divided by how many Wikipedias write of it.' },
    { handle: 'Facts', name: 'Facts', cover: 'far fa-list-check', under: [['Encyclopedia', 99]], bio: 'What is said of {an entity} for everybody to read, in this order: how many people live there, how large it is, when it began. What a link here says is what the numbers of that fact count.' },
    { handle: 'RankOfWhatEverybodyKnows', name: 'Rank of What Everybody Knows', cover: 'far fa-hashtag', under: [['IntentLimits', 24, '10000']], bio: 'While {a member} types a reference, what everybody knows comes ahead of whoever is on {Mench}: the {entities} whose number on a list of the Encyclopedia is this or less, those a hundred Wikipedias or more write of. The rest come after.' },
    // the window of somebody in People, for a teammate with an account
    { handle: 'PersonSectionsTheirAccount', name: 'Their account on {Mench}', cover: 'far fa-address-card', under: [['PersonSections', 1]], bio: 'What a teammate logs in with, for whoever may read it, and the {spaces} they are in, each with their role.' },
    // Leads, a tab of People (apps/5699101.leads.js): what one is, how it stands, what is asked of it, and how much of a list is brought in at once
    { handle: 'Leads', name: 'Leads', cover: 'far fa-bullseye', under: [['PeopleTabs', 9], ['Terminology', 76], ['OnlyThisTeam', 6]], bio: 'Whoever somebody would like as a teammate, {a home owner} or {a guest}, and has not won yet. {An intent} that references this and says which of the three they would be is one: its first line says who they are, and its lines say where, on which page they were found and when the next step is due.' },
    { handle: 'LeadKinds', name: 'Kinds of leads', cover: 'far fa-user-tag', under: [['PeopleMenus', 6]], named: 'Leads', bio: 'What {a lead} would be once it is won. {People} narrows its {leads} by it.' },
    { handle: 'LeadKindsAll', name: 'All', cover: 'far fa-users', under: [['LeadKinds', 1]], bio: '{Leads} of every kind.' },
    { handle: 'LeadStages', name: 'Stages of a lead', cover: 'far fa-stairs', under: [['PeopleMenus', 7]], named: 'Leads', bio: 'How {a lead} stands, from the day somebody finds it to the day it is won, in this order.' },
    { handle: 'LeadNew', name: 'New', cover: 'far fa-sparkles', under: [['LeadStages', 1]], bio: 'Nobody has written to them yet. {A lead} on none of these lists is new.' },
    { handle: 'LeadContacted', name: 'Contacted', cover: 'far fa-paper-plane', under: [['LeadStages', 2]], bio: 'Somebody wrote to them or called, and no answer has come yet.' },
    { handle: 'LeadInConversation', name: 'In conversation', cover: 'far fa-comments', under: [['LeadStages', 3]], bio: 'They answered, and there is something to talk about.' },
    { handle: 'LeadWon', name: 'Won', cover: 'far fa-trophy', under: [['LeadStages', 4]], bio: 'They said yes.' },
    { handle: 'LeadNotNow', name: 'Not now', cover: 'far fa-snooze', under: [['LeadStages', 5]], bio: 'They said no, or it is not the time. They stay here for a later day.' },
    { handle: 'LeadsShown', name: 'Leads that are shown', cover: 'far fa-filter', under: [['PeopleMenus', 8]], named: 'Leads', bio: 'Which {leads} the list begins with, and all of them, beside the stages.' },
    { handle: 'LeadsShownOpen', name: 'Still to win', cover: 'far fa-circle-half-stroke', under: [['LeadsShown', 1]], bio: 'Whoever is not won yet, and was not put off to a later day.' },
    { handle: 'LeadsShownAll', name: 'All', cover: 'far fa-list', under: [['LeadsShown', 2]], bio: 'Whatever their stage, won ones and the ones for a later day too.' },
    { handle: 'LeadFields', name: 'Fields of a lead', cover: 'far fa-list-ul', under: [['PeopleMenus', 9]], named: 'Leads', bio: 'What is asked of {a lead}, and the columns a list of {leads} may have, in this order.' },
    { handle: 'LeadName', name: 'Name', cover: 'far fa-signature', under: [['LeadFields', 1]], bio: 'Who they are: a person, a company or a home.' },
    { handle: 'LeadEmail', name: 'Email address', cover: 'far fa-envelope', under: [['LeadFields', 2], ['PrivateValues', 202]], bio: 'Where {a lead} can be written to. {A private value}: whoever reads the {lead} is shown it, signed in on the {site}, and no {AI model} is told it.' },
    { handle: 'LeadPhone', name: 'Phone number', cover: 'far fa-phone', under: [['LeadFields', 3], ['PrivateValues', 203]], bio: 'Where {a lead} can be called or texted. {A private value}: whoever reads the {lead} is shown it, signed in on the {site}, and no {AI model} is told it.' },
    { handle: 'LeadPlace', name: 'Place', cover: 'far fa-location-dot', under: [['LeadFields', 4], [ID.DATA_TEXT]], bio: 'Where {a lead} is: an address, a neighborhood or a city.' },
    { handle: 'LeadLink', name: 'Web page', cover: 'far fa-link', under: [['LeadFields', 5], [ID.DATA_URL]], bio: 'The page {a lead} was found on, or their own.' },
    { handle: 'LeadNextStep', name: 'Next step', cover: 'far fa-calendar-day', under: [['LeadFields', 6], [ID.DATA_DATE]], bio: 'The day {a lead} is to be written to or called next. On that day it stands first in the list.' },
    { handle: 'LeadDetails', name: 'Details', cover: 'far fa-align-left', under: [['LeadFields', 7]], bio: 'What is known of them, and what was said.' },
    { handle: 'LeadSource', name: 'How it came in', cover: 'far fa-right-to-bracket', under: [[ID.DATA_TEXT]], bio: 'What brought {a lead} in: somebody by hand, a list by its name, or who found it.' },
    { handle: 'LeadsBroughtInAtOnce', name: 'Leads Brought In at Once', cover: 'far fa-hashtag', under: [['HospitalityLimits', 121, '100']], named: 'Leads', bio: 'How many {leads} of a list are sent and written in one go. A longer list goes in parts, one after the other.' },
    { handle: 'LeadsInOneList', name: 'Leads in One List', cover: 'far fa-hashtag', under: [['HospitalityLimits', 122, '5000']], named: 'Leads', bio: 'How many {leads} a list may hold that is brought into {People}.' },
    { handle: 'LeadsAddedAnHour', name: 'Leads Added an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 123, '6000']], named: 'Leads', bio: 'How many {leads} one {member} may add in an hour, one by one or from a list.' },
    { handle: 'LargestListInMB', name: 'Largest List in MB', cover: 'far fa-hashtag', under: [['HospitalityLimits', 124, '10']], bio: 'How large a file may be that a list is read from.' },
    // what using a skill of an app comes to (apps/7704290.menus.js): each references the one it is, so whoever reads it knows whether to ask first
    { handle: 'SkillEffects', name: 'What {a skill} does', cover: 'far fa-bolt', under: [['AppsMenus', 5], ['ContextEnds', 32, '1']], named: 'Skill', bio: 'What using {a skill} comes to: it only looks something up, it changes something, or it takes something away. {A skill} of an app references the one it is, so that {an AI model} knows which ones to ask about first.' },
    { handle: 'Reads', name: 'Reads', cover: 'far fa-eye', under: [['SkillEffects', 1]], bio: 'It only looks something up, and leaves everything as it is.' },
    { handle: 'Changes', name: 'Changes', cover: 'far fa-pen', under: [['SkillEffects', 2]], bio: 'It adds something, changes it or sends it. {An AI model} asks whoever it is done for first.' },
    { handle: 'Deletes', name: 'Deletes', cover: 'far fa-trash-can', under: [['SkillEffects', 3]], bio: 'It takes something away, often for good. {An AI model} asks whoever it is done for first, each time.' },
    // Mass Edit Links: the templates apart from the tasks that have a day (apps/7686812.js, apps/7686812.page.js)
    { handle: 'MassEditLinksShowTemplates', name: 'Templates', cover: 'far fa-copy', under: [['MassEditLinksShow', 1]], bio: '{Tasks} with no day that are given to nobody: the ones others are made from.' },
    { handle: 'MassEditLinksShowScheduled', name: 'Scheduled', cover: 'far fa-calendar-check', under: [['MassEditLinksShow', 2]], bio: '{Tasks} that start or are due on a day, such as a booked cleaning.' },
    { handle: 'MassEditLinksShowAll', name: 'All', cover: 'fas fa-list-ul', under: [['MassEditLinksShow', 3]], bio: 'Every {intent} that references the {entity} and that you may change.' },
    // who may do everything on the site that is no key action (apps/10957.js, apps/10957.menus.js)
    { handle: 'SuperpowersMenus', name: '{Superpowers} menus', cover: 'far fa-list-tree', named: 'Superpowers', under: [['Menus', 35]], bio: 'Every menu that {Superpowers} shows as a list of {entities}.' },
    { handle: 'OpenTo', name: 'Who may do everything else', cover: 'far fa-door-open', under: [['SuperpowersMenus', 1]], bio: 'Whom each thing of the {site} is open to, from the most people to the fewest. Whatever stands under one of the first four is open to them, and whatever is a key action to whoever was given it.' },
    { handle: 'OpenToEveryone', name: 'Everyone', cover: 'far fa-globe', under: [['OpenTo', 1]], bio: 'Whoever comes to the {site}, signed in or not.' },
    { handle: 'OpenToMembers', name: '{Members}', cover: 'far fa-user', named: 'Members', under: [['OpenTo', 2]], bio: 'Whoever is signed in, and the programs, {AI agents} and {loops} that act for them.' },
    { handle: 'OpenToMembersHere', name: '{Members}, on the {site} itself', cover: 'far fa-window', named: 'Members', under: [['OpenTo', 3]], bio: 'Whoever is signed in and asks from the pages of the {site}, or a {loop} of theirs. No program and no outside {AI agent}.' },
    { handle: 'OpenToPeople', name: '{Members}, in person', cover: 'far fa-user-check', named: 'Members', under: [['OpenTo', 4]], bio: 'Whoever is signed in and asks from the pages of the {site}. No program, no outside {AI agent} and no {loop}.' },
    { handle: 'OpenToGiven', name: 'Only who is given it', cover: 'far fa-bolt', under: [['OpenTo', 5]], bio: 'A key action: whoever {an administrator} gave it, and {administrators}.' },
    ...Object.entries(OPEN_TO).flatMap(([list, all]) => all.map(([handle, name, named, bio], i) => ({ handle, name, cover: /^MaySee/.test(handle) ? 'far fa-eye' : 'far fa-pen', under: [[list, i + 1]], ...(named ? { named } : {}), ...(bio ? { bio } : {}) }))),
    // two entries of the dropdown of an entity that are not for every member (apps/7686812.js, apps/7763693.website.js)
    { handle: 'MayMassEditLinks', name: 'Mass Edit {Links}', cover: 'far fa-table-list', named: 'MassEditLinks', under: [['KeyActions', 33]], bio: 'Change the values that many {intents} give one {entity} in one window, from the three dots of that {entity}. It changes what somebody may change by hand, and nothing else: their own, or any for whoever may change any.' },
    { handle: 'MayVerifyWebsites', name: 'Verify a Website', cover: 'far fa-badge-check', under: [['KeyActions', 34]], bio: 'Prove that a website is theirs, by a DNS record or a file on it, from the three dots of their own {profile}. It then shows there with a check mark.' },
    // a member who asks to be erased waits for the yes of whoever may give it (apps/7663199.erase.js)
    { handle: 'AsksToBeErased', name: 'Asks to Be Erased', cover: 'far fa-user-clock', under: [['PrivateValues']], bio: 'Whoever asked to be erased and waits for {an administrator} to say yes or no, with the day they asked.' },
    { handle: 'DaysErasingMayTake', name: 'Days Erasing May Take', cover: 'far fa-gauge', under: [['MemberLimits', 49, '30']], bio: 'How many days after somebody asked to be erased it is done, at the latest. Where {an administrator} says yes late, the days they can still take it back are fewer. The law of many countries allows a month.' },
    { handle: 'WhenErasingWaitsForAYes', name: 'Somebody Asks to Be Erased', cover: 'far fa-user-clock', under: [['WhatAChangeSetsOff', 17]], bio: 'Somebody asked that who they are and what they wrote here be erased, and waits for {an administrator} to say yes or no. It happens again each week they wait.' },
    { handle: 'EmailWhoMayErase', name: 'Email Whoever May Say Yes', cover: 'far fa-envelopes', under: [['WhenErasingWaitsForAYes', 1]], bio: 'An email to everybody who may say yes or no to it, as {Superpowers} says: who asks, and since when. {Messages} says it to them as well.' },
    { handle: 'ActionErasingWaits', name: 'Asks to Be Erased', cover: 'far fa-user-clock', under: [['ActionsThatCount', 18]], bio: 'Somebody asks to be erased and waits for a yes or a no, from you or anybody else who may say it. It waits until one of you did, or until they take it back.' },
    { handle: 'MassEditLinksShow', name: 'What Mass Edit Links shows', cover: 'fas fa-filter', under: [['SourcesMenus', 6]], bio: 'What the window that changes the values of {an entity}\'s {links} can be narrowed to, where both templates and scheduled {tasks} reference the {entity}. It opens on the first.' },
    // which lists the page of an entity and of an intent shows, and who says so (apps/31916.js)
    { handle: 'PreviousIntents', name: 'Previous', cover: 'fas fa-square-chevron-left fa-sharp appender_4486', under: [[ID.INTENT_MENU, 2]], bio: 'On the page of {an intent}: what comes before it. The one it answers, and the {intents} that lead to it.' },
    { handle: 'NextIntents', name: 'Next', cover: 'fas fa-square-chevron-right fa-sharp appender_4486', under: [[ID.INTENT_MENU, 1]], bio: 'On the page of {an intent}: what comes after it. The {intents} that answer it, and those it leads to.' },
    { handle: 'EntityMenuChoices', name: 'What the Menu of {an Entity} Can Hold', cover: 'far fa-list-check', under: [['SourcesMenus', 7]], bio: 'The lists the page of {an entity} knows how to show. Customize Menu offers them in this order.' },
    { handle: 'IntentMenuChoices', name: 'What the Menu of {an Intent} Can Hold', cover: 'far fa-list-check', under: [['NotesMenus', 5]], bio: 'The lists the page of {an intent} knows how to show. Customize Menu offers them in this order.' },
    { handle: 'PageMenu', name: 'Menu of a Page', cover: 'far fa-bars-staggered', under: [['PrivateValues']], bio: 'Which lists the page of one {entity} or one {intent} shows, and in which order, where whoever made or runs it chose. Without a choice of its own a page has the default menu.' },
    { handle: 'CustomizeMenu', name: 'Customize Menu', cover: 'far fa-sliders', under: [[ID.ENTITY_DROPDOWN, 5], [ID.INTENT_DROPDOWN, 5]], bio: 'Choose which lists this page shows, and in which order. For whoever made or runs what it is the page of.' },
    { handle: 'DataPageMenu', name: 'Menu of a Page', cover: 'far fa-list-check', under: [[ID.DATA_TYPES, 14]], bio: 'A data type: the field says which lists every page of a kind shows, and opens the window that changes it.' },
    { handle: 'DefaultMenu', name: 'Default Menu', cover: 'far fa-bars-staggered', under: [[ID.UNIVERSAL], ['DataPageMenu']], bio: 'The lists every page shows where nobody chose others for it, in this order.' },
    // the window that makes an app without code (apps/7938657.js, make), and what each thing in such an app can hold
    { handle: 'AppAsks', name: 'What {a Form} Asks', cover: 'far fa-input-text', named: 'forms', under: [['AppsMenus', 5]], bio: 'What a field of a new {app} can hold, in the window that makes one. Each is asked by a step of its {form}, as #MakeAnAppWithoutCode says.' },
    { handle: 'AppAsksText', name: 'Text', cover: 'far fa-align-left', under: [['AppAsks', 1]], bio: 'Words that are written in.' },
    { handle: 'AppAsksChoice', name: 'One of several', cover: 'far fa-circle-dot', under: [['AppAsks', 2]], bio: 'One of the answers you write here, such as New, Started, Done.' },
    { handle: 'AppAsksSeveral', name: 'Any of several', cover: 'far fa-square-check', under: [['AppAsks', 3]], bio: 'As many of the answers you write here as fit.' },
    { handle: 'AppAsksNumber', name: 'Number', cover: 'far fa-hashtag', under: [['AppAsks', 4]], bio: 'How many, counted up and down or written in.' },
    { handle: 'AppAsksDate', name: 'Date', cover: 'far fa-calendar', under: [['AppAsks', 5]], bio: 'A day.' },
    { handle: 'AppAsksListing', name: '{Listing}', cover: 'far fa-house', named: 'Listings', under: [['AppAsks', 6]], bio: 'One of the homes {Genie} is on for. What is written then goes to the {space} that takes care of that home.' },
    { handle: 'AppAsksPhoto', name: 'Photo', cover: 'far fa-image', under: [['AppAsks', 7]], bio: 'A photo, which opens only for whoever may read what it was sent with.' },
    { handle: 'AppAsksWebAddress', name: 'Web address', cover: 'far fa-link', under: [['AppAsks', 8]], bio: 'The address of a page of the web.' },
    { handle: 'MayMakeApps', name: 'Make {Apps}', cover: 'far fa-cube', named: 'apps', under: [['KeyActions', 35]], bio: 'Make {an app} without code, in the window New {App}: what it is called, what each thing in it says, and who may open it. It stands in {Apps} for everybody at once, or for one {space}.' },
    { handle: 'FieldsOfANewApp', name: 'Fields of a New {App}', cover: 'far fa-hashtag', named: 'apps', under: [['IntentLimits', 45, '20']], bio: 'How many fields the window that makes {an app} takes, and how many answers a choice there may have.' },
    { handle: 'CharactersInTheNameOfAField', name: 'Characters in the Name of a Field', cover: 'far fa-hashtag', under: [['IntentLimits', 46, '60']], bio: 'How long the name of a new {app} may be, and that of each thing it asks.' },
    // the line over each list on the page of an entity and of an intent (apps/3898679.listbar.js)
    { handle: 'WordsLookedForInAList', name: 'Words Looked for in a List', cover: 'far fa-magnifying-glass', under: [['IntentLimits', 56, '8']], bio: 'How many words of a search in one list are looked for: each has to be there. What is typed after them is left aside.' },
    { handle: 'CharactersLookedForInAList', name: 'Characters Looked for in a List', cover: 'far fa-hashtag', under: [['IntentLimits', 57, '120']], bio: 'How long a search in one list may be.' },
  ],
  // what a lead would be: the kinds of person that People has a tab for
  /** @type {any[][]} */ links: [
    ['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    ['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    ['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    ['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    ['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    // the lists a page knows how to show (apps/31916.js): the kinds of link first, those between two of a kind from both of their ends
    ...[ID.FOLLOWINGS, ID.FOLLOWERS, ID.VIEWS, ID.MENTIONS, ID.IDEAS, ID.INTENT, ID.ENTITY, ID.FOLLOWS, 'Context'].map((x, i) => ['EntityMenuChoices', x, i + 1]), ...['PreviousIntents', 'NextIntents', ID.VIEWS, ID.MENTIONS, ID.FOLLOWS, 'Context'].map((x, i) => ['IntentMenuChoices', x, i + 1]),
  ],
  /** @type {any[][]} */ named: [],
  // Apps opens on its connectors: its tabs are one kind each, and none holds them all together
  /** @type {any[][]} */ apart: [['AppsTabs', 'AppsTabsAll']],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { handle: 'AppsTabs', was: 'What there is: every app, the connectors, the views, the skills and the loops.', now: 'What there is: the {connectors}, the views, the {skills} and the {loops}.' },
    { handle: 'AppsTabsAll', was: 'Every app, whatever it does.', now: 'Everything there is, however it stands.' },
    { intent: 'OpenTheAppsYouNeed', was: 'and lists them on its page.', now: 'and lists them on its page. Each says whether it only reads, changes something or deletes it, so that {an AI model} knows which ones to ask you about first.' },
    { intent: 'OpenTheAppsYouNeed', was: 'Search all of it together, or one kind at a time.', now: 'Each kind has a tab of its own. What you search for is looked for in all of them, and each tab says how many it holds.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'the listings they own or stayed at, and the tags of those listings.', now: 'the {listings} they own, stayed at or clean, and the tags of those {listings}.\n- Open a teammate to see what they log in with, their {spaces}, the homes they clean and the {tasks} given to them. Their email address and phone number show only to whoever may read {private values}, and to whoever wrote them down.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'and to whoever wrote them down.', now: 'and to whoever wrote them down.\n- {Leads} holds whoever you would like as a teammate, {a home owner} or {a guest} next. Bring in a list from a file, or add them one by one. Say how each stands and when the next step is due: whoever is due stands first. The {spaces} you keep them to read them, and nobody else.' },
    // the kind of person People calls Users again: every text that names it says it by its entity (@TeamUsers), and so do these
    { handle: 'People', was: 'your teammates, homeowners', now: 'your {teammates}, homeowners' },
    { handle: 'MessagesAssignTo', was: 'The teammate a conversation', now: 'The {teammate} {a conversation}' },
    { handle: 'PersonSectionsTheirAccount', was: 'What a teammate logs in with', now: 'What {a teammate} logs in with' },
    { handle: 'MayAddTeammates', was: 'Add Teammates', now: 'Add {Teammates}', to: 'MayAddUsers' },
    { intent: 'KnowEveryGuestAndOwner', was: '- It opens on Teammates.', now: '- It opens on {Teammates}.' },
    { intent: 'KnowEveryGuestAndOwner', was: '- New teammate, over Teammates, gives', now: '- New {teammate}, over {Teammates}, gives' },
    { intent: 'KnowEveryGuestAndOwner', was: '- Open a teammate to see', now: '- Open {a teammate} to see' },
    { intent: 'PutPeopleAndWorkTogether', was: 'is added with New teammate:', now: 'is added with New {teammate}:' },
    { intent: 'PutPeopleAndWorkTogether', was: 'the right to add teammates.', now: 'the right to add {teammates}.' },
    // a handle that a page shows is a link (page/handles.js)
    { intent: 'NameAnyoneAndAnything', was: 'Each has one handle, a picture and a page of its own.', now: 'Each has one {handle}, a picture and a page of its own. Press a {handle} wherever you see one, and that page opens.' },
    // whoever an intent names as its admin reads it whatever it says of who may (server.js, GRANTED)
    { intent: 'KnowWhoOpensALimitedIntent', was: 'whoever may read the {intent} and manage it', now: 'whoever runs the {intent}: they manage it, and read it whatever its limits say, even in a group that it leaves out' },
    { handle: 'ExcludesAny', was: 'can read the {intent}.', now: 'can read the {intent}. Its writer still can, and so can whoever it names with _@.' }, { handle: 'ExcludesAll', was: 'can read the {intent}.', now: 'can read the {intent}. Its writer still can, and so can whoever it names with _@.' },
    { handle: 'FollowerAdd', was: 'and read it whatever its limits.', now: 'and read it whatever its limits, unless one of them leaves them out.' },
    // Mass Edit Links: templates apart from scheduled tasks
    { handle: 'MassEditLinks', was: 'change them in one window and save them all.', now: 'change them in one window and save them all. Templates and scheduled {tasks} are shown apart, so a new value for the ones leaves the others as they are.' },
    // who may do everything else (apps/10957.js)
    { intent: 'DecideWhoMayDoWhat', was: 'this page lists each one with who may take it.', now: 'this page lists each one with who may take it. Under them stands everything else, by who may: everyone, {members}, or {members} on the {site} itself.' },
    { intent: 'DecideWhoMayDoWhat', was: '- Whoever has the {superpower} of {Ideation} may take them all.', now: '- {An administrator} also chooses who may do each of the other things, such as create an account or open {Tasks}. It holds within seconds.\n- Whoever has the {superpower} of {Ideation} may take them all.' },
    { intent: 'AddAnAppToMench', by: '', was: 'so that an app that is closed is closed whole.', now: 'so that an app that is closed is closed whole. The group a line stands in is how wide it may be opened at the most. Whom it is open to is {Mench}\'s to say (`apps/10957.js`): lay MaySee and MayDo with the handle the app was born with, each under one of the lists of the one born OpenTo, with a name that says what one does with it.' },
    { intent: 'LetOnlySomeMembersDoAThing', by: '', was: 'No file asks whether somebody is {an administrator}: `rights.test.js` fails where one does.', now: 'No file asks whether somebody is {an administrator}: `rights.test.js` fails where one does. What everybody else may do is said the same way: each thing a page is given or a press does is {an entity}, born MaySee or MayDo and a name, and the list it stands under says whom it is open to (`apps/10957.js`). {An administrator} changes that in {Superpowers}.' },
    { handle: 'KeyActions', was: 'Whoever holds {Ideation} may do them all.', now: 'Whoever holds {Ideation} may do them all. Who may do everything else is said in {Superpowers} too.' },
    // a member who asks to be erased waits for a yes. The words of the privacy policy the owner has read
    { handle: 'EraseEntity', was: 'Blanks what somebody is and wrote here, on the day it names. Until then it can be taken back.', now: 'Asks that what somebody is and wrote here be blanked. {An administrator} says yes first, and the day is set by that. Until the day it can be taken back.' },
    { handle: 'ToBeErased', was: 'Whoever asked to be erased, with the day it will be done.', now: 'Whoever asked to be erased and was told yes, with the day it will be done.' },
    { handle: 'MayEraseEntities', was: 'Have a person erased who asked for it by email: what they are and wrote here is blanked.', now: 'Say yes or no to whoever asks to be erased, here or by email. After a yes, what they are and wrote here is blanked on the day it names.' },
    { handle: 'WhenSomebodyAsksToBeErased', was: 'Somebody Asks to Be Erased\nSomebody asked that who they are and what they wrote here be erased, or whoever may do so asked it for them.', now: 'Somebody Is to Be Erased\nSomebody asked for it, whoever may say yes did, and the day is set.' },
    { handle: 'TimesErasingIsAskedADay', was: 'Each time, whoever runs {a space} they wrote for is written to.', now: 'Each time, others are written to about it.' },
    { handle: 'DaysUntilErased', was: 'After how many days somebody who asked for it is erased. Until then they can take it back. The law of many countries allows a month at the most.', now: 'How many days after the yes of {an administrator} somebody who asked for it is erased. Until then they can take it back.' },
    { intent: 'BringYourHistoryFromOtherAI', was: '- Have yourself erased, from the dropdown of your own profile: on the day it names, who you are, what you wrote and what you sent are blanked. Until then you can take it back. Whoever runs a project you wrote for is told the day you ask, so that they can keep what they still need.', now: '- Ask to be erased, from the dropdown of your own {profile}. {An administrator} says yes first, and who you are, what you wrote and what you sent are blanked on the day you are told then. Until that day you can take it back. Whoever runs {a space} you wrote for is told of it as soon as the day is set, so that they can keep what they still need.' },
    { intent: 'EraseWhoAskedForIt', was: 'what they are and wrote here is blanked.', now: 'what they are and wrote here is blanked. Where somebody still waits for {an administrator} to say yes, whoever may say it is written to again each week.' },
    { intent: 'PrivacyYourChoices', was: '- Have yourself erased: open your profile on Mench and choose Erase in its menu, or write to support@mench.com. Two weeks later we blank your name, your contacts, your passwords, your files and what you wrote, for a project too. Whoever runs that project is told the day you ask. Until your day comes you can change your mind. If you write to us, it is done within 30 days.', now: '- Ask to be erased: open your {profile} on {Mench} and choose {Erase} in its menu, or write to support@mench.com. {An administrator} confirms it first, or tells you why not. Two weeks after that we blank your name, your contacts, your passwords, your files and what you wrote, for {a space} too. Whoever runs that {space} is told as soon as it is confirmed. Until your day comes you can change your mind. It is done within 30 days of your asking.' },
    { intent: 'PrivacyPolicy', was: 'Last changed on December 27, 2026.', now: 'Last changed on December 30, 2026.' },
    // the menu of a page is chosen (apps/31916.js)
    { handle: 'MayChangeMenus', was: 'Change Any {Left Menu}\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it.', now: 'Change Any Menu\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it. And the lists the page of every {entity} and every {intent} shows, where nobody chose others for it.' },
    { handle: 'SourceMenu', was: 'The lists shown on a profile: intents, mentions, views, followings, followers and the rest.', now: 'The lists the page of every {entity} shows, in this order, where nobody chose others for it. They are changed in the {Entity Editor} of {Entities}, as its default menu.' },
    { handle: 'IdeationMenu', was: "The lists shown on an intent's page: replies, references, mentions and views.", now: 'The lists the page of every {intent} shows, in this order, where nobody chose others for it. They are changed in the {Entity Editor} of {Intents}, as its default menu.' },
    { handle: 'SourceLoadingOrder', was: "Which entry of a profile's menu opens first.", now: "Which entry of the default menu of {a profile} opens first, until that menu was saved in the {Entity Editor} of {Entities}: from then on the first that holds something does." },
    { handle: 'IdeaLoadingOrder', was: "Which entry of an intent's menu opens first.", now: "Which entry of the default menu of {an intent} opens first, until that menu was saved in the {Entity Editor} of {Intents}: from then on the first that holds something does." },
    { intent: 'SeeAllThatIsLinked', was: 'Under an intent stand its replies, its references, its mentions and its views.', now: 'Under {an intent} stand what comes next, the {intents} that answer it and those it leads to, and what came before, its mentions and its views. Whoever made or runs one chooses which of these lists its page shows.' },
    { intent: 'MakeAnAppWithoutCode', was: 'Say in one {intent} what the page of {an app} shows, and the {app} is there: {a form} people fill in, a list of what they wrote, its columns and its buttons.', now: 'Open {Apps}, choose its tab Views and press New {app}. Say what it is called, what each thing in it says, and who may open it, and the {app} is there: {a form} people fill in, a list of what they wrote and its columns.\n\nWhat its page shows is said in one {intent}. The button at the foot of the page opens it, and what you change there is what the page shows. You can also write all of it yourself:' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // a handle that a page shows is a link (page/handles.js)
    { key: 'LetEveryHandleLeadToItsEntity', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'],
      title: 'Let every handle lead to its entity, wherever it is shown', when: 'Whenever a page shows the {handle} of {an entity}.',
      words: ['A press on a {handle} opens the {entity} that goes by it: in a list, on a card, in a window, in a line that says what was done. The page sees to it by itself, so a {handle} is written as any other text (`page/handles.js`).', '',
        '- In a row that opens something else, the {handle} stands under the name, by itself, and is a press of its own. The rest of the row opens what it opens.', '- A button that does something, and a list to choose from, say a name and no {handle}: there a press does what the button says.',
        '- A word with an @ before it that nobody on {Mench} goes by stays a word.'].join('\n') },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // what is chosen of the menu of a page (apps/31916.js)
    { key: 'ChooseWhatAPageShows', title: 'Choose what the page of {an entity} or {an intent} shows', words: 'Under every {entity} and every {intent} stands a row of lists, one for each kind of {link} it has: whom it follows and who follows it, what comes next and what came before, its mentions, its views.\nOn the page of one you made or run, press the three dots and choose Customize Menu. Carry a list up or down, and switch off the ones that do not belong there. The page opens on the first that holds something. Nothing is hidden by it: a list that is left out still opens at its address, for whoever may read it. Reset to default gives the page the menu every other has.', refs: ['CustomizeMenu'], after: 'MakeMenchYourOwn' },
    // the line over a list (apps/3898679.listbar.js)
    { key: 'SearchAListAndAddToIt', title: 'Search a list and add to it, in one line', words: 'Over every list on the page of {an entity} and of {an intent} stands one line.\nPlain words search the whole list as you type: what each is called, what {an intent} says, and the value on its {link}, where you may read it. A minus before a word leaves it out, and quotes keep words together.\nPress + to add to the list, or type its sign yourself: @ for {an entity}, # for {an intent}, and before it the mark of the kind of {link} it is to be. Begin a name, pick it, and write a value behind it where it has one. A name nobody has yet makes a new {entity} or a new {intent}.\nIt offers what you may add: to what is yours, to what you run, and an answer to {an intent} of anybody.\nWhere a page has a list with nothing in it, the + behind the last list opens it.', after: 'SeeAllThatIsLinked' },
  ]
};
