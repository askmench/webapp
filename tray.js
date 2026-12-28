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
               What a link says may be an entity: '@@Handle', by the handle it was born with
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
    // what only an administrator could do, each a key action that can be given to a member by itself (rights.js, apps/10957.md)
    { handle: 'MayReadPrivateValues', name: 'Read Private Values', cover: 'far fa-eye', under: [['KeyActions', 1]], bio: 'Read what {a member} otherwise sees of themselves alone: their email and phone, what they viewed, saved and answered, and what {connections} of others brought in. And the whole {sheet} of any {intent}, and who signed {an agreement}. Never a password or a key.' },
    { handle: 'MayRunEverySpace', name: 'Run Every {Space}', cover: 'far fa-users', under: [['KeyActions', 6]], bio: 'Be {an administrator} of every {space} and every {site}: who is in it, its {tasks}, its settings, its {domains}, and what is only for who runs it, such as {payroll}.' },
    { handle: 'MayGoPastLimits', name: 'Go Past the Limits', cover: 'far fa-forward', under: [['KeyActions', 12]], bio: 'Make as many {entities} and changes by hand in an hour as they need, bring in more of their own data in a day, and connect as many {domains} as they like. And a new account is held to no less. How many {intents}, messages and files an hour holds for everybody.' },
    { handle: 'NamesOfferedToAModel', name: 'Names Offered to a Model', cover: 'far fa-hashtag', under: [['AskingLimits', 50, '8']], bio: 'Where a name {an AI model} gives fits several {listings}, {reservations} or people, how many of them it is told at the most, so that it says which.' },
    // what a link says by naming an entity (named.js), and the test case that each of them is there (apps/3904955.js)
    { handle: 'TestWhatLinksSay', name: 'What Links Say', cover: 'far fa-quote-left', under: [['TestChain', 13]], bio: 'Every {entity} that {links} say something by is on the {ledger}.' },
    { handle: 'WhatLinksSay', name: 'What Links Say', cover: 'far fa-quote-left', under: [['MENCHPlatform', 48], ['ContextEnds', 31, '1']], bio: 'What a link says by naming {an entity}, in place of a word typed in the code: who asked and whose key paid, where {Genie} stands with {a guest}, what a document was read from. Rename one, and every link that says it says it in the new words. Naming one brings no context to {an AI model}.' },
    { handle: 'AskedWithOwnKey', name: 'Asked, with Their Own Key', cover: 'far fa-key', under: [['WhatLinksSay', 1]], bio: 'Stands beside whoever asked for an answer that a key of their own paid for.' },
    { handle: 'AskedWithSharedKey', name: 'Asked, with a Shared Key', cover: 'far fa-users', under: [['WhatLinksSay', 2]], bio: "Stands beside whoever asked for an answer that somebody else's key paid for, one shared with {a space}." },
    { handle: 'PaidWithSharedKey', name: 'Paid, with a Key They Share', cover: 'far fa-hand-holding-dollar', under: [['WhatLinksSay', 3]], bio: 'Stands beside the {member} whose shared key paid for an answer somebody else asked for.' },
    { handle: 'BilledForAnswer', name: 'Billed for This Answer', cover: 'far fa-receipt', under: [['WhatLinksSay', 4]], bio: 'Stands beside who an answer is for, such as {a space} or {a listing}. {AI Usage} splits what answers cost by it.' },
    { handle: 'AnsweredAsAgent', name: 'Answered as This Agent', cover: 'far fa-user-astronaut', under: [['WhatLinksSay', 5]], bio: 'Stands beside the {agent} an answer was written as, so that a reply to it is answered as the same one.' },
    { handle: 'AnswerAskedAgainByItsLoop', name: 'Asked Again at Its Next Run', cover: 'far fa-arrows-rotate', under: [['WhatLinksSay', 6]], bio: 'What became of an answer {a loop} waited for when the server was updated: it is asked again as that {loop} asks it.' },
    { handle: 'AnswerOfATrial', name: 'Answered in a Trial', cover: 'far fa-vial', under: [['WhatLinksSay', 7]], bio: '{An AI model} was tried in {AI Settings} and answered. What that took stands beside it.' },
    { handle: 'AnswerOnASharedKey', name: 'Paid Without an Answer', cover: 'far fa-hand-holding-dollar', under: [['WhatLinksSay', 8]], bio: 'An answer somebody else asked for did not come, and the shared key of this {member} paid for what it took.' },
    { handle: 'ReadThroughAConnection', name: 'Read for an Answer', cover: 'far fa-plug', under: [['WhatLinksSay', 9]], bio: 'Stands beside {an intent} that holds what {an AI model} read through {a connection}, with the action it read it by.' },
    { handle: 'LookedUpByAnAIModel', name: 'Looked Up for an Answer', cover: 'far fa-magnifying-glass', under: [['WhatLinksSay', 10]], bio: 'A web page that only {an AI model} looked up. It is open to everybody once a {member} brings it on, or an open {intent} references it.' },
    { handle: 'GenieWaitsForAPerson', name: 'Waits for a Person', cover: 'far fa-hourglass-half', under: [['WhatLinksSay', 11]], bio: '{Genie} read a message of {a guest} and waits for somebody to say what is answered.' },
    { handle: 'GenieAnswerSent', name: 'Sent by a Person', cover: 'far fa-paper-plane', under: [['WhatLinksSay', 12]], bio: 'What {Genie} wrote for {a guest} was read by a person and sent.' },
    { handle: 'GenieAnsweredItself', name: 'Sent by {Genie}', cover: 'far fa-robot', under: [['WhatLinksSay', 13]], bio: '{Genie} was sure enough, and answered {a guest} by itself.' },
    { handle: 'GenieAnswerSetAside', name: 'Set Aside', cover: 'far fa-box-archive', under: [['WhatLinksSay', 14]], bio: 'A person looked at what {Genie} read of a message, and nothing of it was sent.' },
    { handle: 'GenieChatTurn', name: 'A Turn of a Chat', cover: 'far fa-comments', under: [['WhatLinksSay', 15]], bio: 'What {Genie} was asked in the chat where a {member} tries it, with the number of that chat.' },
    { handle: 'GenieGuestConversation', name: 'A Conversation with a Guest', cover: 'far fa-comment', under: [['WhatLinksSay', 16]], bio: 'What {Genie} read in {a conversation} with {a guest}, with the number of the {intent} that {conversation} is.' },
    { handle: 'ImportedConversation', name: 'An Imported Conversation', cover: 'far fa-message', under: [['WhatLinksSay', 17]], bio: '{An intent} that holds {a conversation} brought in from another AI service, with a mark by which it is found again and when it began.' },
    { handle: 'ImportedDocument', name: 'An Imported Document', cover: 'far fa-file-lines', under: [['WhatLinksSay', 18]], bio: '{An intent} that holds a document brought in from another AI service, with a mark by which it is found again.' },
    { handle: 'ImportedMemory', name: 'What Another AI Remembered', cover: 'far fa-brain', under: [['WhatLinksSay', 19]], bio: '{An intent} that holds what another AI service remembered of its {member}, with a mark by which it is found again.' },
    { handle: 'ImportedInstruction', name: 'What Another AI Was Told to Do', cover: 'far fa-list-check', under: [['WhatLinksSay', 20]], bio: '{An intent} that holds how a {member} told another AI service to answer, with a mark by which it is found again.' },
    { handle: 'KnowledgeFile', name: 'From a File', cover: 'far fa-file', under: [['WhatLinksSay', 21]], bio: 'A document read from a file, with a mark of its words, so that the same words are not added twice, and the name of the file.' },
    { handle: 'KnowledgePage', name: 'From a Web Page', cover: 'far fa-globe', under: [['WhatLinksSay', 22]], bio: 'A document read from a web page, with a mark of its words, so that a page read again is known to have changed or not, and its address.' },
    { handle: 'KnowledgeFolder', name: 'From a Repository or a Folder', cover: 'far fa-folder-tree', under: [['WhatLinksSay', 23]], bio: '{An intent} that leads to every document of {a repository} or of a folder, with a mark of all of them, and what it is called.' },
    { handle: 'KnowledgeDocument', name: 'A Document of a Repository or a Folder', cover: 'far fa-file-code', under: [['WhatLinksSay', 24]], bio: 'One document of {a repository} or of a folder, with a mark of how it stands there, and its path.' },
    { handle: 'DistilledSource', name: 'What Was Read', cover: 'far fa-book-open', under: [['WhatLinksSay', 25]], bio: '{An intent} that keeps the pasted words or the web page that were distilled, with a mark of its words.' },
    { handle: 'DistilledPiece', name: 'A Piece That Was Kept', cover: 'far fa-puzzle-piece', under: [['WhatLinksSay', 26]], bio: '{An intent} kept from what a model made of a text, with the number of that and which of its pieces it is.' },
    { handle: 'DistilledName', name: 'Chosen for a Name', cover: 'far fa-user-tag', under: [['WhatLinksSay', 27]], bio: 'The {entity} a {member} chose for a name that stands in what a model made of a text, with which of its names it is.' },
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // what these key actions cover, now that every gate asks for one (rights.js)
    { handle: 'MayOpenLimitedIntents', was: 'Read any intent on the site, whoever it is limited to.', now: 'Read any {intent} on the {site}, whoever it is limited to, with the photos in it, and like, save or answer it.' },
    { handle: 'MayRemoveIntents', was: 'Take an intent somebody else wrote off the site.', now: 'Take {an intent} somebody else wrote off the {site}, or what somebody did with one, such as a view or a signature.' },
    { handle: 'MayManageBilling', was: 'Read what every company owes, make its invoices, and turn automatic charging on or off.', now: 'Read every {invoice} and what every company owes, make its {invoices}, choose the account they are paid into, turn automatic charging on or off, and sell again what is no longer on sale.' },
    { handle: 'MayPlaceEntities', was: 'Put any entity under another, and take it out again: the lists and menus of the site are made of that.', now: 'Put any {entity} under another, in its place there, and take it out again: the lists, the menus and the groups of {apps} are made of that. And copy {an entity} with what stands around it.' },
    { handle: 'MayImportFacts', was: 'Have the site read which AI models and emoji are new, and what is known of them.', now: 'Have the {site} read which {AI models} and emoji are new and what is known of them, and connect what that is read from.' },
    { handle: 'MayChangeIntents', was: 'Edit an intent somebody else wrote, but no loop: it acts with the rights of its writer.', now: 'Edit {an intent} somebody else wrote, but no {loop}: it acts with the rights of its writer. The {site} works by what they write themselves: its rules, its {skills}, and what {an app} without code shows.' },
    { handle: 'MayChangeEntities', was: 'Change the name, handle, picture and description of an entity somebody else made.', now: 'Change the name, {handle}, picture and description of {an entity} somebody else made. What its {profile} holds is private, and takes reading {private values} too.' },
    { handle: 'MayConnectApps', was: 'Connect a service outside Mench, and bring in what it holds.', now: 'Connect a service outside {Mench}, bring in what it holds, and send it the changes they confirm.' },
    { intent: 'DecideWhoMayDoWhat', was: '- Whoever has the superpower of Ideation may take them all.', now: '- Whoever has the {superpower} of {Ideation} may take them all. Reading {private values}, running every {space} and going past the limits are actions like the others: only what would let somebody take more than they were given stays {an administrator}\'s, such as who is given one.' },
    { intent: 'ReadAdministratorsFromTheLedger', by: '', was: 'It is the one superpower for now; dividing it among several kinds of moderator is for later.', now: 'It is the one {superpower}. What it lets somebody do is divided into key actions, which can each be given by itself: whatever is for some and not for others asks for its action, and never whether somebody is {an administrator}.' },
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
    // what an AI model may do at Guesty, PriceLabs and Twilio (hostacts.js), and how Guesty is kept in step (apps/3900164.instep.js)
    { intent: 'LetAnAIModelActForYou', by: '', was: 'Whatever it would change there waits until you approve it.', now: 'Whatever it would change there waits until you approve it: in {Guesty} other nights, another home or the end of {a reservation}, blocked nights, an answer to {a guest} or what {a listing} says, in {PriceLabs} a price, in {Twilio} a text. What is about your {guests} it looks at only where not everybody reads the answer.' },
    { intent: 'ConnectWhatYouAlreadyUse', by: '', was: 'It then stays up to date by itself.', now: 'It then stays up to date by itself. What changes in {Guesty} is here within a minute, and once a day all of it is compared. Where you changed a thing here and somebody changed it there, you are asked which of the two stands.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what an AI model may do at Guesty, PriceLabs and Twilio (hostacts.js)
    { key: 'WorkInGuesty', by: '', after: 'ActOnlyWithApproval', refs: ['Guesty', 'PMSActions'], title: 'Say what an AI may do in {Guesty}, and what each action needs', when: 'When {an AI model} may act through {a connection} to {Guesty}.',
      words: `Each {intent} below is one thing {an AI model} can do in {Guesty}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'SeeHowAReservationStands', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'See how one {reservation} stands at the moment, and whether it can be changed from here', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `One {reservation} as {Guesty} holds it now: its {listing}, its nights, how many {guests}, its status, what it costs and what was paid. can_be_changed says whether its nights, its home or its end can be changed from here: only of one made by hand, an owner's stay or one of the {member}'s own website. One of a booking site is changed at that site, and nothing here changes it: say so.

reservation: its confirmation code, or the {guest}'s name` },
    { key: 'SeeWhatHoldsTheNightsOfAListing', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'See which nights of one {listing} are free at this moment, and who holds the others', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `Asked of the {calendar} of {Guesty} itself, so it is right to the minute. Look here before you propose nights.

listing: the name of the {listing}
first_night: the first night, as 2026-12-31
last_night: the last night, as 2027-01-02: only the first unless said` },
    { key: 'SeeWhatAListingSays', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'See what one {listing} says of itself, and which of its fields can be changed', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `The title, the descriptions, the times, the fees and the limits of a {listing}, each under the name of its field, and the names of its custom fields. What a custom field holds is not told to you, since a door code may be among them. Read a text before you propose to change it, and send back the whole of it with your change in it.

listing: the name of the {listing}` },
    { key: 'ChangeTheNightsOfAReservationOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Give {a reservation} other nights, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `Move, extend or shorten a {reservation} that can be changed from here. Nights somebody else holds cannot be proposed.

reservation: its confirmation code, or the {guest}'s name
arrives: the new day of arrival, as 2026-12-31: as it is unless said
leaves: the new day of departure: as it is unless said
price: app for the price the app works out for the new nights, same to keep the fare it has. The app's own unless said
fare: another fare for the whole stay, as a number, in place of price
why: one line that says why. It is kept with the change` },
    { key: 'MoveAReservationToAnotherHomeOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Move {a reservation} to another home, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `The same nights in another {listing} of the same {connection}.

reservation: its confirmation code, or the {guest}'s name
listing: the name of the {listing} it moves to
price: app for the price the app works out for the new nights, same to keep the fare it has. The app's own unless said
fare: another fare for the whole stay, as a number, in place of price
why: one line that says why. It is kept with the change` },
    { key: 'GiveALateCheckOutOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Give {a guest} a late check-out, with a charge or without, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `The hour a {guest} leaves at on their last day, and what that costs them. You are told when somebody else arrives that day.

reservation: its confirmation code, or the {guest}'s name
time: the hour they leave, as 14:00
charge: how much is added to the {reservation}, as a number: nothing unless said
why: one line that says why. It is kept with the change` },
    { key: 'CancelAReservationOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Cancel {a reservation}, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `End a {reservation} that can be changed from here. Its nights are on sale again at once. Nothing that was paid is given back by this: say so where something was paid.

reservation: its confirmation code, or the {guest}'s name
by: who cancels: us, guest or owner. Us unless said
why: one line that says why. It is kept with the change` },
    { key: 'MakeAReservationOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Make {a reservation} by hand, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `A new {reservation} in {Guesty}. It closes those nights on every {channel}.

listing: the name of the {listing}
arrives: the day of arrival, as 2026-12-31
leaves: the day of departure
guest: the name of {a guest} the {connection} knows, or first and last name of a new one
email: of a new {guest}, whose phone is needed too. Never make one up
phone: of a new {guest}, with its country code
adults: how many: 1 unless said
children: how many: none unless said
fare: for the whole stay, as a number: {Guesty} prices it unless said
cleaning: the cleaning fee, as a number: that of the {listing} unless said
state: confirmed, reserved (its nights are held) or inquiry (they are not). Confirmed unless said` },
    { key: 'BlockNightsOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Block nights of {a listing}, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `Nobody can book these nights, on any {channel}. Nights somebody stays cannot be proposed.

listing: the name of the {listing}
first_night: the first night, as 2026-12-31
last_night: the last night, as 2027-01-02: only the first unless said
reason: maintenance, owner, hold, emergency or other
why: one line that says why. It is kept with the change` },
    { key: 'OpenBlockedNightsOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Open nights again that were blocked by hand, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `Anybody can book them again. Only nights that somebody blocked by hand are opened: the others stay as they are.

listing: the name of the {listing}
first_night: the first night, as 2026-12-31
last_night: the last night, as 2027-01-02: only the first unless said
why: one line that says why, where there is something to say` },
    { key: 'AnswerAGuestOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Write to {a guest}, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `One {message} in the {conversation} of a {reservation}, sent the way its {guest} last wrote: by the booking site, by email or by text. Write it as the {member} would, ready to send, in the language of the {guest}. It says nothing you do not know.

reservation: its confirmation code, or the {guest}'s name
words: the whole {message}` },
    { key: 'ChangeAListingOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Change what {a listing} says, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `One field of a {listing}: its title, one of its descriptions, a time, a fee or a limit. Look at what it says first.

listing: the name of the {listing}
field: the name of the field, as you were told it
to: what it holds from then on, all of it` },
    { key: 'ChangeACustomFieldOnceApproved', by: '', after: 'WorkInGuesty', refs: ['Guesty', 'PMSActions'], title: 'Change a custom field of {a listing}, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Guesty}.',
      words: `One custom field of a {listing}. What it holds now is shown to the {member} beside what it would, and not to you.

listing: the name of the {listing}
field: the name of the custom field, as you were told it
to: what it holds from then on, all of it` },
    { key: 'WorkInPriceLabs', by: '', after: 'ActOnlyWithApproval', refs: ['PriceLabs', 'PMSActions'], title: 'Say what an AI may do in {PriceLabs}, and what each action needs', when: 'When {an AI model} may act through {a connection} to {PriceLabs}.',
      words: `Each {intent} below is one thing {an AI model} can do in {PriceLabs}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'SeeThePricesOfAListing', by: '', after: 'WorkInPriceLabs', refs: ['PriceLabs', 'PMSActions'], title: 'See what {a listing} costs, night by night', when: 'When {an AI model} works through {a connection} to {PriceLabs}.',
      words: `The base, the lowest and the highest price {PriceLabs} holds for a {listing}, the base it recommends, and what each night costs with how much it is asked for. Look here before you propose a price.

listing: the name of the {listing}
first_night: the first night, as 2026-12-31: today unless said
last_night: the last night: two weeks unless said` },
    { key: 'ChangeABasePriceOnceApproved', by: '', after: 'WorkInPriceLabs', refs: ['PriceLabs', 'PMSActions'], title: 'Change the base, the lowest or the highest price of {a listing}, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {PriceLabs}.',
      words: `Every night of the {listing} is priced from its base, never below its lowest and never above its highest price. To change single nights, change the price of nights instead.

listing: the name of the {listing}
base: the new base price of a night, as a number
lowest: the new lowest price, as a number
highest: the new highest price, as a number` },
    { key: 'ChangeThePriceOfNightsOnceApproved', by: '', after: 'WorkInPriceLabs', refs: ['PriceLabs', 'PMSActions'], title: 'Change what single nights cost, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {PriceLabs}.',
      words: `So much more or less than what these nights cost now, or a shortest stay for them. A night that has a price of its own in {PriceLabs} stays as it is.

listing: the name of the {listing}
first_night: the first night, as 2026-12-31
last_night: the last night, as 2027-01-02: only the first unless said
percent: so much more, such as 15, or less, such as -10
price: what a night is to cost, as a number, in place of percent
shortest_stay: how many nights must be booked at least
why: one line that says why. It is kept with the change` },
    { key: 'WorkInTwilio', by: '', after: 'ActOnlyWithApproval', refs: ['twilio', 'PMSActions'], title: 'Say what an AI may do in {Twilio}, and what each action needs', when: 'When {an AI model} may act through {a connection} to {Twilio}.',
      words: `Each {intent} below is one thing {an AI model} can do in {Twilio}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'SendATextOnceApproved', by: '', after: 'WorkInTwilio', refs: ['twilio', 'PMSActions'], title: 'Send a text to somebody, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Twilio}.',
      words: `One text message to a person. How somebody is reached is not told to you: name them, and the {member} sees the number before it is sent. Write it as the {member} would, short and ready to send.

to: the name of a {guest}, an owner or somebody who works for them, or a number with its country code that you were given
words: the whole text
from: which of the {member}'s numbers it is sent from: asked for only where there are several` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
