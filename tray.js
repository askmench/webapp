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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on, so that whoever renames the one is shown the other
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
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
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // what everybody names, and what is said of it for everybody to read (apps/5736774.facts.js)
    { handle: 'Encyclopedia', name: 'Encyclopedia', cover: 'far fa-book-atlas', bio: 'What people everywhere name: the places of the world, its languages, and whatever else everybody knows, each once, so it is there to be referenced. Each kind is a list of its own, the best known first: the number of each is a million divided by how many Wikipedias write of it.' },
    { handle: 'Facts', name: 'Facts', cover: 'far fa-list-check', under: [['Encyclopedia', 99]], bio: 'What is said of {an entity} for everybody to read, in this order: how many people live there, how large it is, when it began. What a link here says is what the numbers of that fact count.' },
    { handle: 'RankOfWhatEverybodyKnows', name: 'Rank of What Everybody Knows', cover: 'far fa-hashtag', under: [['IntentLimits', 24, '10000']], bio: 'While {a member} types a reference, what everybody knows comes ahead of whoever is on {Mench}: the {entities} whose number on a list of the Encyclopedia is this or less, those a hundred Wikipedias or more write of. The rest come after.' },
    // the window of somebody in People, for a teammate with an account
    { handle: 'PersonSectionsTheirAccount', name: 'Their account on {Mench}', cover: 'far fa-address-card', under: [['PersonSections', 1]], bio: 'What a teammate logs in with, for whoever may read it, and the {spaces} they are in, each with their role.' }
  ],
  // Projects is the first tab of People, and an app by itself as well
  /** @type {any[][]} */ links: [['TabsThatStandAlone', 'Workspaces', 3], ['PeopleTabs', 'Workspaces', 1]],
  /** @type {any[][]} */ named: [],
  // Apps opens on its connectors: its tabs are one kind each, and none holds them all together
  /** @type {any[][]} */ apart: [['AppsTabs', 'AppsTabsAll']],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { handle: 'AppsTabs', was: 'What there is: every app, the connectors, the views, the skills and the loops.', now: 'What there is: the {connectors}, the views, the {skills} and the {loops}.' },
    { handle: 'AppsTabsAll', was: 'Every app, whatever it does.', now: 'Everything there is, however it stands.' },
    { intent: 'OpenTheAppsYouNeed', was: 'Search all of it together, or one kind at a time.', now: 'Each kind has a tab of its own. What you search for is looked for in all of them, and each tab says how many it holds.' },
    // Projects is the first tab of People, which goes on opening on Teammates
    { handle: 'PeopleTabs', was: 'The tabs of People: a kind of person each. The app opens on the first.', now: 'The tabs of People: {Spaces}, then a kind of person each. The app opens on the first kind of person.' },
    { handle: 'People', was: 'Everyone your PMS connections brought in: users, homeowners and guests. Search them by name, email or phone, and open one for their bookings, the tasks given to them and the listings they own.',
      now: 'Everyone you work with and host: your teammates, homeowners and {guests}, and your {spaces} with the people in each. Search people by name, email or phone, and open one for their {reservations}, the {tasks} given to them and the {listings} they own.' },
    { intent: 'KnowEveryGuestAndOwner', was: '- One search goes through all three, and says how many fit in each.', now: '- It opens on Teammates. Before that tab stands {Spaces}, to look after people by the {space} they are in: all that the {app} {Spaces} does, with the number it has in your {left menu}.\n- One search goes through all three kinds of people, and says how many fit in each.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'New teammate, over the first tab, gives', now: 'New teammate, over Teammates, gives' },
    { intent: 'PutPeopleAndWorkTogether', was: '- Projects stand in a tree, up to five levels deep.', now: '- {Spaces} stand in a tree, up to five levels deep. You find them in the {app} {Spaces} and in the first tab of {People}: the same page in both.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'the listings they own or stayed at, and the tags of those listings.', now: 'the {listings} they own, stayed at or clean, and the tags of those {listings}.\n- Open a teammate to see what they log in with, their {spaces}, the homes they clean and the {tasks} given to them. Their email address and phone number show only to whoever may read {private values}, and to whoever wrote them down.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
