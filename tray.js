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
    { handle: 'PixelsOfAPhotoMadeWhole', name: 'Pixels of a Photo Made Whole', cover: 'far fa-image', under: [['FileLimits', 7, '1400']], bio: 'How many pixels wide or high a photo is at the most that takes the place of the small square the earlier platform cut of it.' },
    // The apps a tree can be gone through in, and which of them opens (discoveryapps.js)
    { handle: 'DiscoveryApps', name: 'Discovery App', cover: 'far fa-hand-pointer', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 3], ['DiscoveryDesign', 4]],
      bio: 'The {app} that opens when somebody goes through {intents} one at a time. A {site} chooses it for everybody, and {a member} for themselves. Where nobody chose, it is the first of these.' },
    { handle: 'IconVolumeHigh', name: 'Sound', cover: 'far fa-volume-high', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' }, { handle: 'IconVolumeXmark', name: 'No sound', cover: 'far fa-volume-xmark', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
  ],
  /** @type {any[][]} */ links: [
    // Slide is in the App Store, first among the featured, and is the app that a tree opens in on mench.com, and so on every site that chose none
    ['apps', 'slide'], ['FeaturedApps', 'slide', 1], ['DiscoveryApps', 'slide', 1], ['DiscoveryApps', 'tree', 2], ['slide', 'MENCH'], ['AppsThatOpenOnAnIntent', 'slide', 9], ['AppsThatOpenOnAnIntent', 'tree', 10],
  ],
  /** @type {string[][]} */ apart: [['RequireMemberApps', 'slide']],      // whoever only reads goes through a tree as well
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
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
