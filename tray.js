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
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // About is a note and no app (apps/44348.md)
    { handle: 'LearnMore', was: 'Opens the About page.', now: 'Opens the note that says what Mench is, and every note it leads to, as one document.' },
    { handle: 'TestAPIDocuments', was: 'the About page as text', now: 'the note #about and all it leads to as text' },
    // an app stands in a left menu with what it opens on (pins.js)
    { handle: 'SiteLeftMenus', was: 'are the widgets everyone there has until they choose their own.', now: 'are the widgets everyone there has until they choose their own. A note or a source placed under one stands in that menu with the app that opens it.' },
    { handle: 'PersonalLeftMenus', was: 'are that member\'s left menu there.', now: 'are that member\'s left menu there. A note or a source placed under one stands in that menu with the app that opens it.' },
    { note: 'ChooseYourMenu', was: 'with the cog at the foot of the menu.', now: 'with the cog at the foot of the menu. An app can stand there with the note or the source it opens on: Documents with one note, Tasks with one space.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
