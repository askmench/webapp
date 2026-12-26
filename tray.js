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
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'WhatOneIntentMaySet', name: 'What One {Intent} May Set', named: 'Post', cover: 'far fa-sliders', under: [['AISettingsMenus', 8]], bio: "The settings {an intent} may say for itself, by referencing one of their choices, or an amount with its number beside it. What it says holds for that {intent} alone, over what its writer chose in {AI Settings}. A setting taken off this list is its {member}'s alone, as a budget for a month and who may ask are." },
    { handle: 'WhatAgentsMayOnlyLower', name: 'What {Agents} May Only Lower', named: 'AIAgents', cover: 'far fa-arrow-down-short-wide', under: [['AISettingsMenus', 9]], bio: "Of what one {intent} may set, what {an intent} written by {an agent}, or with a key, may only ask less of than its {member} allows. Of a setting whose choices have a number, less is the lower number. Of any other, each choice allows less than the one before it." },
  ],
  /** @type {any[][]} */ links: [
    ['WhatOneIntentMaySet', 'AIRouting', 1],
    ['WhatOneIntentMaySet', 'AIFallback', 2],
    ['WhatOneIntentMaySet', 'AIResponseDelay', 3],
    ['WhatOneIntentMaySet', 'AIAnswerLength', 4],
    ['WhatOneIntentMaySet', 'AIReasoningEffort', 5],
    ['WhatOneIntentMaySet', 'AIAnswerTimeout', 6],
    ['WhatOneIntentMaySet', 'AIRetry', 7],
    ['WhatOneIntentMaySet', 'AIFollowUps', 8],
    ['WhatOneIntentMaySet', 'AIActions', 9],
    ['WhatOneIntentMaySet', 'AIMedia', 10],
    ['WhatOneIntentMaySet', 'AIAnswerEmail', 11],
    ['WhatOneIntentMaySet', 'AIConnectionsLine', 12],
    ['WhatOneIntentMaySet', 'ContextDepth', 13],
    ['WhatOneIntentMaySet', 'AIBudgetAnswer', 14],
    ['WhatOneIntentMaySet', 'AIMaxModels', 15],
    ['WhatAgentsMayOnlyLower', 'AIActions', 1],
    ['WhatAgentsMayOnlyLower', 'AIMedia', 2],
    ['WhatAgentsMayOnlyLower', 'AIFollowUps', 3],
    ['WhatAgentsMayOnlyLower', 'ContextDepth', 4],
    ['WhatAgentsMayOnlyLower', 'AIBudgetAnswer', 5],
    ['WhatAgentsMayOnlyLower', 'AIMaxModels', 6],
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'AIFeatures', was: "that is good enough for it, unless you choose one here.", now: "that is good enough for it, unless you choose one here. How good that has to be, in percent of the best of yours, is the number beside each." },
    { intent: 'SetOnceHowAIWorksForYou', was: "One {intent} can always say otherwise for itself.", now: "One {intent} can say otherwise for itself, but for the budgets, the quiet hours and who may ask." },
    { intent: 'CompareEveryAIModel', was: "- New {models} are looked for every day, and prices are read again.", now: "- New {models} are looked for every day, and prices are read again. A new one goes on the list its name belongs on: for answers, for pictures or for video." },
    { intent: 'ConnectAServiceAndSetItsLimits', was: "- Once saved, a key or a password is shown to nobody.", now: "- To connect {an AI model}, the window leads you to the page where its maker gives you a key. Once saved, a key or a password is shown to nobody." },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
