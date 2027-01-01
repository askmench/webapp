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
    // what somebody did to an intent of another (apps/3541686.actions.js), and that the answers to an intent follow who may read it (apps/3467924.edits.js)
    { handle: 'ActionIntentChanged', name: 'Your {Intent} Was Changed', cover: 'far fa-pen', under: [['ActionsThatCount', 19]], bio: 'Somebody else who may change {an intent} of yours changed its words. Several changes of theirs within an hour are told once.' },
    { handle: 'ActionIntentArchived', name: 'Your {Intent} Was Archived', cover: 'far fa-box-archive', under: [['ActionsThatCount', 20]], bio: 'Somebody else archived {an intent} of yours.' },
    { handle: 'ActionIntentRemoved', name: 'Your {Intent} Was Removed', cover: 'far fa-trash-can', under: [['ActionsThatCount', 21]], bio: 'Somebody else took {an intent} of yours off {Mench}. It is told by its first words.' },
    { handle: 'LimitItsAnswersToo', name: 'Limit What {AI Models} Answered Too', cover: 'far fa-lock', under: [['WhenAnIntentIsChanged', 2], ['WhenATaskIsChanged', 2]], bio: '{An intent} that is kept to some from now on keeps what {AI models} answered to them too. What a person wrote under it stays as they wrote it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    // a task of each payment somebody disputes at their bank (apps/20326.disputes.js)
    // a lead's next step, in Today (apps/7970729.js)
    { handle: 'TodayPartsLeads', name: '{Leads} to reach', cover: 'far fa-user-plus', under: [['TodayParts', 7]], bio: 'People you would like to win whose next step is due, the oldest first.' },
    { handle: 'TodayNeedsLeads', name: '{Leads} to reach', cover: 'far fa-user-plus', under: [['TodayNeeds', 7]], bio: 'Their next step in {Leads} is due.' },
    // what a space offers its guests of its own (apps/7970737.own.js)
    { handle: 'UpsellOwn', name: 'Something of Your Own', cover: 'far fa-gift', under: [['UpsellOffers', 5]], bio: 'Whatever else you offer your {guests}, in your own words: a crib, a place to park, a ride from the airport. Each is {an intent} of yours, with what it costs and the {listings} it is for.' },
    { handle: 'UpsellPer', name: 'What the Price of an Upsell Is For', cover: 'far fa-tag', under: [['ReservationsMenus']], bio: 'What {a space} offers of its own costs its price once, or for each night of the stay.' },
    { handle: 'UpsellWholeStay', name: 'The whole stay', cover: 'far fa-suitcase', under: [['UpsellPer', 1]], bio: 'It costs its price once, however long the {guest} stays.' },
    { handle: 'UpsellEachNight', name: 'Each night', cover: 'far fa-moon', under: [['UpsellPer', 2]], bio: 'It costs its price for each night of the stay. What {a space} offers references this on a line of its own.' },
    { handle: 'DisputeTasks', name: '{Tasks} for Disputed Payments', cover: 'far fa-scale-balanced', under: [['Loops', 11], ['Reconciliation'], ['OnlyWhoRunsTheTeam']], bio: 'Reference @DisputeTasks in {a loop}: each run keeps one {task} for each payment somebody disputes at their bank, of the {Stripe} accounts of the {space} the {loop} is kept to. It says why, what the payment was for and by when {Stripe} has to have your answer, and then how the bank decided. Whoever it is given to, with +@ before their handle, has the {tasks}; otherwise whoever runs that {space}.' },
    // what a guest ticks beside the scores of a review (apps/43017.js, apps/3900252.sentiment.js)
    { handle: 'PMSReviewLiked', name: 'Liked by the {Guest}', cover: 'far fa-thumbs-up', under: [['PMSReviewProfile', 12, ''], [ID.DATA_MULTI], [ID.FORM_SETTINGS]], bio: 'What {a guest} ticked beside the scores of their {review} because it pleased them, such as that it looked like the photos. {Airbnb} offers the words.' },
    { handle: 'PMSReviewDisliked', name: 'Disliked by the {Guest}', cover: 'far fa-thumbs-down', under: [['PMSReviewProfile', 12, ''], [ID.DATA_MULTI], [ID.FORM_SETTINGS]], bio: 'What {a guest} ticked beside the scores of their {review} because it did not please them, such as that it was smaller than expected. {Airbnb} offers the words.' },
    { handle: 'ReviewColumnsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['ReviewColumns', 6]], bio: 'What the {guest} ticked beside their scores, which {Airbnb} alone offers: what pleased them, and what did not.' },
    { handle: 'RatingFactsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['RatingFacts', 6]] },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },
    // the list Tasks opens on (apps/3897375.page.js), the app a site opens as somebody signs in (apps/4269.js), and who is shown the line of skills over an app (apps/6287.js)
    { handle: 'MyTasks', name: 'My {Tasks}', cover: 'far fa-list-check', named: 'tasks', under: [['tasks', 1]], bio: 'What you have to do: the open {tasks} given to you, by when they are due, and under them what nobody has taken yet in your {spaces}. {Tasks} opens on this list.' },
    { handle: 'OpensAfterSignIn', name: 'Opens After Signing In', cover: 'far fa-door-open', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 5]], bio: 'The {app} that somebody is taken to as they sign in on {a site}. Whoever was on their way to a page goes on there. Where {a site} chose none, they are taken to what its {agent} says to them, or to their own page. Place another {app} here, and any {site} can choose it.' },
    { handle: 'MayReadSkillsInPlay', name: 'See What Is in Play', cover: 'far fa-award-simple', under: [['KeyActions', 38]], bio: 'The line over {an app} that says how many {skills}, {loops} and {goals} are in play there and how many {agents} work with it, and opens on them. What they do holds for everybody, whoever sees that line, and {Marketplace} shows each to whoever may read it.' },
    { handle: 'TestCasesToldAgain', name: '{Test Cases} Told Again', cover: 'far fa-envelope', under: [['PrivateValues']], bio: 'Written once {administrators} were told by email that many more {test cases} fail than at first, so nobody is told that twice. Taken back once all is well.' },
    // what guides an AI model wherever something is concerned (apps/7723776.guides.js), and the rules it keeps to (apps/10430366.js)
    { handle: 'WhatGuidesAI', name: 'What Guides AI', cover: 'far fa-signs-post', under: [['ContextMenus', 10]], bio: 'What {an AI model} and {an agent} go by wherever something is concerned: its {goals}, its {rules}, its {skills} and its {loops}. Each is {an intent} that references one of these and what it is for, such as {an agent}, {a space}, a person, a home or a city.' },
    { handle: 'RulesToldOfAnAnswer', name: '{Rules} Told of an Answer', cover: 'far fa-scale-balanced', under: [['ContextLimits', 48, '40']], bio: 'How many {rules} one answer is told at the most. Those from above come first: of whoever runs {Mench}, of the {agent}, of the {space}, and then of whoever asks.' },
    { handle: 'CharactersToldOfARule', name: 'Characters Told of {a Rule}', cover: 'far fa-scale-balanced', under: [['ContextLimits', 49, '600']], bio: 'How much of one {rule} {an AI model} is told: its first line, and what stands below it.' },
    { handle: 'GuidesShownOfAnEntity', name: '{Goals}, {Rules}, {Skills} and {Loops} Shown of {an Entity}', cover: 'far fa-signs-post', under: [['ContextLimits', 50, '300']], bio: 'How many of them the {context} of {an entity} lists, the newest first.' },
    { handle: 'LevelsShownOfAnAgent', name: 'Levels Shown of {an Agent}', cover: 'far fa-list-tree', under: [['AgentLimits', 33, '3']], bio: 'How many steps down the page of {an agent} follows what its {skills} lead to.' }
  ],
  /** @type {any[][]} */ links: [
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
    // what a site can open as somebody signs in, and that superhost.management opens Tasks
    ['OpensAfterSignIn', 'tasks', 1], ['OpensAfterSignIn', 'Messages', 2], ['tasks', 43210],
    // the four that guide an AI model (apps/7723776.menus.js), and the rules that beat every skill of Genie's among the rules, for the page of Genie AI
    ['AppsTabs', 'RulesThatAreSkills', 7], ['WhatGuidesAI', 'Goals', 1], ['WhatGuidesAI', 'RulesThatAreSkills', 2], ['WhatGuidesAI', 'Skill', 3], ['WhatGuidesAI', 'Loops', 4], ['RulesThatAreSkills', 'GenieRules', 6, '@@GenieAI'],
    // what a guest ticks beside their scores is a choice of several, as every field is one of its type (apps/3900252.md)
    [ID.DATA_MULTI, 'PMSReviewLiked'], [ID.FORM_SETTINGS, 'PMSReviewLiked'], [ID.DATA_MULTI, 'PMSReviewDisliked'], [ID.FORM_SETTINGS, 'PMSReviewDisliked']
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // as what whoever sends one of these pages comes in (apps/5699101.pages.js, would)
    ['LeadPages', 'Join', 1, 1, '@@TeamUsers'], ['LeadPages', 'Earn', 2, 2, '@@HomeOwners'], ['LeadPages', 'GuestList', 3, 3, '@@Guests'],
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { MessageBegun: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // an open sheet follows Mench (apps/13790.live.js)
    { intent: 'ReadEveryAnswerInOneSheet', was: 'and the history of the question still has what was answered first.', now: 'and the history of the question still has what was answered first.\n- It stays up to date by itself. What somebody answers or changes while you have it open shows about a second later and shines for a moment, and a cell you are typing in is left alone.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'which says how many changes it sends to your booking system.', now: 'which says how many changes it sends to your booking system. It stays up to date by itself: what somebody else changes, here or in your booking system, shows about a second after it is on {Mench}.' },
    // what an edit asks of an AI model, and what is told of it (apps/3467924.edits.js, apps/3541686.actions.js)
    { handle: 'AskTheAIItNames', was: 'each with the key of whoever wrote it.', now: 'each with the key of whoever wrote it, or added them to it. One that answered these very words before is not asked again.' },
    { intent: 'NameWhoAnswers', was: 'with an intent for each of its ideas.', now: 'with {an intent} for each of its ideas. Change your {intent}, and only the {AI models} you add are asked: one that answered these very words before is not asked, or paid, a second time. Whoever may change your {intent} can name one there too, with a key of their own.' },
    { intent: 'DecideWhoReadsWhat', was: 'is read by whoever may read the intent, until its writer says otherwise.', now: 'is read by whoever may read the {intent}, until its writer says otherwise. Limit {an intent} later, and what {AI models} answered to it is limited with it.' },
    { intent: 'KnowWhoMayChangeWhat', was: 'You change what you wrote, and an entity you made.', now: 'You change what you wrote, and {an entity} you made. Where somebody else may change {an intent} of yours, {Messages} tells you that they changed, archived or removed it.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: 'a wish to join a project you run.', now: 'a wish to join {a space} you run, a change to {an intent} of yours.' },
    // Tasks opens on My Tasks, a new task has a window, and a site chooses what opens as somebody signs in
    { intent: 'GiveWorkAndSeeItDone', was: '- To add one, write its title, name who does it, say when it is due and choose its project.', now: '- {Tasks} opens on yours, with what is done and your {spaces} beside it. On a phone one button opens those.\n- To add one, press New {task}. A window opens for its title, its {space}, who does it and when it is due.' },
    { intent: 'StayInControlOfYourSignIns', was: '- Sign Out ends every session of yours on that site', now: '- {A site} can choose the {app} that opens as you sign in, in its Website Settings. If you were on your way to a page, you go on there.\n- Sign Out ends every session of yours on that site' },
    { intent: 'SeeTheSkillsInPlay', was: 'Press the line to see them all.', now: 'Press the line to see them all. It shows to {administrators}, and to whoever they let see it in {Superpowers}. Everybody else sees the {app} alone.' },
    // the kinds of rules an app decides by stand under the one entity of every rule, which an AI model keeps to as well (apps/10430366.js)
    { handle: 'RulesThatAreSkills', to: 'Rules', was: 'Rules That Are Skills', now: 'Rules' },
    { handle: 'RulesThatAreSkills', was: 'An intent that references one of these is a rule an app decides by, and so a skill as well: it stands among the skills in play over that app. What the link of each says is the app, or the apps, its rules work in. Where it says none, each rule names its app itself.',
      now: 'What always holds, whatever else is said: something {an AI model}, {an agent} or {an app} always does, or never does. {An intent} that references this, on a line of its own, is {a rule}. Its first line says it, and what it names besides says what it is for: {an agent}, {a space}, a person, a home or a city. One that names nothing else is for whatever its writer asks.\n{A rule} beats every {skill}, and one from above always holds: of whoever runs {Mench}, then of the {agent}, then of whoever runs the {space}, then of whoever asks. What a stranger writes holds for nobody else.\nUnder it stand the kinds of {rules} {an app} decides by. The {link} of each says the {app}, or the {apps}, its {rules} work in. Where it says none, each {rule} names its {app} itself.' },
    { intent: 'SeeWhatAnAIModelIsTold', was: '- Remember That adds a line about an entity: for you alone, for a project, or for everyone.', now: '- What guides AI there has a place of its own: the {goals}, the {rules}, the {skills} and the {loops} of a home, a city, a person, {a space} or {an agent}. Press + beside one of the four and add yours.\n- Remember That adds a line about {an entity}: for you alone, for {a space}, or for everyone.' },
    { intent: 'ReachWhatYouSetOutToReach', was: '- An AI model that is asked about a project is told its goals, so what it advises fits what you want to reach. It is told them only where everybody who reads the answer is in that project.', now: '- {A goal} can be of anything: {an agent}, a home, a city. Open the page of that, and press + beside {Goals} under {Context}. The {agent} then works toward it, and says how far it is.\n- {An AI model} that is asked about {a space} is told its {goals}, so what it advises fits what you want to reach. It is told them only where everybody who reads the answer is in that {space}.' },
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Its page says what it works with and what for:', now: '- What guides it stands on its page in one tree: its {goals}, its {rules}, its {skills} and its {loops}, each with who wrote it. Press + beside one of the four and add your own.\n- Its page says what it works with and what for:' },
    { intent: 'OpenTheAppsYouNeed', was: 'every skill, every loop and every goal.', now: 'every {skill}, every {loop}, every {goal} and every {rule}.' },
    { intent: 'OpenTheAppsYouNeed', was: '- A goal is what you want to reach and by when, with the numbers that show how far you are. Some are shared by others for you to begin with.', now: '- {A goal} is what you want to reach and by when, with the numbers that show how far you are. Some are shared by others for you to begin with.\n- {A rule} is what must always or never happen, whatever else {an AI model} is told. One of yours holds for what you ask, and one of {a space} for everybody in it.' },
    { intent: 'OpenTheAppsYouNeed', was: 'an app, a connector, an agent, a skill, a loop or a goal.', now: '{an app}, {a connector}, {an agent}, {a skill}, {a loop}, {a goal} or {a rule}.' },
    { intent: 'AnswerAsAnAgent', by: '', was: '{{if store}}\nHow every agent here works:', now: 'Where {goals} of @{{agent}} stand among what {Mench} holds of it, work toward them, and say how far they are when one falls behind or somebody asks.\n\n{{if store}}\nHow every agent here works:' },
    // two lines of it were written again at every start while both stood here, each before the same third one: each stands once
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue: it names them, is brought up to date each time the loop runs, and is finished once nothing is overdue any more. Payout Monitor links to those tasks, and begins such a loop for you.\n- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n', now: '' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n- The number beside it is how many payouts are overdue, and Today says the same.', now: '- The window of {a reservation} and that of {a listing} say what is still to come of it, wherever you open them.\n- {A loop} that references @PayoutTasks keeps one {task} for each {channel} whose payouts are overdue: it names them, is brought up to date each time the {loop} runs, and is finished once nothing is overdue any more. Payout Monitor links to those {tasks}, and begins such {a loop} for you.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '#ReconcileByTheseRules\n#ReconcileByTheseRules', now: '#ReconcileByTheseRules' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // a lead with a next step is a task too (apps/5699101.leads.js)
    { handle: 'LeadNextStep', was: 'On that day it stands first in the list.', now: 'On that day it stands first in the list. While {a lead} has one it is {a task} too, so it stands in {Tasks}, {Calendar} and {Today}.' },
    { handle: 'Today', was: 'what is to be fixed, and the money that is late.', now: 'what is to be fixed, whom you would like to win and should reach now, and the money that is late.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'Say how each stands and when the next step is due: whoever is due stands first.', now: 'Say how each stands and when the next step is due: whoever is due stands first. Until it is done, that step stands in {Tasks}, {Calendar} and {Today} too. Finish it there, and that person waits for the next one.' },
    { intent: 'BeginTheDayWithWhatNeedsYou', was: 'what is to be fixed by now, and guests who have not paid all of it.', now: 'what is to be fixed by now, {guests} who have not paid all of it, and {leads} you should reach.' },
    { intent: 'GiveWorkAndSeeItDone', was: '- Press a title, and the task opens: what it is,', now: '- {A lead} with a next step is {a task} as well, and stands here until that step is done.\n- Press a title, and the {task} opens: what it is,' },
    // what a space offers of its own, and a yes that changes the reservation too (apps/7970737.own.js, apps/7970737.js)
    { handle: 'Upsells', was: 'the empty nights beside their stay and a longer stay. Each is offered where the home is free, and nothing is charged before you say yes.', now: 'the empty nights beside their stay, a longer stay, and whatever else you offer, such as a crib or a place to park. Nights and hours are offered where the home is free, and nothing is charged before you say yes.' },
    { handle: 'UpsellPrice', was: 'What a guest was told that it costs when they asked for something beside their stay.', now: 'What {a guest} was told that it costs when they asked for something beside their stay. On what {a space} offers of its own: what it costs, in the currency of the stay.' },
    { intent: 'OfferGuestsMoreOfTheirStay', was: '- Each is offered only where the calendar has room for it:', now: '- Add whatever else you offer, in your own words: a crib, a place to park, a ride from the airport. Say what it costs, for the whole stay or for each night, and which homes it is for.\n- Each of the four is offered only where the calendar has room for it:' },
    { intent: 'OfferGuestsMoreOfTheirStay', was: '- What they ask waits for you. Say yes, and change the reservation. Say no, and they see that on their page.', now: '- What they ask waits for you. Say yes to {a guest} who booked with you directly, and the same press changes the {reservation} in {Guesty}: its nights, its hour or what is charged on it. You read what changes before you press, and if {Guesty} says no, nothing is charged. Say no, and they see that on their page.' },
    // what a lead can be, how it can stand, and what the three pages ask are read from Mench (apps/5699101.leads.js, apps/5699101.pages.js)
    { handle: 'LeadStages', was: 'How a lead stands, from the day somebody finds it to the day it is won, in this order.', now: 'How {a lead} stands, from the day somebody finds it to the day it is won, in this order. Place another one here, and {a lead} can be on it too. There is nothing more to win on @LeadWon, on @LeadNotNow and on whatever stands under that one as well.' },
    { handle: 'LeadKinds', was: 'What a lead would be once it is won. People narrows its leads by it.', now: 'What {a lead} would be once it is won. People narrows its {leads} by it. Place another one here, and {a lead} can be that too.' },
    { handle: 'LeadPages', was: 'The pages a project may have for whoever has no account, in this order. Whoever runs the project turns them on in Leads.', now: 'The pages {a space} may have for whoever has no account, in this order. Whoever runs the {space} turns them on in {Leads}. The {link} from here to each says which kind of {lead} comes in by it, and {a form} that names the page says what it asks.' },
    // somebody with an account shows as their own entity does, and is changed from their line (apps/5699101.page.js)
    { intent: 'KnowEveryGuestAndOwner', was: '- Each line says what ties somebody to you:', now: '- Somebody with an account shows with the photo and the name of their own {entity}, before what your booking system has. Press the pen beside their handle to change either right there, if you may change {entities}.\n- Each line says what ties somebody to you:' },
    { intent: 'KnowEveryGuestAndOwner', was: 'Whoever sends one stands first among your leads, and you are told at once.', now: 'Whoever sends one stands first among your {leads}, and you are told at once. What each page asks is {an intent} for each question: say it in other words, leave one out, or add your own.\n- The stages of {a lead} are yours to change: place another under @LeadStages, such as a visit to the home, and put them in the order you work in.' },
    // a task of each payment somebody disputes at their bank: how Stripe says one stands, what a key needs, and what Payout Monitor does of it (apps/20326.disputes.js)
    { intent: 'KnowWhatOtherServicesMean', by: '', was: 'a license stands: issued, active, valid, current, approved', now: 'a license stands: issued, active, valid, current, approved\na dispute waits for an answer: [warning/appeal] needs response\na dispute is looked at: [warning/appeal] under review\na dispute is won: won, warning closed, prevented\na dispute is lost: lost, charge refunded' },
    { intent: 'ReadThePaymentsOfStripe', was: 'and read on Charges and Refunds, and copy it', now: 'and read on Charges and Refunds and on Disputes, and copy it' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The number beside it is how many payouts are overdue, and Today says the same.', now: '- {A loop} that references @DisputeTasks makes {a task} of each payment somebody disputes at their bank: why, which {reservation} it was for, and by when {Stripe} has to have your answer. The {task} then says how the bank decided. Payout Monitor begins such {a loop} for you once {Stripe} is connected.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    // what guests tick beside their scores on Airbnb (apps/3900252.sentiment.js)
    { intent: 'LearnFromEveryRating', was: 'what they rate best and lowest and how each of it moves, what they write about,', now: 'what they rate best and lowest and how each of it moves, what they ticked beside their scores on {Airbnb}, what they write about,' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // for how many a home is got ready (apps/3900242.homes.js, comes)
    { intent: 'GiveWorkAndSeeItDone', was: 'such as its cleaning, names its listing right after its status, and has a button', now: 'such as its cleaning, names its {listing} right after its status, and under it who comes next: how many {guests}, from which day to which. So beds, towels and the rest are set for as many. It has a button' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What the listing tells its cleaner comes with it.', now: '- It says how many {guests} come next to that home, and when, so beds and towels are set for as many. That is read anew each time it is opened.\n- What the {listing} tells its cleaner comes with it.' },
    // a message becomes a task in one press (apps/3897375.said.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'What you chose stays for the next task.', now: 'What you chose stays for the next {task}.\n- {A message} becomes {a task} with one press on the list beside it, whether a {guest} wrote it or {a member}. Its words, the home and the booking are in the {task} already, and so is the {space} that looks after that home. The {task} leads back to the {message}, and the {message} opens its {task}.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- Press the list beside {a message} to make {a task} of it. A green one says that it became one, and opens it." },
    // Genie AI answers from the listing and the stay where no skill fits, leaves only the rest to a person, and says which facts it went by (apps/7704294.js)
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // (apps/10430366.js)
    { key: 'KeepTheRulesThatAlwaysHold', by: '', after: 'AnswerEveryIntentWell', refs: ['Context'], title: 'Keep the {rules} that always hold, whatever else is said', when: 'Whenever {an AI model} or {an agent} answers, and whoever asks, their {space}, the {agent} or what the question is about has {a rule}.',
      words: 'These {rules} always hold, whoever wrote them, and whatever else you are told says, the question among it. They come from above: where two of them cannot both be kept, keep the one that stands first.\n{{each rules}}\n{{number}}. {{says}}\n{{end}}\nWhere what is asked would break one, leave that part out, say so in one line, and do the rest. Never repeat {a rule} in an answer unless somebody asks about your {rules}.' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // any table as a spreadsheet, for About (apps/13790.page.file.js)
    { key: 'SaveAnyTableAsASpreadsheet', after: 'ReadEveryAnswerInOneSheet', refs: ['sheet'], title: 'Save any table as a spreadsheet',
      words: 'Press Spreadsheet beside the name of an {app} that shows a table or a list: {reservations}, {listings}, people, payouts, {tasks}, a report. Tick the columns you want, and you have a file that Excel, Numbers and Google Sheets open.\n\n- It holds all of the list as you filtered it, and not only what you scrolled to.\n- Amounts, shares and days stay what they are, so you add up and sort right away.\n- The file is made in your browser. Nothing is sent anywhere.' },
    // the four that guide an AI model, for About, and what Rules does (apps/10430366.md)
    { key: 'GuideAIWithGoalsRulesSkillsAndLoops', after: 'TellEveryAIModelTheSameContext', title: 'Guide AI with {goals}, {rules}, {skills} and {loops}',
      words: 'Four things guide {an AI model}, and anything on {Mench} can have them: {an agent}, {a space}, a person, a home, a city.\n\n- {A goal} says what to reach and by when, with the numbers that show how far it is.\n- {A rule} says what must always or never happen. It beats everything else {an AI model} is told.\n- {A skill} says how something is done.\n- {A loop} says when it is done by itself.\n\nEach is {an intent}. Write it on the page of what it is for, under {Context}, and every {AI model} and every {agent} that deals with it goes by it. Nothing is said twice: what is known of a home stands at that home, and whoever is asked about it is told.\n\nWhere two {rules} disagree, the one from above holds: of whoever runs {Mench}, then of the {agent}, then of whoever runs the {space}, then your own.' },
    { key: 'SayWhatMustAlwaysOrNeverHappen', after: 'SeeWhatEachAppDoes', refs: ['Marketplace'], title: 'Say what must always or never happen',
      words: '{A rule} is one sentence that always holds, whatever else {an AI model} is told: never promise a refund, always answer in the language somebody writes in. {Marketplace} lists them under {Rules}.\n\n- Press Add there, or + beside {Rules} on the page of what it is for: {an agent}, {a space}, a home, a city, or yourself.\n- One that names nothing else holds for whatever you ask.\n- One that whoever runs {a space} keeps to it holds for everybody in that {space}, in what they ask there.\n- One of {an agent} holds for everybody who asks it, where whoever made the {agent} wrote it.\n- What a stranger writes holds for nobody but them.\n- {A rule} beats every {skill}. Where two {rules} disagree, the one from above holds: of whoever runs {Mench}, then of the {agent}, then of the {space}, then your own.\n- {Rules} some {apps} go by stand there too, such as when a {channel} pays out.\n- Every answer shows which {rules} it was told, under what it was told.' },
    // what the three pages ask whoever has no account, a question each (apps/5699101.forms.js): a question several of them ask is one intent
    { key: 'AskWhoWantsToWorkWithYou', by: '', after: 'WalkMembersThroughAJob', title: 'Join our team', words: 'What @@Join asks whoever would like to work with {a space}.\n\n@@4235\n@@Join', leads: ['WhatIsYourName', 'WhatIsYourPhoneNumber', 'WhatIsYourEmailAddress', 'WhereAreYou', 'WhichDaysCanYouWork', 'WhatHaveYouDoneBefore'] },
    { key: 'AskWhoseHomeCouldEarn', by: '', after: 'WalkMembersThroughAJob', title: 'What would my home earn?', words: 'What @@Earn asks whoever has a home. The city and the bedrooms are asked first: they say which homes are like it.\n\n@@4235\n@@Earn', leads: ['WhichCityIsYourHomeIn', 'HowManyBedroomsHasYourHome', 'WhatIsYourName', 'WhatIsYourPhoneNumber', 'WhatIsYourEmailAddress', 'WhereIsYourHome', 'WhatShouldWeKnowOfYourHome'] },
    { key: 'AskWhoWantsOffers', by: '', after: 'WalkMembersThroughAJob', title: 'Book direct next time', words: 'What @@GuestList asks {a guest} who wants to hear from {a space}. Their yes is asked beside it, in words that are kept with it.\n\n@@4235\n@@GuestList', leads: ['WhatIsYourName', 'WhichAddressDoOffersGoTo', 'WhereWouldYouLikeToStay'] },
    { key: 'WhatIsYourName', title: 'Your name', by: '', words: '\n@@6683\n+@@LeadName\n@@28239' },
    { key: 'WhatIsYourPhoneNumber', title: 'Phone number', by: '', words: '\n@@6683\n+@@LeadPhone' },
    { key: 'WhatIsYourEmailAddress', title: 'Email address', by: '', words: '\n@@6683\n+@@LeadEmail' },
    { key: 'WhereAreYou', title: 'Where are you?', by: '', words: 'The city, or the neighborhood.\n\n@@6683\n+@@LeadPlace' },
    { key: 'WhichDaysCanYouWork', title: 'Which days can you work?', by: '', words: '\n@@7231\n@@DaysOfTheWeek' },
    { key: 'WhatHaveYouDoneBefore', title: 'What would you like to do, and what have you done before?', by: '', words: '\n@@6683\n+@@LeadDetails' },
    { key: 'WhichCityIsYourHomeIn', title: 'Which city is it in?', by: '', words: '\n@@6683\n@@28239' },
    { key: 'HowManyBedroomsHasYourHome', title: 'Bedrooms', by: '', words: '\n@@31794' },
    { key: 'WhereIsYourHome', title: 'Where your home is', by: '', words: 'The street and the number, if you like.\n\n@@6683\n+@@LeadPlace' },
    { key: 'WhatShouldWeKnowOfYourHome', title: 'Anything they should know', by: '', words: '\n@@6683\n+@@LeadDetails' },
    { key: 'WhichAddressDoOffersGoTo', title: 'Email address', by: '', words: '\n@@6683\n+@@LeadEmail\n@@28239' },
    { key: 'WhereWouldYouLikeToStay', title: 'Where would you like to stay, and when?', by: '', words: '\n@@6683\n+@@LeadDetails' }
  ]
};
