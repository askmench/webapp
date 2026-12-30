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
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on, so that whoever renames the one is shown the other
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
// Genie Law: what a rule of the law says, the numbers it goes by, and what it does (apps/9347229.js)
const law = require('./apps/9347229.tray.json');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [...law.entities,
    // how wide a member drew the columns of Editor (apps/5736774.keeps.js)
    { handle: 'EditorColumnWidths', name: 'My column widths in Editor', cover: 'far fa-table-columns', under: [['PrivateValues']], bio: 'How wide you drew the columns of Editor, so that they are the same on every device.' },
    // the App Menu of a site: which apps its phone app holds (apps/31916.js)
    { handle: 'PhoneApps', name: 'What an App Menu Can Hold', cover: 'far fa-list-check', under: [['SitesMenus', 5]], bio: 'The apps the phone app of a site can hold. The window of its App Menu offers them in this order.' },
    { handle: 'DataAppMenu', name: 'Menu of a Phone App', cover: 'far fa-list-check', under: [[ID.DATA_TYPES, 15]], bio: 'A data type: the field says which apps the phone app of a site holds, and opens the window that changes it.' },
    { handle: 'AppMenu', name: 'App Menu', cover: 'far fa-mobile-screen', under: [['WebsiteSettings'], [ID.FORM_SETTINGS], ['DataAppMenu']], bio: 'The apps in the phone app of this site, in this order. It opens on the first. A site with none has no phone app.' }
  ],
  /** @type {any[][]} */ links: [...law.links,
    // Tasks, Operations, Messages, Today, Genie AI, Reservations, Listings, Reviews, Financials, People, Feed, Slide, Search, Saved, Calendar
    ...[3897375, 7929278, 3541686, 7970729, 7704294, 3900264, 3900242, 3900252, 7930776, 5699101, 3897349, 44172, 7256, 3895562, 44349].map((id, i) => ['PhoneApps', id, i + 1])
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ apart: [],
  /** @type {any[][]} */ moved: [],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [...law.changes
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [...law.skills
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [...law.intents
  ]
};
