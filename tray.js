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
    // Home File (apps/7970731.js): what it lists, the parts of a file, what is asked of every home, and its numbers
    { handle: 'HomeFileMenus', name: 'Home File menus', cover: 'far fa-list-tree', named: 'HomeFile', under: [['Menus', 41]], bio: 'Every menu, filter, column and name that {Home File} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'HomeFileViews', name: 'Views of Home File', cover: 'far fa-table-list', named: 'HomeFile', under: [['HomeFileMenus', 1]], bio: 'What {Home File} lists. It opens on the first.' },
    { handle: 'HomeFileViewsHomes', name: 'By home', cover: 'far fa-house', under: [['HomeFileViews', 1]], bio: 'Every home {Genie} is on for, with how much of it is known and what is missing.' },
    { handle: 'HomeFileViewsFields', name: 'By field', cover: 'far fa-table-columns', under: [['HomeFileViews', 2]], bio: 'Every field, with how many homes say it, which do not, and whether it is asked of all of them.' },
    { handle: 'HomeFileViewsQuestions', name: 'Open questions', cover: 'far fa-circle-question', under: [['HomeFileViews', 3]], bio: 'What {guests} asked and no {skill} answered, by what they wanted.' },
    { handle: 'HomeFileAsks', name: 'Whether a Field Is Asked of Every Home', cover: 'far fa-list-check', under: [['HomeFileMenus', 2]], bio: 'When a home that does not say a field is said to lack it.' },
    { handle: 'HomeFileAsksOnceMostSayIt', name: 'Once most say it', cover: 'far fa-scale-unbalanced-flip', under: [['HomeFileAsks', 1]], bio: 'Asked of every home as soon as most of them say it: how many that is, @PercentOfHomesThatSayAField says.' },
    { handle: 'HomeFileAsksAlways', name: 'Always needed', cover: 'far fa-circle-check', under: [['HomeFileAsks', 2]], bio: 'Asked of every home, however few say it.' },
    { handle: 'HomeFileAsksNever', name: 'Never needed', cover: 'far fa-circle-minus', under: [['HomeFileAsks', 3]], bio: 'Asked of no home, however many say it.' },
    { handle: 'HomeFileParts', name: 'Parts of the File of a Home', cover: 'far fa-table-layout', named: 'HomeFile', under: [['HomeFileMenus', 3]], bio: 'What the file of a home holds, from the top.' },
    { handle: 'HomeFilePartsMissing', name: 'Missing', cover: 'far fa-circle-exclamation', under: [['HomeFileParts', 1]], bio: 'What is asked of every home, and nobody said of this one.' },
    { handle: 'HomeFilePartsTwoThings', name: 'Says two things', cover: 'far fa-code-compare', under: [['HomeFileParts', 2]], bio: 'The home is listed more than once, and its {listings} do not say the same of what is one for all of them.' },
    { handle: 'HomeFilePartsAsked', name: 'Asked and not answered', cover: 'far fa-circle-question', under: [['HomeFileParts', 3]], bio: 'What {guests} of this home asked, and no {skill} of yours answered.' },
    { handle: 'HomeFilePartsToFix', name: 'To fix', cover: 'far fa-screwdriver-wrench', under: [['HomeFileParts', 4]], bio: 'What was reported in {Fix} and is still open.' },
    { handle: 'HomeFilePartsKnown', name: 'What is known', cover: 'far fa-book-open', under: [['HomeFileParts', 5]], bio: 'Everything the {PMS} says of it, and every field you added there.' },
    { handle: 'HomeFilePartsAmenities', name: 'Amenities', cover: 'far fa-list-check', under: [['HomeFileParts', 6]], bio: 'What the {PMS} says the home has.' },
    { handle: 'HomeFilePartsTags', name: 'Tags', cover: 'far fa-tags', under: [['HomeFileParts', 7]], bio: 'The tags of its {listing}.' },
    { handle: 'HomeFilePartsSkills', name: '{Skills} for this home', cover: 'far fa-graduation-cap', under: [['HomeFileParts', 8]], bio: 'What {Genie} was taught of this home alone, or of the building it is in.' },
    { handle: 'HomeFilePartsNotNeeded', name: 'Not needed here', cover: 'far fa-circle-minus', under: [['HomeFileParts', 9]], bio: 'What is asked of every other home, and somebody said is not needed of this one.' },
    { handle: 'NeededOfEveryHome', name: 'Needed of Every Home', cover: 'far fa-circle-check', named: 'HomeFile', under: [['HomeFileMenus', 4]], bio: 'The fields {Home File} asks of every home, however few of them say it. Whoever runs {a space} chooses them there.' },
    { handle: 'NotNeededOfAHome', name: 'Not Needed of a Home', cover: 'far fa-circle-minus', named: 'HomeFile', under: [['HomeFileMenus', 5]], bio: 'The fields {Home File} asks of no home. Said of one home, with the field as its value, it holds for that home alone.' },
    { handle: 'SaidOnceOfAHome', name: 'Said Once of a Home', cover: 'far fa-code-compare', named: 'HomeFile', under: [['HomeFileMenus', 6]], bio: 'The fields that are one for all the {listings} of a home, so {Home File} says where two of them say something else. Every field you added at your {PMS} is one too.' },
    { handle: 'LookedOver', name: 'Looked Over', cover: 'far fa-eye', named: 'HomeFile', under: [['HomeFileMenus', 7]], bio: 'Somebody read all that is known of a home and said that it is right. The number is the day.' },
    { handle: 'PercentOfHomesThatSayAField', name: 'Percent of Homes That Say a Field', cover: 'far fa-hashtag', under: [['HospitalityLimits', 112, '60']], bio: 'Once so many of a hundred homes say a field, {Home File} asks it of all of them.' },
    { handle: 'DaysAHomeFileStaysFresh', name: 'Days a Home File Stays Fresh', cover: 'far fa-hashtag', under: [['HospitalityLimits', 113, '180']], bio: 'How many days after somebody looked a home over {Home File} says that it is time to look again.' },
    { handle: 'DaysOfQuestionsInAHomeFile', name: 'Days of Questions in a Home File', cover: 'far fa-hashtag', under: [['HospitalityLimits', 114, '90']], bio: 'How far back {Home File} looks for what {guests} asked and nobody answered.' },
    { handle: 'CountWhatIsKnownOfHomes', name: 'Of what your homes are asked, the share that is known', cover: 'far fa-hashtag', under: [['NumbersOfHowMany']], bio: 'Of every field {Home File} asks of a home, how many of a hundred are said, over all homes {Genie} is on for.' },
  ],
  /** @type {any[][]} */ links: [
    ['apps', 'HomeFile'], ['RequireMemberApps', 'HomeFile'], ['ListingsTabs', 'HomeFile', 6], ['CountWhatIsKnownOfHomes', 'HomeFile'],
    ['NotNeededOfAHome', 'PMSSecurityDeposit'], ['NotNeededOfAHome', 'PMSGuestsIncluded'], ['NotNeededOfAHome', 'PMSExtraPersonFee'], ['NotNeededOfAHome', 'PMSWeekendPrice'],
    ['SaidOnceOfAHome', 'PMSAddress'], ['SaidOnceOfAHome', 'PMSCheckInTime'], ['SaidOnceOfAHome', 'PMSCheckOutTime'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'KnowEverythingAboutAHome', title: 'Know everything about a home, and what is missing', refs: ['HomeFile'], after: 'RunHomesAndLookAfterGuests',
      words: ['{Home File}, a tab of {Listings}, holds a file for every home {Genie} is on for: what your {PMS} says of it, the fields you added there, its {skills}, what is to be fixed, and what {guests} asked that nobody could answer. On top it says how much is known.', '',
        '- A field is asked of every home once most of them say it. A home that does not say it lacks it. By field you see which homes those are, and say of a field that it is always needed, or never.',
        '- Write what is missing right there, and it goes to your {PMS}, where you let {Mench} write. Or say that it is not needed of this home.', '- A home that is listed twice says where its {listings} do not agree, such as on how to get in.',
        '- Read it all once in a while and say that it is right. After half a year the file says that it is time to look again.', '- A unit says what its {multi-unit} says, where it says nothing itself.',
        '- It is for whoever connected the {listings}, and whoever runs {a space} they are shared with.'].join('\n') },
  ]
};
