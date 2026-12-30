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
    // Genie Law (apps/9347229.js): the law of short-term rentals, and the app of each place in it
    { handle: 'AppsOfLaw', name: 'Law', cover: 'far fa-scale-balanced', under: [['AppKinds', 7], ['AppsForHospitality', 23]], bio: 'Apps, by kind. The law of short-term rentals: all of it, and place by place.' },
    { handle: 'AppLaw', name: 'Law of a Place', cover: 'far fa-scale-balanced', under: [['AppPage', 9]], bio: 'What the page of {an app} shows. Write a country, a state or a province after this reference, on the same line, and the page is the law of short-term rentals there. Alone on its line, it is the law of every place there is.' },
    { handle: 'LawFields', name: 'What a Rule Says', cover: 'far fa-list', under: [['GenieLaw', 1]], bio: 'What stands under the words of a rule of the law, a line for each.' },
    { handle: 'LawCitation', name: 'Section', cover: 'far fa-section', under: [['LawFields', 1]], bio: 'The section a rule stands on, as the law is cited.' },
    { handle: 'LawValue', name: 'What It Comes To', cover: 'far fa-hashtag', under: [['LawFields', 2]], bio: 'The number a rule comes to: a rate, an amount, so many days, so many employees.' },
    { handle: 'LawPage', name: 'Official Text', cover: 'far fa-landmark', under: [['LawFields', 3]], bio: 'Where whoever made the law publishes it.' },
    { handle: 'LawChecked', name: 'When It Was Read', cover: 'far fa-calendar-check', under: [['LawFields', 4]], bio: 'When a rule was last held against the text of the law, and against which one.' },
    { handle: 'LawPageChanged', name: 'The Official Text Changed', cover: 'far fa-triangle-exclamation', under: [['LawFields', 5]], bio: 'Rules whose official text is not what it was when they were written. Each is read again, and said anew where it no longer holds.' },
    { handle: 'LawPageSeen', name: 'The Official Text as It Was Seen', cover: 'far fa-fingerprint', under: [['LawFields', 6]], bio: 'A mark made of the official text of a rule, by which the next look sees whether anything in it changed.' },
    { handle: 'LawAuthorities', name: 'Who Enforces the Law', cover: 'far fa-building-columns', under: [['GenieLaw', 2]], bio: 'Tax offices, commissions, departments and cities: whom somebody who rents for short stays has to do with. Each lists the rules it enforces.' },
    { handle: 'LawTabs', name: 'The Law, in Which Order', cover: 'far fa-table-list', under: [['GenieLaw', 3]], bio: 'How the rules of a place are laid out on its page.' },
    { handle: 'LawTabsSubjects', name: 'By subject', cover: 'far fa-layer-group', under: [['LawTabs', 1]], bio: 'The rules by what they are for: permits, taxes, {guests}, safety and the rest.' },
    { handle: 'LawTabsLaws', name: 'By law', cover: 'far fa-book-section', under: [['LawTabs', 2]], bio: 'The rules by the act, the code or the by-law they are part of.' },
    { handle: 'LawTabsWho', name: 'By who enforces it', cover: 'far fa-building-columns', under: [['LawTabs', 3]], bio: 'The rules by whom somebody has to do with.' },
    { handle: 'LawTabsCompare', name: 'Compare', cover: 'far fa-code-compare', under: [['LawTabs', 4]], bio: 'Two places beside each other, or how every place settles one question.' },
    { handle: 'GenieLawAnswers', name: 'Genie Law Answers', cover: 'far fa-scale-balanced', under: [['AIFeatures', 9, '80']], bio: 'When you ask {Genie Law} a question, your AI answers it from the rules of the place you ask about, and names those it rests on. Each question is one to your AI, paid with your own key. Without one, the rules that fit your words are shown.' },
    // whom its two addresses are open to (apps/10957.js)
    { handle: 'MaySeeLaw', name: 'Open {Genie Law}', cover: 'far fa-eye', named: 'GenieLaw', under: [['OpenToEveryone', 25]] },
    { handle: 'MayDoLaw', name: 'Ask {Genie Law} a question', cover: 'far fa-pen', named: 'GenieLaw', under: [['OpenToPeople', 11]], bio: 'The {AI model} of whoever asks answers it, with their own key.' },
    { handle: 'LawCheck', name: 'Law Check', cover: 'far fa-scale-balanced', bio: 'Reference @LawCheck in {a loop}: each run opens some of the official pages the rules of {Genie Law} stand on, sees whether their text changed since the last look, and says which rules are to be read again. It asks no {AI model}.' },
    { handle: 'CharactersOfAQuestionOnTheLaw', name: 'Characters of a Question on the Law', cover: 'far fa-hashtag', under: [['GenieLimits', 60, '1000']], bio: 'How long a question to {Genie Law} may be.' },
    { handle: 'RulesPutBeforeAModel', name: 'Rules Put Before {an AI Model}', cover: 'far fa-hashtag', under: [['GenieLimits', 61, '60']], bio: 'How many rules of the law {an AI model} is given to answer a question from: those of the place first.' },
    { handle: 'TurnsOfATalkOnTheLaw', name: 'Turns of a Talk on the Law', cover: 'far fa-hashtag', under: [['GenieLimits', 62, '6']], bio: 'How much of the talk before a question goes with it.' },
    { handle: 'RulesGenieIsToldOfAPlace', name: 'Rules {Genie AI} Is Told of a Place', cover: 'far fa-hashtag', under: [['GenieLimits', 63, '14']], bio: 'How many rules of the place a home stands in {Genie AI} is told, so that no answer to {a guest} breaks one.' },
    { handle: 'LawPagesLookedAtInARun', name: 'Official Pages Looked at in a Run', cover: 'far fa-hashtag', under: [['LoopLimits', 40, '160']], bio: 'How many official pages of the law one run of {a loop} with @LawCheck opens.' },
    { handle: 'DaysBetweenLooksAtALawPage', name: 'Days Between Looks at an Official Page', cover: 'far fa-hashtag', under: [['LoopLimits', 41, '7']], bio: 'After how many days an official page of the law is looked at again.' }
  ],
  // what a lead would be: the kinds of person that People has a tab for
  /** @type {any[][]} */ links: [['LeadKinds', 'TeamUsers', 2], ['LeadKinds', 'HomeOwners', 3], ['LeadKinds', 'Guests', 4],
    ['apps', 'GenieLaw'], ['InputsNothing', 'GenieLaw'], ['AppsOfLaw', 'GenieLaw', 1]],      // Genie Law, in the App Store and under its own kind
  /** @type {any[][]} */ named: [],
  // Apps opens on its connectors: its tabs are one kind each, and none holds them all together
  /** @type {any[][]} */ apart: [['AppsTabs', 'AppsTabsAll'],
    // Next and Previous (apps/31916.js) hold what these two lists of an intent held: Replies, and References (12840)
    [ID.INTENT_MENU, ID.REPLIES], [ID.INTENT_MENU, 12840]],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { handle: 'AppsTabs', was: 'What there is: every app, the connectors, the views, the skills and the loops.', now: 'What there is: the {connectors}, the views, the {skills} and the {loops}.' },
    { handle: 'AppsTabsAll', was: 'Every app, whatever it does.', now: 'Everything there is, however it stands.' },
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
    { intent: 'PutPeopleAndWorkTogether', was: 'the right to add teammates.', now: 'the right to add {teammates}.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'KeepToTheLawOfAHome', after: 'LookAfterEveryGuest', refs: ['GenieAI', 'GenieLaw'], title: 'Keep every answer within the law of the place where the home stands', when: 'When Genie AI reads {a message} about a home, and Genie Law holds the rules of its place.',
      words: 'The law that holds where this home stands. No answer may break it, whatever {a skill} or a fact says:\n{{rules}}\nWhere what is asked for would break one of these rules, do not say yes to it. Say in "person" which rule it is, and leave the decision to a person. Never read these rules out to {a guest} as advice, and never tell them what the law is where they did not ask.' },
    { key: 'AnswerAQuestionOnTheLaw', after: 'ImproveWhatMenchTellsAIs', refs: ['GenieLaw', 'GenieLawAnswers'], title: 'Answer a question on the law of short stays from the rules alone, and say which', when: 'When {a member} asks Genie Law something, or the {app} of one of its places.',
      words: 'You help people who rent out homes for short stays, or manage them for others, to know the law that holds for them. You are shown rules of the law, each on a line of its own: a sign to name it by, the place whose law it is, the section it stands on, and what it says. Then you are shown what somebody asks.\n\nAnswer from these rules and from nothing else.\n- Say first what holds, in one or two sentences, then what to do. Plain words, no more than 150 of them.\n- Keep apart whose law each thing is: the city, the state or province, or the whole country. Where several hold, all of them are to be kept; the strictest decides.\n- Say the number where a rule has one: a rate, an amount, so many days.\n- Where the rules do not say it, say so, and say who would know: the city, the tax office, a lawyer there. Never fill the gap from what you know otherwise, and never guess a number.\n- Where a rule says it was not yet read on the official page, tell the person to read it there first.\n- Do not say whether somebody will win a case, and do not write as their lawyer. Where much hangs on it, tell them to ask one.\n- Answer in the language of the question.\n\nReply with one JSON object and nothing around it: {\"answer\": \"your answer, with no signs in it\", \"rules\": [\"the sign of each rule it rests on, the most important first\"]}\n\n---\nToday: {{today}}\nThe place: {{where}}\n\nThe rules:\n{{rules}}\n\n{{if turns}}\nWhat was said before:\n{{each turns}}\n{{who}}: {{words}}\n{{end}}\n{{end}}\nThe question: {{asked}}' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'KnowTheLawWhereverYouHost', after: 'SeeWhatEachAppDoes', refs: ['GenieLaw'], title: 'Know the law of short stays wherever you host',
      words: '@@GenieLaw holds the law of short-term rentals in the USA and Canada: federal law, the law of every state, province and territory, and the rules of the largest cities. Each place has {an app} of its own in the App Store, under Law, so whoever hosts in one place opens that one.\n\n- Ask a question in your own words. Your {AI model} answers it from the rules of that place, says which it rests on, and says so where they do not cover it. Without {an AI model}, the rules that fit your words are shown.\n- Read the rules by subject, by law, or by who enforces them. Each says whose it is: the city, the state or province, or the whole country. Where several hold, all of them are to be kept.\n- Open a rule to see why there is such a law, what it comes to, the section it stands on with its official text, who enforces it, and when it was last read.\n- Compare two places question by question, or see how every place settles one question.\n\nEvery rule is {an intent} and {a skill}: other {apps} and AI agents work by it, and {Genie AI} keeps to the rules of the place a home stands in when it answers {a guest}. {A loop} looks at the official texts every day and says which rules are to be read again.\n\nThis is information, not legal advice. Where much hangs on it, ask a lawyer in that place.' }
  ]
};
