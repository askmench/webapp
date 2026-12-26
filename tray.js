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
    // whoever asks for it is erased (apps/7663199.erase.js), and a copy of the ledger is kept for so long (copies.js)
    { handle: 'EraseEntity', name: 'Erase', cover: 'far fa-user-slash', under: [[12887, 41]], bio: 'Blanks what somebody is and wrote here, on the day it names. Until then it can be taken back.' },
    { handle: 'ToBeErased', name: 'To Be Erased', cover: 'far fa-user-slash', under: [['PrivateValues']], bio: 'Whoever asked to be erased, with the day it will be done.' },
    { handle: 'StaysWhenErased', name: 'Stays When Somebody Is Erased', cover: 'far fa-file-signature', under: [['MENCHPlatform', 46]], bio: 'What is kept when its writer is erased, because somebody signed it or paid for it: {an intent} that references one of these, and a {link} of a type that stands here.' },
    { handle: 'MayEraseEntities', name: 'Erase Somebody Who Asks for It', cover: 'far fa-user-slash', under: [['KeyActions', 24]], bio: 'Have a person erased who asked for it by email: what they are and wrote here is blanked. Never {an administrator}, nor somebody who was given a key action.' },
    { handle: 'JobErase', name: 'Erase Who Asked for It', cover: 'far fa-user-slash', under: [['BackgroundJobs', 18, '3600']], bio: 'Once the day of somebody who asked to be erased has come, what they are and wrote here is blanked.' },
    { handle: 'DaysUntilErased', name: 'Days Until Somebody Is Erased', cover: 'far fa-gauge', under: [['MemberLimits', 44, '14']], bio: 'After how many days somebody who asked for it is erased. Until then they can take it back. The law of many countries allows a month at the most.' },
    { handle: 'DaysACopyIsKept', name: 'Days a Copy Is Kept', cover: 'far fa-server', under: [['ServerLimits', 9, '90']], bio: 'For how many days a nightly copy of the {ledger} is kept. What somebody had here before they were erased lies in it until then.' },
    { handle: 'TestClosedStays', name: 'What is closed to somebody who is gone stays closed', cover: '🔒', under: [['TestChain', 7]], bio: 'Once a night {intents} are looked for that name who reads them, stand open, and whose reader was deleted.' },
  ],
  /** @type {any[][]} */ links: [
    ['StaysWhenErased', 'AgreementSign', 1], ['StaysWhenErased', 43758, 2], ['StaysWhenErased', 'GenieInvoice', 3], ['StaysWhenErased', 'Payroll', 4], ['StaysWhenErased', 'PayrollAdjustment', 5], ['StaysWhenErased', 'PayrollExpense', 6], ['StaysWhenErased', 44245, 7], ['StaysWhenErased', 26595, 8],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // only a reference brings an intent into the context of an entity, and one kind of address for every app
    { intent: 'SeeWhatAnAIModelIsTold', was: 'For {an intent}, its own words and all it leads to.', now: 'For {an intent}, its own words and all it leads to.\n- {An intent} is part of the {context} of {an entity} when it references that {entity}, whoever wrote it. Under each one stand the {entities} it references, and a press on one opens its {context}.' },
    { intent: 'ChooseWhatEachAIModelIsTold', was: 'leave it out and it is not.', now: 'leave it out and it is not. Of {an entity} it is told the {intents} that reference it, not the ones that {entity} wrote.' },
    { intent: 'MakeEveryEntityAndIntentAContext', by: '', was: 'what stands under it, and the {intents} that reference it. The context of', now: 'what stands under it, and the {intents} that reference it. That it wrote {an intent}, made it or pinned it brings nothing: only a reference does, so every {intent} says itself whose context it is part of. The context of' },
    { intent: 'MakeEveryEntityAndIntentAContext', by: '', was: 'the text in it, and the media in it)."', now: 'the text in it, and the media in it)."\nShervin, 26 December 2026: "make sure that the context of a given {entity} is only the {intents} that they are explicitly referenced in, and not the {intents} that they are the creator of."' },
    { handle: 'ContextLinks', was: 'Kept to a person, {an intent} only says who reads it.', now: 'Kept to a person, {an intent} only says who reads it. One that names its own writer as its admin says who wrote it, and brings nothing.' },
    { handle: 'URLStructure', was: 'URL Structure', now: 'URL Structure\nHow every address is made. {An entity} is at /@{handle}, {an intent} at /{hashtag}, and {an app} at its own {handle}. What {an app} opens on comes after it, called the same way: /context/@{handle} for {an entity}, /documents/{hashtag} for {an intent}, and both where it takes both.' },
    { handle: 'JobNightlyCopy', was: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}.', now: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}. A copy is kept for as many days as @DaysACopyIsKept says, and then deleted.' },
    { intent: 'BringYourHistoryFromOtherAI', was: '- Download everything of yours, for another AI service or as one document.', now: '- Download everything of yours, for another AI service or as one document.\n- Have yourself erased, from the dropdown of your own {profile}: on the day it names, who you are, what you wrote and what you sent are blanked. Until then you can take it back.' },
    { intent: 'WriteEverythingOnOneLedger', was: 'on one ledger, and erase nothing', now: 'on one {ledger}, one {chain} after another' },
    { intent: 'WriteEverythingOnOneLedger', was: 'so it is always known who wrote what, and when.', now: 'so it is always known who wrote what, and when. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.' },
    { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'so what anything was, who changed it and when can always be read.', now: 'so what anything was, who changed it and when can always be read. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.', by: '' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    // (what the feature Snap says, whichever of these it says today)
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a source.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as an entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'GiveEveryAppOneKindOfAddress', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface', 'URLStructure'],
      title: 'Give every app one kind of address, so each link says what it opens',
      words: 'Whenever the address of {an app} is written, read or shared.\n\nWhat {an app} opens on stands behind it as {Mench} calls it: {an entity} with its @, {an intent} by its {hashtag}, and both where the {app} takes both. So /context/@MENCH, /documents/about, and /tasks/ with {a space} and then {a task}. The @ is written as it is, never as %40. What else was chosen comes after a question mark. A link that was written another way before still leads there, and its reader sees the address as it is written now.\nShervin, 26 December 2026: "{Apps} can either take {intents} or {entities} as their inputs, and when they take {an entity} as their input, the URL would be /apphandle/@entityhandle"' }
  ]
};
