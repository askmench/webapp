// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]], named }
               `named`: the source its name comes from, by the handle that one was born with (New Note: 'Post'), so that whoever renames
               the one is shown the other
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's name or description that this change of the code makes untrue, said anew where it still says them;
               { note, was, now }: the same of a note the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ sources: [
    { handle: 'NamedAfter', name: 'Named After', cover: 'far fa-tag', under: [['Follows']],
      bio: 'A source whose name comes from another follows it with this link: New Note follows Note. Whoever renames the one it comes from is shown each of them in the new words, and changes them together.' },
    { handle: 'Terminology', name: 'Terminology', cover: 'far fa-book-open', under: [['Interface']],
      bio: 'The words Mench speaks in, each a source. The texts of the site say them by reference, so renaming one here changes it on every page and in every email, whether a text says one or several of it. What is named after it follows it, and is offered its new name with it.' },
    { handle: 'Ledger', name: 'Ledger', cover: 'far fa-book', under: [['Terminology', 5]], bio: 'Where everything on Mench is written: every source, every note and every link, one chain after another. Nothing on it is changed or deleted.' },
    { handle: 'Members', name: 'Members', cover: 'far fa-user-group', under: [['Terminology', 10]], bio: 'A member is a person who signs in. Each is a source of their own, with their notes, their spaces and their own AI models.' },
    { handle: 'Administrators', name: 'Administrators', cover: 'far fa-user-shield', under: [['Terminology', 11]], bio: 'An administrator is a member who holds the superpower of Ideation, and may change what a site of Mench shows and says.' },
    { handle: 'AIAgents', name: 'AI Agents', cover: 'far fa-robot', under: [['Terminology', 17]], bio: 'An AI agent acts for a member: one they made here, under Custom Agents, or a program of another maker that connects to Mench.' }
  ],
  /** @type {any[][]} */ links: ['users', 'Post', 'links', 'ideachains', 0, 'userhandle', 'posthashtag', 'Workspaces', 'SubTeam', 0, 0, 'Superpowers', 'apps', 'PMSImporter', 'PMSConnections', 'AIApps', 0, 'NoteVersions', 'Skill', 'tasks', 'Loops', 'Forms', 'Agreements', 'doc', 'sheet',
    'presentation', 'Quoted', 'Conversations', 'Messages', 'Notifications', 'Context', 'Credentials', 'LeftMenu', 'Listings', 'Reservations', 'Guests', 'Channels', 'ListingChannels', 'Payroll', 'Expenses', 'Licenses', 'calendar'].map((h, i) => ['Terminology', h, i + 1]).filter(x => x[1]),
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'Words', was: '{} in a name is where a value goes.', now: '{} in a name is where a value goes. A word in braces is said by the source it stands for (Terminology), so renaming that source changes every text that says it.' },
    { note: 'ChangeTheSiteOnItsLedger', was: 'every sentence the site says', now: 'every sentence the site says\n@Terminology the words Mench calls things by. Rename one, and every sentence that says it follows' }],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    { key: 'SayATermByItsSource', title: 'Say what Mench calls a thing by its source, so that renaming one source changes it everywhere', when: 'Whenever a text of the site, a menu or an instruction says what Mench calls a thing.',
      words: 'The words Mench speaks in, such as note, source, space and AI model, are the sources under @@Terminology. A text of the site never types one of them. It holds a place for it, and what that source is called today stands there. One source is behind every form of a word, so renaming it changes one and several, small and capital, at once.\nA source whose name comes from another follows it with @@NamedAfter: New Note follows Note. Whoever renames the one it comes from is shown each of them in the new words, with the descriptions and the notes that say it, and changes them together.',
      refs: ['Terminology', 'NamedAfter'], after: 'SpeakInTheLedgersWords' }],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
