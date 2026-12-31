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
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'). It says where a name comes from, which an AI model is
               told beside what an entity is. A rename changes nothing but the one that is renamed
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on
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
// Genie Law: what an agent found that changed in the law, and what waits for a yes (apps/9347229.found.js)
const law = require('./apps/9347229.tray.json');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [...law.entities,
    // whose doing it is where Claude writes on Mench for a member, in that member's own browser (apps/6287.layer.js)
    { handle: 'AppsThatActForAMember', name: '{Apps} That Act for {a Member}', cover: 'far fa-hand-holding-hand', named: 'apps', under: [['AppsMenus', 25]], bio: 'What {an app} listed here does on {Mench} for whoever asked it to, in that person\'s own browser, is written as that person, and names this {app}, whichever page or window of the {site} it went through.' },
    // what a phone app holds of Mench, and what is taken from one (apps/3901682.phone.js)
    { handle: 'PhoneLimits', name: 'Phone App Limits', cover: 'far fa-mobile-screen', under: [['NumbersThatDecide', 19]], bio: 'What a phone app keeps of {Mench} so that it works without signal, for how long, and how large a photo is that is taken in it.' },
    { handle: 'DaysOfTasksOnAPhone', name: 'Days of {Tasks} on a Phone', cover: 'far fa-square-check', under: [['PhoneLimits', 1, '7']], bio: 'For how many days ahead a phone app holds the {tasks} of its {member}. The late ones and those without a day are always there.' },
    { handle: 'DaysOfMessagesOnAPhone', name: 'Days of {Messages} on a Phone', cover: 'far fa-paper-plane', under: [['PhoneLimits', 2, '30']], bio: 'For how many days back a phone app holds the {messages} of its {member}.' },
    { handle: 'HeldByAPhone', name: '{Intents} on a Phone', cover: 'far fa-hashtag', under: [['PhoneLimits', 3, '10,000']], bio: 'How many {intents} a phone app holds at the most. The {entities} these name come with them.' },
    { handle: 'SentToAPhoneAtOnce', name: 'Sent to a Phone at Once', cover: 'far fa-arrow-down-to-line', under: [['PhoneLimits', 4, '1,000']], bio: 'How many {intents} and {entities} a phone app is sent at a time.' },
    { handle: 'DaysAPhoneShowsItsCopy', name: 'Days a Phone Shows Its Copy', cover: 'far fa-signal-slash', under: [['PhoneLimits', 5, '3']], bio: 'For how many days a phone app that has not reached {Mench} shows what it holds. After that it shows nothing until it is connected again, so that a right that was taken back ends on the phone too.' },
    { handle: 'DaysAPhoneMayWaitToSend', name: 'Days a Phone May Wait to Send', cover: 'far fa-arrow-up-from-line', under: [['PhoneLimits', 6, '14']], bio: 'What was done in a phone app without signal is written on {Mench} once it is connected again, as long as it is no older than this many days.' },
    { handle: 'MinutesBeforeATaskIsRemindedOf', name: 'Minutes Before {a Task} Is Reminded Of', cover: 'far fa-alarm-clock', under: [['PhoneLimits', 7, '30']], bio: 'How many minutes before {a task} starts a phone app reminds its {member} of it, with signal or without.' },
    { handle: 'PixelsOfAPhotoTakenInTheApp', name: 'Pixels of a Photo Taken in the App', cover: 'far fa-camera', under: [['PhoneLimits', 8, '1600']], bio: 'How many pixels the longer side of a photo has that is taken in a phone app.' },
    { handle: 'QualityOfAPhotoTakenInTheApp', name: 'Quality of a Photo Taken in the App', cover: 'far fa-image', under: [['PhoneLimits', 9, '75']], bio: 'How fine a photo is that is taken in a phone app, from 1 to 100. The finer, the longer it takes to send.' }
  ],
  /** @type {any[][]} */ links: [...law.links,
    ['apps', 'ClaudeCode'], ['AppsThatActForAMember', 'ClaudeCode', 1]
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [
    // no GIFs of GIPHY in the window New any more
    ['NewNoteAdd', 'NewNoteGIF']],
  /** @type {any[][]} */ moved: [],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { handle: 'GIPHY', was: 'A library of GIFs. Connect it with the API key of an app made at developers.giphy.com and assign it to a site: GIF is in the plus of the New window there, and what a member picks is shown in the intent. The member\'s own browser searches GIPHY, as GIPHY asks, so its key is handed to the members who open the picker.', now: 'A library of GIFs: moving pictures of a few seconds, each with an address of its own.' },
    { handle: 'ClaudeCode', was: 'It works on your own plan at Claude.', now: 'It works on your own plan at Claude. What Claude does for you on {Mench} in your own browser is written as you, and names this {app}.' },
    { intent: 'ConnectAnAIAgent', was: 'The steps for each agent are in the replies to this {intent}, and on Context Server, which says by itself when one works.', now: 'An agent such as Claude Code can also work here in your own browser. What it writes there is yours, and the history names that agent as the app it was done through.\nThe steps for each agent are in the replies to this {intent}, and on Context Server, which says by itself when one works.' },
...law.changes,
    // a rename changes the one that is renamed and nothing else (apps/31912.refnames.js)
    { handle: 'NamedAfter', was: 'Whoever renames the one it comes from is shown each of them in the new words, and changes them together.', now: 'It says where a name comes from, and changes nothing: each of them is renamed by itself.' },
    { handle: 'Terminology', was: 'What is named after it follows it, and is offered its new name with it.', now: 'Nothing else is renamed with it.' },
    { intent: 'ChangeTheSiteOnMench', was: 'Rename one, and every open page says the new name. Sort', now: 'Rename one, and every open page says the new name, while nothing else is renamed with it. Sort' },
    { intent: 'ChangeTheSiteOnMench', was: '- @NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    { intent: 'RenameWithoutBreakingALink', was: 'every place that names it follows, and its old address leads to the new one.', now: 'every place that references it shows the new name at once, and nothing else is changed. Its old address leads to the new one.' },
    { intent: 'FollowEveryRename', by: '', was: "A reference is kept by number, so it always shows today's name. Where a name is written out in a text, the text is brought up to date when the name changes.",
      now: 'A rename is one {interaction}, of the {entity} or the {intent} that is renamed, and nothing else is written, changed or offered with it. Whatever references it does so by its number, in {an intent}, in a description and in what {a link} says, and shows the new {handle} or {hashtag} at once. A name that says the same word, as New {Entity} does beside {Entities}, is a name of its own, and is renamed by itself.\nShervin, 31 December 2026: "If {an intent} or {entity} is renamed, only that item should be renamed, and all the references (because they reference the {intent} and {entity} ID) should immediately adopt the new handle or hashtag."' },
    { intent: 'SayATermByItsEntity', by: '', was: 'An entity whose name comes from another follows it with @NamedAfter: New Entity follows Entities. Whoever renames the one it comes from is shown each of them in the new words, with the descriptions and the intents that say it, and changes them together.',
      now: 'A name that says the word, as New {Entity} does beside {Entities}, is a name of its own, and is renamed by itself (https://mench.com/FollowEveryRename).' },
    { intent: 'SayATermByItsEntity', by: '', was: '\n@NamedAfter', now: '' },
    { intent: 'SayInBracesWhatMenchCallsAThing', by: '', was: "An entity whose name comes from another follows it, and the value of that link names the entity born NamedAfter: New Entity follows Entities. Whoever renames the one is shown every other in the new words, with the descriptions and intents that say it, and changes them together (`apps/31912.related.js`). A new entity whose name holds such a word says so in the tray: `named: 'users'`, the handle the one behind it was born with.",
      now: "A name that says such a word, as New {Entity} does beside {Entities}, is a name of its own: a rename changes the one that is renamed and nothing else (https://mench.com/FollowEveryRename). A new {entity} whose name comes from another says so in the tray, so that {an AI model} that is told of the one hears of the other: `named: 'users'`, the handle the one behind it was born with." }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [...law.skills,
    // (apps/3901682.phone.js)
    { key: 'KeepOnAPhoneOnlyWhatItsMemberMayRead', by: '', after: 'LetMenchDecideWhoMay', refs: ['API'], title: 'Keep on a phone only what its {member} may read, and stop showing it once {Mench} has not been reached for days',
      when: 'Whenever a phone app keeps something, so that it works without signal.',
      words: 'A phone app holds a copy of a few {intents} and {entities}, with the {links} between them: what its {member} needs these days, and may read. The copy can be thrown away and made again, so {Mench} stays the one place where anything is kept. The phone keeps no setting, no list and no word that {Mench} does not hold.\nWhat is done on the phone is written on {Mench} through the same code as on the {site}, as the {member}, with the rights they have at that moment, and with the time it was done.\nA right that is taken back ends on the phone as well. A copy that has not reached {Mench} for as many days as @@DaysAPhoneShowsItsCopy says is not shown any more, and signing out takes it off the phone.' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [...law.intents
  ]
};
