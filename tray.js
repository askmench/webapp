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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About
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
    { handle: 'NewEmoji', name: 'New Emojis', cover: 'far fa-face-smile', bio: 'Reference @NewEmoji in {a loop}: each run reads the list of Unicode, who decide which emojis there are, and adds every one {Mench} does not hold yet, under its group, with its name and the words it is found by.', under: [['Loops', 8]] },
    { handle: 'PeopleTabs', name: 'People tabs', cover: 'far fa-table-columns', bio: 'The tabs of {People}: a kind of person each. The app opens on the first.', under: [['PeopleMenus', 5]], named: 'People' },
    { handle: 'CodeCheck', name: 'Code Check', cover: 'far fa-code-compare', under: [['Loops', 5]],
      bio: 'Reference @CodeCheck in {a loop}, followed by the address of a report, and each run logs what the daily check of the code did: each change with its commit, what was left to decide, and whether it ran at all. The check is made outside the server, by {an AI model} that reads the code against the {ledger}, moves onto the {ledger} what the code holds itself, and makes the code smaller.' }
  ],
  /** @type {any[][]} */ links: [
    ['PeopleTabs', 'TeamUsers', 1], ['PeopleTabs', 'HomeOwners', 2], ['PeopleTabs', 'Vendors', 3], ['PeopleTabs', 'PhoneBook', 4], ['PeopleTabs', 'Guests', 5]
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'KeepEverythingInTheMenchTables', was: 'A new kind of event is a new type of link, which is itself an entity.', now: 'A new kind of event is {an entity} that a {link} names, never a new type of {link}.' },
    { intent: 'JoinThemWithLinks', was: 'Every kind has its types, and a type is {an entity} too, so a new one needs no new code.', now: 'Every kind has a few types, each {an entity} too. What {a link} is about is said by what it names, so a new type is hardly ever needed.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'KeepTheTypesOfLinkFew', by: 'Shervin', after: 'KeepTheLedgerTheSourceOfTruth', refs: ['links'],
      title: 'Keep the types of {link} few, so each of them keeps its meaning', when: 'Whenever something new has to be kept.',
      words: 'A type of {link} says how two things are connected. A new one is added only where none of those there are can say it, and only @@Shervin adds one, by hand: the database refuses it from anybody else.\nWhat {a link} is about is said by what it names: a field with its value, the {intent} it answers, the {entity} it stands under. What other {links} say already is not written again: the newest {message} of a {conversation} is the reply with the latest moment, and a private reply is a reply that only some may read.\nShervin, 25 December 2026: "We should not be adding link types so easily because these are such precious elements of the whole system."' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'NewEmojiEveryDay', title: 'Import new emojis', words: '@@Loops 40 10 * * *\n@@NewEmoji\n\nKeep every emoji on {Mench}, each {an entity} of its own, and look every day for new ones.' },
    { key: 'CheckTheCodeEveryDay', by: '', title: 'Check the code every day, so that nothing {Mench} does lives only in the code',
      words: 'Everything {Mench} does is written to its database and read from it, as {intents} and {entities}, and the code holds no logical content that is not recorded there.\nShervin, 25 December 2026: "Anything that\'s a variable or an object should be recorded as an entity, and anything that\'s a message, a note, a description, a command, or a prompt should be recorded as an intent. If it\'s not, it should be done so and transformed."\nEach run logs what the check changed in the code, each change with its commit, and what was left for @@Shervin to decide.\n\n@@Loops 0 14 * * *\n@@CodeCheck https://raw.githubusercontent.com/askmench/webapp/code-check-log/runs.json' }
  ]
};
