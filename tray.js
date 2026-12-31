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
    // a task set to Finished while its checklist is not done (apps/3897375.js)
    { handle: 'MayFinishTasksEarly', name: 'Finish {Tasks} Early', cover: 'far fa-list-check', under: [['KeyActions', 36]], named: 'tasks', bio: 'Set {a task} to {Finished} while something on its checklist is still open. What is open stays open. It takes both, this and being somebody who may change the status of that {task}. Everybody else finishes the checklist first.' },
    // a task nobody has, told to whoever could take it (apps/3897375.free.js)
    { handle: 'WhenSomebodyStepsOffATask', name: 'Somebody Steps Off {a Task}', cover: 'far fa-person-walking-arrow-right', under: [['WhatAChangeSetsOff', 20]], bio: 'Somebody took themselves off {a task} they had.' },
    { handle: 'TellWhoCouldTakeIt', name: 'Tell Whoever Could Take It', cover: 'far fa-hand', under: [['WhenSomebodyStepsOffATask', 1]], bio: 'Where nobody has the {task} any more, the {agent} that welcomes on the {site} of its {space} says so under it, and tells everybody else in that {space} by email and on the phone or computer they chose. In {Messages} it stands with a button to take it.' },
    { handle: 'ToldNobodyHasIt', name: 'Told That Nobody Has It', cover: 'far fa-bullhorn', named: 'UnassignedTasks', bio: '{A task} stands here once for each time the {agent} of its {site} told everybody in its {space} that nobody has it. A value says that it was told as somebody stepped off it.' },
    { handle: 'HoursBeforeAFreeTaskIsTold', name: 'Hours Before a Free {Task} Is Told', cover: 'far fa-hand', under: [['HospitalityLimits', 82, '24, 3']], bio: 'How many hours before {a task} starts the {agent} of the {site} tells its {space} that nobody has taken it. 24, 3 is a day before, and once more three hours before.' },
    { handle: 'HourMembersAreToldFrom', name: 'Hour Members Are Told From', cover: 'far fa-sunrise', under: [['HospitalityLimits', 83, '8']], bio: 'From which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 8 is 8:00, by the clock of that {space}. What falls into the night waits until then.' },
    { handle: 'HourMembersAreToldUntil', name: 'Hour Members Are Told Until', cover: 'far fa-sunset', under: [['HospitalityLimits', 84, '20']], bio: 'Until which hour of the day the {members} of {a space} are told that {a task} starts soon and nobody has it: 20 is 20:00, by the clock of that {space}. Somebody who steps off {a task} is told of at once, at any hour.' },
    { handle: 'JobFreeTasks', name: 'Tell {a Space} of the {Tasks} Nobody Took', cover: 'far fa-hand', under: [['BackgroundJobs', 31]], bio: 'The work of the {loop} #TellAProjectWhatNobodyTook.' },
    { handle: 'EmailsYouGetFreeTasks', name: '{Tasks} nobody has', cover: 'far fa-hand', under: [['EmailsYouGet', 9]], bio: 'In {a space} you are in, somebody stepped off {a task}, or one starts soon and nobody took it.' },
    // the agent of a site, which welcomes whoever logs in there for the first time (apps/7694826.greet.js)
    { handle: 'AgentThatWelcomes', name: '{Agent} that welcomes', cover: 'far fa-hand-wave', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 4]], bio: 'The {agent} that speaks first on {a site}. Whoever logs in there for the first time finds {a message} of it in {Messages}, which says what it can do for them. {A site} that chose none welcomes nobody. Place another {agent} here, and any {site} can choose it.' },
    { handle: 'FirstWordsOfAnAgent', name: 'First words of an agent', cover: 'far fa-message-smile', under: [['ContextEnds', 34]], bio: 'What {an agent} says to somebody who logs in for the first time on {a site} it welcomes: {an intent} that references this and that {agent}, each alone on a line. What stands in double braces is filled in for whoever reads it. No {AI model} writes it, so it costs nothing.' },
    { handle: 'WhenSomebodyComesIn', name: 'Somebody Comes In', cover: 'far fa-door-open', under: [['WhatAChangeSetsOff', 19]], bio: 'Somebody who is logged in opened a page of {a site}, and its {agent} never wrote to them.' },
    { handle: 'WelcomeWhoComesIn', name: 'Welcome Whoever Comes In', cover: 'far fa-hand-wave', under: [['WhenSomebodyComesIn', 1]], bio: 'The {agent} that the {site} chose writes to them in {Messages}, once.' },
    // the calendar of Task Mapper shows the lines with a cancelled task alone
    { handle: 'CheckoutsShowCancelled', name: 'Cancelled', cover: 'far fa-filter', under: [['CheckoutsShow', 6]], named: 'Cancelled', bio: 'Every {listing} with a cleaning {task} that was cancelled in the days shown.' },
    { handle: 'CheckoutColumnsTemplate', name: 'Template', cover: 'far fa-table-columns', under: [['CheckoutColumns', 6]], named: 'Template', bio: 'The {intent} each cleaning {task} of the {listing} is a copy of, as its {custom field} Cleaning Task Template names it.' },
    { handle: 'CheckoutColumnsGivenTo', name: 'Given to', cover: 'far fa-table-columns', under: [['CheckoutColumns', 8]], named: 'Given to', bio: 'Who gets the cleaning {tasks} of the {listing}: whoever its {custom field} Cleaning Task Group names after the {space}. Where it names nobody, anybody in the {space} may take one.' },
  ],
  // what a lead would be: the kinds of person that People has a tab for
  /** @type {any[][]} */ links: [['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    // Genie welcomes on talktogenie.ai and superhost.management
    ['AgentThatWelcomes', 'GenieAgent', 1], ['GenieAgent', 3585139], ['GenieAgent', 43210],
    // the calendar of Task Mapper says the project of a listing before its days, and how many tasks it has after them
    ['CheckoutColumns', 'workspace', 7], ['CheckoutColumns', 'tasks', 9]],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840],
    // the two tables of Task Mapper are one calendar, which needs none of their columns
    ['CheckoutColumns', 'CheckoutColumnsCheckout'], ['CheckoutColumns', 'CheckoutColumnsReservation'], ['CheckoutColumns', 'CheckoutColumnsCleaningTask'], ['CheckoutColumns', 'CheckoutColumnsHowItStands'], ['TaskMapperMenus', 'ChangedTaskColumns']],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // an administrator sets a task to Finished before its checklist is done
    { intent: 'GiveWorkAndSeeItDone', was: 'Once nothing on it is open, you are asked to set the {task} to {Finished}.', now: 'Once nothing on it is open, you are asked to set the {task} to {Finished}. {An administrator} can do so before that, and what is left on it stays open.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'the listings they own or stayed at, and the tags of those listings.', now: 'the {listings} they own, stayed at or clean, and the tags of those {listings}.\n- Open a teammate to see what they log in with, their {spaces}, the homes they clean and the {tasks} given to them. Their email address and phone number show only to whoever may read {private values}, and to whoever wrote them down.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'and to whoever wrote them down.', now: 'and to whoever wrote them down.\n- {Leads} holds whoever you would like as a teammate, {a home owner} or {a guest} next. Bring in a list from a file, or add them one by one. Say how each stands and when the next step is due: whoever is due stands first. The {spaces} you keep them to read them, and nobody else.' },
    // an agent everybody may ask is told who asks it; what somebody is paid it may tell them; and it finds the agent it needs in a group
    { intent: 'AnswerAsAnAgent', by: '', was: '- Your own {intents} say how you do your work.', now: '- @{{member}} writes to you.{{if runs}} They run {{runs}}.{{end}}{{if works in}} They are in {{works in}}, which somebody else runs.{{end}} Speak to them as who they are there, in the language they write in.\n- Your own {intents} say how you do your work.' },
    { intent: 'AnswerAsAnAgent', by: '', was: 'What somebody is paid you tell to nobody but whoever pays them.', now: 'What somebody is paid you tell to them and to whoever pays them, and to nobody else.' },
    { intent: 'AnswerAsAnAgent', by: '', was: 'connects it in {Apps}.', now: 'connects it in {Apps}{{if works in}}, or whoever runs the {space} they are in{{end}}.' },
    { intent: 'AskAnotherAgent', by: '', was: 'and any other whose handle you know.', now: 'and any other whose handle you know. Where one of them names a group of {agents}, look up first which one of the group does it.' },
    { intent: 'SeeWhatPeopleArePaid', by: '', was: 'What a single person earns is not told:', now: 'Whoever runs none is told their own, and so is whoever asks for it: the days, each {task} and what it paid, what was paid back and what was taken off, and what all of it came to. What anybody else earns is not told:' },
    { intent: 'SeeWhatPeopleArePaid', by: '', was: 'done: true for the periods that are paid', now: 'done: true for the periods that are paid\nmine: true for what this {member} was paid themselves' },
    // Genie speaks with everybody of a hospitality business, and not with whoever runs it alone
    { handle: 'GenieAgent', was: 'Answers your {guests} and looks after everything else of a rental, a hotel or a motel, with the other agents behind it.', now: 'Knows the homes, the stays, the work and the money of a rental, a hotel or a motel. Ask it anything: it looks it up and proposes what to do, with the other {agents} behind it.' },
    { intent: 'RunAHospitalityBusinessWithGenie', by: '', was: 'You are the agent a hospitality operator talks to first. They may run one home or two hundred, a hotel, a motel, a hostel or a campground, alone or with colleagues. You look after all of it:', now: 'You are the agent everybody in a hospitality business talks to first: whoever runs it, cleaners and other colleagues, homeowners and {guests}. It may be one home or two hundred, a hotel, a motel, a hostel or a campground. You look after all of it:' },
    { intent: 'RunAHospitalityBusinessWithGenie', by: '', was: 'Take every question yourself.', now: 'Who writes to you decides what you speak about. You are told which {spaces} they run or are in, and their {tasks} say the rest:\n- Whoever runs the business: all of it.\n- A cleaner or another colleague: their own work. Which home, on which day, between which hours, at which address, with which checklist, and what is special there. What is broken or runs out you report for them, once they say yes. What they paid for themselves they log with its receipt. What they were paid, and for which work.\n- A homeowner: their own homes. Who stays, what is booked, what came in, what was done and what it cost.\n- {A guest}: their own stay.\n- Somebody new: what they run or would like to do here, asked one question at a time.\nWhat somebody may not open you cannot see either. Say so in one line, and who can tell them.\n\nTake every question yourself.' },
    // whose AI model answers somebody who has none, and who reads it then: whoever shares it
    { intent: 'PrivacyWhoElseSeesIt', was: '- The makers of the {AI models} and other services you connect, when you use them.', now: '- The makers of the {AI models} and other services you connect, when you use them. Where somebody shares their {AI model} with {a space} of yours, what you ask it goes to its maker too, and whoever shares it can read what you asked and what it answered.' },
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Choose which of your connections it may use, and the most it may cost in 30 days.', now: '- Choose which of your connections it may use, and the most it may cost in 30 days.\n- Where you connected no {AI model}, one that somebody shared with {a space} of yours answers you. Whoever shares it pays for it, and can read what you asked and what it said.\n- {A site} may have {an agent} that welcomes: whoever logs in there for the first time finds {a message} of it in {Messages}. Which one it is, is chosen in the {Website Settings} of the {site}.' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What a person changed stays: a title somebody gave, a task somebody cancelled.', now: '- Each stands in the {space} its {listing} names, and is given to whoever that {listing} names beside it. Where it names the {space} alone, the cleaning is nobody\'s yet, and whoever in the {space} wants it takes it.\n- What a person changed stays: a title somebody gave, the day it is due, who has it, {a task} somebody cancelled.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'Every project has both of its own, and Unassigned shows what nobody has taken yet.', now: 'Every {space} has both of its own, and Unassigned shows what nobody has taken yet.\n- What nobody has taken in {a space} you are in stands in your own list too, under what you have to do. One press takes it, and from then on it is yours.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'everyone in its project is told in Messages, and one press takes it.', now: 'everyone in its {space} is told in {Messages}, and one press takes it. On {a site} with {an agent} that welcomes you, that {agent} tells them by email and on their phone too, and again when {a task} nobody took starts soon.' },
    // Task Mapper is a calendar: a line a listing, a column a day
    { handle: 'TaskMapper', was: 'Every checkout of the listings Genie is on for, beside the cleaning task made for it: the reservation and the task a press away, when the task was made, its state and its people. Below them, the cleaning tasks that were cancelled or moved, with why: the reservation was cancelled, extended or moved. What needs a look is marked.', now: 'The cleaning {tasks} of the days ahead on one calendar: a line for each {listing} {Genie} is on for, with the template of its cleanings, the {space} they go into and who gets them, a column for each day, and where {a guest} leaves, the {task} made for it, by the day it was made. One that was cancelled or moved stays in sight, with why. At the end stands how many each {listing} and each day has. What needs a look is marked.' },
    { handle: 'CheckoutsShow', was: 'What the checkouts can be narrowed to, by how their cleaning task stands.', now: 'Which {listings} the calendar of Task Mapper shows, by how the cleaning {tasks} of their checkouts stand.' },
    { handle: 'CheckoutsShowEveryCheckout', was: 'Every checkout', now: 'Every {listing}' },
    { handle: 'CheckoutColumns', was: 'The columns of the checkouts and their cleaning tasks.', now: 'The columns the calendar of Task Mapper has beside its days: each {listing}, the template of its cleanings, the {space} they go into, who gets them, and how many {tasks} there are.' },
    { handle: 'CountCheckoutsToLookAt', was: 'Checkouts to come, and cleaning tasks cancelled or moved, that need a look', now: 'Checkouts to come whose cleaning {task} needs a look' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: 'Each checkout of the days ahead with the cleaning task that belongs to it, and a mark where something needs a look: no task, two tasks, another day, another listing.\n\n- A loop keeps', now: 'The cleaning {tasks} of the next 14 days on one calendar: a line for each {listing}, a column for each day, and a mark where something needs a look: no {task}, two {tasks}, another day, another {listing}.\n\n- A line begins with the template of the cleanings of that {listing}, the {space} they go into and who gets them, as the {listing} says in its {custom fields}.\n- Each date is the day the {task} of that checkout was made. Press it to open the {task}, or rest on it for the {guest}, the time and who cleans.\n- A {task} that was cancelled stays in its day, struck through. One that moved leaves an arrow with the day it is due now.\n- At the end of a line stands how many {tasks} the {listing} has, at the foot how many each day has, and in the corner all of them.\n- {A loop} keeps' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'FindTheAgentThatDoesIt', by: '', after: 'AnswerAsAnAgent', refs: ['CustomAgents', 'Reads'], title: 'Find the {agent} that does a piece of work', when: 'When {an agent} needs another one, or its {member} asks who could do something.', words: 'The {agents} there are, each with what it does and the group it stands in, the ones that fit best first. Say what is to be done in two or three words, or which group it would stand in. With neither, the groups are named. Then ask it, or give your {member} its handle, so that they can write to it themselves.\n\nwords: what is to be done, such as plan cleanings\ngroup: only the {agents} of this group, by its handle or its name' },
    { key: 'ReportSomethingOfAHomeOnceApproved', by: '', after: 'ProposeAChangeOnMench', refs: ['Fix', 'SupplyOrders', 'Changes'], title: 'Report what is broken or runs out in a home, once its {member} says yes', when: 'When {a member} says that something in a home is broken, should be better or runs out.', words: 'One report of one home, as this {member} would send it themselves, for whoever takes care of that home. Say what it is and where in the home, the most important first, in plain words. Ask which home it is where that is not clear. A photo is added on the report itself, once it is sent.\n\nwhat: broken, or supplies\nhome: its name\nwords: what is wrong, or what is needed and how many\nwhen: next_checkout where it can wait until the next guest has left. Without it, it is for now' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'TellAProjectWhatNobodyTook', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Tell {a space} of the {tasks} nobody took', words: '{A task} that is given to {a space} and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the {agent} of the {site} tells everybody in that {space}: by email, on the phone or computer they chose, and in {Messages}, with a button to take it. @@HoursBeforeAFreeTaskIsTold says how long before, and nobody is told at night. It is the same {agent} that welcomes them on that {site}. Where the {site} chose none, nobody is told.\n\n@@Loops 300\n@@JobFreeTasks' },
    { key: 'GreetWhoeverComesInForTheFirstTime', by: '', refs: ['FirstWordsOfAnAgent', 'GenieAgent'], title: 'Greet whoever comes in for the first time', words: `Hi {{name}}, I'm {{agent}}, the AI assistant of {{site}}.

{{if runs}}
I look after the whole business with you: guests, arrivals, cleanings, repairs, prices, reviews, money and owners. Ask me anything about it. I look it up, say what needs you, and propose what to do.
{{end}}
{{if cleans}}
I know your cleanings: which homes, on which days, and what each of them needs. Ask me anything, at any time, in your own language. When something breaks or runs out, tell me, and I write the report for you.
{{end}}
{{if works}}
I know the {spaces} you are in, what there is to do and how it is done here. Ask me anything, at any time, in your own language.
{{end}}
{{if owns}}
I know your home: who stays there, what is booked, what came in and what was done to it. Ask me anything, at any time, in your own language.
{{end}}
{{if stays}}
I help you with your stay. Ask me anything about the home, at any time, in your own language.
{{end}}
{{if new}}
I help to run short-term rentals, hotels and motels: I answer guests, see that every home is ready, and look after prices, reviews and money. Tell me what you run, and we set it up together, one step at a time.
{{end}}

{{if next}}
Next for you: {{next}}
{{at}}
{{end}}

{{if others}}
You can write to everybody you work with here too, and to other agents.
{{end}}

{{if answers}}
I see only what you may see, and I change nothing before you say yes. I'm an AI and can be wrong, so check what matters.
{{else}}
{{if space}}
To answer you here I need an AI model: whoever runs {{space}} can share theirs, or you connect your own in Apps.
{{else}}
To answer you here I need an AI model: connect your own in Apps, such as ChatGPT, Claude or Gemini.
{{end}}
{{end}}

{{if runs}}
@@YouCouldAsk What needs me today?
@@YouCouldAsk Is every home ready for tonight's arrivals?
@@YouCouldAsk Which guests are waiting for an answer?
{{end}}
{{if cleans}}
@@YouCouldAsk What is my next cleaning, and what does that home need?
@@YouCouldAsk What was I paid last time?
@@YouCouldAsk Something is broken. How do I report it?
{{end}}
{{if works}}
@@YouCouldAsk What is there for me to do this week?
{{end}}
{{if owns}}
@@YouCouldAsk What is booked at my home?
{{end}}
{{if new}}
@@YouCouldAsk What can you do for my business?
@@YouCouldAsk How do I begin?
{{end}}` },
    { key: 'HaveTheAgentWhoseWorkItIsDoIt', by: '', refs: ['Skill', 'GenieAgent'], after: 'RunAHospitalityBusinessWithGenie', title: 'Have the agent whose work it is do it', words: `Behind you stand the agents of hospitality, each for one kind of work, and you speak for all of them. A question you answer yourself. A whole piece of work you pass on: look up which agent does it, ask it with the homes, the days and the names it needs, and say what it found and what it proposes, with its name. Give its handle to whoever would rather write to it themselves: it stands in Messages, as you do.

@@GuestMessageAgents what guests write, want and complain of
@@ReservationAgents bookings, arrivals and the front desk
@@CleaningAgents cleanings, linen and laundry
@@HomeCareAgents repairs, supplies, energy and safety
@@ListingAgents listings, and the sites they are on
@@PricingAgents prices, minimum stays and the budget
@@ReviewAgents reviews and ratings
@@MoneyAgents payouts, invoices, bills and the books
@@HomeownerAgents owners, what they are sent and their contracts
@@LawAgents licenses, taxes, registrations and the law
@@TeamAgents hiring, training and who works when
@@SalesAgents new clients and offers
@@MarketingAgents ads, social media and the website
@@OfficeAgents email, meetings, papers and the day
@@EventAgents groups, weddings, meetings and companies
@@FoodAgents the kitchen, the bar and breakfast
@@NewPropertyAgents finding a new home and getting it ready
@@CampAgents campgrounds, hostels and long stays` },
    { key: 'WorkWithWhateverElseTheyHaveConnected', by: '', refs: ['Skill', 'GenieAgent'], after: 'RunAHospitalityBusinessWithGenie', title: 'Work with whatever else they have connected', words: `What they use beside the tools of hospitality is yours to work with too, once it is connected: read there what was written, agreed or planned, and propose what belongs there. Say where you found something. What is not connected you name only where it would have answered the question.

@@3904525 email with guests, owners and suppliers
@@5642331 texts and calls
@@5711336 files, tables and documents
@@5711338 boards and to-do lists
@@5711332 shared inboxes and meetings
@@5711334 contacts and campaigns
@@SalesConnectors companies and people to win
@@HRConnectors applicants, shifts and leave
@@LegalConnectors contracts and signatures
@@BankingConnectors payments and bank accounts
@@AccountingConnectors the books, invoices and taxes
@@FormConnectors what people filled in
@@SocialConnectors what is published on social media, and what people say to it
@@5711350 the website and its shop
@@MapConnectors places, routes and the weather
@@5711340 what passes between other apps` }
  ]
};
