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
    // the numbers Context says of one note (apps/7694814.menus.js)
    { handle: 'ContextOfANote', name: 'One note in numbers', cover: 'far fa-chart-simple', bio: 'The numbers Context says of one note.', under: [['ContextMenus', 8]] },
    { handle: 'ContextOfANoteNotesInIt', name: 'Notes in it', cover: 'far fa-chart-simple', bio: 'The note itself and every note it leads to, as far as you may read them.', under: [['ContextOfANote', 1]] },
    { handle: 'ContextOfANotePictures', name: 'Pictures and videos', cover: 'far fa-chart-simple', bio: 'Those its notes show. An AI is shown the first of them with the words.', under: [['ContextOfANote', 2]] },
    { handle: 'ContextOfANoteSources', name: 'Sources it names', cover: 'far fa-chart-simple', bio: 'The sources its notes reference, without the parts of the site itself. An AI is told a line of each.', under: [['ContextOfANote', 3]] },
    // why an answer was told a note that is no piece of context of its member's (apps/7694814.menus.js)
    { handle: 'AnswerToldWhy', name: 'Why an answer was told a note', cover: 'far fa-circle-question', bio: 'What Sources says of a note that an answer was told and that is no piece of context.', under: [['ContextMenus', 9]] },
    { handle: 'AnswerToldWhyNamed', name: 'About a source you named', cover: 'far fa-at', bio: 'It references a source that your note references too, and it is about what you asked.', under: [['AnswerToldWhy', 1]] },
    { handle: 'AnswerToldWhyLeads', name: 'Your note leads to it', cover: 'far fa-hashtag', bio: 'Your note leads to it, or one of the notes it leads to does.', under: [['AnswerToldWhy', 2]] },
    { handle: 'AnswerToldWhyTalk', name: 'The conversation', cover: 'far fa-comments', bio: 'It stands above your note in the same conversation.', under: [['AnswerToldWhy', 3]] }
  ],
  /** @type {any[][]} */ links: [['ContextOfANote', 'ContextOfASourceTokensInThem', 4]],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { note: 'DecideWhoReadsWhat', was: 'A note is open to everyone until its writer says otherwise. A source is always open: its name, its picture and what it is.',
      now: 'A note is open to everyone until its writer says otherwise. What comes from a note, a reply, an answer or a new version of it, is read by whoever may read the note, until its writer says otherwise. A source is always open: its name, its picture and what it is. Only a photo or a video goes with the notes that show it.' },
    { note: 'KnowWhatAnAIModelIsShown', was: 'and the open notes and sources on Mench that bear on it. It may refer only to what it was shown. Its answer opens to whoever can read your note, and to nobody else.',
      now: 'and the notes and sources on Mench that bear on it. A note kept to a few is shown only where everybody who will read the answer may read that note; anywhere else the model is told its name alone. It may refer only to what it was shown. Its answer opens to whoever can read your note, and to whoever pays for it with a key they share.' },
    { handle: 'ContextServer', was: 'You turn it on kind by kind, and it is off until you do.', now: 'You turn it on kind by kind and team by team, for every app or for one of them, and it is off until you do. Any source and any note is given by its name.' },
    { handle: 'FailedAnswer', was: 'its value the version and the kind of trouble (credit, busy, key, error, empty).', now: 'its value the version, the kind of trouble and, where its maker said it, what came to nothing took: the tokens in, the tokens out and their cost in US dollars.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    { key: 'MakeEverySourceAndNoteAContext', title: 'Make every source and every note a context, read from the ledger as it stands now', when: 'Whenever something an AI model is to know has to be found, kept or shown.', refs: ['Context'], after: 'KeepTheLedgerTheSourceOfTruth', words: `
The context of a source is what the ledger links to it: what it is, what it stands under, its values, what stands under it, and the notes that reference it. The context of a note is its words, the pictures and videos it shows, the notes it leads to, and the sources all of them name. Both are read when they are asked for, so a change on the ledger is a change of the context, and what an AI model learns goes back as sources and notes.
An agent, a team, a loop, a repository or a key gets no store of its own: it is a source, and what it knows is what is linked to it. An AI model is told only what everybody who reads its answer may read.
Shervin, 22 December 2026: "Mench, as a context manager, enables every single source to become a context (based on its current references to other sources and other notes), and every note to become a context as well (for the sources, the text in it, and the media in it)."` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
