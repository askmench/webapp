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
    // the forms of Operations: what is broken in a home is reported with one as well, photos are added, and what waits for a checkout gets its day (saidapp.js, apps/7703504.js)
    { handle: 'Fix', name: 'Fix', cover: 'far fa-screwdriver-wrench', under: [['apps'], ['OperationsTabs', 3], ['RequireMemberApps']],
      bio: 'A tab of {Operations}. Report what is broken in a home, or could be better: choose the {listing} by its nickname or its address, say what it is, add photos, and say whether it can wait for the next checkout. Each report is {a task} of whoever takes care of that {listing}. Its {form} is a tree of {intents}, #FixRequestForm.' },
    { handle: 'FixRequest', name: 'Fix Request', cover: 'far fa-screwdriver-wrench', under: [['Fix']], bio: '{An intent} that references this says what is to be fixed or made better in a home. {Fix} lists them all, and writes them.' },
    { handle: 'FixSpaces', name: '{Spaces} That Fix Things', cover: 'far fa-helmet-safety', under: [['Fix']], bio: 'The {spaces} that take care of repairs. What is reported goes to the one nearest to its {listing}, as {a task} for whoever runs it. With none here it goes to the {space} the {listing} belongs to.' },
    { handle: 'MayLogForOthers', name: 'Log {Expenses} for Others', cover: 'far fa-hand-holding-dollar', under: [['KeyActions', 31]], bio: 'Say that {an expense} is for somebody else, log one that is for no {listing}, and take something off what somebody is paid with no photo of anything, such as an advance they were given. All of it in the {payrolls} of the {spaces} they run. Everybody else logs what they paid themselves.' },
    { handle: 'FilesAtAStepOfAForm', name: 'Photos at {a Step} of {a Form}', cover: 'far fa-hashtag', under: [['IntentLimits', 44, '10']], bio: 'How many photos and videos can be added at one {step} of {a form} on the page of {an app}, and to {an expense}.' },
    { handle: 'JobNextCheckouts', name: 'Set the Day of What Waits for a Checkout', cover: 'far fa-calendar-check', under: [['BackgroundJobs', 29]], bio: 'The work of the {loop} #GiveWhatWaitsForACheckoutItsDay.' },
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'Operations', was: 'a calendar of them, the supplies you order,', now: 'a calendar of them, what is to be fixed, the supplies you order,' },
    { handle: 'Expenses', was: 'say the amount and what it was for, and add the receipt.', now: 'say what you already paid yourself and what it was for, and add the receipt, a photo of what you bought, or both.' },
    { handle: 'Expenses', was: 'once they approve it, that payroll pays it back.', now: 'once they approve it, it is added to your next {payroll}. An amount below 0 is taken off.' },
    { handle: 'SupplyOrders', was: 'say whether it comes today or at the next checkout, and how many of each thing.', now: 'say whether it comes today or at the next checkout, also where nobody is booked yet, and how many of each thing.' },
    { handle: 'AppForm', was: 'a number, a text, a date, a web address, one or several of its answers.', now: 'a number, a text, a date, a web address, photos, one or several of its answers.' },
    { handle: 'AppAdds', was: 'each becomes a task of theirs.', now: 'each becomes {a task} of theirs. What is written at the first {step} that asks for words and is required is then its title.' },
    { intent: 'RunEveryDayFromOnePlace', was: '- Order supplies for a home, say what you paid for one,', now: '- Report what is broken in a home, order supplies for one, say what you paid for it,' },
    { intent: 'OrderSuppliesForAHome', was: '- It is delivered today, or at the next checkout, whose day is shown.', now: '- It is delivered today, or at the next checkout, whose day is shown. Where nobody is booked yet the order waits, and gets its day as soon as somebody is. Where a {guest} stays on or cancels, the day follows.' },
    { intent: 'BePaidBackWhatYouPaidForAHome', was: 'write the amount and what it was for, and add the receipt. Only whoever may read the expense opens it.', now: 'write what you already paid yourself and what it was for, and add the receipt, a photo of what you bought, or both. Only whoever may read the {expense} opens them.' },
    { intent: 'BePaidBackWhatYouPaidForAHome', was: "- Something of your own that was bought with the company's money is logged the same way, and taken off your pay.", now: '- It always goes on the next {payroll} of whoever it is for: what they paid is added to it, and an amount below 0 is taken off, such as an advance they were given.' },
    { intent: 'BePaidBackWhatYouPaidForAHome', was: "- Whoever runs the project sees everybody's, first what waits for them, and logs one for somebody else.", now: "- You log what is yours. Whoever was given the right to log for others chooses whom it is for, and can leave the {listing} out.\n- Whoever runs the {space} sees everybody's, first what waits for them." },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // Fix: its form, what its page shows, and what it is for
    { key: 'FixRequestListing', title: 'Which {listing}', words: 'Type its nickname or its address, and choose it', refs: ['6683', '28239', 'GenieActivated'] },
    { key: 'FixRequestWhat', title: 'What is broken, or could be better?', words: 'Begin with a few words that say it: they are the title. Then say where it is, and what you tried', refs: ['6683', '28239'] },
    { key: 'FixRequestPhotos', title: 'Photos or a video', words: 'So that whoever fixes it knows what to bring', refs: ['FileUpload'] },
    { key: 'FixRequestToday', title: 'Today', words: 'The {guest} cannot wait, or it gets worse' },
    { key: 'FixRequestNextCheckout', title: 'At the next checkout', words: 'While nobody is in the home', refs: ['PMSCheckOutDate'] },
    { key: 'FixRequestWhen', title: 'When should it be done?', words: '', refs: ['6684', '28239'], leads: ['FixRequestToday', 'FixRequestNextCheckout'] },
    { key: 'FixRequestForm', title: 'Fix request', words: 'For anything in a home that is broken, or that could be better.', refs: ['Fix'], leads: ['FixRequestListing', 'FixRequestWhat', 'FixRequestPhotos', 'FixRequestWhen'] },
    { key: 'ShowWhatIsToBeFixed', title: 'Report what is to be fixed, and see every report',
      words: '@@AppPage @@Fix\n@@AppForm ##FixRequestForm\n@@AppLists @@FixRequest\n@@AppColumns ##FixRequestWhat What, ##FixRequestListing {Listing}, ##FixRequestWhen When, ##FixRequestPhotos Photos, @@ChainUserCreator Reported by, @@ChainTime Reported, @@TaskStatus State\n@@AppAdds @@todo\n@@AppGoesTo @@FixSpaces' },
    { key: 'HaveWhatIsBrokenInAHomeFixed', title: 'Have what is broken in a home fixed', refs: ['Fix'], after: 'RunHomesAndLookAfterGuests',
      words: ['Report what is broken in a home, or what could be better there, and see it through until it is done. {Fix} is a tab of {Operations}.', '',
        '- Choose the {listing} by its nickname or its address. Two {listings} of one home are one choice.', '- Say what it is in a few words, and more under them. Add photos or a video.',
        '- Say whether it is for today or can wait for the next checkout. Where nobody is booked yet it waits, and gets its day as soon as somebody is.',
        '- Each report is {a task}. It goes to whoever runs the {space} the {listing} belongs to, or to the nearest of the {spaces} under @@FixSpaces, due on that day.',
        '- All of them stand in a list under the {form}, what is open first: what it is, where, for when, its photos, who reported it, and how it stands. The number beside {Fix} counts what is open.'].join('\n') },
    // what the server does by itself with what waits for a checkout (saidapp.js)
    { key: 'GiveWhatWaitsForACheckoutItsDay', by: '', title: 'Give what waits for a checkout its day', after: 'WatchWhatMenchDoesByItself',
      words: 'Supplies and repairs can be asked for at the next checkout of a home, also while nobody is booked there. The server looks whether somebody is by now, and writes the day. While that day is still to come it follows the stay: a {guest} who stays on, one who cancels, another who comes before.\n\n@@Loops 900\n@@JobNextCheckouts' },
  ]
};
