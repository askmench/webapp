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
    { handle: 'MayAddTeammates', name: 'Add Teammates', cover: 'far fa-user-plus', under: [['KeyActions', 32]], bio: 'Make an account for somebody who has none yet, with their name and their email address or phone number, and add them to {a space} they run. Somebody who has an account already is never given a second one, nor another way to log in.' }
  ],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ named: [],
  // Apps opens on its connectors: its tabs are one kind each, and none holds them all together
  /** @type {any[][]} */ apart: [['AppsTabs', 'AppsTabsAll']],
  /** @type {any[][]} */ merged: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { intent: 'ChangeAPageInItsPart', by: '', was: '`page/bring.test.js` names each line that does otherwise.', now: '`page/bring.test.js` names each line that does otherwise.\n\nA style stands with what draws it: `apps/<id>.css` dresses what the parts with that number alone draw, and is sent with their code; `web/styles.css` dresses what several of them draw. `sheets.test.js` names each style that stands elsewhere.' },
    { handle: 'AppsTabs', was: 'What there is: every app, the connectors, the views, the skills and the loops.', now: 'What there is: the {connectors}, the views, the {skills} and the {loops}.' },
    { handle: 'AppsTabsAll', was: 'Every app, whatever it does.', now: 'Everything there is, however it stands.' },
    { intent: 'OpenTheAppsYouNeed', was: 'Search all of it together, or one kind at a time.', now: 'Each kind has a tab of its own. What you search for is looked for in all of them, and each tab says how many it holds.' },
    { intent: 'PutPeopleAndWorkTogether', was: 'Somebody added to a project can open every project under it.', now: 'Somebody added to {a space} can open every {space} under it.\n- Somebody who has no account yet is added with New teammate: their name, their email address or phone number or both, the {space} and their role. They have an account from then on and log in with either one, by a code. It is for whoever runs the {space} and was given the right to add teammates.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'with a tab for each kind: the people who work in it, homeowners and guests.', now: 'with a tab for each kind: the people who work in it, homeowners and {guests}. Your teammates who have an account on {Mench} stand beside the people who work in it, also those your booking system does not know.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'is one person, whichever connection they came through.', now: 'is one person, whichever connection they came through.\n- New teammate, over the first tab, gives somebody an account and adds them to {a space} you run, in one window.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
