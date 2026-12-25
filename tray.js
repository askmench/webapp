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

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'PutPeopleInTeams', was: 'and those of every {space} under it.', now: 'and those of every {space} under it. Whoever runs {a space} runs every {space} under it.' },
    { intent: 'PublishOnlyWhatItsAuthorHasRead', was: 'so they can read and change it.', now: 'so they can read and change it.\nWhat the site itself says, its icons and what About says are asked for once, for all of them, and written in the name of its owner.\nShervin, 25 December 2026: "From now on, write new sentences of the site, its icons and About\'s notes in my name."' },
    { intent: 'GenieCommission', was: 'a person steps in whenever a decision needs one.', now: 'a person steps in whenever a decision needs one.\n\nHow it is worked out:\n\n1. We start with what {guests} paid for their stays, before taxes.\n2. Each night counts in the month it falls in.\n3. {Genie} is paid for the part of the month it was on.\n4. {Genie} takes 2.5% of that: on $10,000 in a month, $250.' },
    ...['EmailAddress', 'Phone'].flatMap(handle => [{ handle, was: 'sealed on the link that places them here', now: 'kept on the link that places them here' }, { handle, was: 'only the member can read it', now: 'only the {member} and {administrators} can read it' }])
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'LetAccessGoDown', by: 'Shervin', after: 'LetTheLedgerDecideWhoMay', refs: ['Workspaces'],
      title: 'Let access go down to every {space} under {a space}, so nobody has to be added twice', when: 'Whenever something is kept to {a space}, or somebody may do something in one.',
      words: 'Whoever is in {a space} opens what is kept to it and to every {space} under it, down to one that is closed. Whoever runs {a space} runs every {space} under it: its {members}, its settings, and who its {tasks} are given to, their dates and their status.\nIt does not go up. Whoever is only in {a space} below reads the {intents} kept to the {space} above, and opens nothing else of it.\nOne file of the code says so (spaces.js), and every screen and every check asks it. None works it out again.\nShervin, 22 December 2026: "access control is also transferred through hierarchies"' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ intents: []
};
