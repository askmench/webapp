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
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still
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
    { handle: 'IconBroom', name: 'Broom', cover: 'far fa-broom', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },      // a cleaning, in Reviews
    { handle: 'CountInteractions', name: 'Interactions on {Mench}, in total', cover: 'far fa-hashtag', under: [['NumbersOfHowMany', 1]], bio: 'Everything that ever happened on {Mench}, counted once each: what stands today, and what is archived.' },      // beside Stats in the left menu
    { handle: 'PixelsOfAPhotoMadeWhole', name: 'Pixels of a Photo Made Whole', cover: 'far fa-image', under: [['FileLimits', 7, '1400']], bio: 'How many pixels wide or high a photo is at the most that takes the place of the small square the earlier platform cut of it.' },
    // The apps a tree can be gone through in, and which of them opens (discoveryapps.js)
    { handle: 'DiscoveryApps', name: 'Discovery App', cover: 'far fa-hand-pointer', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 3], ['DiscoveryDesign', 4]],
      bio: 'The {app} that opens when somebody goes through {intents} one at a time. A {site} chooses it for everybody, and {a member} for themselves. Where nobody chose, it is the first of these.' },
    { handle: 'IconVolumeHigh', name: 'Sound', cover: 'far fa-volume-high', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' }, { handle: 'IconVolumeXmark', name: 'No sound', cover: 'far fa-volume-xmark', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
  ],
  /** @type {any[][]} */ links: [
    // Slide is in the App Store, first among the featured, and is the app that a tree opens in on mench.com, and so on every site that chose none
    ['apps', 'slide'], ['FeaturedApps', 'slide', 1], ['DiscoveryApps', 'slide', 1], ['DiscoveryApps', 'tree', 2], ['slide', 'MENCH'], ['AppsThatOpenOnAnIntent', 'slide', 9], ['AppsThatOpenOnAnIntent', 'tree', 10],
    ['CountInteractions', 'stats', 1],
  ],
  /** @type {string[][]} */ apart: [['RequireMemberApps', 'slide'], ['AppsWithoutANumber', 'stats']],      // whoever only reads goes through a tree as well; the left menu has a number for Stats
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // What happens on Mench is an interaction, and no record any more (terms.js)
    { handle: 'ideachains', was: 'Records\nEverything written on Mench, in one list: each record is written after the one before it and never changed. The entities under it are the fields of a record.', now: 'Interactions\nEverything that happens on {Mench}, in one list: each interaction is written after the one before it and never changed. The {entities} under it are the fields of an interaction.', to: 'Interactions' },
    { handle: 'chainid', was: "Record ID\nA record's number: its place among all of them.", now: "Interaction ID\nAn interaction's number: its place among all of them.", to: 'InteractionID' },
    { handle: 'chaintime', was: 'Record Time\nWhen a record was written.', now: 'Interaction Time\nWhen an interaction happened.', to: 'InteractionTime' },
    { handle: 'chainusercreator', was: 'Record Creator\nThe entity that wrote the record.', now: 'Interaction Creator\nThe {entity} that made the interaction.', to: 'InteractionCreator' },
    { handle: 'chainuserdomain', was: 'Record Domain\nThe site a record was written on.', now: 'Interaction {Domain}\nThe {site} an interaction was made on.', to: 'InteractionDomain' },
    { handle: 'chainusertype', was: 'Record Type\nWhat a record is:', now: 'Interaction Type\nWhat an interaction is:', to: 'InteractionType' },
    { handle: 'chainuserinput', was: 'Record Up', now: 'Interaction Up', to: 'InteractionUp' }, { handle: 'chainuseroutput', was: 'Record Down', now: 'Interaction Down', to: 'InteractionDown' },
    { handle: 'chainpostinput', was: 'Record Left', now: 'Interaction Left', to: 'InteractionLeft' }, { handle: 'chainpostoutput', was: 'Record Right', now: 'Interaction Right', to: 'InteractionRight' },
    { handle: 'chainkey', was: 'Record Number', now: 'Interaction Number', to: 'InteractionNumber' }, { handle: 'chainvalue', was: 'Record Value\nWhat a record carries', now: 'Interaction Value\nWhat an interaction carries', to: 'InteractionValue' },
    { handle: 'ChainApp', was: 'Record App\nThe app a record was written through', now: 'Interaction App\nThe {app} an interaction was made through', to: 'InteractionApp' },
    { handle: 'ChainApp', was: 'A record written before 12 December 2026 names none.', now: 'An interaction from before 12 December 2026 names none.' },
    { handle: 'chainvoid', was: 'Record Removals\nA record that takes back an earlier one. Nothing is erased: the earlier record stays, marked as removed.', now: 'Interaction Removals\nAn interaction that takes back an earlier one. Nothing is erased: the earlier one is archived.', to: 'InteractionRemovals' },
    { handle: 'ChainHighlights', was: 'Record Highlights', now: 'Interaction Highlights', to: 'InteractionHighlights' }, { handle: 'ChainTypeChains', was: 'Record Type Links', now: 'Interaction Type Links', to: 'InteractionTypeLinks' }, { handle: 'FilterChains', from: 'FilterRecords', to: 'FilterInteractions' }, { handle: 'LeftMenuofChains', was: 'Left Menu of Records\nThe left menu of Records,', now: '{Left Menu} of Interactions\nThe {left menu} of Interactions,', to: 'LeftMenuofInteractions' },
    // Stats: one total, and the three parts of it
    { handle: 'ActiveRecords', was: 'Active Records\nEvery record that holds today: each entity, each intent and each link between them, as it stands now. This is what Stats counts.', now: 'Total Interactions\nEverything that ever happened on {Mench}, counted once each: what stands today, and what is archived.', to: 'TotalInteractions' },
    { handle: 'nodes', was: 'Record Nodes\nThe records that write an entity or an intent: the nodes of Mench.', now: 'Nodes\nWhat {Mench} is made of, as it stands today: {entities} and {intents}.', to: 'Nodes' },
    { handle: 'links', was: 'Record Links\nThe records that write a link between entities and intents. Its four kinds are listed here.', now: 'Links\nWhat ties {entities} and {intents} together, as it stands today. There are four kinds.', to: 'Links' },
    { handle: 'InactiveRecords', was: 'Inactive Records\nEvery record that no longer holds: earlier versions of entities and intents, whatever was removed, and the records that removed it. Nothing is erased, and none of it is in the numbers above.', now: 'Archived\nWhat no longer stands and is kept: earlier versions, whatever was removed, the removals themselves, and the emails and texts the earlier platform sent. Nothing on {Mench} is ever deleted.', to: 'ArchivedInteractions' },
    { handle: 'stats', was: 'Mench in numbers: every active record counted by what it is, down to each type, and how many are inactive.', now: '{Mench} in numbers: how many interactions there are in all, and how many of them are nodes, {links} and archived.' },
    // what names them
    { handle: 'posts', was: 'the type of every record that writes', now: 'the type of every interaction that writes' }, { handle: 'users', was: 'the type of every record that writes', now: 'the type of every interaction that writes' },
    { handle: 'LedgerOrders', was: 'Orders of the Records\nThe orders the records of History can stand in.', now: 'Orders of the Interactions\nThe orders the interactions of {History} can stand in.', to: 'InteractionOrders' },
    { handle: 'LedgerOrdersNewestFirst', was: 'By the number of the record.', now: 'By the number of the interaction.', to: 'InteractionOrdersNewestFirst' }, { handle: 'LedgerOrdersOldestFirst', was: 'By the number of the record.', now: 'By the number of the interaction.', to: 'InteractionOrdersOldestFirst' },
    { handle: 'LedgerOrdersLatestFirst', from: 'RecordOrdersLatestFirst', to: 'InteractionOrdersLatestFirst' }, { handle: 'LedgerOrdersEarliestFirst', from: 'RecordOrdersEarliestFirst', to: 'InteractionOrdersEarliestFirst' }, { handle: 'LedgerOrdersLongestFirst', from: 'RecordOrdersLongestFirst', to: 'InteractionOrdersLongestFirst' },
    { handle: 'LedgerStanding', was: 'Whether a record still stands\nWhat the records of History can be narrowed to.', now: 'Whether an interaction still stands\nWhat the interactions of {History} can be narrowed to.', to: 'InteractionStanding' },
    { handle: 'LedgerStandingAny', was: 'Whether a record still stands', now: 'Whether an interaction still stands', to: 'InteractionStandingAny' }, { handle: 'LedgerStandingNoItStillStands', was: 'Whether a record still stands', now: 'Whether an interaction still stands', to: 'InteractionStandingNoItStillStands' },
    { handle: 'LedgerStandingYesALaterChainVoidedIt', was: 'Yes: a later record replaced or removed it\nA choice of “Whether a record still stands”', now: 'Yes: a later interaction replaced or removed it\nA choice of “Whether an interaction still stands”', to: 'InteractionStandingYesALaterOneTookItsPlace' },
    { handle: 'History', was: 'Every record on Mench, newest first, with every field.', now: 'Every interaction on {Mench}, newest first, with every field.' },
    { handle: 'MayReadHistory', was: 'Read every record on Mench: who wrote what, when, and what it took the place of.', now: 'Read every interaction on {Mench}: who did what, when, and what it took the place of.' },
    { handle: 'APILedger', was: 'How many records, entities, intents and links Mench holds, with its newest record: its number and when it was written.', now: 'How many interactions there are on {Mench} in all, and how many {entities}, {intents} and {links} stand today, with the newest interaction: its number and when it was written.' },
    { handle: 'APIEditPost', was: 'the change is a new record that takes the place of the one before', now: 'the change is a new interaction that takes the place of the one before' },
    { handle: 'APIForResearch', was: 'Read Mench in numbers and its newest record', now: 'Read {Mench} in numbers and its newest interaction' }, { handle: 'APIForResearch', was: 'is answered from the same records', now: 'is answered from the same interactions' },
    { handle: 'DeleteIdea', was: 'It stops showing and is never erased: Mench keeps a record of it.', now: 'It stops showing and is never erased: {Mench} keeps a history of it.' }, { handle: 'SourceDeleted', was: 'It stops showing and is never erased: Mench keeps a record of it.', now: 'It stops showing and is never erased: {Mench} keeps a history of it.' },
    { handle: 'Unlink', was: 'It is never erased: Mench keeps a record of it.', now: 'It is never erased: {Mench} keeps a history of it.' }, { handle: 'MayRemoveEntities', was: 'Mench keeps a record of it.', now: '{Mench} keeps a history of it.' }, { handle: 'MayRemoveIntents', was: 'Mench keeps a record of it.', now: '{Mench} keeps a history of it.' },
    { handle: 'AppColumns', was: 'The writer and the time of a record show', now: 'The creator and the time of an interaction show' }, { handle: 'OldUnlockSystem', was: 'A setting of the earlier platform, kept for the record.', now: 'A setting of the earlier platform, kept as it was.' },
    { handle: 'TestChain', was: 'The Records\nWhether the records themselves hold: nothing that was written changes or goes, they are written one at a time, and the pages read what they say.', now: 'The Interactions\nWhether the interactions themselves hold: nothing that was written changes or goes, they are written one at a time, and the pages read what they say.', to: 'TestInteractions' },
    { handle: 'TestChainNewest', was: 'The newest record is told to everyone as it is\nWhat the site tells everyone about Mench (how many records, and the newest)', now: 'The newest interaction is told to everyone as it is\nWhat the {site} tells everyone about {Mench} (how many interactions, and the newest)', to: 'TestNewestInteraction' },
    { handle: 'TestChainRead', was: 'What the pages read is what the records say', now: 'What the pages read is what the interactions say', to: 'TestInteractionsRead' }, { handle: 'TestChainRead', was: 'are each looked up in the record they were written by', now: 'are each looked up in the interaction they were written by' },
    { handle: 'TestChainKept', was: 'to change or delete a record once it is written', now: 'to change or delete an interaction once it is written', to: 'TestInteractionsKept' }, { handle: 'TestChainWriter', from: 'TestRecordWriter', to: 'TestInteractionWriter' },
    { handle: 'TestChainCopied', was: 'a locked copy of every record is', now: 'a locked copy of every interaction is', to: 'TestInteractionsCopied' }, { handle: 'TestChainCaches', was: 'What the pages read is made from the records.', now: 'What the pages read is made from the interactions.', to: 'TestInteractionCaches' },
    { handle: 'TestChainsNameTheirApp', was: 'Every record says through which app it was written\nThe records of the last hour, each with the app it was written through.', now: 'Every interaction says through which {app} it was made\nThe interactions of the last hour, each with the {app} it was made through.', to: 'TestInteractionsNameTheirApp' },
    { handle: 'TestCases', was: 'by the server itself: the records, the database,', now: 'by the server itself: the interactions, the database,' }, { handle: 'TestTypesHeld', was: "A record's type is an entity.", now: "An interaction's type is {an entity}." },
    { handle: 'TestDatabaseTransactions', was: 'Mench is written one record at a time', now: '{Mench} is written one interaction at a time' },
    // About, the rules and the skills
    { intent: 'WriteEverythingOnOneLedger', was: 'Write everything in one place, one record after another\nEvery intent, entity and link is one record. Each is written after the one before it and is never changed. An edit is a new record that takes the place of the one before, and a removal is a record too, so it is', now: 'Write everything in one place, one interaction after another\nEverything that happens on {Mench} is one interaction: {an entity}, {an intent} or {a link} that is made, changed or removed. Each is written after the one before it and is never changed. An edit is a new interaction that takes the place of the one before, and a removal is an interaction too, so it is' },
    { intent: 'WriteEverythingOnOneLedger', was: 'The record stays where it is, blank, and another says who asked.', now: 'The interaction stays where it is, blank, and another says who asked.' }, { intent: 'WriteEverythingOnOneLedger', was: 'They can be made again from the records at any time.', now: 'They can be made again from the interactions at any time.' },
    { intent: 'SeeWhatOneChainHolds', was: 'See what one record holds', now: 'See what one interaction holds', to: 'SeeWhatOneInteractionHolds' }, { intent: 'SeeWhatOneChainHolds', was: 'Every record has the same few fields:', now: 'Every interaction has the same few fields:' },
    { intent: 'SeeWhatOneChainHolds', was: 'one more than the record before it', now: 'one more than the interaction before it' }, { intent: 'SeeWhatOneChainHolds', was: 'The earlier record it replaces or removes.', now: 'The earlier interaction it replaces or removes.' },
    { intent: 'LearnTheFewPartsOfMench', was: 'One list of records, two signs,', now: 'One list of interactions, two signs,' }, { intent: 'ReadMenchAsAProgram', was: '/api/v1/numbers: the newest record, and Mench in numbers', now: '/api/v1/numbers: the newest interaction, and {Mench} in numbers' },
    { intent: 'ReadEveryChangeEverMade', was: 'Everything written on Mench is a record: who did what,', now: 'Everything that happens on {Mench} is an interaction: who did what,' }, { intent: 'CheckThatAllOfMenchWorks', was: '- Then the records, every page', now: '- Then the interactions, every page' },
    { intent: 'CopyTheLedgerEveryNight', was: 'a locked copy of every record is put', now: 'a locked copy of every interaction is put' }, { intent: 'CopyTheLedgerEveryNight', was: 'is compared with the records.', now: 'is compared with the interactions.' },
    { intent: 'WriteWhoDidWhatOnEveryChain', was: 'Write who did what on every record', now: 'Write who did what on every interaction', to: 'WriteWhoDidWhatOnEveryInteraction' }, { intent: 'WriteWhatAPersonAsksForAsThem', was: 'the creator of the record', now: 'the creator of the interaction' },
    { intent: 'StampTheAppOnEveryChain', was: 'Say on every record which app it was written through', now: 'Say on every interaction which {app} it was made through', to: 'StampTheAppOnEveryInteraction' }, { intent: 'StampTheAppOnEveryChain', was: 'and every record names the app it was written through', now: 'and every interaction names the {app} it was made through' },
    { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'A change is a new record that names the one it replaces.', now: 'A change is a new interaction that names the one it replaces.' }, { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'The record stays where it is, blank,', now: 'The interaction stays where it is, blank,' },
    { intent: 'AddToTheLedgerAndNeverRewriteIt', was: 'is a copy made from the records, and', now: 'is a copy made from the interactions, and' }, { intent: 'KeepInMemoryWhatEveryPageAsksFor', was: 'makes it again when a record changes', now: 'makes it again when an interaction changes' },
    { intent: 'CallThingsByOneName', was: 'What is written stands on Mench, each thing that happened as a record, and taking one back is a removal.', now: 'Everything that happens on {Mench} is an interaction, and taking one back is a removal.' },
    { intent: 'CountEverythingOnMench', was: 'Mench in numbers, for everyone: its entities, its intents and its links as they stand today, down to each type of link.\n\n- It is a tree that opens and closes. Each line says its share of everything that is active.\n- An earlier version, whatever was removed and the record that removed it are inactive. They are counted by themselves, at the end.\n- The numbers go on counting while you look.', now: '{Mench} in numbers, for everyone: how many interactions there are in all, and under that number the three parts it is made of.\n\n- Nodes are the {entities} and {intents} that stand today. {Links} are what ties them together, in four kinds.\n- Archived is what no longer stands and is kept: an earlier version, whatever was removed, and the removal itself.\n- Each line says its share of all interactions. The numbers go on counting while you look.' },
    { intent: 'MondayChainReport', was: 'the total number of records, links,', now: 'the total number of interactions, links,' },
    // Two apps to go through a tree in (apps/44172.md, apps/44328.md)
    { handle: 'slide', was: 'Slide\n', now: 'Slide\nGo through {intents} one at a time, their photos and videos over the whole screen and everything else on top. Swipe up for the next one, and left and right among its photos.' },
    { handle: 'tree', was: 'Discovery Tree\nThe walk through a tree: press Start on an intent that leads somewhere.', now: 'Discover\nGo through {intents} one at a time on a quiet page, with the photo of each beside its words.' },
    { intent: 'JoinIntentsIntoAPath', was: 'or watch it as slides.', now: 'or watch it as slides. Two {apps} walk it: Slide, over its photos and videos, and Discover, on a quiet page.' }, { intent: 'JoinIntentsIntoAPath', was: '@presentation', now: '@presentation\n@slide\n@tree' },
    { intent: 'WalkThroughATreeStepByStep', was: 'Press it, and one intent at a time fills the screen.', now: 'Press it, and one {intent} at a time fills the screen.\n\nTwo {apps} show it. Discover puts each {intent} on a quiet page, with its photo beside the words. Slide lays its photos and videos over the whole screen, with everything else on top. The button at the top right goes on in the other one, at the {step} you are at.\n\n- Which of the two opens is up to the {site}, in its Website Settings, and to you, in your {profile} under Discovery Design. What you choose goes before what the {site} chose.' },
    { intent: 'WalkThroughATreeStepByStep', was: '- Put ?start after the address of a tree, and its link opens on the first step.', now: '- Put ?start after the address of a tree, and its link opens on the first {step}. Put /slide/ before its {hashtag}, and it opens in Slide whatever was chosen; /discoverytree/ does the same for Discover.' },
    // Operations has its name back (apps/7929278.md)
    { intent: 'ReportWhatYourHomesNeed', was: 'Reports has a tab for each of the five things', now: '{Operations} has a tab for each of the five things' },
    { intent: 'HaveWhatIsBrokenInAHomeFixed', was: 'Request Fix is a tab of Reports,', now: 'Request Fix is a tab of {Operations},' },
    { intent: 'OrderSuppliesForAHome', was: 'It is a tab of Reports,', now: 'It is a tab of {Operations},' },
    { intent: 'BePaidBackWhatYouPaidForAHome', was: 'is a tab of Reports and of', now: 'is a tab of {Operations} and of' },
    { intent: 'KnowWhatEveryHomeHasInStock', was: 'is a tab of Reports,', now: 'is a tab of {Operations},' },
    { intent: 'PayPeopleForFinishedWork', was: 'It is a tab of Reports and of', now: 'It is a tab of {Operations} and of' },
    { intent: 'KeepTheMoneyOfYourHomesInOnePlace', was: 'are the same as in Reports,', now: 'are the same as in {Operations},' },
    { handle: 'Fix', was: 'A tab of Reports. Report what is broken', now: 'A tab of {Operations}. Report what is broken' }, { handle: 'SupplyOrders', was: 'A tab of Reports. Order what a home needs', now: 'A tab of {Operations}. Order what a home needs' },
    { handle: 'Expenses', was: 'A tab of Reports and of', now: 'A tab of {Operations} and of' }, { handle: 'Payroll', was: 'A tab of Reports and of', now: 'A tab of {Operations} and of' },
    { intent: 'KeepThePicturesWeShow', was: 'and it stays when it is taken down there.', now: 'and it stays when it is taken down there. Where {an intent} shows a photo that the earlier platform kept as a small square, the photo itself takes its place, whole.' },
    { handle: 'GenieAITabsWaitingForYou', to: 'GenieWaiting' }, { handle: 'GenieAITabsHowItWorks', to: 'HowGenieWorks' },      // (their tabs have an address now)
    // What is said to each person alone in what goes to a list (tolist.js)
    { handle: 'SendToList', was: 'Each person gets it once, and can stop hearing from that list with one press.', now: 'Each person gets it once, and can stop hearing from that list with one press. In its words, {their_email} and {their_phone} are what each person logs in with: they read their own, and a line for one they do not have is left out.' },
    { intent: 'SendAnIntentToAList', was: 'Each person gets it once, and can stop hearing from that list with one press.', now: 'Each person gets it once, and can stop hearing from that list with one press. Where your words say {their_email} or {their_phone}, each reads the one they log in with.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'GoThroughATreeInPhotosAndVideos', title: 'Go through a tree in photos and videos', refs: ['slide'], after: 'WriteReadAndFindWhatMatters',
      words: 'Slide fills the screen with one {intent} at a time. Its photo or its video lies behind everything, and what it says and asks stands on top.\n\n'
        + '- Swipe up to go on, and down to go back. On a computer, turn the wheel or press the arrow keys.\n- Where {an intent} has several photos or videos, swipe left and right. The words stay where they are.\n'
        + '- Press a photo to see it whole, without the words. Press again, and they are back. Press a video to hold it, and again to let it go on. The sound is off until you turn it on.\n'
        + '- {An intent} without a photo stands on the last one you passed, out of focus.\n- You answer, pick, sign and pay as in Discover, and what you did in one of the two counts in the other. The button at the top right goes on in Discover, at the {step} you are at.\n'
        + '- A tree opens here where the {site} chose Slide in its Website Settings, or you did, in your {profile} under Discovery Design. The address /slide/ with a {hashtag} after it opens it here whatever was chosen.' }
  ]
};
