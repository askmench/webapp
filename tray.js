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
    { handle: 'ExpensesShown', name: '{Expenses} Shown', cover: 'far fa-hashtag', named: 'Expenses', under: [['PaymentLimits', 13, '100']], bio: 'How many {expenses} are listed, the newest first.' },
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
  ],
  /** @type {any[][]} */ links: [
    ['CalendarKinds', 'tasks', 2],
    ['StaysWhenErased', 'AgreementSign', 1], ['StaysWhenErased', 43758, 2], ['StaysWhenErased', 'GenieInvoice', 3], ['StaysWhenErased', 'Payroll', 4], ['StaysWhenErased', 'PayrollAdjustment', 5], ['StaysWhenErased', 'PayrollExpense', 6], ['StaysWhenErased', 44245, 7], ['StaysWhenErased', 26595, 8],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // Tasks and Calendar are apps by themselves and tabs of Operations; Supplies, Expenses and Payroll are tabs of it and nothing else
    { handle: 'tasks', was: 'Open one for its steps, its comments and its history.', now: 'Open one for its steps, its comments and its history. {An app} by itself, and the first tab of {Operations}.' },
    { handle: 'calendar', was: 'A month of every date on your {intents} and {tasks}.', now: 'Every date on your {intents} and {tasks}, by the month, the week or the day, with the events of a calendar you connected. In {Operations} it shows your {tasks} alone.' },
    { handle: 'SupplyOrders', was: 'Place a supply order for a property Genie is on for:', now: 'A tab of {Operations}. Place a supply order for {a listing} {Genie} is on for:' },
    { handle: 'Expenses', was: 'Log an expense: the amount,', now: 'A tab of {Operations}. Log {an expense}: the amount,' }, { handle: 'Expenses', was: 'the property it was for among the {listings} Genie is on for,', now: 'the {listing} it was for among the ones {Genie} is on for,' },
    { handle: 'Payroll', was: "Each {space}'s {payroll}, period by period:", now: "A tab of {Operations}. Each {space}'s {payroll}, period by period:" },
    { handle: 'MyCalendar', was: 'My Calendar\nEvery date', now: 'Everything\nEvery date' },
    { handle: 'CalendarKinds', was: 'The calendars Calendar holds: your own, and Multi Calendar where Genie is on for a listing you read.', now: 'What {Calendar} holds where it stands by itself: every date that bears on you, or your {tasks} alone.' },
    { intent: 'SeeEveryDateThatConcernsYou', was: '- Show only your {tasks}, or show the days you wrote something as well.', now: '- Show only your {tasks}, or show the days you wrote something as well.\n- In {Operations} the same {calendar} holds your own open {tasks} alone, the ones overdue in red. Choose a day and press the plus, and you write one that is due then.' },
    { intent: 'GiveWorkAndSeeItDone', was: '- Archive what you no longer want to see, and bring it back when you need it.', now: '- Archive what you no longer want to see, and bring it back when you need it.\n- {Tasks} is {an app} by itself, and the first tab of {Operations}.' },
    { intent: 'PayPeopleForFinishedWork', was: 'into pay, for each {space} and each period.', now: 'into pay, for each {space} and each period. It is a tab of {Operations}.' },
    { intent: 'PayPeopleForFinishedWork', was: '- Add what you paid for a home, with a photo of the receipt, and it is paid back with a {payroll}.', now: '- What you paid for a home, and said in {Expenses}, is paid back with the {payroll} of its day.' },
    { intent: 'OrderSuppliesForAHome', was: 'find the home, say when it comes, and how many of each thing.', now: 'find the home, say when it comes, and how many of each thing. It is a tab of {Operations}.' },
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
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'RunEveryDayFromOnePlace', title: 'Run the work of every day from one place', refs: ['Operations'], after: 'GetWorkDoneWithApps',
      words: '{Operations} holds what the work of a day is made of, a tab for each part of it.\n\n- It opens on your {tasks}: what is overdue, what is due, and what comes next.\n- {Calendar} shows the same {tasks} on their days, by the month, the week or the day.\n- Order supplies for a home, say what you paid for one, and see what you are paid, and when.\n- {Inventory} says what every {listing} has in stock, and asks somebody to count it.\n- {Tasks} and {Calendar} are {apps} by themselves too, for whoever wants only those in their menu.' },
    { key: 'KnowWhatEveryHomeHasInStock', title: 'Know what every home has in stock', refs: ['Inventory'], after: 'RunHomesAndLookAfterGuests',
      words: 'Keep track of what every {listing} has, such as bath towels or light bulbs, and see what is running short. {Inventory} is a tab of {Operations}.\n\n- Name an item, and choose the {listings} that have it. Each item is {an entity}, with a name and a picture of its own.\n- Say how many there are, and how many there should be. What is short stands in red.\n- Ask somebody for a report. They get {a task} for each {listing}, count on their phone, and what they count is what stands there.\n- Every count is kept, with who counted, and when.\n- Whoever reads {a listing} sees what it has. Whoever made its {connection}, or runs {a space} it is shared with, changes it.' },
    { key: 'BePaidBackWhatYouPaidForAHome', title: 'Be paid back what you paid for a home', refs: ['Expenses'], after: 'RunHomesAndLookAfterGuests',
      words: 'Say what you paid for a home, with a photo of the receipt, and a {payroll} pays it back. {Expenses} is a tab of {Operations}.\n\n- Write the amount, choose the {listing}, and give it a title. Only whoever may read the {expense} opens the photo.\n- See each of yours with the {payroll} it is paid back in, and what is still to be paid back.\n- Whoever runs the {space} sees everybody\'s.' }
  ]
};
