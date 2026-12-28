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
    // how long a number of the left menu stands once somebody else wrote something (menucount.js)
    { handle: 'SecondsAMenuNumberIsKept', name: 'Seconds a Number of the {Left Menu} Is Kept', cover: 'far fa-hashtag', under: [['IntentLimits', 47, '20']], bio: 'After how many seconds a number of the {left menu} is counted again when others wrote something meanwhile. What {a member} does themselves, and what names them, is counted at once.' },
    // whoever runs a space is told when somebody who wrote for it asks to be erased (apps/7663199.erase.js)
    { handle: 'WhenSomebodyAsksToBeErased', name: 'Somebody Asks to Be Erased', cover: 'far fa-user-slash', under: [['WhatAChangeSetsOff', 14]], bio: 'Somebody asked that who they are and what they wrote here be erased, or whoever may do so asked it for them.' },
    { handle: 'WhenErasingIsTakenBack', name: 'Erasing Is Taken Back', cover: 'far fa-user-check', under: [['WhatAChangeSetsOff', 15]], bio: 'Whoever was to be erased is not: it was taken back before the day.' },
    { handle: 'EmailWhoRunsTheirSpaces', name: 'Email Whoever Runs the {Spaces} They Wrote For', cover: 'far fa-envelopes', under: [['WhenSomebodyAsksToBeErased', 1], ['WhenErasingIsTakenBack', 1]], bio: 'An email to whoever runs {a space} that loses something by it: how much, and on which day. {Messages} says it to them as well.' },
    { handle: 'ActionAskedToBeErased', name: 'Asked to Be Erased', cover: 'far fa-user-slash', under: [['ActionsThatCount', 16]], bio: 'Somebody who wrote for {a space} you run asked to be erased. What they wrote for it is erased on the day it names, so keep what the {space} still needs. It waits until you mark it done, or until they take it back.' },
    { handle: 'TimesErasingIsAskedADay', name: 'Times Erasing Is Asked For in a Day', cover: 'far fa-gauge', under: [['MemberLimits', 46, '3']], bio: 'How often in a day somebody may ask to be erased, at the most. Each time, whoever runs {a space} they wrote for is written to.' },
  ],
  /** @type {any[][]} */ links: [
    // an MCP server that signs in only applications its service knows (apps/5707023.signin.js)
    ['MCPServer', 'ClientID', 3, 'Client ID\nOnly where the server signs in no application but those its service knows: the ID of the one you made there.'],
    ['MCPServer', 'ClientSecret', 4, 'Client Secret\nOf that same application, where its service gave it one.'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // signing in at an MCP server that asks for it (apps/5707023.signin.js)
    { handle: 'MCPServer', was: 'with a token where it asks for one, once for each server.', now: 'with a token where it asks for one, or by signing in where it asks for that, once for each server.' },
    { intent: 'UseTheToolsOfAnotherService', was: 'Connect any server that speaks the Model Context Protocol, by its address and a token.', now: 'Connect any server that speaks the Model Context Protocol, by its address. Where it asks who you are, you are taken there to sign in, or you give it a token.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'PaceDaysPricesNotSent', was: 'A very large number means that they are not sent at all.', now: 'It is not known for one whose prices were never sent.' },
    { intent: 'SeeHowFastYourNightsSell', was: '- Beside it stand the same nights as they were booked a year ago today', now: '- A home that is listed twice, or as a whole and by the room, is booked on both where one of them is.\n- Beside it stand the same nights as they were booked a year ago today' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'what you wrote and what you sent are blanked. Until then you can take it back.', now: 'what you wrote and what you sent are blanked. Until then you can take it back. Whoever runs {a space} you wrote for is told the day you ask, so that they can keep what they still need.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
