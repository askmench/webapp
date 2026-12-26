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
  ],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'MyData', was: 'What you bring in is written as {intents} only you can open, and the file is kept in your {Drive}.', now: 'What another service remembers of you is offered as lines, and you tick the ones to keep. What you bring in is written as {intents} only you can open, and the file is kept in your {Drive}.' },
    { intent: 'TalkWithAnAIModelByReplying', was: 'told the whole {conversation} from its first {intent} on.', now: 'told the whole {conversation} from its first {intent} on, with what its questions referenced.' },
    { intent: 'NameWhoAnswers', was: 'Some of these are models, and some choose for you or ask many at once.', now: 'Some of these are models, and some choose for you or ask many at once. {An intent} that asks many says first what that should cost, and waits for your yes.' },
    { intent: 'LetAIModelsWorkTogether', was: 'the model that answers as it, and a {notebook} it keeps.', now: 'the model that answers as it, and a {notebook} it keeps. It can answer {a WhatsApp} number of yours as well.\nAn AI Job is for work too long for one answer. One model plans it in steps, you say yes and the most it may cost, and it does them one after the other. Stop it when you like, or say a word to it on the way.' },
    { intent: 'HearWhatConcernsYou', was: 'replies, mentions, messages, tasks and follows.', now: 'replies, mentions, messages, tasks and follows. Press Tell this device there, and your phone or computer tells you while {Mench} is closed. An iPhone needs {Mench} on its Home Screen first.' },
    { intent: 'ShareYourContext', was: 'or with everyone.', now: 'or with everyone. You can also take all of it along, as one file that any {AI model} reads.' },
    { intent: 'ConnectAnAIAgent', was: 'The steps for each agent are in the replies to this {intent}. {Connectors} shows which are connected.', now: 'The steps for each agent are in the replies to this {intent}, and on {Context Server}, which says by itself when one works.' },
    { intent: 'BringYourHistory', was: 'and writes yours out in a form they can read.', now: 'and writes yours out in a form they can read. What they remember of you comes as lines, and you tick the ones to keep.' },
    { intent: 'CompareAnswersAndPickTheBest', was: 'with the names hidden until you pick.', now: 'with the names hidden until you pick. Check This Answer, under any answer you asked for, has a model of another maker look for its mistakes and look things up.' },
    { intent: 'BringYourHistoryFromOtherAI', was: '- Ask that service for your export, and choose the file here. It is read in your own browser, and you see what is in it before anything is written.\n- {Conversations}, what the service remembered of you, your instructions and your documents become {intents} only you can read.\n- Choose the same file again, and it goes on where it stopped.', now: '- Ask that service for your export, and choose its files here, all at once. They are read in your own browser, and you see what is in them, and what is left out, before anything is written.\n- What the service remembers of you, and what you told it to do, is offered as lines. Tick the ones to keep, change their words if you like, and say whether they are about you or about {a space} of yours. Each becomes {an intent} only you can read.\n- Your documents and your {conversations} come in only when you ask for them. The files are kept in your {Drive}.\n- Choose the same files again, and it goes on where it stopped.' },
    { intent: 'GiveYourContextToAIElsewhere', was: '- Try It shows what would be given for some words, and sends nothing anywhere.', now: '- The steps to connect each of them are here, and the page says by itself when one works.\n- Try It shows what would be given for some words, and sends nothing anywhere.\n- One press hands you all of your context as one file, which any {AI model} reads.' },
    { intent: 'SetOnceHowAIWorksForYou', was: 'it is asked once more, or another one takes its place.', now: 'it is asked once more, or another one takes its place. One that fails twice in a row is passed by, and you are told.' },
    { intent: 'ReadMenchAsAProgram', was: '/hashtag.md: an open {intent} and all it leads to, as text', now: '/hashtag.md: an open {intent} and all it leads to, as text\nThe address of {an entity} with .md after it: what it is, what is linked to it and the open {intents} about it, as text' },
    { intent: 'OpenTheAppsYouNeed', was: 'These are open to you here.', now: 'These are open to you here, and #SeeWhatEachAppDoes says in full what each one does.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'ReadAnAnswerWhileItIsWritten', title: 'Read an answer while it is written', refs: ['Notifications'], after: 'AskAnyAIModel', words: `
The words of an answer stand under your {intent} as the {AI model} writes them. One that breaks off goes on from its own last word. Where it cannot, the half is for you alone to read: publish it as it stands, or drop it.
Where {an AI model} did not answer, its place says why and what to do, and one press asks it again. When the same one fails twice in a row you are told once, and your {loops} pass it by until it answers again.
Whatever is on its way, and whatever waits for your word, stands in one list: At Work, in {Notifications}.
` },
    { key: 'SeeWhatEachAppDoes', title: "See what each app does, in full", refs: ['apps'], leads: ['WriteReadAndFindWhatMatters', 'GetWorkDoneWithApps', 'WorkWithAIModelsYourWay', 'RunHomesAndLookAfterGuests', 'BringInTheServicesYouUse', 'OpenASiteAndDecideWhoMay', 'SeeThatAllOfItWorks'],
      words: `Everything you open on {Mench} is an app, and every app is {an entity} with a page of its own. Here each one says what it shows, what you can do in it, who may, and what it keeps.
When an app changes, its {intent} here is changed with it.` },
    { key: 'WriteReadAndFindWhatMatters', title: "Write, read and find what matters", refs: [], leads: ['WriteAnIntentInOneWindow', 'SeeFirstWhatYouMayLike', 'FindItByAWordOrANumber', 'AnswerEveryoneFromOneInbox', 'SeeWhatWaitsForYou', 'ReadATreeAsOneDocument', 'WalkThroughATreeStepByStep'],
      words: `Where most days on {Mench} begin: something to write, something to read, somebody to answer.` },
    { key: 'WriteAnIntentInOneWindow', title: "Write {an intent} in one window", refs: ['NewIdea'],
      words: `New opens over the page you are on: for {an intent}, for a reply, and to change what you wrote. When you publish, you are back where you were. When you close it, what you typed is kept.

- Type @ to name a person or a thing, and # to lead on to {an intent}. Names are offered as you type. A hashtag nobody has yet starts {an intent} of its own.
- The plus adds a photo, a video, a GIF or an emoji, or a link that says more than a name does, such as a limit or an answer.
- Choose which {AI models} answer. Under your words, each says how it will: how long, how deep, at what cost, and with which tools.
- Make it a form, and it asks something of whoever reads it: one choice or several, words, a number, a date, a file, a signature.
- The last button says who can read it: everyone, only you, or {spaces} of yours, with how many people that comes to. It starts as you last left it, on every device. A reply starts with the readers of the {intent} it answers.
- Publish is pressed twice. The first press proposes a hashtag made from the title, and you may type another. The second one publishes.
- {An intent} is shown as you wrote it. A change is a new version, and the ones before it stay on the {ledger}.` },
    { key: 'SeeFirstWhatYouMayLike', title: "See first what you may like", refs: ['feed'],
      words: `Feed has two lists: For You, and the {intents} of those you follow, newest first.

- For You is ranked by fixed rules, with no {AI model}. What people liked, saved and answered counts most, and so does what the people you follow wrote or liked. Each {intent} says why it is there.
- {An intent} counts for less as it gets older, but is never gone.
- Only open {intents} that stand on their own are shown: no replies, no steps from the middle of a path, and nothing with a limit.
- {An intent} you had at least half on your screen counts as seen, once in half an hour.` },
    { key: 'FindItByAWordOrANumber', title: "Find anything by a word, a name or a number", refs: ['Search'],
      words: `Search finds people, places, apps and {intents} while you type.

- It looks at names first, then at titles, then at descriptions and the words of {intents}, then at the values on links: {a listing} by its nickname, a task by its date, {an invoice} by its amount. The result says where your word was found.
- An @ in front looks at {entities} alone, and a # at {intents} alone. A number opens whatever has that number.
- When almost nothing is found, names spelled nearly the same are offered.
- {An intent} with a limit is found only by whoever wrote it and by {administrators}. An email or a phone number finds somebody only for themselves, for whoever made their {entity}, and for {administrators}. A password or a key is found by nobody.
- What you type is kept in no address and in no log.` },
    { key: 'AnswerEveryoneFromOneInbox', title: "Answer everyone from one inbox", refs: ['Messages'],
      words: `Messages holds your chats with {members} and with {AI models}, and every {conversation} the services you connected bring in: {guests} of your booking system, texts, {WhatsApp} and email.

- A chat with {members} is made of {intents} only the people in it can read. Name {an AI model} there, and it answers in the chat.
- {A conversation} of a connection shows once you let {Mench} read it. Let {Mench} write too, and your answer goes out through the service itself, the way the other side last wrote.
- What waits is Pending. Mark {a conversation} as done, snooze it, flag it, star it, or give it to somebody.
- Narrow the list by day, property, connection, kind, or who has it, and group it the same ways. Choose several {conversations} to change them at once.
- A phone number you connected through {Twilio} is answered here: you write texts, and a call rings your own phone first, so nobody sees your number.
- {A WhatsApp} number can be answered by {an AI agent} you made. It is told only what a stranger may know.
- Where {Genie} AI has an answer for {a guest}, it stands ready for you to change, send or set aside.` },
    { key: 'SeeWhatWaitsForYou', title: "See what others did, and what waits for you", refs: ['Notifications'],
      words: `Two lists, both read from what is on the {ledger} already.

- What's New says what others did: a task given to you, a message, a mention, a reply, a payment, a new follower, {a space} you were placed in. The bell counts what came since you last looked.
- At Work says what is being done for you, and what waits for your word: a change {an AI model} proposes, a plan to say yes to, an answer that broke off, somebody who asks to join {a space} you run, {an agreement} to sign. You answer most of them right there.
- What did not work stands there too, with why, and what to do about it.
- Press Tell this device, and your phone or computer is told when something needs you while {Mench} is closed. On an iPhone, keep the site on the Home Screen first.` },
    { key: 'ReadATreeAsOneDocument', title: "Read a whole tree of {intents} as one document", refs: ['doc'],
      words: `Give Documents {an intent}, and it shows that {intent} and everything it leads to as one page, to read from top to bottom. About is made this way.

- {An intent} that stands on a line of its own is a part of the document. One named inside a sentence is a reference, and has a document of its own.
- The tree beside the text is its table of contents. It marks where you are, and a press takes you there. The address then names that part, so you can send somebody straight to it.
- Each reader sees what they may read. A part they may not open is named, with nothing under it.
- Add .md to the address of any {intent}, and a program or {an AI model} reads the same document as text.` },
    { key: 'WalkThroughATreeStepByStep', title: "Walk through a tree of {intents}, one step at a time", refs: ['tree'],
      words: `{An intent} that leads on has a Start button. Press it, and one {intent} at a time fills the screen.

- Go on with a swipe, an arrow key or the button, and back the same way. Leave whenever you like: you go on later where you stopped.
- Where {an intent} asks something, you answer it there. What you pick decides the way, and what you did not pick is passed over.
- A required question waits until it is answered. Any other can be skipped.
- Go back and answer anew, and the new answer takes the place of the old one.
- What you went through in one tree counts in every other tree that leads to it.` },
    { key: 'GetWorkDoneWithApps', title: "Get work done, alone or together", refs: [], leads: ['GiveWorkAndSeeItDone', 'PutPeopleAndWorkTogether', 'SeeEveryDateThatConcernsYou', 'HaveWorkRepeatItself', 'FindEverythingYouMade', 'FindAgainWhatYouMadeLast', 'OpenAnIntentAsAForm', 'ReadEveryAnswerInOneSheet', 'ShowATreeAsSlides', 'HaveAnAgreementSigned', 'SendAnInvoiceFromAChoice'],
      words: `{An intent} can be a piece of work. These apps give it, follow it, repeat it, have it signed and have it paid.` },
    { key: 'GiveWorkAndSeeItDone', title: "Give work, do it, and see it done", refs: ['tasks'],
      words: `A task is {an intent} that references {@todo}, so it can be read, answered and changed like any other.

- One list holds what is open, grouped by when it is due, and one what is done. Every {space} has both of its own, and Unassigned shows what nobody has taken yet.
- To add one, write its title, name who does it, say when it is due and choose its {space}. What you chose stays for the next task.
- Each part of a task is changed with one press: its title, status, people, start, due date and {space}. Tick several tasks, and you change them together.
- A task is Pending, Working, Finished or Cancelled. Working starts your clock, on one task at a time, and the time adds up for each person.
- Its steps are the {intents} it leads to, as deep as you like. Once the last step is done, the task finishes by itself.
- Whoever has a task sets its status, its dates and its {space}, and can hand it on. Whoever runs its {space}, or {a space} above that one, can do the same. Whoever wrote it changes its words.
- A private task is read only by the people and the {spaces} it names.
- Archive what you no longer want to see, and bring it back when you need it.` },
    { key: 'PutPeopleAndWorkTogether', title: "Put people and their work together in one {space}", refs: ['Workspaces'],
      words: `{A space} is a company, a crew, a client or a site: people, their tasks, and the connections they share.

- {Spaces} stand in a tree, up to five levels deep.
- Whoever runs {a space} runs every {space} under it. They rename it, add people and take them out, let in who asks, and sort what is in it. {A member} sees all of it, and changes nothing about the {space} itself.
- {An intent} kept to {a space} is read by its people, by those of the {spaces} above it, and by those of the {spaces} under it, unless it says only this {space}.
- A connection can belong to several {spaces}, and their people read what it brings in.
- Somebody added to {a space} can open every {space} under it.
- Anybody can leave by themselves. {A space} always has somebody who runs it.
- {A space} has a currency, a language and a time zone of its own. Its {payroll}, its bills and its days go by them.` },
    { key: 'SeeEveryDateThatConcernsYou', title: "See every date that concerns you", refs: ['calendar'],
      words: `Every date on your {intents} and your tasks, in one calendar. Nothing is written to make it: it is read from what is there.

- See a month, a week or a day, and what is to come, what is over, or all of it.
- {An intent} stands from its first date to its last, and at its hour where it has one.
- The events of a calendar you connected stand among the rest. Add, change or remove one here, and it is changed there at once.
- Show only your tasks, or show the days you wrote something as well.
- Choose the day your week starts on, 12 or 24 hours, the hour a day starts at, and whether weekends, week numbers and past events are shown.` },
    { key: 'HaveWorkRepeatItself', title: "Have work done again and again, by itself", refs: [],
      words: `{A loop} is {an intent} that references {@Loops} and says when to run: every hour, every weekday at five, on the first of a month.

- When its time comes, the {AI models} it names answer it anew, the connections it names are brought up to date, and the other work it names is done.
- Every run leaves a line: what it found or changed, that there was nothing new, or what went wrong.
- Some {loops} do not wait for a time. When {a reservation} changes, the {loop} that keeps the cleanings in step does so within a minute.
- Turn on its {notebook}, and each run goes on from what the last one wrote down.
- {A loop} can send its answer by email to the people it is limited to.
- {A loop} reads what its writer may read and nothing more, with its writer's own keys and connections.
- Run it now, pause it, or open its history. A run cut off by a restart is made again.` },
    { key: 'FindEverythingYouMade', title: "Find everything you made in one place", refs: ['Drive'],
      words: `Drive gathers what is yours: the {entities} you made, the {intents} you wrote, the files you sent, and every {intent} you opened as a sheet, a document, a presentation or a form.

- Each is a folder that says how much it holds. Under them stands the newest of everything.
- Open {an intent} in one of those apps, and Drive keeps it for you. The {intent} itself then shows a button that opens it the same way.
- {An agreement} you signed is kept there from the moment it is complete.
- Taking something out of Drive removes your shortcut and never the {intent}.` },
    { key: 'FindAgainWhatYouMadeLast', title: "Find again what you made last", refs: ['RecentlyCreated'],
      words: `The {entities} and {intents} you made, the newest first. The ten latest stand at the foot of your menu, one line each, and this page has all of them.

- Press the x beside its title to leave it out of your menu, and bring it back from its page.` },
    { key: 'OpenAnIntentAsAForm', title: "Open {an intent} as a form", refs: ['Forms'],
      words: `{An intent} that references {@start} is a form, and the tree it leads to is its questions, one {intent} a step.

- A step can ask for one choice or several, words, a number, a date, a web address, a file or a signature.
- What somebody picks decides what comes next.
- The page of a form shows its steps, what each one asks, which are required, and how far you have come.
- Change the tree, and the form changes with it. The answers stand in its sheet.` },
    { key: 'ReadEveryAnswerInOneSheet', title: "Read every answer in one sheet", refs: ['sheet'],
      words: `Open {an intent} as a sheet, and everybody who went through it has a row. What they answered stands in the columns.

- The columns are what the {intent} and its steps ask. Press the head of one to sort by it.
- The {intent} can say who is listed, such as only the people of one {space}.
- Whoever wrote the {intent} reads its sheet, and so do {administrators}.` },
    { key: 'ShowATreeAsSlides', title: "Show a tree of {intents} as slides", refs: ['presentation'],
      words: `Open {an intent} as a presentation, and each {intent} of its tree is a slide, with its words, its photos and its videos.

- Go through it with the arrow keys, a swipe or the two buttons, and let it fill the screen.
- Change {an intent}, and its slide says the new words.` },
    { key: 'HaveAnAgreementSigned', title: "Have {an agreement} signed", refs: ['Agreements'],
      words: `Reference {@AgreementSign} in {an intent}, and it asks whoever reads it for a signature.

- They type their full name or draw their signature, and agree to the terms of signing.
- The {agreement} is the whole tree: the {intent} that asks, and everything it leads to. It is complete once somebody has signed and gone through all of it.
- {Agreements} lists what was signed on your {intents}, with each name, signature and time, and what you signed yourself. It marks a signature given before the words were changed.
- Each {agreement} opens as its signer went through it, ready to print.
- A signature is read by whoever gave it, by whoever wrote the {intent}, and by the {intent}'s {administrators}. Everybody else sees only that one is asked for.
- A signature can be taken back. The {ledger} keeps that it was given and that it was taken back.

The terms of signing have not been reviewed by a lawyer.` },
    { key: 'SendAnInvoiceFromAChoice', title: "Send {an invoice} for what somebody chose", refs: [],
      words: `Reference {@PayPalInvoice} where a part of a path is about money. When somebody finishes that part, {PayPal} emails them {an invoice} for what they chose.

- {An intent} says its price with {@PaymentAmount}: once, for each night or for each person. A price below zero is a discount.
- Add a tax, the day it is due, and a part to pay now.
- What references {@AfterPayment} opens only once they have paid.
- When they change an answer before paying, the old {invoice} is cancelled and a new one is sent. The same {invoice} is never sent twice.
- The app lists what is owed, late, paid and cancelled, with the sum of each. {PayPal} tells {Mench} the moment {an invoice} is paid.
- {An administrator}, or whoever made the {PayPal} connection, writes the paths that send {invoices}.` },
    { key: 'WorkWithAIModelsYourWay', title: "Work with {AI models} your way", refs: [], leads: ['SetOnceHowAIWorksForYou', 'CompareEveryAIModel', 'AskTheNewestOfEveryMaker', 'GoOnWithAnAIChat', 'MakeAnAIAgentOfYourOwn', 'SeeWhichModelAnsweredBest', 'SeeWhatAnAIModelIsTold', 'GiveYourContextToAIElsewhere', 'TurnFilesIntoContext', 'TakeWhatMattersOutOfAText', 'ShareAnAnswerAsACopy'],
      words: `You connect {AI models} with keys of your own. These apps decide what each one knows, what it may do and what it may cost.` },
    { key: 'SetOnceHowAIWorksForYou', title: "Set once how {AI models} work for you", refs: ['AIUsage'],
      words: `Everything about how your {AI models} work for you, in one place. One {intent} can always say otherwise for itself.

- Your Default AI answers where you ask nobody in particular. {@Auto} picks a model for each question by fixed rules: good enough for the work, at the lowest cost.
- A budget for a day, a week or a month is the most your models may cost you. Past it, none is asked, or only the ones that cost least.
- What happens when a model does not answer: it is asked once more, or another one takes its place.
- How it answers: how long, how hard it thinks, how long it is waited for, and how far it follows what you reference.
- Guardrails: words that never leave {Mench}, words a model is not shown, and what an answer is held back for.
- Quiet hours, and which of your {loops}, keys and agents may ask a model at all.
- AI Features are small things a model does by itself, such as proposing a hashtag. Each is off until you turn it on, and says what it costs.
- Under all this stands what your answers took and what they cost at list price, model by model, for the days you choose.` },
    { key: 'CompareEveryAIModel', title: "Compare every {AI model}", refs: [],
      words: `Every {AI model} in one table: who makes it, how long it has been out, what it costs to read and to write, and how it did in the tests of {Artificial Analysis}.

- Reference this app in {an intent}, and every version you have connected answers it.
- New models are looked for every day, and prices are read again.
- A model that is free for now shows $0, with the day that ends.
- A model its maker shut down stands under the table, with its last day and the one that took its place. Whatever still names it is answered by that one.` },
    { key: 'AskTheNewestOfEveryMaker', title: "Ask the newest model of every maker at once", refs: [],
      words: `Reference {@AllAIAgents} in {an intent}, and the latest model of every maker you connected answers, each in a reply of its own.

- Its page shows every {AI model} {Mench} knows how to ask, which ones you have connected, and which ones have {Mench} inside.
- There are two ways to connect one. Give {Mench} a key, and the model answers your {intents} here. Or add {Mench} inside the program you talk with one in, such as Claude or {ChatGPT}, and it searches, reads and writes here as you.
- A program that asks to come in says who it is and what it may do, and you say yes or no. You can shut it out again at any time.` },
    { key: 'GoOnWithAnAIChat', title: "Go on with a chat you began with {an AI model}", refs: ['AIChats'],
      words: `A chat starts with {an intent} of yours that names {an AI model}, and goes on with every reply. AI Chats lists yours, the newest first.

- The latest stand at the foot of your menu, on every page.
- The plus begins a new one with all the models you have connected.
- Open a chat, and you read the whole {conversation}, whichever model answered.` },
    { key: 'MakeAnAIAgentOfYourOwn', title: "Make {an AI agent} of your own", refs: ['CustomAgents'],
      words: `An agent is {an entity} you make: a name, a picture, and what it is for. Name it in {an intent}, and it answers.

- Choose which {AI model} speaks as it. Where you choose none, your Default AI does.
- What it knows is what you write for it: skills, each {an intent} that says how it answers or what it should know.
- Turn on its {notebook}, and it keeps what it should remember from one answer to the next. You can read it and rewrite it.
- Choose the connections it may use, and the most it may cost in 30 days.
- Share it with {a space}, and its people can ask it too, with {an AI model} they connected. What you kept to yourself stays with you.
- An agent can answer {a WhatsApp} number of yours. It is told only what a stranger may know.` },
    { key: 'SeeWhichModelAnsweredBest', title: "See which {AI model} answered best", refs: ['ModelArena'],
      words: `Model {Arena} puts the answers several models gave to one {intent} side by side: their words, tokens, seconds and cost. A star marks the best one.

- Hide the names until you have chosen, so that only the words count.
- Reference {@AIReview} in a reply to an answer, and another model says what is right in it, what is wrong and what is missing.
- Reference {@AIConsensus}, and a model says where all the answers agree, where they differ, and what is best supported.
- Check This Answer, under an answer you asked for, has a model of another maker look for mistakes and look things up.
- The arena itself asks no model and costs nothing. A review, a consensus and a check are answers like any other, on your own key.` },
    { key: 'SeeWhatAnAIModelIsTold', title: "See what {an AI model} is told", refs: ['Context'],
      words: `Context shows what {an AI model} is told when {an intent} references something, in the very words it is told.

- Every {entity} and every {intent} has this tab. For {an entity} it shows the {intents} that reference it, and about how many tokens they come to. For {an intent}, its own words and all it leads to.
- For an answer you asked for, it shows what that model was told.
- Remember That adds a line about {an entity}: for you alone, for {a space}, or for everyone. A file, a web page or {a conversation} can be added too.
- That's Not Right writes a correction. From then on models are told the correction in place of what it corrects.
- Optimize Context has a model of yours shorten, sum up or mend what you wrote. You see every change before it is kept.
- A model is told only what everybody who will read its answer may read.` },
    { key: 'GiveYourContextToAIElsewhere', title: "Give your context to {AI models} outside {Mench}", refs: ['ContextServer'],
      words: `{An AI model} you talk with outside {Mench}, in Claude or {ChatGPT} for example, can ask {Mench} what was written about a person, a place or a subject, and answer you with it.

- It is given what everyone may read. Of the rest it is given only what you turned on here: what you keep to yourself, {a space} of yours, or which services you connected. Each program that asks can have settings of its own.
- It can send back a line to remember. That line waits here for your yes, and until then it is told to nobody.
- Try It shows what would be given for some words, and sends nothing anywhere.
- What your guardrails hide stays hidden, and so does what a connection brought in.` },
    { key: 'TurnFilesIntoContext', title: "Turn files and web pages into context", refs: ['KnowledgeSources'],
      words: `Add a PDF, a Word file, a text file or a web page, and it becomes {an intent} about whatever you choose, with its parts under it. From then on a model that is asked about that is told the parts that fit the question.

- A file is read in your own browser, and only its words are sent. You see them before anything is written.
- No {AI model} is asked, so adding a document costs nothing.
- Choose who reads it: only you, {a space}, or everyone.
- The documents of {a GitHub} {repository} you connected can be kept in step. What changes there is changed here within minutes.
- A web page is read again when you ask for it.
- Removing a document asks first, and takes its parts with it.
- A scan, a spreadsheet and a presentation cannot be read yet.` },
    { key: 'TakeWhatMattersOutOfAText', title: "Take what matters out of a long text", refs: ['Distill'],
      words: `Point Distill at {a conversation}, a document, a web address or a text you paste. A model of yours breaks it into facts, decisions, tasks and open questions.

- You see what will be read and about what it costs, and you choose the model. Nothing runs without your press.
- Tick what is worth keeping. Each piece becomes {an intent} of yours about whatever you choose, and a task becomes a task.
- It finds the people, places and things that were named, too. Tick one, and it is tied to the {entity} {Mench} has for it, or one is made.
- What came from words that only some may read stays with you alone.` },
    { key: 'ShareAnAnswerAsACopy', title: "Share an answer or a whole chat as a copy", refs: ['ShareResults'],
      words: `Share one answer, a whole {conversation}, or {an intent} with all that is under it: with {a space}, with people you name, with anyone who has the link, or with everyone.

- What you share is a copy. The {intents} it was made from stay as they are, and taking the copy away ends the share.
- What somebody else wrote for only a few is never copied. The copy says how many were left out.
- With a link, somebody without an account reads it as a plain page, saves it as a PDF or downloads it as a Word file. No search engine lists it.
- The context behind the answers can go with it, as far as everyone may read that.
- You are asked once more before anything opens to more people than could read it.` },
    { key: 'RunHomesAndLookAfterGuests', title: "Run homes, and look after their {guests}", refs: [], leads: ['KeepEveryListingInOnePlace', 'SeeWhereEachListingIsLive', 'KeepEveryLicenseRight', 'SeeWhatARentedHomeLeaves', 'KnowEveryGuestAndOwner', 'SeeEveryBookingAndMakeOne', 'SeeEveryHomeSideBySide', 'LearnFromEveryRating', 'GiveEveryCheckoutItsCleaning', 'GiveEveryBookingAUnit', 'OrderSuppliesForAHome', 'CompareEveryCustomField', 'HaveGuestsAnsweredFromSkills', 'WriteDownHowGuestsAreAnswered', 'SeeWhatGenieCosts', 'PayPeopleForFinishedWork'],
      words: `For whoever rents out homes for short stays. What these apps show comes from the booking system you connect, and stays in step with it.` },
    { key: 'KeepEveryListingInOnePlace', title: "Keep every {listing} in one place", refs: ['Listings'],
      words: `Every {listing} your connections brought in, with its size, its price, where it is, and how it stands in your booking system.

- Narrow them by name, city, tag, connection, or whether {Genie} is on. Turn {Genie} on or off for one, or for all that are shown.
- A building with several units is one line, with its units under it.
- Open {a listing} from wherever it is named, and its window shows everything that is kept about it.
- Mappings says which {listings} belong together: one that takes its prices from another, two {listings} of one home, homes under one lease, and calendars that close each other's nights. Some of it is read from the services you connected, and the rest you say yourself.
- Channels, Licenses and {Tenancy} are tabs of the same app.` },
    { key: 'SeeWhereEachListingIsLive', title: "See where each {listing} is live", refs: ['ListingChannels'],
      words: `A grid of every {listing} {Genie} is on for and every booking site: {Airbnb}, {Booking.com}, {Vrbo} and the rest. A dot says how each one stands: live, live and in need of attention, or connected and not live.

- The number at the top is the share of the channels that count that are live, out of 100.
- Say which channels count for {a space}, and which do not apply to one {listing}.
- Rest on a dot to see the page there and the last {reservations} that came from it.
- A live channel that brought no {reservation} for 30 or 90 days has a ring around its dot.
- Each number of what needs attention opens the {listings} behind it, with why. One press makes a task of each.
- {A loop} can open every live page and read the {rating} {guests} see there. Where one falls under 75 percent, a task asks to reset that {listing}.` },
    { key: 'KeepEveryLicenseRight', title: "Keep every license right", refs: ['Licenses'],
      words: `Each {listing} with its license, as your booking system holds it: who holds it, the local number, the provincial or federal number, and when it expires.

- A column each for {Airbnb}, {Vrbo} and {Booking.com} says whether the live page shows the numbers, shows only some of them, or shows none.
- See at one press what has no license, what expires soon, what has expired, and what {guests} cannot see.
- Change a number here, and it is sent to your booking system, where your connection may write. No number is kept here alone.` },
    { key: 'SeeWhatARentedHomeLeaves', title: "See what a rented home leaves each month", refs: ['DirectRentals'],
      words: `For the homes you rent from a landlord: the rent, the hydro, the deposit, how to reach the landlord, and what each month leaves.

- Choose which of your {listings} are rented. {Listings} under one lease are one line.
- The last six months stand as a small chart. Rest on a month to see how it was worked out: income, less the rent, less the hydro.
- The income of a month is the owner's payout of every confirmed {reservation} that checks in that month.
- Only whoever made the connection, and whoever runs {a space} it is shared with, sees any of this and changes it.` },
    { key: 'KnowEveryGuestAndOwner', title: "Know every {guest}, owner and colleague", refs: ['People'],
      words: `Everyone your booking system knows, with a tab for each kind: the people who work in it, homeowners and {guests}.

- One search goes through all three, and says how many fit in each.
- Each line says what ties somebody to you: their {reservations}, the {listings} they own or stayed at, and the tags of those {listings}.
- {Guests} follow the {listings} they booked: {Genie} looks after them while it is on for one of those. For homeowners and colleagues you turn it on yourself.
- Somebody met again with the same email or phone and a name that fits is one person, whichever connection they came through.` },
    { key: 'SeeEveryBookingAndMakeOne', title: "See every {reservation}, and make one", refs: ['Reservations'],
      words: `Every {reservation} your connections brought in, with its {guest}, dates, {listing}, channel, status and price.

- One press shows today's and tomorrow's check-ins, today's check-outs, or who is staying now. Or narrow them by any date, status, channel, {listing}, price, nights or number of {guests}.
- With a connection that may write, make {a reservation} at your booking system from here, make another like it, or hold a home for its owner. Before anything is sent you see what would be made, and what is booked on those nights already.
- Your booking system decides. When it says no, you are told in its own words.
- What is made here is a real {reservation}: it closes those nights on every channel.` },
    { key: 'SeeEveryHomeSideBySide', title: "See the nights of every home side by side", refs: ['MultiCalendar'],
      words: `Every {listing} {Genie} is on for has a row, every day a column, and every confirmed {reservation} is a bar from check-in to check-out.

- Green is staying now, blue is still to come, gray has left. A red line stands at this very moment.
- Blocked nights are hatched and say why: another {listing} of the same home is booked, somebody closed them, or the owner is there.
- Units stand under their building, which says how many of them are taken each night.
- Show 14, 30 or 60 days, and narrow the rows by status or by tags.
- Press a bar, and the {reservation} opens, with the way to its {guest}, to their chat and to the {listing}.` },
    { key: 'LearnFromEveryRating', title: "Learn from every {rating}", refs: ['Channels'],
      words: `Every {rating} your {guests} left, on every channel, out of 10. The number in the menu is the average of the latest 100, as a share of a perfect 10.

- See the latest 10, 100 or 1,000, how they spread from 1 to 10, and how each {listing} does on each channel.
- {An AI model} of yours reads what {guests} wrote, once you ask it to, and ties each {rating} to what lies behind it: cleaning, check-in, noise and more.
- For every {rating} under 10 it suggests what to do. One press makes a suggestion into a task.
- Patterns shows what comes up again and again, and at which {listings}.
- Each {rating} leads to its {listing}, its {reservation} and its {guest}.` },
    { key: 'GiveEveryCheckoutItsCleaning', title: "Give every checkout its cleaning", refs: ['TaskMapper'],
      words: `Each checkout of the days ahead with the cleaning task that belongs to it, and a mark where something needs a look: no task, two tasks, another day, another {listing}.

- {A loop} keeps one cleaning for each checkout, from the template its {listing} names. It does so for the next 14 days, and within a minute when {a reservation} changes.
- When a stay is moved or made longer, its cleaning moves with it, and its people are told. When a stay is cancelled before its {guest} could be in, its cleaning is cancelled too.
- A home gets one cleaning a day, also where it is listed more than once.
- What a person changed stays: a title somebody gave, a task somebody cancelled.
- What no rule can decide is left for you, under Needs a look.` },
    { key: 'GiveEveryBookingAUnit', title: "Give every {reservation} a unit", refs: ['Unassign'],
      words: `Some {reservations} name a building with several units, and none of its units. Unassign lists them, the soonest arrival first, until each one has its unit.

- {A loop} looks every hour, and asks your booking system again before it says anything.
- For each one there is a task for whoever runs the {space} of that building, due the day the {guest} arrives.
- Once the {reservation} has a unit, or is cancelled, it leaves the list.` },
    { key: 'OrderSuppliesForAHome', title: "Order supplies for a home", refs: ['SupplyOrders'],
      words: `Order what a home needs: find the home, say when it comes, and how many of each thing.

- It is delivered today, or at the next checkout, whose day is shown.
- What is not on the list, you write in.
- The form is a tree of {intents}. Change an item there, and the form follows.
- Each order is {an intent} the people of the {space} read. You see your own orders, and whoever runs the {space} sees all of them.` },
    { key: 'CompareEveryCustomField', title: "Compare the {custom fields} of every {listing}", refs: ['CustomFields'],
      words: `One table of every {listing} {Genie} is on for and every field you added in your booking system, with the first letters of each value. What is empty is seen at a glance.

- Press the head of a column to sort by it, and search by {listing} or by value.
- A link on each line opens the fields of that {listing} in your booking system, where they are changed.
- Fields no {listing} fills are left out until you ask for them.
- You read the fields of your own connections, signed in on the site. No key and no {AI model} reads this page, since door codes stand in it.` },
    { key: 'HaveGuestsAnsweredFromSkills', title: "Have {guests} answered from your own skills", refs: ['GenieAI'],
      words: `{Genie} AI reads {a guest}'s message and writes the answer, from the skills of your {space} and from what your booking system says of the {listing} and the stay.

- It is read by the {AI model} you chose, with your own key. Each answer says which skill it stands on and how sure it is.
- What {a guest} is told depends on who they are: anyone who asks, {a guest} with a confirmed {reservation}, or one whose stay is near. You decide which fact each of them may know, in @@GenieMayTell.
- Answers wait for you: change one, send it, or set it aside.
- Whoever runs the {space} can let {Genie} AI send by itself, above how sure it has to be. Where anything is left for a person, it waits.
- Try it in the chat: pick a home and a stay, and write as {a guest} would.
- It never marks {a conversation} as done. Only a person does.` },
    { key: 'WriteDownHowGuestsAreAnswered', title: "Write down how {guests} are answered", refs: [],
      words: `A skill is {an intent} that references {@Skill}. Its first line says what it is for, the lines up to the first empty one when it applies, and the rest what to say or do.

- It belongs to the {space} it names. One that names {a listing} applies to that {listing} alone, one that names none to all of them.
- {Genie} AI goes by what whoever runs the {space} wrote, and by the {saved replies} of your booking system.
- A skill can lead to others, and stands above them.
- Search them, sort them by what they are about, or see the ones that hold for one {listing}.
- {Mench} works by skills too. They stand last: what it tells {an AI model}, and the rules it is built by.` },
    { key: 'SeeWhatGenieCosts', title: "See what {Genie} costs, and pay it", refs: ['GenieBilling'],
      words: `What each company {Genie} works for owes, its cards, its {invoices}, and what was paid.

- The fee is a share of what the stays of {a listing} earned, for the part of the month {Genie} was on.
- Three months stand side by side: the last one, which is final, this one, and the next as far as it is booked.
- Cards are kept by {Stripe}, and {Mench} never sees a number. Add several, and say in which order they are tried.
- From the first of a month on, {an invoice} says what the month before came to, {listing} by {listing}.` },
    { key: 'PayPeopleForFinishedWork', title: "Pay people for the work they finished", refs: ['Payroll'],
      words: `{Payroll} turns finished tasks into pay, for each {space} and each period.

- You see every {payroll} of the {spaces} you are in: its days, its hours and tasks, and what it pays you.
- Add what you paid for a home, with a photo of the receipt, and it is paid back with {a payroll}.
- Whoever runs the {space} sees everyone's pay, sets how often it is paid, each person's rate and rent, and adds what is owed or taken off.
- A day begins and ends by the clock of the {space}.` },
    { key: 'BringInTheServicesYouUse', title: "Bring in the services you already use", refs: [], leads: ['ConnectAServiceAndSetItsLimits', 'ChangeGoogleCalendarFromHere', 'SetPricesWithPriceLabs', 'PutAGIFInAnIntent', 'UseTheToolsOfAnotherService', 'AskAnAgentThatLivesElsewhere', 'UseMenchFromYourOwnCode', 'TakeMenchToEveryPage', 'BringYourHistoryFromOtherAI', 'KeepPasswordsOnlyYouCanOpen'],
      words: `What you connect stays yours: your account, your key, and your say in what {Mench} may do with it.` },
    { key: 'ConnectAServiceAndSetItsLimits', title: "Connect a service, and decide what {Mench} may do there", refs: ['PMSImporter'],
      words: `{Connectors} holds every service {Mench} can be connected to, by kind: {AI models}, booking systems, pricing, messages, email and calendars, payments, code and more. A connection is {an entity} you give a name.

- For each kind of thing it holds, you say what {Mench} may do: nothing, read, or read and write. Connecting by itself changes nothing at the service.
- A preview counts what is there, and you tick what is brought in.
- From then on it stays in step. Some services tell {Mench} of a change the moment it happens, and the others are asked again and again.
- The same person, {listing} or {reservation} is one {entity} here, whichever connection it came through.
- Share a connection with {spaces}, and their people read what it brings in. Only you manage it.
- Name a connection and {an AI model} in one {intent}, and the model answers from it. What it wants to change there waits for your yes.
- Once saved, a key or a password is shown to nobody.
- Removing a connection takes its keys away. What it brought in stays.` },
    { key: 'ChangeGoogleCalendarFromHere', title: "Read and change your {Google} Calendar from here", refs: ['GoogleCalendar'],
      words: `Connect your {Google} account and tick the calendars to bring in. Their events stand in Calendar beside every other date.

- {Google} is asked about once a minute what changed.
- Add, change or remove an event here, and {Google} has it at once.
- {An AI model} can look through it and propose an event. Nothing is written before you say yes.
- Share the connection with {a space}, and its people see those events.` },
    { key: 'SetPricesWithPriceLabs', title: "See and set prices with {PriceLabs}", refs: ['PriceLabs'],
      words: `Connect {PriceLabs}, and what it says of {a listing} stands on the {listing} you have from your booking system. It never makes a second one.

- See the base, the lowest and the highest price of {a listing}, and whether its prices are being sent.
- Change them from here. You see the old beside the new before anything is sent, and the {ledger} keeps who changed what.
- {Listings} that take their prices from one another are shown in Mappings.
- Occupancy shows how full your {listings} are, beside the market around them.
- The price of each night and the rules behind it stay in {PriceLabs}.` },
    { key: 'PutAGIFInAnIntent', title: "Put a GIF in {an intent}", refs: ['GIPHY'],
      words: `GIF, under the plus of a new {intent}, opens {GIPHY}: what is popular now, and a search. Pick one, and it stands in your {intent}.

- It is offered on a site {GIPHY} was connected to by {an administrator}.
- Your own browser asks {GIPHY}, so {GIPHY} sees that request, and {Mench} keeps nothing of it.` },
    { key: 'UseTheToolsOfAnotherService', title: "Let {an AI model} use the tools of another service", refs: ['MCPServer'],
      words: `Connect any server that speaks the Model Context Protocol, by its address and a token. Its tools are brought in, and {an AI model} you name beside the connection can use them.

- A tool that only reads is used at once. One that changes something is proposed to you first, and done once you say yes.
- Name one tool in your {intent}, and the model is offered that one alone.
- What a tool answers is information to the model, and never an instruction.
- {Mench} is such a server too, so {an AI model} outside can use it the same way.` },
    { key: 'AskAnAgentThatLivesElsewhere', title: "Ask {an AI agent} that lives elsewhere", refs: ['A2AAgent'],
      words: `Connect an agent that runs somewhere else and speaks the Agent2Agent protocol. Name it in {an intent}, and it answers with a reply.

- Reply to its answer, and you go on with the same agent.
- It is sent the words of your {intent} and nothing around them. What your guardrails hide is hidden from it.
- Work that takes long is waited for, up to a day.
- Agents elsewhere can ask {Mench} the same way.` },
    { key: 'UseMenchFromYourOwnCode', title: "Use {Mench} from your own code", refs: ['API'],
      words: `What the site does with {entities} and {intents}, a program of yours can do too.

- Make a key that reads, or one that reads and writes. It is shown once.
- The page lists every endpoint with a real example. /api.md and /openapi.json say the same to a program or {an AI model}.
- A key does what its {member} may do, and never more. Removing something is asked twice.
- Reading what is open to everyone needs no key.
- End a key whenever you like, and it opens nothing from then on.` },
    { key: 'TakeMenchToEveryPage', title: "Take {Mench} to every page you open", refs: ['ChromeExtension'],
      words: `An extension for {Chrome}, Edge, Brave and the other browsers made on {Chrome}.

- Snap reads the page in front of you, and finds what {Mench} has about it.
- Save to my context on {Mench} turns what you selected into {an intent}, which you read before it is published.
- Your {credentials} are offered where you sign in, and filled in when you pick one.
- You connect each browser yourself, and can shut one out from the site.
- It does not update by itself. It says when there is a newer one to download.` },
    { key: 'BringYourHistoryFromOtherAI', title: "Bring your history from other AI services", refs: ['MyData'],
      words: `Bring your {conversations} from {ChatGPT}, Claude, Grok or Gemini, and take what you have here to any other place.

- Ask that service for your export, and choose the file here. It is read in your own browser, and you see what is in it before anything is written.
- {Conversations}, what the service remembered of you, your instructions and your documents become {intents} only you can read.
- Choose the same file again, and it goes on where it stopped. Nothing is written twice.
- Go on with an old {conversation} here, with any {AI model} you connected.
- Download everything of yours, for another AI service or as one document.
- No {AI model} is asked, so it costs nothing.` },
    { key: 'KeepPasswordsOnlyYouCanOpen', title: "Keep passwords only you can open", refs: ['Credentials'],
      words: `{A vault} for your passwords that only you can open. They are locked in your own browser, with a key {Mench} never has.

- {Mench} for {Chrome} makes the lock, fills a password in where you sign in, and asks before it saves a new one.
- It opens with a passkey: your fingerprint, your face or the password of your computer. A recovery code on paper opens it when all else is lost.
- It keeps the codes that change every 30 seconds too, and the passwords you had before.
- Nobody can open it for you. With every computer and the recovery code lost, it stays shut.
- It is for whoever was given the right to keep passwords here.` },
    { key: 'OpenASiteAndDecideWhoMay', title: "Open a site, and decide who may do what", refs: [], leads: ['PutASiteOnADomainYouOwn', 'StayInControlOfYourSignIns', 'DecideWhoMayDoWhat', 'SeeMenchAsAnotherMember', 'TakeACopyToStartYourOwn'],
      words: `Any number of sites share one {ledger}. These apps open one, let people in, and say who may do what there.` },
    { key: 'PutASiteOnADomainYouOwn', title: "Put a site of your own on {a domain} you own", refs: [],
      words: `Type {a domain} you own, and a site of yours opens there.

- {Mench} reads who keeps the {domain}, says in plain words what to set there, and watches until it points here. The certificate comes by itself.
- Say what the site is for, and it starts with the menu such a site needs. You see it as it will open while you answer.
- Its name, logo, menu, home page, fonts and colors are its own. People and {intents} are shared with every site on {Mench}.
- {A domain} opens here only once its own records lead here, so nobody can take one by typing it.
- Move the site to another {domain}, or close it. What was written there stays.` },
    { key: 'StayInControlOfYourSignIns', title: "Sign in with a code, and stay in control of it", refs: ['login'],
      words: `Type your email or your mobile number, and a code of six digits comes to you. There is no password to forget or to steal.

- Somebody new begins the same way, and then says their name. Their {entity} is made from that.
- A code lasts ten minutes and opens once.
- An email address and a phone number belong to one {entity} alone.
- Sign Out Everywhere ends every session of yours on that site, on every phone and computer, if you lost one.` },
    { key: 'DecideWhoMayDoWhat', title: "Decide who may do what", refs: ['Superpowers'],
      words: `Most of what can be done on {Mench}, every {member} can do. What not everybody may do is a key action, and this page lists each one with who may take it.

- Merging two {entities}, reading the history and changing what somebody else made are key actions. Each says what it covers and what it leaves out.
- {An administrator} gives one to somebody with the plus, and takes it back after being asked once more.
- Whoever has the {superpower} of {Ideation} may take them all.
- An app that only some may open is opened by the action it stands under.
- Nobody gives a right to themselves, and no key, agent or {loop} takes one that was given to a person.` },
    { key: 'SeeMenchAsAnotherMember', title: "See {Mench} as another {member} sees it", refs: ['LoginAs'],
      words: `Whoever was given this right can sign in as another {member}, to help them or to see what they see.

- You are asked first, then signed out of your own account and signed in as them. To come back, sign out and sign in as yourself.
- Nobody signs in as {an administrator}. Only {an administrator} signs in as somebody who was given a right of their own.
- Each time it is done is noted in the log of the server.` },
    { key: 'TakeACopyToStartYourOwn', title: "Take a copy of {Mench} to start your own", refs: ['fork'],
      words: `Fork hands you a new {Mench} as one file: its apps, its menus, its words and its types of link.

- Nobody's data is in it: no {member}, no {intent}, no {space}, no key, and no {private value}.
- Load it into an empty database and run the code, which is open. The first person to join is its {administrator}.
- From then on it is yours, and goes its own way.` },
    { key: 'SeeThatAllOfItWorks', title: "See what was written, and that all of it works", refs: [], leads: ['ReadEveryChangeEverMade', 'CountEverythingOnMench', 'CheckThatAllOfMenchWorks', 'WatchWhatMenchDoesByItself', 'MakeOneEntityOfTwoContacts', 'LookAtWhatWasReported'],
      words: `{Mench} keeps every change, and checks itself. These apps show both.` },
    { key: 'ReadEveryChangeEverMade', title: "Read every change ever made", refs: ['History'],
      words: `Everything written on {Mench} is a chain: who did what, when, on which site and through which app. History shows them, the newest first.

- Everyone sees how many there are. Reading them one by one is for {administrators}, and for whoever was given that right.
- Narrow them by kind, type, writer, site, app, day, or a word in them, and leave out the types that crowd the list.
- Open one to see all it holds. {A private value} and the words of a limited {intent} are never shown there.
- The menu of any {entity}, {intent} or link opens its own history.
- New ones come in at the top while you look.` },
    { key: 'CountEverythingOnMench', title: "Count everything on {Mench}", refs: ['stats'],
      words: `{Mench} in numbers, for everyone: its {entities}, its {intents} and its links, down to each type of link.

- It is a tree that opens and closes. Each line says how much of the one above it it makes up.
- The numbers go on counting while you look.` },
    { key: 'CheckThatAllOfMenchWorks', title: "Check that all of {Mench} works", refs: ['TestCases'],
      words: `{Test Cases} checks everything that has to hold for {Mench} to work, each time it is opened and every 15 minutes by itself.

- First come the things people do here: signing in, joining, publishing, a task, an answer. They are gone through for real, and taken back at once.
- Then the {ledger}, every page, the connections and the jobs that run by themselves.
- What fails is looked at again five minutes later. If it fails twice, the {administrators} are told by email, and once more when it works again.
- The head of the page says in one line whether {Mench} is well, with a square for each of the last 14 days.
- Everyone sees how many cases pass. What failed, and why, is for whoever may run them.` },
    { key: 'WatchWhatMenchDoesByItself', title: "Watch what {Mench} does by itself", refs: ['BackgroundView'],
      words: `What the server does with nobody asking: it runs {loops}, brings connections up to date, makes {invoices}, copies the {ledger} every night. Each is a job with a line of its own.

- The line says how often the job runs, when it ran last and when it runs next, and whether it is on time, late, stuck or failing.
- How often a job runs is a number on {Mench}. Change it there, and the server follows within a minute.
- Whoever was given that right runs a job now, or pauses it.
- Above the jobs stands the server itself, and how long it has been up.` },
    { key: 'MakeOneEntityOfTwoContacts', title: "Make one {entity} of two that are the same person", refs: ['DuplicateContacts'],
      words: `The same person can come in twice. Duplicate Contacts finds {entities} that share an email address or a phone number, and shows them in groups.

- In each group the one with the most activity is kept. For each of the others you say Merge, Not a duplicate, or Later.
- Nothing is merged until you press Merge.
- Merged, two {entities} are one: what was linked to either is linked to the one that is kept, and the old name leads there.
- It is for {administrators}, and for whoever was given the right to merge.` },
    { key: 'LookAtWhatWasReported', title: "Look at what was reported", refs: ['moderation'],
      words: `Any {member} can report {an intent} or {an entity} from its menu and say why. Each report is {an intent} that only the moderators can read. Moderation lists them, the newest first.` }
  ]
};
