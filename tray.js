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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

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
    // every change of a connected app within a minute, and proven once a day (apps/3900164.instep.js)
    { handle: 'PMSProofs', name: 'Proofs of {Connections}', cover: 'far fa-circle-check', under: [['PMSImporter', 44], ['PrivateValues']], bio: 'Once a day everything {a connection} keeps in step is read whole and compared with what {Mench} holds. Each is a link from here to the {connection}, written by it: its number is the kind that was read, and it says how many records were read and how many differed and were put right.' },
    { handle: 'ActionBothSides', name: 'Changed on Both Sides', cover: 'far fa-right-left', under: [['ActionsThatCount', 17]], bio: 'A value you changed on {Mench} was changed in its app too, before yours was sent. Nothing was sent, and it waits until you say which of the two stands.' },
    { handle: 'SecondsBetweenLooksForChanges', name: 'Seconds Between Looks for Changes', cover: 'far fa-hashtag', under: [['HospitalityLimits', 92, '60']], bio: 'How often an app that can say what changed is asked it. What it calls {Mench} about comes at once besides.' },
    { handle: 'MinutesALookGoesBack', name: 'Minutes a Look for Changes Goes Back', cover: 'far fa-hashtag', under: [['HospitalityLimits', 93, '10']], bio: 'How far before the last change a look begins, for what an app lists a little late.' },
    { handle: 'ChangesReadInOneLook', name: 'Changes Read in One Look', cover: 'far fa-hashtag', under: [['HospitalityLimits', 94, '40']], bio: 'How many changed records of a kind one look has read again at the most. The next look goes on from there.' },
    { handle: 'MinutesWithoutALook', name: 'Minutes Without a Look', cover: 'far fa-hashtag', under: [['HospitalityLimits', 95, '15']], bio: 'After how many minutes in which an app could not say what changed its records are read whole on the clock again, and the {connection} says so.' },
    { handle: 'HoursBetweenProofs', name: 'Hours Between Proofs', cover: 'far fa-hashtag', under: [['HospitalityLimits', 96, '24']], bio: 'How often everything {a connection} is asked about every minute is read whole and compared all the same.' },
    { handle: 'MinutesBeforeAProof', name: 'Minutes Before a Proof', cover: 'far fa-hashtag', under: [['HospitalityLimits', 97, '20']], bio: 'How long the server has run before it begins to read everything whole for a proof.' },
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // what a connection holds lies locked (sitekey.js)
    { handle: 'TestNothingSealed', was: 'Every value on the ledger reads as it was written', now: 'What {connections} hold lies locked' },
    { handle: 'TestNothingSealed', was: 'Until 10 December 2026 some values were encrypted on the ledger. The server opened each one at its start and wrote it back as it reads; the member keys that opened them are deleted once none is left.',
      now: 'The keys, the passwords and the tokens by which {connections} reach their services, older ones too: each lies locked, so that a copy of the database alone opens none of them. This counts the ones that do not.' },
    { handle: 'TestSiteKeyReady', was: 'It never hides a value on the ledger, and is kept nowhere in the database.', now: 'What {connections} hold is locked with it. It is kept nowhere in the database.' },
    { handle: 'TestPrivate', was: 'Whether what is private stays private now that every value is written as it reads: nothing is encrypted, and what is nobody else\'s to see is never shown.', now: 'Whether what is private stays private: what {connections} hold lies locked, and what is nobody else\'s to see is never shown.' },
    { handle: 'PMSCredentials', was: 'and what a member enters is kept as a private value.', now: 'and what {a member} enters is kept locked, as {a private value}.' },
    { handle: 'PMSAccessToken', was: 'It is kept on the connection as a private value and used until it ends.', now: 'It is kept on the {connection}, locked, and used until it ends.' },
    { handle: 'AIAPIKey', was: 'then kept as a private value: never shown again,', now: 'then kept locked, as {a private value}: never shown again,' },
    { handle: 'PMSWebhook', was: 'with the key its calls are signed with: a private value.', now: 'with the key its calls are signed with: {a private value}, and locked.' },
    { intent: 'KeepPrivateWhatIsPrivate', was: 'A key is never shown again, to you included.', now: 'The key of {a connection} is locked, and never shown again, to you included.' },
    // what a left menu is, whose it is and what stands in it (leftmenu.js)
    { handle: 'LeftMenu', was: "The menu at the left of every page: its entries and its buttons, in order. An entry is an app with a view, something to open: a connector, a skill or a loop alone is in no menu. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member's own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, the second one, for every member who may open its app); fold, the control that folds the menu; foot, listed at its foot.",
      now: "The {left menu} of everyone whose {site} or {space} has none of its own. What stands under it, in order, is the menu: its {apps}, then its {widgets}. {An app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu. {Members} pin {apps}, {intents} and {entities} over the one they have, and sort them all." },
    { handle: 'SiteLeftMenus', was: "The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is an entity named after its site: the apps placed under it, in the order of their numbers, are the order of that site's menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own. An intent or an entity placed under one stands in that menu with the app that opens it.",
      now: 'The {left menus} of {sites}, one for each {site} that has its own. Each is {an entity} named after its {site}: what stands under it, in the order of its numbers, is the menu of everyone there with none closer to them, its {apps}, {intents} and {entities}, then its {widgets}.' },
    { handle: 'PersonalLeftMenus', was: "The left menus members made for themselves, one for each site they shaped it on. Each is an entity named after its member and its site; the apps placed under it, in the order of their numbers, are that member's left menu there. An intent or an entity placed under one stands in that menu with the app that opens it. Open the cog at the foot of the open menu to make yours.",
      now: 'What {members} pinned and sorted in their {left menus}, one for each {site} they did it on. Each is {an entity} named after its {member} and its {site}, and holds what they changed of the menu they have there: the {apps}, {intents} and {entities} they pinned, and where they put things. Pin from the three dots of {an intent} or {an entity}, and sort with the cog at the foot of the menu.' },
    { handle: 'DefaultLeftMenu', was: "The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site's follows and blocks on the ledger.",
      now: 'The {left menu} of everyone who opens this {site}: its {apps}, {intents} and {entities}, in order, and its {widgets}. {Members} pin and sort over it.' },
    { handle: 'LeftMenuEditor', was: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, entities and intents in it, in one order, and the widgets under them.',
      now: 'The window that changes {a left menu}, opened by any {member} from the cog at the foot of the menu: the {apps}, {intents} and {entities} in it, in one order, and for who may choose them the {widgets} under them.' },
    { handle: 'LeftMenuWidgets', was: 'One whose link here says "on" is shown until a member turns it off; any other is shown once a member turns it on, for themselves, on that site.', now: 'One placed under {a left menu} is on in that menu. Under {Left Menu} itself it is on for everyone whose {site} or {space} says nothing else.' },
    { handle: 'MayChangeMenus', was: 'Customize the Left Menu\nPut apps, entities, intents and widgets in an order of their own in their left menu.', now: 'Change Any {Left Menu}\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it.' },
    { handle: 'FoldMenu', was: 'The choice is kept in the browser.', now: 'The choice goes with you to every device.' },
    { intent: 'ChooseYourMenu', was: "A site's menu shows the apps the site follows. Members who were given it, as Superpowers says, put apps, people, intents and widgets in an order of their own, with the cog at the foot of the menu. While theirs differs from the site's, the window it opens has Reset to default. To be in a menu",
      now: "What you open often belongs in your {left menu}. Press the three dots beside any {intent} or any {entity}, {an app} among them, and pin it there. Then put it in its place among your {apps}: carry it up or down with the mouse, or press the cog at the foot of the menu, on a phone too. What the {site} puts in its menu later still reaches you. While yours differs from the {site}'s, the window of the cog has Reset to default. To be in a menu" },
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on the {ledger} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // changed here and at the PMS as well: whoever changed it here is asked which stands (apps/3900164.both.js)
    { handle: 'PMSChanges', was: '3 not taken by it.', now: '3 not taken by it, 4 changed there as well meanwhile, so that whoever changed it here is asked which of the two stands.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    // what guests want, in more of the words they use
    { intent: 'GetInBeforeTheCheckInTime', was: 'They ask to get in before the home\'s check-in time.', now: 'They ask for an early check-in: to get in before the home\'s check-in time.' },
    { intent: 'StayPastTheCheckOutTime', was: 'They ask to stay past the home\'s check-out time.', now: 'They ask for a late check-out: to stay past the home\'s check-out time.' },
    { intent: 'LeaveTheirBags', was: 'They ask to leave bags, or to have something kept for them.', now: 'They ask to leave bags or luggage before or after their stay, or to have something kept for them.' },
    { intent: 'BeBroughtSomething', was: 'They ask for towels, sheets, blankets, soap, a crib', now: 'They ask for towels, linen, blankets, soap, a crib' },
    { intent: 'GetBackWhatTheyLeftBehind', was: 'They have left, and something of theirs is still in the home.', now: 'They have left, and something they lost or forgot is still in the home.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
