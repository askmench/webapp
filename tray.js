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
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'AppFactsCode', name: 'Code', cover: 'far fa-code', under: [['AppFacts', 9]], bio: "The files of {Mench}'s open code that are the {app}'s own, each named by the number of its {entity}." },
    { handle: 'TestCodeMapped', name: 'Every file of the code belongs to {an entity} on {Mench}', cover: 'far fa-code', under: [['TestLists', 11]], bio: 'Both ways: each file says the number of its {entity}, in its name or in its first lines, and that {entity} is in force; and each {app} the code draws has files of its own.' },
    // the groups of apps a list brings in, and who is told when somebody asks for an app
    { handle: 'AccountingConnectors', name: 'Accounting & ERP', cover: 'far fa-calculator', bio: 'Books, {invoices}, taxes and the systems a whole company runs on.', under: [['ConnectorGroups', 100]] },
    { handle: 'BankingConnectors', name: 'Payments & Banking', cover: 'far fa-credit-card', bio: 'Taking payments, subscriptions, transfers and bank accounts.', under: [['ConnectorGroups', 101]] },
    { handle: 'MarketConnectors', name: 'Markets & Investing', cover: 'far fa-chart-candlestick', bio: 'Share prices, exchange rates, company filings and private markets.', under: [['ConnectorGroups', 102]] },
    { handle: 'CryptoConnectors', name: 'Crypto & Web3', cover: 'far fa-bitcoin-sign', bio: 'Coins, wallets, tokens and what is traded with them.', under: [['ConnectorGroups', 103]] },
    { handle: 'SalesConnectors', name: 'Sales & Leads', cover: 'far fa-crosshairs', bio: 'Finding companies and people, and writing to them first.', under: [['ConnectorGroups', 104]] },
    { handle: 'SocialConnectors', name: 'Social Media', cover: 'far fa-share-nodes', bio: 'Social networks, and the tools that schedule, publish and measure there.', under: [['ConnectorGroups', 105]] },
    { handle: 'AdvertisingConnectors', name: 'Ads & SEO', cover: 'far fa-rectangle-ad', bio: 'Advertising, search rankings and affiliate programs.', under: [['ConnectorGroups', 106]] },
    { handle: 'CommerceConnectors', name: 'Online Stores', cover: 'far fa-cart-shopping', bio: 'Shops, marketplaces, tills and what is known of their products.', under: [['ConnectorGroups', 107]] },
    { handle: 'LogisticsConnectors', name: 'Inventory & Shipping', cover: 'far fa-truck', bio: 'Stock, parcels, routes and printed mail.', under: [['ConnectorGroups', 108]] },
    { handle: 'HRConnectors', name: 'HR & Recruiting', cover: 'far fa-user-tie', bio: 'Employee records, leave, job boards and hiring.', under: [['ConnectorGroups', 109]] },
    { handle: 'LegalConnectors', name: 'Contracts & Legal', cover: 'far fa-file-signature', bio: 'Signatures, proposals, contracts, law firms and the law itself.', under: [['ConnectorGroups', 110]] },
    { handle: 'HealthConnectors', name: 'Health & Fitness', cover: 'far fa-heart-pulse', bio: 'Workouts, sleep, wearables and medical data.', under: [['ConnectorGroups', 111]] },
    { handle: 'EducationConnectors', name: 'Education', cover: 'far fa-graduation-cap', bio: 'Courses, classrooms, quizzes and certificates.', under: [['ConnectorGroups', 112]] },
    { handle: 'SecurityConnectors', name: 'Security & Identity', cover: 'far fa-lock', bio: 'Passwords, sign-ins, threats, fraud and who somebody is.', under: [['ConnectorGroups', 113]] },
    { handle: 'DatabaseConnectors', name: 'Databases', cover: 'far fa-table', bio: 'Databases, spreadsheets that work as one, and search indexes.', under: [['ConnectorGroups', 114]] },
    { handle: 'PublicConnectors', name: 'Government & Public Records', cover: 'far fa-landmark', bio: 'Official statistics, company registers, tenders and filings.', under: [['ConnectorGroups', 115]] },
    { handle: 'MapConnectors', name: 'Maps & Weather', cover: 'far fa-map-location-dot', bio: 'Addresses on a map, places, routes, weather and air.', under: [['ConnectorGroups', 116]] },
    { handle: 'ScienceConnectors', name: 'Science & Engineering', cover: 'far fa-flask', bio: 'Laboratories, the stars, standards and electronics.', under: [['ConnectorGroups', 117]] },
    { handle: 'EntertainmentConnectors', name: 'Games, Music & Sports', cover: 'far fa-gamepad', bio: 'Games, films, streaming, music and results.', under: [['ConnectorGroups', 118]] },
    { handle: 'NewsConnectors', name: 'News & Publishing', cover: 'far fa-newspaper', bio: 'News, podcasts, newsletters and transcripts of what was said.', under: [['ConnectorGroups', 119]] },
    { handle: 'PropertyConnectors', name: 'Real Estate & Construction', cover: 'far fa-building', bio: 'Homes and land, building sites and their plans.', under: [['ConnectorGroups', 120]] },
    { handle: 'CommunityConnectors', name: 'Nonprofits & Communities', cover: 'far fa-hand-holding-heart', bio: 'Donations, grants, congregations, {members} and forums.', under: [['ConnectorGroups', 121]] },
    { handle: 'FormConnectors', name: 'Forms & Surveys', cover: 'far fa-square-poll-vertical', bio: 'Forms, polls, surveys and interviews.', under: [['ConnectorGroups', 122]] },
    { handle: 'ScrapingConnectors', name: 'Web Search & Scraping', cover: 'far fa-spider', bio: 'Searching the web, reading its pages and working in a browser.', under: [['ConnectorGroups', 123]] },
    { handle: 'PhoneConnectors', name: 'Phone & Contact Centers', cover: 'far fa-phone', bio: 'Business phone lines, call centers and voice agents.', under: [['ConnectorGroups', 124]] },
    { handle: 'MediaConnectors', name: 'AI Images, Video & Audio', cover: 'far fa-wand-magic-sparkles', bio: 'Pictures, films, voices and music made or changed by {AI models}.', under: [['ConnectorGroups', 125]] },
    { handle: 'AgentConnectors', name: 'AI Agents & Chatbots', cover: 'far fa-message-bot', bio: 'Building agents and chatbots, and having them work.', under: [['ConnectorGroups', 126]] },
    { handle: 'MemoryConnectors', name: 'AI Memory', cover: 'far fa-brain', bio: 'What {an AI model} remembers from one {conversation} to the next.', under: [['ConnectorGroups', 127]] },
    { handle: 'DocumentConnectors', name: 'Documents & PDFs', cover: 'far fa-file-pdf', bio: 'Making documents from templates, converting them and reading what they say.', under: [['ConnectorGroups', 128]] },
    { handle: 'SchedulingConnectors', name: 'Scheduling & Appointments', cover: 'far fa-calendar-check', bio: 'Booking pages, appointments and shared calendars.', under: [['ConnectorGroups', 129]] },
    { handle: 'ServiceConnectors', name: 'Field Service & Rentals', cover: 'far fa-screwdriver-wrench', bio: 'Jobs, crews, vehicles and equipment out at the customer.', under: [['ConnectorGroups', 130]] },
    { handle: 'MonitoringConnectors', name: 'Monitoring & Testing', cover: 'far fa-wave-pulse', bio: 'Errors, uptime, logs, alerts and automated tests.', under: [['ConnectorGroups', 131]] },
    { handle: 'UtilityConnectors', name: 'Validation & Utilities', cover: 'far fa-toolbox', bio: 'Checking phone numbers, addresses and tax numbers, short links, QR codes and other small jobs.', under: [['ConnectorGroups', 132]] },
    { handle: 'EnergyConnectors', name: 'Energy, Climate & Devices', cover: 'far fa-leaf', bio: 'Power, emissions, trees and connected devices.', under: [['ConnectorGroups', 133]] },
    { handle: 'LanguageConnectors', name: 'Languages & Translation', cover: 'far fa-language', bio: 'Translating an app, a page or a phrase, and dictionaries.', under: [['ConnectorGroups', 134]] },
    { handle: 'TextTheAdministrators', name: 'Text the Administrators', cover: 'far fa-comment-dots', bio: 'A text to each {administrator} who keeps a phone number: who asked, for which {app}, and whether it is being built.', under: [['WhenAConnectorIsRequested', 2]] }
  ],
  /** @type {any[][]} */ links: [['WhatAChangeSetsOff', 'WhenAConnectorIsRequested', undefined, undefined, undefined, 7992000]],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [['IntentLimits', 'PinnedAppsInAMenu'], ['IntentLimits', 'NotificationsAtOnce']],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // Every file of the code says the number of its entity (apps/6287.code.js), and those the rules name have it in their names
    { intent: 'NameAnAppsFilesByItsNumber', by: '', was: 'Whenever a file is added for one app.', now: 'Whenever a file is added.' },
    { intent: 'NameAnAppsFilesByItsNumber', by: '', was: "A file that is one app's own is named by the number of the app's entity and lies with the other apps' files. A file that serves several apps, or none, has a name that says what it does.",
      now: "Every file belongs to one {entity} on {Mench}, and says which by its number. What is one {entity}'s own, {an app}'s, a list's, a command's, begins its name with that number and lies in `apps/`: `apps/43017.js` is of {Guesty}. What the whole site stands on keeps a name that says what it does, and its first line is the address of its {entity}: `// https://mench.com/@4341 Interactions`.\nSo a file leads to its {entity}, and {an entity} to its files: its text at `/@Handle.md` lists them, and so does the page of {an app}. `layout.test.js` takes no file that says nobody's number, and {a test case} asks every fifteen minutes that both sides still hold." },
    { intent: 'ReadTheCode', was: 'and every push runs all of its tests.', now: 'and every push runs all of its tests.\nEvery file says the number of the {entity} it belongs to: `apps/43017.js` is of {Guesty}, and that number opens it here. The page of {an app} in {Apps} lists the files that are its own.' },
    { intent: 'AddAnAppToMench', by: '', was: 'is best added to `saidapp.js`', now: 'is best added to `apps/7938657.js`' }, { intent: 'AddAnAppToMench', by: '', was: 'a line in `menucount.test.json`', now: 'a line in `apps/7950527.test.json`' },
    { intent: 'AddAnAppToMench', by: '', was: '`menucount.test.js` names a page', now: '`apps/7950527.test.js` names a page' }, { intent: 'AddAnAppToMench', by: '', was: '(`ROWS` in `menus.js` names each)', now: '(`ROWS` in `apps/7748583.js` names each)' },
    { intent: 'DrawInAColorOfMench', by: '', was: '`colors.test.js` fails', now: '`apps/7888518.test.js` fails' }, { intent: 'DrawInAColorOfMench', by: '', was: 'one of `colors.test.json`', now: 'one of `apps/7888518.test.json`' },
    { intent: 'LetWhatStandsWhereDecide', by: '', was: '(`bookings.js`)', now: '(`apps/3900264.bookings.js`)' }, { intent: 'LetWhatStandsWhereDecide', by: '', was: '(`keeps.js`)', now: '(`apps/5736774.keeps.js`)' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: '`menus.typed.test.js` fails', now: '`apps/7748583.typed.test.js` fails' }, { intent: 'MakeAMenuAListOfEntities', by: '', was: 'or none in `menus.js`', now: 'or none in `apps/7748583.js`' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: '`BORN_DOES` of `manage.js`', now: '`BORN_DOES` of `apps/31912.js`' },
    { intent: 'SayInBracesWhatMenchCallsAThing', by: '', was: '`TERMS` in `terms.js` says', now: '`TERMS` in `apps/7780728.js` says' }, { intent: 'SayInBracesWhatMenchCallsAThing', by: '', was: '`CALLED` (`terms.js`)', now: '`CALLED` (`apps/7780728.js`)' },
    { intent: 'SayInBracesWhatMenchCallsAThing', by: '', was: 'changes them together (`related.js`)', now: 'changes them together (`apps/31912.related.js`)' },
    { intent: 'SayWhatALinkIsAboutByAnEntity', by: '', was: 'read back together (`answers.js`', now: 'read back together (`apps/6016312.answers.js`' },
    { handle: 'WhenAConnectorIsRequested', was: 'Somebody asked for a connector that is not built yet.', now: 'Somebody connected {an app} that nobody had connected before.' },
    { handle: 'EmailTheAdministrators', was: 'An email to each administrator, with the task that waits for their choice.', now: 'An email to each {administrator}: who asked, for which {app}, and how it is being built.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
