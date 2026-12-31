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
    { handle: 'IconWindowMaximize', name: 'Window', cover: 'far fa-window-maximize', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    // which listings are a whole home, for what homes earned (apps/5699101.earns.js)
    { handle: 'RoomTypesOfAWholeHome', name: 'Room Types of a Whole Home', cover: 'far fa-house-chimney', under: [['Earn', 1]], bio: '{A listing} of one of these is a whole home. What homes earned is worked out of those alone, for the page that asks an owner about theirs and for {agents} that make an estimate: a room in a home earns far less, and says nothing of one.' },
    // an agent that was given an AI model answers whoever asks it (apps/7694826.js)
    { handle: 'DollarsAnAgentSpendsOnOthers', name: 'Dollars an Agent Spends on Others', cover: 'far fa-hashtag', under: [['AgentLimits', 31, '50']], bio: 'What others ask of {an agent} may cost whoever gave it {an AI model} this much in any 30 days, in US dollars. They may choose another amount on the page of the {agent}.' },
    { handle: 'MayPayForAgents', name: 'Pay for an Agent', cover: 'far fa-hand-holding-dollar', under: [['KeyActions', 37]], bio: 'Give an {agent} an {AI model} of theirs, so that it answers whoever asks it and nobody needs one of their own: an {agent} they made, or, for whoever may change any {intent}, one everybody may ask. They set the most that may cost them in 30 days, and can read what was asked and what it answered.' },
    { handle: 'AnswersADayFromAnAgent', name: 'Answers a Person Gets a Day From an Agent', cover: 'far fa-hashtag', under: [['AgentLimits', 32, '30']], bio: 'How many answers one person gets in 24 hours from {an agent} that somebody else pays for, so that nobody uses it up for everybody else.' },
    // the views a member made for themselves in Messages (apps/3541686.views.js), and what waits in At Work, an app by itself now (apps/7887041.js)
    { handle: 'MessagesViews', name: 'Views of {Messages}', cover: 'far fa-filter', under: [['PrivateValues']], named: 'Messages', bio: 'The tabs {a member} made for themselves in {Messages}, with the plus beside Pending, Done and Snoozed: what each is called, and which {conversations} it shows. {A private value}, for that {member} alone.' },
    { handle: 'ViewsOfMessages', name: 'Views of {Messages} at Most', cover: 'far fa-hashtag', under: [['PageLimits', 93, '20']], named: 'Messages', bio: 'How many views of their own {a member} may make in {Messages}.' },
    { handle: 'CharactersInTheNameOfAView', name: 'Characters in the Name of a View', cover: 'far fa-hashtag', under: [['PageLimits', 94, '40']], bio: 'How long the name of a view of {Messages} may be: it stands on a tab.' },
    { handle: 'CountWhatWaitsForYou', name: 'What waits for your word', cover: 'far fa-list-check', under: [['NumbersThatWait', 4]], bio: 'The lines under Waits for You in At Work: a change to say yes to, an answer that broke off, somebody who asks to join {a space} you run, {an agreement} to sign.' },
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
  /** @type {any[][]} */ links: [
    // the three pages of Leads that need no account are apps, as every page is that this code draws
    ['apps', 'Join'], ['apps', 'Earn'], ['apps', 'GuestList'], ['InputsNothing', 'Join'], ['InputsNothing', 'Earn'], ['InputsNothing', 'GuestList'],
    ['RoomTypesOfAWholeHome', 'RoomTypeEntireHomeApt', 1],
    // the tabs of Messages say how a conversation stands, and At Work, which was one of them, is an app by itself
    ['MessagesTabs', 'MessagesPending', 1], ['MessagesTabs', 'MessagesDone', 2], ['MessagesTabs', 'MessagesSnoozed', 3], ['apps', 'AtWork'], ['AppsEveryDay', 'AtWork', 3], ['RequireMemberApps', 'AtWork'], ['InputsNothing', 'AtWork'], ['CountWhatWaitsForYou', 'AtWork', 1]
    ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [
    // the tabs Messages had before
    ['MessagesTabs', 'MessagesTalks'], ['MessagesTabs', 'AtWork'],
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840]],
  /** @type {any[][]} */ moved: [['MessagesStatus', 'MessagesAll', 3, 5]],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // each field of a letter has a line of its own, as the action that mails one asks (apps/7994493.js)
    { intent: 'SendALetterOnceApproved', was: 'from_street, from_unit, from_city, from_state, from_zip, from_country: their address, in the same way. A letter to another country than the United States has to come from an address in the United States', now: 'from_street: their number and street. A letter to another country than the United States has to come from an address in the United States\nfrom_unit: their apartment or floor\nfrom_city: their city\nfrom_state: in the United States and Canada, in two letters\nfrom_zip: their zip or postal code\nfrom_country: in two letters. Without it, US' },
    // the agent of Talk To Genie goes by the name it is called by, and answers whoever asks it with an AI model it was given (apps/7694826.js)
    { handle: 'GenieAgent', to: 'TalkToGenie' },
    { handle: 'AskedWithSharedKey', was: 'one shared with {a space}.', now: 'one shared with {a space} or given to {an agent}.' },
    { handle: 'AIBudgetMonthly', was: 'Left empty, there is no limit.', now: 'Left empty, there is no limit. Said of {an agent}, it is the most that what others ask of it may cost whoever pays for it.' },
    { intent: 'KnowWhatAnAIModelIsShown', was: 'and to whoever pays for it with a key they share.', now: 'and to whoever pays for it, with a key they share with {a space} of yours or gave to the {agent} that answers.' },
    { intent: 'LetMembersBringTheirOwnAI', by: '', was: 'Every question to an AI is asked with the key of the member it is asked for.', now: "Every question to an AI is asked with the key of the {member} it is asked for, or with one that another {member} shares with their {space} or gave to the {agent} that answers. It is never the site's own." },
    // of what Marketplace holds, these three say how many skills they have
    { intent: 'OpenTheAppsYouNeed', was: '- Each of them says how many {skills} it has', now: '- Each {app}, {connector} and {agent} says how many {skills} it has' },
    // a menu of an app, by the handles the two were born with
    { handle: 'SourceReadsDropdown', was: 'on an interface listed', now: 'on {an app} listed' },
    { handle: 'IdeaReadsDropdown', was: 'on an interface listed', now: 'on {an app} listed' },
    // Messages opens on what is pending, with done and snoozed beside it and the views a member made; whatever else narrows it stands under Filters; and At Work is an app by itself
    { handle: 'MessagesTabs', was: 'The two sides of Messages: the conversations, and what is at work for you.', now: 'How a {conversation} stands: pending, done or snoozed. {Messages} opens on what is pending. After these stand the views each {member} made for themselves.' },
    { handle: 'MessagesStatus', was: 'Which conversations Messages lists: the ones still pending, the ones marked done, or all of them.', now: 'Which {conversations} a view of {Messages} shows: the ones still pending, the ones that are done, the ones that are snoozed, or all of them.' },
    { handle: 'MessagesAll', was: 'Every conversation, pending and done.', now: 'Every {conversation}: pending, done and snoozed.' },
    { handle: 'MessagesSnoozed', was: 'Conversations snoozed: done until the time they come back, then pending again, and unread.', now: '{Conversations} snoozed until a time you chose: then they are pending again, and unread.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: '- Your teammates are listed beside the conversations and in New message, one press from a chat.', now: '- Press New {message} and your teammates are offered, one press from a chat.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: '- Choose a project over the list and you see what belongs to it:', now: '- Choose {a space} under Filters and you see what belongs to it:' },
    { intent: 'AnswerEveryoneFromOneInbox', was: '- What asks for you is Pending: a guest or a member who spoke last, a task you were given, a review. It is done once you answer it, or say it is done. You can mark it unread again, snooze it, flag it, star it, or give it to somebody.', now: '- {Messages} opens on Pending, which is what asks for you: {a guest} or {a member} who spoke last, {a task} you were given, {a review}. It goes to Done once you answer it, or say it is done, and to Snoozed until the time you choose. You can mark it unread again, flag it, star it, or give it to somebody.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: '- Narrow the list by whom you talk with, day, property, kind, or who has it, and group it the same ways. Choose several conversations to change them at once.', now: '- Filters narrows the list by {space}, whom you talk with, day, {listing}, kind, or who has it, and groups it the same ways. Choose several {conversations} to change them at once.\n- Press the plus beside the tabs to make a view of your own: a name, and what it shows, such as one {space} or what is unread. It is a tab from then on, on every device, for you alone.' },
    { intent: 'SeeWhatWaitsForYou', was: 'What is being done for you stands in its other tab.', now: 'What is being done for you stands in an {app} of its own, @AtWork.' },
    { intent: 'HearWhatConcernsYou', was: 'Press Tell this device in At Work, the other tab of Messages, and', now: 'Press Tell this device in @AtWork, and' },
    { intent: 'ChooseWhatMenchEmailsYou', was: 'The foot of At Work, a tab of Messages, lists', now: 'The foot of @AtWork lists' },
    { intent: 'ReadAnAnswerWhileItIsWritten', was: 'stands in one list: At Work, in Messages.', now: 'stands in one list, @AtWork.' },
    { intent: 'SeeWhichConversationsWait', by: '', was: 'state: waiting, done or all: waiting unless said', now: 'state: waiting, done, snoozed or all: waiting unless said' },
    // a task names its administrators, who say who has it as whoever wrote it does
    { intent: 'GiveWorkAndSeeItDone', was: 'who reads it and who has it are changed by whoever wrote it, and by whoever runs its project or a project above that one.', now: 'who reads it and who has it are changed by whoever wrote it, by whoever it names as its {administrator} with _@ before their name, and by whoever runs its {space} or {a space} above that one. Nobody else takes {a task} from somebody who has it.' },
    { handle: 'UnassignedTasks', was: 'A task is given to the members it names with _@; one that names none', now: '{A task} is given to the {members} it names with +@; one that names none' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What a person changed stays: a title somebody gave, a task somebody cancelled.', now: '- Each stands in the {space} its {listing} names, and is given to whoever that {listing} names beside it. Where it names the {space} alone, the cleaning is nobody\'s yet, and whoever in the {space} wants it takes it.\n- What a person changed stays: a title somebody gave, the day it is due, who has it, {a task} somebody cancelled.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'Every project has both of its own, and Unassigned shows what nobody has taken yet.', now: 'Every {space} has both of its own, and Unassigned shows what nobody has taken yet.\n- What nobody has taken in {a space} you are in stands in your own list too, under what you have to do. One press takes it, and from then on it is yours.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'everyone in its project is told in Messages, and one press takes it.', now: 'everyone in its {space} is told in {Messages}, and one press takes it. On {a site} with {an agent} that welcomes you, that {agent} tells them by email and on their phone too, and again when {a task} nobody took starts soon.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'TellAProjectWhatNobodyTook', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Tell {a space} of the {tasks} nobody took', words: '{A task} that is given to {a space} and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the {agent} of the {site} tells everybody in that {space}: by email, on the phone or computer they chose, and in {Messages}, with a button to take it. @@HoursBeforeAFreeTaskIsTold says how long before, and nobody is told at night. It is the same {agent} that welcomes them on that {site}. Where the {site} chose none, nobody is told.\n\n@@Loops 300\n@@JobFreeTasks' }
  ]
};
