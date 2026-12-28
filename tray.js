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
    // Listing Studio (apps/7970733.js): what it lists, what its rules may measure, and what a rule is worth
    { handle: 'StudioMenus', name: 'Listing Studio menus', cover: 'far fa-list-tree', named: 'ListingStudio', under: [['Menus', 42]], bio: 'Every menu, filter, column and name that {Listing Studio} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.' },
    { handle: 'StudioViews', name: 'Views of Listing Studio', cover: 'far fa-table-list', named: 'ListingStudio', under: [['StudioMenus', 1]], bio: 'What {Listing Studio} lists. It opens on the first.' },
    { handle: 'StudioViewsListings', name: 'By {listing}', cover: 'far fa-house', under: [['StudioViews', 1]], bio: 'Every {listing} that is live on {a channel}, with its score on each and what to change first.' },
    { handle: 'StudioViewsFirst', name: 'What to change first', cover: 'far fa-arrow-up-wide-short', under: [['StudioViews', 2]], bio: 'Every rule some {listing} does not meet, what would raise the whole score most first, with those {listings}.' },
    { handle: 'StudioMeasures', name: 'What Is Measured of {a Listing}', cover: 'far fa-ruler', under: [['StudioMenus', 2]], bio: 'What a rule of {Listing Studio} may ask of {a listing}: one of these with a number to compare, such as 24 photos or more.' },
    { handle: 'StudioTitle', name: 'Characters in the title', cover: 'far fa-heading', under: [['StudioMeasures', 1]], bio: 'How long the title is, with what stands between its words.' },
    { handle: 'StudioDescription', name: 'Characters in the description', cover: 'far fa-align-left', under: [['StudioMeasures', 2]], bio: 'How long the summary and every other part of the description are together.' },
    { handle: 'StudioDescriptionParts', name: 'Parts of the description', cover: 'far fa-list', under: [['StudioMeasures', 3]], bio: 'How many of these say something: the summary, what the rooms are like, what {guests} may use, the neighborhood, getting around, and what else there is to know.' },
    { handle: 'StudioPhotos', name: 'Photos', cover: 'far fa-images', under: [['StudioMeasures', 4]], bio: 'How many photos the {PMS} has of the {listing}.' },
    { handle: 'StudioAmenities', name: 'Amenities', cover: 'far fa-list-check', under: [['StudioMeasures', 5]], bio: 'How many amenities are ticked at the {PMS}.' },
    { handle: 'StudioHouseRules', name: 'Characters in the house rules', cover: 'far fa-scale-balanced', under: [['StudioMeasures', 6]], bio: 'How long the house rules are that the {PMS} gives the {channels}.' },
    { handle: 'StudioRating', name: 'Rating on the {channel}', cover: 'far fa-star', under: [['StudioMeasures', 7]], bio: 'What {guests} of that {channel} rate it, out of 10: as it stands on its page there, or else the average of what came in.' },
    { handle: 'StudioReviews', name: '{Reviews} on the {channel}', cover: 'far fa-comment-lines', under: [['StudioMeasures', 8]], bio: 'How many {guests} of that {channel} said something of it.' },
    { handle: 'StudioRules', name: 'Listing Studio rule', cover: 'far fa-scale-balanced', under: [['StudioMenus', 3]], bio: '{An intent} that references this says what {a channel} looks for in {a listing}, for {Listing Studio}. A line of it measures one thing, @StudioPoints says how much it counts, and a line that names {a channel} keeps it to that one. The ones {an administrator} or the {site} wrote hold.' },
    { handle: 'StudioPoints', name: 'How much a rule counts', cover: 'far fa-hashtag', named: 'ListingStudio', under: [['StudioMenus', 4]], bio: 'How much a rule of {Listing Studio} counts beside the others. The score of {a listing} is the share it has of all that is asked of it.' },
    { handle: 'CountHowGoodListingsAre', name: 'Of what your {channels} look for in {a listing}, the share that is there', cover: 'far fa-hashtag', under: [['NumbersOfHowMany']], bio: 'The average score of the {listings} {Genie} is on for, over the {channels} each is live on, by the rules of {Listing Studio}.' },
  ],
  /** @type {any[][]} */ links: [
    ['apps', 'ListingStudio'], ['RequireMemberApps', 'ListingStudio'], ['ListingsTabs', 'ListingStudio', 6], ['CountHowGoodListingsAre', 'ListingStudio'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'MakeEachListingAsGoodAsItCanBe', title: 'Make each {listing} as good as it can be on every {channel}', refs: ['ListingStudio'], after: 'RunHomesAndLookAfterGuests',
      words: ['{Listing Studio}, a tab of {Listings}, gives every {listing} a score on each {channel} it is live on, for its title, its words, its photos, its amenities, its house rules, and what {guests} say of it. {Channels} says where a {listing} is live, and this how good it is there.', '',
        '- What to change first lists the rules that would raise your whole score most, with the {listings} that do not meet them.', '- Open {a listing} for its photos and its words, with how long each is. Change them right there: they go to your {PMS}, and from there to every {channel}.',
        '- What nobody knows yet is not counted, so a new {listing} is not marked down for having no rating.', '- The rules are {intents} anybody can read. {An administrator} changes a number in one, or writes one more.',
        '- It is for whoever connected the {listings}, and whoever runs {a space} they are shared with.'].join('\n') },
    { key: 'ScoreAListingByTheseRules', title: 'Score a {listing} by these rules', refs: [], after: 'MakeEachListingAsGoodAsItCanBe', leads: ['KeepTheTitleBetween20And50Characters', 'ShowAtLeast24Photos', 'DescribeTheHomeInAtLeast400Characters', 'FillInFourPartsOfTheDescription', 'TickEveryAmenityTheHomeHas', 'SayTheHouseRulesWhereGuestsReadThem', 'BeRatedNineOutOfTenOrMore', 'HaveAtLeastFiveReviews'],
      words: 'What {channels} look for in {a listing} is said by these, each {an intent} that references @@StudioRules.\n\n- A line names one of the {entities} under @@StudioMeasures with a number to compare, such as 24 photos or more. The rule is met where every such line holds.\n- @@StudioPoints says how much it counts beside the others.\n- A line that names {a channel} keeps the rule to that one. One that names none holds on all of them.\n- Change a number in one and every score follows. Write one more, and it holds beside the others, once {an administrator} wrote it.' },
    // the rules themselves, in the site's own name until the owner has read them
    { key: 'KeepTheTitleBetween20And50Characters', title: 'Keep the title between 20 and 50 characters', refs: ['StudioRules'], by: '',
      words: 'Airbnb asks for fewer than 50 and shortens a longer title in its search results, and Vrbo takes none under 20. Say first what sets the home apart: https://www.airbnb.com/resources/hosting-homes/a/guidelines-for-writing-your-listing-title-533 and https://help.vrbo.com/articles/What-are-the-listing-guidelines\n\n@@StudioTitle >= 20\n@@StudioTitle <= 50\n@@StudioPoints 15\n@@Airbnb\n@@VRBO' },
    { key: 'ShowAtLeast24Photos', title: 'Show at least 24 photos', refs: ['StudioRules'], by: '',
      words: 'Booking.com asks for 24 of an apartment, and the average home on Vrbo has about 25. Show every room, the outside, and what is worth coming for: https://partnerhelp.booking.com/hc/en-gb/articles/360002064368\n\n@@StudioPhotos >= 24\n@@StudioPoints 25' },
    { key: 'DescribeTheHomeInAtLeast400Characters', title: 'Describe the home in at least 400 characters', refs: ['StudioRules'], by: '',
      words: 'Vrbo takes no shorter one: https://help.vrbo.com/articles/What-are-the-listing-guidelines\n\n@@StudioDescription >= 400\n@@StudioPoints 15\n@@Airbnb\n@@VRBO' },
    { key: 'FillInFourPartsOfTheDescription', title: 'Fill in at least four parts of the description', refs: ['StudioRules'], by: '',
      words: 'The space, what {guests} may use, the neighborhood, how to get around: each answers a question somebody would otherwise have to ask before they book.\n\n@@StudioDescriptionParts >= 4\n@@StudioPoints 10\n@@Airbnb\n@@VRBO' },
    { key: 'TickEveryAmenityTheHomeHas', title: 'Tick every amenity the home has, 20 or more', refs: ['StudioRules'], by: '',
      words: '{Guests} narrow their search by them. A home that does not say that it has parking is not shown to whoever looks for parking.\n\n@@StudioAmenities >= 20\n@@StudioPoints 15' },
    { key: 'SayTheHouseRulesWhereGuestsReadThem', title: 'Say the house rules where {guests} read them', refs: ['StudioRules'], by: '',
      words: 'Whoever reads them before they book knows what they agree to. They stand in the {listing} itself, not only in a message.\n\n@@StudioHouseRules >= 100\n@@StudioPoints 10' },
    { key: 'BeRatedNineOutOfTenOrMore', title: 'Be rated 9 out of 10 or more', refs: ['StudioRules'], by: '',
      words: 'What {guests} say of a home is what the next ones go by. {Reviews} says what they complain of most, and what was done about it.\n\n@@StudioRating >= 9\n@@StudioPoints 20' },
    { key: 'HaveAtLeastFiveReviews', title: 'Have at least 5 {reviews}', refs: ['StudioRules'], by: '',
      words: 'A home nobody has said anything of is a guess for whoever books it. Ask {guests} for {a review} as they leave.\n\n@@StudioReviews >= 5\n@@StudioPoints 5' },
  ]
};
