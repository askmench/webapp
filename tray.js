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
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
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
    // what a program or an AI model reads and changes of the tasks of whom it acts for (apps/3901682.js)
    { handle: 'APITasks', name: 'Read your {tasks}', cover: 'far fa-list-check', under: [['APIEndpoints', 25]], bio: 'The {tasks} of the {member} the key acts as, as {Tasks} shows them: each with its status, its {space}, its day, whom it is given to, and how many of its {steps} are done. A new one is written as any {intent} is, with a line that says {@todo}.' },
    { handle: 'APITask', name: 'Read {a task} with its {steps}', cover: 'far fa-square-check', under: [['APIEndpoints', 26]], bio: 'One {task}: its words, every one of its {steps} with its own words and where it stands, and what was said about it. To say something about it, {reply} to it.' },
    { handle: 'APITaskStatus', name: 'Set where {a task} stands', cover: 'far fa-circle-half-stroke', under: [['APIEndpoints', 27]], bio: 'Sets the status of {a task} or of one of its {steps}, as the {member} the key acts as. {A task} is done after its {steps}, and once the last of them is done it is done by itself.' },
    // connecting an app one thing at a time, whom a connection serves and who takes it over (apps/3900164.page.window.js, apps/3900164.keeps.js, apps/3900164.trouble.js)
    { handle: 'WhereAKeyIsMade', name: 'Where a Key Is Made', cover: 'far fa-key', under: [['PMSImporter', 45]], bio: 'The page of each {app} that makes its keys: the window that connects one opens it. Only a page written by the {site} itself, or by whoever made this {Mench}, counts, since {a member} is sent there.' },
    { handle: 'PMSKeeper', name: 'Keepers of {Connections}', cover: 'far fa-user-shield', under: [['PMSImporter', 46], ['SaysOfTwo']], bio: 'Who keeps {a connection} that was taken over: the number of the link. Any other is kept by whoever made it. Written by the {site} itself as somebody takes one over, and only then.' },
    { handle: 'KeptByNobody', name: '{Connections} Kept by Nobody', cover: 'far fa-user-slash', under: [['PMSImporter', 47]], bio: 'Whoever kept each of these is in none of its {spaces} any more. It goes on working for as many days as @DaysAConnectionIsKeptByNobody says, and whoever runs one of its {spaces} can take it over.' },
    { handle: 'PMSTrouble', name: '{Connections} That Stopped', cover: 'far fa-plug-circle-exclamation', under: [['PMSImporter', 48], ['PrivateValues']], bio: 'Each of these has not worked for a while, and somebody was asked to repair it: the link says how, since when, and what its {app} answered. It leaves the list once it works again.' },
    { handle: 'RepairedByANewKey', name: 'Needs a New Key', cover: 'far fa-key', under: [['WhatLinksSay', 46]], bio: 'The {app} no longer takes the key {a connection} has: whoever keeps it types a new one.' },
    { handle: 'RepairedByASignIn', name: 'Needs a New Sign-In', cover: 'far fa-right-to-bracket', under: [['WhatLinksSay', 47]], bio: 'The {app} no longer takes the sign-in of {a connection}: whoever keeps it signs in there again.' },
    { handle: 'RepairsItself', name: 'Repairs Itself', cover: 'far fa-clock', under: [['WhatLinksSay', 48]], bio: 'The {app} of {a connection} is slow or away. It is asked again and again, and what was missed is read then.' },
    { handle: 'DaysAConnectionIsKeptByNobody', name: 'Days {a Connection} Is Kept by Nobody', cover: 'far fa-hashtag', under: [['HospitalityLimits', 99, '14']], bio: 'How many days {a connection} goes on working once whoever kept it is gone from its {spaces}.' },
    { handle: 'MinutesUntilTroubleIsTold', name: 'Minutes until Trouble Is Told', cover: 'far fa-hashtag', under: [['HospitalityLimits', 100, '10']], bio: 'How many minutes {a connection} needs a new key or sign-in before somebody is asked for it.' },
    { handle: 'HoursUntilAnAppAwayIsTold', name: 'Hours until an {App} That Is Away Is Told', cover: 'far fa-hashtag', under: [['HospitalityLimits', 101, '24']], bio: 'How many hours an {app} does not answer {a connection} before somebody is asked to look at it.' },
    { handle: 'SignInsBegunAnHour', name: 'Sign-Ins Begun an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 102, '60']], bio: 'How many {apps} {a member} may begin to sign in to within an hour.' },
    { handle: 'ConnectorLevels', name: 'What {a Connection} May Do', cover: 'far fa-sliders', under: [['ConnectorsMenus', 6]], bio: 'What {a connection} may do at its {app}, as one choice. Each kind of thing the {app} holds can still be chosen by itself.' },
    { handle: 'ConnectorLevelsRead', name: 'Read', cover: 'far fa-eye', under: [['ConnectorLevels', 1]], bio: '{Mench} shows what is there, and keeps it up to date. It changes nothing.' },
    { handle: 'ConnectorLevelsAnswer', name: 'Read and answer', cover: 'far fa-comment', under: [['ConnectorLevels', 2]], bio: 'And people are answered from here: {guests}, and whoever wrote an email or a text.' },
    { handle: 'ConnectorLevelsChange', name: 'Read and change', cover: 'far fa-pen', under: [['ConnectorLevels', 3]], bio: 'And what is there can be changed from here. What {an AI model} would change waits until you press Approve.' },
    { handle: 'ConnectorLevelsBoth', name: 'Read, answer and change', cover: 'far fa-pen-to-square', under: [['ConnectorLevels', 4]], bio: 'And the rest can be changed from here too: {reservations}, {listings}, prices. What {an AI model} would change waits until you press Approve.' },
    { handle: 'ConnectorStandsSignIn', name: 'Sign In and Ask', cover: 'far fa-right-to-bracket', under: [['ConnectorStands', 3]], bio: 'Sign in at the {app} itself. {An AI model} you ask then works in it for you. A few want a key, or an application you make there first, and say so.' },
  ],
  /** @type {any[][]} */ links: [
    // the page of each app that makes its keys
    ...[['Guesty', 'app.guesty.com'], ['PriceLabs', 'app.pricelabs.co'], ['twilio', 'console.twilio.com'], ['WhatsApp', 'business.facebook.com/wa/manage/home/'], ['Render', 'dashboard.render.com/u/settings#api-keys'], ['AWS', 'console.aws.amazon.com/iam/home#/users'],
      ['Paypal', 'developer.paypal.com/dashboard/applications/live'], ['Stripe', 'dashboard.stripe.com/apikeys'], ['GIPHY', 'developers.giphy.com/dashboard/'], ['Plaid', 'dashboard.plaid.com/developers/keys'], ['GitHub', 'github.com/settings/developers'],
      ['GoogleWorkspace', 'console.cloud.google.com/apis/credentials'], ['GoogleCalendar', 'console.cloud.google.com/apis/credentials'], ['GoogleDrive', 'console.cloud.google.com/apis/credentials']].map(([app, at]) => ['WhereAKeyIsMade', app, null, 'https://' + at, '']),
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // the shelf holds what works (apps/6287.page.js), and a connection says whom it serves
    { handle: 'ConnectorStandsReady', was: 'Mench speaks to these today. Add a connection and it stays in step by itself.', now: 'Each of these has {a connector} of its own here: what it holds is brought in and stays up to date by itself, and {an AI model} answers with your own key.' },
    { handle: 'ConnectorStandsOnRequest', was: 'On Request\nNo connector is built for these yet. The first request for one sends it to an administrator, who has it built.', now: 'Not Here Yet\nNobody has built {a connector} for these. One press asks for it, and {an administrator} decides whether it is built.' },
    // connecting an app one thing at a time, and what becomes of a connection
    { handle: 'Paypal', was: 'and the connection is what a site takes payments through once that is built; transactions and invoices stay at PayPal.', now: 'and what is sold on {a site} is paid into the {connection} in the {space} of that {site}: {invoices} are made and sent through it, and {PayPal} says when one is paid.' },
    { intent: 'ConnectWhatYouUse', by: '', was: 'For each part of it you choose whether {Mench} may read, or read and write.', now: 'You open the page where the {app} makes its key, paste the key here, and see at once whose account it is. You choose what {Mench} may do there: read, answer, or change.' },
    { intent: 'ConnectWhatYouUse', by: '', was: 'you are asked which of the two stands.', now: 'you are asked which of the two stands. Should a key stop working, whoever keeps the {connection} is asked for a new one. Should they leave, whoever runs one of its {spaces} takes it over, and everything it brought in stays.' },
    // the tasks a program or an AI model reads and changes (apps/3901682.js)
    { intent: 'GiveWorkAndSeeItDone', was: '- Tasks is an app by itself, and the first tab of Operations.', now: '- Connect Claude, {ChatGPT} or another {agent} to {Mench}, and it reads your {tasks} there and sets where each stands, as you.\n- Tasks is an app by itself, and the first tab of Operations.' },
    // the left menu of the site that is called Records now
    { handle: 'LeftMenuofChains', was: 'Left Menu of Chains\nThe left menu of Chains,', now: '{Left Menu} of {Records}\nThe {left menu} of {Records},', to: 'LeftMenuofRecords' },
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
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on {Mench} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what is left to do on Mench is one task there (AGENTS.md says when this is read)
    { key: 'WorkFromTheOneListOfWhatIsLeft', by: '', after: 'DoEachThingTheWayItIsDoneHere', refs: ['tasks'], title: 'Work from the one list of what is left, so nobody builds a thing twice',
      when: 'Before a piece of work on Mench is begun, and once it is done.',
      words: 'What is left to do on Mench is one {task}, https://mench.com/WorkThroughWhatIsLeft, and each thing on it is one of its {steps}. It is read by the people of the {space} @@MENCH alone.\n\n1. Read it before you begin: `GET /api/tasks/WorkThroughWhatIsLeft` in a browser where one of them is signed in, or the tool `read_task` where they connected you to Mench. Each of its {steps} says what is to be done and what was decided about it.\n2. Build only what the {member} you work for said yes to. What is {Working} is somebody\'s already: leave it to them.\n3. Say that you are on it. Set what you took to {Working} (`POST /api/tasks/state` with `task`, `step` and `state`, or the tool `set_task_status`), and comment on the {task} which chat you are and what you took (`POST /api/tasks/comment` with `task` and `text`, or the tool `reply_to_intent`).\n4. Set it to {Finished} once it is live and you have looked at it there. What stands above it follows by itself.\n5. What you find on the way and leave undone goes on the list the same day: a line `#WithAHashtagOfItsOwn` in the {intent} it belongs under starts it, for the same readers.' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
