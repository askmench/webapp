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
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    // an answer of Genie AI's that no skill gave, and what it never does (apps/7704294.js, apps/7704294.rules.js)
    { handle: 'GenieAnsweredFromFacts', name: 'From the {Listing} and the Stay', cover: 'far fa-house-circle-check', under: [['WhatLinksSay', 17]], bio: 'No {skill} answers what {a guest} asked, and what is known of the {listing} and the stay does: {Genie} wrote the answer from that alone.' },
    { handle: 'GenieRules', name: 'Rules That Beat Every {Skill}', cover: 'far fa-shield-check', named: 'Skill', under: [['GenieAIMenus', 8]], bio: '{An intent} that references this, on a line of its own, is something {Genie} never does, whatever {a skill} or a fact says: its first line is the rule. What {a guest} asks that comes under one waits for a person. {An administrator}\'s hold everywhere, and one that is kept to {a space} holds there.' },
    // what a guest ticks beside the scores of a review (apps/43017.js, apps/3900252.sentiment.js)
    { handle: 'PMSReviewLiked', name: 'Liked by the {Guest}', cover: 'far fa-thumbs-up', under: [['PMSReviewProfile', 12, ''], ['DataMultiChoice'], ['FormSettings']], bio: 'What {a guest} ticked beside the scores of their {review} because it pleased them, such as that it looked like the photos. {Airbnb} offers the words.' },
    { handle: 'PMSReviewDisliked', name: 'Disliked by the {Guest}', cover: 'far fa-thumbs-down', under: [['PMSReviewProfile', 12, ''], ['DataMultiChoice'], ['FormSettings']], bio: 'What {a guest} ticked beside the scores of their {review} because it did not please them, such as that it was smaller than expected. {Airbnb} offers the words.' },
    { handle: 'ReviewColumnsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['ReviewColumns', 6]], bio: 'What the {guest} ticked beside their scores, which {Airbnb} alone offers: what pleased them, and what did not.' },
    { handle: 'RatingFactsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['RatingFacts', 6]] },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },
    // the list Tasks opens on (apps/3897375.page.js), the app a site opens as somebody signs in (apps/4269.js), and who is shown the line of skills over an app (apps/6287.js)
    { handle: 'MyTasks', name: 'My {Tasks}', cover: 'far fa-list-check', named: 'tasks', under: [['tasks', 1]], bio: 'What you have to do: the open {tasks} given to you, by when they are due, and under them what nobody has taken yet in your {spaces}. {Tasks} opens on this list.' },
    { handle: 'OpensAfterSignIn', name: 'Opens After Signing In', cover: 'far fa-door-open', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 5]], bio: 'The {app} that somebody is taken to as they sign in on {a site}. Whoever was on their way to a page goes on there. Where {a site} chose none, they are taken to what its {agent} says to them, or to their own page. Place another {app} here, and any {site} can choose it.' },
    { handle: 'MayReadSkillsInPlay', name: 'See What Is in Play', cover: 'far fa-award-simple', under: [['KeyActions', 38]], bio: 'The line over {an app} that says how many {skills}, {loops} and {goals} are in play there and how many {agents} work with it, and opens on them. What they do holds for everybody, whoever sees that line, and {Marketplace} shows each to whoever may read it.' },
    { handle: 'TestCasesToldAgain', name: '{Test Cases} Told Again', cover: 'far fa-envelope', under: [['PrivateValues']], bio: 'Written once {administrators} were told by email that many more {test cases} fail than at first, so nobody is told that twice. Taken back once all is well.' }
  ],
  /** @type {any[][]} */ links: [
    // a loop or an intent of an agent that names nothing of what it works with (apps/3904955.js)
    ['TestChain', 'TestWhatWorksIsTied', 14],
    // what a site can open as somebody signs in, and that superhost.management opens Tasks
    ['OpensAfterSignIn', 'tasks', 1], ['OpensAfterSignIn', 'Messages', 2], ['tasks', 43210],
    // what is known of whom an agent found is as private as who they are (apps/5699101.who.js)
    ['PrivateValues', 'LeadPlace'], ['PrivateValues', 'LeadLink'], ['PrivateValues', 'LeadNextStep'], ['PrivateValues', 'LeadDetails']
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { MessageBegun: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // what the tests refuse beside what stands outside Mench (onlymench.test.js)
    { intent: 'KeepEverythingInTheMenchTables', by: '', was: 'which fails where the code keeps anything more.', now: 'which fails where the code keeps anything more. It fails too where a list of words is typed in the code, and where two facts are packed into one {link}.' },
    // the filters of every page are in its address now (page/narrow.js)
    { intent: 'WriteAnAddressByItsApp', by: '', was: 'Never put one together by hand, type one, or write `%40`', now: 'What is looked for and chosen on the page stands in the address too: https://mench.com/KeepASearchInTheAddress.\nNever put one together by hand, type one, or write `%40`' },
    // Tasks opens on My Tasks, a new task has a window, and a site chooses what opens as somebody signs in
    { intent: 'GiveWorkAndSeeItDone', was: '- To add one, write its title, name who does it, say when it is due and choose its project.', now: '- {Tasks} opens on yours, with what is done and your {spaces} beside it. On a phone one button opens those.\n- To add one, press New {task}. A window opens for its title, its {space}, who does it and when it is due.' },
    { intent: 'StayInControlOfYourSignIns', was: '- Sign Out ends every session of yours on that site', now: '- {A site} can choose the {app} that opens as you sign in, in its Website Settings. If you were on your way to a page, you go on there.\n- Sign Out ends every session of yours on that site' },
    { intent: 'SeeTheSkillsInPlay', was: 'Press the line to see them all.', now: 'Press the line to see them all. It shows to {administrators}, and to whoever they let see it in {Superpowers}. Everybody else sees the {app} alone.' },
    // two lines of it were written again at every start while both stood here, each before the same third one: each stands once
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue: it names them, is brought up to date each time the loop runs, and is finished once nothing is overdue any more. Payout Monitor links to those tasks, and begins such a loop for you.\n- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n', now: '' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n- The number beside it is how many payouts are overdue, and Today says the same.', now: '- The window of {a reservation} and that of {a listing} say what is still to come of it, wherever you open them.\n- {A loop} that references @PayoutTasks keeps one {task} for each {channel} whose payouts are overdue: it names them, is brought up to date each time the {loop} runs, and is finished once nothing is overdue any more. Payout Monitor links to those {tasks}, and begins such {a loop} for you.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '#ReconcileByTheseRules\n#ReconcileByTheseRules', now: '#ReconcileByTheseRules' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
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
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: 'If none answers it, there is no skill.', now: 'If none answers it, there is no {skill}, and step 4 says what to do.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '4. Say how sure you are, from 0 to 100, that this skill answers what the guest asked and that your reply says nothing beyond the skill and the facts.', now: '4. If no {skill} answers it, see whether what is known about the property and the stay does. Where it does, write the {reply} from that alone, by the same rules: in the language the {guest} writes in, short and warm, and nothing that does not stand there. Where it answers a part of what they ask, write that part, say in one short line that somebody comes back to them on the rest, and name the rest in "person". Where it answers none of it, the {reply} is empty, and "person" says what is asked: never write one that only puts them off. A refund, an exception, a change of the stay, or a price that does not stand there is always left to a person.\n5. Say how sure you are, from 0 to 100, that this {skill}, or what is known where there is none, answers what the {guest} asked, and that your {reply} says nothing beyond it.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '"reply" is the message to send, empty when there is no skill.', now: '"reply" is the {message} to send, empty when neither {a skill} nor what is known answers the {guest}.' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: '"reply": "", "person": ""}', now: '"reply": "", "person": "", "facts": []}' },
    { intent: 'AnswerAGuestFromOneSkill', by: '', was: 'and is empty when nothing is left for one.', now: 'and is empty when nothing is left for one. "facts" names each fact of what is known that your {reply} goes by, as it is written before its colon, and is empty where it goes by none.' },
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
    { handle: 'GenieWaitsForAPerson', was: 'and waits for somebody to say what is answered.', now: 'and waits for somebody to say what is answered. On its answer it says what is left for a person.' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: 'Each answer says what the guest wants, which skill it stands on and how sure it is.', now: 'Each answer says what the {guest} wants, which {skill} and which facts it goes by, and how sure it is. Open a fact, and every answer that went by it stands there.\n- Where no {skill} fits, it answers from what is known of the {listing} and the stay, and names what is left for a person.\n- A few rules beat every {skill}, such as never promising a refund. What comes under one always waits for a person.' },
    // whom a lead is about is an entity of their own (apps/5699101.who.js)
    { handle: 'Leads', was: 'and its lines say where, on which page they were found and when the next step is due.', now: 'and its lines say where, on which page they were found and when the next step is due. It stands here for whom it is about, a person or a company, each {an entity} of its own.' },
    { handle: 'LeadsFound', was: 'Whom an answer of an AI model found, until whoever asked brings them in or leaves them out. A private value, for that member alone.', now: 'Whom an answer of {an AI model} found. It stands here for each of them, {an entity} of their own, until whoever asked brings them in or leaves them out. Nobody else is told.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'Say how each stands and when the next step is due: whoever is due stands first.', now: 'Say how each stands and when the next step is due: whoever is due stands first. Whom you won stands in the tab of what they became, with all that is known of them.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what narrows a page, in its address and in a red box where nothing fits (page/narrow.js, docs/site.md)
    { key: 'KeepASearchInTheAddress', by: '', after: 'DoEachThingTheWayItIsDoneHere', refs: ['Skill', 'MENCH', 'Interface'], title: 'Keep a search and its filters in the address, and say in red when nothing fits', when: 'Whenever a page has a search box or a filter, or a list on it can come out empty.',
      words: 'What somebody types or chooses on a page goes into its address, so the page opens on the same when it is loaded again, and for whoever is sent the link. One shared part does it, `page/narrow.js`. Say once, as the code of the app comes, what narrows its page:\n\n`narrows(\'listings\', { in: state, redraw: drawAgain, keys: { q: {}, tag: { says: v => … }, genie: { base: \'on\', says: v => … }, sort: { wide: null } } })`\n\n- `q` is what is typed. It stands after the # of the address, which no browser sends to a server: never put typed words after the ?.\n- `base` is what the page begins with. The address leaves it out.\n- `says` is the filter in words, as the red box names it: "Genie status: On".\n- `wide: null` is for what hides nothing, such as an order.\n- The head of the file says the rest: a value that is no single word, one the app keeps in its address already, one that is not always in play.\n\nWhere the list comes out empty, write `nothingFits() || empty(…)`. It gives a red box that says which words and which filters hide everything, each with a press that takes it off, and it gives nothing where nothing is narrowed. A page that keeps its filters in its own way calls `fitBox()`.\n\nA search box in a window that closes needs none of this. `page/narrow.test.js` lists those, and fails for any other page with a search box that says nothing.' },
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
