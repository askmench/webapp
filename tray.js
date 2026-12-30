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
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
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
    { handle: 'PixelsOfAPhotoMadeWhole', name: 'Pixels of a Photo Made Whole', cover: 'far fa-image', under: [['FileLimits', 7, '1400']], bio: 'How many pixels wide or high a photo is at the most that takes the place of the small square the earlier platform cut of it.' },
    { handle: 'CheckoutTaskLeavesOut', name: 'Checkout {Task} Leaves Out', cover: 'far fa-link-slash', under: [['CheckoutCleaningSync', 2]], bio: 'Which web addresses the {loop} that references @CheckoutCleaningSync leaves out of the cleanings it makes, such as the forms of a service you no longer use. Reference it there on a line of its own, followed by the sites: @CheckoutTaskLeavesOut forms.example.com old.example.com. A line of the instructions of {a listing} that leads to one of them is not written into a cleaning, and at its next run the {loop} takes it out of the ones that are open.' },
  ],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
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
    // What a cleaning is called, and what is left out of it (apps/7691979.checkout.js)
    { handle: 'CheckoutTaskTitle', was: '@CheckoutTaskTitle {guest_name} Checkout Clean {property_nickname}. A name in braces is filled in for each stay: guest_name, guest_first_name, property_nickname, property_title, checkout_date or confirmation_code.',
      now: '@CheckoutTaskTitle {estimated_hours} CLEAN {property_nickname} {guest_name}. A name in braces is filled in for each stay: estimated_hours (1.75h, from the minutes the {task} or its template says), property_nickname, property_title, guest_name, guest_first_name, checkout_date or confirmation_code.' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: 'gets one cleaning a day, also where it is listed more than once.', now: 'gets one cleaning a day, also where it is listed more than once.\n- Its title says how long it should take, which home it is and which {guest} leaves, as in 1.75h CLEAN LOFT-5 Ada Lovelace. {A loop} that references @CheckoutTaskTitle can say another.\n- What the {listing} tells its cleaner comes with it. Lines that lead to forms you no longer use are left out once the {loop} names their site after @CheckoutTaskLeavesOut.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'about a home, such as its cleaning, has a button for each report that can be made of it:', now: 'about a home, such as its cleaning, names its {listing} right after its status, and has a button for each report that can be made of it:' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
