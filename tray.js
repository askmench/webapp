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
    { handle: 'MassEditLinksShow', name: 'What Mass Edit Links shows', cover: 'fas fa-filter', under: [['EntitiesMenus', 6]], bio: 'What the window that changes the values of {an entity}\'s {links} can be narrowed to, where both templates and scheduled {tasks} reference the {entity}. It opens on the first.' },
    { handle: 'MassEditLinksShowTemplates', name: 'Templates', cover: 'far fa-copy', under: [['MassEditLinksShow', 1]], bio: '{Tasks} with no day that are given to nobody: the ones others are made from.' },
    { handle: 'MassEditLinksShowScheduled', name: 'Scheduled', cover: 'far fa-calendar-check', under: [['MassEditLinksShow', 2]], bio: '{Tasks} that start or are due on a day, such as a booked cleaning.' },
    { handle: 'MassEditLinksShowAll', name: 'All', cover: 'fas fa-list-ul', under: [['MassEditLinksShow', 3]], bio: 'Every {intent} that references the {entity} and that you may change.' },
  ],
  // what a lead would be: the kinds of person that People has a tab for
  /** @type {any[][]} */ links: [['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4]],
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
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
