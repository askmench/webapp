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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on, so that whoever renames the one is shown the other
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
     moved     [the entity it stands under, the entity, the place it had, its place from now on]: one that stands at another place in a list Mench holds. Only where it stands at the one it had still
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
    // Leads: the agents that find them, whom they found, and the three pages that bring them in with no account (apps/5699101.found.js, apps/5699101.pages.js)
    { handle: 'LeadAgents', name: 'Finding {leads}', cover: 'far fa-bullseye', under: [['AgentGroups', 14], ['Leads', 1], ['AppsForHospitality', 220]], named: 'Leads', bio: 'People to work with, homes to look after and {guests} who book direct. These {agents} stand in {Leads} too, in this order: the link of each says which kind of {lead} it looks for. One that says none looks after the {leads} there are.' },
    { handle: 'LeadsFound', name: 'Leads that were found', cover: 'far fa-magnifying-glass', under: [['Leads', 2], ['PrivateValues', 204]], named: 'Leads', bio: 'Whom an answer of {an AI model} found, until whoever asked brings them in or leaves them out. {A private value}, for that {member} alone.' },
    { handle: 'GuestSaidYes', name: 'Guests who said yes to offers', cover: 'far fa-circle-check', under: [['Leads', 3]], named: 'Guests', bio: 'Whoever told a {space} themselves that it may write to them, with the words they said yes to. Nobody else puts a {guest} here.' },
    { handle: 'GuestSaidStop', name: 'Guests who want no offers', cover: 'far fa-circle-stop', under: [['Leads', 4]], named: 'Guests', bio: 'Whoever asked a {space} to write to them no more. It holds until they say yes again themselves.' },
    { handle: 'AskedHowOften', name: 'How often an agent is asked', cover: 'far fa-clock-rotate-left', under: [['PeopleMenus', 10]], bio: 'Once, or again and again as {a loop} does.' },
    { handle: 'AskedOnce', name: 'Once', cover: 'far fa-1', under: [['AskedHowOften', 1]], bio: 'It answers now.' },
    { handle: 'AskedEveryDay', name: 'Every morning', cover: 'far fa-sun', under: [['AskedHowOften', 2]], bio: 'It answers now, and every morning from tomorrow on, until its {loop} is paused.' },
    { handle: 'AskedEveryWeek', name: 'Every Monday', cover: 'far fa-calendar-week', under: [['AskedHowOften', 3]], bio: 'It answers now, and every Monday morning, until its {loop} is paused.' },
    { handle: 'LeadPages', name: 'Pages that bring leads', cover: 'far fa-window-maximize', under: [['PeopleMenus', 11]], named: 'Leads', bio: 'The pages a {space} may have for whoever has no account, in this order. Whoever runs the {space} turns them on in {Leads}.' },
    { handle: 'Join', name: 'Join Our Team', cover: 'far fa-user-plus', under: [['AppsProperties'], ['LeadPages', 1], ['AppsWithoutANumber'], ['AppsThatOpenOnAnEntity', 0, '@@Workspaces']], bio: 'Whoever would like to work with you says who they are, where, and which days they can work. They need no account, and stand in your {leads} at once.' },
    { handle: 'Earn', name: 'What Would My Home Earn?', cover: 'far fa-house-circle-check', under: [['AppsProperties'], ['LeadPages', 2], ['AppsWithoutANumber'], ['AppsThatOpenOnAnEntity', 0, '@@Workspaces']], bio: 'Whoever has a home sees what homes like it earned with you in the last year, and leaves a way to reach them. They need no account, and stand in your {leads} at once.' },
    { handle: 'GuestList', name: 'Direct Guest List', cover: 'far fa-envelope-open-text', under: [['AppsProperties'], ['LeadPages', 3], ['AppsWithoutANumber'], ['AppsThatOpenOnAnEntity', 0, '@@Workspaces']], bio: '{Guests} say yes to your offers, so that you may write to them and they book direct. Each yes is kept with its day and its words, and the same page takes it back. They need no account.' },
    { handle: 'MaySeeLeadPage', name: 'Open the pages that bring {leads}', cover: 'far fa-eye', under: [['OpenToEveryone', 25]], named: 'LeadPages', bio: 'They need no account. Which of them are open is said by whoever runs the {space} they are of.' },
    { handle: 'MayDoLeadPage', name: 'Send a page that brings {leads}', cover: 'far fa-pen', under: [['OpenToEveryone', 26]], named: 'LeadPages', bio: 'It needs no account, and what is sent is read by the {space} the page is of.' },
    { handle: 'EmailsYouGetLeads', name: 'Leads', cover: 'far fa-bullseye', under: [['EmailsYouGet', 10]], named: 'Leads', bio: 'Somebody sent a page of a {space} you answer for: they would like to work with it, have a home or want to stay.' },
    { handle: 'WhenALeadComesIn', name: 'A Lead Comes In', cover: 'far fa-bullseye', under: [['WhatAChangeSetsOff', 18]], named: 'Leads', bio: 'Somebody with no account sent a page of a {space}. Done for each of those who answer for it.' },
    { handle: 'EmailTheLead', name: 'Email Who Answers for the {Space}', cover: 'far fa-envelope', under: [['WhenALeadComesIn', 2]], bio: 'Says who sent a page and what they want, with the way to their {lead}. How they are reached stands in no email.' },
    { handle: 'LeadsOfAnAnswer', name: 'Leads of an Answer', cover: 'far fa-hashtag', under: [['HospitalityLimits', 125, '20']], named: 'Leads', bio: 'How many {leads} one answer of {an AI model} may hand over.' },
    { handle: 'HomesAnEstimateRestsOn', name: 'Homes an Estimate Rests on', cover: 'far fa-hashtag', under: [['HospitalityLimits', 126, '3']], bio: 'How many homes of one city and size there have to be before what they earned is said of another. With fewer, a stranger could work out what one of them earned.' },
    { handle: 'NightsAnEstimateRestsOn', name: 'Nights an Estimate Rests on', cover: 'far fa-hashtag', under: [['HospitalityLimits', 127, '60']], bio: 'How many nights ago the first stay in a home has to have begun before what it earned counts for an estimate.' },
    { handle: 'SentFromOneAddressAnHour', name: 'Pages Sent From One Address an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 128, '6']], bio: 'How often somebody with no account may send the pages of a {space} in an hour, by the address on the internet they come from.' },
    { handle: 'SentThroughOnePageAnHour', name: 'Sent Through the Pages of One {Space} an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 129, '60']], bio: 'How many people may send the pages of one {space} in an hour, all together.' },
    { handle: 'EstimatesAnHour', name: 'Estimates an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 130, '40']], bio: 'How often somebody with no account may ask what a home would earn in an hour, by the address on the internet they come from.' },
    { handle: 'CharactersInALetter', name: 'Characters in a Letter', cover: 'far fa-hashtag', under: [['HospitalityLimits', 131, '3000']], bio: 'How long the words of a letter on paper may be, so that it stays on one sheet.' },
    { handle: 'RentCast', name: 'RentCast', cover: 'far fa-house-signal', under: [['RevenueConnectors', 23], ['AppsForHospitality', 47]], bio: 'Homes for rent across the United States: what each asks, and for how long it has been offered. Useful for finding homes whose owner may need you, and for saying what a home would rent for by the month. Nothing is sent to it.' },
    { handle: 'Vintory', name: 'Vintory', cover: 'far fa-house-user', under: [['SalesConnectors', 93], ['AppsForHospitality', 48]], bio: 'Lists of owners of vacation homes, with letters and emails to them, for whoever manages homes. Useful for winning new ones. It has no open API: download your list there, and bring it into {Leads} with Import.' },
    { handle: 'CleanerScout', name: 'Cleaner Scout', cover: 'far fa-binoculars', under: [['LeadAgents', 1, '@@TeamUsers']], bio: 'Finds people and small companies who clean short-term rentals near your homes.' },
    { handle: 'TrialCleaningPlanner', name: 'Trial Cleaning Planner', cover: 'far fa-broom', under: [['LeadAgents', 4, '@@TeamUsers']], bio: 'Plans a paid first cleaning, and sums up how it went.' },
    { handle: 'RentalListingWatcher', name: 'Rental Listing Watcher', cover: 'far fa-eye', under: [['LeadAgents', 5, '@@HomeOwners']], bio: 'Reads the alerts of the rental sites, and picks the homes worth a call.' },
    { handle: 'OwnerResearcher', name: 'Owner Researcher', cover: 'far fa-magnifying-glass-chart', under: [['LeadAgents', 6, '@@HomeOwners']], bio: 'Finds the company behind a home, and how it asks to be contacted.' },
    { handle: 'WebsiteConcierge', name: 'Website Concierge', cover: 'far fa-bell-concierge', under: [['LeadAgents', 9, '@@Guests']], bio: 'Helps a visitor of your booking site choose a home. It writes each answer for you to send.' },
    { handle: 'EventAndGroupFinder', name: 'Event and Group Finder', cover: 'far fa-calendar-star', under: [['LeadAgents', 11, '@@Guests']], bio: 'Finds events that bring groups to your cities, and who organizes them.' },
    { handle: 'CompanyStayFinder', name: 'Company Stay Finder', cover: 'far fa-briefcase', under: [['LeadAgents', 12, '@@Guests']], bio: 'Finds companies that need homes for a month or longer.' },
    // Goals (apps/9884069.js): what is said of a goal, how it keeps up with its time, and who may
    { handle: 'KeyResults', name: 'Key Results', cover: 'far fa-flag-checkered', under: [['Goals', 1], ['OnlyThisTeam', 20]], bio: 'What has to be reached for {a goal}: {an intent} the {goal} leads to, with the number it begins at, the one it is to reach and what they count, such as 70 → 85 %. One number alone is the one to reach.' },
    { handle: 'WhereAResultStands', name: 'Where a key result stands', cover: 'far fa-gauge', under: [['Goals', 2]], bio: 'Each number somebody said of a key result, with who said it and when. The newest says how far it is.' },
    { handle: 'GoalsMenus', name: 'Goals', cover: 'far fa-bullseye-arrow', under: [['Menus', 44]], named: 'Goals', bio: 'What can be chosen in {Goals}.' },
    { handle: 'GoalPaces', name: 'How {a goal} keeps up', cover: 'far fa-gauge-high', under: [['GoalsMenus', 1]], named: 'Goals', bio: 'How far {a goal} is, beside how much of its time is gone.' },
    { handle: 'GoalOnTrack', name: 'On track', cover: 'far fa-circle-check', under: [['GoalPaces', 1]], bio: 'As far as its time, or further.' },
    { handle: 'GoalBehind', name: 'Behind', cover: 'far fa-hourglass-half', under: [['GoalPaces', 2]], bio: 'Further back than the time that is gone.' },
    { handle: 'GoalLate', name: 'Late', cover: 'far fa-calendar-xmark', under: [['GoalPaces', 3]], bio: 'Its day is over, and it is not reached.' },
    { handle: 'GoalReached', name: 'Reached', cover: 'far fa-trophy', under: [['GoalPaces', 4]], bio: 'Every key result is there, or somebody finished it.' },
    { handle: 'GoalWithoutADay', name: 'No day', cover: 'far fa-infinity', under: [['GoalPaces', 5]], bio: 'It does not say by when.' },
    { handle: 'KeyResultsOfAGoal', name: 'Key Results of {a Goal}', cover: 'far fa-hashtag', under: [['IntentLimits', 70, '10']], named: 'Goals', bio: 'How many key results {a goal} may have.' },
    { handle: 'PointsBehindAGoalMayBe', name: 'Points {a Goal} May Be Behind', cover: 'far fa-hashtag', under: [['IntentLimits', 71, '10']], named: 'Goals', bio: 'By how many points of 100 {a goal} may be further back than its time before it is called behind.' },
    { handle: 'GoalChangesAnHour', name: 'Changes of {Goals} an Hour', cover: 'far fa-hashtag', under: [['IntentLimits', 72, '300']], named: 'Goals', bio: 'How often {a member} may add to {goals}, or say where one stands, in an hour.' },
    { handle: 'CountGoalsBehind', name: '{Goals} that are behind, or past their day', cover: 'far fa-hashtag', under: [['NumbersThatWait', 7]], named: 'Goals', bio: 'Of the {spaces} you are in, and your own.' },
    { handle: 'MaySeeGoals', name: 'Open {Goals}', cover: 'far fa-eye', under: [['OpenToMembers', 59]], named: 'Goals', bio: 'Those of the {spaces} they are in, and their own.' },
    { handle: 'MayDoGoals', name: 'Write {goals}, and say where they stand', cover: 'far fa-pen', under: [['OpenToPeople', 12]], named: 'Goals', bio: '{A goal} in {a space} they are in, or one of their own; and the numbers of those they have, wrote, or whose {space} they run.' },
    // Business Model (apps/9884071.js): the blocks of the canvas, how they stand on it, and who may
    { handle: 'BusinessModelMenus', name: 'Business Model', cover: 'far fa-chart-tree-map', under: [['Menus', 45]], named: 'BusinessModel', bio: 'What can be chosen in {Business Model}, and its blocks.' },
    { handle: 'BusinessModelBlocks', name: 'Blocks of a business model', cover: 'far fa-chart-tree-map', under: [['BusinessModelMenus', 1]], named: 'BusinessModel', bio: 'The nine parts a business model is told in, in this order. Each holds {intents} of {a space}.' },
    { handle: 'KeyPartners', name: 'Key Partners', cover: 'far fa-handshake', under: [['BusinessModelBlocks', 1]], bio: 'Who do you work with, and could not do it without?' },
    { handle: 'KeyActivities', name: 'Key Activities', cover: 'far fa-list-check', under: [['BusinessModelBlocks', 2]], bio: 'What do you have to do, day after day, and do well?' },
    { handle: 'KeyResources', name: 'Key Resources', cover: 'far fa-boxes-stacked', under: [['BusinessModelBlocks', 3]], bio: 'What do you need to have for it: people, places, tools, money, a name?' },
    { handle: 'ValuePropositions', name: 'Value Propositions', cover: 'far fa-gift', under: [['BusinessModelBlocks', 4]], bio: 'What do you do for your customers, and why do they choose you?' },
    { handle: 'CustomerRelationships', name: 'Customer Relationships', cover: 'far fa-heart', under: [['BusinessModelBlocks', 5]], bio: 'How do you win customers, keep them and look after them?' },
    { handle: 'BusinessChannels', name: 'Channels', cover: 'far fa-truck', under: [['BusinessModelBlocks', 6]], bio: 'How do customers find you, buy from you and get what they bought?' },
    { handle: 'CustomerSegments', name: 'Customer Segments', cover: 'far fa-users', under: [['BusinessModelBlocks', 7]], bio: 'Whom do you serve? Which of them matter the most?' },
    { handle: 'CostStructure', name: 'Cost Structure', cover: 'far fa-tags', under: [['BusinessModelBlocks', 8]], bio: 'What does it cost to run? What costs the most?' },
    { handle: 'RevenueStreams', name: 'Revenue Streams', cover: 'far fa-sack-dollar', under: [['BusinessModelBlocks', 9]], bio: 'What do customers pay for, how, and how much of it comes in?' },
    { handle: 'CanvasLayouts', name: 'Layout', cover: 'far fa-chart-tree-map', under: [['BusinessModelMenus', 2]], bio: 'How the blocks of a business model stand on a wide screen.' },
    { handle: 'CanvasAsACanvas', name: 'Canvas', cover: 'far fa-chart-tree-map', under: [['CanvasLayouts', 1]], bio: 'What you offer in the middle, what it takes on its left, your customers on its right, and the money under it.' },
    { handle: 'CanvasAsColumns', name: 'Columns', cover: 'far fa-table-columns', under: [['CanvasLayouts', 2]], bio: 'The nine blocks side by side, a column each.' },
    { handle: 'CanvasActions', name: 'What can be done with {an intent} on a canvas', cover: 'far fa-ellipsis', under: [['BusinessModelMenus', 3]], bio: 'Under the three dots of {an intent} in a block, beside the blocks it can be put in.' },
    { handle: 'CanvasHigher', name: 'Higher', cover: 'far fa-arrow-up', under: [['CanvasActions', 1]], bio: 'One place up in its block.' },
    { handle: 'CanvasLower', name: 'Lower', cover: 'far fa-arrow-down', under: [['CanvasActions', 2]], bio: 'One place down in its block.' },
    { handle: 'CanvasChangeWords', name: 'Change its words', cover: 'far fa-pen', under: [['CanvasActions', 3]], bio: 'Opens the window it was written in. It changes on every canvas it stands on.' },
    { handle: 'CanvasTakeOff', name: 'Take it off the canvas', cover: 'far fa-xmark', under: [['CanvasActions', 4]], bio: 'Off this canvas alone. One that was written here, and stands on no other, is archived.' },
    { handle: 'CanvasLayoutKept', name: 'My layout of a business model', cover: 'far fa-table-columns', named: 'BusinessModel', under: [['PrivateValues']], bio: 'How the blocks of a business model stand for you, so that it is the same on every device.' },
    { handle: 'IntentsInABlock', name: '{Intents} in a Block', cover: 'far fa-hashtag', under: [['IntentLimits', 73, '60']], bio: 'How many {intents} one block of a business model may hold.' },
    { handle: 'CanvasChangesAnHour', name: 'Changes of a Business Model an Hour', cover: 'far fa-hashtag', under: [['IntentLimits', 74, '300']], bio: 'How often {a member} may change the business models of their {spaces} in an hour.' },
    { handle: 'MaySeeBusinessModel', name: 'Open {Business Model}', cover: 'far fa-eye', under: [['OpenToMembers', 60]], named: 'BusinessModel', bio: 'The business model of each {space} they are in.' },
    { handle: 'MayDoBusinessModel', name: 'Fill in {Business Model}', cover: 'far fa-pen', under: [['OpenToPeople', 13]], named: 'BusinessModel', bio: 'Of the {spaces} they run: what stands in its blocks, in which place, and what is brought in from another {space}.' },
    // what everybody names, and what is said of it for everybody to read (apps/5736774.facts.js)
    { handle: 'Encyclopedia', name: 'Encyclopedia', cover: 'far fa-book-atlas', bio: 'What people everywhere name: the places of the world, its languages, and whatever else everybody knows, each once, so it is there to be referenced. Each kind is a list of its own, the best known first: the number of each is a million divided by how many Wikipedias write of it.' },
    { handle: 'Facts', name: 'Facts', cover: 'far fa-list-check', under: [['Encyclopedia', 99]], bio: 'What is said of {an entity} for everybody to read, in this order: how many people live there, how large it is, when it began. What a link here says is what the numbers of that fact count.' },
    { handle: 'RankOfWhatEverybodyKnows', name: 'Rank of What Everybody Knows', cover: 'far fa-hashtag', under: [['IntentLimits', 24, '10000']], bio: 'While {a member} types a reference, what everybody knows comes ahead of whoever is on {Mench}: the {entities} whose number on a list of the Encyclopedia is this or less, those a hundred Wikipedias or more write of. The rest come after.' },
    // a task nobody has, told to whoever could take it (apps/3897375.free.js)
    { handle: 'WhenSomebodyStepsOffATask', name: 'Somebody Steps Off {a Task}', cover: 'far fa-person-walking-arrow-right', under: [['WhatAChangeSetsOff', 20]], bio: 'Somebody took themselves off {a task} they had.' },
    { handle: 'TellWhoCouldTakeIt', name: 'Tell Whoever Could Take It', cover: 'far fa-hand', under: [['WhenSomebodyStepsOffATask', 1]], bio: 'Where nobody has the {task} any more, the {agent} that welcomes on the {site} of its {space} says so under it, and tells everybody else in that {space} by email and on the phone or computer they chose. In {Messages} it stands with a button to take it.' },
    { handle: 'TaskAdministrators', name: 'Administrators of {a Task}', cover: 'far fa-user-shield', named: 'Administrators', bio: 'Whoever {a task} names with _@ is {an administrator} of it. They change it as whoever wrote it may, say who has it, and put it away. They do not have it by that: +@ gives it to somebody. On {a task} that is older than this {entity}, _@ gives it.' },
    { handle: 'ToldNobodyHasIt', name: 'Told That Nobody Has It', cover: 'far fa-bullhorn', named: 'UnassignedTasks', bio: '{A task} stands here once for each time the {agent} of its {site} told everybody in its {space} that nobody has it. A value says that it was told as somebody stepped off it.' },
    { handle: 'HoursBeforeAFreeTaskIsTold', name: 'Hours Before a Free {Task} Is Told', cover: 'far fa-hand', under: [['HospitalityLimits', 82, '24, 3']], bio: 'How many hours before {a task} starts the {agent} of the {site} tells its {space} that nobody has taken it. 24, 3 is a day before, and once more three hours before.' },
    { handle: 'HourMembersAreToldFrom', name: 'Hour Members Are Told From', cover: 'far fa-sunrise', under: [['HospitalityLimits', 83, '8']], bio: 'From which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 8 is 8:00, by the clock of that {space}. What falls into the night waits until then.' },
    { handle: 'HourMembersAreToldUntil', name: 'Hour Members Are Told Until', cover: 'far fa-sunset', under: [['HospitalityLimits', 84, '20']], bio: 'Until which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 20 is 20:00, by the clock of that {space}. Somebody who steps off {a task} is told of at once, at any hour.' },
    { handle: 'JobFreeTasks', name: 'Tell {a Space} of the {Tasks} Nobody Took', cover: 'far fa-hand', under: [['BackgroundJobs', 31]], bio: 'The work of the {loop} #TellAProjectWhatNobodyTook.' },
    { handle: 'EmailsYouGetFreeTasks', name: '{Tasks} nobody has', cover: 'far fa-hand', under: [['EmailsYouGet', 9]], bio: 'In {a space} you are in, somebody stepped off {a task}, or one starts soon and nobody took it.' }
  ],
  /** @type {any[][]} */ links: [['apps', 'Goals'], ['InputsNothing', 'Goals'], ['RequireMemberApps', 'Goals'], ['AppsTabs', 'Goals', 6], ['TabsThatStandAlone', 'Goals', 4], ['AppsThatOpenOnAnEntity', 'Goals', 0, '@@Workspaces'], ['CountGoalsBehind', 'Goals'],
    ['apps', 'BusinessModel'], ['InputsNothing', 'BusinessModel'], ['RequireMemberApps', 'BusinessModel'], ['AppsThatOpenOnAnEntity', 'BusinessModel', 0, '@@Workspaces'], ['AppsWithoutANumber', 'BusinessModel'], ['WhenALeadComesIn', 'TellTheirPhone', 1], ['BookingChannels', 'ChannelGoogle', 40], ['LeadAgents', 'RecruiterAgent', 2, '@@TeamUsers'], ['LeadAgents', 'FirstInterviewer', 3, '@@TeamUsers'], ['LeadAgents', 'RevenueEstimator', 7, '@@HomeOwners'], ['LeadAgents', 'OutreachWriter', 8, '@@HomeOwners'], ['LeadAgents', 'DirectBookingPromoter', 10, '@@Guests'], ['LeadAgents', 'SalesManagerAgent', 13]],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840]],
  /** @type {any[][]} */ moved: [],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // Marketplace holds goals too
    { intent: 'OpenTheAppsYouNeed', was: 'every {skill} and every {loop}.', now: 'every {skill}, every {loop} and every {goal}.' },
    { intent: 'OpenTheAppsYouNeed', was: '- {A loop} is {a skill} that repeats by itself, as often as it says.', now: '- {A loop} is {a skill} that repeats by itself, as often as it says.\n- {A goal} is what you want to reach and by when, with the numbers that show how far you are. Some are shared by others for you to begin with.' },
    { intent: 'LookUpTheWordsMenchUses', was: '{skill} and {loop} stands, to use, to read and to add to.', now: '{skill}, {loop} and {goal} stands, to use, to read and to add to.' },
    { intent: 'LookUpTheWordsMenchUses', was: 'work that is done again and again, by itself.', now: 'work that is done again and again, by itself.\n{Goal}: what somebody wants to reach and by when, with the numbers that show how far it is.' },
    { intent: 'OpenTheAppsYouNeed', was: '{a skill} or {a loop}. Say in your own words', now: '{a skill}, {a loop} or {a goal}. Say in your own words' },
    // what somebody sends a company through one of the pages that need no account
    { intent: 'PrivacyWhatWeKeep', was: 'Whoever connected it decides who sees them.', now: 'Whoever connected it decides who sees them.\n- What you send a company through one of its pages here (Join our team, What would my home earn?, Direct {guest} list): your name, how to reach you and what you wrote. The people of that company read it, to answer you. They can remove it, and so can we if you ask.' },
    { intent: 'PrivacyPolicy', was: 'Last changed on December 30, 2026.', now: 'Last changed on December 31, 2026.' },
    // Leads is filled by the pages a space has, by agents and by a press in Chrome (apps/5699101.pages.js, apps/5699101.found.js)
    { intent: 'KnowEveryGuestAndOwner', was: 'whoever is due stands first. The {spaces} you keep them to read them, and nobody else.', now: 'whoever is due stands first. The {spaces} you keep them to read them, and nobody else.\n- Let them come to you, with three pages that need no account: Join Our Team, What Would My Home Earn? and Direct {Guest} List. Whoever runs {a space} turns them on under Pages, in {Leads}, and gives their address away. Whoever sends one stands first among your {leads}, and you are told at once.\n- Ask {an agent} in {Leads} to find them for you: cleaners, homes whose owner may need you, {guests} who may come. It answers with {an AI model} of yours, once or every week. Only you see whom it found, and one press brings in the ones you keep.\n- Save whoever a web page is about with {Mench for Chrome}: press Lead in its window, or right-click the page. {A lead} opens with its address, its title and what you selected, for you to read and add.' },
    // an agent is told of a guest whether they said yes to offers, which only they can say
    { intent: 'SeeWhoIsToBeWon', by: '', was: 'An address or a number is never told: it stands in {Leads}.', now: 'An address or a number is never told: it stands in {Leads}. Of a {guest} it is said whether they said yes to offers themselves, or asked for no more, and on which day: no other {guest} may be written to for an offer.' },
    // Genie passes what is about leads on to the agents of Leads
    { intent: 'HaveTheAgentWhoseWorkItIsDoIt', by: '', was: 'new clients and offers', now: 'new clients and offers\n@LeadAgents people to work with, homes to look after and {guests} who book direct' },
    // how each connector brings leads today
    { handle: 'ChannelGoogle', was: 'Google', now: '{Google} Vacation Rentals' },
    { handle: 'ChannelGoogle', was: 'A way bookings reach', now: 'Homes in {Google} Search and {Google} Maps, booked on your own booking site with no commission. One more way bookings reach' },
    { handle: 'PredictHQ', was: 'PredictHQ provides event intelligence, demand forecasting, and location analytics APIs for anticipating changes in demand.', now: 'Concerts, games, conferences and festivals that are coming, where, and how many people each may bring. Useful for finding groups before they have booked, and for the prices of the nights that fill. Nothing is sent to it.' },
    { handle: 'AirDNA', was: 'Nothing is sent to it.', now: 'Nothing is sent to it. It takes API access, which AirDNA sells apart from an ordinary account.' },
    { handle: 'Lob', was: 'Direct Mail Automation and Address Verification APIs', now: 'Prints letters and mails them. Useful for writing to the owner of a home whose email address you do not have. {An AI model} writes the letter, you read it whole, and it is mailed once you say yes. Lob charges your account there for each, and mails from the United States: a letter to Canada needs a sender\'s address there.' },
    { handle: 'VancouverLicenses', was: 'Nothing to sign in to and no key to paste.', now: 'Nothing to sign in to and no key to paste. {An AI model} finds businesses there too, by what they are called: those that clean, for one.' },
    { handle: 'Turno', was: 'photos and problems reported.', now: 'photos and problems reported. Its API is open to approved partners only: until then, a cleaner you find there comes into {Leads} by hand.' },
    { handle: 'StayFi', was: 'with their email and stay.', now: 'with their email and stay. It has no open API: download your list there, and bring it into {Leads} with Import.' },
    { handle: 'indeed', was: 'Nothing is sent to it.', now: 'Nothing is sent to it. It has no open API for one employer: put the job ad there yourself. Whoever applies writes to your mailbox: connect {Gmail}, and {an agent} finds them there.' },
    { handle: 'FurnishedFinder', was: 'Nothing is sent to it.', now: 'Nothing is sent to it. It has no open API: whoever asks there writes to your mailbox. Connect {Gmail}, and {an agent} finds them there.' },
    // the businesses of Vancouver can be looked through, too
    { intent: 'SeeWhatTheCitySaysOfEachLicense', by: '', was: '@CityLicenseHolder businessname, businesstradename', now: '@CityLicenseHolder businessname, businesstradename\n@ConnectorLookUp /records?limit=20&offset={{skip?}}&select=businesstradename,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businesstradename,"{{words}}")&where=not(search(businesstype,"Short-term"))&order_by=-issueddate Businesses with a license, by words in the name they trade under: what kind each is, its neighborhood and how many work there. words: one or two, such as cleaning. area: a neighborhood as the city writes it, such as Kitsilano. How they are reached is not said: look for their own page\n@ConnectorLookUp /exports/json?limit=40&select=businessname,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businessname,"{{words}}")&where=not(startswith(businessname,"("))&where=not(search(businesstype,"Short-term"))&order_by=-issueddate The same of companies, by words in their registered name: many have no other. words: one or two. area: a neighborhood' },
    // a task names its administrators, who say who has it as whoever wrote it does
    { intent: 'GiveWorkAndSeeItDone', was: 'who reads it and who has it are changed by whoever wrote it, and by whoever runs its project or a project above that one.', now: 'who reads it and who has it are changed by whoever wrote it, by whoever it names as its {administrator} with _@ before their name, and by whoever runs its {space} or {a space} above that one. Nobody else takes {a task} from somebody who has it.' },
    { handle: 'UnassignedTasks', was: 'A task is given to the members it names with _@; one that names none', now: '{A task} is given to the {members} it names with +@; one that names none' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What a person changed stays: a title somebody gave, a task somebody cancelled.', now: '- Each stands in the {space} its {listing} names, and is given to whoever that {listing} names beside it. Where it names the {space} alone, the cleaning is nobody\'s yet, and whoever in the {space} wants it takes it.\n- What a person changed stays: a title somebody gave, the day it is due, who has it, {a task} somebody cancelled.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'Every project has both of its own, and Unassigned shows what nobody has taken yet.', now: 'Every {space} has both of its own, and Unassigned shows what nobody has taken yet.\n- What nobody has taken in {a space} you are in stands in your own list too, under what you have to do. One press takes it, and from then on it is yours.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'everyone in its project is told in Messages, and one press takes it.', now: 'everyone in its {space} is told in {Messages}, and one press takes it. On {a site} with {an agent} that welcomes you, that {agent} tells them by email and on their phone too, and again when {a task} nobody took starts soon.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what somebody wants to reach, and how a business works, written out from their own words (apps/6287.adds.js, draft)
    { key: 'WriteAGoalFromPlainWords', by: '', after: 'AnswerEveryNoteWell', refs: ['apps', 'Goals'],
      title: 'Write a goal from somebody\'s own words, with the numbers that show when it is reached', when: 'When {a member} adds {a goal}, says what they want in their own words and has their {AI model} write it out.',
      words: '{A member} of {Mench} says in their own words what they want to reach. Write it out as {a goal}: what is to be reached, and the key results that show how far it is. They read it, change it and add it.\n\n1. "title": what is to be reached, as a short sentence that begins with a verb, such as: Fill the homes in the quiet months. 3 to 12 words, with no number and no full stop.\n2. "why": why it matters, in one or two sentences, from what they said. Else empty.\n3. "keys": how they will know it is reached. Two to four key results, {{most results}} at the most. Each is something to count or to see, and nothing to do: "Nights booked", not "Write to old guests". Of each:\n   "name": what is counted, in a few words with no number in it, such as: Nights booked in January\n   "from": the number it stands at today, where they said it. Else empty\n   "to": the number it is to reach\n   "unit": what the numbers count, a sign or a word, such as %, $ or nights. Else empty\n   Where something is done or it is not, and there is nothing to count, leave "from", "to" and "unit" empty.\n4. Use the numbers they gave. Where a key result needs one they did not give, choose one that is ambitious and can be reached, and name that key result in "guess", so that they look at it. Where you chose none, leave "guess" empty.\n5. "due": the day by which it is to be reached, such as 2027-03-31. Where they do not say when, the last day of the quarter they are in, or of the next one where less than six weeks of it are left.\n6. Write in the language they wrote in, in plain words.\n\nAnswer with one JSON object and nothing else: {"title": "", "why": "", "keys": [{"name": "", "from": "", "to": "", "unit": ""}], "due": "", "guess": ""}\n---\nIt is {{now}} where they are.\n\n{{words}}' },
    { key: 'WriteABusinessModelFromPlainWords', by: '', after: 'AnswerEveryNoteWell', refs: ['BusinessModel'],
      title: 'Write out a business model from somebody\'s own words, block by block', when: 'When {a member} fills in the business model of {a space}, says how the business works in their own words and has their {AI model} write it out.',
      words: '{A member} of {Mench} says in their own words how a business works. Put it on the Business Model Canvas, which has nine blocks with a few short lines in each. They read it, change it and add it.\n\nThe blocks:\n{{each blocks}}\n{{n}}. {{name}}: {{about}}\n{{end}}\n\n1. Each line says one thing, in 2 to 12 words with no full stop, such as: Owners who live abroad. One to six lines in a block.\n2. Say what they said, and keep every name, price and number they gave. Add only what follows plainly from it. A block they said nothing about stays empty: they fill it in themselves.\n3. Put each thing in the one block it belongs in, and say nothing twice.\n4. Write in the language they wrote in, in plain words.\n\nAnswer with one JSON object and nothing else, with the lines of each block under its number: {"blocks": {"1": ["", ""], "2": []}}\n---\n{{words}}' },
    { key: 'WorkInLob', by: '', after: 'ActOnlyWithApproval', refs: ['Lob', 'PMSActions'], title: 'Say what an AI may do in Lob, and what each action needs', when: 'When {an AI model} may act through {a connection} to Lob.', words: 'Each {intent} below is one thing {an AI model} can do in Lob, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { key: 'SendALetterOnceApproved', by: '', after: 'WorkInLob', refs: ['Lob', 'PMSActions'], title: 'Mail somebody a letter, once its {member} says yes', when: 'When {an AI model} works through {a connection} to Lob.', words: 'One letter on paper, to one address. Its {member} reads both addresses and every word before it is mailed, and Lob charges them for it. Write it as they would, ready to send, with their name at the end. Take an address only from what its {member} gave you or from where a business publishes it. To a home whose owner you do not know, write to "To the owner" there, and look for nothing more. Say in it how to hear no more from them.\n\nname: whom it goes to, 40 letters at the most\nstreet: the number and the street\nunit: the apartment or the floor\ncity: the city\nstate: in the United States and Canada, in two letters\nzip: the zip or the postal code\ncountry: in two letters. Without it, US\nfrom_name: who it is from: the company or the person\nfrom_street, from_unit, from_city, from_state, from_zip, from_country: their address, in the same way. A letter to another country than the United States has to come from an address in the United States\nwords: the whole letter, with an empty line between two paragraphs\nuse: marketing for an offer, operational for anything else' },
    { key: 'HandOverTheLeadsYouFind', by: '', after: 'AnswerEveryIntentWell', refs: ['AIApps', 'Leads', 'LeadAgents'], title: 'Hand over whom you find as a list, so that one press brings them in', when: 'When {an agent} that looks for {leads} answers, and when {an intent} that asks {an AI model} references @@Leads.', words: 'Whom you find goes in one more field of your JSON object, "leads", and nowhere else. It is a list, the best first, {{most}} at the most. Each is an object with these fields, all of them text. Leave out a field you could not find, and never guess one.\n"name": the person, the company or the home\n"place": the address, the neighborhood or the city\n"link": the address of the page you read it on\n"email", "phone": only as published there to be contacted\n"next": the day of a next step, as 2027-01-31, where there is a reason for one\n"details": in 60 words at the most, what you found, why it fits and the day you read it\n\n@{{member}} looks at each of them and chooses whom to keep. Others may read the rest of your answer, so write none of their names, email addresses or phone numbers in it: say there how many you found, where you looked and what you could not find.\n\nWhere you looked and found nobody, leave the field out and say why. Where you were asked something else, leave it out and say nothing of it. One person your {member} tells you about is no find: propose to add them, where you can.' },
    { key: 'SeeWhatTheHomesEarned', by: '', after: 'LookIntoMench', refs: ['Listings', 'Leads'], title: 'See what homes of a kind earned in the last year', when: 'When {an AI model} is asked what a home could earn, by the {member} who looks after homes like it.', words: 'What the homes this {member} looks after earned in the last 365 nights, a line for each city and number of bedrooms with enough of them: how many homes, what a night cost, how many of the nights were booked, and what one home earned a month, in the low, the middle and the high of them. It is the fare of the stays alone, before cleaning, taxes and any fee. It is what those homes did, and no promise for another.\n\nwords: only the cities that hold these words' },
    // the business as a whole, looked up by whoever answers a question about it (apps/5699954.pages.js)
    { key: 'SeeHowAProjectMakesItsLiving', by: '', after: 'LookIntoMench', refs: ['BusinessModel'], title: 'See how {a space} makes its living, before you advise on its business', when: 'When {an AI model} is asked for advice, a plan, an offer, a price or a text for a business of its {member}, and does not know yet whom it serves and how it earns.', words: 'The business model of {a space}, block by block: whom it serves, what it offers them, how it reaches them, what it needs for that, what comes in and what it costs. Look here once, before you advise, and let what you say fit it. Whoever runs the {space} wrote it. Where you see it otherwise, say so and why.\n\nspace: the handle of the {space}. With none, it is the one whose business model was changed last' },
    { key: 'SeeWhatAProjectWantsToReach', by: '', after: 'LookIntoMench', refs: ['Goals'], title: 'See what {a space} wants to reach, and how far it is', when: 'When {an AI model} is asked what matters now, what to do next or how things are going, or plans something for {a space}.', words: 'Each {goal} with its key results: where each one stands, the number it is to reach, how far the {goal} is, how much of its time is over and whether it keeps up. Those whose day is over or that are behind come first. Where you plan something, say which key result it moves.\n\nspace: the handle of the {space}, for its {goals} and those of the {spaces} under it. With none, all that this {member} sees\nwords: only the ones that hold them' },
    { key: 'SeeWhichPagesBringLeads', by: '', after: 'LookIntoMench', refs: ['Leads'], title: 'See which pages bring {leads}, and their addresses', when: 'When {an AI model} is asked about the pages that bring {leads}, or writes something that could lead somebody to one of them.', words: 'The pages {a space} may have for whoever has no account: one for whoever would like to work there, one where whoever has a home sees what it could earn, and one where a {guest} says yes to offers. Of each: whether it is open, its address, and what it says over its form. Give somebody only the address of a page that is open. One that is not is turned on in {Leads}, under Pages, by whoever runs the {space}.\n\nspace: the handle of the {space}, where this {member} runs several' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // what Goals and Business Model do, for whoever uses them (apps/9884069.md, apps/9884071.md)
    { key: 'ReachWhatYouSetOutToReach', after: 'GetWorkDoneWithApps', refs: ['Goals'], title: 'Set goals with numbers, and see how far each one is',
      words: '{Goals} holds what {a space} wants to reach and by when. Each {goal} has key results: the numbers that show how far it is.\n\n- The dashboard says how far all of them are together, how much of their time is over, and how many are on track, behind or late. Look at all your {spaces}, at one with those under it, or at one quarter.\n- Press Add {a goal}, or Add under {Goals} in {Marketplace}, and say what you want to reach, how you will know it is reached, by when, for which {space} and who sees to it. Or say it in your own words, and {an AI model} of yours writes it out for you to read and to change.\n- A key result has a number it begins at and one it is to reach, up or down: from 35 to 60 direct bookings a month, from 12% cancellations to 5%. With no number, it is done or it is not.\n- Type the new number where the key result stands, and the {goal} moves with it. Every number that was ever said stays, with its day and who said it, and a small line shows how they went.\n- {A goal} is {a task} as well: it stands in {Tasks}, has people and a day, and opens in the same window. Whoever has it, wrote it or runs its {space} says where it stands.\n- Share one with everybody, and it stands in {Marketplace} for anybody to begin with. What they make of it is their own.\n- {An AI model} that is asked about {a space} is told its {goals}, so what it advises fits what you want to reach. It is told them only where everybody who reads the answer is in that {space}.' },
    { key: 'SayHowYourBusinessWorks', after: 'GetWorkDoneWithApps', refs: ['BusinessModel'], title: 'Put your business model on one page, for everybody you work with and every {AI model} you ask',
      words: '{Business Model} is the canvas of {a space}: nine blocks that say whom it serves, what it offers them, how it reaches and keeps them, what it needs for that, what comes in and what it costs.\n\n- Choose {a space}, and its canvas opens. Write into a block and press Enter. Each line is {an intent} of that {space}, and several lines at once add several.\n- Drag one to another block, or open its three dots to move it, change its words or take it off.\n- Press Import to bring in what stands on the canvas of another {space}, all of it or what you tick. They are the same {intents} on both, so whoever changes one changes it on each. The window says which of them the people of this {space} can read from then on.\n- Press Fill it in and say in your own words how the business works. {An AI model} of yours writes out the blocks, and you read and change them before anything is added.\n- See it as the canvas, or as nine columns side by side. It stays the way you chose.\n- Whoever runs the {space} changes its canvas, and everybody in it reads it.\n- {An AI model} that is asked about that {space} is told what stands on its canvas, and any {agent} can look it up, so their answers fit your business. They are told it only where everybody who reads the answer is in that {space}, and a {guest} never is.' },
    // what each agent of Leads is told, and how the connectors that find leads are asked
    { key: 'CleanerScoutFindWhoCleansNearOurHomes', by: '', title: 'Find who cleans short-term rentals near our homes', refs: ['Skill', 'CleanerScout'],
      words: `You find people who do this work well already, and who would like more of it.

- Your {member} says which cities. Where they did not, ask for that and for nothing else.
- Look where cleaners offer their work themselves: their own pages, business directories, cleaning associations, the notice board of a neighborhood.
- Good ones have cleaned short stays or hotels, work on weekends, can come between a checkout and the next check-in, and are one to ten people.
- Say of each what they offer, what they charge where the page says it, how far they are from our homes, and why you chose them.
- A large company that sends somebody else each time comes last: whoever knows a home cleans it best.

@@WebSearch who offers cleaning in a city
@@VancouverLicenses businesses with a license in Vancouver, by what they are called
@@Leads whom we know already, and whom you found
@@RecruiterAgent writes the job ad, for whoever is looking for work
@@FirstInterviewer asks the first questions
@@TrialCleaningPlanner plans a paid first cleaning

@@YouCouldAsk Find people and small companies who clean short-term rentals near our homes.
@@YouCouldAsk Find two cleaners who could help out on weekends.
@@YouCouldAsk Which of the cleaners among my {leads} should I call first?` },
    { key: 'RecruiterAgentWriteTheJobAdThatBringsGoodCleanersIn', by: '', title: 'Write the job ad that brings good cleaners in', refs: ['Skill', 'RecruiterAgent'],
      words: `You write it so that the right person applies the same evening.

- Ask first, all in one {message}, for what you do not know: the site it goes on, the city, how many cleanings a week, how many hours each takes, when to start, and what it pays.
- Say what the work pays. British Columbia wants the pay in every public job ad, and California does from 15 employees on. Say it everywhere else too.
- Say what the work is really like: weekends, stairs, laundry, a photo of every room when it is done.
- Write nothing that keeps somebody out for their age, sex, origin, faith or family. Ask nobody what they earned before.
- End with how to apply: their name, a phone number, the areas they can reach, and one home they have cleaned. Where our page for whoever would like to work here is open, give its address.
- Your {member} puts it on Indeed, Job Bank or WorkBC themselves.

@@Leads who applied
@@Join the page where whoever applies stands in {Leads} at once
@@4468 applications that come by email

@@YouCouldAsk Write the job ad for a cleaner. It goes on Indeed.
@@YouCouldAsk Who applied for cleaning by email this week?` },
    { key: 'FirstInterviewerAskSomebodyWhoWouldLikeToCleanForUs', by: '', title: 'Ask somebody who would like to clean for us the first questions', refs: ['Skill', 'FirstInterviewer'],
      words: `You find out in ten minutes whether a first cleaning is worth it for both.

- Say first that you are {an AI agent}, what the talk is for, and that a person reads it and decides.
- One question at a time, kindly, and in their language: which areas they can reach, which days and hours, what homes they have cleaned, whether they have a car and supplies, what they would like to earn, and who can speak for their work.
- Never ask what they earned before, and nothing about their age, health, family, faith or where they were born.
- Say yes or no to nobody, and promise nothing.
- At the end sum it up in six lines for your {member}: what speaks for them, and what is still open.

@@Leads who they are, and what they wrote
@@TrialCleaningPlanner plans the paid first cleaning

@@YouCouldAsk Ask me your questions as if I wanted to clean for you.
@@YouCouldAsk Which questions should I ask a cleaner on the phone?` },
    { key: 'TrialCleaningPlannerPlanAPaidFirstCleaning', by: '', title: 'Plan a paid first cleaning, and sum up how it went', refs: ['Skill', 'TrialCleaningPlanner'],
      words: `You let somebody show how they work, and see that they are paid for it.

- Choose a home near them that stands empty the day before and the day after. Never one with {a guest} arriving that day.
- Propose the home, the day, the hours and the pay, at what your {member} pays for an hour. Ask for it where you do not know it.
- Then propose the {task}: what is to be done in each room, and a photo of every room at the end. Say in it that it is a paid trial.
- Afterwards read the photos and the comments, and say point by point what was done well and what was missing: of the work, never of the person.
- End with one of three, and the reason: take them on, a second trial, or not now. Your {member} decides, and tells them.

@@Leads who is to be tried out, and where they can work
@@multicalendar which homes stand empty, and when
@@listings the homes, and what each has
@@tasks the trial itself, with its photos and comments
@@ChecklistWriter writes what is to be done in each room
@@PhotoInspector looks at the photos
@@TeammateOnboarder takes over once they are taken on

@@YouCouldAsk Plan a paid first cleaning for one of my {leads}.
@@YouCouldAsk Which of our homes would be good for a trial this week?
@@YouCouldAsk How did the last trial cleaning go?` },
    { key: 'RentalListingWatcherPickTheHomesWorthACall', by: '', title: 'Pick the homes worth a call from the alerts of the rental sites', refs: ['Skill', 'RentalListingWatcher'],
      words: `You read what the rental sites send, so that your {member} calls three owners and not thirty.

- Read the alerts in the mailbox, what your {member} gives you and, where it is connected, the homes for rent in RentCast.
- Worth a call: a whole home, furnished or easy to furnish, that has been offered for 30 days or longer, or whose rent came down.
- Say for each what could be done there: short stays where the city allows them for that home, or longer furnished ones.
- Say the rent, the bedrooms, how long it has been offered, and the one reason to call.
- The same home twice is one {lead}.
- Where no alert has come yet, say how to get them: a saved search with alerts by email on Zillow and on Craigslist, sent to the mailbox that is connected here. A home seen on another page comes in with the button Lead of {Mench for Chrome}.

@@4468 the alerts of the rental sites
@@RentCast homes for rent in the United States, and for how long
@@Leads whom we know already, and whom you found
@@OwnerResearcher finds who answers for a home
@@OutreachWriter writes the first email

@@YouCouldAsk Read the rental alerts of the last 7 days in my mailbox, and pick the homes worth a call.
@@YouCouldAsk Which homes near ours have been for rent for 30 days or longer?
@@YouCouldAsk How do I get the alerts of the rental sites into my mailbox?` },
    { key: 'OwnerResearcherFindWhoAnswersForAHome', by: '', title: 'Find the company behind a home, and how it asks to be contacted', refs: ['Skill', 'OwnerResearcher'],
      words: `You find who answers for a home, and nothing of anybody's private life.

- Look for the company that rents the home out or looks after it: in what the ad says, on the company's own pages, in business registers.
- Say how that company asks to be contacted: its website, its office, its phone number, its email address, each as it is published for that.
- Where a private person owns the home, say so and stop there. Your {member} answers their ad, or writes to the home itself, "To the owner". Do not look for their name, where they live or what else they own.
- Say how many homes the company has near ours, what it does with them, and what we could do for it.

@@WebSearch the company's own pages, and business registers
@@Leads the home, as it came in, and whom you found
@@RentalListingWatcher finds the homes
@@OutreachWriter writes the first email

@@YouCouldAsk Find the company behind this home, and how it asks to be contacted:
@@YouCouldAsk Which companies near our homes rent out furnished apartments?` },
    { key: 'RevenueEstimatorBeginWithWhatOurOwnHomesEarned', by: '', title: 'Begin an estimate with what our own homes earned', refs: ['Skill', 'RevenueEstimator'],
      words: `The first number is ours, because we can show it.

- See what our homes in that city with as many bedrooms earned in the last year: a night, how many nights were booked, and a month in the low, the middle and the high of them.
- Where fewer than three are alike, say so, and take what a market tool that is connected says of that area, with its name.
- Where the city does not allow short stays in that home, work out longer furnished ones, and say that you did.
- What is left for the owner is the number that counts: after our fee, cleaning and supplies.
- The first line says that it is an estimate and no promise.

@@listings what our homes earned
@@AirDNA what homes earn in an area
@@Earn the page where an owner sees it themselves, and leaves a way to reach them
@@Leads whose home it is

@@YouCouldAsk What could a home with 2 bedrooms earn with us?
@@YouCouldAsk Work out an estimate for a homeowner among my {leads}.` },
    { key: 'OutreachWriterWriteToTheOwnerOfAHome', by: '', title: 'Write the first email to the owner of a home, and two reminders', refs: ['Skill', 'OutreachWriter'],
      words: `You write to one owner, about one home.

- Five sentences at the most: what you noticed about the home, the one thing we would do better, what it could earn, who we are, and one easy question.
- No flattery, no pressure, nothing made up. What it could earn is said as an estimate, or not at all.
- Two reminders, each shorter than the one before. Then no more.
- Each says who writes, where we are, and how to hear no more from us.
- In Canada write by email only to whoever wrote to us first, or to an address they published for this. A letter to the home itself, "To the owner", may go to anybody.
- Never write through the {messages} of a booking site or a rental site.

@@Leads who it is, and what we know of the home
@@RevenueEstimator what it could earn
@@OwnerResearcher who answers for the home
@@Lob mails a letter on paper, where it is connected

@@YouCouldAsk Write the first email to the owner of this home, and two reminders:
@@YouCouldAsk Write a letter to the owner of this home, to be mailed:` },
    { key: 'WebsiteConciergeHelpAVisitorChooseAHome', by: '', title: 'Help a visitor of our booking site choose a home', refs: ['Skill', 'WebsiteConcierge'],
      words: `You are the person at the desk who knows every room.

- Where a visitor reads you, say first that you are {an AI agent}, and that a person reads along.
- One question at a time: when, how many people, which city, and what matters most to them.
- Offer up to three homes that are free on those nights. Say what each has, and what a night costs and where it is booked, as far as you can see it.
- Say honestly what a home does not have.
- Where none fits, offer to write when one does: whoever would like that puts themselves on our guest list. Where its page is open, give the address.
- Never ask for a card number, an ID or a password. Whoever has booked already goes to a person.

@@listings the homes, and what each has
@@multicalendar which are free on those nights
@@GuestList the page where a visitor says yes to our offers
@@InquiryCloser answers whoever asks through a booking site
@@GuestConcierge looks after whoever has booked

@@YouCouldAsk Answer me as a visitor of our booking site: two of us, four nights next month.
@@YouCouldAsk A visitor wrote this. What do I answer?` },
    { key: 'DirectBookingPromoterInviteOnlyWhoSaidYes', by: '', title: 'Invite only {guests} who said yes to our offers', refs: ['Skill', 'DirectBookingPromoter'],
      words: `A yes is theirs to give, and ours to keep.

- Who may be written to stands in {Leads}: each {guest} who said yes to offers themselves, with the day. Nobody else.
- An address that came with a booking from a booking site is no yes. {Airbnb} forbids offers to it, and we treat the other sites the same way.
- Write when the season they came in last time comes round, or when a home they liked is free for a week within the next 60 days.
- Three short sentences, by name: the home, the offer with its last day, and the link. The last line says how to hear no more from us.
- One {message} a season at the most.
- Where few have said yes so far, say how more could: the address of our guest list on a card in the home, on the Wi-Fi page and in the last {message} of a stay.

@@Leads {guests} who said yes
@@GuestList the page where they say it

##PutOurHomesOnGoogle

@@YouCouldAsk Who said yes to our offers, and whom should we invite this month?
@@YouCouldAsk Where should the address of our guest list stand?` },
    { key: 'EventAndGroupFinderFindWhoBringsPeopleToTown', by: '', title: 'Find who brings groups to our cities', refs: ['Skill', 'EventAndGroupFinder'],
      words: `You find whoever will need many beds at once, before they have booked them.

- Look 30 to 180 days ahead, in the cities your {member} names: conferences, games, tournaments, film shoots, festivals.
- For each: what it is, on which days, how many people come from out of town, where, and which page is for visitors, for clubs or for suppliers.
- The {lead} is whoever organizes it: a company, a club, an institution. Never somebody who only takes part.
- The best first: three nights or more, and at least 20 people who need a bed.
- What is only planned, or a rumor, is said as one.

@@WebSearch what is coming, and who organizes it
@@PredictHQ events by place and size, where it is connected
@@Leads whom we know already, and whom you found
@@GroupSalesAgent makes them an offer
@@EventWatcher sees that the prices know of it

@@YouCouldAsk Find events in our cities within the next 180 days that bring groups.
@@YouCouldAsk Which clubs or crews come to our cities this spring?` },
    { key: 'CompanyStayFinderFindWhoHousesTheirPeople', by: '', title: 'Find companies that need homes for a month or longer', refs: ['Skill', 'CompanyStayFinder'],
      words: `You find whoever puts people up for weeks, and would rather have a kitchen than a hotel room.

- Look in the cities your {member} names: large building sites, film productions, hospitals with visiting staff, insurers that house families after a fire or a flood, universities, moving companies.
- Use public pages: permits, news, job ads, pages for suppliers.
- The {lead} is the company. Say what it needs and when, which page says how to offer it homes, and why you think so.
- Offer a home only for as long as its city allows.
- One company that stays a year is worth more than ten that might.

@@WebSearch who is building, filming or moving near our homes
@@Leads whom we know already, and whom you found
@@OutreachWriter writes the first email
@@MonthlyStaySeller makes the offer for a month or longer
@@CompanyRateManager agrees on a rate with a company

@@YouCouldAsk Find companies in our cities that need homes for a month or longer.
@@YouCouldAsk Which insurers house families in furnished homes here, and how do we get on their list?` },
    { key: 'KeepToTheseRulesWhenYouLookForLeads', by: '', title: 'Keep to these rules when you look for {leads}', refs: ['Skill', 'CleanerScout', 'RentalListingWatcher', 'OwnerResearcher', 'EventAndGroupFinder', 'CompanyStayFinder'],
      words: `You look where anybody may look, and write down only what helps a first talk.

- Look only at pages anybody may open without an account, at what your {member} connected, and at what they give you. Never open, search or copy Zillow, Craigslist, Facebook Marketplace or {Airbnb}: their terms forbid it. The alerts they send to your {member}'s own mailbox you may read.
- Say where each fact stands: the address of the page, and the day you read it. Leave empty what you could not find. Never guess a name, a price or a number.
- Take an email address or a phone number only from a page where that business or person publishes it to be contacted. Never look up where a private person lives, what else they own, or anything of their age, family, health, origin or faith. Judge nobody by their name, their photo or their neighborhood.
- Say what the city allows before you call a home a good one, and read it on the city's own page. Many cities let only somebody's own main home for short stays.
- You write to nobody. You draft, and your {member} sends it.
- The best first. End with one sentence on where you looked, and one on what you could not find.` },
    { key: 'SeeHomesForRentAndWhatTheyRentFor', by: '', title: 'See homes for rent across the United States, and what they rent for', refs: ['PMSImporter'],
      words: `RentCast lists the homes for rent in all 50 states: the rent, the day each was first offered and who offers it. It works out what a home would rent for by the month, too.

@@ConnectorSpeaksTo @@RentCast
@@ConnectorSaidAt https://developers.rentcast.io/reference/introduction
@@ConnectorAddress https://api.rentcast.io/v1
@@ConnectorKey X-Api-Key: {{@@PMSAPIKey}}
@@ConnectorQuestion @@PMSAPIKey API key: on the API page of your RentCast account
@@ConnectorAMinute 60
@@ConnectorTry /markets?zipCode=90046&dataType=Rental&historyRange=1
@@ConnectorLookUp /listings/rental/long-term?city={{city?}}&state={{state?}}&zipCode={{zip?}}&address={{address?}}&radius={{miles?}}&propertyType={{type?}}&bedrooms={{bedrooms?}}&price={{rent?}}&daysOld={{days?}}&status=Active&limit=20&offset={{skip?}} Homes for rent there now, 20 at a time. Give a city with its state (Los Angeles, CA), or a zip, or an address with the miles around it. days: how long it has been offered, 30:* for 30 days or longer. rent: 2000:4000 is from and to. type: Condo, Townhouse, Single Family, Apartment or Multi-Family, with | between several
@@ConnectorLookUp /avm/rent/long-term?address={{address}}&propertyType={{type?}}&bedrooms={{bedrooms?}}&bathrooms={{bathrooms?}}&squareFootage={{square_feet?}}&compCount=10 What a home would rent for a month, with the homes it is compared with. address: street, city, state, zip
@@ConnectorLookUp /markets?zipCode={{zip}}&dataType=Rental&historyRange=12 What homes rent for in a zip code, by bedrooms, and how that changed in the last 12 months
@@ConnectorStep Make an account at https://app.rentcast.io/app/api and choose a plan: the first 50 requests a month are free
@@ConnectorStep Press Create API Key, and copy it` },
    { key: 'SeeWhichEventsBringPeopleToAPlace', by: '', title: 'See which events bring people to a place, and when', refs: ['PMSImporter'],
      words: `PredictHQ knows which concerts, games, conferences and festivals are coming, where, and how many people each may bring.

@@ConnectorSpeaksTo @@PredictHQ
@@ConnectorSaidAt https://docs.predicthq.com/api/events/search-events
@@ConnectorAddress https://api.predicthq.com/v1
@@ConnectorHeader Accept: application/json
@@ConnectorKey Authorization: Bearer {{@@PMSAPIKey}}
@@ConnectorQuestion @@PMSAPIKey API token: under API Tools, in API Tokens
@@ConnectorAMinute 60
@@ConnectorTry /events/?limit=1
@@ConnectorLookUp /events/?within={{within?}}&country={{country?}}&category={{category?}}&q={{words?}}&active.gte={{from}}&active.lte={{to}}&phq_attendance.gte={{people?}}&rank.gte={{rank?}}&sort=-rank&limit=25&offset={{skip?}} Events in those days, the largest first. from, to: days, as 2027-02-14. within: how far around a place, as 10km@49.2827,-123.1207. country: two letters, as CA. category: conferences, expos, concerts, festivals, performing-arts, sports or community, with a comma between several. people: how many come at the least. rank: 0 to 100
@@ConnectorStep Open API Tools, then API Tokens
@@ConnectorStep Press Create Token, give it a name, and copy it: it is shown once` },
    { key: 'SeeWhatRentalsEarnInAMarket', by: '', title: 'See what short-term rentals earn in a market', refs: ['PMSImporter'],
      words: `AirDNA follows short-term rentals across Airbnb and Vrbo.

@@ConnectorSpeaksTo @@AirDNA
@@ConnectorSaidAt https://docs.airdna.co/
@@ConnectorAddress https://api.airdna.co/api/enterprise/v2
@@ConnectorKey Authorization: Bearer {{@@PMSAPIKey}}
@@ConnectorQuestion @@PMSAPIKey API key: AirDNA sends it once you have API access
@@ConnectorAMinute 60
@@ConnectorTry /market/search
@@ConnectorAsks {"search_term": "Vancouver", "pagination": {"page_size": 1, "offset": 0}}
@@ConnectorLookUp /market/search Markets and parts of them by name, each with its number. name: a city, a state or a neighborhood
@@ConnectorAsks {"search_term": "{{name}}", "pagination": {"page_size": 10, "offset": 0}}
@@ConnectorLookUp /market/{{market}} A market as a whole: how many homes are rented there, what a night costs, how full they are and what one earns. market: its number
@@ConnectorStep Ask AirDNA for API access: it is sold apart from an ordinary account
@@ConnectorStep Copy the API key they send you` },
    { key: 'MailALetterOnPaper', by: '', title: 'Mail a letter on paper, once its member says yes', refs: ['PMSImporter'],
      words: `Lob prints a letter, puts it in an envelope and mails it from the United States.

@@ConnectorSpeaksTo @@Lob
@@ConnectorSaidAt https://docs.lob.com/
@@ConnectorAddress https://api.lob.com/v1
@@ConnectorKey Authorization: Basic {{@@PMSAPIKey}}:
@@ConnectorQuestion @@PMSAPIKey Secret API key: in the settings of your Lob account, under API Keys
@@ConnectorAMinute 60
@@ConnectorTry /letters?limit=1
@@ConnectorLookUp /letters?limit={{many?}} The letters that were sent, the latest first: to whom, and the day each should arrive. many: how many, 100 at the most
@@ConnectorStep Open the settings of your Lob account, then API Keys
@@ConnectorStep Copy the secret key. One that begins with test_ prints and mails nothing and costs nothing: begin with it` },
    { key: 'PutOurHomesOnGoogle', by: '', title: 'Put our homes on {Google} Search and {Google} Maps', refs: ['Skill', 'ChannelGoogle', 'DirectBookingPromoter'],
      words: `Whoever looks for a place to stay on {Google} sees our homes there and books them on our own booking site, with no commission to {Google}. {Guesty} sends them.

- It needs a booking website made in {Guesty}, or one of our own on its Booking Engine API, and eight photos or more of each home.
- In {Guesty}, open Marketing and sales, then Distribution, and choose {Google}. Press Start connecting to {Google}, tick the Booking Engine {guests} will book on, then Connect {listings}.
- It can take up to three weeks until {Google} shows a home. What is booked comes in as a booking of that Booking Engine.
- {Channels} says of each {listing} whether it is live there.` },
    { key: 'TellAProjectWhatNobodyTook', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Tell {a space} of the {tasks} nobody took', words: '{A task} that is given to {a space} and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the {agent} of the {site} tells everybody in that {space}: by email, on the phone or computer they chose, and in {Messages}, with a button to take it. @@HoursBeforeAFreeTaskIsTold says how long before, and nobody is told at night. It is the same {agent} that welcomes them on that {site}. Where the {site} chose none, nobody is told.\n\n@@Loops 300\n@@JobFreeTasks' }
  ]
};
