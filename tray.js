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
    // the four kinds of line of a loop (apps/3904406.lines.js), what a loop may ask of a stay before it is cleaned after, and a look that waits for a yes
    { handle: 'LoopLines', name: 'What {a Loop} Says', cover: 'far fa-list', under: [['LoopsMenus', 9]], bio: 'The four kinds of line of {a loop}. Each is an {entity} with a value, on a line of its own of the {loop}, and what it says is what {Mench} does.' },
    { handle: 'LoopLinesWhen', name: 'When', cover: 'far fa-clock', under: [['LoopLines', 1]], bio: 'When it runs: its times, on the line of {Loops}. What starts it besides stands under {Loops}, above the works it does.' },
    { handle: 'LoopLinesOnlyIf', name: 'Only if', cover: 'far fa-filter', under: [['LoopLines', 2]], bio: 'What a thing has to be before the {loop} works on it. Reference a measure in the {loop} with what it is compared with: = 0, or >= 2. Where the {loop} says nothing, what stands on the {link} that places the measure under the work holds.' },
    { handle: 'LoopLinesDo', name: 'Do', cover: 'far fa-play', under: [['LoopLines', 3]], bio: 'The works {a loop} can do by itself. Reference one in the {loop}. One that is taken off this list is done by no {loop} any more.' },
    { handle: 'LoopLinesAskFirst', name: 'Ask first', cover: 'far fa-hand', under: [['LoopLines', 4]], bio: 'Whether the {loop} asks you before it does its work. Reference what stands here in the {loop}: at its times it looks and says what it would do, and does it once you say yes.' },
    { handle: 'LoopYesOrNo', name: 'What {a Loop} Asks of a Yes or No', cover: 'far fa-circle-half-stroke', under: [['LoopsMenus', 10]], bio: 'What {a loop} can ask of a measure that is yes or no.' },
    { handle: 'LoopYesOrNoEitherWay', name: 'Either way', cover: 'far fa-asterisk', under: [['LoopYesOrNo', 3]], bio: 'Whether it is so or not: >= 0 on the line of the {loop}.' },
    { handle: 'LoopViewsWaits', name: 'Waits for your yes', cover: 'far fa-hand', under: [['LoopViewKinds', 6]], bio: '{A loop} that asks first has looked, and says what it would do. Say yes on its page, and it does it.' },
    { handle: 'SameGuestGoesOn', name: 'Same Guest Goes On', cover: 'far fa-arrow-right', under: [['CheckoutCleaningSync', 2, '= 0']], bio: 'Whether the same {guest} checks in again at the same home on the day they check out: 1 is yes, 0 is no. {A loop} that keeps the cleanings makes none where this is not as its line says.' },
    { handle: 'NightsOfAStay', name: 'Nights of a Stay', cover: 'far fa-moon', under: [['CheckoutCleaningSync', 3]], bio: 'How many nights {a guest} stays. With >= 2 after it, {a loop} that keeps the cleanings makes none after a single night.' },
    { handle: 'CheckoutStatesLeftOut', name: 'None wanted', cover: 'far fa-broom', under: [['CheckoutStates', 7]], bio: 'No {task}: your {loop} wants no cleaning after a stay like this one' },
    // an answer of Genie AI's that no skill gave (apps/7704294.js)
    { handle: 'GenieAnsweredFromFacts', name: 'From the {Listing} and the Stay', cover: 'far fa-house-circle-check', under: [['WhatLinksSay', 17]], bio: 'No {skill} answers what {a guest} asked, and what is known of the {listing} and the stay does: {Genie} wrote the answer from that alone.' },
    // three more fields of a listing that Guesty keeps for its guests, and who may be told each (portfolio.js, genieTold)
    { handle: 'PMSHostName', name: 'Host Name', cover: 'far fa-user-tie', under: [['PMSListingProfile', 77], ['DynamicInputField'], [ID.DATA_TEXT], ['PrivateValues'], ['GenieMayTellAnyoneWhoAsks', 23]], bio: 'Who {guests} of {a listing} are told is their host.' },
    { handle: 'PMSHouseManual', name: 'House Manual', cover: 'far fa-book', under: [['PMSListingProfile', 78], ['DynamicInputField'], [ID.DATA_TEXT], ['PrivateValues'], ['GenieMayTellTheSameNearTheirStay', 3]], bio: 'How to live in {a listing} during a stay: the heat, the TV, the laundry, and whatever else {a guest} is told once they are there.' },
    { handle: 'PMSTrashCollectedOn', name: 'Trash Collected On', cover: 'far fa-trash-can', under: [['PMSListingProfile', 79], ['DynamicInputField'], [ID.DATA_TEXT], ['PrivateValues'], ['GenieMayTellAGuestWithAConfirmedBooking', 19]], bio: 'The day the trash of {a listing} is collected.' },
    // the booking sites whose guests owe the host nothing (bookings.js, paidThere)
    { handle: 'PaidWhereBooked', name: 'Paid Where It Was Booked', cover: 'far fa-credit-card', under: [['PMSImporter', 58]], bio: 'The booking sites that take {a guest}\'s money themselves. {Genie} tells a {guest} who booked on one that the stay is paid there, and nothing of what the {PMS} calls unpaid: that is between the site and the host.' },
    // what Genie AI missed, and whether its answers were good (apps/7704294.js: missed, record, askToSend)
    { handle: 'JobGenieCatchUp', name: 'Read What {Genie} Missed', cover: 'far fa-message-exclamation', under: [['BackgroundJobs', 28]], bio: 'The work of the {loop} #ReadEveryGuestMessageThatWasMissed.' },
    { handle: 'HoursGenieLooksBack', name: 'Hours {Genie} Looks Back', cover: 'far fa-hashtag', under: [['HospitalityLimits', 110, '24']], bio: 'How old {a message} of {a guest} may be that nobody read as it came, and that {Genie} still reads.' },
    { handle: 'GoodDraftsBeforeGenieAsks', name: 'Good Answers before {Genie} Asks', cover: 'far fa-hashtag', under: [['HospitalityLimits', 111, '20']], bio: 'How many answers of {Genie} have to be good, sent as it wrote them or said to be good, until whoever runs {a space} is asked whether it may send by itself.' },
    { handle: 'DaysGenieDraftsCount', name: 'Days an Answer of {Genie} Counts', cover: 'far fa-hashtag', under: [['HospitalityLimits', 112, '30']], bio: 'For how many days an answer of {Genie} counts as good or not.' },
    { handle: 'GenieAnswerChanged', name: 'Changed, Then Sent', cover: 'far fa-pen', under: [['WhatLinksSay', 13]], bio: 'What {Genie} wrote for {a guest} was changed by a person, and then sent.' },
    { handle: 'GenieDraftWasGood', name: 'As Good as Ours', cover: 'far fa-thumbs-up', under: [['WhatLinksSay', 18]], bio: 'Somebody answered {a guest} in words of their own, and says that what {Genie} had written was as good.' },
    { handle: 'GenieDraftWasNotGood', name: 'Not Good', cover: 'far fa-thumbs-down', under: [['WhatLinksSay', 19]], bio: 'Somebody answered {a guest} in words of their own, and says that what {Genie} had written was not good.' },
    { handle: 'GenieAsksToSend', name: '{Genie} Asks to Send by Itself', cover: 'far fa-circle-question', under: [['WhatLinksSay', 20]], bio: 'Enough answers of {Genie} were good in {a space}, and {a task} asks whoever runs it whether it may send by itself from now on. Asked once.' },
  ],
  /** @type {any[][]} */ links: [
    ['LoopLinesDo', 'CheckoutCleaningSync', 1], ['LoopLinesDo', 'Unassigned', 2], ['LoopLinesDo', 'LiveRatings', 3], ['LoopLinesDo', 'PaceReading', 4], ['LoopLinesDo', 'PayrollNextPeriod', 5], ['LoopLinesDo', 'NewModels', 6], ['LoopLinesDo', 'NewEmojis', 7], ['LoopLinesDo', 'CodeCheck', 8],
    ['LoopLinesAskFirst', 'WaitForAYes', 1], ['LoopYesOrNo', 'YesOrNoYes', 1], ['LoopYesOrNo', 'YesOrNoNo', 2],
    ['PaidWhereBooked', 'Airbnb', 1], ['PaidWhereBooked', 'ChannelHopper', 2],
    ['GenieMayTellAnyoneWhoAsks', 'PMSGuestsIncluded', 8], ['GenieMayTellAnyoneWhoAsks', 'PMSExtraPersonFee', 8],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'CheckoutCleaningSync', was: 'Mench reads the reservations checking out in the next 14 days at every listing', now: '{Mench} reads the {reservations} checking out in the next days (@DaysAheadForCleanings says how many) at every {listing}' },
    { handle: 'CheckoutCleaningSync', was: "from 11:00 (or the guest's later checkout) to 16:00,", now: "from @HourACleaningStarts (or the {guest}'s later checkout) to @HourACleaningIsDue," },
    { handle: 'CheckoutCleaningSync', was: 'A cancelled or extended stay cancels its task, and a moved or late checkout moves it; the people it is given to are told why.', now: 'A cancelled stay cancels its {task}, and so does one that is not what the {loop} asks for (what stands under this, such as @SameGuestGoesOn). A moved or late checkout moves it. The people it is given to are told why. {A loop} may say other numbers and conditions, each on a line of its own.' },
    { handle: 'WaitForAYes', was: 'What waits for you stands in Messages, under At Work.', now: 'What waits for you stands in {Messages}, under At Work.\nOn a line of {a loop}: at its times it only looks and says what it would do, and does it once you say yes on its page.' },
    { handle: 'Loops', was: 'A loop is in place from the moment it is written:', now: 'What it does stands on its page in four rows: when, only if, do, ask first (@LoopLines). {A loop} is in place from the moment it is written:' },
    { intent: 'HaveWorkRepeatItself', was: '- Some loops do not wait for a time.', now: '- Its page says in four rows what it does: when, only if, do, ask first. Change them there, and the words of the {loop} change with them. The {loop} that keeps the cleanings takes how many days ahead it looks, when a cleaning starts and is due, and after which stays it wants none.\n- One that asks first only looks at its times, and says what it would do. It does it once you say yes.\n- Some {loops} do not wait for a time.' },
    // the left menu of the site that is called Records now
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
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on {Mench} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    // Genie AI answers from the listing and the stay where no skill fits, and leaves only the rest to a person (apps/7704294.js)
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: 'If none answers it, there is no skill.', now: 'If none answers it, there is no {skill}, and step 4 says what to do.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '4. Say how sure you are, from 0 to 100, that this skill answers what the guest asked and that your reply says nothing beyond the skill and the facts.', now: '4. If no {skill} answers it, see whether what is known about the property and the stay does. Where it does, write the {reply} from that alone, by the same rules: in the language the {guest} writes in, short and warm, and nothing that does not stand there. Where it answers a part of what they ask, write that part, say in one short line that somebody comes back to them on the rest, and name the rest in "person". Where it answers none of it, the {reply} is empty, and "person" says what is asked: never write one that only puts them off. A refund, an exception, a change of the stay, or a price that does not stand there is always left to a person.\n5. Say how sure you are, from 0 to 100, that this {skill}, or what is known where there is none, answers what the {guest} asked, and that your {reply} says nothing beyond it.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '"reply" is the message to send, empty when there is no skill.', now: '"reply" is the {message} to send, empty when neither {a skill} nor what is known answers the {guest}.' },
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
    { handle: 'GenieWaitsForAPerson', was: 'and waits for somebody to say what is answered.', now: 'and waits for somebody to say what is answered. On its answer it says what is left for a person.' },
    { intent: 'KnowWhichFieldOfGuestyIsWhich', by: '', was: 'publicDescription.interactionWithGuests', now: 'publicDescription.interactionWithGuests\n{a listing} has @PMSHostName: hostName\n{a listing} has @PMSHouseManual: houseManual\n{a listing} has @PMSTrashCollectedOn: trashCollectedOn' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: 'Each answer says what the guest wants, which skill it stands on and how sure it is.', now: 'Each answer says what the {guest} wants, which {skill} it stands on and how sure it is.\n- Where no {skill} fits, it answers from what is known of the {listing} and the stay, and names what is left for a person.' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: '- Answers wait for you: change one, send it, or set it aside.', now: '- Answers wait for you: change one, send it, or set it aside.\n- {A message} that nobody read as it came is found within ten minutes, and read. A text to a number of yours is read too, where no assistant answers it and its writer is known from {a reservation}.\n- Where one of you answered in other words, say whether its answer was as good. Once twenty were good, whoever runs the {space} is asked whether it may send by itself.' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: 'as it stands on the listing, or else on the whole project.', now: 'as it stands on the {listing}, or else on the whole {space}. Set both in the tab that lists what {guests} want.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'ReadEveryGuestMessageThatWasMissed', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Read every {guest} {message} that was missed', words: '{A message} of {a guest} is read by {Genie} as it comes. One that came while the server was being updated, while its {connection} was down, or before reading was turned on was read by nobody. The server looks for those, as far back as @@HoursGenieLooksBack says, and has them read with the key of the {member} who turned reading on. Nothing is sent by that.\n\nIt also counts how many answers of {Genie} were good. Once there are as many as @@GoodDraftsBeforeGenieAsks says, whoever runs the {space} is asked, once, whether it may send by itself.\n\n@@Loops 600\n@@JobGenieCatchUp' },
  ]
};
