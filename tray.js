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
     waits     what the code looks for and is not to be written yet: { its handle: what it waits for }. Mench Tests does not miss it, and nobody else can take the handle (born.js, kept)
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
    // how the left menu did on an iPhone last night is a case of its own (tools/iphone.js)
    { handle: 'TestMenuOnAnIPhone', name: 'The {left menu} works on an iPhone', cover: 'far fa-mobile-screen', under: [['TestOutside', 20]], bio: 'Every night the {left menu} is pressed through in Safari on an iPhone, as Apple draws it on a computer: the bar at the foot, the whole menu pulled up from it, and the window that changes it. What did not work stands here. A night on which that iPhone does not start says nothing, and fails once there were as many of them as @DaysWithoutAnIPhone says.' },
    // Day Plan (apps/11663436.page.js): what somebody has already goes to another only where that saves enough
    { handle: 'MinutesSavedBeforeAHomeMoves', name: 'Minutes Saved Before a Home Moves', cover: 'far fa-right-left', under: [['HospitalityLimits', 184, '25']], bio: 'About how many minutes it has to save before Day Plan gives a home that somebody has already to another person, where it is asked to move those as well.' },
    // what a channel asks of a home, and what to press for it (apps/5709957.how.js)
    { handle: 'HowAHomeGetsThere', name: 'How a Home Gets There', cover: 'far fa-signs-post', bio: '{An intent} that references this and {a channel} says how a home gets on that {channel}: what it asks for, and what to press. {Channels} leads to it from what is missing there, or not live.' },
    // who has how much to do: an app that is being built (its files are named by the number it gets here)
    { handle: 'Workload', name: 'Workload', cover: 'far fa-bars-progress', bio: 'Who has how much to do. One line for each person says what is late, what is open and what is planned on each day of the week, and which days they are off. A cleaning that is due on a day off goes to the next person.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    { handle: 'DamageClaims', name: 'Damage Claims', cover: 'far fa-hand-holding-dollar', under: [['WorkThatFollowsAStay', 3], ['WhenAReservationChanges', 4]], bio: 'What {a guest} broke is claimed from them while the site they booked on still takes it. A report says that one did by an answer that references this, and the {task} that claims it says which {guest}, until when, and what to send.' },
    { handle: 'DaysToClaimDamage', name: 'Days to Claim Damage', cover: 'far fa-hand-holding-dollar', under: [['HospitalityLimits', 86, '10']], bio: 'How many days after {a guest} left a claim of what they broke is due. {Airbnb}, {Booking.com} and {Vrbo} take one for 14 days, and the {guest} is asked first, so it is due sooner.' },
    // what follows a stay besides the cleaning of its checkout (apps/7691979.follows.js)
    { handle: 'WorkThatFollowsAStay', name: 'Work That Follows a Stay', cover: 'far fa-list-check', under: [['TaskMapperMenus']], bio: 'What is to be done around a stay besides the cleaning of its checkout. {A loop} that references one of these keeps its {tasks} in step with the {reservations}: it makes them, moves them and cancels them, and asks no {AI model}. Each {task} references it too, which is how it is known.' },
    { handle: 'InspectionTasks', name: 'Inspections', cover: 'far fa-clipboard-check', under: [['WorkThatFollowsAStay', 1], ['WhenAReservationChanges', 2]], bio: 'Somebody looks at each home once it was cleaned, before the next {guest} is in. Who goes, and with which checklist, a {listing} says in its fields Inspection Task Group and Inspection Task Template, and otherwise the {loop}.' },
    { handle: 'LongStayCleanings', name: 'Cleanings During Long Stays', cover: 'far fa-broom', under: [['WorkThatFollowsAStay', 2], ['WhenAReservationChanges', 3]], bio: 'A home is cleaned while its {guest} stays on, every two weeks or as often as the {loop} says, and not in the last week. It goes to whoever cleans after the checkout.' },
    { handle: 'HourAnInspectionStarts', name: 'Hour an Inspection Starts', cover: 'far fa-clipboard-check', under: [['HospitalityLimits', 82, '13']], bio: 'When somebody may look at a home after its cleaning, as an hour of the day: 13 is 13:00. Where the {guest} leaves later than a cleaning starts, it is an hour after they left.' },
    { handle: 'DaysAnInspectionMayWait', name: 'Days an Inspection May Wait', cover: 'far fa-clipboard-check', under: [['HospitalityLimits', 83, '1']], bio: 'How many days after a checkout its inspection is due, where no {guest} comes before. Where one does, it is due when they check in.' },
    { handle: 'NightsBetweenCleaningsOfAStay', name: 'Nights Between Cleanings of a Stay', cover: 'far fa-broom', under: [['HospitalityLimits', 84, '14']], bio: 'How often a home is cleaned while its {guest} stays on, where the {loop} does not say another number.' },
    { handle: 'NightsWithNoCleaningBeforeCheckout', name: 'Nights With No Cleaning Before Checkout', cover: 'far fa-broom', under: [['HospitalityLimits', 85, '7']], bio: 'How long before a {guest} leaves their home is cleaned no more while they stay. The cleaning after they left comes soon enough.' },
    // what a guest wrote in an app of somebody else's, answered by Genie AI through the API (apps/7704294.js, guest)
    // an AI model of whoever allows it builds new apps for members who have connected none (apps/3895805.js, apps/3900164.builds.js)
    { handle: 'BuildAppsForOthers', name: 'Build New {Apps} for Others', cover: 'far fa-hand-holding-heart', under: [['AIFeatures', 4, '90']], bio: 'Somebody who has connected no {AI model} connects {an app} nobody had connected before. Yours finds out how it is asked, on your key, for a few dollars at the most. What they typed is never shown to it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },

    // where a program reads a rule of the law (apps/9347229.check.js)
    { handle: 'LawPageForPrograms', name: 'Official Text for Programs', cover: 'far fa-file-lines', under: [['LawFields', 15]], bio: 'An address at which a program reads the official text {a rule} stands on: one for each of its sections where each has a page of its own, or the text behind a page that builds itself in the browser. People open the official text itself.' },
    { handle: 'LinesOfAPartOfYourDay', name: 'Lines of a Part of Your Day', cover: 'far fa-list', under: [['LoopLimits', 43, '5']], bio: 'How many lines each part of the email of your day shows, before it leads to all of them.' },
    // what is tied to an entity, each a list of its page (apps/31916.js, apps/3904406.ties.js)
    { handle: 'SkillsThatWorkOnIt', name: '{Skills} That Work on It', cover: 'far fa-cube', under: [['EntityMenuChoices', 11], [ID.ENTITY_MENU, 10]], bio: 'The {skills} of apps that work on this kind of thing.' },
    { handle: 'WhatIsAboutIt', name: 'What Is About It', cover: 'far fa-tag', under: [['EntityMenuChoices', 12], [ID.ENTITY_MENU, 11]], bio: 'The answers of {AI models}, the questions of forms and the {tasks} that are about this, where a link says so.' },
    { handle: 'TasksItIsBehind', name: '{Tasks} It Is Behind', cover: 'far fa-list-check', under: [['EntityMenuChoices', 13], [ID.ENTITY_MENU, 12]], bio: 'The {tasks} that came of this, such as of a stay.' },
    { handle: 'DaysOfMessagesReadAgain', name: 'Days of {Messages} Read Again', cover: 'far fa-hashtag', under: [['LoopLimits', 52, '45']], bio: 'How many days of {messages} {a loop} that looks for templates reads again, once it went through all there are: what stood alone then may have become one of many.' },
    // what others propose, for an intent or for an agent (apps/7775451.offers.js), and who makes an agent together (apps/7694826.makers.js)
    { handle: 'ProposedChange', name: 'Proposed Change', cover: 'far fa-feather', under: [[ID.DATA_TEXT], ['ContextEnds', 35, '1 any']], bio: 'What {an intent} references that proposes something, with why behind it: other words for the {intent} it answers, or one thing more that is to guide {an agent}. Whoever may change that says yes or no to it.' },
    { handle: 'ProposeAChange', name: 'Propose a Change', cover: 'far fa-feather', under: [[ID.INTENT_DROPDOWN, 15]], bio: 'On {an intent} somebody else wrote: write how it should read, and why. Whoever may change it says yes or no, and every version stays.' },
    { handle: 'ProposalsOfAMemberAtOnce', name: 'Proposals of {a Member} at Once', cover: 'far fa-feather', under: [['IntentLimits', 80, '5']], bio: 'How many proposals of one {member} may wait at the same {intent} or {agent}.' },
    { handle: 'ProposalsRead', name: 'Proposals Read', cover: 'far fa-feather', under: [['IntentLimits', 81, '2000']], bio: 'How many proposals are looked through for those that wait, the newest first.' },
    { handle: 'CharactersInWhyAChangeIsProposed', name: 'Characters in Why a Change Is Proposed', cover: 'far fa-align-left', under: [['IntentLimits', 82, '240']], bio: 'How long the line may be that says why something is proposed.' },
    { handle: 'MakersOfAnAgent', name: 'Makers of {an Agent}', cover: 'far fa-user-gear', under: [['AgentLimits', 39, '20']], bio: 'How many people can make {an agent} together.' },
    // a skill as the file other AI agents read (apps/7704290.files.js)
    { handle: 'TakeASkillOut', name: 'Take It Elsewhere', cover: 'far fa-download', under: [[ID.INTENT_DROPDOWN, 16]], bio: 'On {a skill} or {a rule}: as the file SKILL.md, which Claude, {ChatGPT} and other {AI agents} read. Its folder to keep, its words to copy, and an address for a program.' },
    { handle: 'PartsOfASkillBroughtIn', name: 'Parts of {a Skill} Brought In', cover: 'far fa-file-lines', under: [['KnowledgeLimits', 60, '12']], bio: 'How many further texts of {a skill} that is brought in from elsewhere are kept, each as {an intent} it leads to.' },
    { handle: 'SkillsBroughtInAnHour', name: '{Skills} Brought In an Hour', cover: 'far fa-file-import', under: [['KnowledgeLimits', 61, '30']], bio: 'How many {skills} one {member} has read from an address in an hour.' },
    { handle: 'CharactersOfASkillInOneFile', name: 'Characters of {a Skill} in One File', cover: 'far fa-align-left', under: [['KnowledgeLimits', 62, '16000']], bio: 'How long {a skill} that is taken elsewhere may be before each of its parts is a file of its own.' },
    // Link Map, and a question with every view on it: both come with the next update, whose files are named by their numbers
    { handle: 'LinkMap', name: 'Link Map', cover: 'far fa-circle-nodes', bio: 'Who and what stands around any {entity} or {intent}, and why each does. Press one, and it stands in the middle.' },
    { handle: 'EverySide', name: 'Every Side', cover: 'far fa-scale-balanced', bio: 'For a question that people see differently. An {intent} that references @EverySide shows the views on it side by side, each with who holds it and why, and anybody who may read it can add a view and say which they hold.' },
    // goals for everyone (apps/9884069.joined.js)
    { handle: 'DaysOfAGoalForEveryone', name: 'Days of {a Goal} for Everyone', cover: 'far fa-calendar-days', under: [['IntentLimits', 84, '90']], bio: 'In how many days {a goal} for everyone is due for whoever joins it. They can change that day.' },
    { handle: 'SkillsNamedOfAGoal', name: '{Skills} Named of {a Goal} for Everyone', cover: 'far fa-award', under: [['IntentLimits', 85, '3']], bio: 'How many {skills} are named as what moved {a goal} for everyone most.' },
    { handle: 'GoalsCountedOfAPattern', name: '{Goals} Counted of One for Everyone', cover: 'far fa-flag', under: [['IntentLimits', 86, '5000']], bio: 'How many of those who joined are counted, the newest first.' },
    // ask any page: a city, a law, a company or a home answers from the intents that stand on it (apps/7723776.page.ask.js)
    { handle: 'AskAPage', name: 'Ask This Page', cover: 'far fa-comment', under: [['AICommands', 40], [ID.ENTITY_DROPDOWN, 30], [ID.INTENT_DROPDOWN, 12]], bio: 'Ask a city, a law, a company, a home or any other page. It is answered from the {intents} that stand there, and names each one it goes by. Reference it beside an {entity} or in {a reply}, and {an AI model} of yours answers that way.' },
    // when an agent speaks up in a conversation of several (apps/3541686.rooms.js)
    { handle: 'FitBeforeAnAgentSpeaks', name: 'Fit Before {an Agent} Speaks Up', cover: 'far fa-comment-dots', under: [['AgentLimits', 42, '80']], bio: 'How much what is written in {a conversation} of several has to do with the work of {an agent} there before it answers without being named: 100 is one word that no other {agent} has in what it is for.' },
    // what came of each agent (apps/7694826.results.js), and the order of the agents in Marketplace
    { handle: 'DaysOfWhatCameOfAnAgent', name: 'Days of What Came of {an Agent}', cover: 'far fa-calendar-days', under: [['AgentLimits', 40, '90']], bio: 'How many days back the answers of {an agent}, and what became of what it proposed, are counted for its page.' },
    { handle: 'DecisionsBeforeAShareIsSaid', name: 'Decisions Before a Share Is Said', cover: 'far fa-percent', under: [['AgentLimits', 41, '5']], bio: 'How many things {an agent} proposed have to be decided before its page says how many of a hundred went ahead as it wrote them.' },
    { handle: 'AgentsOrder', name: 'Order of {Agents}', cover: 'far fa-arrow-down-wide-short', under: [['AppsMenus', 34]], bio: 'In which order {Marketplace} lists {agents}.' },
    { handle: 'AgentsOrderByGroup', name: 'By category', cover: 'far fa-layer-group', under: [['AgentsOrder', 1]], bio: 'Each in its group, as {Mench} lists them.' },
    { handle: 'AgentsOrderMostAdopted', name: 'Most adopted', cover: 'far fa-user-check', under: [['AgentsOrder', 2]], bio: 'Those first that most people and {spaces} adopted.' },
    { handle: 'AgentsOrderMostOftenRight', name: 'Most often right', cover: 'far fa-circle-check', under: [['AgentsOrder', 3]], bio: 'Those first whose proposals went ahead most often as they were written.' },
    { handle: 'AgentsOrderMostGoalsReached', name: 'Most goals reached', cover: 'far fa-bullseye-arrow', under: [['AgentsOrder', 4]], bio: 'Those first with which most {goals} were reached.' },
    { handle: 'AgentsOrderMostAsked', name: 'Most asked', cover: 'far fa-comments', under: [['AgentsOrder', 5]], bio: 'Those first that answered most in the last months.' },
  ],
  /** @type {any[][]} */ links: [
    ['SkillsThatWorkOnIt', 'WorksOn', 1], ['WhatIsAboutIt', 'IsAbout', 1], ['TasksItIsBehind', 'CauseOfATask', 1],
    // how the keys of services look (apps/3904955.access.js)
    ['KeyForms', 'OpenAI', 1, 'sk- 32'], ['KeyForms', 'Stripe', 2, 'sk_live_ 20, rk_live_ 20'], ['KeyForms', 'AWS', 3, 'AKIA 16'], ['KeyForms', 'Google', 4, 'AIza 35'], ['KeyForms', 'GitHub', 5, 'ghp_ 36, gho_ 36, ghs_ 36, github_pat_ 60'], ['KeyForms', 'Slack', 6, 'xoxb- 20, xoxp- 20, xapp- 20'], ['KeyForms', 'PrivateValues', 7, 'PRIVATE KEY----- 0'],
    // Genie Tests, an app beside {Mench} Tests (apps/11550558.js)
    ['apps', 'GenieTests'], ['InputsNothing', 'GenieTests'], ['RequireMemberApps', 'GenieTests'], ['ServerFacts', 'GenieTests', 6], ['AppsProperties', 'GenieTests', 40], ['MayRunTestCases', 'GenieTests'], ['CountGenieTestsFailed', 'GenieTests'],
    // three tests of the newest interactions, in the part of Mench Tests they belong to (apps/3904955.protocol.js)
    ['TestChain', 'TestLinksLeadSomewhere', 12], ['TestChain', 'TestReplacedOnce', 13], ['TestChain', 'TestTimeGoesOn', 14],
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [
    // the plus menu of New offers the marks there is a use for. What does no more than a plain name, and what a press writes by itself, is read as ever where it is typed, and not offered
    ['NewNoteToSource', 3484644], ['NewNoteToSource', 3464720], ['NewNoteToSource', 41949], ['NewNoteToSource', 26600], ['NewNoteToSource', 10573], ['NewNoteToSource', 26599],
    ['NewNoteToNote', 3464734], ['NewNoteToNote', 44162], ['NewNoteToNote', 32304], ['NewNoteToNote', 32247]
  ],
  /** @type {any[][]} */ apart: [
    // no homeowner signs in, so no test asks whether each can (apps/11550558.js)
    ['GenieTestsOwners', 'GenieOwnersCanSignIn'],
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { HomeCodeAsksGenie: 'the owner reads what the privacy policy is to say of a question asked by the code of a home first (apps/11542291.md)', },
  /** @type {any[]} */ changes: [
    // a program reads a PDF as well (apps/9347229.check.js)
    { handle: 'LawPageNotOpened', was: 'turns programs away, is a file, or does not show them the section.', now: 'turns programs away, is a scan, or does not show them the section.' },
    // what a thing is about, as an encyclopedia calls it (apps/3904406.ties.js)
    { intent: 'NameWhatEachIsAbout', by: '', was: 'Name what each is about: one to three things, places, people, companies, products or subjects, the most important first, each by the name an encyclopedia has it under, in English and in the singular. Name what it is about, and not what kind of text it is, and nothing so wide that it fits everything.', now: 'Name what each is mainly about: two or three things, places, people, companies, products or subjects, the narrowest first and last the one it all belongs to, each by the name an encyclopedia has it under, in English and in the singular. For adding friends on LinkedIn that is LinkedIn; Job Search. Leave out what it only mentions, what kind of text it is, and anything so wide that it fits everything.' },
    // Day Plan: what is late where guests come, and which tasks it holds (apps/11663436.js)
    { handle: 'MinutesOfACleaning', was: ' (@@EstimatedMinutes)', now: '' },
    { intent: 'PlanWhoGoesWhereOnADay', was: 'What would be done after it has to be is in red.', now: 'What would be done only after {guests} can come is in red.' },
    { intent: 'PlanWhoGoesWhereOnADay', was: '- From then on each {task} says who has it', now: '- It holds each {task} that names a home and says an hour, or how long it takes.\n- From then on each {task} says who has it' },
    // the window of what is missing on a channel leads to how a home gets there (apps/5709957.how.js)
    { intent: 'SeeWhereEachListingIsLive', was: '- A loop can open every live page', now: '- Where something says how a home gets on a channel, as it does for {Vrbo}, that window leads to it: what the site asks for, and what to press.\n- {A loop} can open every live page' },
    // what is kept of a text that was sent (apps/7817864.reach.js). Read by the owner before it went up: #KeepThePrivacyPolicyTrue
    { intent: 'PrivacyWhatWeKeep', was: '- Emails and texts we send you: which one it was and when it went. Not what it said.', now: '- Emails and texts we send you: which one it was, when it went and, for a text, whether it arrived. Not what it said.' },
    // what Genie Tests looks at of a homeowner (apps/11550558.js)
    { intent: 'CheckThatEveryHomeIsLookedAfter', was: '- Homeowners: each can sign in, has a home, and sees nobody else\'s.', now: '- Homeowners: each has a home, and is shown nobody else\'s.' },
    // what is switched on for a phone number is said of the number itself (apps/3541686.lines.js)
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // on a phone the whole menu comes up from the bar only where that cannot show every entry at once (page/wholemenu.js)
    { intent: 'OpenTheWholeMenu', was: 'holds your left menu, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry', now: 'holds your {left menu}. Where the menu has more entries than are in view at once, a small handle stands on its middle. Pull the menu up by it, or press it: every entry' },
    { intent: 'KeepTheLeftMenuSteady', by: '', was: 'Each has the same room, and no line stands between them.', now: 'Each has the same room, and no line stands between them.\n- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.' },
    // what was decided about each app stands in rules of its own (AGENTS.md)
    { intent: 'KeepEachAppAsItWasDecided', by: '', was: 'What holds for every page stands under #MakeEveryScreenBehaveTheSame.', now: 'What holds for every page is said elsewhere (https://mench.com/MakeEveryScreenBehaveTheSame).' },
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    { intent: 'GiveEveryCheckoutItsCleaning', was: 'from then on they follow the reservations by themselves.', now: 'from then on they follow the {reservations} by themselves.\n- What {a guest} broke is claimed from them: where a report of Request Fix says that one did, Damage Claims makes {a task} that says who stayed there, until when to claim it, and what to send.' },
    { intent: 'HaveWhatIsBrokenInAHomeFixed', was: 'and gets its day as soon as somebody is.', now: 'and gets its day as soon as somebody is.\n- Say whether {a guest} broke it. Where Damage Claims was begun in {Task Mapper}, {a task} to claim it from them is made too.' },
    // the day a connected browser was last used is kept as a key's is (apps/7722704.js)
    { handle: 'KeyLastUsed', was: 'The day each key a member made for the API, and each connection an agent signed in for, was last used.', now: 'The day each key {a member} made for the API, each connection an agent signed in for, and each browser {a member} connected was last used.' },
    // Task Mapper also begins and shows what else follows a stay (apps/7691979.follows.js)
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- When a reservation is cancelled, its cleaning is cancelled too.', now: '- When {a reservation} is cancelled, its cleaning is cancelled too.\n- Inspections and cleanings during long stays work the same way. Each has a line over the calendar that says how many {tasks} it would make. Press Begin, say who goes, and from then on they follow the {reservations} by themselves.' },
    { handle: ID.INTENT_FILTERS, was: 'These say when, as @' + ID.ENTITY_FILTERS + ' say who, and where', now: 'These say when, as those that name {an entity} say who, and where' },
    // people and agents in one conversation (apps/3541686.rooms.js)
    { intent: 'AnswerAsAnAgent', by: '', was: 'Where goals of @{{agent}} stand among what Mench holds of it,', now: '{{if room}}This is {a conversation} of several: {{room}} are in it beside @{{member}}, and everybody there reads your answer. Answer what is yours to answer, in as few words as do, and leave the rest to whoever it is for. What somebody else there said already you need not say again.{{end}}\n\nWhere {goals} of @{{agent}} stand among what {Mench} holds of it,' },
    // what others propose, who makes an agent together, and what came of it (apps/7775451.offers.js, apps/7694826.makers.js, apps/7694826.results.js)
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Each part says who wrote it and who improved it,', now: '- Know better? Propose other words for any part of it, or one thing more that should guide it, and say why. Its makers say yes or no, every {version} stays, and what they take says that the idea was yours.\n- Each part says who wrote it and who improved it,' },
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Its page says what it works with and what for:', now: '- Its page says what came of it: how many adopted it, how often it answered, how much of what it proposed went ahead as it wrote it, and which {goals} were reached with it. {Marketplace} can list its {agents} by each of these.\n- Its page says what it works with and what for:' },
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Share it with a project, and its people can ask it too,', now: '- Make it with others. Name its makers, and each of them changes what guides it and answers what others propose. Whom it is shared with and what it spends stays with you.\n- Share it with {a space}, and its people can ask it too,' },
    { intent: 'OpenTheAppsYouNeed', was: 'What you add is yours at once. Everybody has it once an administrator says yes.', now: 'What you add is yours at once. Everybody has it once {an administrator} says yes.\n- {A skill} that was written elsewhere, in the open format SKILL.md that Claude and {ChatGPT} read, comes in by its file or its address. You read it before it is added. Any {skill} here is taken elsewhere the same way.' },
    { intent: 'SeeAllThatIsLinked', was: 'Whoever made or runs one chooses which of these lists its page shows.', now: 'Whoever made or runs one chooses which of these lists its page shows. Press Ask on the page of a city, a law, a company or a home, and {an AI model} of yours answers from the {intents} that stand there and names each one.' },
    { intent: 'ReachWhatYouSetOutToReach', was: '- Share one with everybody, and it stands in Marketplace for anybody to begin with. What they make of it is their own.', now: '- {Goals} for everyone stand in {Marketplace}. Join one with a press, for yourself or for {a space} you run, and you have {a goal} of your own with its numbers. It says how many joined, how far all of them are together and which {skills} moved it most, and never who they are. Share one of yours the same way.' },
    { intent: 'HaveAnIntentWrittenAgain', was: 'For somebody else\'s intent you offer your version as a reply, and its writer takes from it what they like.', now: 'For somebody else\'s {intent} press Propose a Change in the same menu, and write how it should read and why. Whoever may change it takes all of it, some of it or none, and the new {version} says whose idea it was.' },
    { intent: 'SeeWhatWaitsForYou', was: 'somebody who asks to join a project you run, an agreement to sign.', now: 'somebody who asks to join {a space} you run, {an agreement} to sign, a change somebody proposes to what you wrote or to {an agent} you make.' },
    // how pay, the fee of Genie and what a rented home leaves are worked out is a line of a skill (sums.js)
    { handle: 'SuperpowerOfErasingOnRequest', was: 'Say yes or no to whoever asks to be erased. After a yes, what they are and wrote here is blanked for good.', now: 'Confirm that whoever asks to be erased is erased. Nobody can refuse it. What they are and wrote here is then blanked for good.' },
    { handle: 'LeftMenuFrameSecondButton', was: 'The button under the big one, for every member who may open its app.', now: 'The button under the big one, for {members} who were given it, as {Superpowers} says.' },
    // what a limit says alone (limits.js)
    { handle: ID.INTENT_FILTERS, was: 'An intent that has one of these is closed as one with a filter of the other kind is, and having viewed the other opens it to nobody yet.', now: 'These say when, as @' + ID.ENTITY_FILTERS + ' say who, and where {an intent} has both, both have to fit. With these alone it opens to every {member} who has viewed, or has not viewed yet, what they name.' },
    { handle: ID.ENTITY_FILTERS, was: 'and whom its links let in. Place a type here', now: 'and whom its links let in. Where they say only whom it is not for, those are all the other {members}. Place a type here' },
    { handle: ID.EXCLUDES_ANY, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { handle: ID.EXCLUDES_ALL, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { intent: 'LimitAnIntentToAGroup', was: 'nobody who read all of them', now: 'nobody who read all of them\nThe first four say who, the last four say when. Where you use both, both have to fit. {An intent} that says only who must not read it, or only when, opens to every other {member}, and to nobody who is not signed in, who may be the very person you leave out.' },
    { intent: 'KnowWhoOpensALimitedIntent', was: 'and the members of a group it names. Nobody else', now: 'and the {members} of a group it names. Where it says only who must not read it, that is every other {member}. Nobody else' },
    // where nothing answers what a guest asks, the app that asked is told so (apps/7704294.js, guest)
    // which homes the form of a report offers (apps/3900242.homes.js)
    { intent: 'ReportWhatYourHomesNeed', was: 'The first four open over every cleaning task too, with its home already chosen.', now: 'The first four open over every cleaning {task} too, with its home already chosen.\n- You choose from the homes your {space} cleans, as their {listings} say, and from those of the same cities that name no {space} yet. Whoever is in the {space} the {listings} came in for chooses from all of them.' },
    // a list of bare numbers, each asked for at an address of its own (apps/3900164.said.js)
    { handle: 'ConnectorEach', was: '(a dash where the answer itself is the list), then what is taken of each.', now: '(a dash where the answer itself is the list), then what is taken of each (a dash where each is nothing but its ID, as in a list of bare numbers). A number at the end says how many of them are asked for at the most, the first ones.' },
    { handle: 'ConnectorRows', was: 'Without this line the answer itself is the list.', now: 'Without this line the answer itself is the list. A dot alone where the answer is one thing and no list, as where something is asked for one at a time, and a dot at the end where that one thing lies deeper.' },
    // ...and it is said to whoever connects one, and to whoever could allow it
    { intent: 'ConnectAServiceAndSetItsLimits', was: 'an AI model of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected.', now: 'an {AI model} of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected. Where you have connected none, one of somebody who lets theirs do this for others is asked, at no cost to you.' },
    { intent: 'SetOnceHowAIWorksForYou', was: 'Each is off until you turn it on, and says what it costs.', now: 'Each is off until you turn it on, and says what it costs. One of them builds new {apps} for {members} who have no {AI model} of their own, on your key.' },
    // an open sheet follows Mench (apps/13790.live.js)
    { intent: 'ReadEveryAnswerInOneSheet', was: 'and the history of the question still has what was answered first.', now: 'and the history of the question still has what was answered first.\n- It stays up to date by itself. What somebody answers or changes while you have it open shows about a second later and shines for a moment, and a cell you are typing in is left alone.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'which says how many changes it sends to your booking system.', now: 'which says how many changes it sends to your booking system. It stays up to date by itself: what somebody else changes, here or in your booking system, shows about a second after it is on {Mench}.' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // somebody with an account shows as their own entity does, and is changed from their line (apps/5699101.page.js)
    { intent: 'KnowEveryGuestAndOwner', was: '- Each line says what ties somebody to you:', now: '- Somebody with an account shows with the photo and the name of their own {entity}, before what your booking system has. Press the pen beside their handle to change either right there, if you may change {entities}.\n- Each line says what ties somebody to you:' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // a message becomes a task in one press (apps/3897375.said.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'What you chose stays for the next task.', now: 'What you chose stays for the next {task}.\n- {A message} becomes {a task} with one press on the list beside it, whether a {guest} wrote it or {a member}. Its words, the home and the booking are in the {task} already, and so is the {space} that looks after that home. The {task} leads back to the {message}, and the {message} opens its {task}.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- Press the list beside {a message} to make {a task} of it. A green one says that it became one, and opens it." },
    // Genie AI answers from the listing and the stay where no skill fits, leaves only the rest to a person, and says which facts it went by (apps/7704294.js)
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
    // whoever may only confirms that somebody is erased (apps/7663199.erase.js)
    { handle: 'AsksToBeErased', was: 'waits for an administrator to say yes or no, with the day they asked.', now: 'waits for {an administrator} to confirm it, with the day they asked.' },
    { handle: 'ToBeErased', was: 'Whoever asked to be erased and was told yes, with', now: 'Whoever is to be erased, once it was confirmed, with' },
    { handle: 'MayEraseEntities', was: 'Say yes or no to whoever asks to be erased, here or by email. After a yes, what', now: 'Confirm that whoever asked for it is erased, here or by email. Nobody can refuse it. After that, what' },
    { handle: 'EmailWhoMayErase', was: 'An email to everybody who may say yes or no to it, as', now: 'An email to everybody who may confirm it, as' },
    { handle: 'ActionErasingWaits', was: 'waits for a yes or a no, from you or anybody else who may say it. It waits until one of you did,', now: 'waits until you or anybody else who may confirms it,' },
    { handle: 'WhenErasingWaitsForAYes', was: 'waits for an administrator to say yes or no. It', now: 'waits for {an administrator} to confirm it. It' },
    { handle: 'SuperpowerOfErasingOnRequest', was: 'Say yes or no to whoever asks to be erased. After a yes, what', now: 'Confirm that whoever asked for it is erased. Nobody can refuse it. After that, what' },
    // and where nobody confirms it, it goes ahead by itself
    { handle: 'ActionErasingWaits', was: 'or until they take it back.', now: 'or until they take it back. If nobody confirms it, it goes ahead by itself.' },
    { handle: 'DaysErasingMayTake', was: 'Where an administrator says yes late, the days they can still take it back are fewer.', now: 'Where {an administrator} confirms it late, the days they can still take it back are fewer. Where nobody confirms it, it goes ahead by itself and is done by then.' },
    { handle: 'DaysUntilErased', was: 'How many days after the yes of an administrator somebody who asked for it is erased. Until then', now: 'How many days after {an administrator} confirmed it somebody who asked for it is erased. Where nobody confirms it, they are told that many days before. Until then' },
    { intent: 'EraseWhoAskedForIt', was: 'Where somebody still waits for an administrator to say yes, whoever may say it is written to again each week.', now: 'Where somebody still waits for {an administrator} to confirm it, whoever may is written to again each week. Where nobody confirms it, it goes ahead by itself, and they are told the day.' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'An administrator says yes first, and who you are,', now: '{An administrator} confirms it first, and cannot refuse it. Who you are,' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'confirms it first, and cannot refuse it. Who you are,', now: 'confirms it first, and cannot refuse it. If nobody does, it goes ahead by itself. Who you are,' },
    // (read by the owner before it goes up: #KeepThePrivacyPolicyTrue)
    { intent: 'PrivacyYourChoices', was: 'An administrator confirms it first, or tells you why not. Two weeks after that', now: '{An administrator} confirms it first, and cannot refuse it. Two weeks after that' },
    { intent: 'PrivacyYourChoices', was: 'It is done within 30 days of your asking.', now: 'It is done within 30 days of your asking. If nobody confirms it within 30 days, it happens by itself.' },
    // what a phone app keeps (apps/3901682.phone.js)
    { intent: 'PrivacyPolicy', was: 'This covers mench.com, the other sites that run on Mench, and Mench for Chrome, our browser extension.', now: 'This covers mench.com, the other sites that run on {Mench}, our phone apps, and {Mench} for {Chrome}, our browser extension.' },
    { intent: 'PrivacyWhatWeKeep', was: 'We use cookies only to keep you signed in.', now: 'We use cookies only to keep you signed in.\nOur phone apps keep a copy of your {tasks}, your {messages} and what they need for them on your phone, so that they work without signal. The copy is deleted when you sign out, and after 3 days without contact the app stops showing it. A photo you take in the app says when it was taken, and never where.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what a model is told that is asked a page (apps/7723776.page.ask.js)
    { key: 'AnswerFromWhatStandsOnAPage', by: '', after: 'AnswerAsAnAgent', refs: ['AskAPage'], title: 'Answer from what stands on a page, and name each {intent}', when: 'When a question references @@AskAPage, whoever asks wants what {Mench} holds of the {entity} or the {intent} beside it.',
      words: 'Answer from the {intents} you are shown about that page, and from its facts.\n\n- After each thing you say, name the {intent} it stands in by its #hashtag, so that it can be opened and put right there. What is a fact of the page itself, say as that.\n- Where two of them disagree, say both, and who wrote each.\n- What does not stand there, say so plainly. Only where it helps, add in a last line what you know yourself, and call it that.\n- A few sentences are enough, unless more is asked for.' },


    // what is changed shows at once (page/atonce.js, docs/site.md)
    { key: 'ShowAChangeAtOnce', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'], title: 'Show a change at once, and save it behind', when: 'Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.',
      words: 'What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.\n\n- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.\n- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.\n- What is read from the server never takes back what was changed after the reading began.\n- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what {an AI model} says, what another service took. It says that it is waiting.\n\nOne shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.\nShervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // how a home gets on Vrbo, for the window of what is missing there
    { key: 'PublishAHomeOnVrbo', after: 'SeeWhereEachListingIsLive', title: 'Publish a home on Vrbo from Guesty',
      words: `Whenever Channels says that a home is missing on Vrbo, or that it is not live there.

What Vrbo takes, and what it asks for:
- A whole home. It takes no room in one. Where Guesty has several homes as one multi-unit, each of its units is published by itself.
- A title of 20 to 80 characters, and a description of 400 to 10,000.
- At least six photos, none of them twice, and one of them of the building from outside.
- What kind of home it is, how many it sleeps, its beds and its baths.
- Its address, its prices, and what somebody gets back who cancels.
- The number of its license, where its city asks for one.

What to press:
1. In Guesty, open the home, and see that it is active and listed.
2. Open Distribution, and Vrbo in it.
3. Press Publish listing. Where it failed before, the reason stands there. Mend that, and press Retry.

Where many homes fail at once with the same reason, it is the account at Vrbo and none of the homes.

Guesty publishes from its own pages alone, so nobody can press it from here. Once a home is there, Channels says so after the next reading.

Guesty says more: https://help.guesty.com/hc/en-gb/articles/26412571726109-Publishing-a-listing-to-an-existing-Vrbo-account

@@HowAHomeGetsThere
@@VRBO
@@Guesty
@@ListingChannels` },
    // a skill for each of these goals, which whoever joins one can take on
    { key: 'AskAfterTheFirstNight', by: '', title: 'Ask after the first night whether anything is missing', words: 'On the morning after {a guest} came in.\n\nSend one short {message}: is everything as you hoped, and is there anything we can put right today? Have what they name put right the same day, and tell them when somebody comes. What is mended while they are there is seldom what they write about afterwards.', refs: ['Skill'] },
    { key: 'AnswerInTheFirstLine', by: '', title: 'Answer in the first line, and say when the rest comes', words: 'When {a guest} asks something.\n\nSay the answer to what they asked in the first line, in their own language. Where you do not know it yet, say what you will find out and by when, and keep to that. Ask one question back at the most.', refs: ['Skill'] },
    { key: 'OfferTheNightBetweenTwoStays', by: '', title: 'Offer the single night between two stays to whoever sleeps beside it', words: 'A week before a night that stands alone between two {reservations}.\n\nA single night seldom sells by itself. Offer it to the {guest} before as one night more and to the {guest} after as a night earlier, for less than a usual night, and say until when the offer holds. Whoever takes it first has it. Keep to what the cleaning needs in between.', refs: ['Skill'] },
    { key: 'InviteBackWhoBookedWithYou', by: '', title: 'Invite back whoever booked with you directly', words: 'A week after such a stay, and again before the same season comes round.\n\nThank them, name one thing of their stay, and give the link to book with you. Write only to somebody who booked with you directly or said that they want to hear from you, and leave out whoever asked you to stop. What the site somebody booked on does not allow, do not do.', refs: ['Skill'] },
    { key: 'SeeTheHomeBeforeTheGuestDoes', by: '', title: 'See a cleaned home in photos before its {guest} is told to come', words: 'When a cleaning is finished.\n\nAsk whoever cleaned for three photos: the bed, the bathroom and the kitchen. Look whether anything is missing, dirty or broken, and have it put right before the check-in. Tell the {guest} that the home is ready only then.', refs: ['Skill'] },
    { key: 'BeginARenewalInTime', by: '', title: 'Begin to renew {a license} two months before it ends', words: 'Two months before {a license} ends.\n\nFind out what the city asks for this time, since it may have changed: papers, fees, an inspection. Make {a task} for each with a day, and put the new number into the {listing} on every site the day it comes.', refs: ['Skill'] },
    // goals for everyone (apps/9884069.joined.js): each is written by the site, and whoever joins one has a goal of their own with these numbers
    { key: 'RatingOfYourHomes', by: '', title: 'The average rating of your homes', words: '\n@@KeyResults 4.6 → 4.9' },
    { key: 'ReviewsWithFullMarks', by: '', title: 'Of 100 {reviews}, how many give full marks', words: '\n@@KeyResults 60 → 80 %' },
    { key: 'RateYourHomesAt49', by: '', title: 'Be rated 4.9 by your {guests}', words: '{Guests} look at the {rating} before they read a word of yours.', refs: ['Goals'], leads: ['RatingOfYourHomes', 'ReviewsWithFullMarks', 'AskAfterTheFirstNight', 'NeverAskForAReviewForAFavour'] },
    { key: 'MinutesUntilAGuestIsAnswered', by: '', title: 'Minutes until {a guest} is answered, on average', words: '\n@@KeyResults 60 → 15' },
    { key: 'MessagesAnsweredFromYourSkills', by: '', title: 'Of 100 {messages}, how many your {skills} answer', words: '\n@@KeyResults 0 → 70 %' },
    { key: 'AnswerEveryGuestInAQuarterOfAnHour', by: '', title: 'Answer every {guest} within a quarter of an hour', words: 'Whoever asks first books first. A quick answer wins the booking before the stay, and saves the {review} during it.', refs: ['Goals'], leads: ['MinutesUntilAGuestIsAnswered', 'MessagesAnsweredFromYourSkills', 'AnswerInTheFirstLine', 'NeverPromiseOrRefuseMoney'] },
    { key: 'NightsBookedInTheNext30Days', by: '', title: 'Of 100 nights in the next 30 days, how many are booked', words: '\n@@KeyResults 65 → 85 %' },
    { key: 'SingleNightsLeftBetweenStays', by: '', title: 'Single nights left free between two stays in a month', words: '\n@@KeyResults 10 → 2' },
    { key: 'Fill85Of100Nights', by: '', title: 'Fill 85 of 100 nights', words: 'An empty night earns nothing and never comes back.', refs: ['Goals'], leads: ['NightsBookedInTheNext30Days', 'SingleNightsLeftBetweenStays', 'OfferTheNightBetweenTwoStays'] },
    { key: 'BookingsThatComeDirect', by: '', title: 'Of 100 bookings, how many come to you direct', words: '\n@@KeyResults 5 → 25 %' },
    { key: 'GuestsWhoCameBack', by: '', title: 'Of 100 {guests}, how many came back', words: '\n@@KeyResults 5 → 15 %' },
    { key: 'WinAQuarterOfYourBookingsDirect', by: '', title: 'Win a quarter of your bookings direct', words: 'What a booking site keeps of a stay stays with you, and the {guest} is yours to invite again.', refs: ['Goals'], leads: ['BookingsThatComeDirect', 'GuestsWhoCameBack', 'InviteBackWhoBookedWithYou'] },
    { key: 'CleaningsFinishedBeforeCheckIn', by: '', title: 'Of 100 cleanings, how many are finished before the check-in', words: '\n@@KeyResults 90 → 100 %' },
    { key: 'HomesFoundDirtyOrBroken', by: '', title: 'Times in a month {a guest} finds something dirty or broken', words: '\n@@KeyResults 10 → 2' },
    { key: 'HaveEveryHomeReadyBeforeItsGuest', by: '', title: 'Have every home ready before its {guest} comes', words: 'The first hour decides the {review}.', refs: ['Goals'], leads: ['CleaningsFinishedBeforeCheckIn', 'HomesFoundDirtyOrBroken', 'SeeTheHomeBeforeTheGuestDoes'] },
    { key: 'HomesWithALicenseThatHolds', by: '', title: 'Of 100 homes, how many have a {license} that holds today', words: '\n@@KeyResults 80 → 100 %' },
    { key: 'LicensesRenewedAMonthEarly', by: '', title: 'Of 100 {licenses}, how many are renewed a month before they end', words: '\n@@KeyResults 0 → 100 %' },
    { key: 'KeepALicenseForEveryHome', by: '', title: 'Keep a {license} that holds for every home', words: 'Where the law asks for one, a home without it can be taken off the booking sites, with every stay it has.', refs: ['Goals'], leads: ['HomesWithALicenseThatHolds', 'LicensesRenewedAMonthEarly', 'BeginARenewalInTime'] },
    // what a guest broke: what the form of a report asks, and what a claim is made of where its loop names nothing else (apps/7691979.follows.js)
    { key: 'DidAGuestBreakIt', by: '', after: 'FixRequestForm', title: 'Did {a guest} break it?', words: 'Then it can be claimed from them.', refs: ['SingleChoice'], leads: ['AGuestBrokeIt', 'NobodyKnowsWhoBrokeIt'] },
    { key: 'AGuestBrokeIt', by: '', title: 'Yes, {a guest} broke it', words: '', refs: ['DamageClaims'] },
    { key: 'NobodyKnowsWhoBrokeIt', by: '', title: 'No, or nobody knows', words: '' },
    { key: 'ClaimTheDamage', by: '', title: 'Claim what {a guest} broke', words: '{Airbnb}, {Booking.com} and {Vrbo} take a claim for 14 days after the {guest} left. They ask the {guest} first, so send it early.', refs: ['todo'], leads: ['ShowTheDamage', 'SayWhatTheDamageCosts', 'SendTheClaim', 'SayWhatTheClaimBrought'] },
    { key: 'ShowTheDamage', by: '', title: 'Photos of it, and of how it was before', words: 'The report has those of the damage, the {listing} those of before.' },
    { key: 'SayWhatTheDamageCosts', by: '', title: 'What it costs', words: 'A receipt, an invoice or a quote for the repair, or the price of a new one.' },
    { key: 'SendTheClaim', by: '', title: 'The claim, sent where they booked', words: '{Airbnb}: in its Resolution Center. {Booking.com} and {Vrbo}: from the page of the {reservation} there. Anywhere else: ask the {guest}.' },
    { key: 'SayWhatTheClaimBrought', by: '', title: 'What was paid', words: 'Or that it was turned down, and why.' },
    // the checklist of an inspection where a listing names none (apps/7691979.follows.js): the site's own, for whoever looks at a home to change
    { key: 'InspectAHome', by: '', title: 'Inspect a home after its cleaning', words: 'Look at the home as the next {guest} will find it. Take a photo of whatever is not right, and report what is broken.', refs: ['todo'], leads: ['InspectTheBeds', 'InspectTheBathrooms', 'InspectTheKitchen', 'InspectTheFloors', 'TryWhatHasToWork', 'TryTheWayIn'] },
    { key: 'InspectTheBeds', by: '', title: 'Beds', words: 'Made, with fresh linen, no hair and no stains. Spare linen is where it belongs.' },
    { key: 'InspectTheBathrooms', by: '', title: 'Bathrooms', words: 'Dry and without hair. Towels, soap and toilet paper are there, and the drains run.' },
    { key: 'InspectTheKitchen', by: '', title: 'Kitchen', words: 'Dishes clean and put away. Fridge, oven and bins are empty.' },
    { key: 'InspectTheFloors', by: '', title: 'Floors, windows and corners', words: 'Nothing under the beds and the sofa. No smell, and no fingerprints on the glass.' },
    { key: 'TryWhatHasToWork', by: '', title: 'Heat, lights, TV and Wi-Fi', words: 'Switch each of them on once.' },
    { key: 'TryTheWayIn', by: '', title: 'The way in', words: 'Use the code or the key a {guest} is given, and leave it as they will find it.' },
    { key: 'BeginTheTasksOfAgents', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Begin the {tasks} that {agents} were given', words: '{A task} that was given to {an agent} is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of.\n\n@@Loops 600\n@@JobTasksOfAgents\n@@tasks' },
  ]
};
