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
    // Distill: what a source it names is, and what a new one stands under (apps/7694817.about.js)
    { handle: 'Person', name: 'Person', cover: 'far fa-user', bio: 'Somebody by name. Distill proposes those that what it read is about: the ones you tick are sources, and what you keep about somebody references their source.', under: [['Distill', 1]] },
    { handle: 'Place', name: 'Place', cover: 'far fa-location-dot', bio: 'A place by name: a town, a street, a building, a property. Distill proposes those that what it read is about, and the ones you tick are sources.', under: [['Distill', 2]] },
    { handle: 'Thing', name: 'Thing', cover: 'far fa-cube', bio: 'Anything else with a name of its own: a company, a product, an event, a document. Distill proposes those that what it read is about, and the ones you tick are sources.', under: [['Distill', 3]] },
    { handle: 'DistillMenus', name: 'Distill menus', cover: 'far fa-list-tree', bio: 'Every menu, filter, column and name that Distill shows as a list of sources. Each says the names of the sources under it, in their order.', under: [['Menus', null]] },
    { handle: 'WhichSourceItIs', name: 'Which source it is', cover: 'far fa-at', bio: 'Beside a person, a place or a thing in what Distill read: the sources of that name on Mench, between these two.', under: [['DistillMenus', 1]] },
    { handle: 'WhichSourceItIsAsk', name: 'Which one?', cover: 'far fa-at', bio: 'Several sources go by that name.', under: [['WhichSourceItIs', 1]] },
    { handle: 'WhichSourceItIsNew', name: 'Make a new source', cover: 'far fa-plus', bio: 'None of them is it: a source of your own is made.', under: [['WhichSourceItIs', 2]] },
  ],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'Distill', was: 'and a fact or a decision is told to your AIs as memory.', now: 'and a fact or a decision is told to your AIs as memory. It also names the people, places and things in it: tick one, and it is the source Mench has of it already or a new one, and what you keep references it.' },
    { note: 'SeeWhatWorksToday', was: 'What this page describes is live, and Test Cases checks every fifteen minutes that it still works.',
      now: 'What this page describes is live. Every fifteen minutes Test Cases checks that it still works, and tries what people come here for: signing in, publishing a note, giving a task. When something stops working, the administrators get an email.' },
    { note: 'SayHowItAnswers', was: 'It holds for that one note, over your AI Settings.',
      now: 'It holds for that one note, over your AI Settings. With no model named, your Default AI answers.' },
    { note: 'ChooseYourReaders', was: 'Only this team leaves out the people of the teams under it. Your next note starts with the same choice.',
      now: 'Only this team leaves out the people of the teams under it. With Public, for a team, everyone can read it and it belongs to that team. Your next note starts with the same choice, on every device.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    { key: 'NameWhoAndWhatATextIsAbout', title: 'Name the people, places and things a text is about', when: 'Whenever Distill breaks a text into pieces. It is told right after the skill that says what a piece is, and answered in the same JSON object.', refs: ['Distill', 'Person', 'Place', 'Thing'], words: `
Put a second list beside "pieces" in the same JSON object: "about", the people, places and things the pieces are about, each once. And give each piece "a", the places of those it is about in that list, counted from 1:
{"pieces":[{"k":"t","t":"...","a":[1,2]}],"about":[{"n":"...","k":"p","w":"..."}]}
"n" is the name alone, as full as the text gives it. Where the text names it with an @ in front, write that word without the @.
"k" is "p" for a person, "l" for a place (a town, a street, a building, a property), "t" for anything else with a name of its own (a company, a product, an event, a document).
"w" is what it is in at most 12 words, for a reader who never saw the text, and only if the text says it; otherwise "". Of a person say only what they do here: never an address, a phone number, an email, an age, health, money, belief or anything else private.
Leave out what has no name of its own ("the gate", "a guest"), whoever is only mentioned in passing, and the AI models that wrote parts of the text. At most {{most names}} names. If there are none, "about" is [].` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
