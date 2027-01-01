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
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'). It says where a name comes from, which an AI model is
               told beside what an entity is. A rename changes nothing but the one that is renamed
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with, and name more of them the same way. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on
     blocked   [a list, the entity]: what that list leaves out from now on (listed.js, leftOut), such as what the feed does not show
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
     moved     [the entity it stands under, the entity, the place it had, its place from now on]: one that stands at another place in a list Mench holds. Only where it stands at the one it had still
               A fifth: what that link says from now on, as in `links`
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
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // a fact that names an entity is a link between the two, and is read from both ends (apps/5736774.facts.js)
    { handle: 'FromTheOtherEnd', name: 'From the Other End', cover: 'far fa-arrow-right-arrow-left', under: [['Profile']], bio: 'What a fact is called on the page of whoever or whatever it names. The capital of Canada is Ottawa, and on the page of Ottawa stands of what it is the capital. Each of these names stands under its fact too. A fact without one is shown at one end alone.' },
    { handle: 'NamesOfAFact', name: 'Names Shown of a Fact', cover: 'far fa-hashtag', under: [['PageLimits', 15, '6']], bio: 'How many names the page of {an entity} shows of a fact that is said of many, such as who was born in a city. The best known come first, and the rest are a press away.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    { handle: 'WhereNothingWasChosen', name: 'Where Nothing Was Chosen', cover: 'far fa-circle-dot', under: [['Menus', 46]], bio: 'What holds in a menu or a setting until somebody chooses otherwise: the view the {calendar} opens on, the stretch of time a page adds up, how long an answer of {an AI model} is. Place another choice of the same menu here, take out the one that stands here, and that one holds for everybody who chose none. Where none of its choices stands here, the first of them holds.' },
    { handle: 'WhatASiteUses', name: 'What {a Site} Uses', cover: 'far fa-plug', under: [['ConnectorsMenus', 7]], bio: 'What {a site} does through {a connection}. Under each stands the app whose {connections} do it. Place another app there, before the one it has, and the {site} goes through one of its {connections}, once {an administrator} chose which. An app that cannot do it is passed over.' },
    { handle: 'SiteTexts', name: 'Texts of {a Site}', cover: 'far fa-message-sms', under: [['WhatASiteUses', 1]], bio: 'The texts {a site} sends itself: the codes to sign in with, notices, and what somebody sends to a list.' },
    { handle: 'SiteEmail', name: 'Email of {a Site}', cover: 'far fa-envelope', under: [['WhatASiteUses', 2]], bio: 'The email {a site} sends itself: the codes to sign in with, notices, and what somebody sends to a list.' },
    { handle: 'SiteFiles', name: 'Files of {a Site}', cover: 'far fa-folder-open', under: [['WhatASiteUses', 3]], bio: 'Where the photos, videos and files are kept that people add.' },
    { handle: 'SitePayments', name: 'Payments of {a Site}', cover: 'far fa-credit-card', under: [['WhatASiteUses', 4]], bio: 'What is sold on {a site} is paid into {a connection} of this app, which stands in the {space} of that {site}.' },
    // what is said of something an AI model proposed, each a link of its own at the answer that carries it (apps/5699954.kept.js)
    { handle: 'ActionTool', name: 'Tool It Uses', cover: 'far fa-wrench', under: [['PMSImporter', 63], ['PrivateValues']], bio: 'The tool that does what an {AI model} proposed, where no {intent} tells of it: one of a server its {member} connected.' },
    { handle: 'ActionAbout', name: 'What It Is About', cover: 'far fa-bullseye', under: [['PMSImporter', 64], ['PrivateValues']], bio: 'What something an {AI model} proposed is about, such as a service or a home, as the connected {app} calls it.' },
    { handle: 'ActionWith', name: 'What It Is Done With', cover: 'far fa-list-check', under: [['PMSImporter', 65], ['PrivateValues']], bio: 'What something an {AI model} proposed is done with, a link for each thing: what it is called, a colon and what it is. Once its {member} says yes it is done with exactly these.' },
    { handle: 'ActionChanges', name: 'What Would Change', cover: 'far fa-code-compare', under: [['PMSImporter', 66], ['PrivateValues']], bio: 'What would come and what would go, once somebody says yes to what an {AI model} proposed: a link for each part, such as {a listing} or a file, with its lines.' },
    { handle: 'ActionStands', name: 'What Became of It', cover: 'far fa-flag-checkered', under: [['PMSImporter', 67], ['PrivateValues']], bio: 'What the {member} said who asked, yes or no, and then what came of it, as the {connection} it went through. Each is a link of its own with its time, and none is written over. Where it says yes and nothing after it, nobody knows whether it was done.' },
    { handle: 'ActionApproved', name: 'Approved', cover: 'far fa-thumbs-up', under: [['WhatLinksSay', 53]], bio: 'The {member} who asked said yes to what an {AI model} proposed. It is written before anything is done.' },
    { handle: 'ActionDeclined', name: 'Declined', cover: 'far fa-thumbs-down', under: [['WhatLinksSay', 54]], bio: 'The {member} who asked said no to what an {AI model} proposed. It is never done.' },
    { handle: 'ActionCarriedOut', name: 'Carried Out', cover: 'far fa-circle-check', under: [['WhatLinksSay', 55]], bio: 'What an {AI model} proposed was done, after its {member} said yes.' },
    { handle: 'ActionNotTaken', name: 'Not Taken', cover: 'far fa-circle-xmark', under: [['WhatLinksSay', 56]], bio: 'What an {AI model} proposed was approved, and the connected {app} did not take it, or gave no answer.' },
    { handle: 'PartIsNew', name: 'New File', cover: 'far fa-file-circle-plus', under: [['WhatLinksSay', 57]], bio: 'A file that is not there yet, and that something an {AI model} proposed would add.' },
    { handle: 'PartIsDeleted', name: 'Deleted', cover: 'far fa-file-circle-minus', under: [['WhatLinksSay', 58]], bio: 'A file that something an {AI model} proposed would take away.' },
    { handle: 'PartIsChanged', name: 'Changed', cover: 'far fa-file-pen', under: [['WhatLinksSay', 59]], bio: 'A file that something an {AI model} proposed would change.' },
    { handle: 'PartIsGiven', name: 'Is Called With', cover: 'far fa-arrow-right-to-bracket', under: [['WhatLinksSay', 60]], bio: 'A tool, with what something an {AI model} proposed would call it with.' },
    // what is known of an invoice besides what {PayPal} calls it, each a link of its own beside that one (apps/43758.kept.js)
    { handle: 'InvoiceNumber', name: 'Number of {an Invoice}', cover: 'far fa-hashtag', under: [['PMSImporter', 68], ['PrivateValues']], bio: 'The number {an invoice} wears at {PayPal}.' },
    { handle: 'InvoiceStands', name: 'How {an Invoice} Stands', cover: 'far fa-signal', under: [['PMSImporter', 69], ['PrivateValues']], bio: 'How {an invoice} stands: one of the ways {Mench} has a name for, and the word {PayPal} has for it.' },
    { handle: 'InvoiceComesTo', name: 'What {an Invoice} Comes To', cover: 'far fa-sack-dollar', under: [['PMSImporter', 70], ['PrivateValues']], bio: 'What {an invoice} comes to, with its currency.' },
    { handle: 'InvoiceOwed', name: 'Still Owed on {an Invoice}', cover: 'far fa-hourglass-half', under: [['PMSImporter', 71], ['PrivateValues']], bio: 'What is still owed on {an invoice}, as {PayPal} says it.' },
    { handle: 'InvoiceDueOn', name: 'Day {an Invoice} Is Due', cover: 'far fa-calendar-day', under: [['PMSImporter', 72], ['PrivateValues']], bio: 'The day {an invoice} is due.' },
    { handle: 'InvoicePage', name: 'Where {an Invoice} Is Paid', cover: 'far fa-link', under: [['PMSImporter', 73], ['PrivateValues']], bio: 'The page at {PayPal} where {an invoice} is looked at and paid.' },
    { handle: 'InvoicePrint', name: 'What {an Invoice} Was Made From', cover: 'far fa-fingerprint', under: [['PMSImporter', 74], ['PrivateValues']], bio: 'A short mark of the lines of {an invoice} and of what was chosen. By it the same choices are known again, and no second {invoice} goes out for them.' },
    { handle: 'InvoiceHolds', name: 'What Is on {an Invoice}', cover: 'far fa-receipt', under: [['PMSImporter', 75], ['PrivateValues']], bio: 'What is on {an invoice}: a link for each {intent} with a price, which says how many of it.' },
    // a sheet: how large the field over it is, kept for its member on every device, and how many of its cells are changed at once (apps/13790.md)
    { handle: 'SheetFieldHeight', name: 'My Field Over {a Sheet}', cover: 'far fa-arrows-up-down', named: 'sheet', under: [['PrivateValues']], bio: 'How high you made the field over a sheet, where the chosen cell is read and changed, so that it is as large on every device.' },
    { handle: 'CellsChangedAtOnce', name: 'Cells Changed at Once', cover: 'far fa-hashtag', under: [['IntentLimits', 42, '500']], bio: 'How many cells of the sheet of {an intent} are changed in one go at the most, such as a column that is pasted.' },
    // a cleaning whose reservation changed: what follows, and the email of whoever has it (apps/7691979.checkout.js, apps/3897375.free.js)
    { handle: 'WhenACleaningFollowsItsStay', name: 'A Cleaning Follows Its {Reservation}', cover: 'far fa-broom', under: [['WhatAChangeSetsOff', 21]], bio: '{A reservation} was cancelled, got another checkout date, or went on with another {reservation} of the same {guest}, and {a loop} cancelled its checkout cleaning or moved it to another time. The {task} says what happened and why.' },
    { handle: 'TellWhoHasIt', name: 'Tell Whoever Has It', cover: 'far fa-bell', under: [['WhenACleaningFollowsItsStay', 1]], bio: 'Whoever has the {task} is told by email and on the phone or computer they chose what happened to it, and how to step off it where it is still to be done. In {Messages} they read what was said under it. No {AI model} is asked.' },
    { handle: 'EmailsYouGetYourTasks', name: 'Your {tasks}', cover: 'far fa-list-check', under: [['EmailsYouGet', 11]], bio: '{A task} you have was cancelled or moved to another time because what it is about changed, such as the {reservation} a cleaning follows.' },
    // a task that repeats (apps/3897375.repeats.js)
    // an answer of Genie AI's that no skill gave, and what it never does (apps/7704294.js, apps/7704294.rules.js)
    { handle: 'GenieAnsweredFromFacts', name: 'From the {Listing} and the Stay', cover: 'far fa-house-circle-check', under: [['WhatLinksSay', 17]], bio: 'No {skill} answers what {a guest} asked, and what is known of the {listing} and the stay does: {Genie} wrote the answer from that alone.' },
    { handle: 'GenieRules', name: 'Rules That Beat Every {Skill}', cover: 'far fa-shield-check', named: 'Skill', under: [['GenieAIMenus', 8]], bio: '{An intent} that references this, on a line of its own, is something {Genie} never does, whatever {a skill} or a fact says: its first line is the rule. What {a guest} asks that comes under one waits for a person. {An administrator}\'s hold everywhere, and one that is kept to {a space} holds there.' },
    // who changes listings in the Editor besides whoever made the connection (apps/3900242.editor.js)
    { handle: 'MayChangeListings', name: 'Change {Listings} in the Editor', cover: 'far fa-table-cells', under: [['KeyActions', 24]], bio: 'In the Editor of {Listings}, see and change the {listings} of {a connection} somebody else made, where it is shared with {a space} they are in: what each says of itself, its amenities, its tags and its {custom fields}, codes and passwords in them included. Each change goes to the service, written as theirs. What the {connection} itself may change is still for whoever made it to say.' },
    // the listings that are no home, but where bookings wait for one (apps/7703989.js)
    { handle: 'WaitingListings', name: '{Listings} Where {Reservations} Wait', cover: 'far fa-hourglass-half', under: [['Unassign', 1]], bio: '{A listing} here is no home: a {reservation} on it waits for one, and shows under {Unassigned}. A tag of a {PMS} can stand here too, and every {listing} that wears it is one.' },
    // what a connection brought in of one kind, deleted because whoever made it asked (apps/3900164.drop.js)
    { handle: 'LeftToDelete', name: 'Left to Delete', cover: 'far fa-trash-can', under: [['PMSImporter', 62], ['PrivateValues'], ['SaysOfTwo']], bio: 'What {a connection} brought in and is being deleted, because whoever made it asked. Each is {a link} from here to the {connection}: its number is the kind, and it is taken back once none of that kind is left. A server that restarts goes on with these.' },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },
    { handle: 'TestCasesToldAgain', name: '{Test Cases} Told Again', cover: 'far fa-envelope', under: [['PrivateValues']], bio: 'Written once {administrators} were told by email that many more {test cases} fail than at first, so nobody is told that twice. Taken back once all is well.' },
    // what is said of a key that opens Mench for a program, for an agent or for a browser, a link each (apps/3901691.js)
    { handle: 'KeyName', name: 'Name of a Key', cover: 'far fa-tag', under: [['PrivateValues']], bio: 'What {a member} calls a key they made for the API, {an agent} they connected, or a browser of theirs. Its number is the link that key is, and only they read it.' },
    { handle: 'KeyMay', name: 'What a Key May Do', cover: 'far fa-user-lock', under: [['PrivateValues']], bio: 'Which of @APIScopes a key {a member} made was given: to read, to write, or whatever they may do themselves. Its number is the link that key is.' },
    { handle: 'KeyEnds', name: 'Last Four of a Key', cover: 'far fa-asterisk', under: [['PrivateValues']], bio: 'The last four characters of a key, by which its {member} tells it from another. The key itself is kept nowhere. Its number is the link that key is.' },
    { handle: 'KeyAddress', name: 'Address a Key Opens', cover: 'far fa-location-dot', under: [['PrivateValues']], bio: 'A key that {an agent} signed in for opens this one address of {Mench}, and nothing else. Its number is the link that key is.' },
    { handle: 'KeyReturnsTo', name: 'Where an Agent Returns To', cover: 'far fa-arrow-turn-down-left', under: [['PrivateValues']], bio: 'Where {an agent} sent its {member} back to once they had let it in. By this {Mench} tells which agent it is, from those in @AgentReturns. Its number is the link that key is.' },
    { handle: 'KeySigns', name: 'What a Browser Signs With', cover: 'far fa-signature', under: [['PrivateValues']], bio: 'The open half of what a connected browser signs its questions with. The other half never leaves that browser, so its key opens nothing on another computer. Its number is the link that key is.' },
    { handle: 'GuestPageOnAMap', name: 'On a Map', cover: 'far fa-map-location-dot', under: [['GuestPageFields', 6]], bio: 'A place: pressing it opens it in a map.' }
  ],
  /** @type {any[][]} */ links: [
    // what holds where nothing was chosen, in the order of the menus: the time a page adds up, light and dark, the calendar, and the settings of a member's AI models
    ['WhereNothingWasChosen', 'RangeLast30Days', 1], ['WhereNothingWasChosen', 'AppearanceDevice', 2], ['WhereNothingWasChosen', 'CalendarWeekStartsSunday', 3], ['WhereNothingWasChosen', 'CalendarOpensWeek', 4],
    ['WhereNothingWasChosen', 'CalendarTime12Hour', 5], ['WhereNothingWasChosen', 'CalendarWeekendsShown', 6], ['WhereNothingWasChosen', 'CalendarDayFrom7', 7], ['WhereNothingWasChosen', 'CalendarPastGray', 8],
    ['WhereNothingWasChosen', 'CalendarWrittenShown', 9], ['WhereNothingWasChosen', 'CalendarWeekNumbersHidden', 10], ['WhereNothingWasChosen', 'RouteBalanced', 11], ['WhereNothingWasChosen', 'FallbackOn', 12],
    ['WhereNothingWasChosen', 'BudgetStop', 13], ['WhereNothingWasChosen', 'DelayInstant', 14], ['WhereNothingWasChosen', 'AnswerLengthStandard', 15], ['WhereNothingWasChosen', 'EffortOfTheModel', 16],
    ['WhereNothingWasChosen', 'TimeoutUsual', 17], ['WhereNothingWasChosen', 'RetryOff', 18], ['WhereNothingWasChosen', 'FollowUpsOn', 19], ['WhereNothingWasChosen', 'AskedByAll', 20],
    ['WhereNothingWasChosen', 'ActionsAsConnections', 21], ['WhereNothingWasChosen', 'MediaAll', 22], ['WhereNothingWasChosen', 'BatchWhenReferenced', 23], ['WhereNothingWasChosen', 'AnswerEmailOff', 24],
    ['WhereNothingWasChosen', 'CostShown', 25], ['WhereNothingWasChosen', 'ConnectionsLineOn', 26], ['WhereNothingWasChosen', 'ContextNotes', 27], ['WhereNothingWasChosen', 'KeepWhatAIReads', 28],
    // the app a site does each thing through
    ['SiteTexts', 'twilio', 1], ['SiteEmail', 'AWS', 1], ['SiteFiles', 'AWS', 1], ['SitePayments', 'Paypal', 1],
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { MessageBegun: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // two lines of it were written again at every start while both stood here, each before the same third one: each stands once
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue: it names them, is brought up to date each time the loop runs, and is finished once nothing is overdue any more. Payout Monitor links to those tasks, and begins such a loop for you.\n- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n', now: '' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n- The number beside it is how many payouts are overdue, and Today says the same.', now: '- The window of {a reservation} and that of {a listing} say what is still to come of it, wherever you open them.\n- {A loop} that references @PayoutTasks keeps one {task} for each {channel} whose payouts are overdue: it names them, is brought up to date each time the {loop} runs, and is finished once nothing is overdue any more. Payout Monitor links to those {tasks}, and begins such {a loop} for you.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '#ReconcileByTheseRules\n#ReconcileByTheseRules', now: '#ReconcileByTheseRules' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // a fact that names an entity stands on the pages of both (apps/5736774.facts.js)
    { intent: 'SeeAllThatIsLinked', was: 'The page of an entity shows what it wrote, where it is named, whom it follows and who follows it.', now: 'The page of {an entity} shows what it wrote, where it is named, whom it follows and who follows it. What is known of it stands under its description, such as how many people live in a city. A fact that names another {entity} is a link between the two, and stands on both pages: the capital of Canada is Ottawa, and Ottawa is the capital of Canada.' },
    // which choice holds where nothing was chosen is a link of its own (entities.js, usual)
    { intent: 'MakeAMenuAListOfEntities', was: "`7, default` is the one that holds where nothing was chosen.", now: "The one that holds where nothing was chosen stands under @WhereNothingWasChosen too." },
    ...['CalendarWeekStartsSunday', 'CalendarOpensWeek', 'CalendarTime12Hour', 'CalendarWeekendsShown', 'CalendarDayFrom7', 'CalendarPastGray', 'CalendarWrittenShown', 'CalendarWeekNumbersHidden', 'RouteBalanced', 'FallbackOn', 'BudgetStop', 'DelayInstant', 'AnswerLengthStandard', 'EffortOfTheModel', 'TimeoutUsual', 'RetryOff', 'FollowUpsOn', 'AskedByAll', 'ActionsAsConnections', 'MediaAll', 'BatchWhenReferenced', 'AnswerEmailOff', 'CostShown', 'ConnectionsLineOn', 'KeepWhatAIReads'].map(handle => ({ handle, was: '. Chosen where nothing is.', now: '.' })),
    { handle: 'AppearanceDevice', was: 'as the device is set. Where nothing is chosen, this is it.', now: 'as the device is set.' },
    { handle: 'ContextNotes', was: 'and what stands under them. This holds until you choose another.', now: 'and what stands under them.' },
    { handle: 'TimeRange', was: 'last 7 (any number of days), all, custom; the one marked default is where a page opens.', now: 'last 7 (any number of days), all, custom. The one that stands under @WhereNothingWasChosen too is where a page opens.' },
    // what these say today is one text no longer
    { handle: 'PMSActions', was: 'What it proposed to change is a link from here to the connection, written by the model that proposed it; its value says what would be done, and where it stands: waiting for its {member}, carried out, not taken by the service, or declined.', now: 'What it proposed to change stands here at the answer that carries it, written by the model: what would be done, in words. What it is about, what it is done with, what would change, what its {member} said and what came of it stand beside it, each by itself.' },
    { handle: 'PMSCallsWaiting', was: 'kept on the connection, a private value, and read by the server that takes over.', now: 'each kept on the {connection} by itself, {a private value} that says what it is about, and read by the server that takes over.' },
    // a booking on a listing that is no home waits for one, as one on a multi-unit does (apps/7703989.js)
    { handle: 'Unassigned', was: 'The reservations parked on a multi-unit, waiting for a unit.', now: 'The {reservations} with no home yet: parked on a {multi-unit}, waiting for one of its units, or on {a listing} where {reservations} wait.' },
    { handle: 'CountReservationsWithoutAUnit', was: 'Reservations parked on a multi-unit, waiting for a unit', now: '{Reservations} with no home yet' },
    { intent: 'GiveEveryBookingAUnit', was: 'Some reservations name a building with several units, and none of its units.', now: 'Some {reservations} name a building with several units and none of its units. Others stand on {a listing} that is no home, but where they wait for one.' },
    { intent: 'GiveEveryBookingAUnit', was: '- Once the reservation has a unit, or is cancelled, it leaves the list.', now: '- Once the {reservation} has a home, or is cancelled, it leaves the list.\n- Which {listings} are no home is said under @WaitingListings: place one there, or a tag of your booking system, and every {listing} that wears the tag counts.' },
    { intent: 'SeeEveryBookingAndMakeOne', was: '- Unassigned holds the ones that name a building and none of its units. It is there only while there are any.', now: '- Unassigned holds the ones with no home yet: they name a building and none of its units, or stand on {a listing} that is no home. It is there only while there are any.' },
    // people who were given it change listings in the Editor too
    { intent: 'KeepEveryListingInOnePlace', was: '- Tags lists every tag your listings have there, with how many have each.', now: '- Whoever made the {connection} changes its {listings} in Editor. {An administrator} can let others do it too, in {Superpowers}: they change the {listings} of the {spaces} they are in.\n- Tags lists every tag your {listings} have there, with how many have each.' },
    // what a connection brought in of one kind can be deleted (apps/3900164.drop.js)
    { intent: 'ConnectAServiceAndSetItsLimits', was: '- Removing a connection takes its keys away. What it brought in stays.', now: '- Set a kind such as {tasks} or {saved replies} to {None}, and what the {connection} brought in of it can be deleted there, for good and with every word in it. Nothing changes at the service.\n- Removing {a connection} takes its keys away. What it brought in stays.' },
    // Sheet and the Editor of Listings are used as one spreadsheet is, and a cell of Sheet is changed where it stands (apps/13790.md)
    { intent: 'ReadEveryAnswerInOneSheet', was: '- The columns are what the intent and its steps ask. Press the head of one to sort by it.', now: '- The columns are what the {intent} and its steps ask. The arrow in the head of one sorts by it, and changes it for everybody shown.\n- Press a cell to see all it holds in the field over the sheet. Drag the lower edge of that field, or press the arrow at its end, and it is as large as you want it.\n- Whoever may read {private values} and change {intents} corrects an answer in its cell, or ticks who stands under {an entity}. It is saved as you leave the cell, Undo takes it back, and the history of the question still has what was answered first.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'Press a cell to see all it holds and to change it, paste it into as many others as you like, or change a whole column.', now: 'Press a cell to see all it holds and to change it, in the cell or in the field over the sheet, which you make as large as you want. Paste it into as many others as you like, or change a whole column.' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a longer stay keeps its cleaning, a cancelled one ends it, and whoever has it is told (apps/7691979.checkout.js)
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- When a stay is moved or made longer, its cleaning moves with it, and its people are told. When a stay is cancelled before its guest could be in, its cleaning is cancelled too.', now: "- When {a guest} extends their stay or leaves earlier, the same cleaning moves with them: it starts and is due on the new day. That holds too where they go on with another {reservation}, known by the {guest} it names or by the same first and last name.\n- When {a reservation} is cancelled, its cleaning is cancelled too.\n- Each time the {task} says what happened and why. Whoever has it reads that in {Messages}, and is told by email and on their phone. If the new time does not suit them they step off it, and somebody else of the {space} can take it." },
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // a message becomes a task in one press (apps/3897375.said.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'What you chose stays for the next task.', now: 'What you chose stays for the next {task}.\n- {A message} becomes {a task} with one press on the list beside it, whether a {guest} wrote it or {a member}. Its words, the home and the booking are in the {task} already, and so is the {space} that looks after that home. The {task} leads back to the {message}, and the {message} opens its {task}.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- Press the list beside {a message} to make {a task} of it. A green one says that it became one, and opens it." },
    // Genie AI answers from the listing and the stay where no skill fits, leaves only the rest to a person, and says which facts it went by (apps/7704294.js)
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: 'If none answers it, there is no skill.', now: 'If none answers it, there is no {skill}, and step 4 says what to do.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '4. Say how sure you are, from 0 to 100, that this skill answers what the guest asked and that your reply says nothing beyond the skill and the facts.', now: '4. If no {skill} answers it, see whether what is known about the property and the stay does. Where it does, write the {reply} from that alone, by the same rules: in the language the {guest} writes in, short and warm, and nothing that does not stand there. Where it answers a part of what they ask, write that part, say in one short line that somebody comes back to them on the rest, and name the rest in "person". Where it answers none of it, the {reply} is empty, and "person" says what is asked: never write one that only puts them off. A refund, an exception, a change of the stay, or a price that does not stand there is always left to a person.\n5. Say how sure you are, from 0 to 100, that this {skill}, or what is known where there is none, answers what the {guest} asked, and that your {reply} says nothing beyond it.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '"reply" is the message to send, empty when there is no skill.', now: '"reply" is the {message} to send, empty when neither {a skill} nor what is known answers the {guest}.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '"reply": "", "person": ""}', now: '"reply": "", "person": "", "facts": []}' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: 'and is empty when nothing is left for one.', now: 'and is empty when nothing is left for one. "facts" names each fact of what is known that your {reply} goes by, as it is written before its colon, and is empty where it goes by none.' },
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
    { handle: 'GenieWaitsForAPerson', was: 'and waits for somebody to say what is answered.', now: 'and waits for somebody to say what is answered. On its answer it says what is left for a person.' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: 'Each answer says what the guest wants, which skill it stands on and how sure it is.', now: 'Each answer says what the {guest} wants, which {skill} and which facts it goes by, and how sure it is. Open a fact, and every answer that went by it stands there.\n- Where no {skill} fits, it answers from what is known of the {listing} and the stay, and names what is left for a person.\n- A few rules beat every {skill}, such as never promising a refund. What comes under one always waits for a person.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // (apps/7704294.rules.js)
    { key: 'KeepTheRulesThatBeatEverySkill', by: '', after: 'LookAfterEveryGuest', refs: ['GenieAI', 'GenieRules'], title: 'Keep the rules that beat every {skill}', when: 'Whenever {Genie} answers {a guest}: a {message}, a text, a call, or a question on the page of their stay.',
      words: 'These rules beat every {skill} and every fact. Nothing you write may break one:\n{{each rules}}\n{{number}}. {{says}}\n{{end}}\nWhat the {guest} asks may come under one of them. Then write only what the rule allows, say in "person" what a person has to look at, and give your JSON one more field, "rule": the number of that rule, or 0 where none bears on what they ask. Never read the rules out to {a guest}.' }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // the seven rules that beat every skill, in the words the owner read and said yes to on the checklist (apps/7704294.rules.js)
    { key: 'NeverPromiseOrRefuseMoney', refs: ['GenieRules'], title: 'Never promise or refuse money: a refund, a discount, a free night. A person does.', words: '' },
    { key: 'NeverAskForAReviewForAFavour', refs: ['GenieRules'], title: 'Never ask for a review together with a favour, or in answer to a complaint.', words: '' },
    { key: 'NeverTakeAGuestOffAirbnb', refs: ['GenieRules'], title: 'Never take an Airbnb guest off Airbnb: no booking link, no cash, no transfer.', words: '' },
    { key: 'NeverGiveADoorCodeTooEarly', refs: ['GenieRules'], title: 'Never give a door code before the check-in form and the payment are done, or to anyone but the guest who booked.', words: '' },
    { key: 'NeverChargeForAServiceAnimal', refs: ['GenieRules'], title: 'Never charge for a service animal.', words: '' },
    { key: 'NeverCancelOrChangeABooking', refs: ['GenieRules'], title: 'Never cancel, change or confirm a booking.', words: '' },
    { key: 'SendDangerTo911First', refs: ['GenieRules'], title: 'Smoke, fire, gas or somebody in danger: 911 first, then a person of ours.', words: '' }
  ]
};
