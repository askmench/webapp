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
    // QR Codes (apps/11542291.js): whether Genie is asked by the codes of a space
    { handle: 'HomeCodeAsksGenie', name: 'Ask {Genie} by a QR Code', cover: 'far fa-qrcode', under: [['WhatLinksSay', 72]], named: 'HomeCodes', bio: 'Said of {a space} by whoever runs it: whoever scans the code on the wall of one of its homes may ask {Genie} about that home.' },
    // icons the pages draw where one of several is chosen, and one of a key result that takes its number by itself (page/icons.js)
    { handle: 'IconBolt', name: 'Done by itself', cover: 'far fa-bolt', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconWrench', name: 'To be mended', cover: 'far fa-wrench', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconVolume', name: 'Something to hear', cover: 'far fa-volume', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconHourglassHalf', name: 'Waits for somebody', cover: 'far fa-hourglass-half', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconArrowDown', name: 'Gone down', cover: 'far fa-arrow-down', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconBookOpen', name: 'Open to every reader', cover: 'far fa-book-open', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconComments', name: 'Talked about here', cover: 'far fa-comments', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconPaste', name: 'Pasted in', cover: 'far fa-paste', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconUserGroup', name: 'Some people', cover: 'far fa-user-group', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'FoundAsItIsTyped', name: 'Found as It Is Typed', cover: 'far fa-at', named: 'users', bio: 'The kinds of {entities} whose names are found in {an intent} while it is written, with no @ before them: companies, places, and whatever else has a name of its own. Place a kind here, and its names are offered. Take it away, and each of them has to be typed with an @. A link that says 2 counts the lists under it too.' },
    { handle: 'FirstDayOff', name: 'First Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The first of the days somebody is off.' },
    { handle: 'LastDayOff', name: 'Last Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The last of the days somebody is off.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // what a guest wrote in an app of somebody else's, answered by Genie AI through the API (apps/7704294.js, guest)
    // an AI model of whoever allows it builds new apps for members who have connected none (apps/3895805.js, apps/3900164.builds.js)
    { handle: 'BuildAppsForOthers', name: 'Build New {Apps} for Others', cover: 'far fa-hand-holding-heart', under: [['AIFeatures', 4, '90']], bio: 'Somebody who has connected no {AI model} connects {an app} nobody had connected before. Yours finds out how it is asked, on your key, for a few dollars at the most. What they typed is never shown to it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what no AI model is told of an entity (apps/7723776.context.js)
    { handle: 'FieldsNoAIIsTold', name: 'Fields No {AI Model} Is Told', cover: 'far fa-eye-slash', under: [['MENCHPlatform']], named: 'AIApps', bio: 'The lists whose fields {an AI model} is not told when {an intent} references {an entity}: how the website of {a space} looks, and what it is connected to. Place a list here, and its fields are left out of every answer. Take it away, and they are told again.' },
    // what belongs together, told to an AI model, and a link of it that is not right, taken off (apps/3904406.tied.js)
    { handle: 'NotRight', name: 'Not Right', cover: 'far fa-link-slash', under: [['WhatLinksSay', 111]], bio: 'Said of {a link} that ties what belongs together, by whoever took it off. Nothing makes it again, and the {AI model} that looks for such {links} is told of it before it makes others.' },
    { handle: 'LinksToldOfWhatBelongsTogether', name: '{Links} Told of What Belongs Together', cover: 'far fa-link', under: [['ContextLimits', 54, '30']], bio: 'How many {links} {an AI model} is told that say what the {intents} it is shown have to do with, those of the {intent} that asks first.' },
    { handle: 'CorrectionsToldOfLinks', name: 'Wrong {Links} Told', cover: 'far fa-link-slash', under: [['LoopLimits', 54, '40']], bio: 'How many of the {links} that somebody took off as not right {an AI model} is told, the newest first, before it makes others.' },
    // what an AI model is told of what happened (apps/3445693.told.js)
    { handle: 'InteractionsLookedThrough', name: 'Interactions Looked Through', cover: 'far fa-clock-rotate-left', under: [['ActionLimits', 29, '3000']], bio: 'How many {interactions}, the newest first, are looked through at the most when {an AI model} is asked what happened. Where there were more, it says so, and whoever asks can name a day or who did it.' },
    { handle: 'ChangesAlikeToldOneByOne', name: 'Changes Alike Told One by One', cover: 'far fa-layer-group', under: [['ActionLimits', 30, '3']], bio: 'Of what one person did alike to many things at once, such as putting a hundred homes into {a space}, this many are told one by one. The rest is one line that says how many they were.' },
    { handle: 'CharactersToldOfAChange', name: 'Characters Told of a Change', cover: 'far fa-text-width', under: [['ActionLimits', 31, '300']], bio: 'How much {an AI model} is told of what a change took away and of what it put there, when it looks up what happened.' },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },

  ],
  /** @type {any[][]} */ links: [
    // the settings of a website are told to no AI model (apps/7723776.context.js)
    ['FieldsNoAIIsTold', 'WebsiteSettings'], ['FieldsNoAIIsTold', 'WebsiteIntegrations'],
    // what happened may be looked up whatever is asked about, so a model is told that it is there (apps/3445693.told.js)
    ['LookedIntoFirst', 'history'],
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
    // what a list says an intent is about brings the context of that entity, as a reference does (apps/7723776.context.js)
    ['ContextLinks', 'IsAbout', 7], ['ContextLinks', 'CauseOfATask', 8],
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [
    // the plus menu of New offers the marks there is a use for. What does no more than a plain name, and what a press writes by itself, is read as ever where it is typed, and not offered
    ['NewNoteToSource', 3484644], ['NewNoteToSource', 3464720], ['NewNoteToSource', 41949], ['NewNoteToSource', 26600], ['NewNoteToSource', 10573], ['NewNoteToSource', 26599],
    ['NewNoteToNote', 3464734], ['NewNoteToNote', 44162], ['NewNoteToNote', 32304], ['NewNoteToNote', 32247]
  ],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000'],
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: {},
  /** @type {any[]} */ changes: [
    // what links say belongs together is told to an AI model, and one that is not right is taken off (apps/3904406.tied.js)
    { handle: 'ContextLinks', was: 'The types of link that bring the context of an entity into the intent that has one.', now: 'The types of {link} that bring the context of {an entity} into the {intent} that has one, and the lists that say what {an intent} is about where it does not say so itself.' },
    { handle: 'IsAbout', was: 'What an answer of an AI model, a question of a form or a task is about, each an entity on Mench.', now: 'What an answer of {an AI model}, a question of a form, {a task} or a text of {Mench} is about, each {an entity} on {Mench}. Whoever is told of that {entity} is told of these too, after what references it.' },
    { handle: 'WhatBelongsTogether', was: 'an answer and what it is about, a question and the same one in another form.', now: 'an answer and what it is about, a question and the same one in another form, a text of {Mench} and the app it explains. What somebody takes off as not right is never made again.' },
    { intent: 'KnowWhatAnAIModelIsShown', was: 'what people wrote before what AI models answered.', now: 'what people wrote before what {AI models} answered. Last it is told what links say those {intents} have to do with, such as the {message} that first said what {a review} complains of, or what {a task} came of.' },
    { intent: 'MakeEveryEntityAndIntentAContext', by: '', was: 'and what stands under it, as far as its member chose.', now: 'and what stands under it, as far as its {member} chose. Beneath that it is told what the links of @@WhatBelongsTogether say of those {intents}.' },
    { intent: 'HaveWorkRepeatItself', was: 'What an intent belongs with stands on its page.', now: 'What {an intent} belongs with stands on its page, and {AI models} are told it. Take off there what is not right, and it is never made again.' },
    // what an AI model may propose about projects, and that it may look up what happened (apps/5734145.doing.js, apps/3445693.told.js). (5734145 is that app, by its number: an intent keeps what it names so)
    { intent: 'PutPeopleInProjects', was: 'where it stands by the clock there.', now: 'where it stands by the clock there.\nYou can tell {an AI model} or {an agent} such as {Genie} as well: reference @5734145 in your {intent}, and say who is to be in {a space}, where one is to stand, or that you want a new one. It shows what would change and who would see what, and does it once you say yes.' },
    { intent: 'LetAnAIModelActForYou', was: 'what stands in your calendar. In {Mench} it only reads, only what you can open, and only where nobody else reads the answer.', now: 'what stands in your calendar, and who did what and when. In {Mench} it sees only what you can open, and only where nobody else reads the answer.' },
    { intent: 'LetAnAIModelActForYou', was: 'Whatever it would change there waits until you approve it:', now: 'Whatever it would change waits until you approve it: in {Mench} {a task}, {a message} or who is in {a space},' },
    { intent: 'RunAHospitalityBusinessWithGenie', by: '', was: '@AppsForHospitality the tools they have connected', now: '@5734145 the {spaces}: who is in which, who runs it, and which one stands under which\n@AppsForHospitality the tools they have connected' },
    // an AI model looks there too (apps/3445693.told.js)
    { intent: 'ReadEveryChangeEverMade', was: '- New ones come in at the top while you look.', now: '- New ones come in at the top while you look.\n- You can also ask {an AI model} what happened: what changed in {a space} this week, or who gave {a task} to whom. It reads the {interactions} that you may know of, and says who did what and when. For that, nobody needs the right to read all of them.' },
    // what an AI model is told of a project: what the projects under it hold as well, and of one that holds a key what any other is told (apps/7723776.context.js)
    { handle: 'ContextEnds', was: 'With the word any, a link with a value counts too.', now: 'With the word any, a link with a value counts too. {A connection} is the last step there is: what stands under a key is whom it serves, and no part of {Mench}.' },
    { handle: 'ProjectContext', was: 'is told to the {AI models} of every {member} who asks about it, by the same limits that say who reads it.', now: 'is told to the {AI models} of every {member} who asks about it, by the same limits that say who reads it. What the {spaces} under it hold is told with it, as far as there is room.' },
    { intent: 'ChooseWhatEachAIModelIsTold', was: 'Of {an entity} it is told the {intents} that reference it, not the ones that {entity} wrote.', now: 'Of {an entity} it is told the {intents} that reference it, not the ones that {entity} wrote. Of {a space} it is told those of the {spaces} under it too, as far as there is room.' },
    { intent: 'SeeWhatAnAIModelIsTold', was: '- For an answer you asked for, it shows what that model was told', now: '- The context of {a space} holds what the {spaces} under it hold as well, for whoever opens them. Where there is not room for all of it, its own comes first, but for what shares words with the question.\n- For an answer you asked for, it shows what that model was told' },
    // all there is to know of an app stands at one address (apps/7723776.app.js)
    { intent: 'SeeWhatAnAIModelIsTold', was: '- Optimize Context has a model of yours shorten,', now: '- All there is to know of an app stands at one address: the address of its {entity} with .md after it, such as mench.com/@tasks.md. What it does, what it goes by and what was decided about it, what is open on it, what changed last. Open it, copy it, and give it to any AI. What is kept to you stands in it only while you are signed in, and says so.\n- Optimize Context has a model of yours shorten,' },
    // what the privacy policy says of a question asked by the code of a home, in the words the owner read, and what the app says of it (apps/11542291.js)
    { intent: 'PrivacyWhatWeKeep', was: 'with the home and the stay it is about. The people of that company read it, to see to it. They can remove it, and so can we if you ask.', now: 'with the home and the stay it is about. The people of that company read it, to see to it. They can remove it, and so can we if you ask.\n- What you ask {Genie} through the code on the wall of a home: your question and the answer, with the home it is about. Your question goes to the maker of the {AI model} that company uses. The people of that company read both. They can remove them, and so can we if you ask.' },
    { intent: 'PrivacyPolicy', was: 'Last changed on December 31, 2026.', now: 'Last changed on January 1, 2027.' },
    { intent: 'HangACodeInEveryHome', was: '- The code never tells how somebody gets in, nor who stays there.', now: '- They can ask {Genie} about the home there as well, once whoever runs the {space} has turned that on, in {Listings} under QR Codes.\n- The code never tells how somebody gets in, nor who stays there.' },
    // Day Plan leaves out whoever is off that day, as Workload says (apps/11663436.js)
    { intent: 'PlanWhoGoesWhereOnADay', was: '- Press Plan this day, and say who works.', now: '- Press Plan this day, and say who works. Whoever is off, as Workload has it, is not ticked, and what they have goes to somebody else.' },
    // what is kept of a text that was sent (apps/7817864.reach.js). Read by the owner before it went up: #KeepThePrivacyPolicyTrue
    { intent: 'PrivacyWhatWeKeep', was: '- Emails and texts we send you: which one it was and when it went. Not what it said.', now: '- Emails and texts we send you: which one it was, when it went and, for a text, whether it arrived. Not what it said.' },
    // what is switched on for a phone number is said of the number itself (apps/3541686.lines.js)
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // on a phone the whole menu comes up from the bar only where that cannot show every entry at once (page/wholemenu.js)
    { intent: 'OpenTheWholeMenu', was: 'holds your left menu, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry', now: 'holds your {left menu}. Where the menu has more entries than are in view at once, a small handle stands on its middle. Pull the menu up by it, or press it: every entry' },
    { intent: 'KeepTheLeftMenuSteady', by: '', was: 'Each has the same room, and no line stands between them.', now: 'Each has the same room, and no line stands between them.\n- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.' },
    // what was decided about each app stands in rules of its own (AGENTS.md)
    { intent: 'KeepEachAppAsItWasDecided', by: '', was: 'What holds for every page stands under #MakeEveryScreenBehaveTheSame.', now: 'What holds for every page is said elsewhere (https://mench.com/MakeEveryScreenBehaveTheSame).' },
    { handle: 'PMSLines', was: 'Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back.', now: 'What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the {connection} stands the address its service calls, as {a private value}.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // the day a connected browser was last used is kept as a key's is (apps/7722704.js)
    { handle: 'KeyLastUsed', was: 'The day each key a member made for the API, and each connection an agent signed in for, was last used.', now: 'The day each key {a member} made for the API, each connection an agent signed in for, and each browser {a member} connected was last used.' },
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
    // what belongs together (apps/3904406.ties.js, apps/7723776.context.js)
    { key: 'ShowWhatBelongsTogether', by: '', after: 'ImproveWhatMenchTellsAIs', refs: ['AIModels', 'Context', 'WhatBelongsTogether'], title: 'Tell {an AI model} what belongs together', when: 'Each time {an intent} asks {an AI model}, of the {intents} it is shown.',
      words: 'What links on {Mench} say of the {intents} named here:\n{{each ties}}\n- #{{intent}}, {{how}}{{if for}}, for {{for}}{{end}}: {{what}}\n{{end}}\nA rule or another {AI model} found most of these. Where one does not fit what the {intents} say, go by the {intents}.' },
    { key: 'GoByWhatWasTakenOff', by: '', after: 'ImproveWhatMenchTellsAIs', refs: ['AIModels', 'WhatBelongsTogether'], title: 'Go by what people took off as not right', when: 'Each time {an AI model} is asked what belongs together, once somebody took such a link off.',
      words: 'People looked at what was answered before, and took these off, because they are not right:\n{{each links}}\n- {{one}}: not {{never}}\n{{end}}\nDo not give one of these again. Where something below is like one of them, go by what they say.' },
    { key: 'SayWhichAppEachTextIsAbout', by: '', after: 'ImproveWhatMenchTellsAIs', refs: ['AIModels', 'WhatBelongsTogether', 'apps'], title: 'Say which app each text of {Mench} is about', when: 'When {a loop} ties the texts of {Mench} that name no {entity} to the app they explain.',
      words: 'These are the apps of {Mench}, each with its number and what it is for:\n\n{{apps}}\n\nBelow are texts that explain {Mench}, each on a line with its number before it. Say of each which app it explains: the one somebody would open after reading it, or two where it is as much about both. Where it explains {Mench} as a whole, or none of these apps does what it says, the answer is 0.\n\nAnswer with one line for each, in their order, and nothing else: its number, a colon, and the number of the app. Such as 12:4, or 12:4;9' },
    // what an AI model may propose about projects (apps/5734145.doing.js)
    { key: 'ChangeWhoIsInAProjectOnceApproved', by: '', after: 'ProposeAChangeOnMench', refs: ['workspaces', 'Changes'], title: 'Change who is in {a space}, once its {member} says yes', when: 'When somebody is to be put into {a space}, to run one, or to be taken out.',
      words: 'Who is in one {space} that this {member} runs. Whoever is in {a space} reads what is kept to it and opens every {space} under it, so name those this {member} named, and nobody else. Whoever is put in has an account on {Mench} already. What follows from it is shown to this {member} before they say yes.\n\nspace: the name or the handle of the {space}\nmembers: who is in it from then on, by name or handle. {An administrator} named here is a {member} from then on\nadministrators: who runs it from then on, by name or handle\nout: who is taken out of it, by name or handle' },
    { key: 'MoveAProjectOnceApproved', by: '', after: 'ProposeAChangeOnMench', refs: ['workspaces', 'Changes'], title: 'Move {a space} under another one, once its {member} says yes', when: 'When {a space} belongs under another one, or under none.',
      words: 'Where one {space} stands: under another one, or at the top. Whoever is in the {space} above it sees it from then on, and whoever saw it only from where it stood does not any more. This {member} runs all of them. Who that is, is shown to them before they say yes.\n\nspace: the name or the handle of the {space} that moves\nunder: the name or the handle of the {space} it goes under, or "top"' },
    { key: 'StartAProjectOnceApproved', by: '', after: 'ProposeAChangeOnMench', refs: ['workspaces', 'Changes'], title: 'Start {a space}, once its {member} says yes', when: 'When somebody wants a new {space}: for a company, a crew, a client, or people who work on something together.',
      words: 'One new {space}, which this {member} runs. Look first whether there is one for it already.\n\nname: what it is called\nunder: the name or the handle of the {space} it goes under, which this {member} runs. With none, it stands by itself\nabout: what it is for, in a sentence or two\nmembers: who is in it, by name or handle\nadministrators: who runs it beside this {member}, by name or handle' },
    // what happened, looked up by an AI model (apps/3445693.told.js)
    { key: 'SeeWhatHappened', by: '', after: 'LookIntoMench', refs: ['history', 'InEveryAnswer', 'Reads'], title: 'See who did what on {Mench}, and when', when: 'When whoever asks wants to know what changed, who did something or when, since when something is so, or how it came to be as it is.',
      words: 'Every change on {Mench} is kept, with who made it and when. This reads them, the newest first: who came into {a space} and who left it, what {a task} was set to, whom it was given to, and what was written, called something else, moved or put away.\n\nSay of each thing who did it and when, by the clock that is named, and give its address where there is one. Nothing is told that whoever asks may not read, and nothing that somebody only looked at. Where nothing is found, say so, and guess nothing. What {a connection} brings in by itself, such as reservations and what guests write, is left out, and has other look-ups.\n\nof: what it is about: {a space}, a home, somebody or anything else by its name or its handle, or one {intent} or {task} by its address. With {a space} come the {spaces} under it\nby: who did it, by their name, or "me". With nothing in "of" and "by", it is what the people of their {spaces} did since yesterday\nfrom: the first day, such as 2027-01-31\nto: the last day\nwords: words it has to have in it' },


    // what is changed shows at once (page/atonce.js, docs/site.md)
    { key: 'ShowAChangeAtOnce', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'], title: 'Show a change at once, and save it behind', when: 'Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.',
      words: 'What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.\n\n- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.\n- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.\n- What is read from the server never takes back what was changed after the reading began.\n- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what {an AI model} says, what another service took. It says that it is waiting.\n\nOne shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.\nShervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'BeginTheTasksOfAgents', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Begin the {tasks} that {agents} were given', words: '{A task} that was given to {an agent} is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of.\n\n@@Loops 600\n@@JobTasksOfAgents\n@@tasks' },
  ]
};
