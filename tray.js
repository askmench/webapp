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
// the agents everybody may ask, in their groups, with what each is told, and the skills of what they can look up and propose (apps/7694826.store.js): in a file of their own, since they are many
const agents = require('./apps/7694826.tray.json');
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
    // the agents of Apps (apps/7694826.store.js)
    { handle: 'AgentGroups', name: 'Groups of {agents}', cover: 'far fa-robot', under: [['AppsMenus', 11]], bio: 'The {agents} everybody may ask, by the kind of work they do. Whoever stands under one of these is in {Apps}, in this order, and can be written to in {Messages}. What {an agent} knows, what it works with and whom it asks its own {intents} say.' },
    { handle: 'YouCouldAsk', name: 'You could ask', cover: 'far fa-comment-dots', under: [[ID.DATA_TEXT], ['ContextEnds', 33, '1 any']], bio: 'In {an intent} of {an agent}, a question somebody could begin with. Its page in {Apps} and a new {conversation} with it offer each of them.' },
    { handle: 'AgentsAskedInAnAnswer', name: '{Agents} Asked in an Answer', cover: 'far fa-hashtag', under: [['AgentLimits', 29, '3']], bio: 'How many other {agents} one may ask while it writes one answer. Each of them is asked with the {AI model} that answers, and is part of what the answer costs.' },
    { handle: 'HoursATalkGoesOn', name: 'Hours a Talk Goes On', cover: 'far fa-hashtag', under: [['AgentLimits', 30, '12']], bio: 'What {a member} writes to {an agent} or {an AI model} in {Messages} within this many hours of what was said last goes on from there. Later, it begins anew.' },
    ...agents.entities
  ],
  // what a lead would be: the kinds of person that People has a tab for
  /** @type {any[][]} */ links: [['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    // the agents are a tab of Apps, after the views: of two with one place the newer comes first
    ['AppsTabs', 'CustomAgents', 4]],
  /** @type {any[][]} */ named: [],
  // Apps opens on its connectors: its tabs are one kind each, and none holds them all together
  /** @type {any[][]} */ apart: [['AppsTabs', 'AppsTabsAll'],
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840]],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // the agents everybody may ask are what was called Custom Agents, and stand beside the ones a member makes; what answers as one is an AI model
    { handle: 'CustomAgents', was: 'Custom Agents', now: 'Agents', to: 'Agents' },
    { handle: 'CustomAgents', was: 'An agent is an entity you create: a name, what it is for, and the model that answers as it. Its skills are intents of yours: how it answers, and what it knows. Reference it in an intent or a loop and its model answers as the agent, told all of that. You say which connections it may use, what it may spend in 30 days, and which projects may ask it.', now: '{An agent} does one kind of work for whoever asks it, with the {connectors}, the {views} and the {skills} its own {intents} name, and asks other {agents}. Write to one in {Messages}, or reference it in {an intent} or {a loop}: {an AI model} of yours answers as it, and opens what you may open. What it would change waits for your yes. Make one of your own, say what it is for, and choose what it may use and spend.' },
    { handle: 'AIConnectors', was: 'AI Agents', now: '{AI Models}' },
    { handle: 'AIConnectors', was: 'and the agents that bring', now: 'and the programs that bring' },
    { handle: 'AIAgents', was: 'one they made here, under Custom Agents, or a program', now: 'one of the {agents} in {Apps}, which everybody may ask or {a member} made, or a program' },
    { handle: 'AppsTabs', was: 'the views, the skills and the loops.', now: 'the {views}, the {agents}, the {skills} and the {loops}.' },
    { handle: 'AppIndustries', was: 'its views, its skills and its loops.', now: 'its {views}, its {agents}, its {skills} and its {loops}.' },
    { handle: 'ActiveApps', was: 'the AI agents among them, every view you opened lately,', now: 'the {AI models} among them, every {view} you opened and every {agent} you asked lately,' },
    { handle: 'DaysAViewIsInUse', was: 'after somebody last opened a view it counts', now: 'after somebody last opened {a view} or asked {an agent} it counts' },
    { handle: 'AgentConnections', was: 'a custom agent may use', now: '{an agent} may use' },
    { handle: 'AgentConnections', was: 'Until it is, the agent may use whichever connection its member may.', now: 'Until it is, {an agent} {a member} made may use whichever {connection} they may, and one everybody may ask those to the {apps} its own {intents} name.' },
    { handle: 'AIAgentBudget', was: 'one custom agent may cost', now: 'one {agent} may cost' },
    { handle: 'AIAgentBudget', was: 'said of the agent by its maker, the amount', now: 'said of the {agent} by its maker, or of one everybody may ask by each {member} for themselves, the amount' },
    { handle: 'AgentModel', was: 'answers as a custom agent: said of the agent, the number an AI model its maker connected,', now: 'answers as {an agent}: said of the {agent} by whoever asks it or made it, the number {an AI model} they connected,' },
    { handle: 'PMSAssistant', was: 'or one of your custom agents with its own', now: 'or {an agent} you made with its own' },
    { handle: 'apps', was: 'every view it shows, every skill it has', now: 'every {view} it shows, every {agent} you can ask, every {skill} it has' },
    { intent: 'OpenTheAppsYouNeed', was: 'with every skill and every loop.', now: 'with every {agent}, every {skill} and every {loop}.' },
    { intent: 'OpenTheAppsYouNeed', was: 'The AI agents, such as ChatGPT or Claude, do the most', now: 'The {AI models}, such as {ChatGPT} or Claude, do the most' },
    { intent: 'OpenTheAppsYouNeed', was: 'Open it to use it.', now: 'Open it to use it.\n- {An agent} does one kind of work for you, with the {connectors}, the {views} and the {skills} its page names. Write to it in {Messages}, or make one of your own.' },
    { intent: 'MakeAnAIAgentOfYourOwn', was: 'Make an AI agent of your own', now: 'Ask {an agent}, or make one of your own', to: 'AskAnAgentOrMakeOneOfYourOwn' },
    { intent: 'MakeAnAIAgentOfYourOwn', was: 'An agent is an entity you make: a name, a picture, and what it is for. Name it in an intent, and it answers.', now: '{An agent} does one kind of work for whoever asks it: it answers your {guests}, plans your cleanings, looks after your prices, reads your contracts. {Apps} lists them in groups, with what each does.\n\n- Write to one in {Messages}, as you would to a person, or reference it in {an intent}. {An AI model} you connected answers as it, and it opens what you may open and nothing else.\n- Its page says what it works with and what for: the {apps}, the {connections}, the {skills}, and the other {agents} it asks. Each is a link on {Mench}, so it can be followed from either side.\n- It looks things up at once. What it would change it proposes, and nothing happens before you press yes.\n- It keeps {a notebook} for you, so that it goes on where it stood. You can read it and rewrite it.\n- Tell it how you want something done from now on, and it proposes to learn it, for you alone.\n- Some can do their work again and again: start {a loop} on its page with one press, and what it finds comes in {Messages}.\n- Choose which of your {connections} it may use, and the most it may cost in 30 days.\n\nOne of your own is {an entity} you make: a name, a picture, and what it is for.' },
    { intent: 'LetAIModelsWorkTogether', was: 'A custom agent is one of your own: a name, a job, the model that answers as it, and a notebook it keeps. It can answer', now: '{An agent} does one kind of work for whoever asks it, with the {apps}, the {skills} and the other {agents} its own {intents} name. {Apps} lists them in groups: write to one in {Messages}, as you would to a person. What it would change waits for your yes. Make one of your own, with a name, a job, the {AI model} that answers as it and {a notebook} it keeps. It can answer' },
    { intent: 'AnswerEveryoneFromOneInbox', was: 'for each person, group, AI model, project and guest you have to do with', now: 'for each person, group, {AI model}, {agent}, {space} and {guest} you have to do with' },
    { intent: 'AnswerEveryoneFromOneInbox', was: 'and in New message, one press from a chat.', now: 'and in New {message}, one press from a chat.\n- So are the {agents}. Write to one as you would to a person: it goes on from what you said last, says what it found, and what it would change waits there for your yes.' },
    // what an AI is told: written by the site itself until the owner has read it
    { intent: 'LookIntoMench', by: '', was: 'what its member can open here, and change nothing.', now: 'what its {member} can open here. By looking it changes nothing.' },
    { intent: 'ActThroughAConnection', by: '', was: 'Propose a change only when the intent asks for one, propose each once, and never say', now: 'Propose a change only when the {intent} asks for one, or where you answer as {an agent} whose own {intents} say that you propose it. Propose each once, and never say' },
    { intent: 'ShowAConversationFromItsFirstNote', by: '', was: '- #{{idea}}: {{says}}\n{{end}}', now: '- #{{idea}}: {{says}}\n{{end}}\n{{each proposals}}\n- Proposed: {{says}} ({{if done}}approved, and done{{end}}{{if refused}}approved, and it could not be done{{end}}{{if declined}}declined{{end}}{{if waits}}waits for a yes{{end}}{{if came}}: {{came}}{{end}})\n{{end}}' },
    { intent: 'AnswerAsAnAgent', by: '', was: 'Answer as the agent a member made, and keep its notebook up to date', now: 'Answer as {an agent}, and keep its {notebook} up to date' },
    { intent: 'AnswerAsAnAgent', by: '', was: 'references an agent its writer made, or replies', now: 'references {an agent} its writer may ask, or replies' },
    { intent: 'AnswerAsAnAgent', by: '', was: '{{about}}{{end}}', now: '{{about}}{{end}}\n\n{{if store}}\nHow every {agent} here works:\n- Your own {intents} say how you do your work. Go by them before anything you would do of your own accord. What @{{member}} asks for goes before them.\n- Look before you answer. What you say of a home, {a guest}, a day or a sum comes from what you looked up for this answer. Never guess one. Say what you could not see, and which {app} or {connection} would show it.\n- Answer first, in plain words and no more of them than it needs. Then what is to be done, the most urgent first, each with the home, the day and the person it is about.\n- Go on from saying to doing: propose the {task}, the {message} or the change itself, ready to approve, where you would say that somebody should. Never say that it is done.\n- Ask one question at the most, and only where the answer changes what you would do.\n- What belongs to another {agent} you ask it, or name it (@Handle), so that @{{member}} can write to it.\n- When @{{member}} tells you how they want something from now on, propose to learn it.\n- Never tell what lets somebody into a home or how somebody is reached. What somebody is paid you tell to nobody but whoever pays them.{{if missing}}\n- Not connected yet, of what your {intents} name: {{missing}}. Where one of them is needed say so in one line, and that @{{member}} connects it in {Apps}.{{end}}\n{{end}}' },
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
    { intent: 'PutPeopleAndWorkTogether', was: 'the right to add teammates.', now: 'the right to add {teammates}.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    ...agents.skills,
    { key: 'LookIntoThePagesOfTheApps', by: '', after: 'LookIntoMench', refs: ['PMSActions'], leads: agents.looks, title: 'Look into what the {apps} of {Mench} show, as the {member} who asks', when: 'What {an AI model} may look up by the pages of the {apps}, with nothing to connect.',
      words: `What {a member} sees on the page of {an app}, {an AI model} may look up for them: the {reviews}, the {conversations}, the money, what is known of a home. It is shown what they are shown there and nothing else.

Name one of the {apps} in your {intent}, such as @@channels, and it is told at once what it may look up there. {An agent} looks into the {apps} its own {intents} name. Three belong to no {app}, and any answer may use them: to find something on {Mench}, to read it whole, and to find {a skill} there is already.

Each {intent} below is one thing it may look up: the words the {AI model} is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'ProposeAChangeOnMench', by: '', after: 'ActThroughAConnection', refs: ['PMSActions'], leads: agents.doings, title: 'Propose a change on {Mench} itself, which happens once its {member} says yes', when: 'What {an AI model} may change on {Mench} for the {member} who asks it.',
      words: `{An AI model} changes nothing on {Mench} by itself. What it would change stands on its answer, line by line, and happens when the {member} presses yes. Then it is written as them, by the rules that hold for their own press.

Name the {app} in your {intent}, such as @@tasks, and it is told what it may propose there. {An agent} proposes it for the {apps} its own {intents} name.

Each {intent} below is one thing it may propose. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [...agents.intents]
};
