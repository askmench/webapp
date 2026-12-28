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
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // many listings changed at once, at their PMS (apps/3900242.editor.js)
    { handle: 'ListingEditor', name: 'Editor', cover: 'far fa-table-cells-large', under: [['ListingsTabs', 2]], bio: 'Every {listing} a line and what its {PMS} holds of it in the columns, to change many at once: descriptions, times and fees, {custom fields}, amenities and tags. A column can be changed in every {listing} shown, and a table goes into a spreadsheet and comes back. Nothing is sent before you have reviewed every change.' },
    { handle: 'EditorParts', name: 'Columns of the sheet', cover: 'far fa-table-columns', under: [['ListingsMenus', 8]], bio: 'Which columns the tab Editor of {Listings} shows, one choice at a time.' },
    { handle: 'ListingDescriptions', name: 'Descriptions', cover: 'far fa-align-left', under: [['EditorParts', 1]], bio: 'The words of {a listing}: its title, its summary, and what is said of the rooms, the neighborhood and the house rules.' },
    { handle: 'ListingTerms', name: 'Times and Fees', cover: 'far fa-clock', under: [['EditorParts', 2]], bio: 'The check-in and check-out times, how many {guests} it takes, its size, the cleaning fee, the deposit, and the shortest and the longest stay.' },
    { handle: 'CharactersInTheTitleOfAListing', name: 'Characters in the Title of {a Listing}', cover: 'far fa-hashtag', under: [['HospitalityLimits', 39, '50']], bio: 'How long the title of {a listing} may be before it stands in red in the tab Editor of {Listings}: {Airbnb} shows no more of it.' },
    { handle: 'ListingChangesAtOnce', name: '{Listing} Changes at Once', cover: 'far fa-hashtag', under: [['HospitalityLimits', 40, '5000']], bio: 'How many changes of {listings} one press may send from the tab Editor of {Listings}.' },
    { handle: 'LargestListingChangesInMB', name: 'Largest {Listing} Changes in MB', cover: 'far fa-hashtag', under: [['HospitalityLimits', 41, '4']], bio: 'How large all the changes one press sends from the tab Editor of {Listings} may be together, in MB.' },
    { handle: 'CountListingChanges', name: 'Changes of {listings} on their way to the {PMS}, or not taken by it', cover: 'far fa-right-left', under: [['NumbersThatWait', 3]], bio: 'What was changed in the tab Editor of {Listings}, or in the window of {a listing}, and is not in its {PMS} yet.' },
    // a reservation of one's own changed at its PMS, and nights taken off sale (apps/3900264.change.js)
    { handle: 'OwnChannels', name: 'Our own {channels}', cover: 'far fa-key', under: [['ReservationsMenus', 61]], bio: 'The {channels} whose {reservations} are changed from {Mench}: other nights, another home, a late check-out, the end. {A reservation} of any other {channel} is changed at its booking site, which writes over what is changed anywhere else.' },
    { handle: 'NewReservationKindsNightsOffSale', name: 'Block nights', cover: 'far fa-ban', under: [['NewReservationKinds', 4]] },
    { handle: 'ReservationChanges', name: 'What to change', cover: 'far fa-list-tree', under: [['ReservationsMenus', 16]], bio: 'What can be changed on {a reservation} of our own from {Mench}.' },
    { handle: 'ReservationChangesNights', name: 'Other nights', cover: 'far fa-calendar', under: [['ReservationChanges', 1]] },
    { handle: 'ReservationChangesHome', name: 'Another home', cover: 'far fa-house', under: [['ReservationChanges', 2]] },
    { handle: 'ReservationChangesLateCheckOut', name: 'Late check-out', cover: 'far fa-clock', under: [['ReservationChanges', 3]] },
    { handle: 'ReservationChangesEnd', name: 'Cancel it', cover: 'far fa-ban', under: [['ReservationChanges', 4]] },
    { handle: 'ReservationChangePrices', name: 'The price after a change', cover: 'far fa-list-tree', under: [['ReservationsMenus', 17]], bio: 'Which price {a reservation} has once its nights or its home are changed. The connected app works it out anew with every change.' },
    { handle: 'ReservationChangePricesAnew', name: 'What {} asks for these nights', cover: 'far fa-tag', under: [['ReservationChangePrices', 1]] },
    { handle: 'ReservationChangePricesTheSame', name: 'The fare it has now', cover: 'far fa-tag', under: [['ReservationChangePrices', 2]] },
    { handle: 'ReservationChangePricesAnother', name: 'Another fare', cover: 'far fa-tag', under: [['ReservationChangePrices', 3]] },
    { handle: 'ReservationChangeBy', name: 'Who cancels', cover: 'far fa-list-tree', under: [['ReservationsMenus', 18]], bio: 'Who ends {a reservation}, as it is told to the connected app.' },
    { handle: 'ReservationChangeByUs', name: 'We do', cover: 'far fa-user', under: [['ReservationChangeBy', 1]] },
    { handle: 'ReservationChangeByTheGuest', name: 'The {guest}', cover: 'far fa-user', under: [['ReservationChangeBy', 2]] },
    { handle: 'ReservationChangeByTheOwner', name: 'The owner', cover: 'far fa-user', under: [['ReservationChangeBy', 3]] },
    { handle: 'ReservationChangeReview', name: 'A change, before it is made', cover: 'far fa-list-tree', under: [['ReservationsMenus', 19]], bio: 'What is shown of a change to {a reservation} before it is made, line by line: as it is, and as it would be.' },
    { handle: 'ReservationChangeReviewLeaves', name: 'Leaves at', cover: 'far fa-list-check', under: [['ReservationChangeReview', 3]] },
    { handle: 'ReservationChangeReviewCharge', name: 'Charge', cover: 'far fa-list-check', under: [['ReservationChangeReview', 4]] },
    { handle: 'ReservationChangeReviewFare', name: 'Fare', cover: 'far fa-list-check', under: [['ReservationChangeReview', 5]] },
    { handle: 'ReservationChangeReviewCleaning', name: 'Cleaning', cover: 'far fa-list-check', under: [['ReservationChangeReview', 6]] },
    { handle: 'ReservationChangeReviewTaxes', name: 'Taxes', cover: 'far fa-list-check', under: [['ReservationChangeReview', 7]] },
    { handle: 'ReservationChangeReviewTotal', name: 'Total', cover: 'far fa-list-check', under: [['ReservationChangeReview', 8]] },
    { handle: 'ReservationChangeReviewReason', name: 'Reason', cover: 'far fa-list-check', under: [['ReservationChangeReview', 10]] },
    { handle: 'ReservationChangeReviewWhy', name: 'Why', cover: 'far fa-list-check', under: [['ReservationChangeReview', 11]] },
    { handle: 'ReservationChangeColumns', name: 'A change, beside what there is', cover: 'far fa-list-tree', under: [['ReservationsMenus', 20]], bio: 'The columns of a change to {a reservation} before it is made: as it is, and as it would be.' },
    { handle: 'ReservationChangeColumnsNow', name: 'Now', cover: 'far fa-list-check', under: [['ReservationChangeColumns', 1]] },
    { handle: 'ReservationChangeColumnsThen', name: 'Then', cover: 'far fa-list-check', under: [['ReservationChangeColumns', 2]] },
    { handle: 'BlockReasons', name: 'Why nights are blocked', cover: 'far fa-list-tree', under: [['MultiCalendarMenus', 2]], bio: 'What whoever blocks nights by hand can choose as the reason. The connected app keeps it with the nights.' },
    { handle: 'BlockReasonsMaintenance', name: 'Maintenance', cover: 'far fa-wrench', under: [['BlockReasons', 1]] },
    { handle: 'BlockReasonsOwner', name: 'The owner wants them', cover: 'far fa-house-user', under: [['BlockReasons', 2]] },
    { handle: 'BlockReasonsHold', name: 'Not for sale', cover: 'far fa-ban', under: [['BlockReasons', 3]] },
    { handle: 'BlockReasonsEmergency', name: 'An emergency', cover: 'far fa-triangle-exclamation', under: [['BlockReasons', 4]] },
    { handle: 'BlockReasonsOther', name: 'Something else', cover: 'far fa-circle', under: [['BlockReasons', 5]] },
    { handle: 'ReservationsChangedAnHour', name: '{Reservations} Changed an Hour', cover: 'far fa-hashtag', under: [['HospitalityLimits', 98, '30']], bio: 'How many times {a member} may change {a reservation} or block nights in one hour.' },
  ],
  /** @type {any[][]} */ links: [
    ['EditorParts', 'ListingCustomFields', 3], ['EditorParts', 'Amenities', 4], ['EditorParts', 'ListingTags', 5], ['CountListingChanges', 'ListingEditor'],
    ['OwnChannels', 'PMSChannelDirect', 1], ['OwnChannels', 'PMSChannelManual', 2],
    ['ReservationChangeReview', 'NewReservationReviewNights', 1], ['ReservationChangeReview', 'NewReservationReviewListing', 2], ['ReservationChangeReview', 'NewReservationReviewState', 9], ['ReservationChangeReview', 'NewReservationReviewThrough', 12],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // two loops from before there was an entity for it say with a reference what they said in words: that the answer is emailed and given the numbers of Stats, and what a cleaning is called
    { intent: 'MondayChainReport', was: '\n:@SuperpowerOfIdeation', now: '\n@EmailAnswer\n@stats\n:@SuperpowerOfIdeation' },
    { intent: 'SyncCheckoutCleaningTasksRelated', was: 'Task title: "{guest_name} Checkout Clean {property_nickname}"', now: '@CheckoutTaskTitle {guest_name} Checkout Clean {property_nickname}' },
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
    // a reservation of one's own is changed from its window (apps/3900264.change.js)
    { intent: 'SeeEveryBookingAndMakeOne', by: '', was: '- Your booking system decides. When it says no, you are told in its own words.', now: '- One of your own, made by hand or on your own website, you change from here too: give it other nights or another home, charge for a late check-out, or cancel it. Block nights, and open them again. You see how it stands beside how it would, the price included, before anything is changed, and each change is kept with who made it and why. One of a booking site is changed there.\n- Your booking system decides. When it says no, you are told in its own words.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    // Editor, a tab of Listings
    { intent: 'KnowWhatGuestyMeans', was: 'a field holds a date: date', now: 'a field holds a date: date\na field holds yes or no: boolean, bool, checkbox, yes/no' },
    { intent: 'KeepEveryListingInOnePlace', was: '- Channels, Licenses and Arbitrage are tabs of the same app.', now: '- Editor changes many {listings} at once, as a sheet does: their descriptions, times and fees, {custom fields}, amenities and tags. Press a cell, change a whole column, or copy the table into a spreadsheet and paste it back. You review every change before any is sent to your booking system.\n- Channels, Licenses and {Arbitrage} are tabs of the same app.' },
    { handle: 'Listings', was: 'Beside them, each in a tab: their {licenses},', now: 'Beside them, each in a tab: a sheet to change many at once, their {licenses},' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
  ]
};
