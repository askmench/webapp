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
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'FinancialsMenus', name: 'Financials menus', cover: 'far fa-list-tree', named: 'Financials', under: [['Menus', 39]], bio: 'Every menu, filter, column and name that {Financials} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'FinancialsTabs', name: 'Financials tabs', cover: 'far fa-table-columns', named: 'Financials', under: [['FinancialsMenus', 1]], bio: 'The tabs of {Financials}, an {app} each. It opens on the first.' },
    // how long a number of the left menu stands once somebody else wrote something (menucount.js)
    { handle: 'SecondsAMenuNumberIsKept', name: 'Seconds a Number of the {Left Menu} Is Kept', cover: 'far fa-hashtag', under: [['IntentLimits', 47, '20']], bio: 'After how many seconds a number of the {left menu} is counted again when others wrote something meanwhile. What {a member} does themselves, and what names them, is counted at once.' },
    // whoever asks for it is erased (apps/7663199.erase.js), and a copy of the ledger is kept for so long (copies.js)
    { handle: 'EraseEntity', name: 'Erase', cover: 'far fa-user-slash', under: [[12887, 41]], bio: 'Blanks what somebody is and wrote here, on the day it names. Until then it can be taken back.' },
    { handle: 'ToBeErased', name: 'To Be Erased', cover: 'far fa-user-slash', under: [['PrivateValues']], bio: 'Whoever asked to be erased, with the day it will be done.' },
    { handle: 'StaysWhenErased', name: 'Stays When Somebody Is Erased', cover: 'far fa-file-signature', under: [['MENCHPlatform', 46]], bio: 'What is kept when its writer is erased, because somebody signed it or paid for it: {an intent} that references one of these, and a {link} of a type that stands here.' },
    { handle: 'MayEraseEntities', name: 'Erase Somebody Who Asks for It', cover: 'far fa-user-slash', under: [['KeyActions', 24]], bio: 'Have a person erased who asked for it by email: what they are and wrote here is blanked. Never {an administrator}, nor somebody who was given a key action.' },
    { handle: 'JobErase', name: 'Erase Who Asked for It', cover: 'far fa-user-slash', under: [['BackgroundJobs', 18, '3600']], bio: 'Once the day of somebody who asked to be erased has come, what they are and wrote here is blanked.' },
    { handle: 'DaysUntilErased', name: 'Days Until Somebody Is Erased', cover: 'far fa-gauge', under: [['MemberLimits', 44, '14']], bio: 'After how many days somebody who asked for it is erased. Until then they can take it back. The law of many countries allows a month at the most.' },
    { handle: 'DaysACopyIsKept', name: 'Days a Copy Is Kept', cover: 'far fa-server', under: [['ServerLimits', 9, '90']], bio: 'For how many days a nightly copy of the {ledger} is kept. What somebody had here before they were erased lies in it until then.' },
    { handle: 'TestClosedStays', name: 'What is closed to somebody who is gone stays closed', cover: '🔒', under: [['TestChain', 7]], bio: 'Once a night {intents} are looked for that name who reads them, stand open, and whose reader was deleted.' },
    // Messages holds what was said and what was done, with everybody and everything (apps/3541686.js, .own.js, .actions.js): its tabs, whom a conversation is with, and what it shows
    { handle: 'MessagesTabs', name: 'Tabs of {Messages}', cover: 'far fa-table-columns', named: 'Messages', under: [['MessagesMenus', 9]], bio: 'The two sides of {Messages}: the {conversations}, and what is at work for you.' },
    { handle: 'MessagesTalks', name: '{Conversations}', cover: 'far fa-comments', named: 'Conversations', under: [['MessagesTabs', 1]], bio: 'One {conversation} for each person, group, {AI model}, {space} and {guest} you have to do with: what was said, and what was done, in the order it happened.' },
    { handle: 'MessagesWith', name: 'Whom {a Conversation} Is With', cover: 'far fa-users', under: [['MessagesMenus', 10]], bio: 'The kinds of {conversation} to show by themselves in {Messages}, beside those each {connection} brings in.' },
    { handle: 'MessagesWithPeople', name: 'People', cover: 'far fa-user', under: [['MessagesWith', 1]], bio: 'What passed between you and one other person.' },
    { handle: 'MessagesWithGroups', name: 'Groups', cover: 'far fa-users', under: [['MessagesWith', 2]], bio: 'Chats of three people and more.' },
    { handle: 'MessagesWithAI', name: '{AI Models}', cover: 'far fa-robot', named: 'AIApps', under: [['MessagesWith', 3]], bio: 'What you asked {an AI model}, what it answered, and what it did for you.' },
    { handle: 'MessagesWithSpaces', name: '{Spaces}', cover: 'far fa-users-rectangle', named: 'Workspaces', under: [['MessagesWith', 4]], bio: 'What was written to {a space} of yours, the {tasks} in it nobody took, and who came and went.' },
    { handle: 'MessagesWithApps', name: '{Apps}', cover: 'far fa-grid-2', named: 'apps', under: [['MessagesWith', 5]], bio: 'What {an app} did for you by itself, such as your {loops}.' },
    { handle: 'MessagesOnly', name: 'What {a Conversation} Shows', cover: 'far fa-filter', under: [['MessagesMenus', 11]], bio: 'All of {a conversation}, or one half of it.' },
    { handle: 'MessagesOnlyEverything', name: 'Everything', cover: 'far fa-layer-group', under: [['MessagesOnly', 1]], bio: 'What was said and what was done.' },
    { handle: 'MessagesOnlyWords', name: '{Messages}', cover: 'far fa-comment', named: 'Messages', under: [['MessagesOnly', 2]], bio: 'What was said, and nothing else.' },
    { handle: 'MessagesOnlyActions', name: 'Actions', cover: 'far fa-bolt', under: [['MessagesOnly', 3]], bio: 'What was done, and nothing else.' },
    // what was done: which of it asks for whoever it concerns, and which only shows
    { handle: 'ActionsThatCount', name: 'Actions That Count as New', cover: 'far fa-bell', under: [['MessagesMenus', 12]], bio: 'What somebody does that makes their {conversation} with you new: it moves to the top and waits until you answer, or mark it done. Moved to Actions Only Shown, it shows in the {conversation} and asks for nobody.' },
    { handle: 'ActionsOnlyShown', name: 'Actions Only Shown', cover: 'far fa-bell-slash', under: [['MessagesMenus', 13]], bio: 'What shows in {a conversation} without making it new. An action that stands neither here nor among those that count as new is not shown at all.' },
    { handle: 'ActionTaskGiven', name: '{Task} Given', cover: 'far fa-list-check', named: 'tasks', under: [['ActionsThatCount', 1]], bio: 'Somebody gave you {a task}. It waits until the {task} is done or somebody else has it.' },
    { handle: 'ActionSignature', name: 'Signature Asked For', cover: 'far fa-file-signature', under: [['ActionsThatCount', 2]], bio: '{An intent} that names you waits for your signature.' },
    { handle: 'ActionMention', name: '{Mention}', cover: 'far fa-at', named: 'Mention', under: [['ActionsThatCount', 3]], bio: 'Somebody named you in {an intent}.' },
    { handle: 'ActionReply', name: 'Answer to {an Intent} of Yours', cover: 'far fa-reply', under: [['ActionsThatCount', 4]], bio: 'Somebody answered {an intent} you wrote, or {a task} that is yours to do.' },
    { handle: 'ActionTaskClosed', name: '{Task} Closed', cover: 'far fa-circle-check', named: 'tasks', under: [['ActionsThatCount', 5]], bio: 'Somebody finished {a task} of yours, or called it off.' },
    { handle: 'ActionTaskHandedOn', name: '{Task} Handed On', cover: 'far fa-people-arrows', named: 'tasks', under: [['ActionsThatCount', 6]], bio: 'Somebody took {a task} you wrote, or gave it to another.' },
    { handle: 'ActionDateMoved', name: 'Due Date Moved', cover: 'far fa-calendar-pen', under: [['ActionsThatCount', 7]], bio: 'Somebody put another due date on {a task} of yours.' },
    { handle: 'ActionPayment', name: 'Payment', cover: 'far fa-money-bill', under: [['ActionsThatCount', 8]], bio: 'Somebody paid {an invoice} of yours.' },
    { handle: 'ActionAddedToSpace', name: 'Added to {a Space}', cover: 'far fa-user-plus', under: [['ActionsThatCount', 9]], bio: 'Somebody added you to {a space}, or made you its {administrator}.' },
    { handle: 'ActionAsksToJoin', name: 'Asks to Join', cover: 'far fa-hand', under: [['ActionsThatCount', 10]], bio: 'Somebody asks to join {a space} you run. It waits until you let them in or decline.' },
    { handle: 'ActionTaskToTake', name: '{Task} to Take', cover: 'far fa-hand-holding', named: 'tasks', under: [['ActionsThatCount', 11]], bio: 'A new {task} in {a space} of yours that nobody has. It waits in that {space} until somebody takes it.' },
    { handle: 'ActionModelSilent', name: '{Model} That Does Not Answer', cover: 'far fa-robot', under: [['ActionsThatCount', 12]], bio: '{An AI model} of yours failed to answer twice in a row, or is offered no more. It waits until it answers again.' },
    { handle: 'ActionLoopFailed', name: '{Loop} That Failed', cover: 'far fa-triangle-exclamation', named: 'Loops', under: [['ActionsThatCount', 13]], bio: '{A loop} of yours could not do its work, where the run before could. It waits until a run works again.' },
    { handle: 'ActionBookingAsked', name: 'Booking Asked For', cover: 'far fa-circle-question', under: [['ActionsThatCount', 14]], bio: 'Somebody asked about {a listing}, or asked to book it.' },
    { handle: 'ActionReview', name: '{Guest Review}', cover: 'far fa-star', named: 'GuestReviews', under: [['ActionsThatCount', 15]], bio: '{A guest} reviewed their stay. It shows in their {conversation}.' },
    { handle: 'ActionBooked', name: 'Booking Made', cover: 'far fa-calendar-check', under: [['ActionsOnlyShown', 1]], bio: 'A stay was booked.' },
    { handle: 'ActionStayMoved', name: 'Stay Moved', cover: 'far fa-calendar-pen', under: [['ActionsOnlyShown', 2]], bio: 'The dates of a stay changed.' },
    { handle: 'ActionGuestsChanged', name: 'Number of Guests Changed', cover: 'far fa-users', under: [['ActionsOnlyShown', 3]], bio: 'A booking is for more people than before, or for fewer.' },
    { handle: 'ActionBookingStatus', name: 'Booking Status Changed', cover: 'far fa-circle-half-stroke', under: [['ActionsOnlyShown', 4]], bio: 'A booking was confirmed, called off, or put in any other state.' },
    { handle: 'ActionNoReplyNeeded', name: 'No Reply Needed', cover: 'far fa-comment-slash', under: [['ActionsOnlyShown', 5]], bio: 'Somebody said in the {PMS} that the last {message} needs no reply.' },
    { handle: 'ActionCheckIn', name: 'Check-in', cover: 'far fa-door-open', under: [['ActionsOnlyShown', 6]], bio: 'The stay began.' },
    { handle: 'ActionCheckOut', name: 'Check-out', cover: 'far fa-door-closed', under: [['ActionsOnlyShown', 7]], bio: 'The stay ended.' },
    { handle: 'ActionTakenOut', name: 'Taken Out of {a Space}', cover: 'far fa-user-minus', under: [['ActionsOnlyShown', 8]], bio: 'Somebody took you out of {a space}.' },
    { handle: 'ActionTaskStatus', name: '{Task} Status Changed', cover: 'far fa-circle-half-stroke', named: 'tasks', under: [['ActionsOnlyShown', 9]], bio: 'Somebody began {a task} of yours, or put it back.' },
    { handle: 'ActionLoopRan', name: '{Loop} Ran', cover: 'far fa-arrows-rotate', named: 'Loops', under: [['ActionsOnlyShown', 10]], bio: '{A loop} of yours ran and did something.' },
    { handle: 'ActionLike', name: 'Like', cover: 'far fa-heart', under: [['ActionsOnlyShown', 11]], bio: 'Somebody liked {an intent} of yours.' },
    { handle: 'ActionFollow', name: 'Follow', cover: 'far fa-user-check', under: [['ActionsOnlyShown', 12]], bio: 'Somebody followed you.' },
    { handle: 'DaysAGuestWaits', name: 'Days {a Guest} Waits', cover: 'far fa-hourglass-half', under: [['IntentLimits', 48, '30']], bio: 'For how many days {a guest} whose last {message} nobody answered counts as waiting. After that their {conversation} is done, until they write again.' },
  ],
  /** @type {any[][]} */ links: [
    [3904527, 'Plaid', 30],
    ['FinancialsTabs', 'Expenses', 3], ['FinancialsTabs', 'Payroll', 4], ['FinancialsTabs', 'DirectRentals', 5], ['FinancialsTabs', 'GenieBilling', 6],
    ['StaysWhenErased', 'AgreementSign', 1], ['StaysWhenErased', 43758, 2], ['StaysWhenErased', 'GenieInvoice', 3], ['StaysWhenErased', 'Payroll', 4], ['StaysWhenErased', 'PayrollAdjustment', 5], ['StaysWhenErased', 'PayrollExpense', 6], ['StaysWhenErased', 44245, 7], ['StaysWhenErased', 26595, 8],
    ['MessagesTabs', 'AtWork', 2], ['MessagesWith', 'MessageRequests', 6],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // Expenses, Payroll and Arbitrage are tabs of Financials too, and Billing is one of it alone
    { handle: 'Expenses', was: 'A tab of {Operations}.', now: 'A tab of {Operations} and of {Financials}.' }, { handle: 'Payroll', was: 'A tab of {Operations}.', now: 'A tab of {Operations} and of {Financials}.' },
    { handle: 'DirectRentals', was: 'The {listings} you rent from a landlord, a line for each:', now: 'A tab of {Listings} and of {Financials}. The {listings} you rent from a landlord, a line for each:' }, { handle: 'GenieBilling', was: 'What {Genie} costs:', now: 'A tab of {Financials}. What {Genie} costs:' },
    { intent: 'PayPeopleForFinishedWork', was: 'It is a tab of {Operations}.', now: 'It is a tab of {Operations} and of {Financials}.' }, { intent: 'BePaidBackWhatYouPaidForAHome', was: '{Expenses} is a tab of {Operations}.', now: '{Expenses} is a tab of {Operations} and of {Financials}.' },
    { intent: 'SeeWhatARentedHomeLeaves', was: 'how to reach the landlord, and what each month leaves.', now: 'how to reach the landlord, and what each month leaves. It is a tab of {Listings} and of {Financials}.' }, { intent: 'SeeWhatGenieCosts', was: 'its cards, its {invoices}, and what was paid.', now: 'its cards, its {invoices}, and what was paid. It is a tab of {Financials}.' },
    { handle: 'JobNightlyCopy', was: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}.', now: 'Part of it is read back to prove that it opens, and what the pages read is compared with the {ledger}. A copy is kept for as many days as @DaysACopyIsKept says, and then deleted.' },
    { intent: 'BringYourHistoryFromOtherAI', was: '- Download everything of yours, for another AI service or as one document.', now: '- Download everything of yours, for another AI service or as one document.\n- Have yourself erased, from the dropdown of your own {profile}: on the day it names, who you are, what you wrote and what you sent are blanked. Until then you can take it back.' },
    { intent: 'WriteEverythingOnOneLedger', was: 'on one ledger, and erase nothing', now: 'on one {ledger}, one {chain} after another' },
    { intent: 'WriteEverythingOnOneLedger', was: 'so it is always known who wrote what, and when.', now: 'so it is always known who wrote what, and when. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.' },
    { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'so what anything was, who changed it and when can always be read.', now: 'so what anything was, who changed it and when can always be read. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The {chain} stays where it is, blank, and another says who asked.', by: '' },
    // a widget's number begins its title, no widget carries an x, and a menu that differs from the site's can be reset
    { intent: 'FindAgainWhatYouMadeLast', was: '- Press the x beside its title to leave it out of your menu, and bring it back from its page.', now: '- In your menu its title begins with how many you made in all.\n- {Members} who were given it, as {Superpowers} says, turn it on or off with the cog at the foot of the menu.' },
    { intent: 'GoOnWithAnAIChat', was: '- The latest stand at the foot of your menu, on every page.', now: '- The latest stand at the foot of your menu, on every page, under a title that begins with how many you have in all.' },
    { intent: 'ChooseYourMenu', was: 'An app can stand there with', now: "While theirs differs from the {site}'s, the window it opens has Reset to default. {An app} can stand in a menu with" },
    // (what the feature Snap says, whichever of these it says today)
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a source.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as an entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    { handle: 'ChromeFeaturesSnapAnyPage', was: 'its key ideas with the page as a entity.', now: 'its key ideas with the page as {an entity}, each with who says it. Your own AI finds them when you ask it to, or you select them on the page. A page that only you can open is never made public.' },
    // Messages holds what Notifications listed: what each says of itself, and what About says of them
    { handle: 'Messages', was: 'Your direct and group {conversations}. {A message} is {an intent} limited to the people in the chat.', now: 'One {conversation} for each person, group, {AI model}, {space} and {guest} you have to do with: what was said, what was done, and what waits for you. {A message} is {an intent} limited to the people in the chat.' },
    { handle: 'Notifications', was: 'What others did that concerns you: {tasks} that name you, {messages}, {mentions}, {replies} to your {intents} and new {followers}. Read from the {ledger}; opening it marks them seen.', now: 'What others did that concerns you. It stands in {Messages}, in your {conversation} with each of them.' },
    { handle: 'MessagesEveryAllSources', was: 'All {connections}', now: 'All {conversations}' },
    { handle: 'MessagesByConnection', was: '{Connection}\nThe {connection} that brought each {conversation} in.', now: 'Whom They Are With\nPeople, groups, {AI models}, {spaces} and {apps}, and each {connection} that brought {conversations} in.' },
    { intent: 'HearWhatConcernsYou', was: 'Notifications lists what others did that concerns you: replies, mentions, messages, tasks and follows. Press Tell this device there, and your phone or computer tells you while Mench is closed. An iPhone needs Mench on its Home Screen first.\n\n@Notifications', now: 'Messages holds one {conversation} for each person, group, {AI model}, {space} and {guest} you have to do with. It shows what was said and what was done, in the order it happened: {messages}, {replies}, {mentions}, {tasks}, payments and follows.\nWhat asks for you waits under Pending until you answer it or mark it done. A lock says who can read something, and an eye who looked at it and when.\nPress Tell this device in At Work, the other tab of Messages, and your phone or computer tells you while {Mench} is closed. An iPhone needs {Mench} on its Home Screen first.\n\n@Messages' },
    { intent: 'ChooseWhatMenchEmailsYou', was: 'The foot of Notifications lists what else Mench writes to you about, each to stop or to get again. Only a sign-in code always comes, because you asked for it.\n\n@Notifications', now: 'The foot of At Work, a tab of Messages, lists what else {Mench} writes to you about, each to stop or to get again. Only a sign-in code always comes, because you asked for it.\n\n@Messages' },
    { intent: 'ReadAnAnswerWhileItIsWritten', was: 'stands in one list: At Work, in Notifications.\n\n@Notifications', now: 'stands in one list: At Work, in Messages.\n\n@Messages' },
    { intent: 'SeeWhatWaitsForYou', was: "Two lists, both read from what is on the ledger already.\n\n- What's New says what others did: a task given to you, a message, a mention, a reply, a payment, a new follower, {a space} you were placed in. The bell counts what came since you last looked.\n- At Work says", now: 'What others did stands in Messages, in your {conversation} with each of them. What is being done for you stands in its other tab. Both are read from what is on the {ledger} already.\n\n- At Work says' },
    { intent: 'SeeWhatWaitsForYou', was: 'keep the site on the Home Screen first.\n\n@Notifications', now: 'keep the site on the Home Screen first.\n\n@Messages' },
    { intent: 'AnswerEveryoneFromOneInbox', was: 'Messages holds your chats with members and with {AI models}, and every conversation the services you connected bring in: guests of your booking system, texts, WhatsApp and email.\n\n- A chat with members', now: 'Messages holds one {conversation} for each person, group, {AI model}, {space} and {guest} you have to do with: what was said and what was done, in the order it happened.\n\n- What somebody did stands where you talk with them: {a task} they gave you, {a reply}, {a mention}, a payment, a wish to join {a space} you run. Once you read it, it stays. What was taken back since says so.\n- A lock beside {a message} or an action says who can read it. An eye says who looked at it, and when.\n- What you write in {a conversation} is read only by whoever is in it. What everyone can read is answered on its own page.\n- Write to {a space}, and whoever is in it reads you.\n- A chat with {members}' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- What waits is Pending. Mark a conversation as done, snooze it, flag it, star it, or give it to somebody.\n- Narrow the list by day, property, connection, kind, or who has it,", now: "- {A guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- What asks for you is Pending: {a guest} or {a member} who spoke last, {a task} you were given, a review. It is done once you answer it, or say it is done. You can mark it unread again, snooze it, flag it, star it, or give it to somebody.\n- Two lists say which actions make {a conversation} new and which only show in it: @ActionsThatCount and @ActionsOnlyShown. {An administrator} moves an action from one to the other.\n- Narrow the list by whom you talk with, day, property, kind, or who has it," },
    // what a PMS's log says happened to a booking (apps/3541686.js)
    { intent: 'KnowWhatOtherServicesMean', by: '', was: 'an activity is no question: used, gave, selected, created, deleted', now: 'an activity is no question: used, gave, selected, created, deleted\na booking is asked for: new guest inquiry, new guest reservation request\na booking is made: new guest reservation\nthe dates of a booking change: reservation dates changed\nhow many guests come changes: number of guests changed\nthe status of a booking changes: status changed to\nno reply is needed: no need to reply\na message has no words: no words' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'KeepTheMoneyOfYourHomesInOnePlace', title: 'Keep the money of your homes in one place', refs: ['Financials'], after: 'RunHomesAndLookAfterGuests',
      words: '{Financials} holds the money of your homes, a tab for each part of it.\n\n- {Expenses} and {Payroll} are the same as in {Operations}, and {Arbitrage} the same as in {Listings}: what is changed in one is changed in the other.\n- Billing says what {Genie} costs, with your cards, your {invoices} and what you paid.' },
  ]
};
