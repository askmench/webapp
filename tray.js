// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 22 December 2026: "Every single note and source must be on-chain and not referenced in the codebase ... Everything,
   at all times, is consistently referenced on-chain and controlled by the data that's on-chain."

   So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /** In whose name they are written: 'Shervin' once he has read them, '' for the site itself. */ by: '',
  // the icons the page drew by their names alone: each a source like the eighty-four the ledger held, its cover the picture drawn
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    ['trash', 'Delete'], ['user-plus', 'Add a person'], ['spinner', 'Working'], ['reply', 'Reply'], ['triangle-exclamation', 'Warning'],
    ['magnifying-glass', 'Magnifying glass'], ['wand-magic-sparkles', 'AI at work'], ['thumbtack', 'Pin'], ['warning', 'Caution'], ['pen', 'Edit'],
    ['print', 'Print'], ['upload', 'Upload'], ['plug', 'Connection'], ['house', 'House'], ['door-open', 'Open door'],
    ['arrow-up-right-from-square', 'Open elsewhere'], ['globe', 'Globe'], ['rotate', 'Refresh'], ['id-card', 'Identity card'],
    ['arrows-rotate', 'Sync'], ['paper-plane', 'Send'], ['book', 'Book'], ['user-gear', 'Settings of a person'], ['share-nodes', 'Share'],
    ['toggle-off', 'Switched off'], ['users', 'People'], ['file-lines', 'Document'], ['file-arrow-up', 'File up'], ['xmark', 'Close'],
    ['scale-balanced', 'Weigh'], ['magnifying-glass-chart', 'Analysis'], ['table-columns', 'Columns'], ['layer-group', 'Layers'],
    ['share-from-square', 'Share out'], ['rotate-left', 'Turn back'], ['file-arrow-down', 'File down'], ['code-fork', 'Fork'],
    ['download', 'Download'], ['badge-percent', 'Discount'], ['browser', 'Browser'], ['arrow-up', 'Up'], ['right-to-bracket', 'Enter'],
    ['tag', 'Tag']
  ].map(([icon, name], i) => ({ handle: 'Icon' + icon.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(''), name, cover: 'far fa-' + icon, bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 85 + i]] })).concat([
    // what a document shows under a source a note references (apps/44348.js; Shervin, 22 December 2026, 3:52 pm)
    { handle: 'SourceList', name: 'Source List', cover: 'far fa-list-ul', under: [['Interface']],
      bio: 'Reference this in a note, and Documents shows, under each source the note references on a line of its own, the sources that one lists: each with its picture, its name and what it is, as the ledger has them at that moment.' }]),
  /** @type {any[][]} */ links: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    // talking with an AI through replies (conversation.js; Shervin, 22 December 2026, 1:27 pm: "one conversation that never loses its thread")
    { key: 'ShowAConversationFromItsFirstNote', title: 'Show an AI the whole conversation a reply belongs to, from its first note on', when: 'When a note that asks an AI is a reply: what was said before it, oldest first.', refs: ['AIApps', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
{{each notes}}
{{if gap}}
({{gap}} more came here, and are not shown.)

{{end}}
#{{note}} by @{{by}}{{if you}} (you){{end}}{{if answers}}, a reply to #{{answers}}{{end}}{{if short}}, shortened{{end}}:
{{if hidden}}
(Kept to other readers than this reply, so its words are not shown.)
{{else}}
{{words}}
{{end}}
{{if parts}}
Its parts{{if about}}, of which the reply after it is about #{{about}}{{end}}:
{{end}}
{{each ideas}}
- #{{idea}}: {{says}}
{{end}}

{{end}}
{{if files}}
Attached from this conversation, before anything the note itself shows:
{{files}}
{{end}}` },
    { key: 'GoOnWithAConversation', title: 'Go on with a conversation as one person would, and never lose its thread', when: 'When a note that asks an AI is a reply, after the rules every answer is told.', refs: ['AIApps', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
The note is a reply. What was said before it is shown first, from the first note on. Go on with that conversation:
- Answer what the reply says or asks, with all that came before in mind. What was decided stands until somebody changes it, and a correction holds from then on.
- The notes marked (you) are your own. Build on them, and where you now see something differently, say so.
{{if about}}
- The reply is about #{{about}}, one part of a longer answer. Answer about that part.
{{end}}
- Do not say again what has been said, unless you are asked to.
- Be as long as the reply calls for, and no longer. To a thank-you, or a remark that asks for nothing, one friendly sentence is the whole answer: give it as the title, and leave the summary and the ideas empty.` },
    { key: 'MakeOnlyWhatAReplyAsksFor', title: 'Make a picture or a video again only when a reply asks for one, and change the one there is', when: 'When a note replies in a conversation that holds a picture or a video an AI made.', refs: ['MakePicture', 'MakeVideo', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
An AI made this in the conversation, and it is shown to you: {{made}}. Making a picture or a video costs the member money every time, so first see whether the reply asks for one.
- It asks for nothing to be made (a thank-you, an opinion, a question about what is shown): answer in words, and leave "pictures" and "videos" empty.
{{if pictures}}
- It asks for a picture to be changed: ask for one in "pictures", and say three things of it. "from": the @name of the picture to change. "change": what is to be different, and what stays as it is. "prompt": the whole picture as it should look then, in detail, for a picture model that has not seen the first one.
{{end}}
{{if videos}}
- It asks for a video to be changed: the same three things, in "videos".
- It asks for a video to go on: one in "videos", with "from", with "extend" in place of "change": what happens next, with "seconds": how long the added part is, and with "prompt": the whole video in detail.
- It asks for a picture to move: one in "videos", with "from": the @name of the picture, "change": what happens in it, and "prompt".
{{end}}
- It asks for another one, and not for a change: ask for it without "from".` },
  ],
  // About, as one tree of notes (Shervin, 22 December 2026, 3:52 pm)
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: [
    { key: 'about', title: 'See what Mench is: one place where people and AI models work from the same notes',
  words: `Mench is an open-source social network for ideas that matter. Every idea is a note. Every person, team, place, app and AI model is a source. Links join them. What you write once, people and AI models can answer, follow and build on.
This page is made of the same parts: each heading is a note, and each note leads on to more. Press one in the tree to go there, or read from top to bottom.`,
  refs: ['MENCH'],
  leads: ['SeeWhatPeopleMakeWithMench', 'LearnTheFewPartsOfMench', 'TakeYourFirstSteps', 'WriteNotesThatLeadSomewhere', 'AskAnyAIModel', 'TellEveryAIModelTheSameContext', 'DecideWhoReadsWhat', 'GetWorkDoneAsATeam', 'MakeMenchYourOwn', 'BuildOnMench', 'KnowWhoStandsBehindMench'] },

    /* ---------- what for ---------- */
    { key: 'SeeWhatPeopleMakeWithMench', title: 'See what people make with Mench',
  words: `The same few parts make very different things.`,
  leads: ['GiveEveryIdeaAnAddress', 'LeadPeopleOneStepAtATime', 'PutOneQuestionToManyAIModels', 'GatherPeopleAroundWhatMatters', 'RunATeamWhereItTalks', 'KeepWhatYouMake'] },
    { key: 'GiveEveryIdeaAnAddress', title: 'Give every idea an address of its own',
  words: `A note is not lost down a feed. It has one name and one address, the same on every site that runs on Mench. Link to it, answer it and build on it, years later.`,
  refs: ['posts', 'Search'] },
    { key: 'LeadPeopleOneStepAtATime', title: 'Lead people one step at a time',
  words: `Join notes into a path: a course, a guide, a sign-up. Readers take one step at a time, you decide what comes next, and a sheet shows you what everyone answered.`,
  refs: ['Forms', 'sheet'] },
    { key: 'PutOneQuestionToManyAIModels', title: 'Put one question to many AI models',
  words: `Ask several AI models in one note. Each answers in the open and in the same shape, so whoever reads the note can compare them, idea by idea.`,
  refs: ['AIModels', 'ModelArena'] },
    { key: 'GatherPeopleAroundWhatMatters', title: 'Gather people around what matters to you',
  words: `Follow someone, and what they write comes to you. Under every note people reply, like and save. Open a note to everyone, or only to the group you name.`,
  refs: ['Follow', 'Messages'] },
    { key: 'RunATeamWhereItTalks', title: 'Run a team in the place where it talks',
  words: `A note can be a task with a date, a form, an agreement to sign, or a rule that people and AI models both follow. The work and the talk about it stay together.`,
  refs: ['Workspaces', 'calendar'] },
    { key: 'KeepWhatYouMake', title: 'Keep what you make',
  words: `Your notes are plain text in an open format. Take them with you whenever you like, run Mench under your own domain, or start a Mench of your own.`,
  refs: ['MyData', 'fork'] },

    /* ---------- the parts ---------- */
    { key: 'LearnTheFewPartsOfMench', title: 'Learn the few parts Mench is made of',
  words: `One ledger, two signs, four kinds of link. Know these, and you know all of Mench.`,
  leads: ['SayOneThingInANote', 'NameAnyoneAndAnything', 'JoinThemWithLinks', 'WriteEverythingOnOneLedger', 'SeeWhatOneChainHolds', 'RenameWithoutBreakingALink', 'SeeAllThatIsLinked', 'LookUpTheWordsMenchUses'] },
    { key: 'SayOneThingInANote', title: 'Say one thing in a note, and give it a # name',
  words: `A note is plain text. Its first line is its title and says what the note is for. Its name is made from that line: “How to brew filter coffee” becomes #HowBrewFilterCoffee. A # name belongs to one note and no other.`,
  refs: ['posts'] },
    { key: 'NameAnyoneAndAnything', title: 'Name anyone and anything with an @',
  words: `A source is whoever or whatever can be named: a person, a team, a company, a place, a website, an app, an AI model, a language, a photo, even a field such as Email. Each has one handle, a picture and a page of its own.`,
  refs: ['users'] },
    { key: 'JoinThemWithLinks', title: 'Join them with four kinds of link',
  words: `A link joins two things. With notes and sources there are four directions, and one kind of link for each. Every kind has its types, and a type is a source too, so a new one needs no new code.`,
  refs: ['links', 'SourceList'] },
    { key: 'WriteEverythingOnOneLedger', title: 'Write everything on one ledger, and erase nothing',
  words: `Every note, source and link is one record, called a chain. Each is written after the one before it and is never changed. An edit is a new chain, and a removal is a chain that voids an earlier one, so it is always known who wrote what, and when.
Three tables hold everything as it stands now, to be read fast. They can be made again from the ledger at any time.`,
  refs: ['ideachains', 'stats'] },
    { key: 'SeeWhatOneChainHolds', title: 'See what one chain holds',
  words: `Every chain has the same few fields:
Its number, one more than the chain before it, and when it was written.
The site and the app it was written through.
Who wrote it: a member, a site, or the exact version of an AI model.
Its type: a source, a note, a void, or one of the types of link.
What it joins, its place in a list, and its words.
The earlier chain it replaces or removes.
History shows them one by one, to administrators.`,
  refs: ['chainusertype', 'History'] },
    { key: 'RenameWithoutBreakingALink', title: 'Rename anything without breaking a link',
  words: `A name is a label. The ledger keeps every reference by number, so when a source or a note is renamed, every place that names it follows, and its old address leads to the new one. The number is an address too: mench.com/@2738 opens @@MENCH.` },
    { key: 'SeeAllThatIsLinked', title: 'See all that is linked to a source or a note',
  words: `The page of a source shows what it wrote, where it is named, whom it follows and who follows it. Under a note stand its replies, its references, its mentions and its views.`,
  refs: ['SourceMenu', 'IdeationMenu'] },
    { key: 'LookUpTheWordsMenchUses', title: 'Look up a word Mench uses',
  words: `Handle: the name of a source, after @.
Hashtag: the name of a note, after #.
Mark: one character in front of @ or # that says what a link means.
Value: the words a link carries, such as a date, a price or a caption.
Path: notes that lead on to one another.
Member: a person who signed in.
App: a page of Mench that reads the ledger in its own way.
Connector: what joins Mench to a service outside it.
Private value: one that is shown only to those it is for.`,
  refs: ['PrivateValues'] },

    /* ---------- first steps ---------- */
    { key: 'TakeYourFirstSteps', title: 'Take your first steps on Mench',
  words: `A few presses do everything here. These come first.`,
  leads: ['SignInWithACode', 'WriteYourFirstNote', 'ReplyLikeAndSave', 'FollowWhoMattersToYou', 'FindAnythingByItsWords', 'HearWhatConcernsYou', 'EarnPointsByDiscovering', 'KeepMenchOnYourPhone', 'ShareANoteAnywhere'] },
    { key: 'SignInWithACode', title: 'Sign in with a code, not a password',
  words: `Enter your email or your phone number and type the six-digit code you are sent. The first time, that makes your account. It signs you in on every site that runs on this ledger.`,
  refs: ['login'] },
    { key: 'WriteYourFirstNote', title: 'Write your first note',
  words: `Press New Note and write plain text. The first line is the title. Type @ to name a source, and # to lead on to another note. Before you publish, the list under your words shows what your note references.`,
  refs: ['NewIdea'] },
    { key: 'ReplyLikeAndSave', title: 'Reply, like and save with one press',
  words: `Under every note you can reply to it, like it, or save it for later. Press like or save again to take it back.`,
  refs: ['Synonym', 'Agree', 'Save'] },
    { key: 'FollowWhoMattersToYou', title: 'Follow who matters to you',
  words: `Follow a person, a team or a hashtag, and what is written there comes to your feed. Mute keeps somebody's notes out of it. Block hides the two of you from each other. Who to Follow suggests people.`,
  refs: ['Follow', 'Disinterest', 'Block', 'feed', 'WhoToFollow'] },
    { key: 'FindAnythingByItsWords', title: 'Find anything by its words',
  words: `Type words to find what holds them all. "Quotes" find the exact words side by side, and -word leaves a word out. Begin with @ for sources only, or with # for notes only. The marks that limit a note narrow a search as well.`,
  refs: ['Search'] },
    { key: 'HearWhatConcernsYou', title: 'Hear what concerns you',
  words: `Notifications lists what others did that concerns you: replies, mentions, messages, tasks and follows.`,
  refs: ['Notifications'] },
    { key: 'EarnPointsByDiscovering', title: 'Earn points by discovering',
  words: `Go through a note somebody else wrote and you both earn points, once for each member and note. Points are not money: they cannot be sent, sold or spent.`,
  refs: ['Points'] },
    { key: 'KeepMenchOnYourPhone', title: 'Keep Mench on your phone',
  words: `On an iPhone or an iPad, press Share in the browser, then Add to Home Screen. On Android or a computer, press Install at the top of Apps. The site then opens like any other app, under its own name and picture.`,
  refs: ['apps'] },
    { key: 'ShareANoteAnywhere', title: 'Share a note anywhere',
  words: `Paste the address of a note into a message, and it shows the note's title, its first words and its first photo. A limited note shows only the name of its site.`,
  refs: ['Post'] },

    /* ---------- writing ---------- */
    { key: 'WriteNotesThatLeadSomewhere', title: 'Write notes that lead somewhere',
  words: `A note can lead on to others, and each of those to more. That makes a guide, a form, a course or a decision tree. The page you are reading is one.`,
  leads: ['WriteANoteInPlainText', 'SayWhatALinkMeans', 'JoinNotesIntoAPath', 'LetReadersChooseTheirWay', 'AskAndReadEveryAnswer', 'ShowPhotosAndVideosInPlace', 'WriteInYourOwnLanguage'] },
    { key: 'WriteANoteInPlainText', title: 'Write a note in plain text',
  words: `This is a whole note, as it is typed:

How to brew filter coffee
Six steps, about four minutes.
@CoffeeClub
#GrindTheBeans
;@Members

It names a club, leads on to the first step, and opens to members only. When a line opens with a source, the rest of the line is kept with the link: a date, a price, a caption.`,
  refs: ['NewIdea'] },
    { key: 'SayWhatALinkMeans', title: 'Say what a link means, with one mark in front of a name',
  words: `A plain # leads on to a note, and a plain @ names a source. One character in front of the sign says something else: an answer, a limit, work given to somebody. These are all of them, to a note and to a source.`,
  refs: ['Ideas', 'Mentions', 'SourceList'] },
    { key: 'JoinNotesIntoAPath', title: 'Join notes into a path',
  words: `A # name on a line of its own makes that note the next step. Name several, and the path goes on in each of them. Readers walk it one step at a time, read it whole as a document, or watch it as slides.`,
  refs: ['doc', 'presentation'] },
    { key: 'LetReadersChooseTheirWay', title: 'Let readers choose their way',
  words: `Reference @SingleChoice and the reader takes one of the notes yours leads to. With @MultipleChoice they take any of them. Each choice leads its own way, as deep as you like, and is kept as a link.`,
  refs: ['Reply'] },
    { key: 'AskAndReadEveryAnswer', title: 'Ask for answers, and read them all in one sheet',
  words: `A step can ask its reader for something, by referencing one of these. The sheet of your note then has a row for every reader and a column for every question.`,
  refs: ['PostType', 'sheet', 'SourceList'] },
    { key: 'ShowPhotosAndVideosInPlace', title: 'Show photos and videos where they belong',
  words: `A photo or a video is a source of its own. It shows where your note references it, the rest of that line is its caption, and several in a row stand together. Camera data is taken out of a photo before it is kept.`,
  refs: ['Image', 'Video'] },
    { key: 'WriteInYourOwnLanguage', title: 'Write in your own language',
  words: `A note that is not in English says which language it is in. Mench adds that by itself, without AI. With an AI model connected you can have any open note translated. The translation is a note of its own, so nobody pays for the same one twice.`,
  refs: ['Languages'] },

    /* ---------- AI models ---------- */
    { key: 'AskAnyAIModel', title: 'Ask any AI model, in the open',
  words: `Most AI lives in private chats: one person, one model, one window. On Mench an AI model is a source like any other. Name one in a note and it answers under it, where whoever reads the note can compare, answer and build on it.`,
  leads: ['ConnectTheAIModelsYouLike', 'NameWhoAnswers', 'SayHowItAnswers', 'TalkWithAnAIModelByReplying', 'KnowWhatAnAIModelIsShown', 'SeeWhatEveryAnswerCost', 'SetYourLimitsOnce', 'CompareAnswersAndPickTheBest', 'LetAIModelsWorkTogether', 'LetAnAIModelActForYou', 'HaveANoteWrittenAgain'] },
    { key: 'ConnectTheAIModelsYouLike', title: 'Connect the AI models you like',
  words: `You connect each with a key from its maker. The key is kept private and never shown again. You pay the maker's price: Mench pays for no AI and takes no cut.`,
  refs: ['AIModels'] },
    { key: 'NameWhoAnswers', title: 'Name who answers',
  words: `Reference a model on a line of its own, and its newest version answers. Reference one version, and that one does. The answer is a reply, written by the exact version, with a note for each of its ideas. Some of these are models, and some choose for you or ask many at once.`,
  refs: ['AIApps', 'SourceList'] },
    { key: 'SayHowItAnswers', title: 'Say how it answers',
  words: `Reference one of these beside the model. It holds for that one note, over your AI Settings.`,
  refs: ['AICommands', 'SourceList'] },
    { key: 'TalkWithAnAIModelByReplying', title: 'Talk with an AI model by replying',
  words: `Reply to an answer, or to one idea in it, and the model that wrote it answers, told the whole conversation from its first note on. No other model answers unless you name it: the reply window has a button for every model that answered the same question, and one for all of them. Take the tick off, and none does.
Ask for a change to a picture or a video it made, and it changes that one where its maker allows it. When your model is out of credit, another of yours goes on in its place and says so.`,
  refs: ['Synonym'] },
    { key: 'KnowWhatAnAIModelIsShown', title: 'Know what an AI model is shown',
  words: `It is shown your note, the conversation above it, its photos and videos, and the open notes and sources on Mench that bear on it. It may refer only to what it was shown. Its answer opens to whoever can read your note, and to nobody else.`,
  refs: ['AIContext'] },
    { key: 'SeeWhatEveryAnswerCost', title: 'See what every answer cost',
  words: `An answer says on its own note what it took, by these measures, and what that cost at the maker's list price. AI Settings adds yours up, by model and by month. The maker's own bill has the last word: caching, batches and tax can change it a little.`,
  refs: ['AIUsage', 'SourceList'] },
    { key: 'SetYourLimitsOnce', title: 'Set your limits once',
  words: `In AI Settings you set your budgets, how long and how hard a model thinks, your quiet hours, and what it may do through your connections. Before you publish, Send Preview shows who would answer, what each would be told and what it should cost.`,
  refs: ['AIUsage', 'SendPreview'] },
    { key: 'CompareAnswersAndPickTheBest', title: 'Compare answers and pick the best',
  words: `Model Arena shows the answers to one note side by side, with the names hidden until you pick. AI Review has one model check the answer of another, AI Consensus says where several agree and where they differ, and AI Ranking has them rank the same things in one table.`,
  refs: ['ModelArena'] },
    { key: 'LetAIModelsWorkTogether', title: 'Let AI models work together',
  words: `An AI Team shares the work out: each note that yours leads to goes to one model, and one model draws the answers together. An AI Workflow does those notes as steps, in order. A custom agent is one of your own: a name, a job, the model that answers as it, and a notebook it keeps.`,
  refs: ['CustomAgents'] },
    { key: 'LetAnAIModelActForYou', title: 'Let an AI model act for you, with your approval',
  words: `An AI model that answers you can look things up in the apps you connected. Whatever it would change there waits until you approve it.`,
  refs: ['AIActions', 'PMSImporter'] },
    { key: 'HaveANoteWrittenAgain', title: 'Have a note written again',
  words: `In the menu of a note, AI Edit makes it shorter, longer or clearer, or does what you ask. You read the new version, change what you like and publish it as your reply. The note itself stays as it was.`,
  refs: ['AIEdit'] },

    /* ---------- context ---------- */
    { key: 'TellEveryAIModelTheSameContext', title: 'Tell every AI model the same context',
  words: `An AI model is only as good as what it is told, and most apps keep what you told them for one model. On Mench your context is your own notes and sources, told to every model you connect in the same way. Change models, or ask several, without starting again.
What applies to a note is found by fixed rules that spend no tokens, and every answer says what it was told.`,
  refs: ['ContextManagement'],
  leads: ['BuildYourContextOnce', 'ChooseWhatEachAIModelIsTold', 'UseYourContextWithAnyAIModel', 'TestWhatYourContextBrings', 'ShareYourContext'] },
    { key: 'BuildYourContextOnce', title: 'Build your context once',
  words: `Start from what you already have: your instructions, your documents, and the conversations you had elsewhere.`,
  refs: ['ContextBuild', 'SourceList'] },
    { key: 'ChooseWhatEachAIModelIsTold', title: 'Choose what each AI model is told',
  words: `What you keep private is told only for a note that is as private.`,
  refs: ['ContextAssemble', 'SourceList'] },
    { key: 'UseYourContextWithAnyAIModel', title: 'Use your context with any AI model',
  words: `Ask one model, several, a team of them, or an agent of your own. All are told the same.`,
  refs: ['ContextRun', 'SourceList'] },
    { key: 'TestWhatYourContextBrings', title: 'Test what your context brings',
  words: `Put the same question to several models, and see which answer is best and what it cost.`,
  refs: ['ContextTest', 'SourceList'] },
    { key: 'ShareYourContext', title: 'Share your context, and what came of it',
  words: `With your team, with the AI apps you use elsewhere, or with everyone.`,
  refs: ['ContextShare', 'SourceList'] },

    /* ---------- who reads, who may ---------- */
    { key: 'DecideWhoReadsWhat', title: 'Decide who reads what, and who may do what',
  words: `A note is open to everyone until its writer says otherwise. A source is always open: its name, its picture and what it is.`,
  leads: ['ChooseYourReaders', 'LimitANoteToAGroup', 'KnowWhoOpensALimitedNote', 'WriteToOnePersonOrAFew', 'KeepPrivateWhatIsPrivate', 'KnowWhoMayChangeWhat'] },
    { key: 'ChooseYourReaders', title: 'Choose your readers with one button',
  words: `As you write, a button says who can read the note: everyone, only you, or teams of yours, each with how many people could open it. Choose several to share it with all of them. Only this team leaves out the people of the teams under it. Your next note starts with the same choice.
A reply starts with the readers of the note it answers, and so does whatever is written inside a note: the choices of a question, and the note a new # name starts. You can name a note only if it is open to you.`,
  refs: ['NewNoteWho'] },
    { key: 'LimitANoteToAGroup', title: 'Limit a note to a group',
  words: `Put one of these marks in front of a name, and your note opens only to some. The marks stay in the open: anyone can see that a note is limited and by what, and not what it says.
@@IncludesAny only people under at least one of the sources you name
@@IncludesAll only people under all of them
@@ExcludesAny nobody who is under any of them
@@ExcludesAll nobody who is under all of them
@@Dependent only people who read at least one of the notes you name
@@IfDiscoveredAll only people who read all of them
@@Independent nobody who read any of them
@@IfNotDiscoveredAll nobody who read all of them` },
    { key: 'KnowWhoOpensALimitedNote', title: 'Know who can open a limited note',
  words: `Its writer, the people it names, and the members of a group it names. Nobody else reads its words. An administrator sees that the note is there, and not what it says. Its hashtag is made at random, so its name tells nothing. Two marks let one more person in:
@@SeePrivateReply whoever may read the note and manage it
@@GivenTo whoever does its work` },
    { key: 'WriteToOnePersonOrAFew', title: 'Write to one person, or to a few',
  words: `A message is a note limited to the people in its chat. Its photos and videos are kept locked, for them alone.`,
  refs: ['Messages'] },
    { key: 'KeepPrivateWhatIsPrivate', title: 'Keep private what is private',
  words: `Your email and your phone number are shown to you and to the site's administrators. A key is never shown again, to you included. Your credentials open for you alone, one at a time. The writer of a note sees who read it, and what you read is shown to you.`,
  refs: ['PrivateValues', 'HiddenTransaction', 'Credentials'] },
    { key: 'KnowWhoMayChangeWhat', title: 'Know who may change what',
  words: `You change what you wrote. Administrators are named on the ledger, not in a setting: they hold the Superpower of Ideation, and lose its rights within a minute of its being taken back. A loop, an AI agent and a key may do no more than the member they act for. Removing asks twice.`,
  refs: ['SuperpowerOfIdeation'] },

    /* ---------- teams and work ---------- */
    { key: 'GetWorkDoneAsATeam', title: 'Get work done as a team',
  words: `The note where something is decided is also where it gets done.`,
  leads: ['PutPeopleInTeams', 'TurnANoteIntoATask', 'SeeYourWorkByItsDate', 'LetWorkRunByItself', 'KeepYourFilesInOnePlace', 'HavePeopleSign', 'LookAfterYourGuests'] },
    { key: 'PutPeopleInTeams', title: 'Put people in teams, and teams under teams',
  words: `Type a name in Teams and you have a team. Type @ and choose a source that exists, and that one is a team. Drag a team onto another to put it under it, up to five levels deep, or between two to sort them. Press the pictures of several to move them together. On a phone, the menu of a team moves it.
Whoever is in a team opens its notes, tasks and connections, and those of every team under it. Whoever is only in a team below reads the notes kept to the team above, and no more. A team can be closed to the teams above it, for pay or for HR.`,
  refs: ['Workspaces'] },
    { key: 'TurnANoteIntoATask', title: 'Turn a note into a task',
  words: `Reference @ToDo and the note is a task. Give it to somebody with =@ and their name, say when it is due with @DueDate and a date, and lead on to the notes that are its steps. A task is always in one of these states.`,
  refs: ['TaskStatus', 'SourceList'] },
    { key: 'SeeYourWorkByItsDate', title: 'See your work by its date',
  words: `Tasks shows your tasks and your teams' by when they are due, and changes several at once. Calendar shows every date that concerns you.`,
  refs: ['tasks', 'calendar'] },
    { key: 'LetWorkRunByItself', title: 'Let work run by itself',
  words: `Reference @Loops with a time, and the note runs again by itself. The time is five fields in UTC: 0 9 * * * is every day at nine. Each run is written on the ledger with what it did.`,
  refs: ['LoopRun'] },
    { key: 'KeepYourFilesInOnePlace', title: 'Keep everything of yours in one place',
  words: `Drive holds all of it, and its plus adds any of these.`,
  refs: ['Drive', 'SourceList'] },
    { key: 'HavePeopleSign', title: 'Have people sign',
  words: `A note that references @AgreementSign asks its readers for a signature. Agreements shows who signed.`,
  refs: ['Agreements'] },
    { key: 'LookAfterYourGuests', title: 'Look after your guests with Genie',
  words: `For teams that run short-term rentals. Bookings, guests, messages and reviews come in from your booking system, a checkout becomes a cleaning task, and Genie AI drafts answers to guests from skills your team writes.`,
  refs: ['Reservations', 'Listings', 'Channels', 'GenieAI', 'Payroll'] },

    /* ---------- apps, connectors, sites ---------- */
    { key: 'MakeMenchYourOwn', title: 'Make Mench your own',
  words: `Every page of Mench is an app, and every app is a source with a name, a picture and an address.`,
  leads: ['OpenTheAppsYouNeed', 'ChooseYourMenu', 'ConnectWhatYouUse', 'OpenASiteUnderYourDomain', 'ShareOneLedgerWithEverySite', 'TakeMenchIntoYourBrowser', 'BringYourHistory'] },
    { key: 'OpenTheAppsYouNeed', title: 'Open the apps you need',
  words: `These are open to you here.`,
  refs: ['apps', 'SourceList'] },
    { key: 'ChooseYourMenu', title: 'Choose what is in your menu',
  words: `A site's menu shows the apps the site follows. Members who hold the Superpower of Ideation put apps, people, notes and widgets in an order of their own, with the cog at the foot of the menu.`,
  refs: ['LeftMenu'] },
    { key: 'ConnectWhatYouUse', title: 'Connect what you already use',
  words: `A connector joins Mench to a service outside it: a booking system, a mailbox, a phone number, a payment account. For each part of it you choose whether Mench may read, or read and write. You also choose its teams: their members, and those of the teams above them, read what it brings in, and with none chosen it is yours alone. It then stays up to date by itself.
These are the shelves. Not everything on them is built yet, and what you need can be asked for. For now, connecting is open to members who hold the Superpower of Ideation.`,
  refs: ['ConnectorGroups', 'SourceList'] },
    { key: 'OpenASiteUnderYourDomain', title: 'Open a site under your own domain',
  words: `Type a domain you own in Domains and see the site before it is made: its name, its picture, its menu and its first note. Add two DNS records and it goes live by itself.`,
  refs: ['Domains'], leads: ['ConnectYourDomain'] },
    { key: 'ShareOneLedgerWithEverySite', title: 'Share one ledger with every site',
  words: `A site is a source that a domain points at. Its name and picture are its own, and the notes it pins are its home page. A note, a handle or an account made on one site is the same on every other.`,
  refs: ['HomeTree'] },
    { key: 'TakeMenchIntoYourBrowser', title: 'Take Mench into your browser',
  words: `Mench for Chrome fills in and saves your credentials where you sign in. It also saves a web page, or what you selected on it, as a note that keeps where it came from.`,
  refs: ['ChromeExtension'] },
    { key: 'BringYourHistory', title: 'Bring your history, and take it with you',
  words: `My Data brings your conversations, memory and documents in from other AI services, and writes yours out in a form they can read.`,
  refs: ['MyData'] },

    /* ---------- building ---------- */
    { key: 'BuildOnMench', title: 'Build on Mench',
  words: `A note is plain text with two signs, so whoever can write text can write Mench: a person, a program or an AI agent.`,
  leads: ['ReadMenchAsAProgram', 'WriteFromYourOwnCode', 'ConnectAnAIAgent', 'ReadTheCode', 'StartAMenchOfYourOwn', 'ChangeTheSiteOnItsLedger', 'ReadTheRulesMenchWorksBy'] },
    { key: 'ReadMenchAsAProgram', title: 'Read Mench as a program',
  words: `What is open answers without a sign-in, on every site:
/about.md: this page as plain text
/llms.txt: a short index for AI models
/hashtag.md: an open note and all it leads to, as text
/json/hashtag: the same as data
/@number and /number: a source or a note by the number it keeps for good
/ledger.json: the newest chain, and the ledger in numbers`,
  refs: ['JSON'] },
    { key: 'WriteFromYourOwnCode', title: 'Read and write from your own code',
  words: `Make a key in API and send it with each request. /api.md says how a note is written and lists every endpoint with an example, /openapi.json says the same to tools, and the API answers at /api/v1.
An AI agent connects at /mcp and works as you, with no more than you may do. Other agents call this site at /a2a.`,
  refs: ['API'] },
    { key: 'ReadTheCode', title: 'Read the code',
  words: `Mench is open source under the AGPL-3.0 licence: https://github.com/askmench/webapp
It is plain Node.js and PostgreSQL, with no framework and no build step, so it can be read from top to bottom. AGENTS.md tells a person or an AI where to begin, and every push runs all of its tests.`,
  refs: ['Github'] },
    { key: 'StartAMenchOfYourOwn', title: 'Start a Mench of your own',
  words: `Fork hands you the ledger of a new Mench as one file, and the code is open. The first member to join it is its administrator.`,
  refs: ['fork'] },
    { key: 'ChangeTheSiteOnItsLedger', title: 'Change the site on its ledger, not in its code',
  words: `Every name, picture, menu and sentence on a page is a source, read live. Rename one, and every open page says the new name. Sort a list, and the menu stands in that order.
@@Menus every menu, app by app
@@Words every sentence the site says
@@Interface every icon it draws
@@LeftMenu the menu at the left
@@Dropdowns what the menus on sources, notes and links offer` },
    { key: 'ReadTheRulesMenchWorksBy', title: 'Read the rules Mench works by',
  words: `Every rule Mench is built by, and every instruction it gives an AI model, is a note. The site reads them and does as they say, so making Mench better can be as small as editing a note. All of them stand under ##RunMenchFromTheLedger.` },

    /* ---------- where it stands ---------- */
    { key: 'KnowWhoStandsBehindMench', title: 'Know who stands behind Mench, and where it stands',
  words: `Nobody owns it, and everybody can read how it works.`,
  leads: ['UseWhatNobodyOwns', 'PayOnlyForTheAIYouUse', 'SeeWhatWorksToday', 'SayWhenSomethingIsWrong'] },
    { key: 'UseWhatNobodyOwns', title: 'Use something nobody owns',
  words: `Mench has no central owner and no profit motive. Nothing is advertised to you, nothing is tuned to keep you scrolling, and nothing about you is sold.`,
  refs: ['MENCH'] },
    { key: 'PayOnlyForTheAIYouUse', title: 'Pay only for the AI you use',
  words: `Reading, writing, following, forms and search need nothing but an account. You need a key only to ask an AI model, to have one translate, or to have one make pictures and video, and you pay its maker. So Mench never has to sell your attention.`,
  refs: ['AIModels'] },
    { key: 'SeeWhatWorksToday', title: 'See what works today, and what comes next',
  words: `Mench has run since 2017, and moved to new code on the same ledger in December 2026. What this page describes is live, and Test Cases checks every fifteen minutes that it still works.
Next come more of the connectors people ask for, and AI models that walk a path and answer its questions.`,
  refs: ['TestCases'] },
    { key: 'SayWhenSomethingIsWrong', title: 'Say when something is wrong',
  words: `Report a note or a source from its menu. Your report goes to the moderators, and only they can read it.`,
  refs: ['PostPrivateReport', 'Report'] },
  ],
};
