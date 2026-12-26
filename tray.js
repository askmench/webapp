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
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'AIJob', name: 'AI Job', cover: 'far fa-list-check', under: [['AICommands', 24], ['CommandsOfSeveral', 6]], bio: 'Work of many steps: the AI plans it, you say yes and the most it may cost, and it does one step after the other.\nReference it beside the AI you ask. It answers with a plan, and nothing more is done or paid for until you press Start. Each step is {an intent} with what came of it under it, so you read along, stop it, or write under the plan what the next steps should know. It waits for you where the next step may go past what you allowed. Once every step is done it answers your {intent} from all of them. What the AI is told is the skill that references this {entity}.' },
    { handle: 'StepsOfAJob', name: 'Steps of a Job', cover: 'far fa-list-ol', under: [['AskingLimits', 42, '12']], bio: 'How many steps of a plan are done at the most.' },
    { handle: 'DollarsAJobStopsAt', name: 'Dollars a Job Stops At', cover: 'far fa-dollar-sign', under: [['AskingLimits', 43, '2']], bio: 'The most a job is offered to cost, in US dollars, before its {member} says otherwise.' },
    { handle: 'DaysAPlanWaits', name: 'Days a Plan Waits', cover: 'far fa-calendar', under: [['AskingLimits', 44, '14']], bio: 'For how many days At Work shows a plan nobody has said yes to.' },
    { handle: 'CharactersOfAStepToldToTheNext', name: 'Characters of a Step Told to the Next', cover: 'far fa-text', under: [['AskingLimits', 45, '6000']], bio: 'How much of what a step came to is told to the steps after it.' },
    { handle: 'Colors', name: 'Colors', cover: 'far fa-palette', under: [['Legend', 0, '']], bio: "The colors {Mench} is drawn in. The value of each link is how the color looks on a light page and, after a comma, on a dark one: change it here and every page wears it. A link from a color to a site, with a value of its own, holds on that site alone." },
    { handle: 'ColorBg', name: "Background", cover: 'far fa-droplet', under: [['Colors', 1, '#ffffff, #000000']], bio: "What everything stands on." },
    { handle: 'ColorInk', name: "Text", cover: 'far fa-droplet', under: [['Colors', 2, '#000000, #f2f3f5']], bio: "Words, and the buttons that matter most." },
    { handle: 'ColorMuted', name: "Quiet Text", cover: 'far fa-droplet', under: [['Colors', 3, '#5d6673, #8b95a3']], bio: "The words beside the words: a time, a count, a hint." },
    { handle: 'ColorLine', name: "Lines", cover: 'far fa-droplet', under: [['Colors', 4, '#e7e9ec, #262a30']], bio: "What parts one thing from the next." },
    { handle: 'ColorSoft', name: "Surface", cover: 'far fa-droplet', under: [['Colors', 5, '#f5f6f7, #121418']], bio: "A box that stands off the page: a card, a field." },
    { handle: 'ColorHover', name: "Pointed At", cover: 'far fa-droplet', under: [['Colors', 6, '#f0f1f3, #181b20']], bio: "What a line turns to when you point at it." },
    { handle: 'ColorBlue', name: "Blue", cover: 'far fa-droplet', under: [['Colors', 7, '#1f6bff, #5b93ff']], bio: "A link, and what is chosen." },
    { handle: 'ColorRed', name: "Red", cover: 'far fa-droplet', under: [['Colors', 8, '#e5383b']], bio: "It failed, it is late, or it takes something away." },
    { handle: 'ColorGreen', name: "Green", cover: 'far fa-droplet', under: [['Colors', 9, '#0f9d63, #2fc487']], bio: "It is done, it is live, it is paid." },
    { handle: 'ColorYellow', name: "Yellow", cover: 'far fa-droplet', under: [['Colors', 10, '#ffc21a']], bio: "A mark on what is new, or on what was found." },
    { handle: 'ColorAmber', name: "Amber", cover: 'far fa-droplet', under: [['Colors', 11, '#dd8a0b']], bio: "It needs a look. Stars wear it too, and the links of Ideas." },
    { handle: 'ColorWarn', name: "Warning", cover: 'far fa-droplet', under: [['Colors', 12, '#9a6a00, #ffc21a']], bio: "The words of a warning: dark on a light page, light on a dark one." },
    { handle: 'ColorSky', name: "Sky", cover: 'far fa-droplet', under: [['Colors', 13, '#1d9bf0']], bio: "The next step, and the links of Follows." },
    { handle: 'ColorPink', name: "Pink", cover: 'far fa-droplet', under: [['Colors', 14, '#e0245e']], bio: "A like, and the links of Views." },
    { handle: 'ColorNight', name: "Night", cover: 'far fa-droplet', under: [['Colors', 15, '#0b0f2e']], bio: "Behind a photo or a video that fills the page." },
    { handle: 'ColorLit', name: "Links over a Picture", cover: 'far fa-droplet', under: [['Colors', 16, '#8fb8ff']], bio: "A link where a site wears a picture behind its pages." }
  ],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'WorkflowRun', was: 'its value what set it off and how far it came.', now: 'its value what set it off and how far it came. It says how an AI job stands too: at the job\'s plan, the {entity} it names the state it is in, its value the most it may cost in US dollars and why it waits.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'PlanTheStepsBeforeDoingAny', title: 'Plan the steps of a job before doing any of it, so its member says yes to the work and its price', when: 'When an intent references AI Job.', refs: ['AIJob'], after: 'AnswerEveryNoteWell', by: '', words: `
