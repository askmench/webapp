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
    // what a change sets off, and what is done then (setsoff.js)
    { handle: 'WhatAChangeSetsOff', name: 'What a Change Sets Off', cover: 'far fa-diagram-next', under: [['MENCHPlatform', 47]], bio: 'What can happen on {Mench}, and under each what is done then, in this order. Take one off a list and it is done there no more. Place it under another and it is done there too.' },
    { handle: 'WhenAnIntentIsWritten', name: '{An Intent} Is Written', cover: 'far fa-pen', under: [['WhatAChangeSetsOff', 1]], bio: 'Somebody published {an intent} or a {reply}, on the {site} or through the {API}.' },
    { handle: 'WhenAnIntentIsChanged', name: '{An Intent} Is Changed', cover: 'far fa-pen-to-square', under: [['WhatAChangeSetsOff', 2]], bio: 'Somebody edited {an intent}. Only what the edit added counts.' },
    { handle: 'WhenManyIntentsAreChanged', name: 'Many {Intents} Are Changed at Once', cover: 'far fa-layer-group', under: [['WhatAChangeSetsOff', 3]], bio: 'Each of the {intents} a mass update changed. Only what it added counts.' },
    { handle: 'WhenAMessageIsSent', name: '{A Message} Is Sent', cover: 'far fa-comment', under: [['WhatAChangeSetsOff', 4]], bio: 'Somebody sent {a message} to one {member} or to several.' },
    { handle: 'WhenATaskIsWritten', name: '{A Task} Is Written', cover: 'far fa-square-check', under: [['WhatAChangeSetsOff', 5]], bio: 'Somebody made {a task}, or a copy of one.' },
    { handle: 'WhenATaskIsChanged', name: '{A Task} Is Changed', cover: 'far fa-pen-ruler', under: [['WhatAChangeSetsOff', 6]], bio: 'The title or the {steps} of {a task} were changed. Only what the change added counts.' },
    { handle: 'WhenACommentIsWritten', name: '{A Task} Gets a Comment', cover: 'far fa-comment-dots', under: [['WhatAChangeSetsOff', 7]], bio: 'Somebody commented on {a task}.' },
    { handle: 'WhenAGuestWrites', name: '{A Guest} Writes', cover: 'far fa-comment-question', under: [['WhatAChangeSetsOff', 8]], bio: '{A message} of {a guest} came in through a {PMS}.' },
    { handle: 'WhenAnAIModelIsDone', name: '{An AI Model} Is Done', cover: 'far fa-circle-check', under: [['WhatAChangeSetsOff', 9]], bio: '{An AI model} answered, or waits for the word of whoever asked it.' },
    { handle: 'WhenASpendAlertIsDue', name: 'A Spend Alert Is Due', cover: 'far fa-coins', under: [['WhatAChangeSetsOff', 10]], bio: 'What a {member} spends on {AI models} came near the most they set.' },
    { handle: 'WhenAConnectorIsRequested', name: '{A Connector} Is Requested', cover: 'far fa-plug', under: [['WhatAChangeSetsOff', 11]], bio: 'Somebody asked for {a connector} that is not built yet.' },
    { handle: 'WhenAConnectorIsDecided', name: 'A Request for {a Connector} Is Decided', cover: 'far fa-gavel', under: [['WhatAChangeSetsOff', 12]], bio: '{An administrator} approved a request for {a connector}, or declined it.' },
    { handle: 'AskTheAIItNames', name: 'Ask the {AI Models} It Names', cover: 'far fa-microchip-ai', under: [['WhenAnIntentIsWritten', 1], ['WhenAnIntentIsChanged', 1], ['WhenManyIntentsAreChanged', 1], ['WhenAMessageIsSent', 1], ['WhenATaskIsWritten', 1], ['WhenATaskIsChanged', 1], ['WhenACommentIsWritten', 1]], bio: 'The {AI models} and agents that what was written names, or replies to, answer it, each with the key of whoever wrote it.' },
    { handle: 'EmailWhoItIsFor', name: 'Email Whoever It Is For', cover: 'far fa-envelope', under: [['WhenAMessageIsSent', 2]], bio: '{A message} to one {member} reaches them by email too, unless they stopped such emails.' },
    { handle: 'ReadItWithGenie', name: 'Have It Read by {Genie AI}', cover: 'far fa-comment-captions', under: [['WhenAGuestWrites', 1]], bio: '{Genie AI} reads it once the {guest} has stopped writing, where its {space} turned that on.' },
    { handle: 'TellTheirPhone', name: 'Tell Their Phone', cover: 'far fa-mobile-notch', under: [['WhenAnAIModelIsDone', 1]], bio: 'The phones and computers on which whoever asked wants to be told.' },
    { handle: 'EmailWhoAsked', name: 'Email Whoever Asked', cover: 'far fa-envelope-open-text', under: [['WhenAnAIModelIsDone', 2]], bio: 'An email with the title of the answer and its address, where whoever asked chose that in {AI Settings}.' },
    { handle: 'EmailTheSpendAlert', name: 'Email the Spend Alert', cover: 'far fa-envelope-open-dollar', under: [['WhenASpendAlertIsDue', 1]], bio: 'An email to the {member} it is about.' },
    { handle: 'EmailTheAdministrators', name: 'Email the {Administrators}', cover: 'far fa-envelopes', under: [['WhenAConnectorIsRequested', 1]], bio: 'An email to each {administrator}, with the {task} that waits for their choice.' },
    { handle: 'EmailWhoRequestedIt', name: 'Email Whoever Requested It', cover: 'far fa-envelope-circle-check', under: [['WhenAConnectorIsDecided', 1]], bio: 'An email to each {member} who asked for the {connector}, with what was decided.' },
    { handle: 'FinancialsMenus', name: 'Financials menus', cover: 'far fa-list-tree', named: 'Financials', under: [['Menus', 39]], bio: 'Every menu, filter, column and name that {Financials} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'FinancialsTabs', name: 'Financials tabs', cover: 'far fa-table-columns', named: 'Financials', under: [['FinancialsMenus', 1]], bio: 'The tabs of {Financials}, an {app} each. It opens on the first.' },
    // how long a number of the left menu stands once somebody else wrote something (menucount.js)
    { handle: 'SecondsAMenuNumberIsKept', name: 'Seconds a Number of the {Left Menu} Is Kept', cover: 'far fa-hashtag', under: [['IntentLimits', 47, '20']], bio: 'After how many seconds a number of the {left menu} is counted again when others wrote something meanwhile. What {a member} does themselves, and what names them, is counted at once.' },
    // a made-up account that a link opens (apps/27238.link.js)
    { handle: 'SignInLinks', name: 'Sign-In Links', cover: 'far fa-link', under: [['PrivateValues']], bio: 'Made-up accounts that a link opens, each until a last day. The link itself is shown once, to whoever made it, and is not kept.' },
    { handle: 'DaysASignInLinkLasts', name: 'Days a Sign-In Link Lasts', cover: 'far fa-gauge', under: [['MemberLimits', 45, '90']], bio: 'For how many days a link opens a made-up account, at the most. Whoever makes one chooses its last day.' },
  ],
  /** @type {any[][]} */ links: [
    ['WhatAChangeSetsOff', 'WhenAReservationChanges', 13],
    [3904527, 'Plaid', 30],
    ['FinancialsTabs', 'Expenses', 3], ['FinancialsTabs', 'Payroll', 4], ['FinancialsTabs', 'DirectRentals', 5], ['FinancialsTabs', 'GenieBilling', 6],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // Expenses, Payroll and Arbitrage are tabs of Financials too, and Billing is one of it alone
    { handle: 'Expenses', was: 'A tab of {Operations}.', now: 'A tab of {Operations} and of {Financials}.' }, { handle: 'Payroll', was: 'A tab of {Operations}.', now: 'A tab of {Operations} and of {Financials}.' },
    { handle: 'DirectRentals', was: 'The {listings} you rent from a landlord, a line for each:', now: 'A tab of {Listings} and of {Financials}. The {listings} you rent from a landlord, a line for each:' }, { handle: 'GenieBilling', was: 'What {Genie} costs:', now: 'A tab of {Financials}. What {Genie} costs:' },
    { intent: 'PayPeopleForFinishedWork', was: 'It is a tab of {Operations}.', now: 'It is a tab of {Operations} and of {Financials}.' }, { intent: 'BePaidBackWhatYouPaidForAHome', was: '{Expenses} is a tab of {Operations}.', now: '{Expenses} is a tab of {Operations} and of {Financials}.' },
    { intent: 'SeeWhatARentedHomeLeaves', was: 'how to reach the landlord, and what each month leaves.', now: 'how to reach the landlord, and what each month leaves. It is a tab of {Listings} and of {Financials}.' }, { intent: 'SeeWhatGenieCosts', was: 'its cards, its {invoices}, and what was paid.', now: 'its cards, its {invoices}, and what was paid. It is a tab of {Financials}.' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    // a made-up account that a link opens (apps/27238.link.js)
    { handle: 'MayLogInAs', was: 'nor as somebody who was given a key action.', now: "nor as somebody who was given a key action. And make an account that is nobody's, with a link that signs in as it until a day." },
    { intent: 'SeeMenchAsAnotherMember', was: '- Each time it is done is noted in the log of the server.', now: "- Each time it is done is noted in the log of the server.\n- Somebody who has to try {Mench} and cannot be sent a code, such as the reviewer of an app store, gets an account that is nobody's: name it, choose the last day, and send them the link that signs in as it.\n- Close that link whenever you like. Whoever came in by it is signed out, on every device and in every browser." },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'KeepTheMoneyOfYourHomesInOnePlace', title: 'Keep the money of your homes in one place', refs: ['Financials'], after: 'RunHomesAndLookAfterGuests',
      words: '{Financials} holds the money of your homes, a tab for each part of it.\n\n- {Expenses} and {Payroll} are the same as in {Operations}, and {Arbitrage} the same as in {Listings}: what is changed in one is changed in the other.\n- Billing says what {Genie} costs, with your cards, your {invoices} and what you paid.' },
  ]
};
