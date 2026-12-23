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
    // the GIFs of the New Note window (apps/6293.js)
    { handle: 'NewNoteGIF', name: 'GIF', cover: 'far fa-gif', bio: 'A GIF from GIPHY, on a line of its own where the caret is. It is here where a GIPHY connection serves the site.', under: [['NewNoteAdd', 5]] }
  ],
  /** @type {any[][]} */ links: [
    ['DesignConnectors', 'GIPHY'], ['GIPHY', 'PMSAPIKey', 1, 'API Key\nAt developers.giphy.com: sign in, press Create an App, choose API, and copy the key it shows.']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'NewNoteAdd', was: 'or to another note, an emoji.', now: 'or to another note, an emoji, a GIF.' },
    { handle: 'GIPHY', was: 'GIPHY\n', now: 'GIPHY\nA library of GIFs. Connect it with the API key of an app made at developers.giphy.com and assign it to a site: GIF is in the plus of the New Note window there, and what a member picks is shown in the note. The member\'s own browser searches GIPHY, as GIPHY asks, so its key is handed to the members who open the picker.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
