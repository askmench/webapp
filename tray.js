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
    // the names in an intent with no @ before them, found while it is written (apps/44403.names.js): which kinds of entity are found so, what a member said no to, and the numbers of the rule
    { handle: 'FoundAsItIsTyped', name: 'Found as It Is Typed', cover: 'far fa-at', named: 'Entities', bio: 'The kinds of {entities} whose names are found in {an intent} while it is written, with no @ before them: companies, places, and whatever else has a name of its own. Place a kind here, and its names are offered. Take it away, and each of them has to be typed with an @. A link that says 2 counts the lists under it too.' },
    { handle: 'WordsThatStayWords', name: 'Words That Stay Words', cover: 'far fa-at', under: [['PrivateValues']], named: 'FoundAsItIsTyped', bio: 'The words you said no to when {Mench} offered {an entity} for them. It does not offer one for them again.' },
    { handle: 'NamesFoundInAnIntent', name: 'Names Found in {an Intent}', cover: 'far fa-at', under: [['IntentLimits', 70, '12']], bio: 'How many names with no @ are offered at once while {an intent} is written.' },
    { handle: 'ShareOfCapitalsInAName', name: 'Share of Capitals in a Name', cover: 'far fa-at', under: [['IntentLimits', 71, '60']], bio: 'A word that has a capital in the middle of a sentence so many times out of a hundred is a name, and not a word like any other.' },
    { handle: 'TimesAWordIsSeen', name: 'Times a Word Is Seen', cover: 'far fa-at', under: [['IntentLimits', 72, '4']], bio: 'How often a word has to stand in the middle of a sentence on {Mench} before how it is written there says anything of it.' },
    { handle: 'IntentsReadForWords', name: '{Intents} Read for Words', cover: 'far fa-at', under: [['IntentLimits', 73, '20000']], bio: 'How many of the newest {intents} are read, once a day, to know which words are names.' },
    { handle: 'FirstDayOff', name: 'First Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The first of the days somebody is off.' },
    { handle: 'LastDayOff', name: 'Last Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The last of the days somebody is off.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // what a guest wrote in an app of somebody else's, answered by Genie AI through the API (apps/7704294.js, guest)
    // an AI model of whoever allows it builds new apps for members who have connected none (apps/3895805.js, apps/3900164.builds.js)
    { handle: 'BuildAppsForOthers', name: 'Build New {Apps} for Others', cover: 'far fa-hand-holding-heart', under: [['AIFeatures', 4, '90']], bio: 'Somebody who has connected no {AI model} connects {an app} nobody had connected before. Yours finds out how it is asked, on your key, for a few dollars at the most. What they typed is never shown to it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },

    { handle: 'LinesOfAPartOfYourDay', name: 'Lines of a Part of Your Day', cover: 'far fa-list', under: [['LoopLimits', 43, '5']], bio: 'How many lines each part of the email of your day shows, before it leads to all of them.' },
    // an article that many write together (apps/44348.articles.js)
    { handle: 'WrittenTogether', name: 'Article', cover: 'far fa-feather', under: [['PostType', 41]], bio: 'An {intent} that references @WrittenTogether, and on the next line what it is about, is an article that many write: short {intents}, each with the page that says so, and each put right by itself. {Documents} shows it whole.' },
    { handle: 'WhereItSaysSo', name: 'Where It Says So', cover: 'far fa-link', under: [['WrittenTogether', 1]], bio: 'In a part of an article, with its address behind it: a page on the web that says the same. A part can name several.' },
    { handle: 'PartOfAnArticle', name: 'Part of an Article', cover: 'far fa-feather', under: [['WrittenTogether', 2]], bio: 'An {intent} that answers an article and references @PartOfAnArticle proposes one thing more for it to say. It waits for the yes of whoever may change the article.' },
    { handle: 'BeginAnArticle', name: 'Its Article', cover: 'far fa-feather', under: [[ID.ENTITY_DROPDOWN, 32]], bio: 'The article about this {entity}, which everybody who knows something of it can add to. Where there is none yet, it begins one.' },
    { handle: 'PartsOfAnArticle', name: 'Parts of an Article', cover: 'far fa-feather', under: [['IntentLimits', 92, '60']], bio: 'How many {intents} one article leads to at the most.' },
    { handle: 'PagesAPartNames', name: 'Pages a Part Names', cover: 'far fa-link', under: [['IntentLimits', 93, '5']], bio: 'How many pages on the web one part of an article can name as where it is from.' },
    // Every Side: a question people see differently, with the views on it side by side (apps/11716751.js)
    { handle: 'OneOfTheViews', name: 'One of the Views', cover: 'far fa-comment', under: [['EverySide', 1]], bio: 'An {intent} that answers a question with @EverySide and references @OneOfTheViews is a view on it, and stands beside the others.' },
    { handle: 'ViewsOnAQuestion', name: 'Views on a Question', cover: 'far fa-scale-balanced', under: [['IntentLimits', 89, '12']], bio: 'How many views can stand side by side on one question with @EverySide.' },
    { handle: 'PeopleShownOfAView', name: 'People Shown of a View', cover: 'far fa-scale-balanced', under: [['IntentLimits', 90, '6']], bio: 'How many of those who hold a view are shown beside it, those who say why first. The rest are counted.' },
    { handle: 'CharactersInWhyAViewIsHeld', name: 'Characters in Why a View Is Held', cover: 'far fa-scale-balanced', under: [['IntentLimits', 91, '400']], bio: 'How long the reason may be that somebody gives for the view they hold.' },
    // Link Map: who and what stands around an entity or an intent, and why (apps/11716750.js)
    { handle: 'MaySeeLinkMap', name: 'See what stands around something', cover: 'far fa-circle-nodes', under: [['OpenToEveryone', 90]], named: 'LinkMap', bio: 'Open Link Map on any {entity} or {intent}. It shows what the page of that {entity} or {intent} lists to whoever looks, and nothing else.' },
    { handle: 'ListsOfALinkMap', name: 'Lists of {a Link Map}', cover: 'far fa-circle-nodes', under: [['Menus']], bio: 'Which lists of the page of {an entity} or {an intent} stand around it in {Link Map}, in this order.' },
    { handle: 'PlacesOnALinkMap', name: 'Places on {a Link Map}', cover: 'far fa-circle-nodes', under: [['IntentLimits', 87, '24']], bio: 'How many {entities} and {intents} stand around the one in the middle of {Link Map}, some of every list.' },
    { handle: 'PlacesOfOneList', name: 'Places of One List on {a Link Map}', cover: 'far fa-circle-nodes', under: [['IntentLimits', 88, '28']], bio: 'How many stand around the one in the middle of {Link Map} where one list is shown by itself.' },
    // the kinds of things the skills of apps work on, beside what connections bring in (apps/3904406.ties.js)
    { handle: 'KindsOfThings', name: 'Kinds of Things', cover: 'far fa-shapes', under: [['WorksOn', 1]], bio: 'What {a skill} of an app can work on, beside the kinds of things {connections} bring in. A new kind placed here is looked for in every {skill} that was of none yet. One whose name stands in that of {a skill} is found with no {AI model}, so it is best called as apps call it, such as "Contacts and Customers".' },
    { handle: 'AppContacts', name: 'Contacts and Customers', cover: 'far fa-address-book', under: [['KindsOfThings', 1]], bio: 'The people an app keeps: contacts, customers, subscribers, followers, donors.' },
    { handle: 'AppEmployees', name: 'Employees and Candidates', cover: 'far fa-id-badge', under: [['KindsOfThings', 2]], bio: 'Who works somewhere, or wants to: employees, contractors, candidates, applicants.' },
    { handle: 'AppTeams', name: 'Teams and Departments', cover: 'far fa-people-group', under: [['KindsOfThings', 3]], bio: 'How people are grouped at an app: teams, departments, units, circles.' },
    { handle: 'AppRoles', name: 'Roles and Permissions', cover: 'far fa-user-lock', under: [['KindsOfThings', 4]], bio: 'Who may do what at an app: roles, permissions, invitations.' },
    { handle: 'AppKeys', name: 'API Keys and Tokens', cover: 'far fa-key', under: [['KindsOfThings', 5]], bio: 'What lets somebody or a program in: keys, tokens, secrets, logins, sessions.' },
    { handle: 'AppPreferences', name: 'Settings and Preferences', cover: 'far fa-sliders', under: [['KindsOfThings', 6]], bio: 'How an app is set up: settings, configurations, options, features that are on or off.' },
    { handle: 'AppAccounts', name: 'Accounts and Workspaces', cover: 'far fa-building-user', under: [['KindsOfThings', 7]], bio: 'The account at an app itself: accounts, workspaces, tenants, profiles, usage of a plan.' },
    { handle: 'AppProjects', name: 'Projects and Milestones', cover: 'far fa-diagram-project', under: [['KindsOfThings', 8]], bio: 'What an app plans work in: projects, milestones, phases, sprints.' },
    { handle: 'AppToDos', name: 'Tasks and Checklists', cover: 'far fa-list-check', under: [['KindsOfThings', 9]], bio: 'What is to be done at an app: tasks, issues, checklists and what depends on them.' },
    { handle: 'AppComments', name: 'Comments and Remarks', cover: 'far fa-comment', under: [['KindsOfThings', 10]], bio: 'What is said about something else at an app: comments, remarks, reactions, mentions.' },
    { handle: 'AppMessages', name: 'Messages and Chats', cover: 'far fa-messages', under: [['KindsOfThings', 11]], bio: 'What people or bots write to one another at an app: messages, chats, threads, conversations.' },
    { handle: 'AppChannels', name: 'Channels and Groups', cover: 'far fa-hashtag', under: [['KindsOfThings', 12]], bio: 'Where many talk or listen at an app: channels, groups, rooms, communities, streams.' },
    { handle: 'AppNotifications', name: 'Notifications and Alerts', cover: 'far fa-bell', under: [['KindsOfThings', 13]], bio: 'What an app tells somebody by itself: notifications, alerts, reminders.' },
    { handle: 'AppThreats', name: 'Threats and Vulnerabilities', cover: 'far fa-shield-halved', under: [['KindsOfThings', 14]], bio: 'What endangers a system: threats, vulnerabilities, detections, quarantines.' },
    { handle: 'AppLogs', name: 'Logs and History', cover: 'far fa-clock-rotate-left', under: [['KindsOfThings', 15]], bio: 'What happened at an app, as it wrote it down: logs, activities, audits, versions, events of a system.' },
    { handle: 'AppReports', name: 'Reports and Statistics', cover: 'far fa-chart-column', under: [['KindsOfThings', 16]], bio: 'What an app counts and sums up: reports, analytics, metrics, dashboards, rankings.' },
    { handle: 'AppTemplates', name: 'Templates and Themes', cover: 'far fa-swatchbook', under: [['KindsOfThings', 17]], bio: 'What others are made from at an app: templates, themes, layouts, components, styles.' },
    { handle: 'AppMedia', name: 'Images and Videos', cover: 'far fa-photo-film', under: [['KindsOfThings', 18]], bio: 'Pictures, videos and sound at an app: images, clips, recordings, voices, transcripts.' },
    { handle: 'AppArticles', name: 'Articles and Stories', cover: 'far fa-newspaper', under: [['KindsOfThings', 19]], bio: 'What is published for many to read: articles, blogs, stories, news, help pages.' },
    { handle: 'AppTags', name: 'Tags and Categories', cover: 'far fa-tags', under: [['KindsOfThings', 20]], bio: 'What things are sorted by at an app: tags, labels, categories, topics, types.' },
    { handle: 'AppFields', name: 'Fields and Attributes', cover: 'far fa-input-text', under: [['KindsOfThings', 21]], bio: 'What an app says of each thing: fields, attributes, properties, variables, values.' },
    { handle: 'AppTables', name: 'Tables and Records', cover: 'far fa-table', under: [['KindsOfThings', 22]], bio: 'Data as an app stores it: databases, tables, rows, records, collections, datasets, queries.' },
    { handle: 'AppWebhooks', name: 'Webhooks and Triggers', cover: 'far fa-bolt', under: [['KindsOfThings', 23]], bio: 'What sets something off at an app: webhooks, triggers, callbacks, subscriptions to what happens.' },
    { handle: 'AppWorkflows', name: 'Workflows and Automations', cover: 'far fa-gears', under: [['KindsOfThings', 24]], bio: 'What an app does by itself: workflows, automations, pipelines, scripts, executions.' },
    { handle: 'AppConnections', name: 'Connections and Integrations', cover: 'far fa-plug', under: [['KindsOfThings', 25]], bio: 'What an app is tied to: connections, integrations, plugins, extensions, where data comes from and goes to.' },
    { handle: 'AppMachines', name: 'Servers and Networks', cover: 'far fa-server', under: [['KindsOfThings', 26]], bio: 'What programs run on: servers, machines, containers, clusters, networks, storage, backups.' },
    { handle: 'AppDomains', name: 'Domains and DNS', cover: 'far fa-globe', under: [['KindsOfThings', 27]], bio: 'Addresses on the web and what stands behind them: domains, zones, certificates, mailboxes of a domain.' },
    { handle: 'AppReleases', name: 'Releases and Deployments', cover: 'far fa-rocket', under: [['KindsOfThings', 28]], bio: 'How a program goes out: releases, builds, deployments, environments.' },
    { handle: 'AppModels', name: 'AI Models and Prompts', cover: 'far fa-microchip-ai', under: [['KindsOfThings', 29]], bio: 'What answers, draws or learns: AI models, prompts, assistants, embeddings, knowledge bases.' },
    { handle: 'AppLocations', name: 'Locations and Addresses', cover: 'far fa-location-dot', under: [['KindsOfThings', 30]], bio: 'Where something is: locations, addresses, regions, maps, routes, distances.' },
    { handle: 'AppWeather', name: 'Weather and Forecasts', cover: 'far fa-cloud-sun', under: [['KindsOfThings', 31]], bio: 'The weather, now, before and to come.' },
    { handle: 'AppPrices', name: 'Prices and Rates', cover: 'far fa-money-bill-trend-up', under: [['KindsOfThings', 32]], bio: 'What something costs or is worth: prices, rates, currencies, market quotes.' },
    { handle: 'AppInvestments', name: 'Investments and Trades', cover: 'far fa-chart-candlestick', under: [['KindsOfThings', 33]], bio: 'What is owned and traded: shares, coins, portfolios, positions, trades, wallets.' },
    { handle: 'AppExpenses', name: 'Expenses and Budgets', cover: 'far fa-receipt', under: [['KindsOfThings', 34]], bio: 'What is spent, and how it is booked: expenses, budgets, taxes, journal entries, ledgers of a company.' },
    { handle: 'AppPlans', name: 'Subscriptions and Plans', cover: 'far fa-rotate', under: [['KindsOfThings', 35]], bio: 'What is paid for again and again: subscriptions, plans, memberships, trials.' },
    { handle: 'AppDiscounts', name: 'Discounts and Coupons', cover: 'far fa-badge-percent', under: [['KindsOfThings', 36]], bio: 'What makes something cheaper: discounts, coupons, gift cards, points, rewards.' },
    { handle: 'AppInventory', name: 'Inventory and Warehouses', cover: 'far fa-warehouse', under: [['KindsOfThings', 37]], bio: 'What is in stock and where: inventory, stock levels, warehouses, suppliers, purchases.' },
    { handle: 'AppShipments', name: 'Shipments and Deliveries', cover: 'far fa-truck-fast', under: [['KindsOfThings', 38]], bio: 'What is on its way: shipments, deliveries, parcels, carriers.' },
    { handle: 'AppVehicles', name: 'Vehicles and Trips', cover: 'far fa-car-side', under: [['KindsOfThings', 39]], bio: 'What drives or flies, and where to: vehicles, drivers, trips, rides, flights.' },
    { handle: 'AppContracts', name: 'Contracts and Signatures', cover: 'far fa-file-signature', under: [['KindsOfThings', 40]], bio: 'What is agreed and signed: contracts, agreements, signatures, envelopes, proposals.' },
    { handle: 'AppCourses', name: 'Courses and Students', cover: 'far fa-graduation-cap', under: [['KindsOfThings', 41]], bio: 'What is taught and to whom: courses, lessons, students, grades, certificates of a school.' },
    { handle: 'AppPatients', name: 'Patients and Treatments', cover: 'far fa-stethoscope', under: [['KindsOfThings', 42]], bio: 'What a clinic or a health app keeps: patients, treatments, prescriptions, measurements of a body.' },
    { handle: 'AppHours', name: 'Time Entries and Timesheets', cover: 'far fa-stopwatch', under: [['KindsOfThings', 43]], bio: 'Time that was worked or taken off: time entries, timesheets, absences, attendance.' },
    { handle: 'AppSchedules', name: 'Schedules and Shifts', cover: 'far fa-calendar-week', under: [['KindsOfThings', 44]], bio: 'When something takes place again or somebody is free: schedules, shifts, availability, on-call.' },
    { handle: 'AppAudiences', name: 'Audiences and Segments', cover: 'far fa-users-viewfinder', under: [['KindsOfThings', 45]], bio: 'Whom something is sent or shown to: audiences, segments, mailing lists, cohorts.' },
    { handle: 'AppAds', name: 'Ads and Keywords', cover: 'far fa-rectangle-ad', under: [['KindsOfThings', 46]], bio: 'What is advertised and how it is found: ads, ad groups, keywords, bids, search rankings.' },
    { handle: 'AppLinks', name: 'Links and Bookmarks', cover: 'far fa-link', under: [['KindsOfThings', 47]], bio: 'What leads somewhere: links, short links, bookmarks, redirects, QR codes.' },
    { handle: 'AppSearches', name: 'Search Results', cover: 'far fa-magnifying-glass', under: [['KindsOfThings', 48]], bio: 'What is found on the web or in an app by looking for words.' },
    { handle: 'AppGames', name: 'Games and Players', cover: 'far fa-gamepad', under: [['KindsOfThings', 49]], bio: 'Games and sports: games, matches, players, teams of a league, scores.' },
    { handle: 'AppSongs', name: 'Songs and Playlists', cover: 'far fa-music', under: [['KindsOfThings', 50]], bio: 'Music: songs, albums, artists, playlists, podcasts.' },
    { handle: 'AppBooks', name: 'Books and Papers', cover: 'far fa-book', under: [['KindsOfThings', 51]], bio: 'What is read and cited: books, papers, studies, citations, laws.' },
    { handle: 'AppMeals', name: 'Meals and Recipes', cover: 'far fa-utensils', under: [['KindsOfThings', 52]], bio: 'What is eaten: meals, recipes, menus, ingredients, nutrition.' },
    { handle: 'AppTranslations', name: 'Translations and Languages', cover: 'far fa-language', under: [['KindsOfThings', 53]], bio: 'Words in several languages: translations, languages, locales, glossaries.' },
    { handle: 'AppGoals', name: 'Goals and Targets', cover: 'far fa-bullseye-arrow', under: [['KindsOfThings', 54]], bio: 'What somebody wants to reach at an app: goals, targets, key results, habits.' },
    { handle: 'AppAssets', name: 'Assets and Equipment', cover: 'far fa-toolbox', under: [['KindsOfThings', 55]], bio: 'What somebody owns and looks after: assets, equipment, parts, maintenance.' },
    { handle: 'AppRules', name: 'Rules and Policies', cover: 'far fa-scale-balanced', under: [['KindsOfThings', 56]], bio: 'What has to hold at an app: rules, policies, conditions.' },
    { handle: 'AppJobs', name: 'Jobs and Applications', cover: 'far fa-briefcase', under: [['KindsOfThings', 57]], bio: 'Work that is offered and who applied: job openings, applications, interviews, hiring stages.' }
  ],
  /** @type {any[][]} */ links: [
    // whose names are found as they are typed (apps/44403.names.js).
    ['FoundAsItIsTyped', 'Companies', 1], ['FoundAsItIsTyped', 'ForProfitIncorporation', 2], ['FoundAsItIsTyped', 'NonProfitOrganization', 3], ['FoundAsItIsTyped', 'ConnectorGroups', 4, '2'], ['FoundAsItIsTyped', 'Countries', 5], ['FoundAsItIsTyped', 'Provinces', 6],
    ['FoundAsItIsTyped', 'Cities', 7], ['FoundAsItIsTyped', 'Landmarks', 8], ['FoundAsItIsTyped', 'NaturalPlaces', 9], ['FoundAsItIsTyped', 'Place', 10], ['FoundAsItIsTyped', 'Thing', 11], ['FoundAsItIsTyped', 'RankedThings', 12], ['FoundAsItIsTyped', 'Universities', 13],
    ['FoundAsItIsTyped', 'Airlines', 14], ['FoundAsItIsTyped', 'Airports', 15], ['FoundAsItIsTyped', 'NewsOutlets', 16], ['FoundAsItIsTyped', 'PublicServices', 17], ['FoundAsItIsTyped', 'SportsTeams', 18], ['FoundAsItIsTyped', 'SportsLeagues', 19], ['FoundAsItIsTyped', 'Musicians', 20],
    ['FoundAsItIsTyped', 'KnownPeople', 21], ['FoundAsItIsTyped', 'Devices', 22], ['FoundAsItIsTyped', 'Vehicles', 23], ['FoundAsItIsTyped', 'Technologies', 24], ['FoundAsItIsTyped', 'Games', 25], ['FoundAsItIsTyped', 'Holidays', 26],
    // Link Map is an app, opened on an entity or an intent, and an entry of both their menus; Every Side is offered where a new intent is written
    ['apps', 'LinkMap'], ['AppsOfMench', 'LinkMap', 10], ['AppsWithoutANumber', 'LinkMap', 40], ['AppsThatOpenOnAnEntity', 'LinkMap', 20], ['AppsThatOpenOnAnIntent', 'LinkMap', 20], [ID.ENTITY_DROPDOWN, 'LinkMap', 31], [ID.INTENT_DROPDOWN, 'LinkMap', 13], ['PostType', 'EverySide', 40],
    // what stands around the middle of Link Map, in this order (apps/11716750.js)
    ['ListsOfALinkMap', 'Followings', 1], ['ListsOfALinkMap', 'Followers', 2], ['ListsOfALinkMap', 'Mentions', 3], ['ListsOfALinkMap', 'PreviousIntents', 4], ['ListsOfALinkMap', 'NextIntents', 5], ['ListsOfALinkMap', 'posts', 6], ['ListsOfALinkMap', 'users', 7],
    // the first and the last day off are days, as every field of a day is (apps/11662710.js)
    [ID.DATA_DATE, 'FirstDayOff'], [ID.DATA_DATE, 'LastDayOff'],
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
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { HomeCodeAsksGenie: 'the owner reads what the privacy policy is to say of a question asked by the code of a home first (apps/11542291.md)', },
  /** @type {any[]} */ changes: [
    { handle: 'TasksTabs', was: 'and the same {tasks} on {a calendar}.', now: 'the same {tasks} on {a calendar}, and how much everybody has to do.' },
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
    // what these three are for, under the apps (apps/11716750.js, apps/11716751.js, apps/44348.articles.js)
    { key: 'SeeWhatStandsAroundAnything', title: 'See what stands around anything, and why', refs: ['LinkMap'], after: 'WriteReadAndFindWhatMatters',
      words: ['{Link Map} lays one {entity} or {intent} in the middle, and around it who and what is linked to it.',
        '',
        '- Open it from the three dots of any {entity} or {intent}. Opened with nothing chosen, it begins with you.',
        '- Each list of its page has a color of its own: what it stands under, what stands under it, the {intents} that reference it, what comes before it and after. Under a name stands why it is there, as the link says it.',
        '- Press one, and it stands in the middle. Where you came from stands above the map, and the way back leads there.',
        '- Dotted lines join those around it that are linked to one another. Point at one, and its own lines stand out.',
        '- Press a list to see that one alone. Below the map all of it stands once more in words, each with the way to its page.',
        '- It shows what the page of that {entity} or {intent} shows you, and nothing else.'].join('\n') },
    { key: 'SeeEverySideOfAQuestion', title: 'See every side of a question', refs: ['EverySide'], after: 'WriteReadAndFindWhatMatters',
      words: ['Where people see a thing differently, reference @@EverySide in the question. The views on it then stand side by side.',
        '',
        '- Each view says what it is, what speaks for it, and who holds it and why.',
        '- Whoever may read the question adds a view, or says which one they hold, with a reason or without. You hold one view on a question at a time, and can change it or let go of it.',
        '- Who holds which view, and why, is there for everybody who may read the question. It says so before you press.',
        '- {Mench} says of no view that it is right. The one most people hold stands first.',
        '- A view is {an intent} like any other: it is answered, saved and shared as one.'].join('\n') },
    { key: 'WriteAnArticleTogether', title: 'Write an article together, part by part', refs: ['WrittenTogether'], after: 'WriteReadAndFindWhatMatters',
      words: ['An article is about a city, a law, a company or anything else, and everybody who knows something of it can add to it.',
        '',
        '- Choose Its Article in the three dots of {an entity}. It opens the article there is, or begins one. None is begun about a person.',
        '- An article is made of short {intents}. Each says one thing, names the pages on the web that say so, and shows who wrote it. One that names none says that too, so somebody can find it.',
        '- Where a part is wrong, press Put it right and write how it should read. Whoever keeps the article says yes or no. What you wrote yourself you change at once.',
        '- At its end you propose one thing more for it to say. With a yes it stands in the article, with your name.',
        '- The page of the {entity} leads to its article, and {an AI model} that is asked about that {entity} reads it there.',
        '- {Documents} shows it whole, with the tree of its parts beside it.'].join('\n') },
    { key: 'BeginTheTasksOfAgents', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Begin the {tasks} that {agents} were given', words: '{A task} that was given to {an agent} is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of.\n\n@@Loops 600\n@@JobTasksOfAgents\n@@tasks' },
  ]
};
