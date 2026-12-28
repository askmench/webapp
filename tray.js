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
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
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
    // Genie Scorecard (apps/7970735.js): what is said of what Genie AI did, how far back it looks, when a topic is ready to go out alone, and what became of an answer
    { handle: 'ScorecardMenus', name: 'Genie Scorecard menus', cover: 'far fa-list-tree', named: 'GenieScorecard', under: [['Menus', 43]], bio: 'Every menu, filter, column and name that {Genie Scorecard} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'ScorecardDays', name: 'How far back the scorecard looks', cover: 'far fa-calendar-range', under: [['ScorecardMenus', 1]], bio: 'How far back {Genie Scorecard} may look, each entry so many days, as its link says.' },
    { handle: 'ScorecardFigures', name: 'What the scorecard says', cover: 'far fa-table-columns', under: [['ScorecardMenus', 2]], bio: 'What {Genie Scorecard} says of what {Genie AI} did, all of it together and topic by topic, in this order.' },
    { handle: 'ScorecardRead', name: '{Messages}', cover: 'far fa-message', under: [['ScorecardFigures', 1]], bio: 'How many {messages} of {guests} {Genie AI} read. It writes an answer where {a skill} of the {space} fits.' },
    { handle: 'ScorecardByItself', name: 'By itself', cover: 'far fa-paper-plane', under: [['ScorecardFigures', 2]], bio: 'How many answers {Genie AI} sent with nobody reading them first.' },
    { handle: 'ScorecardRight', name: 'Right', cover: 'far fa-badge-check', under: [['ScorecardFigures', 3]], bio: 'Of the answers somebody looked at, how many were right: sent as they were written, or said to be right. One that was changed or set aside was not.' },
    { handle: 'ScorecardSure', name: 'Sure', cover: 'far fa-gauge', under: [['ScorecardFigures', 4]], bio: 'How sure {Genie AI} was of its answers, on average.' },
    { handle: 'ScorecardAskedAgain', name: 'Asked again', cover: 'far fa-rotate', under: [['ScorecardFigures', 5]], bio: 'How many answers did not settle it: what the {guest} wrote next was about the same.' },
    { handle: 'ScorecardCost', name: 'Cost', cover: 'far fa-coins', under: [['ScorecardFigures', 6]], bio: 'What the {AI model} took for reading them, in US dollars, with the key of whoever turned reading on.' },
    { handle: 'ScorecardMayGoAlone', name: 'Goes out alone', cover: 'far fa-toggle-on', under: [['ScorecardFigures', 7]], bio: 'Whether answers about this go to the {guest} with nobody reading them first. Whoever runs the {space} says so.' },
    { handle: 'AnswersBeforeATopicGoesAlone', name: 'Answers Looked at before a Topic Goes Out Alone', cover: 'far fa-hashtag', under: [['HospitalityLimits', 115, '10']], bio: 'How many answers of {Genie AI} about one topic somebody has to have looked at, until {Genie Scorecard} says that the topic is ready to go out alone.' },
    { handle: 'PercentRightForATopicToGoAlone', name: 'Percent Right for a Topic to Go Out Alone', cover: 'far fa-hashtag', under: [['HospitalityLimits', 116, '90']], bio: 'How many of a hundred of those answers have to be right, until {Genie Scorecard} says that the topic is ready to go out alone.' },
    { handle: 'GenieAnswerChanged', name: 'Changed, Then Sent', cover: 'far fa-pen', under: [['WhatLinksSay', 13]], bio: 'What {Genie AI} wrote for {a guest} was changed by a person, and then sent.' },
    { handle: 'GenieDraftWasGood', name: 'The Answer Was Right', cover: 'far fa-thumbs-up', under: [['WhatLinksSay', 18]], bio: 'Somebody who reads the {conversation} says that what {Genie AI} wrote for the {guest} was right.' },
    { handle: 'GenieDraftWasNotGood', name: 'The Answer Was Not Right', cover: 'far fa-thumbs-down', under: [['WhatLinksSay', 19]], bio: 'Somebody who reads the {conversation} says that what {Genie AI} wrote for the {guest} was not right.' },
    { handle: 'CountHowOftenGenieIsRight', name: 'Of the answers of {Genie AI} somebody looked at in 30 days, the share that was right', cover: 'far fa-hashtag', under: [['NumbersOfHowMany']], bio: 'Of the answers {Genie AI} wrote in the last 30 days and somebody looked at, how many of a hundred were right, as {Genie Scorecard} counts it.' },
  ],
  /** @type {any[][]} */ links: [
    ['apps', 'GenieScorecard'], ['RequireMemberApps', 'GenieScorecard'], ['GenieAITabs', 'GenieScorecard', 4], ['CountHowOftenGenieIsRight', 'GenieScorecard'],
    ['ScorecardDays', 'HowFarBack1Week', 1, '7'], ['ScorecardDays', 'HowFarBack1Month', 2, '30'], ['ScorecardDays', 'HowFarBack3Months', 3, '90'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'GenieAITabsWaitingForYou', to: 'GenieWaiting' }, { handle: 'GenieAITabsHowItWorks', to: 'HowGenieWorks' },      // (their tabs have an address now)
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'SeeHowOftenGenieIsRight', title: 'See how often {Genie AI} is right, and let a topic go out alone', refs: ['GenieScorecard'], after: 'HaveGuestsAnsweredFromSkills',
      words: ['{Genie Scorecard}, a tab of {Genie AI}, says how it did with what your {guests} wrote: how many {messages} it read, how many it answered by itself, how often it was right, and what that cost.', '',
        '- An answer you send as it is counts as right. One you change or set aside does not. Open a topic to read its answers, and say of any of them whether it was right.', '- Topic by topic it says which are ready to go out alone: enough answers looked at, and nearly all of them right. How many, @@AnswersBeforeATopicGoesAlone and @@PercentRightForATopicToGoAlone say.',
        '- Whoever runs the {space} lets one topic out alone by its switch, and takes it back the same way. Everything else still waits for a person.', '- It also shows how right it was when it said it was sure, so you know how sure it has to be.'].join('\n') },
  ]
};