Do none of this work yet. What you write now is the plan. Its reader says yes to it, tells you what to change, or leaves it.

Each idea is one step, of the kind of a step, and nothing else is an idea. They stand in the order they are done, none under another: two to eight of them, and fewer where fewer will do. A step's title says what is done in it, beginning with a verb. Its text says what will stand there once it is done, so that its reader can tell whether it was.

You will do each step yourself, one after the other, with what came of the earlier ones in view. A step can look things up, read through the connections the intent names, work things out and write. It cannot wait for somebody, and it changes nothing outside Mench: it proposes the change, and its reader approves it.

Your title says in one line what there will be at the end. Your summary says what you take for granted and what you need to know from the reader first, if anything. Where one answer would do, say so there, and give one step.
` },
    { key: 'DoOneStepOfAJob', title: 'Do one step of a job, all of it and nothing beyond it, so the next one can build on it', when: 'At each step of an AI Job its member said yes to.', refs: ['AIJob'], after: 'AnswerEveryNoteWell', by: '', words: `
@{{member}} said yes to the plan #{{plan}}. This intent is step {{n}} of its {{total}}, and you are doing it now.

{{if done}}
What came of the steps before it:

{{each done}}
Step {{n}}, #{{step}} ("{{title}}"), answered in #{{answer}}:
{{words}}

{{end}}
{{end}}
{{if said}}
@{{member}} has written this under the plan since. It holds over the plan:

{{each said}}
{{words}}

{{end}}
{{end}}
Do this step whole, and nothing beyond it. What you write is what the steps after it work from: give them the names, figures and dates they need, and how you know each. Where it cannot be done, say in the title what is missing. Reference an earlier step's answer by its #hashtag where you rely on it.
` },
    { key: 'AnswerOnceEveryStepIsDone', title: 'Answer an intent once every step of its job is done, from what the steps came to', when: 'When every step of an AI Job is done.', refs: ['AIJob'], after: 'AnswerEveryNoteWell', by: '', words: `
@{{member}} said yes to your plan #{{plan}}, and its {{total}} steps are done. What came of each:

{{each done}}
Step {{n}}, #{{step}} ("{{title}}"), answered in #{{answer}}:
{{words}}

{{end}}
{{if said}}
@{{member}} has written this under the plan since. It holds over the plan:

{{each said}}
{{words}}

{{end}}
{{end}}
Now answer this intent itself, from what the steps came to. Say the result first. Say what could not be found or done, and what its reader has to decide or do next. Plan nothing more. Reference a step's answer by its #hashtag where you rely on it.
` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
