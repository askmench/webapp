// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's name or description that this change of the code makes untrue, said anew where it still says them;
               { note, was, now }: the same of a note the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    // Share Results: a copy opened to whoever has its link (apps/7694844.outside.js)
    { handle: 'SharedLink', name: 'Shared Link', cover: 'far fa-link', bio: 'A hidden link from a member to a copy they shared with Share Results: while it stands, whoever has its address reads the copy with no account, and can keep it as a file. Taken back, that address opens nothing.', under: [['Views', null], ['HiddenTransaction', null]] },
    { handle: 'ShareWithAnyoneWithItsLink', name: 'Anyone with its link', cover: 'far fa-link', bio: 'Whoever has the link reads the copy, with no account, until you take the link back. On Mench it is yours alone, and no search engine lists it.', under: [['ShareWith', 4]] },
  ],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'ShareResults', was: 'with only you, a team, named people or everyone, with or without the context behind it.', now: 'with only you, a team, named people, whoever has its link or everyone, with or without the context behind it. A link opens it to somebody with no account until you take it back, and any copy can be kept as a Word file or a PDF.' },
    { note: 'SeeWhatWorksToday', was: 'What this page describes is live, and Test Cases checks every fifteen minutes that it still works.',
      now: 'What this page describes is live. Every fifteen minutes Test Cases checks that it still works, and tries what people come here for: signing in, publishing a note, giving a task. When something stops working, the administrators get an email.' },
    { note: 'SayHowItAnswers', was: 'It holds for that one note, over your AI Settings.',
      now: 'It holds for that one note, over your AI Settings. With no model named, your Default AI answers.' },
    { note: 'ChooseYourReaders', was: 'Only this team leaves out the people of the teams under it. Your next note starts with the same choice.',
      now: 'Only this team leaves out the people of the teams under it. With Public, for a team, everyone can read it and it belongs to that team. Your next note starts with the same choice, on every device.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
