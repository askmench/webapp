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
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on, so that whoever renames the one is shown the other
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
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
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'AppStatuses', name: 'Status of {Apps}', cover: 'far fa-filter', under: [['AppsMenus', 3]], bio: 'What the first dropdown of {Apps} narrows it to: everything, what is in use, what needs you, and what is suggested and waits for a yes.' },
    { handle: 'DaysAViewIsInUse', name: 'Days a View Counts as in Use', cover: 'far fa-calendar', under: [['PageLimits', 14, '30']], bio: 'For how many days after somebody last opened a view it counts among the {apps} they use: in {Apps}, under Active, and in the number the {left menu} shows beside it.' },
  ],
  // Apps holds the skills and the loops too: its tabs are what there is, and how something stands is the first dropdown of the line under them (apps/6287.js)
  /** @type {any[][]} */ links: [['AppsTabs', 'Skill', 4, undefined, undefined, 7991818], ['AppsTabs', 'Loops', 5, undefined, undefined, 7991818], ['AppStatuses', 'AppsTabsAll', 1], ['AppStatuses', 'ActiveApps', 2], ['AppStatuses', 'AppsNeedingAttention', 3], ['AppStatuses', 'PendingSkills', 4]],
  /** @type {any[][]} */ named: [['AIAgents', 'AIModels']],
  /** @type {any[][]} */ apart: [['AppsTabs', 'AgentApps'], ['AppsTabs', 'ActiveApps'], ['AppsTabs', 'AppsNeedingAttention'], ['TabsWhileThereAreAny', 'AppsNeedingAttention'], ['SkillsTabs', 'Skill'], ['SkillsTabs', 'Loops'], ['SkillsTabs', 'PendingSkills']],
  // The AI agents are one category of the connectors (apps/3900164.js), and the tabs of Skills are among those of Apps
  /** @type {any[][]} */ merged: [['AgentApps', 'AIModels'], ['SkillsTabs', 'AppsTabs']],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { WhoRunsReadsMessages: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    { intent: 'ReadAndWriteMenchInTheSameWords', by: '', was: "`if: GRANTED('p', ':me'), given: { me: me.id }`.", now: "`if: GRANTED('p', ':me', me.id), given: { me: me.id }`. The last is who reads, by their number: whom they stand with is worked out once for a request that reads (`ready` in `spaces.js`), and the question takes it from there." },
    // Skills and Loops are tabs of Apps, and the AI agents a category of its connectors
    { handle: 'apps', was: 'Everything Mench connects to and every view it shows, in one place: open one to connect it or to use it. Active lists the ones in use, and Needs Attention is there while one of them asks for you. What Mench knows how to do, and what it does by itself, is in Skills.',
      now: 'Everything {Mench} connects to, every view it shows, every {skill} it has and every {loop} of yours, in one place: open one to connect it, to use it or to read it. One line narrows them: to what is in use, what needs you or what is suggested, to one category, and to what you type.' },
    { handle: 'AppsTabs', was: 'Every app, the agents, the connectors, the views, the ones in use, and the ones that need you. Skills and loops are in Skills.', now: 'What there is: every {app}, the {connectors}, the views, the {skills} and the {loops}.' },
    { handle: 'ActiveApps', was: 'The apps in use: every connector with a connection that works, and every view in your left menu.', now: 'What you use: every {connector} you are connected to, the {AI agents} among them, every view you opened lately, and the {skills} of them all.' },
    { handle: 'CountApps', was: 'Apps you can open\nEvery connector and view that Apps lists for you.', now: 'Apps you use\nEvery {connector} you are connected to, the {AI agents} among them, whether it works or needs you, and every view you opened lately. Each {interaction} says the {app} it was made through, and that tells which you opened.' },
    { handle: 'CountSkillsInForce', was: 'Skills and loops in place\nEvery skill you read that is in force, and every loop that runs at its times.', now: 'Skills in place\nEvery {skill} you read that is in force: of your {spaces}, of {Mench} and of every {app}. The {loops} are counted by themselves.' },
    { handle: 'AppsNeedingAttention', was: 'or that waits for something only you can do. Open one to see what.', now: 'or that waits for something only you can do, or is {a loop} of yours whose last run was not done. Open one to see what.' },
    { handle: 'PendingSkills', to: 'SuggestedSkills', was: 'Pending\nNew skills that whoever runs the project has not approved yet. None of them is used until then.', now: 'Suggested\nWhat {an AI model} suggests to you, and what somebody writes for {a space} or {an app} they do not run. None of it is used until it is approved.' },
    { handle: 'AIModels', was: 'AI Models\nThe AI models you connect with keys of your own: every one Mench lists, in its order.', now: '{AI Agents}\nWhat answers and works for you: every {AI model} {Mench} lists, connected with a key of your own, and the agents that bring {Mench} into their own app, such as {Claude Code}.' },
    { handle: 'AIModels', was: ' Agents that bring Mench in are let in here too.', now: '' },
    { handle: 'AgentConnectors', was: 'AI Agents & Chatbots', now: 'Agent & Chatbot Builders' },
    { handle: 'Skill', was: 'This app lists every one you read, under the one that leads to it, the loops, and what waits.', now: '{Apps} lists every one you read, by the {space} or the {app} it is of, and what is suggested. {A loop} is {a skill} that repeats by itself.' },
    { intent: 'MakeMenchYourOwn', was: 'What Mench connects to and the pages it shows stand in Apps, to open. What it knows how to do and what it does by itself stand in Skills, to read and to edit.', now: 'What {Mench} connects to, the pages it shows, what it knows how to do and what it does by itself stand in {Apps}: to open, to read and to edit.' },
    { intent: 'OpenTheAppsYouNeed', was: 'What Mench connects to and what it shows are apps, and Apps holds them all. Search them together, or one kind at a time.', now: 'What {Mench} connects to and what it shows are {apps}, and {Apps} holds them all, with every {skill} and every {loop}. Search all of it together, or one kind at a time.' },
    { intent: 'OpenTheAppsYouNeed', was: '- An agent connects a leading AI model, such as ChatGPT or Claude, with a key of your own. It can do the most: it answers, writes and acts for you.\n- A connector connects any other service outside Mench. Open it to add a connection.', now: '- {A connector} connects a service outside {Mench}. Open it to add {a connection}. The {AI agents}, such as {ChatGPT} or Claude, do the most: with a key of your own they answer, write and act for you.' },
    { intent: 'OpenTheAppsYouNeed', was: '- Active lists the ones you use: the connectors you connected, and the views in your left menu.\n- Needs Attention is there while a connection of yours stopped, or waits for something only you can do.\n- What Mench knows how to do, and what it does by itself, is in the app Skills.', now: '- {A skill} is something that can be done when it is asked for: with {an app}, in one of your {spaces}, or by {Mench} itself.\n- {A loop} is {a skill} that repeats by itself, as often as it says.\n- Each {app} says how many {skills} it has, its {loops} among them, and lists them on its page.\n- One line narrows what you look at: to what you use, to what needs you, to what is suggested and waits for a yes, to one category, and to what you type.' },
    { intent: 'WriteDownHowGuestsAreAnswered', was: 'It is pending, and not used, until whoever runs the project approves it. Changed after that, it is asked for again.', now: 'It is suggested, and not used, until whoever runs the {space} approves it. Changed after that, it is asked for again.\n- {An AI model} may suggest one as well, in an answer that says when it applies. It waits for the same yes.' },
    { intent: 'WriteDownHowGuestsAreAnswered', was: '- They stand in the app Skills, beside the loops. Search them, or see those of one project, for one listing or about one thing. Pending lists what waits for a yes, each to be read whole.', now: '- They stand in {Apps}, under {Skills}. Search them, or see those of one {space}. Suggested lists what waits for a yes, each to be read whole.' },
    { intent: 'HaveWorkRepeatItself', was: '- Loops stand in the app Skills, each with how often it runs, when next, and whether its last run was done. What Mench does by itself stands there too, for whoever may run it.', now: '- {Loops} stand in {Apps}, under a tab of their own, each with how often it runs, when next, and whether its last run was done. What {Mench} does by itself stands there too, for whoever may run it.\n- {An AI model} may suggest {a loop}. With your yes it is yours, and runs on your own keys.' },
    // an AI model may suggest a skill or a loop, which waits for a yes (apps/7704290.js, suggested)
    { intent: 'AnswerInEntitiesAndIntents', by: '', was: 'Asked to write something: the whole text, in "writing", cut into nothing.', now: 'Asked to write something: the whole text, in "writing", cut into nothing.\nAsked for {a skill}, or for work that repeats by itself: an idea for each. Its title says what it is for. Its text says when it applies, then, after an empty line, what to do, and ends with a line of its own: @\u2060{Skills}, or, for work that repeats, @\u2060{Loops} and when it runs, as five cron fields in UTC. It does nothing before @{{member}} says yes to it.' },
    { intent: 'ConnectWhatYouUse', was: 'One that nobody connected before is set up as you connect it: give it 10 to 15 minutes, and you are emailed.', now: 'Some take a few minutes to connect, and you are emailed once it is done.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
