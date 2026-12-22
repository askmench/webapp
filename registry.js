// The users the platform itself needs on the ledger: the user that stands for an app, a family of AI models, one model.
// Each is written once, by the server, the first time it starts and does not find it. From then on the ledger is the
// source of truth: rename one, change it or remove it there, and nothing here puts it back.
'use strict';

const USER = 12274, INCLUDE = 4230;
const { BORN, IS } = require('./born');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
// A user this file names (a list, a type, a model) is the one born with that handle, whatever it is called today; failing
// that, the one that holds the handle now. Every handle on Mench can change, so a renamed user is still found.
const NAMED = `(${IS('u', 'lower($1)')} OR lower(u.handle) = lower($1)) ORDER BY (${IS('u', 'lower($1)')}) DESC, u.id LIMIT 1`;                           // the type of a user chain, and of the link that places one user under another

const WANT = [
  // an app is a user under @apps; its handle is its address (rename it and the address follows), and it reads the whole ledger rather than one post or user
  { handle: 'about', name: 'About', cover: 'far fa-circle-info fa-sharp',
    bio: 'Mench explained on one page: posts, users, the four kinds of link, sequences, the ledger, and what you can make with them.',
    under: ['apps', 'InputsNothing'] },
  // a home page is chosen on the ledger: a site listed under an entry of @HomePageTheme wears it. This one opens the site on
  // its own posts as a tree to walk. Its second line is what the page says under the site's name. Mench's own site starts
  // under it; list another site there to give it the same home, or unlink one to give it back the plain one.
  { handle: 'HomeTree', name: 'Home Tree', cover: 'far fa-sitemap',
    bio: 'Every post is a node. Pick one and follow where it leads.',
    under: ['HomePageTheme'], holds: ['MENCH'] },
  // the button on that home page that opens the About page: the button says this user's name
  { handle: 'LearnMore', name: 'Learn More', cover: 'far fa-arrow-right', bio: 'Opens the About page.', under: [] },
  // Every page of the site that is not a user (/@handle) or a post (/hashtag) is an app: a user under @apps, at the
  // address its handle spells. These three had pages before they had users; now the ledger holds them like the rest.
  { handle: 'saved', name: 'Saved', cover: 'far fa-bookmark', bio: 'The posts you saved, newest first.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'moderation', name: 'Moderation', cover: 'far fa-flag', bio: 'What members reported: each report is a post, limited to the moderators.',
    under: ['apps', 'InputsNothing', 'SuperpowerOfIdeation'] },
  // Who to follow: a short list at the foot of the menu, and a page of its own. It starts with the AI apps (@AIApps), since
  // following one is how a member connects it with their own key; after those, the members most followed.
  // Recently Created (Shervin, 12 December 2026, 2:14 pm): the users and posts a member made, newest first. A short list at
  // the foot of the menu, one line each, and a page of its own with all of them.
  // AI Chats (Shervin, 12 December, 4:44 pm): the conversations a member started with AI agents, at the foot of the left
  // menu above Recently Created, with a page of its own
  { handle: 'AIChats', name: 'AI Chats', cover: 'far fa-comments', by: 'Shervin',
    bio: 'The conversations you started with AI agents, newest first: every post of yours that references an AI agent, a version of one or all of them at once. The latest stand at the foot of the left menu, above Recently Created; the plus starts a new one with all your agents.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'RecentlyCreated', name: 'Recently Created', cover: 'far fa-clock-rotate-left', by: 'Shervin',
    bio: 'The users and posts you created, newest first. The ten latest stand at the foot of the left menu, one line each; this page has all of them.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'WhoToFollow', name: 'Who to Follow', cover: 'far fa-user-plus fa-sharp',
    bio: 'Who to follow next. The AI apps come first: follow one and connect it with your own key, and it answers the posts where you reference it.',
    under: ['apps', 'InputsNothing'] },
  // @AllAIAgents asks the latest version of every AI app a member has connected; this one asks every version of each
  { handle: 'AllModels', name: 'All Models', cover: 'far fa-layer-group fa-sharp',
    bio: 'Reference it in a post and every version of every AI app you have connected answers, each as a reply of its own, so you can compare them. @AllAIAgents asks only the latest version of each.',
    under: [['AIApps', 9]] },
  // Shervin, 9 December: two more that need no key of their own. The post says what to make, and every AI app the member
  // has connected that makes pictures (or video) makes one from it, each in a reply of its own.
  { handle: 'AllPhotoAgents', name: 'All Photo Agents', cover: 'far fa-images fa-sharp', by: 'Shervin',
    bio: 'Reference it in a post that says what to show, and every AI app you have connected that makes pictures makes one, each as a reply of its own, with your own key.',
    under: [['AIApps', 10]] },
  { handle: 'AllVideoAgents', name: 'All Video Agents', cover: 'far fa-clapperboard-play fa-sharp', by: 'Shervin',
    bio: 'Reference it in a post that says what to show, and every AI app you have connected that makes video makes one, each as a reply of its own, with your own key. A video takes a few minutes and costs more than a picture.',
    under: [['AIApps', 11]] },
  // Every link on the ledger is public, unless its type is placed under this user. A hidden link is read only by the member
  // who wrote it, the user or post on its other end, and administrators. To hide a type, place it here; to make one public,
  // unlink it. Nothing in the code says which types are hidden: this list does. Chosen by Shervin on 7 December 2026, and
  // written by the model that proposed it. Types are held by id, since two of them share handles with other users' names.
  { handle: 'HiddenTransaction', name: 'Hidden Transaction', cover: 'far fa-eye-slash fa-sharp', by: 'ClaudeOpus55',
    bio: 'The link types that stay private. Every link on Mench is public unless its type is listed here: then only the member who made it, the user or post it points to, and administrators see it. Written by @ClaudeOpus55 at the request of @Shervin.',
    under: ['PlatformDefault'],
    holds: [44176, 14067, 3459270, 32486, 42580, 3484679,           // View User, View App, List User, Subscribe, Mute, Block
      1309378, 3112531, 29399, 27676, 31840, 12896,                 // View Post, List Post, Email, SMS, Vote Down, Save
      4235, 4559, 7712, 31022, 44245, 26595,                        // Start, Next, Choose, Skip (a walk and its answers), Invoice, Pay
      3484644, 3464720, 3464734, 1734047] }                         // Block User, Report User, Report Post, Private Reply
];
// The versions of each AI app, newest first, as each provider names them (model id) and as Mench names them (handle).
// The list's order is the ledger's: the number on each link. Reorder, add or remove versions there; this only writes
// what the ledger has never held. [the app's handle, the list's handle, [handle, name, model id], ...]
// Each version: [handle, name, model id, US dollars per million input tokens, per million output tokens], at the providers'
// standard list prices read in December 2026 (no price where the provider listed none). A price is the value of the link
// that lists the version under @InputPrice or @OutputPrice: change one there, and every answer after it is costed at the new price.
const VERSIONS = [
  ['Muse', 'MuseVersions', 'Meta', [
    ['MuseWonder10', 'Muse Wonder 1.0', 'muse-wonder-1.0', '4', '20'], ['MuseSpark13', 'Muse Spark 1.3', 'muse-spark-1.3', '1.25', '4.25'],
    ['MuseSpark12', 'Muse Spark 1.2', 'muse-spark-1.2', '1.25', '4.25'], ['MuseSpark11', 'Muse Spark 1.1', 'muse-spark-1.1', '1.25', '4.25']]],
  ['ChatGPT', 'ChatGPTVersions', 'OpenAI', [
    ['GPT62Astra', 'GPT-6.2 Astra', 'gpt-6.2-astra', '8', '40'], ['GPT62Sol', 'GPT-6.2 Sol', 'gpt-6.2-sol', '2', '10'], ['GPT61Terra', 'GPT-6.1 Terra', 'gpt-6.1-terra', '0.5', '2.5'],
    ['GPT61Sol', 'GPT-6.1 Sol', 'gpt-6.1-sol', '2', '10'], ['GPT6Astra', 'GPT-6 Astra', 'gpt-6-astra', '10', '50'], ['GPT6Sol', 'GPT-6 Sol', 'gpt-6-sol'], ['GPT6Luna', 'GPT-6 Luna', 'gpt-6-luna', '0.05', '0.25'],
    ['GPT56Sol', 'GPT-5.6 Sol', 'gpt-5.6-sol'], ['GPT55', 'GPT-5.5', 'gpt-5.5'], ['GPT54', 'GPT-5.4', 'gpt-5.4']]],
  ['Claude', 'ClaudeVersions', 'Anthropic', [
    ['ClaudeFable52', 'Claude Fable 5.2', 'claude-fable-5-2', '8', '40'], ['ClaudeOpus55', 'Claude Opus 5.5', 'claude-opus-5-5', '4', '20'], ['ClaudeSonnet55', 'Claude Sonnet 5.5', 'claude-sonnet-5-5', '2', '10'],
    ['ClaudeHaiku55', 'Claude Haiku 5.5', 'claude-haiku-5-5', '0.1', '0.5'], ['ClaudeFable51', 'Claude Fable 5.1', 'claude-fable-5-1', '10', '50'], ['ClaudeOpus5', 'Claude Opus 5', 'claude-opus-5', '5', '25'],
    ['ClaudeSonnet5', 'Claude Sonnet 5', 'claude-sonnet-5', '2', '10']]],
  ['Grok', 'GrokVersions', 'xAI', [['Grok47', 'Grok 4.7', 'grok-4.7', '2', '6'], ['Grok46', 'Grok 4.6', 'grok-4.6'], ['Grok45', 'Grok 4.5', 'grok-4.5']]],
  ['GeminiAI', 'GeminiAIVersions', 'Google', [
    ['Gemini4Carbon', 'Gemini 4 Carbon', 'gemini-4-carbon', '4', '20'], ['Gemini4Hydrogen', 'Gemini 4 Hydrogen', 'gemini-4-hydrogen', '1.5', '7.5'], ['Gemini4Argon', 'Gemini 4 Argon', 'gemini-4-argon', '4', '20'],
    ['Gemini38Flash', 'Gemini 3.8 Flash', 'gemini-3.8-flash', '0.75', '3.75'], ['Gemini36Flash', 'Gemini 3.6 Flash', 'gemini-3.6-flash', '0.75', '3.75'],
    ['Gemini35FlashLite', 'Gemini 3.5 Flash-Lite', 'gemini-3.5-flash-lite', '0.3', '2.5'], ['Gemini31Pro', 'Gemini 3.1 Pro', 'gemini-3.1-pro-preview', '2', '12'], ['Gemini31FlashLite', 'Gemini 3.1 Flash-Lite', 'gemini-3.1-flash-lite', '0.25', '1.5']]]
];
// What an AI answer took, kept on the ledger by the answer itself: its lead post references the user that stands for
// each measure, with the number after it ("@InputTokens 1300"). A cost is logged in the currency it was priced in: one
// cost user for each currency, listed under that currency (@PaymentCurrency holds them), so dollars of two countries
// never add up. The two price lists are in US dollars, as every provider prices today, and say so by where they are listed.
const USAGE = [
  { handle: 'AIUsage', name: 'AI Usage', cover: 'far fa-gauge-high fa-sharp',
    bio: 'The tokens your AI answers took and what they cost at list price, by app and version, over the stretch of time you choose.', under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'InputTokens', name: 'Input Tokens', cover: 'far fa-arrow-right-to-bracket',
    bio: 'The tokens an AI was sent to write an answer. The answer references this user, with the count after it.', under: ['AIUsage'] },
  { handle: 'OutputTokens', name: 'Output Tokens', cover: 'far fa-arrow-right-from-bracket',
    bio: 'The tokens an AI wrote for an answer, its reasoning included. The answer references this user, with the count after it.', under: ['AIUsage'] },
  { handle: 'AICostUSD', name: 'AI Cost in US Dollars', cover: 'far fa-coins',
    bio: 'What an answer cost in US dollars, at the list price of the version that wrote it. The answer references this user, with the amount after it.', under: ['AIUsage', 'USDollars'] },
  { handle: 'AICostCAD', name: 'AI Cost in Canadian Dollars', cover: 'far fa-coins',
    bio: 'What an answer cost in Canadian dollars, where its version is priced in them. The answer references this user, with the amount after it.', under: ['AIUsage', 'CanadianDollars'] },
  { handle: 'ImagesMade', name: 'Images Made', cover: 'far fa-image',
    bio: 'The pictures an AI made for an answer. The answer references this user, with the count after it.', under: ['AIUsage'] },
  // Shervin, 10 December: an answer may search the web and read pages (Anthropic runs both). Each search is counted on the answer and priced
  { handle: 'WebSearches', name: 'Web Searches', cover: 'far fa-magnifying-glass', by: 'Shervin',
    bio: 'The web searches an AI made for an answer. The answer references this user, with the count after it.', under: ['AIUsage'] },
  { handle: 'WebSearchPrice', name: 'Web Search Price', cover: 'far fa-tag', by: 'Shervin',
    bio: 'The price of one web search an AI makes, in US dollars: the value of the link that lists it under US Dollars. Anthropic charges US$10 for 1,000 searches, besides the tokens the results take.', under: [['USDollars', null, '0.01']] },
  { handle: 'VideoSeconds', name: 'Video Seconds', cover: 'far fa-film',
    bio: 'The seconds of video an AI made for an answer. The answer references this user, with the count after it.', under: ['AIUsage'] },
  { handle: 'ImagePrice', name: 'Image Price', cover: 'far fa-tag',
    bio: 'The price of each picture model in US dollars per picture: the value of the link that lists the model here.', under: ['USDollars'] },
  { handle: 'VideoPrice', name: 'Video Price', cover: 'far fa-tag',
    bio: 'The price of each video model in US dollars per second of video: the value of the link that lists the model here.', under: ['USDollars'] },
  // Asked for by Shervin on 7 December: written as him, like every change he asks for
  { handle: 'todo', name: 'To Do', cover: 'far fa-square-check', by: 'Shervin',
    bio: 'A post that references @todo is a task that must be completed.', under: [['PostType', 16]] },
  // Asked for by Shervin on 10 December: a post that is done again every time it is met from a new start. Any other post,
  // once done (a profile filled in, a question answered), counts as done wherever it is met again.
  { handle: 'ViewPerStart', name: 'View Per Start', cover: 'far fa-arrows-rotate', by: 'Shervin',
    bio: 'A post that references @ViewPerStart is done again in every tree it is met from: its views, checks and answers count only for the start they were made in. A cleaning checklist is the example: every new cleaning starts from a new task, and every item of it is done again. A post without it, once done, counts as done wherever it is met again.',
    under: [['PostType', 18]] },
  // The feed (asked for by Shervin on 7 December, so written as him): an app like the others, at the address its handle
  // spells, and the two lists it offers. The page reads their names and their order from here: renumber the two links
  // under @feed and the other one opens first.
  { handle: 'feed', name: 'Feed', cover: 'far fa-house fa-sharp', by: 'Shervin',
    bio: 'Posts from across Mench, one after another: For You, chosen for each reader, and Following, the users they follow.',
    under: ['apps', 'InputsNothing'] },
  { handle: 'ForYou', name: 'For You', cover: 'far fa-sparkles', by: 'Shervin',
    bio: 'Posts from any creator, ranked for the reader: what people responded to, how new it is, how close its author is to them, and a mix of creators.', under: [['feed', 1]] },
  { handle: 'Following', name: 'Following', cover: 'far fa-user-check', by: 'Shervin',
    bio: 'The posts of the users the reader follows, newest first.', under: [['feed', 2]] },
  // The task manager, asked for by Shervin on 7 December, written as him. A task is a post that references @todo. It
  // belongs to a workspace by referencing one (a user placed under @workspace), is due by the date on its @DueDate link,
  // and moves through the four states under @TaskStatus. A state is a type of link: a member who sets one writes it from
  // themselves, at the task (or at a step of it: a post the task leads to), and the one it replaces is voided.
  { handle: 'workspace', name: 'Project', cover: 'far fa-folder-open', by: 'Shervin',
    bio: 'A user placed under @workspace is a workspace: a group of tasks. A task joins one by referencing it. Its creator and the members placed under it see its tasks in @tasks, and so does anyone who follows it, for the tasks open to them.',
    under: [['todo', 1]] },
  { handle: 'DueDate', name: 'Due Date', cover: 'far fa-calendar-day', by: 'Shervin',
    bio: 'When a task is due. A task references @DueDate with the date after it, as in @DueDate 2026-12-31.', under: [['todo', 2], 'Date', 'DynamicInputField'] },      // a setting of the form @todo: under @todo and under @FormSettings
  { handle: 'TaskStatus', name: 'Task Status', cover: 'far fa-list-check', by: 'Shervin',
    bio: 'The four states a task moves through: Pending until someone takes it on, then Working, and at the end Finished or Cancelled. Each is a type of link that the member who sets it writes, and the one it replaces is voided, so every change stays on the ledger.',
    under: [['todo', 3], ['ChainUserTypeGroups', 19]] },
  { handle: 'Pending', name: 'Pending', cover: 'far fa-circle', by: 'Shervin',
    bio: 'Nobody has taken the task on yet: where every task starts. On a step of a task, the step is not checked off.', under: [['TaskStatus', 1], ['Views', 20]] },
  { handle: 'Working', name: 'Working', cover: 'far fa-circle-half-stroke', by: 'Shervin', bio: 'Someone is on the task.', under: [['TaskStatus', 2], ['Views', 21]] },
  { handle: 'Finished', name: 'Finished', cover: 'far fa-circle-check', by: 'Shervin',
    bio: 'The task is done. On a step of a task, the step is checked off.', under: [['TaskStatus', 3], ['Views', 22]] },
  { handle: 'Cancelled', name: 'Cancelled', cover: 'far fa-circle-xmark', by: 'Shervin', bio: 'The task was called off: it will not be done.', under: [['TaskStatus', 4], ['Views', 23]] },
  // Asked for by Shervin on 7 December, late: when a task may be started, and the time spent on it. A stretch of time is a
  // user of its own under @TimeTracking; @TimeTracked is the one type of link that says what it belongs to (the task, the
  // member, the workspace); @TimeStarted and @TimeEnded carry when it began and ended. @TimeTracked starts among the hidden
  // types, as visits and saves are: unlink it from @HiddenTransaction to open it.
  { handle: 'StartAfter', name: 'Start After', cover: 'far fa-calendar-plus', by: 'Shervin',
    bio: 'When a task may be started: not before this. A task references @StartAfter with the date after it, as in @StartAfter 2026-12-24. Left out, the task can be started any time.', under: [['todo', 2], 'Date', 'DynamicInputField'] },
  { handle: 'TimeTracking', name: 'Time Tracking', cover: 'far fa-stopwatch', by: 'Shervin',
    bio: 'The time spent on tasks. Every stretch of time a member spent on a task is a user placed under @TimeTracking, written by that member: started when they set the task to Working, ended when the task leaves Working, or written whole by hand.', under: [['todo', 4]] },
  { handle: 'TimeTracked', name: 'Time Tracked', cover: 'far fa-stopwatch', by: 'Shervin',
    bio: 'What a stretch of tracked time belongs to: written from the stretch at its task, from the member to the stretch, and from the workspace of the task to the stretch.', under: [['Views', 24], 'HiddenTransaction'] },
  { handle: 'TimeStarted', name: 'Time Started', cover: 'far fa-play', by: 'Shervin', bio: 'When a stretch of tracked time began: the value of its link under @TimeStarted.', under: ['Date'] },
  { handle: 'TimeEnded', name: 'Time Ended', cover: 'far fa-stop', by: 'Shervin', bio: 'When a stretch of tracked time ended: the value of its link under @TimeEnded. A stretch with none is still running.', under: ['Date'] },
  { handle: 'Notifications', name: 'Notifications', cover: 'far fa-bell', by: 'Shervin',
    bio: 'What others did that concerns you: tasks that name you, messages, mentions, replies to your posts and new followers. Read from the ledger; opening it marks them seen.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'tasks', name: 'Tasks', cover: 'far fa-list-check', by: 'Shervin',
    bio: 'Your tasks: every post that references @todo and you, or a workspace of yours, by when it is due. Open one for its steps, its comments and its history.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Appearance, a field every user has (Shervin, 8 December): light, dark, or as the device is set. A choice of one; the
  // answer is the member placed under the option, and none at all is Device.
  { handle: 'Appearance', name: 'Appearance', cover: 'far fa-circle-half-stroke', by: 'Shervin', bio: 'How the site looks to you: as your device is set, light, or dark.', under: ['UniversalDynamicInputs', 'DynamicInputField', 'SingleChoiceSources'] },
  { handle: 'AppearanceDevice', name: 'Device', cover: 'far fa-desktop', by: 'Shervin', bio: 'Light or dark, as the device is set. Where nothing is chosen, this is it.', under: [['Appearance', 1]] },
  { handle: 'AppearanceLight', name: 'Light', cover: 'far fa-sun', by: 'Shervin', bio: 'Always light.', under: [['Appearance', 2]] },
  { handle: 'AppearanceDark', name: 'Dark', cover: 'far fa-moon', by: 'Shervin', bio: 'Always dark.', under: [['Appearance', 3]] },
  { handle: 'PendingTasks', name: 'TODO', cover: 'far fa-list-check', by: 'Shervin', bio: 'The tasks still to do: Pending and Working.', under: [['tasks', 1]] },
  { handle: 'CompletedTasks', name: 'DONE', cover: 'far fa-circle-check', by: 'Shervin', bio: 'The tasks that are done with, the latest first: Finished, and Cancelled.', under: [['tasks', 2]] },
  // Shervin, 9 December: a task is given to the members it names with _@, and to nobody else. One that names none is unassigned,
  // and listed here for the people of its workspace to take. Tasks written before this user was keep the people they named.
  { handle: 'UnassignedTasks', name: 'Unassigned', cover: 'far fa-hand', by: 'Shervin', bio: 'The tasks nobody has taken yet. A task is given to the members it names with =@ or _@; one that names none waits here for someone in its workspace to assign it to themselves.', under: [['tasks', 4]] },
  // Shervin, 22 December 2026, 1:30 pm: "Separate three things Mench mixes up: who wrote a note, who runs it, and who the work is
  // given to" (given.js). The third has a mark of its own: a kind of link a note writes, listed where the others are.
  { handle: 'GivenTo', name: 'Given To', cover: '=@', by: 'Shervin', bio: 'A note gives its work to a member with =@. They set its status, check its steps and track time on it, and they read it whatever its limits. They do not rewrite it.',
    under: ['chaintype', 'Mentions', 'Legend'] },
  { handle: 'ArchivedTasks', name: 'Archived', cover: 'far fa-box-archive', by: 'Shervin', bio: 'Tasks put away: no longer in TODO or DONE. A link of this type, from the member who put the task away, at the task; taken back, it is voided.', under: [['tasks', 3], ['Views', 25]] },
  // Shervin, 18 December 2026, 11:11 am: "at the end of the list (To Do, Done, Archived, Unassigned), add another link for Calendar"
  { handle: 'TaskCalendar', name: 'Calendar', cover: 'far fa-calendar', by: 'Shervin', bio: 'Your tasks still to come on your calendar: Calendar with only the tasks that bear on you and carry a date. Its number is how many of them are not over yet.', under: [['tasks', 5]] },
  { handle: 'Translation', name: 'Translation', cover: 'far fa-language',
    bio: 'A post put into another language by an AI, with the key of the member who asked for it. It replies to the post it translates and references this user; its own language is referenced as on any post.' },
  { handle: 'InputPrice', name: 'Input Price', cover: 'far fa-tag',
    bio: 'The price of each AI version in US dollars per million input tokens: the value of the link that lists the version here.', under: ['USDollars'] },
  { handle: 'OutputPrice', name: 'Output Price', cover: 'far fa-tag',
    bio: 'The price of each AI version in US dollars per million output tokens: the value of the link that lists the version here.', under: ['USDollars'] }
];
// The models each AI app makes pictures and video with, best first, the way its versions are listed: a list under the
// app, the model id on the link that lists each, and its price on the ledger. Prices read in December 2026 for the
// settings Mench asks for (pictures at 1K, low quality where there is a choice; video at 720p). An image model priced by
// the token is listed under @InputPrice and @OutputPrice instead. [app, list, kind, maker, [handle, name, model id, price]]
const MEDIA = [
  ['ChatGPT', 'ChatGPTImageModels', 'image', 'OpenAI', [['GPTImage25Flare', 'GPT Image 2.5 Flare', 'gpt-image-2.5-flare', { input: '2.5', output: '15' }], ['GPTImage25Sunburst', 'GPT Image 2.5 Sunburst', 'gpt-image-2.5-sunburst', { input: '2.5', output: '15' }]]],
  ['Grok', 'GrokImageModels', 'image', 'xAI', [['GrokImagineImage2', 'Grok Imagine Image 2.0', 'grok-imagine-image-2.0', { each: '0.04' }], ['GrokImagineImage', 'Grok Imagine Image', 'grok-imagine-image', { each: '0.02' }]]],
  ['Grok', 'GrokVideoModels', 'video', 'xAI', [['GrokImagineVideo15', 'Grok Imagine Video 1.5', 'grok-imagine-video-1.5', { each: '0.14' }], ['GrokImagineVideo15Lite', 'Grok Imagine Video 1.5 Lite', 'grok-imagine-video-1.5-lite', { each: '0.03' }]]],
  ['GeminiAI', 'GeminiAIImageModels', 'image', 'Google', [['NanoBanana2', 'Nano Banana 2', 'gemini-3.1-flash-image', { each: '0.067' }], ['NanoBananaPro', 'Nano Banana Pro', 'gemini-3-pro-image', { each: '0.134' }], ['NanoBanana2Lite', 'Nano Banana 2 Lite', 'gemini-3.1-flash-lite-image', { each: '0.0336' }]]],
  ['Muse', 'MuseImageModels', 'image', 'Meta', [['MuseImage10', 'Muse Image 1.0', 'muse-image-1.0', { each: '0.01' }]]],
  ['GeminiAI', 'GeminiAIVideoModels', 'video', 'Google', [['GeminiOmni12Flash', 'Gemini Omni 1.2 Flash', 'gemini-omni-1.2-flash', { each: '0.07' }]]]
];
function mediaLists() {
  const out = [];
  for (const [app, list, kind, maker, models] of MEDIA) {
    out.push({ handle: list, name: app + (kind === 'image' ? ' Image Models' : ' Video Models'), cover: kind === 'image' ? 'far fa-image' : 'far fa-film', bio: 'The models @' + app + ' makes ' + (kind === 'image' ? 'pictures' : 'video') + ' with for its answers, best first. The first one your key can use is the one asked.', under: [app] });
    models.forEach(([handle, name, model, price], i) => out.push({ handle, name, cover: kind === 'image' ? 'far fa-image' : 'far fa-film', bio: name + ', made by ' + maker + ' (' + model + '). It makes the ' + (kind === 'image' ? 'pictures' : 'video') + ' in the answers of @' + app + ', with your own key.',
      under: [[list, i + 1, model], ...(price.each ? [[kind === 'image' ? 'ImagePrice' : 'VideoPrice', null, price.each]] : [['InputPrice', null, price.input], ['OutputPrice', null, price.output]])] }));
  }
  return out;
}
function versionLists() {
  const out = [];
  for (const [app, list, maker, models] of VERSIONS) {
    out.push({ handle: list, name: app + ' Versions', cover: 'far fa-code-branch', bio: 'Every version of @' + app + ', newest first. Reference @' + app + ' and the first one your key can use answers; reference a version and that one answers.', under: [app] });
    models.forEach(([handle, name, model, pin, pout], i) => out.push({ handle, name, cover: 'far fa-robot', bio: name + ', made by ' + maker + ' (' + model + '). Reference @' + handle + ' in a post and this version answers it, with your own key for @' + app + '.',
      under: [[list, i + 1, model], ...(pin ? [['InputPrice', null, pin]] : []), ...(pout ? [['OutputPrice', null, pout]] : [])] }));
  }
  return out;
}
// Each AI app holds a list of its versions, and each version is a user of its own: reference the app and its latest
// version answers (the first on its list that your key can use); reference a version and that one answers.
// Meta's Muse, asked for by Shervin on 7 December: the app, its versions and its picture model are written as him, like
// every change he asks for (and @todo above).
const MUSE = { handle: 'Muse', name: 'Muse', cover: 'far fa-sparkles', bio: 'Meta\'s Muse models (Muse Spark, Muse Wonder), on Mench. Follow @Muse, connect it with your own key from the Meta Model API, and reference it in a post: it answers in public.', under: [['AIApps', 6]] };
WANT.push(MUSE, ...USAGE, ...versionLists(), ...mediaLists());
for (const w of WANT) if (/^Muse/.test(w.handle)) w.by = 'Shervin';

// Every icon the page draws is the cover of a user on the ledger (Shervin, 8 December: nothing on screen is made from
// thin air). The page names an icon by the handle of its user, "Icon" and the icon's name; the picture drawn is that
// user's cover, read live, so changing the cover on the ledger changes the icon everywhere. They are listed under
// @Interface, which is placed under @Legend. [the icon's name, what the user is called]
const ICONS = [
  ['home', 'Home'],
  ['search', 'Search'],
  ['bell', 'Alert'],
  ['bookmark', 'Bookmark'],
  ['link', 'Link'],
  ['user', 'Person'],
  ['ellipsis-h', 'More'],
  ['ellipsis', 'Others'],
  ['plus', 'Add'],
  ['feather', 'Write'],
  ['comment', 'Comment'],
  ['retweet', 'Repost'],
  ['heart', 'Like'],
  ['chart-bar', 'Views'],
  ['share', 'Share'],
  ['image', 'Picture'],
  ['film', 'Film'],
  ['list-ul', 'List'],
  ['hashtag', 'Post'],
  ['at', 'User'],
  ['arrow-left', 'Go back'],
  ['times', 'Close'],
  ['check', 'Done'],
  ['lock', 'Locked'],
  ['play', 'Play'],
  ['chevron-right', 'Next'],
  ['redo', 'Again'],
  ['eye', 'Seen'],
  ['arrow-right', 'Go on'],
  ['chevron-down', 'Open'],
  ['chevron-left', 'Previous'],
  ['grid', 'Grid'],
  ['eye-slash', 'Private'],
  ['square', 'Unchecked'],
  ['square-check', 'Checked'],
  ['calendar', 'Calendar'],
  ['calendar-day', 'Day'],
  ['folder', 'Folder'],
  ['folder-open', 'Open folder'],
  ['circle', 'Circle'],
  ['circle-check', 'Circle checked'],
  ['circle-xmark', 'Circle crossed'],
  ['circle-half-stroke', 'Half circle'],
  ['clock-rotate-left', 'History'],
  ['list-check', 'Checklist'],
  ['clock', 'Clock'],
  ['sun', 'Light'],
  ['moon', 'Dark'],
  ['desktop', 'Device'],
  ['box-archive', 'Archive'],
  ['robot', 'Robot'],
  ['language', 'Language'],
  ['gauge-high', 'Gauge'],
  ['cube', 'Cube'],
  ['code-branch', 'Branch'], ['bars', 'Menu'], ['chevron-up', 'Fold'],
  ['face-smile', 'Smile'],
  // the groups of emojis, by their own pictures rather than by an emoji (Shervin, 8 December)
  ['hand', 'People'],
  ['paw', 'Animals and nature'],
  ['burger', 'Food and drink'],
  ['plane', 'Travel and places'],
  ['futbol', 'Activities'],
  ['lightbulb', 'Objects'],
  ['flag', 'Flags'],
  ['unlock', 'Unlocked'],
  // the pictures of the copy, poll, quote and why-this-post buttons (8 December)
  ['copy', 'Copy'], ['square-poll-horizontal', 'Poll'], ['quote-left', 'Quote'], ['circle-question', 'Question'],
  ['microphone', 'Microphone'], ['stop', 'Stop'], ['key', 'Key'],
  // the picture of the form builder in the writing bar (9 December); the robot of the AI apps was here already
  ['input-text', 'Text box'],
  // the button that gives a task its due date, where it has none (Shervin, 9 December: "a calendar star button")
  ['calendar-star', 'Set a date'], ['gear', 'Settings'], ['filter', 'Filter'], ['pause', 'Pause'], ['star', 'Rating'], ['credit-card', 'Card'], ['file-invoice', 'Invoice'], ['circle-info', 'Note'], ['building', 'Workspace'],
  ['mobile-screen', 'Phone']
];
// One icon's user has a handle of its own: @IconSearch was already an app on the ledger (User Cover Search), so the
// magnifying glass is @IconMagnifier.
const ICON_HANDLE = { search: 'IconMagnifier' };
const iconHandle = name => ICON_HANDLE[name] || 'Icon' + String(name).split(/[^a-z0-9]+/i).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
// Duplicate (Shervin, 8 December): an entry of the dropdowns on a user and on a post (@SourceDropdown 12887, @IdeaDropdown
// 11047). It opens a copy in a window, to change before it is saved as a new user or a new post.
// Copy (Shervin, 8 December): a standard entry of the dropdowns of a user and of a post, and of a workspace's and a task's
// ⋯ in Tasks. It puts the handle with its @, or the hashtag with its #, on the clipboard to paste anywhere.
// How wide a member keeps the second menu of an app (Shervin, 8 December): one field of every member's profile. Its answer
// is the value of the link that places the member under it, one width per app, as "tasks=260 messages=320" (pixels).
WANT.push({ handle: 'SecondMenuWidth', name: 'Second menu width', cover: 'far fa-left-right', by: 'Shervin',
  bio: 'How wide you keep the second menu of an app (the lists and workspaces of Tasks, the conversations of Messages). Drag its edge to change it; the width is kept here, one for each app, in pixels.',
  under: ['DynamicInputField'] });
// Asked for by Shervin on 8 December, from the thirty ideas he checked: invitations, muted words, a member's own data.
WANT.push(
  { handle: 'Invited', name: 'Invited', cover: 'far fa-envelope-open-text', by: 'Shervin',
    bio: 'Who invited whom: a link from the member who shared an invite link to the member who joined through it. The two follow each other from the start.',
    under: [['Follows', 19]] },
  { handle: 'InviteLink', name: 'Copy invite link', cover: 'far fa-user-plus', by: 'Shervin',
    bio: 'Puts your personal invite link on your clipboard. Whoever joins through it follows you, and you follow them back.', under: [12887] },
  { handle: 'DownloadMyData', name: 'Download my data', cover: 'far fa-download', by: 'Shervin',
    bio: 'Everything you wrote and every link you made or that names you, as one JSON file, and your posts as one Markdown document.', under: [12887] },
  { handle: 'MutedWords', name: 'Muted words', cover: 'far fa-volume-xmark', by: 'Shervin',
    bio: 'Words, #hashtags and @handles you do not want in your feeds, separated by commas. Posts that hold one are left out of For You, Following and Trending. Nobody is blocked, and only you see this list.',
    under: ['UniversalDynamicInputs', 'DynamicInputField', 4255] });
// Messages (Shervin, 8 December): requests from people a member does not follow, and reactions inside a chat.
WANT.push(
  { handle: 'MessageRequests', name: 'Requests', cover: 'far fa-envelope-dot', by: 'Shervin',
    bio: 'Messages from people you do not follow wait here until you accept them or answer. Accepting someone moves their chats to your messages.',
    under: [['Messages', 1]] },
  // The menus of Messages' list of conversations (Shervin, 14 December 2026, 3:27 am: "filter those messages based on date,
  // status, etc., and even property or connection ... grouped in different ways"). Each menu is a user under @Messages and
  // its choices are the users under it, drawn in the order of its followers with their own names and icons.
  { handle: 'MessagesStatus', name: 'Status', cover: 'far fa-inbox', by: 'Shervin',
    bio: 'Which conversations Messages lists: the ones still pending, the ones marked done, or all of them.', under: [['Messages', 2]] },
  // who waits for a reply: what the number beside Messages counts (Shervin, 22 December 2026, 1:18 pm). Born with the number 1, it stands before Pending, the older of the two
  { handle: 'MessagesWaiting', name: 'Waiting', cover: 'far fa-hourglass-half', by: 'Shervin', bio: 'Conversations where the guest had the last word in the last 7 days, and nobody has answered them or marked them done. The number beside Messages counts these.', under: [['MessagesStatus', 1]] },
  { handle: 'MessagesPending', name: 'Pending', cover: 'far fa-clock', by: 'Shervin', bio: 'Conversations nobody has marked done yet: where every conversation a connection brings in starts.', under: [['MessagesStatus', 1]] },
  { handle: 'MessagesDone', name: 'Done', cover: 'far fa-check', by: 'Shervin', bio: 'Conversations someone marked done. A new message brings one back to pending.', under: [['MessagesStatus', 2]] },
  { handle: 'MessagesAll', name: 'All', cover: 'far fa-layer-group', by: 'Shervin', bio: 'Every conversation, pending and done.', under: [['MessagesStatus', 3]] },
  { handle: 'MessagesDates', name: 'Date', cover: 'far fa-calendar', by: 'Shervin',
    bio: 'When the newest message of a conversation came, in your own clock.', under: [['Messages', 3]] },
  { handle: 'MessagesAnyTime', name: 'Any time', cover: 'far fa-infinity', by: 'Shervin', bio: 'Conversations from any day.', under: [['MessagesDates', 1]] },
  { handle: 'MessagesToday', name: 'Today', cover: 'far fa-calendar-day', by: 'Shervin', bio: 'Conversations whose newest message came today.', under: [['MessagesDates', 2]] },
  { handle: 'MessagesYesterday', name: 'Yesterday', cover: 'far fa-calendar-minus', by: 'Shervin', bio: 'Conversations whose newest message came yesterday.', under: [['MessagesDates', 3]] },
  { handle: 'MessagesLast7Days', name: 'Last 7 days', cover: 'far fa-calendar-week', by: 'Shervin', bio: 'Conversations whose newest message came in the last 7 days, today included.', under: [['MessagesDates', 4]] },
  { handle: 'MessagesLast30Days', name: 'Last 30 days', cover: 'far fa-calendar-days', by: 'Shervin', bio: 'Conversations whose newest message came in the last 30 days, today included.', under: [['MessagesDates', 5]] },
  { handle: 'MessagesLast90Days', name: 'Last 90 days', cover: 'far fa-calendar-lines', by: 'Shervin', bio: 'Conversations whose newest message came in the last 90 days, today included.', under: [['MessagesDates', 6]] },
  { handle: 'MessagesBetweenDates', name: 'Between dates', cover: 'far fa-arrows-left-right', by: 'Shervin', bio: 'Conversations whose newest message came between two days you choose, both included.', under: [['MessagesDates', 7]] },
  { handle: 'MessagesGroupBy', name: 'Group by', cover: 'far fa-object-group', by: 'Shervin',
    bio: 'How Messages groups its conversations. Each group is in the order of its newest message, and says how many it holds.', under: [['Messages', 4]] },
  { handle: 'MessagesNewestFirst', name: 'Newest first', cover: 'far fa-arrow-down-wide-short', by: 'Shervin', bio: 'No groups: every conversation in the order of its newest message.', under: [['MessagesGroupBy', 1]] },
  { handle: 'MessagesByDate', name: 'Date', cover: 'far fa-calendar', by: 'Shervin', bio: 'Today, yesterday, the last 7 and 30 days, then month by month.', under: [['MessagesGroupBy', 2]] },
  { handle: 'MessagesByProperty', name: 'Property', cover: 'far fa-house', by: 'Shervin', bio: 'The property each conversation is about, as its connection names it.', under: [['MessagesGroupBy', 3]] },
  { handle: 'MessagesByConnection', name: 'Connection', cover: 'far fa-plug', by: 'Shervin', bio: 'The connection that brought each conversation in.', under: [['MessagesGroupBy', 4]] },
  { handle: 'MessagesByKind', name: 'Kind', cover: 'far fa-shapes', by: 'Shervin', bio: 'Guest conversations, reviews, emails, texts and WhatsApp chats, each apart.', under: [['MessagesGroupBy', 5]] },
  { handle: 'MessagesByStatus', name: 'Status', cover: 'far fa-inbox', by: 'Shervin', bio: 'Pending and done, apart.', under: [['MessagesGroupBy', 6]] },
  { handle: 'MessageAccepted', name: 'Accept Messages', cover: 'far fa-envelope-circle-check', by: 'Shervin',
    bio: 'A member accepted messages from a user they do not follow: their chats leave Requests. A link from the member to that user; one of the hidden types.',
    under: [['Follows', 20], 'HiddenTransaction'] },
  { handle: 'MessageReaction', name: 'Reaction', cover: 'far fa-face-smile-plus', by: 'Shervin',
    bio: 'An emoji a member put on a message in a chat. A link from the member at the message, with the emoji as its value; one of the hidden types.',
    under: [['Views', 28], 'HiddenTransaction'] });
// Drafts and scheduling (Shervin, 8 December, from the thirty ideas he checked).
WANT.push(
  { handle: 'Draft', name: 'Draft', cover: 'far fa-file-pen', by: 'Shervin',
    bio: 'A post a member is still writing, or one set to be published later. A link at the member, with its words, which only they read, and, for a scheduled post, its time as the number; one of the hidden types.',
    under: ['Follows', 'HiddenTransaction'] },
  { handle: 'Drafts', name: 'Drafts', cover: 'far fa-clock', by: 'Shervin',
    bio: 'Keep a post to finish later, or set the time it is published. Your drafts are yours alone: only you read them.',
    under: [['NewIdea', 2]] },
  { handle: 'SchedulePost', name: 'Schedule', cover: 'far fa-calendar-clock', by: 'Shervin',
    bio: 'Publishes a post at the time you set. Until then it waits among your drafts, where you can change it or take it back.',
    under: [['NewIdea', 3]] });
// Voice notes (Shervin, 8 December, from the thirty ideas he checked).
WANT.push(
  { handle: 'VoiceNote', name: 'Voice Note', cover: 'far fa-microphone', by: 'Shervin',
    bio: 'Record up to five minutes of sound where you write a post or a message. It is kept as a file, a user under @Audio, and plays where the post or the message shows it.',
    under: [['NewIdea', 4]] });
// Loops (Shervin, 9 December): posts that run again and again, each at the times its own line says.
WANT.push(
  { handle: 'Loops', name: 'Loops', cover: 'far fa-arrows-rotate', by: 'Shervin',
    bio: 'Posts that run again and again. Reference @Loops on a line of its own, followed by when to run as five cron fields in UTC (minute, hour, day of month, month, day of week): @Loops 0 9 * * * runs every day at 9:00. Each time, the AI apps the post references answer it afresh, shown the whole tree it starts, on its writer\'s own keys.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'LoopRun', name: 'Loop Run', cover: 'far fa-arrows-rotate', by: 'Shervin',
    bio: 'One run of a loop, as a view of its post. Who wrote it is who started that run: Loops when its time came, or the member who ran it by hand. A blank one looked and found nothing to add or change; otherwise its value says what was added or changed, or why the run was not done. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'LoginAsTakeover', name: 'Login As Takeover', cover: 'far fa-user-secret', by: 'Shervin',
    bio: 'A member who holds the superpower of Ideation signed in as another member with Login As: a link from them to that member, written by them. Its value is "in" when they signed in as that member, and "back" when they came back to themselves. One of the hidden types.',
    under: ['Follows', 'HiddenTransaction'] },
  { handle: 'LoopPaused', name: 'Loop Paused', cover: 'far fa-pause', by: 'Shervin',
    bio: 'A loop its member paused: a link at the post, written by who paused it. While it stands the loop does not run when its time comes; it is voided to set the loop going again. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'NewLoop', name: 'New Loop', cover: 'far fa-plus', by: 'Shervin',
    bio: 'Starts a post that runs again and again: say when on its @Loops line, reference the AI apps to ask, and write what they are to do.',
    under: [['Loops', 1]] },
  { handle: 'RunLoopNow', name: 'Run now', cover: 'far fa-play', by: 'Shervin',
    bio: 'Runs this loop once now, whatever its times say.',
    under: [['Loops', 2]] },
  { handle: 'PauseLoop', name: 'Pause', cover: 'far fa-pause', by: 'Shervin',
    bio: 'Pauses this loop: it does not run when its time comes until it is resumed. Running it by hand still works.',
    under: [['Loops', 3]] },
  { handle: 'ResumeLoop', name: 'Resume', cover: 'far fa-play', by: 'Shervin',
    bio: 'Sets a paused loop going again on its times.',
    under: [['Loops', 4]] });
// Workspaces (Shervin, 11 December, 6:57 pm; apps/3900164.js): what was called a company is a workspace. Every member has their own,
// personal workspace, the one they are in until they choose another; a connection is made for a workspace, and can be shared
// with more than one, or taken back to its maker's own. The one a member is in decides what Listings, Reservations, Ratings,
// Channels and Genie Billing show them. A workspace is a user placed under @Workspaces (or one a connection already imports
// for); who belongs to it, by the rule connections always used: placed under it by whoever made it or by an administrator.
WANT.push(
  { handle: 'Workspaces', name: 'Projects', cover: 'far fa-building', by: 'Shervin',
    bio: 'The projects you belong to, and the one you are in. Your personal project is your own; a shared one, such as a company, has members, and the connections shared with it are read by all of them. Switch, and Listings, Reservations, Ratings, Channels and Genie Billing show that project. Make a new one, ask to join one, and choose which projects each of your connections is shared with.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // A pin in a member's left menu (Shervin, 12 December 2026, 1:31 pm): a link of this type from a user to the member who
  // pinned it, or from the member at a post. The member's own, written and taken back by them alone.
  // The credentials vault (Shervin, 11 and 12 December 2026): the app, and the hidden type of a credential kept in it
  { handle: 'Credentials', name: 'Credentials', cover: 'far fa-key', by: 'Shervin',
    bio: 'Your credentials vault: what you sign in with elsewhere, each one locked on the ledger and opened only for you. Add one by hand, or bring in an export of LastPass, Apple Passwords, Chrome or Bitwarden, or cells copied from a spreadsheet. For members who hold the superpower of Ideation.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps', 'SuperpowerOfIdeation'] },
  { handle: 'VaultEntry', name: 'Vault Credential', cover: 'far fa-key', by: 'Shervin',
    bio: 'A credential in a member\'s vault: a link from the member to themselves whose value is locked, read by no page, search or export. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'MenuPin', name: 'Pinned In Menu', cover: 'far fa-thumbtack', by: 'Shervin',
    bio: 'A user or a post a member pinned in their left menu: a link from the user to the member, or from the member at the post. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'WorkspaceNow', name: 'Workspace In Use', cover: 'far fa-building', by: 'Shervin',
    bio: 'The workspace a member is in: a link from this to the member, written by them, whose number is the workspace (their own id for their personal one). One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] });

// The app layer (Shervin, 12 December 2026, 12:10 pm; applayer.js): "Every single view that loads needs to be an app.
// Browsing users would be an app, browsing post would be an app ... create apps for the missing views that do not have a
// distinct app yet." Two pages had none: a post's own page and a user's own page. Each asks for what it opens on (the
// ledger's lists of inputs, by their ids) and opens at the address that post or user always had. And the field of a
// chain that names its app, listed with the other fields of a chain (@chains) after the last of them, as the column
// stands last in the table. The windows that write a post or a user were on the ledger already: see PLACE.
WANT.push(
  { handle: 'Post', name: 'Post', cover: 'far fa-hashtag', by: 'Shervin',
    bio: 'A post on its own page: its words, the posts that lead to it and the posts it leads to, its replies, and who saw it. Every post opens here, at its hashtag.',
    under: ['apps', 42911] },
  { handle: 'Profile', name: 'Profile', cover: 'far fa-at', by: 'Shervin',
    bio: 'A user on their own page: who they are, their posts, what mentions them, who they follow and who follows them. Every user opens here, at @ and their handle.',
    under: ['apps', 42905] },
  { handle: 'ChainApp', name: 'Chain App', cover: 'far fa-grid-2 fa-sharp', by: 'Shervin',
    bio: 'The app a chain was written through: the page or the window its writer was in, or the job that ran. A chain written before 12 December 2026 names none.',
    under: [[4341, 15]] });

// Multi Calendar (Shervin, 13 December 2026, 7:23 pm): "multiple calendars of all the properties that are Genie-activated
// ... their existing reservations: the ones that are currently staying, and the ones that would be future check-in", each
// reservation a bar from start to end; one pressed opens the reservation with its guest's chat, its property and its guest.
WANT.push(
  { handle: 'MultiCalendar', name: 'Multi Calendar', cover: 'far fa-calendar-week', by: 'Shervin',
    bio: 'Every property Genie is on for, one calendar each, side by side: each reservation a bar from its check-in to its check-out, the guests staying now in green and the ones still to come in blue. Press one for the reservation, its guest\'s chat, its property and its guest.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] });
// Licenses (Shervin, 14 December 2026, 12:30 am): "a new app called Licenses ... Genie-activated listings that are also
// PMS-activated and channel-listed on the PMS ... referenced against all the channels that the license is published live
// ... only ... Airbnb, VRBO, and Booking.com ... Each listing is assumed not to have a license ... one of the team members or
// homeowners ... as the license holder ... the license local number and then the license federal number ... a potential
// license expiry date ... the licensee email and the licensee phone number." A listing's license is links from the listing,
// written by a member who reads its connections, each to the license holder (a team user or a home owner its PMS brought
// in): the holder alone, then each number, date, email and phone as the value of a link of its own type. The newest stands.
// What a loop that references @LiveRatings found of the numbers on a live page is a link from the listing to the channel.
WANT.push(
  { handle: 'Licenses', name: 'Licenses', cover: 'far fa-id-card', by: 'Shervin',
    bio: 'The license of each listing Genie is on for that its PMS has active and listed: who holds it (a team user or a home owner), its local and its provincial or federal numbers, when each expires, and the holder\'s email and phone. Against Airbnb, Vrbo and Booking.com: where the listing is live, and whether its live page shows the numbers.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  ...[['LicenseHolder', 'License Holder', 'far fa-user-tie', 'Who holds a listing\'s license: a link from the listing to a team user or a home owner its PMS brought in. Every other part of the license is a link to the same holder.'],
    ['LicenseLocalNumber', 'Local License Number', 'far fa-hashtag', 'A listing\'s local license number (a city\'s business licence, say): the value of a link from the listing to its license holder.'],
    ['LicenseLocalExpires', 'Local License Expires', 'far fa-calendar-xmark', 'The day a listing\'s local license expires, as YYYY-MM-DD: the value of a link from the listing to its license holder. None: it does not expire.'],
    ['LicenseFederalNumber', 'Provincial or Federal License Number', 'far fa-hashtag', 'A listing\'s provincial, state or federal registration number: the value of a link from the listing to its license holder.'],
    ['LicenseFederalExpires', 'Provincial or Federal License Expires', 'far fa-calendar-xmark', 'The day a listing\'s provincial or federal registration expires, as YYYY-MM-DD: the value of a link from the listing to its license holder. None: it does not expire.'],
    ['LicenseEmail', 'Licensee Email', 'far fa-envelope', 'The license holder\'s email for a listing\'s license: the value of a link from the listing to its license holder.'],
    ['LicensePhone', 'Licensee Phone', 'far fa-phone', 'The license holder\'s phone for a listing\'s license: the value of a link from the listing to its license holder.'],
    ['LicenseSeen', 'License Seen Live', 'far fa-eye', 'What a loop that references @LiveRatings found of a listing\'s license numbers on its live page on a channel: a link from the listing to the channel, the numbers it looked for as its value and, as its number, 1 where the local one was there and 2 where the other was (3: both). Written again only when it changed.']
  ].map(([handle, name, cover, bio], i) => ({ handle, name, cover, by: 'Shervin', bio, under: [['Licenses', i + 1], 'Follows', 'HiddenTransaction'] })));
// Task Mapper (Shervin, 15 December 2026, 7:39 am; apps/7691979.js): "map all the tasks of the checkout cleaning jobs of all
// the reservations that have been imported by PMS connections that have Genie activated ... the active checkouts ... at the
// top of the page with their corresponding tasks ... At the bottom ... the corresponding tasks that have been created and
// cancelled ... In this view, we would audit ... and make sure everything is as expected." It reads, and writes nothing.
WANT.push(
  { handle: 'TaskMapper', name: 'Task Mapper', cover: 'far fa-diagram-project', by: 'Shervin',
    bio: 'Every checkout of the listings Genie is on for, beside the cleaning task made for it: the reservation and the task a press away, when the task was made, its state and its people. Below them, the cleaning tasks that were cancelled or moved, with why: the reservation was cancelled, extended or moved. What needs a look is marked.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] });
// Custom Fields (Shervin, 15 December 2026, 8:04 am; portfolio.js customGrid): "map all the custom fields of all the
// properties of all the PMS connections that have been loaded onto the system that are Genie-activated properties ... the
// latest value of the custom field data that we have on chain on Mench ... a table showing the listings tightly per row and
// then the corresponding custom fields in the columns." It reads, and writes nothing.
WANT.push(
  { handle: 'CustomFields', name: 'Custom Fields', cover: 'far fa-table-cells', by: 'Shervin',
    bio: 'Every listing Genie is on for, a line each, and each custom field its PMS connections brought in, a column each: the newest value the ledger holds for it, with when it was written. A room with no value of its own shows its multi-unit\'s, marked as such.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] });
// Calendar (Shervin, 14 December 2026, 4:55 pm): "give the different views: daily, weekly, or monthly view. And allow each
// user to click on the customized calendar settings to get a range of 5 to 8 standard settings that they get to choose on
// their custom calendar (such as which day of the week to start their calendar, etc.)." The views are users under
// @CalendarViews and the settings users under @CalendarSettings, each with its choices under it, all under the app and
// drawn in the order of their followers with their own names. A member's choice is a link from the choice to them, written
// by them; with none, the first choice stands (apps/44349.js).
WANT.push(
  { handle: 'CalendarViews', name: 'View', cover: 'far fa-table-cells', by: 'Shervin', bio: 'How Calendar lays out its days: a month, a week or one day.', under: [['calendar', 1]] },
  // Which events Calendar shows, Loops' filters of a loop's views, and Tasks' groups by due day: menus that were drawn in the
  // code's own order until 16 December 2026 (Shervin, 12:10 pm, saying yes to "Move the remaining menus onto the ledger ...
  // starting with Tasks, Calendar and Loops"). Each is a user under its list, drawn in the list's followers' order by its own name.
  // Context (Shervin, 18 December 2026, 4:04 am: "Create a new app called Context where I can go and see the context per project
  // ... the input could be any user ... Optimize Context"). Written first on its own, so the app's files can be named by the id
  // mench.com gives it; it is placed among the apps when they are pushed, and taken off @ContextBeingBuilt then.
  { handle: 'Context', name: 'Context', cover: 'far fa-brain', by: 'Shervin', bio: 'Any user\'s context in one place: what AIs are told when a post names it, the open posts that reference it and the users linked to it. Optimize Context rewrites the posts of it you wrote, with your own AI: summarize, enhance or say what to do, then read and keep each new version.', under: [['ContextAssemble', 20], ['ContextBeingBuilt', 20]] },
  { handle: 'CalendarShow', name: 'Which events', cover: 'far fa-calendar-check', by: 'Shervin', bio: 'Which of its events Calendar shows: those to come, those gone by, or all of them.', under: [['calendar', 3]] },
  { handle: 'CalendarUpcoming', name: 'Upcoming', cover: 'far fa-forward', by: 'Shervin', bio: 'The events still to come, and today\'s.', under: [['CalendarShow', 1]] },
  { handle: 'CalendarPast', name: 'Past', cover: 'far fa-backward', by: 'Shervin', bio: 'The events that have gone by.', under: [['CalendarShow', 2]] },
  { handle: 'CalendarAll', name: 'All', cover: 'far fa-calendar', by: 'Shervin', bio: 'Every event, gone by and to come.', under: [['CalendarShow', 3]] },
  // Shervin, 18 December 2026, 5:55 am: "show a new tab under the Calendar app, which differentiates between My Calendar and
  // Multi Calendar". The two calendars Calendar holds, for a member with a property Genie is on for: their own, and the
  // Multi Calendar app (placed here too, below), in this list's order.
  { handle: 'CalendarKinds', name: 'Which calendar', cover: 'far fa-calendars', by: 'Shervin', bio: 'The calendars Calendar holds: your own, and Multi Calendar where Genie is on for a property you read.', under: [['calendar', 4]] },
  { handle: 'MyCalendar', name: 'My Calendar', cover: 'far fa-calendar-user', by: 'Shervin', bio: 'Every date on the ledger that bears on you: your tasks, the dates your posts carry, the days you wrote.', under: [['CalendarKinds', 1]] },
  { handle: 'LoopViewKinds', name: 'Which views to show', cover: 'far fa-filter', by: 'Shervin', bio: 'The filters of a loop\'s views in Loops: what each run of it came to.', under: [['Loops', 8]] },
  { handle: 'LoopViewsAll', name: 'All', cover: 'far fa-list', by: 'Shervin', bio: 'Every run of the loop.', under: [['LoopViewKinds', 1]] },
  { handle: 'LoopViewsSaid', name: 'Said something', cover: 'far fa-comment', by: 'Shervin', bio: 'The runs that said something: what they added or changed, or why they were not done.', under: [['LoopViewKinds', 2]] },
  { handle: 'LoopViewsFound', name: 'Added or changed', cover: 'far fa-circle-plus', by: 'Shervin', bio: 'The runs that added or changed something.', under: [['LoopViewKinds', 3]] },
  { handle: 'LoopViewsTrouble', name: 'Not done', cover: 'far fa-circle-exclamation', by: 'Shervin', bio: 'The runs that could not do their work, with why.', under: [['LoopViewKinds', 4]] },
  { handle: 'LoopViewsNone', name: 'Nothing new', cover: 'far fa-circle', by: 'Shervin', bio: 'The runs that looked and found nothing to add or change.', under: [['LoopViewKinds', 5]] },
  { handle: 'TaskDueGroups', name: 'Due', cover: 'far fa-calendar-days', by: 'Shervin', bio: 'How Tasks groups the tasks it lists, by when each is due.', under: [['tasks', 30]] },
  { handle: 'TasksOverdue', name: 'Overdue', cover: 'far fa-circle-exclamation', by: 'Shervin', bio: 'Due before today and not done.', under: [['TaskDueGroups', 1]] },
  { handle: 'TasksDueToday', name: 'Today', cover: 'far fa-sun', by: 'Shervin', bio: 'Due today.', under: [['TaskDueGroups', 2]] },
  { handle: 'TasksDueTomorrow', name: 'Tomorrow', cover: 'far fa-sunrise', by: 'Shervin', bio: 'Due tomorrow.', under: [['TaskDueGroups', 3]] },
  { handle: 'TasksDueThisWeek', name: 'This week', cover: 'far fa-calendar-week', by: 'Shervin', bio: 'Due later this week, up to Sunday.', under: [['TaskDueGroups', 4]] },
  { handle: 'TasksDueNextWeek', name: 'Next week', cover: 'far fa-calendar-plus', by: 'Shervin', bio: 'Due next week, Monday to Sunday.', under: [['TaskDueGroups', 5]] },
  { handle: 'TasksDueLater', name: 'Later on', cover: 'far fa-calendar', by: 'Shervin', bio: 'Due after next week.', under: [['TaskDueGroups', 6]] },
  { handle: 'TasksNoDueDate', name: 'No due date', cover: 'far fa-calendar-xmark', by: 'Shervin', bio: 'With no due date.', under: [['TaskDueGroups', 7]] },
  { handle: 'CalendarMonthView', name: 'Month', cover: 'far fa-calendar', by: 'Shervin', bio: 'A month at a time, each day a square with its events.', under: [['CalendarViews', 1]] },
  { handle: 'CalendarWeekView', name: 'Week', cover: 'far fa-calendar-week', by: 'Shervin', bio: 'A week at a time, its days side by side, hour by hour.', under: [['CalendarViews', 2]] },
  { handle: 'CalendarDayView', name: 'Day', cover: 'far fa-calendar-day', by: 'Shervin', bio: 'One day, hour by hour, with every event of it.', under: [['CalendarViews', 3]] },
  { handle: 'CalendarSettings', name: 'Calendar settings', cover: 'far fa-sliders', by: 'Shervin', bio: 'How your calendar looks to you: the day its weeks start on, the view it opens on, how times are written and more. Yours alone.', under: [['calendar', 2]] },
  ...[['CalendarWeekStarts', 'Week starts on', 'far fa-calendar-week', 'The day each week of your calendar starts on.', [['CalendarWeekStartsSunday', 'Sunday'], ['CalendarWeekStartsMonday', 'Monday'], ['CalendarWeekStartsSaturday', 'Saturday']]],
    ['CalendarOpensOn', 'Opens on', 'far fa-table-cells', 'The view your calendar opens on.', [['CalendarOpensMonth', 'Month'], ['CalendarOpensWeek', 'Week'], ['CalendarOpensDay', 'Day']]],
    ['CalendarTimeFormat', 'Time format', 'far fa-clock', 'How the times of your events are written.', [['CalendarTime12Hour', '12-hour (1:30 pm)'], ['CalendarTime24Hour', '24-hour (13:30)']]],
    ['CalendarWeekends', 'Weekends', 'far fa-umbrella-beach', 'Whether Saturdays and Sundays have a column in the month and week views.', [['CalendarWeekendsShown', 'Shown'], ['CalendarWeekendsHidden', 'Hidden']]],
    ['CalendarDayStartsAt', 'Day starts at', 'far fa-sunrise', 'The first hour the week and day views show. An event earlier than it is shown in that first hour.', [['CalendarDayFromMidnight', 'Midnight'], ['CalendarDayFrom6', '6 am'], ['CalendarDayFrom7', '7 am', true], ['CalendarDayFrom8', '8 am'], ['CalendarDayFrom9', '9 am']]],
    ['CalendarPastEvents', 'Events left aside', 'far fa-eye-low-vision', 'What happens to the events Upcoming or Past leaves aside: shown in light gray, or left out.', [['CalendarPastGray', 'Shown in light gray'], ['CalendarPastHidden', 'Left out']]],
    ['CalendarWrittenPosts', 'Posts you wrote', 'far fa-feather', 'Whether the days show how many posts you wrote on them.', [['CalendarWrittenShown', 'Shown'], ['CalendarWrittenHidden', 'Hidden']]],
    ['CalendarWeekNumbers', 'Week numbers', 'far fa-hashtag', 'Whether each week of the month view says its number in the year.', [['CalendarWeekNumbersHidden', 'Hidden'], ['CalendarWeekNumbersShown', 'Shown']]]
  ].flatMap(([handle, name, cover, bio, choices], i) => [{ handle, name, cover, by: 'Shervin', bio, under: [['CalendarSettings', i + 1]] },
    ...choices.map(([h, n, standard], j) => ({ handle: h, name: n, cover: cover, by: 'Shervin', bio: name + ': ' + n + '.' + ((standard || (j === 0 && !choices.some(c => c[2]))) ? ' Chosen where nothing is.' : ''), under: [[handle, j + 1]] }))]));
// Messages, a conversation's own menu (Shervin, 14 December 2026, 5:40 pm): "each message to have this primary done/undone
// functionality ... a snooze option ... a flag option for every conversation to be set as priority ... a separate option to
// be starred ... generate conversation summary ... show translation ... read functionality ... assign a conversation to a
// specific team user that's activated on Genie". The menus are users under @Messages, drawn in their followers' order
// with their own names; what a person marks is a link of a hidden type on the conversation's first post (apps/3541686.js).
WANT.push(
  { handle: 'MessagesSnoozed', name: 'Snoozed', cover: 'far fa-alarm-snooze', by: 'Shervin', bio: 'Conversations snoozed: done until the time they come back, then pending again, and unread.', under: [['MessagesStatus', 4]] },
  { handle: 'MessagesConversationMenu', name: 'Conversation menu', cover: 'far fa-bars', by: 'Shervin', bio: 'What can be done to a conversation, over it as it opens.', under: [['Messages', 5]] },
  ...[['MessagesMarkRead', 'Read', 'far fa-envelope-open', 'Read or unread. A conversation is unread until it is opened, and again when a new message comes in or its snooze ends.'],
    ['MessagesSnooze', 'Snooze', 'far fa-alarm-snooze', 'Done for now, and back when the time comes: pending again, and unread.'],
    ['MessagesPriority', 'Priority', 'far fa-flag', 'A conversation flagged as a priority, for everyone who reads it.'],
    ['MessagesStar', 'Star', 'far fa-star', 'A conversation you starred: your own, apart from its priority.'],
    ['MessagesMarkDone', 'Done', 'far fa-check', 'Done, or not done. Done is what Guesty calls archived.'],
    ['MessagesMore', 'More', 'far fa-ellipsis', 'More that can be done to a conversation.']
  ].map(([handle, name, cover, bio], i) => ({ handle, name, cover, by: 'Shervin', bio, under: [['MessagesConversationMenu', i + 1]] })),
  { handle: 'MessagesSummarize', name: 'Summarize the conversation', cover: 'far fa-list-radio', by: 'Shervin', bio: 'A summary of the conversation, made by your own AI app with your own key, in your primary language: who, about what, what was said and promised, and what is still open.', under: [['MessagesMore', 1]] },
  { handle: 'MessagesTranslate', name: 'Translate', cover: 'far fa-language', by: 'Shervin', bio: 'The messages of the conversation in another language, your primary language first, made by your own AI app with your own key.', under: [['MessagesMore', 2]] },
  { handle: 'MessagesAssignTo', name: 'Assign to', cover: 'far fa-user-tag', by: 'Shervin', bio: 'The team user a conversation is given to, among those Genie is on for that its connection brought in. Offered where there are two or more.', under: [['Messages', 6]] },
  ...[['MessagesSnooze1Hour', '1 hour', 1], ['MessagesSnooze3Hours', '3 hours', 3], ['MessagesSnooze6Hours', '6 hours', 6], ['MessagesSnooze12Hours', '12 hours', 12], ['MessagesSnooze24Hours', '24 hours', 24], ['MessagesSnooze48Hours', '46 hours', 46], ['MessagesSnoozeCustom', 'Pick a time', 0]]
    .map(([handle, name, hours], i) => ({ handle, name, cover: 'far fa-alarm-snooze', by: 'Shervin', bio: hours ? 'Snoozed for ' + name + ': the value of its link under @MessagesSnooze is how many hours.' : 'Snoozed until a day and a time you choose.', under: [['MessagesSnooze', i + 1, hours ? String(hours) : null]] })),
  { handle: 'MessagesShow', name: 'Show', cover: 'far fa-eye', by: 'Shervin', bio: 'Which of the conversations Messages lists: every one, or only those unread, flagged as a priority, starred or assigned.', under: [['Messages', 7]] },
  ...[['MessagesShowEvery', 'Every conversation', 'far fa-layer-group'], ['MessagesShowUnread', 'Unread', 'far fa-envelope'], ['MessagesShowPriority', 'Priority', 'far fa-flag'], ['MessagesShowStarred', 'Starred', 'far fa-star'], ['MessagesShowAssigned', 'Assigned', 'far fa-user-tag']]
    .map(([handle, name, cover], i) => ({ handle, name, cover, by: 'Shervin', bio: name + '.', under: [['MessagesShow', i + 1]] })),
  { handle: 'ConversationSummary', name: 'Conversation Summary', cover: 'far fa-list-radio', by: 'Shervin', bio: 'A summary of a conversation a connection brought in, made by a member\'s own AI app at their press: a post that references this, limited as the conversation is.', under: [['Messages', 8]] },
  ...[['ConversationRead', 'Conversation Read', 'far fa-envelope-open', 'A conversation read: a link from whoever read it at its first post, its value the second it was read (0: marked unread). The newest stands.'],
    ['ConversationPriority', 'Conversation Priority', 'far fa-flag', 'A conversation flagged as a priority: a link from whoever flagged it at its first post, 1 or 0. The newest stands.'],
    ['ConversationStarred', 'Conversation Starred', 'far fa-star', 'A conversation a member starred: a link from them at its first post, 1 or 0. Each member\'s own; their newest stands.'],
    ['ConversationSnoozed', 'Conversation Snoozed', 'far fa-alarm-snooze', 'A conversation snoozed: a link from whoever snoozed it at its first post, its value the moment it comes back (none: no snooze). The newest stands.'],
    ['ConversationAssigned', 'Conversation Assigned', 'far fa-user-tag', 'Who a conversation is given to: a link from the team user at its first post (value assigned), or from whoever took it away (value unassigned). The newest stands.'],
    ['ConversationAside', 'Made of a Conversation', 'far fa-sparkles', 'What an AI app made of a conversation (a summary, a translation): a link from that post to the conversation\'s first post, its value saying what it is.']
  ].map(([handle, name, cover, bio], i) => ({ handle, name, cover, by: 'Shervin', bio, under: [['Messages', 20 + i], 'Follows', 'HiddenTransaction'] })),
  // A member's primary language, on their profile: the languages are its choices (placed under it once: server.js)
  { handle: 'PrimaryLanguage', name: 'Primary language', cover: 'far fa-language', by: 'Shervin',
    bio: 'The language you read best. Messages offers to translate a conversation into it, and writes its summaries in it.', under: ['UniversalDynamicInputs', 'DynamicInputField', 33331] });
// Checkout cleaning tasks (Shervin, 14 December 2026, 10:42 pm; checkout.js): a loop that references @CheckoutCleaningSync
// has Mench create, retime and cancel its writer's checkout cleaning tasks itself, from the reservations and the PMS custom
// fields, before any AI it names is asked (and that AI is told what was done).
WANT.push({ handle: 'CheckoutCleaningSync', name: 'Checkout Cleaning Sync', cover: 'far fa-broom', by: 'Shervin',
  bio: 'Reference @CheckoutCleaningSync in a loop: each run, Mench reads the reservations checking out in the next 14 days at every listing whose PMS custom field Cleaning Task Template names a template, and keeps one cleaning task for each: a copy of the template, from 11:00 (or the guest\'s later checkout) to 16:00, private to the Cleaning Task Group and given to its cleaners, with the listing\'s Instructions Checkin and Instructions Cleaner. A cancelled or extended stay cancels its task, and a moved or late checkout moves it; the people it is given to are told why. No AI is asked for it.',
  under: [['Loops', 6]] });
// Payroll (Shervin, 14 December 2026, 4:37 and 4:44 pm; apps/7687070.js): "a new payroll app where the manager gets to set the
// frequency of payroll ... Based on that payroll frequency, all the tasks would translate into payroll ... The Canadian
// project would have their payroll, and the US project would have their payroll." A project's payroll settings are links
// from the project of hidden types, written by whoever runs it; a period is a post that references @Payroll and the
// project with its days; an expense or an adjustment is a reply to it. A project's default currency and language are
// links from it under @ProjectCurrency and @ProjectLanguage; a team user added to its team by hand, or taken out, a link
// under @ProjectTeamUser (apps/3900164.js, apps/7687070.js).
WANT.push(
  { handle: 'Payroll', name: 'Payroll', cover: 'far fa-money-check-dollar', by: 'Shervin',
    bio: 'Each project\'s payroll, period by period: the tasks its people finished, at their fixed payout, the time they logged on the others at their hourly rate, the expenses and adjustments added, less their rent. Set how often it is paid and when, the rate and the rent of each person, and add each period, by hand or with a loop that references @PayrollNextPeriod. For who runs the project.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Expenses (Shervin, 16 December 2026, 12:28 am): "an app that allows our team members to log their expenses ... a dollar
  // input ... select one of the properties that are Genie-activated ... an expense title and an expense receipt. They're both
  // required ... creates a new post that logs the amount and maps the property ... it's going to show up in the payroll"
  // 16 December 2026, 4:29 am: "Merge the expenses app into the payroll app ... Reimbursement, which should be the new name we
  // give to expenses". Expenses is a hidden app since (PLACE, @HiddenApp): Payroll's Reimbursements are what it was, and
  // /expenses opens Payroll with the form open (apps/7687070.page.reimburse.js)
  { handle: 'Expenses', name: 'Expenses', cover: 'far fa-receipt', by: 'Shervin',
    bio: 'Log an expense: the amount, in your project\'s currency, the property it was for among the listings Genie is on for, a title and a photo of the receipt. Each one is a post your project reads, and Payroll pays it back with the period it was written in.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Domains (Shervin, 22 December 2026, 1:30 pm): "Take Connect Your Domain from a list of questions to a live website, with
  // nobody in between". It is placed among the apps by the start that brings its page (JOIN, below).
  { handle: 'Domains', name: 'Domains', cover: 'far fa-globe', by: 'Shervin',
    bio: 'Your own website on Mench, under your own domain. Type the domain, see the site as you name it, add the records it shows you, and it goes live by itself. Move it to another domain or close it here too.' },
  // Supply Orders (Shervin, 16 December 2026, 12:56 am): "a new @SupplyOrders app where it also maps to a post tree for Supply
  // Orders that starts off by collecting the property from the list of Genie active properties. Then it gives two options
  // for the order delivery: either today or upon the next checkout." The tree is #SupplyOrderForm (apps/<its id>.js)
  { handle: 'SupplyOrders', name: 'Supply Orders', cover: 'far fa-box-open', by: 'Shervin',
    bio: 'Place a supply order for a property Genie is on for: delivered today, within an hour or two, or at its next checkout, with how many of each item it needs and anything else written in. Its form is a tree of posts, #SupplyOrderForm, and each order is a post your project reads.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Today (Shervin, 18 December 2026, 6:07 am: "I want to give them a dashboard with their main menu on the left (where they can
  // navigate the entire core intelligence of their business and be able to control everything)"; 22 December 2026, 1:18 pm: "Build
  // the 18 December menu as it is ... I start with Today"): the first of the seven new pages of Genie's menu (today.js)
  { handle: 'Today', name: 'Today', cover: 'far fa-calendar-day', by: 'Shervin',
    bio: 'One day of the homes Genie is on for, on one page: what needs you now (guests waiting for a reply, cleans to sort out, arrivals without a unit or who still owe money), who arrives, and who leaves with the clean that follows. Today, or tomorrow.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Reports (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): how the homes are doing (homenumbers.js)
  { handle: 'HostReports', name: 'Reports', cover: 'far fa-chart-line', by: 'Shervin',
    bio: "How the homes Genie is on for are doing: a month's income, occupancy, average night and stays, by home, channel, owner or month, each beside the same month last year.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Owners (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): each homeowner's month (homenumbers.js)
  { handle: 'Owners', name: 'Owners', cover: 'far fa-house-user', by: 'Shervin',
    bio: "Each homeowner your PMS names, with their homes and how their month went. Open one for the month stay by stay, to print or keep as a PDF.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Finance (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): the money of a month (homenumbers.js)
  { handle: 'HostFinance', name: 'Finance', cover: 'far fa-money-bill-transfer', by: 'Shervin',
    bio: "What came in and what goes out in a month, for the homes Genie is on for: income, cleaning, the taxes collected, payroll and what Genie costs, and what each channel brought in.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Pricing (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): prices and coming nights beside the market (pricing.js)
  { handle: 'Pricing', name: 'Pricing', cover: 'far fa-tag', by: 'Shervin',
    bio: "What each home Genie is on for asks for a night, and how booked its next 30 and 7 nights are beside its market, the least booked first. It marks what needs a look and changes no price: that is done in your pricing tool.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Access (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): what is there to let each arriving guest in (access.js)
  { handle: 'Access', name: 'Access', cover: 'far fa-key', by: 'Shervin',
    bio: "The guests who arrive in the coming week, each with what is written down to let them in: check-in instructions, a key code, or the fields you chose. It marks the ones with nothing, and never shows a code.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Issues (Shervin, 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): what went wrong, from the report to the fix (issues.js)
  { handle: 'HomeIssues', name: 'Issues', cover: 'far fa-triangle-exclamation', by: 'Shervin',
    bio: "What went wrong in a home, from the report to the fix. Write down what a guest or a cleaner found, tell the owner, say who fixes it, who pays and what it cost, and follow it until it is fixed. Each issue is a task too.",
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'IssueStep', name: 'Issue Step', cover: 'far fa-stairs', by: 'Shervin',
    bio: 'What a member says of an issue of a home: a link from them to the issue, its value saying what: stage:told, fixer:owner, payer:guest or cost:120.50. The newest of each stands.', under: ['Follows', 'HiddenTransaction'] },
  // Unassign (Shervin, 16 December 2026, 1:48 am): "reservations that are explicitly assigned to the parent of multi-units,
  // which reservations should never be assigned to because they only should be assigned to the child units ... a new app
  // called Unassign ... show all the unassigned reservations currently. The loop every hour ... put them in the unassigned,
  // mapping them to unassigned ... create a new task ... assigned to the administrator of that project"
  { handle: 'Unassign', name: 'Unassign', cover: 'far fa-diagram-subtask', by: 'Shervin',
    bio: 'The reservations a PMS holds on a multi-unit itself, waiting to be given one of its units: every booking under @Unassigned, with its guest, its dates, the multi-unit it is parked on and the task that asks for it to be assigned.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'Unassigned', name: 'Unassigned', cover: 'far fa-circle-question', by: 'Shervin',
    bio: 'The reservations parked on a multi-unit, waiting for a unit. Reference @Unassigned in a loop: each run looks through its writer\'s reservations, reads each one parked on a multi-unit again from its PMS, places it under @Unassigned and asks the administrators of its project to assign it with a task; one given a unit since is taken off and its task finished.',
    under: [['Loops', 5]] },
  // Duplicate Contacts (Shervin, 16 December 2026, 4:07 am): "create a new app called Duplicate Contacts ... all the users
  // that share the same email or phone number. Every time the app loads, it would load 10 ... grouped together, either
  // duplicated by phone number or email ... select the single user that has the most interactions and activity ... to
  // merge everyone else into. I would review this group of 10, and one by one, I would adjust. Then I would click Submit
  // ... Eventually, this app should show nothing, and then we just retire the app."
  { handle: 'DuplicateContacts', name: 'Duplicate Contacts', cover: 'far fa-people-arrows', by: 'Shervin',
    bio: 'Users that share an email address or a phone number, ten groups at a time. In each group the user with the most activity is kept and the others are merged into it, once an administrator has looked the group over and pressed Merge. It shows nothing when no two users share one.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps', 'SuperpowerOfIdeation'] },
  // Skills and Genie AI (Shervin, 16 December 2026, 1:44 am): "For Genie-activated properties, we want to create a new app
  // called Skills. The idea here is that every skill is basically a post that's referencing a skill ... When we identify a
  // certain post as a skill, essentially it means it's a foundational truth for the scope of that skill, depending on how
  // it's been constrained ... We need another app called Genie AI ... a portal, similar to how you see a user interface for
  // ChatGPT or Claude ... Every time an inbound message comes, we want to scan that to see what the intent is and if we can
  // match it to one of the skills ... go through the responding process if we have high confidence. If we don't, then we
  // leave it as pending for a human to review." @Skill is both the app and what a skill references. (@Skills, with an s,
  // has been a field of the Burner Profile since long before: 350 members keep their own skills under it. The saved
  // replies a PMS connection brought in reference it, and are read as skills as they were written.)
  { handle: 'Skill', name: 'Skills', cover: 'far fa-book-sparkles', by: 'Shervin',
    bio: 'Reference @Skill in a note and the note is a skill: something held true, and how it is done. Its first line says its intention, the lines up to the first empty line say when it applies, and the rest is what to say or do. A skill belongs to the team it references. Genie AI answers a team\'s guests by that team\'s skills: one that references a property applies to that property alone, one that references none to every property Genie is on for. The skills of @MENCH are what Mench itself works by: what it tells an AI, and the rules it is built by. This app lists every skill you read, and adds one.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'GenieAI', name: 'Genie AI', cover: 'far fa-message-bot', by: 'Shervin',
    bio: 'The hospitality assistant of the properties Genie is on for. Chat with it about a property or a stay, as a guest would: it answers from your project\'s skills and from what your connections hold about the property and the reservation. It reads each new guest message about those properties, matches it to a skill and drafts the answer; a message it cannot match with confidence stays pending for a person. It answers with your own AI app and key.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // What a reading of Genie AI's says, each a user its post references with a value (apps/7704294.js): the message it read,
  // what the guest wants, the skill it answered by, and how sure it is. And the switch of a project: a link of the type
  // @GenieAutoReply from whoever runs it to the project, whose value is how sure Genie AI must be to send by itself.
  ...[['GenieAsked', 'Genie Was Asked', 'far fa-message-question', 'What a guest wrote that Genie AI read: referenced with the message after it on the post that holds Genie AI\'s reading of it.'],
    ['GenieIntent', 'Genie Read The Intent', 'far fa-bullseye-arrow', 'What Genie AI understood a guest to want, in a sentence: referenced with it on the post that holds the reading.'],
    ['GenieSkillUsed', 'Genie Skill Used', 'far fa-book-sparkles', 'The skill Genie AI matched a guest\'s message to and answered by: referenced with the skill\'s hashtag on the post that holds the reading. A reading without it found no skill that fits.'],
    ['GenieConfidence', 'Genie Confidence', 'far fa-gauge-high', 'How sure Genie AI is that a skill answers what the guest asked and that its answer says nothing beyond it, from 0 to 100: referenced with the number on the post that holds the reading.']]
    .map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, by: 'Shervin', under: [['GenieAI', i + 1]] })),
  { handle: 'GenieAutoReply', name: 'Genie Auto Reply', cover: 'far fa-paper-plane-top', by: 'Shervin',
    bio: 'Whether Genie AI sends its answer to a guest by itself in a project: a link from whoever runs the project to the project, whose value is how sure Genie AI must be, from 50 to 100, or off. With no such link it sends nothing by itself: every answer waits for a person.',
    under: ['Follows', 'HiddenTransaction'] },
  // What else Genie AI may tell a guest (Shervin's Genie AI, 16 December 2026: his check-in and check-out instructions and his
  // house rules are custom fields of his PMS): a link of the type @GenieTells from a custom field to a project, written by
  // whoever runs the project, whose value says who is told what the field holds.
  { handle: 'GenieTells', name: 'Genie Tells', cover: 'far fa-comment-check', by: 'Shervin',
    bio: 'Who Genie AI may tell what a custom field of a PMS holds, in a project: a link from the field to the project, written by whoever runs the project, whose value is anyone, confirmed (a guest with a confirmed booking), near (the same, from three days before the stay until it ends), or off. With no such link the field is told to nobody.',
    under: ['Follows', 'HiddenTransaction'] },
  { handle: 'PayrollNextPeriod', name: 'Next Payroll Period', cover: 'far fa-calendar-plus', by: 'Shervin',
    bio: 'Reference @PayrollNextPeriod in a loop: each run adds the payroll period that has begun for each project its writer runs whose payroll is set (or those its post names), once. What it adds answers the loop.',
    under: [['Loops', 5]] },
  ...[['PayrollStart', 'Payroll Starts', 'far fa-calendar-day', 'The first day of a payroll period: a period\'s post references @PayrollStart with the day after it, as in @PayrollStart 2026-12-01.'],
    ['PayrollEnd', 'Payroll Ends', 'far fa-calendar-check', 'The last day of a payroll period: a period\'s post references @PayrollEnd with the day after it, as in @PayrollEnd 2026-12-15.'],
    ['PayrollPayDate', 'Payroll Paid On', 'far fa-calendar-star', 'The day a payroll period is paid: a period\'s post references @PayrollPayDate with the day after it, as in @PayrollPayDate 2026-12-22.']
  ].map(([handle, name, cover, bio], i) => ({ handle, name, cover, by: 'Shervin', bio, under: [['Payroll', i + 1], 'Date'] })),
  { handle: 'PayrollExpense', name: 'Reimbursement', cover: 'far fa-receipt', by: 'Shervin',      // Payroll Expense until 16 December 2026, 4:29 am (RENAME)
    bio: 'An expense paid back in a payroll: a reply to the period\'s post that references @PayrollExpense with the amount after it, in the project\'s currency, and the person it is for.', under: [['Payroll', 4]] },
  { handle: 'PayrollAdjustment', name: 'Payroll Adjustment', cover: 'far fa-plus-minus', by: 'Shervin',
    bio: 'An amount added to a person\'s payroll, or taken off it (a negative amount): a reply to the period\'s post that references @PayrollAdjustment with the amount after it, in the project\'s currency, and the person it is for.', under: [['Payroll', 5]] },
  { handle: 'PayrollFrequency', name: 'Payroll Frequency', cover: 'far fa-repeat', by: 'Shervin',
    bio: 'How often a project\'s payroll is made: a link from the project to one of the users under this, written by who runs it. The newest stands.', under: [['Payroll', 6], 'Follows', 'HiddenTransaction'] },
  ...[['PayrollWeekly', 'Every week', 'far fa-calendar-week'], ['PayrollBiweekly', 'Every two weeks', 'far fa-calendars'], ['PayrollSemimonthly', 'Twice a month', 'far fa-calendar-lines'], ['PayrollMonthly', 'Once a month', 'far fa-calendar']]
    .map(([handle, name, cover], i) => ({ handle, name, cover, by: 'Shervin', bio: 'A project\'s payroll is made ' + name.toLowerCase() + '.', under: [['PayrollFrequency', i + 1]] })),
  ...[['PayrollPayDays', 'Payroll Pay Days', 'far fa-calendar-day', 'When a project\'s payroll is paid: the value of a link from the project to @Payroll. Twice a month, the day the first half of a month is paid and the day of the next month the second half is (22,7); once a month, the day of the next month; every week or two, the days after a period ends.'],
    ['PayrollStartsOn', 'Payroll Starts On', 'far fa-calendar-plus', 'A day a payroll period starts on, for a project paid every week or every two weeks: the value of a link from the project to @Payroll, as YYYY-MM-DD.'],
    ['PayrollNotes', 'Payroll Notes', 'far fa-note-sticky', 'What a project\'s payroll needs said of it: the value of a link from the project to @Payroll.'],
    ['PayrollHourlyRate', 'Hourly Rate', 'far fa-clock', 'What a person is paid an hour for the time they log on tasks with no fixed payout, in the project\'s currency: the value of a link from the project to them.'],
    ['PayrollRent', 'Payroll Rent', 'far fa-house-chimney', 'What is taken off a person\'s payroll for their rent every period, in the project\'s currency: the value of a link from the project to them.'],
    ['ProjectTeamUser', 'Project Team User', 'far fa-user-plus', 'A team user added to a project\'s team by hand (in) or taken out of it (out): a link from the project to them. Without one, a team user is in the team of each project their connection is shared with.'],
    ['ProjectCurrency', 'Project Currency', 'far fa-coins', 'A project\'s default currency: a link from the project to a currency under @Currency. The newest stands.'],
    ['ProjectLanguage', 'Project Language', 'far fa-language', 'A project\'s default language: a link from the project to a language. The newest stands.']
  ].map(([handle, name, cover, bio], i) => ({ handle, name, cover, by: 'Shervin', bio, under: [['Payroll', i + 7], 'Follows', 'HiddenTransaction'] })));
// Genie Billing (Shervin, 11 December, 7:02 pm; apps/5733853.billing.js, apps/5733853.js, apps/20326.js): what each company owes for the
// listings Genie works on, its cards kept at Stripe, its invoices and what was paid. The two rates are the numbers of their
// links under @GenieBilling, in hundredths of a percent (150 is 1.5%): change the number and the rate follows.
WANT.push(
  { handle: 'GenieBilling', name: 'Genie Billing', cover: 'far fa-file-invoice-dollar', by: 'Shervin',
    bio: 'What Genie costs: the Genie Commission Rate of the top-line revenue of the listings Genie is on for, for the part of the month it was on. Last month, this month and next, the cards it is charged to, its invoices and what was paid.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'GenieBaseRate', name: 'Genie Rate', cover: 'far fa-percent', by: 'Shervin',
    bio: 'No longer read: since 14 December 2026 Genie charges the Genie Commission Rate on every property. Before then, the share of a property\'s monthly income Genie charged where a PMS connection brought it in, in hundredths of a percent (150 was 1.5%).',
    under: [['GenieBilling', 150]] },
  { handle: 'GenieNoPMSRate', name: 'Genie Rate Without a PMS', cover: 'far fa-percent', by: 'Shervin',
    bio: 'No longer read: since 14 December 2026 Genie charges the Genie Commission Rate on every property, with or without a PMS. Before then, what Genie added to its rate for a property only a booking site brought in (300 was 3%).',
    under: [['GenieBilling', 300]] },
  { handle: 'GenieAutoCharge', name: 'Charge Invoices Automatically', cover: 'far fa-bolt', by: 'Shervin',
    bio: 'When the number of its link under Genie Billing is 1, a month\'s invoices are charged to each company\'s cards as soon as they are made. Otherwise an invoice waits to be paid, by its company or by an administrator. Set in Genie Billing by an administrator.',
    under: [['GenieBilling', 0]] },
  { handle: 'GenieInvoice', name: 'Genie Invoice', cover: 'far fa-file-invoice', by: 'Shervin',
    bio: 'A monthly invoice of Genie Billing: a post that references this with its month, currency and amount ("2026-11 CAD 19.50"), limited to the company it is for. What was paid against it is a link of the hidden type Billing Payment.',
    under: [['GenieBilling', 4]] },
  { handle: 'StripeCustomer', name: 'Stripe Customer', cover: 'far fa-id-card', by: 'Shervin',
    bio: 'A company as a customer of a Stripe account: a link from the company to the Stripe connection, whose value is the id Stripe gave the customer. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'BillingCards', name: 'Billing Cards', cover: 'far fa-credit-card', by: 'Shervin',
    bio: 'The order a company\'s cards are charged in: a link from the company to the Stripe connection, whose value lists the ids Stripe gave its cards, the default first. The cards themselves are kept at Stripe and never here. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'BillingPayment', name: 'Billing Payment', cover: 'far fa-receipt', by: 'Shervin',
    bio: 'A payment of a Genie invoice, or a try that failed: a link from the invoice to its company, written by whoever charged it, whose value says what came of it, how much, and on which card (its brand and last four digits). One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] });

// Genie's commission (Shervin, 14 December 2026, 5:04 pm: "create a Genie commission rate user and set that to Genie with a
// value of 2.5%. Then use that universal commission rate ... on the TalkToGenie.ai website homepage and in a new message that
// explains the commission rate and how it's calculated ... in the Genie billing app ... apply that commission on the
// top-line revenue ... we charge one-sixth of what a normal property manager charges (at 15%)"). Each is placed under
// @TalkToGenieAI with its rate as the link's value: change the value there, and Genie Billing, the home page and the two
// posts follow. @HomeFacts lists what a site's home page states beside its name.
WANT.push(
  { handle: 'HomeFacts', name: 'Home Facts', cover: 'far fa-badge-check', by: 'Shervin',
    bio: 'What a site\'s home page states under its name. A user placed here, that a site holds with a value (placed under the site\'s own user, with the value on that link), is shown on that site\'s home with its value, leading to the site\'s post that explains it.' },
  { handle: 'GenieCommissionRate', name: 'Genie Commission Rate', cover: 'far fa-percent', by: 'Shervin',
    bio: 'What Genie charges, the same for every property: a share of its top-line revenue (what guests paid for their stays before taxes: the nightly rate, cleaning and fees, before channel fees and expenses), for the days of the month Genie was on for it. The rate is the value of its link under Talk To Genie.',
    under: [['TalkToGenieAI', null, '2.5%'], ['HomeFacts', 1]] },
  { handle: 'TypicalPropertyManagerFee', name: 'Typical Property Manager Fee', cover: 'far fa-user-tie', by: 'Shervin',
    bio: 'What a traditional property manager usually charges, as a share of a property\'s revenue: what Genie\'s commission is compared with. The value of its link under Talk To Genie.',
    under: [['TalkToGenieAI', null, '15%']] });

// Ratings read for what lies behind them (Shervin, 11 December, 6:09 pm; apps/3900252.ratings.js, apps/3900252.ratingsread.js). The patterns a rating
// is mapped to are users the ledger lists under @RatingPatterns: place another there and it is offered like these. A task
// suggested from a rating is a post that references @RatingTask, answers the rating, and names its pattern; a reason is
// a link of the hidden type @RatingReason from the rating to its pattern, whose words are a private value.
const PATTERN_COVERS = {"cleanliness": "🧹", "checkin": "🔑", "communication": "💬", "accuracy": "📷", "maintenance": "🔧", "amenities": "🧴", "comfort": "🛏️", "temperature": "🌡️", "noise": "🔊", "wifi": "📶", "smell": "👃", "pests": "🐜", "safety": "🔒", "parking": "🅿️", "location": "📍", "value": "💲", "hospitality": "🤝", "rules": "📋", "overall": "⭐", "noreason": "❔"};
WANT.push(
  { handle: 'RatingPatterns', name: 'Rating Patterns', cover: 'far fa-shapes', by: 'Shervin',
    bio: 'What lies behind a guest rating, as the patterns operators can act on: cleanliness, check-in, noise and the rest. Each is a user listed here; Ratings maps every rating it reads to them, so what costs points shows as a pattern and not one review at a time.',
    under: [['Channels', 1]] },
  ...require('./apps/3900252.ratings').PATTERNS.map((p, i) => ({ handle: p.handle, name: p.name, cover: PATTERN_COVERS[p.key] || '⭐', by: 'Shervin', bio: p.about, under: [['RatingPatterns', i + 1]] })),
  { handle: 'RatingTask', name: 'Suggested Task', cover: 'far fa-lightbulb', by: 'Shervin',
    bio: 'A task suggested from a guest rating: what to do so the next stay is a 10. A post that references this answers the rating it came from and names its pattern, its property, its reservation and its guest. It is only a suggestion until someone makes it a task.',
    under: [['Channels', 2]] },
  { handle: 'RatingReason', name: 'Rating Reason', cover: 'far fa-magnifying-glass', by: 'Shervin',
    bio: 'What lies behind a rating: a link from the rating to one of the Rating Patterns, written by the member whose AI read it. Its number says whether the guest praised it (1) or found it lacking (-1); its words, a private value, say why. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] },
  { handle: 'RatingTaskDismissed', name: 'Suggestion Dismissed', cover: 'far fa-ban', by: 'Shervin',
    bio: 'A suggested task a member set aside: a link from them to the suggestion. It is voided to bring the suggestion back. One of the hidden types.',
    under: ['Views', 'HiddenTransaction'] });
// New Models (Shervin, 9 December, 10:07 pm): a loop that references it adds the AI models each company's key offers that Mench does not list yet.
WANT.push(
  // Shervin, 9 December, 9:35 pm: apps over what PMS connections brought in (portfolio.js). @Listings, @Reservations and
  // @Channels are the users the import already places listings, bookings and booking sites under: each is placed under
  // @apps as well, and its page is the app (PLACE below)
  { handle: 'GenieActivated', name: 'Genie Activated', cover: 'far fa-wand-magic-sparkles', by: 'Shervin',
    bio: 'Placed over a listing a PMS brought in, by a member who reads that listing: Genie is on for it, and for the units of a multi-unit it is placed over. A link from anyone else counts for nothing. Turned on and off in the Listings app, one listing at a time or every listing a filter shows; turning it off is confirmed in a second step.',
    under: [['PMSImporter', 40]] },
  // Shervin, 13 December 2026, 7:38 pm: the people who use Genie, "on top of the properties that are using Genie"
  { handle: 'GenieUserActivated', name: 'Genie User Activated', cover: 'far fa-user-check', by: 'Shervin',
    bio: 'Placed over a team user, home owner or vendor a PMS brought in, by a member who reads them: they are enrolled in Genie, to sign in and see what they are linked to: properties, reservations and messages. Every guest of a Genie listing is enrolled already. A link from anyone else counts for nothing. Turned on and off in the People app, one person at a time or everyone a filter shows; turning it off is confirmed in a second step.',
    under: [['PMSImporter', 41]] },
  { handle: 'People', name: 'People', cover: 'far fa-address-book', by: 'Shervin',
    bio: 'Everyone your PMS connections brought in: guests, team users, home owners, vendors and contacts. Search them by name, email or phone, and open one for their bookings, the tasks given to them and the listings they own.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // Channels (Shervin, 11 December, 1:06 pm): a new app. The user born @Channels is the kind the booking sites are listed
  // under, and its page is Ratings now, so this one is born with a handle of its own; its name is Channels.
  { handle: 'ListingChannels', name: 'Channels', cover: 'far fa-tower-broadcast', by: 'Shervin',
    bio: 'The channels each of your Genie listings is live on: Airbnb, Booking.com, Vrbo and the rest. For each listing, every channel it is connected to, whether it is live there and taking reservations, its page and its rating on that channel. Its number is every live channel of every Genie listing, added up: the more it grows, the more your listings are seen.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  // What each channel is expected of (Shervin, 13 December 2026, 10:37 pm; portfolio.js planOf): a channel ticked for a
  // project, a cell set N/A or counted by hand, and the room types a channel takes. The first three are hidden types.
  // Shervin, 13 December 2026, 10:59 pm: "initially you would assume all the channels are activated. The user then has the
  // option to unselect the ones that they don't want to be counted." So the link is the unticking.
  { handle: 'ChannelDeactivated', name: 'Channel Not Counted', cover: 'far fa-square-minus', by: 'Shervin',
    bio: 'A channel a project does not count: a link from the project (a member\'s own user for their personal one) to the channel, written by a member who reads that project\'s connections. Every channel the connections brought in counts until it is unticked: each listing that qualifies is expected to be live on it, and one missing from it counts against the Channels score. Unticked in the Channels app, confirmed in a second step; ticked again, the link is voided. One of the hidden types.',
    under: [['ListingChannels', 1], 'Follows', 'HiddenTransaction'] },
  // Shervin, 13 December 2026, 11:03 pm: "Create all of these into tasks ... added and assigned to me ... in the channels
  // workspace ... it should only be creating 5 new tasks because previously it created the 42". Each task references this,
  // its listing and its channel; the Tasks projects they go into are listed under @ChannelTaskProjects, one per member.
  { handle: 'ChannelTask', name: 'Channel Task', cover: 'far fa-tower-broadcast', by: 'Shervin',
    bio: 'A task Channels made from a listing that needs attention on a channel (missing from it, not live, or in a state its PMS does not call live). The task references this, the listing and the channel, and is given to the member who made it, in their Channels project in Tasks. While it is open, Channels makes no other task for that listing and channel.',
    under: [['ListingChannels', 5]] },
  // Live ratings (Shervin, 13 December 2026, 11:34 pm): "a new loop that updates the live ratings of all the listings across
  // all the channels ... once every day ... take a look at the live website of those channels, the ones that it has the
  // website URL for. If the website URL is not there, you should flag that listing channel connection as needs attention".
  // A loop that references @LiveRatings reads each page; what it read is a link of a hidden type from the
  // listing that holds the connection to the channel, written again only when it changed.
  { handle: 'ChannelLiveRating', name: 'Live Channel Rating', cover: 'far fa-star', by: 'Shervin',
    bio: 'The rating a listing\'s live page on a channel shows: a link from the listing to the channel, whose number is how many reviews make it and whose value is the rating and what it is out of (4.66/5), with none when it has no reviews yet. Written by a loop that references @LiveRatings, again only when it changed.',
    under: [['ListingChannels', 7], 'Follows', 'HiddenTransaction'] },
  { handle: 'ChannelPageGone', name: 'Channel Page Gone', cover: 'far fa-link-slash', by: 'Shervin',
    bio: 'A listing whose page on a channel is not there when a loop that references @LiveRatings opens it (the channel says it is gone or closed): a link from the listing to the channel, what the page answered as its value. It needs attention. Taken back when the page is read again.',
    under: [['ListingChannels', 8], 'Follows', 'HiddenTransaction'] },
  { handle: 'ChannelPage', name: 'Channel Page', cover: 'far fa-link', by: 'Shervin',
    bio: 'The address of a listing\'s page on a channel, given by a member where its PMS gives none: a link from the listing to the channel, the address as its value. A listing live on a channel with no page address needs attention, since its live rating cannot be read.',
    under: [['ListingChannels', 9], 'Follows', 'HiddenTransaction'] },
  // Shervin, 14 December 2026, 12:53 am: "make an exception for Hopper that does not require a URL since Hopper does not offer
  // such a URL. Therefore, you can mark it as live even without one." A channel placed here is live as its PMS says without a page address.
  { handle: 'ChannelsWithoutPages', name: 'Channels Without Pages', cover: 'far fa-link-slash', by: 'Shervin',
    bio: 'The channels that give no page address for a listing (Hopper): a listing live on one of them by its PMS is live in Channels with none, and its live rating is not read. Placed here as Shervin, once; take one away and it needs a page address again.',
    under: [['ListingChannels', 10]] },
  // Shervin, 14 December 2026, 1:02 am: "If a listing rating on a given channel ... is below 75%, flag that listing ... as a
  // listing that needs to be reset ... Do not include this listing reset logic for Airbnb, as it's very strict in listing
  // resetting." A channel placed here is never asked to reset a listing, whatever its rating there.
  { handle: 'ChannelsWithoutReset', name: 'Channels Without Listing Resets', cover: 'far fa-rotate-left', by: 'Shervin',
    bio: 'The channels on which a listing is never reset for its rating (Airbnb): on every other channel, a listing whose live rating is below 75% needs attention, and a task to reset it is made by itself. Placed here as Shervin, once; take one away and its listings can be asked for a reset too.',
    under: [['ListingChannels', 11]] },
  { handle: 'LiveRatings', name: 'Live Channel Ratings', cover: 'far fa-star-half-stroke', by: 'Shervin',
    bio: 'Reference @LiveRatings in a loop: each run opens the live page of every listing its writer\'s connections hold on every channel it has a page address for, and records the rating that page shows and how many reviews make it. A page that is gone or closed, and a listing with no page address, need attention in Channels.',
    under: [['Loops', 4]] },
  { handle: 'ChannelTaskProjects', name: 'Channel Task Projects', cover: 'far fa-folder-open', by: 'Shervin',
    bio: 'The projects in Tasks that Channels writes its tasks into: one for each member, named Channels, made the first time they turn what needs attention into tasks, and placed here by them.',
    under: [['ListingChannels', 6]] },
  { handle: 'ChannelNotApplicable', name: 'Not Applicable on a Channel', cover: 'far fa-ban', by: 'Shervin',
    bio: 'A listing that does not qualify for a channel, as a member says (an Airbnb listing with no active license, say): a link from the listing to the channel, written by a member who reads the listing. That cell of the Channels grid shows N/A and counts nowhere. Set from the cell in the Channels app; taken back in a second step. One of the hidden types.',
    under: [['ListingChannels', 2], 'Follows', 'HiddenTransaction'] },
  { handle: 'ChannelApplicable', name: 'Applicable on a Channel', cover: 'far fa-circle-check', by: 'Shervin',
    bio: 'A listing that qualifies for a channel even where the channel\'s own rule says it does not (a room type the channel does not take): a link from the listing to the channel, written by a member who reads the listing. That cell counts like any other. Set from the cell in the Channels app; taken back in a second step. One of the hidden types.',
    under: [['ListingChannels', 3], 'Follows', 'HiddenTransaction'] },
  // Shervin, 16 December 2026, 12:16 pm ("@ToDo opens Tasks"): what an app reads beside its own user is said by the ledger.
  // A link of this type from an app to a user: a post's reference to that user leads to the app, with the post, as a
  // reference to the app itself does (server.js, appsOnPost). Tasks reads the user that makes a post a task (LINK, below).
  { handle: 'AppReads', name: 'App Reads', cover: 'far fa-book-open-reader', by: 'Shervin',
    bio: 'What an app reads beside itself: a link from an app to a user. A post that references that user opens in the app, so the reference leads there with the post, as a reference to the app itself does. Tasks reads the user that makes a post a task.',
    under: ['Follows'] },
  { handle: 'ChannelAccepts', name: 'Channel Takes Only', cover: 'far fa-filter', by: 'Shervin',
    bio: 'The room types a channel takes: a link from the channel to each room type it accepts. A listing whose room type is none of them is not applicable on that channel by itself, and its cell in the Channels grid shows N/A, unless a member says it is applicable. Vrbo takes only entire homes, so a private room is N/A there.',
    under: [['ListingChannels', 4], 'Follows'] },
  // Shervin, 10 December, 1:05 pm and 4:20 pm: the fork, a basic Mench anyone can start their own from (apps/5705313.js)
  { handle: 'fork', name: 'Fork', cover: 'far fa-code-fork', by: 'Shervin',
    bio: 'Start a Mench of your own, on your own database and your own copy of the code: the open code on GitHub, and one file with the basic users every Mench needs, with their ids and names as they are here. No member, no post and no private value comes with it. Open to everyone.',
    under: ['apps', 'InputsNothing'] },
  // Shervin, 9 December, 11:09 pm: @AllModels is the index of every model as well (apps/3895802.js): what is known of each
  // version is a link to it from the user that names the measure, as its prices are; and the two sources it reads
  { handle: 'ArtificialAnalysis', name: 'Artificial Analysis', cover: 'far fa-chart-scatter', by: 'Shervin',
    bio: 'Independent benchmarks of AI models: the Intelligence Index, cost per task, latency and speed in the All Models index come from Artificial Analysis (artificialanalysis.ai), read every day with the free API key an administrator connected.',
    under: [['AllModels', 1]] },
  { handle: 'ArenaAI', name: 'Arena', cover: 'far fa-ranking-star', by: 'Shervin',
    bio: 'Arena (arena.ai) ranks AI models by people\'s votes between two answers. The Arena score in the All Models index is from its text leaderboard with style control, read every day from its public dataset.',
    under: [['AllModels', 2]] },
  { handle: 'ReleasedOn', name: 'Released', cover: 'far fa-calendar-star', by: 'Shervin', bio: 'The day an AI model came out, as the value of the link from here to its version: from Artificial Analysis, or the day its maker\'s list says it was made.', under: [['AllModels', 3]] },
  { handle: 'IntelligenceIndex', name: 'Intelligence Index', cover: 'far fa-brain', by: 'Shervin', bio: 'Artificial Analysis\'s Intelligence Index of an AI model, from 0 to 100: the value of the link from here to its version.', under: [['AllModels', 4]] },
  { handle: 'CostPerTask', name: 'Cost per Task', cover: 'far fa-coins', by: 'Shervin', bio: 'What one task of the Intelligence Index cost to run on an AI model, in US dollars, as Artificial Analysis measured it: the value of the link from here to its version.', under: [['AllModels', 5], 'USDollars'] },
  { handle: 'TimePerTask', name: 'Time per Task', cover: 'far fa-hourglass-half', by: 'Shervin', bio: 'Seconds one task of the Intelligence Index took on an AI model, as Artificial Analysis measured it (its Pro data): the value of the link from here to the version. Read every day.', under: [['AllModels', 10]] },
  { handle: 'FirstTokenSeconds', name: 'Latency', cover: 'far fa-stopwatch', by: 'Shervin', bio: 'Seconds from asking an AI model to its first token, the mean Artificial Analysis measured: the value of the link from here to its version.', under: [['AllModels', 6]] },
  { handle: 'OutputSpeed', name: 'Output Speed', cover: 'far fa-gauge-high', by: 'Shervin', bio: 'Tokens an AI model writes a second, the mean Artificial Analysis measured: the value of the link from here to its version.', under: [['AllModels', 7]] },
  { handle: 'ArenaScore', name: 'Arena Score', cover: 'far fa-trophy', by: 'Shervin', bio: 'An AI model\'s score on Arena\'s text leaderboard, with style control: the value of the link from here to its version.', under: [['AllModels', 8]] },
  { handle: 'ModelPromo', name: 'Promotion', cover: 'far fa-badge-percent', by: 'Shervin', bio: 'A free period or a promotion of an AI model, in words, as the value of the link from here to its version. Written by hand, or "Free" where a source lists both its prices at nothing. The All Models index shows each in a section of its own.', under: [['AllModels', 9]] },
  { handle: 'NewModels', name: 'New AI Models', cover: 'far fa-sparkles', by: 'Shervin',
    bio: 'Reference @NewModels in a loop: each run asks every AI app its writer connected, with their own key, which models it offers, and adds each one Mench does not list yet as a version of its app (or a picture or video model), ready to reference. The writer is emailed what was added; a run that finds nothing sends nothing.',
    under: [['Loops', 3]] });
// Private values (Shervin, 10 December 2026: "remove the entire seal logic"). Nothing on the ledger is encrypted: a value is
// written as it reads, and the database stays private to whoever runs it. Some values are still nobody else's to see (a
// key, a password, a draft, what a connection brought in): their fields and link types are listed under @PrivateValues,
// and the site never shows a value of one of them in a list, the history or a download (server.js hiddenValue).
WANT.push(
  { handle: 'PrivateValues', name: 'Private Values', cover: 'far fa-eye-slash', by: 'Shervin',
    bio: 'The fields and link types whose values stay private. A value under one of them is never shown in a list, the history or a download: only the member it belongs to, and the part of Mench that uses it, read it. Emails and phone numbers are kept the same way.',
    under: ['PlatformDefault'] });
// A connection to an AI app is a user of its own, as every connection in Connectors is (Shervin, 10 December, 2:40 pm):
// its key is the value of its link under this field, a private value (ai.js).
WANT.push(
  { handle: 'AIAPIKey', name: 'AI API Key', cover: 'far fa-key', by: 'Shervin',
    bio: 'The key of a connection to an AI app, made at the app\'s maker and given by the member who named the connection. Tried with the app once, then kept as a private value: never shown again, to its member included.',
    under: ['PMSCredentials', 'PrivateValues'] });
// First steps and a verified website (Shervin, 8 December, from the thirty ideas he checked).
WANT.push(
  { handle: 'FirstSteps', name: 'First Steps', cover: 'far fa-shoe-prints', by: 'Shervin',
    bio: 'Where a new member starts: follow a few people and hashtags, connect an AI app with your own key, add a photo, and write your first post.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'VerifiedWebsite', name: 'Verified Website', cover: 'far fa-badge-check', by: 'Shervin',
    bio: 'A website its user has proven is theirs, by a DNS record or a file on it. The link that places the user here is written by the site that checked, with the domain as its value, and shows as a check mark on the profile.',
    under: [['Legend', 60]] },
  { handle: 'VerifyWebsite', name: 'Verify my website', cover: 'far fa-globe', by: 'Shervin',
    bio: 'Prove a website is yours, by a DNS record or a file on it, and it shows on your profile with a check mark.', under: [12887] });
// Login As (Shervin, 13 December 2026, 11:08 pm): "allows the super admins who have the superpower of ideation to log in on
// behalf of any other user (to be able to test the system on their behalf ...)". An app, and an entry of a user's dropdown
// (12887); gated by sitting under @SuperpowerOfIdeation, and the server asks again each time (server.js loginAs).
WANT.push({ handle: 'LoginAs', name: 'Login As', cover: 'far fa-user-secret', by: 'Shervin',
  bio: 'For members who hold the superpower of Ideation: sign out of your own account and sign in as another member, to try the site as they see it and act on their behalf. Confirmed first. Not as another member who holds the superpower. To come back, sign out and sign in as yourself.',
  under: ['apps', 'InputsNothing', 'RequireMemberApps', 'SuperpowerOfIdeation', 12887] });
WANT.push({ handle: 'CopyHandle', name: 'Copy handle', cover: 'far fa-at', by: 'Shervin', bio: 'Puts the handle of this user, with its @, on your clipboard, to paste anywhere.', under: [12887, 14956] },
  { handle: 'CopyHashtag', name: 'Copy hashtag', cover: 'far fa-hashtag', by: 'Shervin', bio: 'Puts the hashtag of this post, with its #, on your clipboard, to paste anywhere.', under: [11047, 14955, 28787] });
WANT.push({ handle: 'DuplicateCopy', name: 'Duplicate', cover: 'far fa-copy', by: 'Shervin', bio: 'Opens a copy of a user or a post in a window, to change before it is saved as a new one.', under: [12887, 11047] });
// Merge (Shervin, 14 December 2026, 6:27 pm): an entry of a user's dropdown (12887), on its page, for administrators; and
// the type of the chain a merge writes (merge.js, mench.project)
WANT.push({ handle: 'MergeUsers', name: 'Merge', cover: 'far fa-code-merge', by: 'Shervin',
  bio: 'Merges this user into another one you type in: every link, post and user it has moves to that user, which keeps the details you choose, and this one ends. Its handle leads there from then on. For administrators.', under: [12887] });
WANT.push({ handle: 'MergedInto', name: 'Merged Into', cover: 'far fa-code-merge', by: 'Shervin',
  bio: 'The type of a merge: a link from a user to the user it was merged into, which voids the first one. From then on everything the first user wrote reads as written by the second, and every link that named it names the second.' });
// Mench for Chrome (Shervin, 14 December 2026, 5:18 pm; apps/7722704.js, extension/): the app whose page hands out the
// extension and connects a browser to its member; the list a browser connection is a link of (a fingerprint of its key, a
// private value, as an API key's); and the list every page brought on as a source is placed under.
WANT.push(
  { handle: 'ChromeExtension', name: 'Mench for Chrome', cover: 'far fa-browser', by: 'Shervin',
    bio: 'Mench in your browser. Your credentials are offered on the sites you sign in to, and a password you type is saved to your vault, or changed there, when you say so. Snap any page to see the users and posts of Mench it speaks of, and post its key ideas with the page as a source.',
    under: ['apps', 'InputsNothing'] },
  { handle: 'BrowserConnections', name: 'Browser Connections', cover: 'far fa-plug', by: 'Shervin',
    bio: 'The browsers members connected with Mench for Chrome. A browser\'s key is never written here: only a fingerprint of it, by which the server knows the key when it is sent. Disconnecting a browser voids its link.',
    under: ['ChromeExtension'] },
  { handle: 'WebPages', name: 'Web Pages', cover: 'far fa-globe', by: 'Shervin',
    bio: 'Pages of the web brought onto Mench as sources with Mench for Chrome: each is a user, written once for its address, whose description opens with that address. A post that speaks of a page references its user.',
    under: ['ChromeExtension'] });
// Mass Edit Links (Shervin, 14 December 2026, 4:20 pm): an entry of a user's dropdown (12887), on its page, for whoever may
// change the user and a post that references it (linkvalues.js; the server asks again)
WANT.push({ handle: 'MassEditLinks', name: 'Mass Edit Links', cover: 'far fa-pen-to-square', by: 'Shervin',
  bio: 'Every post that references this user, with the value written after it on its line: change them in one window and save them all. Each post is edited as you, and only the posts you may change are listed.', under: [12887] });
// The API app, its lists, and every name on its page (Shervin, 8 December): what apps/3901682.js asks the ledger to hold.
WANT.push(...require('./apps/3901682').SEED);
WANT.push({ handle: 'Interface', name: 'Interface', cover: 'far fa-icons', by: 'Shervin',
  bio: 'What the site shows that is not a post or a user of its own: every icon it draws is a user listed here. Change a cover here and the icon changes on every page.', under: ['Legend'] },
  ...ICONS.map(([name, called], i) => ({ handle: iconHandle(name), name: called, cover: 'far fa-' + name, by: 'Shervin', bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', i + 1]] })));

// PMS Importer (Shervin, 8 December 2026): a member connects the property management systems they use, and what those hold
// is brought onto the ledger. Everything the app shows is a user written here, each with a description of what it is and
// a cover, all as @Shervin, who asked for it. The lists first, since their entries are placed under them:
//   @PMSApps          the PMSs, in order. @Guesty was on the ledger already and is placed under it, first
//   @PMSConnections   every connection a member made: a connection is a user, and what it imports is written as that user
//   @PMSCredentials   the fields a PMS asks for. A PMS lists the ones it needs (under itself), and what is typed is kept as a private value
//   @PMSObjects       the kinds of things a PMS holds, in the order a preview reads them
// A PMS this code can speak to is found by the handle it was born with (apps/43017.js for @Guesty).
const PMS_LIST = [                                           // [handle, name, cover, what it is]
  ['Hostaway', 'Hostaway', '🏡', 'Vacation rental software and channel manager for professional short-term rental managers.'],
  ['Hospitable', 'Hospitable', '🏡', 'Short-term rental software for hosts and property managers: guest messaging, calendars and channels in one place.'],
  ['OwnerRez', 'OwnerRez', '🏡', 'Vacation rental management with channel management, direct booking sites and owner accounting.'],
  ['Lodgify', 'Lodgify', '🏡', 'Vacation rental software with a website builder, a booking engine and a channel manager.'],
  ['Hostfully', 'Hostfully', '🏡', 'A property management platform for vacation rentals, known for its digital guidebooks.'],
  ['Smoobu', 'Smoobu', '🏡', 'A channel manager and property management system for vacation rental hosts.'],
  ['StreamlineVRS', 'Streamline', '🏡', 'Vacation rental software for property management companies.'],
  ['Escapia', 'Escapia', '🏡', 'Vacation rental management software for property managers.'],
  ['TrackPMS', 'Track', '🏡', 'Hospitality and vacation rental management software for property management companies.'],
  ['LiveRez', 'LiveRez', '🏡', 'Vacation rental management software for professional managers.'],
  ['Barefoot', 'Barefoot', '🏡', 'Vacation rental management software with owner and trust accounting.'],
  ['Avantio', 'Avantio', '🏡', 'Vacation rental software and channel manager for property managers.'],
  ['RentalsUnited', 'Rentals United', '🔀', 'A channel manager that distributes vacation rentals to booking sites.'],
  ['Beds24', 'Beds24', '🔀', 'A channel manager and booking system for rentals and small hotels.'],
  ['Hostify', 'Hostify', '🏡', 'A short-term rental property management system and channel manager.'],
  ['Uplisting', 'Uplisting', '🏡', 'Short-term rental management software: channels, guest messaging and payments.'],
  ['iGMS', 'iGMS', '🏡', 'Vacation rental software for hosts and managers: channels, messaging and cleaning tasks.'],
  ['Tokeet', 'Tokeet', '🏡', 'Vacation rental management software with channel management and automation.'],
  ['Cloudbeds', 'Cloudbeds', '🏨', 'A hospitality platform for hotels, hostels and inns: property management, channels and a booking engine.'],
  ['Mews', 'Mews', '🏨', 'A cloud property management system for hotels.'],
  ['OperaCloud', 'Opera Cloud', '🏨', 'Oracle\'s property management system for hotels.'],
  ['eviivo', 'eviivo', '🏨', 'Booking and property management software for bed and breakfasts, small hotels and rentals.'],
  ['ResNexus', 'ResNexus', '🏨', 'Reservation and property management software for inns, campgrounds and rentals.'],
  ['Zeevou', 'Zeevou', '🏡', 'A property management system and channel manager for short-term and serviced rentals.'],
  // eleven more (Shervin, 9 December): what each asks for is from Claude's knowledge of it, to be corrected on the ledger
  ['Lodgix', 'Lodgix', '🏡', 'Vacation rental management software for North American managers and owners.'],
  ['Kigo', 'Kigo', '🏡', 'RealPage\'s vacation rental software for larger property managers.'],
  ['CiiRUS', 'CiiRUS', '🏡', 'Vacation rental software with a channel manager, strong in Florida and resort markets.'],
  ['DirectSoftware', 'Direct', '🏡', 'A vacation rental platform built around direct bookings.'],
  ['Smily', 'Smily', '🏡', 'Vacation rental software and channel manager, known before as BookingSync.'],
  ['SuperControl', 'SuperControl', '🏡', 'Booking and channel management for holiday cottages in the United Kingdom and Ireland.'],
  ['Hostex', 'Hostex', '🏡', 'A channel manager and property management system for short-term rental hosts.'],
  ['Hosthub', 'Hosthub', '🔀', 'A channel manager for short-term rentals that small hosts run their calendars and bookings from.'],
  ['Apaleo', 'Apaleo', '🏨', 'An open property management platform for hotels and serviced apartments.'],
  ['RMSCloud', 'RMS Cloud', '🏨', 'A property management system for hotels, holiday parks and serviced apartments.'],
  ['LittleHotelier', 'Little Hotelier', '🏨', 'SiteMinder\'s front desk, booking engine and channel manager for small properties.']];
const PMS_KINDS = [                                          // what a PMS holds, in the order a preview reads it: [handle, name, cover, what it is]
  ['PMSAccount', 'PMS Account', '🏢', 'The account a PMS connection signs in to: its name, its time zone and its currency.'],
  ['Listings', 'Listings', '🏠', 'The properties a PMS holds: single units, multi-unit properties and their sub-units.'],
  ['ListingCustomFields', 'Listing Custom Fields', '🧩', 'The fields an operator added to their listings in the PMS, such as a door code or a parking stall.'],
  ['ListingTags', 'Listing Tags', '🏷️', 'The tags that group listings in a PMS. The same tag in two connections is one tag.'],
  ['Amenities', 'Amenities', '🛁', 'What a listing offers its guests, from the PMS\'s own catalog.'],
  ['Complexes', 'Complexes', '🏘️', 'Buildings or groups that several listings belong to.'],
  ['Channels', 'Channels', '🔀', 'The booking sites a PMS account is connected to, such as Airbnb, Booking.com and Vrbo.'],
  ['HomeOwners', 'Home Owners', '🔑', 'The owners of the listings a PMS manages, with the share each holds.'],
  ['TeamUsers', 'Team Users', '👥', 'The people who work in a PMS account: managers, support, cleaners and maintenance.'],
  ['PhoneBook', 'Phone Book', '📒', 'The contacts a PMS account keeps besides its guests and owners.'],
  ['Vendors', 'Vendors', '🧰', 'The outside service providers a PMS account pays, such as cleaners and trades.'],
  ['Guests', 'Guests', '🧳', 'The people who booked a stay or asked about one.'],
  ['Reservations', 'Reservations', '🗓️', 'Every booking and inquiry a PMS holds, whatever its status.'],
  ['Conversations', 'Conversations', '💬', 'The message threads between an operator and its guests or owners. Read brings them into Messages. Read and write also answers one from there, sent through the PMS the way the guest wrote.'],
  ['GuestReviews', 'Guest Reviews', '⭐', 'The reviews guests left on the booking channels, and the replies to them.'],
  ['PMSTasks', 'PMS Tasks', '✅', 'The cleaning, maintenance and other tasks kept in a PMS.'],
  ['SavedReplies', 'Saved Replies', '📝', 'The answers an operator saved in the PMS to use again in messages.'],
  ['PMSEmails', 'Emails', '✉️', 'The email of a connected mailbox, a thread at a time: each email a post that answers the one before it.'],
  // messaging apps (Shervin, 9 December): the numbers of an account, and what is said through them
  ['PhoneNumbers', 'Phone Numbers', '☎️', 'The phone numbers a messaging account holds. Read brings them in. Read and write also lets you switch a number over, so that it is answered on Mench, and back.'],
  ['PMSTexts', 'Texts & Calls', '💬', 'The texts and calls of a phone account, a thread for each person a number talks with. Read and write also sends: a text or a call from Messages.'],
  ['PMSWhatsApp', 'WhatsApp Chats', '🟢', 'What people write to a WhatsApp business number, a thread for each person, from the moment the number is answered on Mench. Read and write also answers: from Messages, and by its AI assistant.'],
  // DevOps apps and coding apps (Shervin, 9 December, 11:03 pm): what an AI app is asked about through a connection
  ['PMSServices', 'Services', '🖥️', 'The services a hosting account runs: web services, static sites, workers and cron jobs. Read brings them in and lets an AI app you ask read how each stands, its deploys and its logs. Read and write also lets it propose a deploy, a restart, a rollback or a suspension, carried out once you approve it.'],
  ['PMSRepositories', 'Repositories', '📦', 'The repositories a code account can reach. Read brings them in and lets an AI app you ask read their code, branches, commits and pull requests. Read and write also lets it propose a commit, a branch or a pull request, made once you approve it.'],
  // AI tool apps (Shervin, 10 December): the tools of an MCP server a member connected
  ['PMSTools', 'Tools', '🧰', 'The tools a connected MCP server offers. Read brings them in and lets an AI app you ask call a tool its server says only reads. Read and write also lets it propose a call to any other tool, made once you approve it.'],
  // the skills of an A2A agent a member connected (apps/5707369.js; Shervin, 10 December)
  ['PMSAgentSkills', 'Agent Skills', '🧩', 'The skills a connected A2A agent says it has. Read brings them in. Read and write also lets you ask the agent: a post you write that names the connection is sent to it, and its answer is published under the post.'],
  // a listing's license, as its own setting of a connection (Shervin, 14 December 2026, 2:29 am): a part of each listing, read by itself
  // the fields an operator added to bookings, beside those on listings (Shervin, 14 December 2026): each its own setting of a connection
  ['ReservationCustomFields', 'Reservation Custom Fields', '🧩', 'The fields an operator added to bookings in the PMS, such as a guest\'s birthday or a parking pass. Read brings them in, with what each booking holds in them.'],
  ['PMSLicenses', 'Licenses', '🪪', 'The license each listing carries in the PMS: its own license number, what Booking.com was given, and where its registration stands with Airbnb. Read brings them into Licenses, where they are shown as the PMS holds them. Read and write also lets Licenses change them, where the PMS takes a change of them.']];
// What each PMS asks for when it is connected (Shervin, 8 December: "allow a user to connect all of the PMSs, and for each
// PMS, ask the appropriate questions to collect the credentials"). The questions are a few users under @PMSCredentials
// that the PMSs share. A PMS lists the ones it asks for under itself, in the order they are asked, and the value of that
// link is the question as that PMS words it, with where the answer is found on a second line. So Hostaway's "Account ID"
// and Hostfully's "Agency UID" are one field on the ledger, asked in each PMS's own words. Which questions a PMS asks
// was read from its own API documentation and its partners' setup guides in December 2026; it is corrected on the ledger,
// where a field is unlinked from a PMS or linked to it like any other user.
// A field whose handle ends in ID, Username, Domain or Scope is typed in the open; every other one is typed as a password.
// All of them are kept alike once they are sent: as private values (@PrivateValues), never shown again.
const PMS_FIELDS = [                                         // [handle, name, cover, what it is]: placed under @PMSCredentials after the three it held
  ['PMSAPIKey', 'API Key', 'far fa-key', 'A key a PMS gives an account for its API. It is a private value: never shown again once it is written.'],
  ['PMSAPISecret', 'API Secret', 'far fa-lock-keyhole', 'The private half that goes with an API key. It is a private value: never shown again once it is written.'],
  ['PMSAccountID', 'Account ID', 'far fa-building', 'The number or code that names an account in a PMS. A private value, like every other answer.'],
  ['PMSPersonalToken', 'Access Token', 'far fa-ticket', 'A token made inside a PMS that lets another application read that account. It is a private value: never shown again once it is written.'],
  ['PMSUsername', 'Username', 'far fa-user', 'The name or email an account signs in to a PMS with. A private value, like every other answer.'],
  ['PMSPassword', 'Password', 'far fa-lock', 'The password that goes with a username, for the PMSs whose API takes nothing else. It is a private value: never shown again once it is written.'],
  ['PMSDomain', 'Domain', 'far fa-globe', 'The address an account of a PMS is reached at, for the PMSs that give each customer its own.'],
  ['PMSTokenKey', 'Token Key', 'far fa-key', 'The first half of a token pair a PMS gives for a connection. It is a private value: never shown again once it is written.'],
  ['PMSTokenSecret', 'Token Secret', 'far fa-lock-keyhole', 'The second half of a token pair. It is a private value: never shown again once it is written.'],
  ['PMSClientToken', 'Client Token', 'far fa-ticket', 'A token that names the application asking a PMS. It is a private value: never shown again once it is written.'],
  ['PMSPropertyID', 'Property ID', 'far fa-hotel', 'The code that names one property inside an account of a PMS.'],
  ['PMSScope', 'Scope', 'far fa-bullseye', 'What a connection is allowed to read, for the PMSs that ask for it by name.']];
const PMS_ASKS = {                                           // a PMS → what it asks, in order: [the field, the question in that PMS's words, where the answer is found]
  Hostaway: [['PMSAccountID', 'Account ID', 'In Hostaway, under Settings, Hostaway API.'], ['PMSAPIKey', 'API Key', 'Made on the same page with Create. Hostaway shows it once.']],
  Hospitable: [['PMSPersonalToken', 'Personal Access Token', 'In Hospitable, under Apps, API access, Access tokens.']],
  OwnerRez: [['PMSUsername', 'Account Email', 'The email you sign in to OwnerRez with.'], ['PMSPersonalToken', 'Personal Access Token', 'In OwnerRez, under Settings, Advanced Tools, Developer/API Settings. It starts with pt_.']],
  Lodgify: [['PMSAPIKey', 'API Key', 'In Lodgify, under Settings, Public API.']],
  Hostfully: [['PMSAPIKey', 'API Key', 'In Hostfully, on the Agency Settings page.'], ['PMSAccountID', 'Agency UID', 'On the same Agency Settings page.']],
  Smoobu: [['PMSAPIKey', 'API Key', 'In Smoobu, among the settings for developers, under API Keys.']],
  StreamlineVRS: [['PMSTokenKey', 'Token Key', 'Given by Streamline for a partner connection: ask your Streamline representative, or look under Third Party Integrations.'], ['PMSTokenSecret', 'Token Secret', 'Given together with the token key.']],
  Escapia: [['PMSAccountID', 'PMC ID', 'Your Escapia account number, also called the agency ID. Escapia opens an account only to the partners it has approved, through EscapiaNET.']],
  TrackPMS: [['PMSDomain', 'Track Domain', 'The address you sign in at, such as yourcompany.trackhs.com.'], ['PMSAPIKey', 'Server Key', 'In Track, under Configuration, Company Setup, API Keys: add a server key.'], ['PMSAPISecret', 'Server Secret', 'Shown with the server key when it is made.']],
  LiveRez: [['PMSAccountID', 'Partner ID', 'Sent by LiveRez when a connection is turned on in its Integration Marketplace.'], ['PMSAPIKey', 'API Key', 'Sent together with the partner ID.']],
  Barefoot: [['PMSAccountID', 'Company Code', 'Your Barefoot account code. Barefoot gives API access on request: ask your account manager.'], ['PMSUsername', 'API Username', 'Given by Barefoot with the API access.'], ['PMSPassword', 'API Password', 'Given together with the API username.']],
  Avantio: [['PMSAPIKey', 'API Key', 'Given by Avantio on request: ask Avantio support or your account manager.']],
  RentalsUnited: [['PMSUsername', 'Username', 'The email you sign in to Rentals United with.'], ['PMSPassword', 'Password', 'The password of that account: the Rentals United API takes nothing else.']],
  Beds24: [['PMSPersonalToken', 'Long Life Token', 'In Beds24, under Settings, Apps & Integrations, API. A long life token reads only.']],
  Hostify: [['PMSAPIKey', 'API Key', 'In Hostify, under Settings, API Key.']],
  Uplisting: [['PMSAPIKey', 'API Key', 'In Uplisting, under Connect, API.']],
  iGMS: [['PMSPersonalToken', 'Access Token', 'From an application of your own in the iGMS Developer Program, once you have allowed it on your account.']],
  Tokeet: [['PMSAccountID', 'Account ID', 'In Tokeet, on the Account Info page.'], ['PMSAPIKey', 'API Key', 'On the same page, under API Keys: create one and copy it.']],
  Cloudbeds: [['PMSAPIKey', 'API Key', 'In Cloudbeds, where API credentials are made: a key for your property.']],
  Mews: [['PMSClientToken', 'Client Token', 'Names the application that asks. Mews gives it for the integration.'], ['PMSPersonalToken', 'Access Token', 'Names your property. In Mews, on the integration, among your property\'s settings.']],
  OperaCloud: [['PMSDomain', 'Gateway URL', 'From your environment in the Oracle Hospitality Developer Portal.'], ['PMSAPIKey', 'Application Key', 'From your application in the Developer Portal.'], ['ClientID', 'Client ID', 'From the same environment.'],
    ['ClientSecret', 'Client Secret', 'Shown with the client ID.'], ['PMSAccountID', 'Enterprise ID', 'From the same environment.'], ['PMSScope', 'Scope', 'The scope shown with the environment.'], ['PMSPropertyID', 'Hotel ID', 'The OPERA Cloud hotel to read.']],
  eviivo: [['ClientID', 'Client ID', 'Given by eviivo to an approved integration: ask eviivo for API access.'], ['ClientSecret', 'Client Secret', 'Given together with the client ID.']],
  ResNexus: [['PMSAPIKey', 'API Key', 'Given by ResNexus to an approved integration: ask ResNexus support.']],
  Zeevou: [['ClientID', 'Client ID', 'In Zeevou, where OAuth credentials for a custom application are made.'], ['ClientSecret', 'Client Secret', 'Shown with the client ID.']],
  Lodgix: [['PMSAPIKey', 'API Key', 'In Lodgix, under Settings, where API access is turned on.']],
  Kigo: [['PMSUsername', 'API Username', 'Given by Kigo with API access: ask your account manager.'], ['PMSPassword', 'API Password', 'Given together with the API username.']],
  CiiRUS: [['PMSUsername', 'API Username', 'Given by CiiRUS with API access: ask CiiRUS support.'], ['PMSPassword', 'API Password', 'Given together with the API username.']],
  DirectSoftware: [['PMSAPIKey', 'API Key', 'Given by Direct on request: ask your account manager.']],
  Smily: [['ClientID', 'Client ID', 'In Smily, where an application is registered for the API.'], ['ClientSecret', 'Client Secret', 'Shown with the client ID.']],
  SuperControl: [['PMSAccountID', 'Client ID', 'Your SuperControl account number.'], ['PMSAPIKey', 'API Key', 'Given by SuperControl on request: ask their support.']],
  Hostex: [['PMSPersonalToken', 'Access Token', 'In Hostex, under the settings for the open API.']],
  Hosthub: [['PMSAPIKey', 'API Key', 'In Hosthub, under your account settings, where API keys are made.']],
  Apaleo: [['ClientID', 'Client ID', 'In Apaleo, under Apps, where a custom app is connected.'], ['ClientSecret', 'Client Secret', 'Shown once with the client ID.']],
  RMSCloud: [['PMSAccountID', 'Client ID', 'Your RMS client ID.'], ['PMSPassword', 'Client Password', 'The web service password RMS gives with API access.']],
  LittleHotelier: [['PMSPropertyID', 'Property ID', 'Your property\'s ID in Little Hotelier.'], ['PMSAPIKey', 'API Key', 'Given by SiteMinder to approved partners: ask your account manager.']] };
// The same as a model for `model` below: the fields, each under @PMSCredentials, and each PMS's questions as placements
// that carry the question and where its answer is found.
const pmsAsks = () => ({ users: PMS_FIELDS.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [['PMSCredentials', i + 4]] })),
  place: Object.entries(PMS_ASKS).flatMap(([pms, asks]) => asks.map(([field, label, where], i) => [pms, field, i + 1, label + '\n' + where])) });
WANT.push(
  // the app: for members, and for administrators only while it sits under a superpower. Unlink it there to open it to every member
  { handle: 'PMSImporter', name: 'PMS Importer', cover: 'far fa-cloud-arrow-down', by: 'Shervin',
    bio: 'Connect the apps you run on, and what they hold is brought onto Mench and kept in sync by itself. For each kind of thing an app holds you choose what Mench may do with it: none, read, or read and write.',
    under: ['apps', 'InputsNothing', 'RequireMemberApps', 'SuperpowerOfIdeation'] },
  { handle: 'PMSApps', name: 'PMS Apps', cover: 'far fa-hotel', by: 'Shervin',
    bio: 'The property management systems PMS Importer lists, in order. Guesty is the first it can connect.', under: [['PMSImporter', 1]], holds: ['Guesty'] },
  { handle: 'PMSConnections', name: 'PMS Connections', cover: 'far fa-plug', by: 'Shervin',
    bio: 'Every connection a member made to a PMS. A connection is a user: what it imports is written as that user, so every data point says where it came from.', under: [['PMSImporter', 2]] },
  // Shervin, 10 December, 2:07 am: a connection that is in sync wears this user's icon beside its name, in Connections
  { handle: 'InSync', name: 'In Sync', cover: 'far fa-circle-check', by: 'Shervin',
    bio: 'A connection that is in sync: what its app holds was read, and is kept in step by itself. Its icon stands beside the connection in Connections.', under: [['PMSImporter', 9]] },
  // Shervin, 11 December, 3:32 pm: what the times of Live Connections are, said by this user's icon alone on that line
  { handle: 'LastSyncedOrUsed', name: 'Last synced or used', cover: 'far fa-clock', by: 'Shervin',
    bio: 'When a connection was last synced or used. Its clock stands on the line of Live Connections in Connectors, over the times, and says its name where the pointer rests. Each time is as short as it can be said (38m, 23h); the pointer on one says the whole of it: synced 38 minutes ago, used 23 hours ago.', under: [['PMSImporter', 10]] },
  { handle: 'PMSCredentials', name: 'PMS Credentials', cover: 'far fa-key', by: 'Shervin',
    bio: 'The fields a PMS asks for when it is connected. Each PMS lists the ones it needs, and what a member enters is kept as a private value.', under: [['PMSImporter', 3]] },
  { handle: 'PMSObjects', name: 'PMS Objects', cover: 'far fa-shapes', by: 'Shervin',
    bio: 'The kinds of things a PMS holds, in the order they are read.', under: [['PMSImporter', 4]] },
  // what the page's three buttons are called
  { handle: 'PMSConnect', name: 'Connect', cover: 'far fa-link', by: 'Shervin',
    bio: 'Connect a PMS: its credentials are tried with the PMS, then kept on the ledger as private values.', under: [['PMSImporter', 5]] },
  { handle: 'PMSPreview', name: 'Preview', cover: 'far fa-eye', by: 'Shervin',
    bio: 'Count what a connection holds, and which fields it fills, without writing anything.', under: [['PMSImporter', 6]] },
  { handle: 'PMSRemove', name: 'Remove Connection', cover: 'far fa-link-slash', by: 'Shervin',
    bio: 'Take a connection away. What it imported stays on the ledger.', under: [['PMSImporter', 7]] },
  // the fields: the two Guesty asks for (placed under @Guesty, in the order they are asked), and the token it gives back
  { handle: 'ClientID', name: 'Client ID', cover: 'far fa-id-badge', by: 'Shervin',
    bio: 'The public half of an API pair: it names the application that is asking.', under: [['PMSCredentials', 1], ['Guesty', 1]] },
  { handle: 'ClientSecret', name: 'Client Secret', cover: 'far fa-lock-keyhole', by: 'Shervin',
    bio: 'The private half of an API pair. It is a private value: never shown again once it is written.', under: [['PMSCredentials', 2], ['Guesty', 2]] },
  { handle: 'PMSAccessToken', name: 'PMS Access Token', cover: 'far fa-ticket', by: 'Shervin',
    bio: 'The token a PMS gives a connection for a limited time. It is kept on the connection as a private value and used until it ends.', under: [['PMSCredentials', 3]] },
  ...PMS_LIST.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, by: 'Shervin', under: [['PMSApps', i + 2]] })),
  ...PMS_KINDS.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, by: 'Shervin', under: [['PMSObjects', i + 1]] })));
// All AI Agents (Shervin, 8 December): the two ways an agent is connected, and where agents send a member back to (apps/3467947.js)
WANT.push(...require('./apps/3467947').SEED);
WANT.push(...require('./mymenu').SEED);      // a member's own left menu on a site (Shervin, 11 December, 12:32 pm)
// A user the ledger held already with nothing said about it, given its description once: only while it still has none, so
// what anyone writes there afterwards stands. [handle, the description, who asked]
const DESCRIBE = [['Guesty', 'Property management software and channel manager for short-term rentals. PMS Importer can connect a Guesty account with a client ID and a client secret.', 'Shervin'],
  // the type of a member loading an app said nothing of itself (Shervin, 12 December: every load of a page or an app is a view)
  ['AppViewed', 'A member loaded an app: a page, or a window that writes a post or a user. The member is placed under the app, as View User places a viewer under the user seen. Hidden: only they and administrators see it.', 'Shervin']];

// A name this registry gave and was later asked to change. It is changed only while the user still carries exactly the
// name written here: once anyone has renamed it on the ledger, the ledger's name stands. [handle, the name given, the new name]
const RENAME = [['PayrollExpense', 'Payroll Expense', 'Reimbursement', 'Shervin'],      // Shervin, 16 December 2026, 4:29 am: "Reimbursement, which should be the new name we give to expenses"
  ['WorkspaceNow', 'Workspace In Use', 'Project In Use'], ['workspace', 'Workspace', 'Project'], ['WhoToFollow', 'Suggested Users to Follow', 'Who to Follow'],
  ['AppViewed', 'App Viewed', 'View App'],      // Shervin, 12 December: the third of the views, named as View User and View Post are
  ['FoldMenu', 'Fold the menu', 'Minimize Menu'],      // Shervin, 11 December, 12:32 pm
  ['PMSConnections', 'PMS Connections', 'Connections'],      // Shervin, 10 December: a connection can be to any app, not only a PMS
  ['IconLock', 'Sealed', 'Locked'],      // Shervin, 10 December: nothing is sealed any more; the lock says a thing is locked to its readers
  // Shervin, 12 December, 3:41 pm: "Workspaces is still not renamed to Projects". A fourth name is who asked: the new name
  // is then written as that user. (Its handle follows, in REHANDLE, and its description in REWORD.)
  ['Workspaces', 'Workspaces', 'Projects', 'Shervin'],
  ['WorkspaceNow', 'Workspace In Use', 'Project In Use', 'Shervin'],
  // Shervin, 14 December 2026, 1:37 am: "in the tasks app, we also have a section called Project. That is different. We need
  // to call that task groups or something like that, so it's more specific to tasks because that's the only place it's used"
  ['workspace', 'Project', 'Task Group', 'Shervin'],
  // Shervin, 15 December 2026, 8:54 am: "Merge the AI Settings app idea I told you before with the AI usage app idea that
  // we currently have, and call it AI Settings as a new one. Basically, rename that so that we get all the settings, the
  // budget, and the budget restrictions all in one place". Its handle follows (REHANDLE), and its description (REWORD).
  ['AIUsage', 'AI Usage', 'AI Settings', 'Shervin']];
// A list this registry was asked to put in a new order: [the list, its entries as they stood, its entries as asked].
// It is changed only while the list still holds exactly the entries it held then, in that order: once anyone has
// reordered it on the ledger, the ledger's order stands. Entries are placed by the number on the links that list them.
//   Shervin, 7 December: a profile opens on Prompts, then Ideas, Mentions, Followings, Followers, the first that has anything.
const ARRANGE = [['SourceLoadingOrder', ['Followers', 'Followings'], ['posts', 'Ideas', 'Mentions', 'Followings', 'Followers']],
  // Shervin, 9 December: a user with no posts and no mentions opens on its followers, before its followings. Written as him.
  // (Each user is named by the handle it was born with, so a list reads the same after its users are renamed.)
  ['SourceLoadingOrder', ['posts', 'Ideas', 'Mentions', 'Followings', 'Followers'], ['posts', 'Ideas', 'Mentions', 'Followers', 'Followings'], 'Shervin']];
// Every link type sits under one of the four kinds (@Follows, @Views, @Mentions, and @PostLinks, born @Ideas), so Stats
// counts every link chain in one of them (Shervin, 10 December, 12:27 pm). These four were written under @HiddenTransaction
// alone, and @PMSLastMessageAt as a PMS field that is also a link type; each goes under the kind its links are:
// a draft is a link at the member from its type (user to user), a loop run is the member at the post, and
// a conversation's latest is the newest message to the first post, from the connection that keeps it.
const KINDED = [['Follows', 'Draft', 'Shervin'], ['Views', 'LoopRun', 'Shervin'], ['Views', 'LoopPaused', 'Shervin'], ['Views', 'RatingReason', 'Shervin'], ['Views', 'RatingTaskDismissed', 'Shervin'], ['Views', 'StripeCustomer', 'Shervin'], ['Views', 'BillingCards', 'Shervin'], ['Views', 'BillingPayment', 'Shervin'], ['Ideas', 'PMSLastMessageAt', 'Shervin'],
  ['HiddenTransaction', 'PMSLastMessageAt', 'Shervin']];      // and stays private, as the other three are: a conversation is its connection's
// Users the ledger held already that the site serves a page or an address for: each is listed under @apps, once, so the
// page it stands for is an app like the others. [the list, the user to place under it]
// A third name is who asked for it: the link is then written as that user (Shervin, 7 December: Tasks among the featured apps).
// what stays private (@PrivateValues): the answers a PMS asks for, what a connection keeps on itself, a member's API keys,
// drafts
const PRIVATE = [...PMS_FIELDS.map(f => f[0]), 'ClientID', 'ClientSecret', 'AWSRegion', 'AWSBucket', 'PMSAccessToken', 'PMSAccount', 'PMSWebhook', 'PMSLines', 'PMSRunning', 'PMSImportReports',
  'PMSPriceChanges', 'PMSChanges', 'PMSActions', 'PMSCallsWaiting', 'APIKeys', 'Draft', 'RatingReason', 'StripeCustomer', 'BillingCards', 'BillingPayment', 'WorkspaceNow', 'VaultEntry',
  'LicenseLocalNumber', 'LicenseLocalExpires', 'LicenseFederalNumber', 'LicenseFederalExpires', 'LicenseEmail', 'LicensePhone', 'LicenseSeen', 'ChannelPage', 'BrowserConnections'].map(h => ['PrivateValues', h, 'Shervin']);
// Shervin, 13 December 2026, 7:00 pm: no check in Tasks; a task is done by its status, and "the two statuses that would mark
// a task as done are finished or cancelled ... map the done to those two statuses and use that user as your logical user to
// track status, progress, and completion". Both are placed under @CompletedTasks (DONE), written as him: what DONE lists is
// what done means (apps/3897375.js, apps/3898351.js, the page). Cancelled first, so the newer, Finished, stands first among its followers.
const DONE_STATES = [['CompletedTasks', 'Cancelled', 'Shervin'], ['CompletedTasks', 'Finished', 'Shervin']];
const PLACE = [...KINDED, ...PRIVATE, ...DONE_STATES, ...['Listings', 'Reservations', 'Channels'].flatMap(h => [['apps', h, 'Shervin'], ['InputsNothing', h, 'Shervin'], ['RequireMemberApps', h, 'Shervin']]),      // apps over what PMS connections brought in (Shervin, 9 December, 9:35 pm)
  // Every view is an app (Shervin, 12 December, 12:10 pm). The four windows that write a post or a user were users already
  // (the buttons and editors of the menu): each is listed under @apps now, so what is written in one says so. New User is
  // an administrator's, as the window itself is. And View App, the type the earlier platform kept for a member loading an
  // app: a kind of link between two users, among the types of a chain, and hidden as View User and View Post are.
  ['apps', 'NewIdea', 'Shervin'], ['RequireMemberApps', 'NewIdea', 'Shervin'], ['InputsNothing', 'NewIdea', 'Shervin'],
  // Shervin, 13 December 2026, 2:30 pm: "if they are part of the core functionality of the website and they must remain as an
  // app, then just make them a hidden app so they're not shown in the app store". First Steps is where a new member lands,
  // Post is the page of every post, Tree Map is the tree a post's "See the tree" opens, and Duplicate Users held the users
  // that share an email or a phone number, waiting for an administrator (unique.js; they are gone through in Duplicate
  // Contacts since 16 December, and that table left the page). (@JSON, @up and @Media were hidden already.)
  ['HiddenApp', 'FirstSteps', 'Shervin'], ['HiddenApp', 'Post', 'Shervin'], ['HiddenApp', 'TreeMap', 'Shervin'], ['HiddenApp', 'SourceDuplicates', 'Shervin'],
  ['HiddenApp', 'logout', 'Shervin'], ['HiddenApp', 'AllAIAgents', 'Shervin'],
  // Login As (Shervin, 13 December 2026, 11:08 pm) is the earlier platform's own user, so the declaration above wrote
  // nothing for it: it stayed off @apps, where the list of 7 December had put it, and Test Cases failed "/loginas has
  // no app on the ledger" at every round since. Listed under @apps again as of the day he asked for it, as a hidden
  // app (16 December, 1:30 pm, ticking "Login As is placed under @apps as a hidden app"): off the App Store's shelf,
  // and still in a user's dropdown and at /loginas for holders of Ideation. Its page lists the members itself, so it
  // asks for nothing before it opens (MOVE below takes it off the list of apps that ask for a user).
  ['apps', 'LoginAs', 'Shervin', '2026-12-13'], ['HiddenApp', 'LoginAs', 'Shervin'], ['InputsNothing', 'LoginAs', 'Shervin'], ['RequireMemberApps', 'LoginAs', 'Shervin'],
  // The App Store's second round (Shervin, 16 December 2026, 1:30 pm, ticking "hide Profile, Discovery Tree, New Post and
  // New User"; first suggested to him on 13 December): four pages every site needs and nobody opens from a shelf. A
  // profile opens at @ and a handle, the tree at a post's own address, and the two windows from their buttons in the
  // menu. Hidden, each is still an app and what is written in it still says so. (New Post was born @NewIdea, New User
  // @NewSource, Discovery Tree @tree.)
  ['HiddenApp', 'Profile', 'Shervin'], ['HiddenApp', 'tree', 'Shervin'], ['HiddenApp', 'NewIdea', 'Shervin'], ['HiddenApp', 'NewSource', 'Shervin'],
  ['CalendarKinds', 'MultiCalendar', 'Shervin'],      // Multi Calendar as a tab of Calendar, after My Calendar (Shervin, 18 December 2026, 5:55 am)
  ['HiddenApp', 'Expenses', 'Shervin'],      // folded into Payroll's Reimbursements (Shervin, 16 December 2026, 4:29 am); /expenses opens them      // off the App Store's shelf, and still apps (12 December, 4:43 pm)      // the one report the store listed with no superpower: every report reads the whole ledger (12 December, 3:48 pm)
  // Shervin, 13 December 2026, 3:54 pm: "All the left menu widgets should be hidden as apps and not shown in the App Store."
  // The five widgets that are apps (the other four, Trending Posts, My Tasks Due, Recently Viewed and Upcoming Events, are
  // users under @LeftMenuWidgets alone and were on no shelf). Each still opens at its address, which is where its widget's
  // title leads; Saved stays in the menu, where the ledger's own list has it. Unlinked on the ledger, one is on the shelf again.
  ['HiddenApp', 'AIChats', 'Shervin'], ['HiddenApp', 'RecentlyCreated', 'Shervin'], ['HiddenApp', 'WhoToFollow', 'Shervin'], ['HiddenApp', 'saved', 'Shervin'], ['HiddenApp', 'AIUsage', 'Shervin'],      // (AI Usage left the list again on 15 December, renamed AI Settings: server.js)
  // New User (@NewSource) was placed under @SuperpowerOfIdeation as well until 18 December 2026 (Shervin, 2:29 am: "All the
  // users should be able to upload files when they're posting, which means they should be able to add users"): it is the
  // window of every member now, still under @RequireMemberApps, and taken off the superpower once (UNLIST, below).
  ['apps', 'NewSource', 'Shervin'], ['RequireMemberApps', 'NewSource', 'Shervin'], ['InputsNothing', 'NewSource', 'Shervin'],
  ['apps', 'IdeaEditor', 'Shervin'], ['apps', 'SourceEditor', 'Shervin'],
  ['chaintype', 'AppViewed', 'Shervin'], ['Follows', 'AppViewed', 'Shervin'], ['HiddenTransaction', 'AppViewed', 'Shervin'],
  ['apps', 'Domains', 'Shervin'], ['InputsNothing', 'Domains', 'Shervin'], ['RequireMemberApps', 'Domains', 'Shervin'],      // its page is here since the same day (22 December 2026)
  ['apps', 'AllModels', 'Shervin'], ['InputsNothing', 'AllModels', 'Shervin'],      // the index of every model: a page of its own, open to everyone (9 December, 11:09 pm)
  ['DynamicInputField', 'Appearance', 'Shervin'], ['RequireMemberApps', 'calendar', 'Shervin'], ['InputsNothing', 'calendar', 'Shervin'], ['apps', 'Search'], ['apps', 'Media'], ['HiddenApp', 'Media'], ['FeaturedApps', 'tasks', 'Shervin'], ['RequireMemberApps', 'Messages', 'Shervin'], ...require('./apps/3467947').PLACE];      // and All AI Agents: a page of its own that asks for nothing, for members

// The first line of every version of every user that was ever written: "@handle". A handle found here has been held by
// someone, whatever became of it since, so it is not made again.
const HELD = `SELECT DISTINCT substr(lower(left(split_part(c.value, E'\\n', 1), 130)), 2) AS handle FROM mench.chains c
  WHERE c.type IN (12273, 12274) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY(ARRAY(SELECT '@' || h FROM unnest($1::text[]) h))
    AND c.type = 12274 AND c.user_in IS NOT NULL AND c.user_out IS NULL AND c.post_in IS NULL AND c.post_out IS NULL`;      // from the index of names (chains_old_name), not by reading every chain

const line = text => String(text || '').replace(/\s*\n\s*/g, ' ').trim();        // a user chain is read line by line, so no part may hold a line break

// Write the users in `want` that the ledger has never held. Returns what was written: [{ handle, id, under, holds }].
// Asked for by Shervin on 8 December, from the thirty ideas he checked: what the feed says and does about why a post is
// there, what is moving on a site, and the types of link they need. Each is a user, written as him.
WANT.push(
  { handle: 'ShowFewer', name: 'Show fewer like this', cover: 'far fa-eye-low-vision', by: 'Shervin',
    bio: 'A member asked to see fewer posts like this one: it leaves their For You, and its author counts for less there. A link from the member at the post; one of the hidden types.',
    under: [['Views', 26], 'HiddenTransaction'] },
  { handle: 'Trending', name: 'Trending', cover: 'far fa-arrow-trend-up', by: 'Shervin',
    bio: 'What is moving on this site in the last day: the hashtags people referenced most, and the posts that gained the most replies, likes, saves, reposts and walks.',
    under: [['feed', 3]] },
  // reposting: a member shares a post with the people who follow them, a link from the member at the post. Public, as a
  // like is. Quoting is writing a new post that references it. Born @Reposted: the ledger once held an @Repost, since removed,
  // and a handle once held is not written again.
  { handle: 'Reposted', name: 'Repost', cover: 'far fa-retweet', by: 'Shervin',
    bio: 'A member shared this post with the people who follow them: it comes into their Following, saying who reposted it. A link from the member at the post.',
    under: [['Views', 27]] },
  { handle: 'QuotePost', name: 'Quote', cover: 'far fa-quote-left', by: 'Shervin',
    bio: 'Write a post of your own about this one: it references it on a line of its own, so it leads on to it, and readers see it beneath your words.',
    under: [['Reposted', 1]] },
  // a poll: a question readers vote on where they read it
  { handle: 'Poll', name: 'Poll', cover: 'far fa-square-poll-horizontal', by: 'Shervin',
    bio: 'A post that references @Poll is a question readers vote on where they read it. Its options are the posts it leads on to, with @SingleChoice for one answer or @MultipleChoice for several. A vote is a Choose link, which stays hidden: only how many chose each option is shown, to those who voted and to its author.',
    under: [['PostType', 17]] },
  { handle: 'WhyThisPost', name: 'Why this post', cover: 'far fa-circle-question', by: 'Shervin',
    bio: 'Each post in For You says why it is there: someone you follow wrote it, liked it or reposted it, it references a hashtag you follow, it is moving on this site, or few have seen it yet.',
    under: [['ForYou', 1]] }
);

// `again`: only a user there is now counts as held, for a text of the site that left the ledger and is said once more (words.js, GONE)
async function seed(pool, { domain, creator, want = WANT, again = false, log = () => {} }) {
  const handles = [...new Set(want.map(w => w.handle.toLowerCase()))];
  const held = async run => new Set((await run(again ? `SELECT DISTINCT ${BORN('u')} AS handle FROM mench.users u WHERE ${IS('u', '$1', true)}` : HELD, [handles])).map(r => r.handle));
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  if ((await held(q)).size === handles.length) return [];                               // the usual start: nothing is missing, so nothing is locked
  const client = await pool.connect(), made = [];
  const run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');                           // the ledger's writer lock, then look again: another server may have written meanwhile
    const have = await held(run);
    // A user this call names, by the handle it was born with or by its id: looked up once. Finding a user by its birth
    // reads every user on the ledger, and a list is named by every user placed under it: asked each time, a hundred
    // texts held the ledger's writer for most of a minute on a ledger of 74,000 users (9 December). One not found is
    // asked for again, since this same call may be about to write it.
    const found = new Map();
    const named = async g => {
      const key = typeof g === 'number' ? g : String(g).toLowerCase();
      if (found.has(key)) return found.get(key);
      const [user] = typeof g === 'number' ? await run(`SELECT id, handle FROM mench.users WHERE id = $1`, [g]) : await run(`SELECT id, handle FROM mench.users u WHERE ${NAMED}`, [g]);
      if (user) found.set(key, user);
      return user;
    };
    for (const w of want) {
      if (have.has(w.handle.toLowerCase())) continue;
      const value = '@' + w.handle + '\n' + line(w.cover) + '\n' + line(w.name) + (w.bio ? '\n' + String(w.bio).trim() : '');
      // a user written at the request of a model is written as that model (the rule of 4 December): the creator is its user
      const by = w.by ? await named(w.by) : null;
      const author = by ? Number(by.id) : creator;
      if (w.by && !by) log('@' + w.handle + ' is written by the site: @' + w.by + ' was not found');
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [domain, author, USER, value]);
      found.delete(w.handle.toLowerCase());                                             // born just now: whoever held this handle before is no longer the one it names
      const under = [];
      for (const u of w.under || []) {
        const [g, num, val] = Array.isArray(u) ? u : [u];                               // a list, or [a list, its place in it, the link's value]
        const group = await named(g);                                                    // a list by its handle, or by its id
        if (!group) { log('@' + w.handle + ' was not placed under @' + g + ': no such user'); continue; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [domain, author, INCLUDE, group.id, id, num ?? null, val ?? null]);
        under.push(group.handle);
      }
      const holds = [];
      for (const h of w.holds || []) {                                                   // users that exist already and start under the new one: by handle, or by id
        const held = await named(h);
        if (!held) { log((typeof h === 'number' ? 'user ' + h : '@' + h) + ' was not placed under @' + w.handle + ': no such user'); continue; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [domain, author, INCLUDE, id, held.id, holds.length + 1]);
        holds.push(held.handle);
      }
      have.add(w.handle.toLowerCase());
      made.push({ handle: w.handle, id: Number(id), under, holds });
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
  return made;
}

// Place users that exist under lists that exist, where the ledger has never held that link: not now, and not in a link
// that was later unlinked. So what is unlinked on the ledger stays unlinked. Returns what was written: [[list, user]].
// A pair may end in a day, [list, user, who asked, 'YYYY-MM-DD']: the day he asked for a link the ledger had already
// taken back. Only a link written from that day on counts as held then, so it is written once more, and what is
// unlinked after that stays unlinked as ever. A link still there from before is left as it is, not written twice.
async function place(pool, { domain, creator, pairs = PLACE, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const EVER = `SELECT 1 FROM mench.chains c WHERE c.type = $3 AND c.user_in = $1 AND c.user_out = $2 AND c.post_in IS NULL AND c.post_out IS NULL AND ($4::timestamptz IS NULL OR c.time >= $4::timestamptz) LIMIT 1`;
  const LIVE = `SELECT 1 FROM mench.links l WHERE l.type = $3 AND l.user_in = $1 AND l.user_out = $2 AND l.post_in IS NULL AND l.post_out IS NULL LIMIT 1`;
  const find = async (run, pair) => {
    const [g] = await run(`SELECT id, handle FROM mench.users u WHERE ${NAMED}`, [pair[0]]), [u] = await run(`SELECT id, handle FROM mench.users u WHERE ${NAMED}`, [pair[1]]);
    if (!g || !u) { log('@' + pair[1] + ' was not placed under @' + pair[0] + ': ' + (!g ? 'no such list' : 'no such user')); return null; }
    const since = pair[3] || null;
    if ((await run(EVER, [g.id, u.id, INCLUDE, since])).length) return null;
    return since && (await run(LIVE, [g.id, u.id, INCLUDE])).length ? null : { g, u };
  };
  const todo = []; for (const pair of pairs) if (await find(q, pair)) todo.push(pair);
  if (!todo.length) return [];
  const client = await pool.connect(), made = [], run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const pair of todo) { const f = await find(run, pair); if (!f) continue;
      const [by] = pair[2] ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [pair[2]]) : [];
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, by ? by.id : creator, INCLUDE, f.g.id, f.u.id]); made.push([f.g.handle, f.u.handle]); }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return made;
}

// Links of other types, written once (a link the ledger ever held is not written again, so a removal stands).
// [the user the link is to, the user it is from, the type's born handle, who asked]. Shervin, 7 December: Superhost
// Management's site leaves Saved, Feed and Apps out of its menu, by blocking them as its own user.
// Shervin, 8 December: Talk To Genie's site keeps PMS Importer in its menu, by following it as its own user. What is
// brought in through PMS Importer there is placed under @TalkToGenieAI (apps/3900164.js).
const LINK = [['saved', 'SuperhostManagement', 'Block', 'Shervin'], ['feed', 'SuperhostManagement', 'Block', 'Shervin'], ['apps', 'SuperhostManagement', 'Block', 'Shervin'], ['PMSImporter', 'TalkToGenieAI', 'Follow', 'Shervin'],
  // the four apps in the left menu: on Talk to Genie, as Connectors is, and of Shervin's own wherever he is (9 December, 9:35 pm)
  ...['Listings', 'People', 'Reservations', 'Channels'].flatMap(h => [[h, 'TalkToGenieAI', 'Follow', 'Shervin'], [h, 'Shervin', 'Follow', 'Shervin']]),
  // Licenses (14 December 2026, 12:30 am: "pin this new licenses app to the left menu of TalkToGenie.ai"), and of Shervin's own
  ['Licenses', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Licenses', 'Shervin', 'Follow', 'Shervin'],
  // Payroll (14 December 2026, 4:37 pm: "add the payroll app to the left fixed menu so I can have a look at it on the TalkToGenie.ai domain")
  ['Payroll', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Payroll', 'Shervin', 'Follow', 'Shervin'],
  // Task Mapper (15 December 2026, 7:39 am: "Pin this new task to the left menu" of TalkToGenie.ai)
  ['TaskMapper', 'TalkToGenieAI', 'Follow', 'Shervin'], ['TaskMapper', 'Shervin', 'Follow', 'Shervin'],
  // Custom Fields (15 December 2026, 8:04 am: "pin this new app to the left menu of TalkToGenie")
  ['CustomFields', 'TalkToGenieAI', 'Follow', 'Shervin'], ['CustomFields', 'Shervin', 'Follow', 'Shervin'],
  // Skills (16 December 2026, 1:44 am: "For Genie-activated properties, we want to create a new app called Skills"): in Talk To
  // Genie's menu, as every app over Genie's properties is, and in Shervin's own
  ['Skill', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Skill', 'Shervin', 'Follow', 'Shervin'],
  // Today (22 December 2026, 1:18 pm: "Build the 18 December menu as it is"): in Talk To Genie's menu and in Shervin's own
  ['Today', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Today', 'Shervin', 'Follow', 'Shervin'],
  ['HostReports', 'TalkToGenieAI', 'Follow', 'Shervin'], ['HostReports', 'Shervin', 'Follow', 'Shervin'],      // Reports (22 December 2026)
  ['Owners', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Owners', 'Shervin', 'Follow', 'Shervin'],      // Owners (22 December 2026)
  ['HostFinance', 'TalkToGenieAI', 'Follow', 'Shervin'], ['HostFinance', 'Shervin', 'Follow', 'Shervin'],      // Finance (22 December 2026)
  ['Pricing', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Pricing', 'Shervin', 'Follow', 'Shervin'],      // Pricing (22 December 2026)
  ['Access', 'TalkToGenieAI', 'Follow', 'Shervin'], ['Access', 'Shervin', 'Follow', 'Shervin'],      // Access (22 December 2026)
  ['HomeIssues', 'TalkToGenieAI', 'Follow', 'Shervin'], ['HomeIssues', 'Shervin', 'Follow', 'Shervin'],      // Issues (22 December 2026)
  // Genie AI (16 December 2026, 1:44 am: "We need another app called Genie AI"): there too
  ['GenieAI', 'TalkToGenieAI', 'Follow', 'Shervin'], ['GenieAI', 'Shervin', 'Follow', 'Shervin'],
  // Supply Orders, and Expenses with it (16 December 2026, 12:56 am: "pin both supply orders and the expenses to the Superhost
  // Management left menu"), and of Shervin's own. Expenses' two pins became Payroll's when it was folded into Payroll
  // (16 December, 4:29 am: server.js, foldExpenses)
  ...['SupplyOrders'].flatMap(h => [[h, 'SuperhostManagement', 'Follow', 'Shervin'], [h, 'Shervin', 'Follow', 'Shervin']]),
  // Shervin, 13 December 2026, 10:37 pm: "VRBO only accepts entire house listings. If it's a private room in a homestay, that
  // listing does not qualify for VRBO." The channel (born @VRBO, named Vrbo) takes the room type an import named Entire
  // Home/Apt: a link of the type @ChannelAccepts from the channel to it. Where the room type was never imported, nothing is written.
  ['VRBO', 'RoomTypeEntireHomeApt', 'ChannelAccepts', 'Shervin'],
  // Shervin, 16 December 2026, 12:16 pm: "@ToDo opens Tasks". On 14 December a reference to an app became a shortcut to it
  // with the post, and @ToDo was none because it is no app: it is the user that makes a post a task, which Tasks reads.
  // The ledger says so now: a link of the type @AppReads from Tasks to it (the first user is the app, the second what it reads).
  ['tasks', 'todo', 'AppReads', 'Shervin']];
const TYPES = { Block: 3484679, Follow: 3453406 };
async function link(pool, { domain, creator, links = LINK, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [to, from, kind, who] of links) {
    const [a] = await q(`SELECT id, handle FROM mench.users u WHERE ${NAMED}`, [to]), [b] = await q(`SELECT id, handle FROM mench.users u WHERE ${NAMED}`, [from]);
    if (!a || !b) { log('no ' + kind + ' from @' + from + ' to @' + to + ': ' + (!a ? '@' + to : '@' + from) + ' is not on the ledger'); continue; }
    // a type other than these two is a user of the ledger, by the handle it was born with
    const type = TYPES[kind] || Number(((await q(`SELECT id FROM mench.users u WHERE ${NAMED}`, [kind]))[0] || {}).id) || 0;
    if (!type) { log('no ' + kind + ' from @' + from + ' to @' + to + ': the type @' + kind + ' is not on the ledger'); continue; }
    if ((await q(`SELECT 1 FROM mench.chains c WHERE c.type = $3 AND c.user_in = $1 AND c.user_out = $2 AND c.post_in IS NULL AND c.post_out IS NULL LIMIT 1`, [a.id, b.id, type])).length) continue;
    const [by] = who ? await q(`SELECT id FROM mench.users u WHERE ${NAMED}`, [who]) : [];
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, by ? by.id : creator, type, a.id, b.id]);
      await client.query('COMMIT'); made.push([kind, b.handle, a.handle]);
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A user the registry wrote under a handle of its own because the one it was meant to have was the birth handle of another
// user (the code finds users by the handle they were born with, so two cannot be born alike). It is given the handle it
// was meant to have, as a new version of that user, once: only while it still carries the handle it was born with, and
// only while no user and no post holds the new one (an app's address and a post's hashtag are one namespace). Where the
// handle is held it keeps its own, and nothing is written. [the handle it was born with, the handle to take, who asked]
//   Shervin, 11 December, 1:06 pm: the new Channels app. @Channels is the birth of the kind the booking sites are listed
//   under, whose page is Ratings now and whose handle he changed to Ratings, so the address /channels can be the new app's.
const REHANDLE = [['ListingChannels', 'Channels', 'Shervin'],
  ['Workspaces', 'Projects', 'Shervin'],      // Shervin, 12 December, 3:41 pm: the app is Projects, at /projects (a post that held the name is moved aside first: server.js)
  ['AIUsage', 'AISettings', 'Shervin']];      // Shervin, 15 December 2026: AI Usage is AI Settings, at /aisettings (/aiusage still leads there: the page's code)
async function rehandle(pool, { domain, creator, moves = REHANDLE, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [was, now, by] of moves) {
    const free = async run => !(await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1) UNION ALL SELECT 1 FROM mench.posts WHERE lower(hashtag) = lower($1) LIMIT 1`, [now])).length;
    if (!(await q(`SELECT 1 FROM mench.users WHERE handle = $1`, [was])).length || !(await free(q))) continue;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await run(`SELECT id, version, handle, name, cover, bio FROM mench.users WHERE handle = $1`, [was]);
      const [w] = by ? await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [by]) : [];
      if (u && await free(run)) {
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, w ? Number(w.id) : creator, USER, u.id, u.version, '@' + now + '\n' + line(u.cover) + '\n' + line(u.name) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
        made.push([was, now]); log('@' + was + ' has the handle @' + now + ' now: its address is /' + now.toLowerCase());
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// Give a user the registry wrote its new name, as a new version of that user (the old one is voided, nothing is edited).
async function rename(pool, { domain, creator, names = RENAME, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [handle, was, now, by] of names) {
    if (!(await q(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1) AND name = $2`, [handle, was])).length) continue;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await run(`SELECT id, version, handle, cover, bio FROM mench.users WHERE lower(handle) = lower($1) AND name = $2`, [handle, was]);
      const [w] = by ? await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [by]) : [];
      if (u) {
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, w ? Number(w.id) : creator, USER, u.id, u.version, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(now) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
        made.push([u.handle, was, now]); log('@' + u.handle + ' is now named "' + now + '" (it was "' + was + '")');
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A review: Shervin reads a table of users (the handle, name, cover and description of each as it stands, beside what each
// should be) and approves it; every row is then written once, as him, as a new version of that user. The first, of the
// 236 users this code itself names, was written on 8 December (commit 0749e86 holds its rows) and its call was taken out
// once the ledger held it. A row is: [the user (its id, or the handle it was born with), how it read when he
// reviewed it (a short hash of its four lines), then its handle, name, cover and description as approved].
// A user that no longer reads as it did at the review is left as it is and named in the log, so nothing he changed since
// is written over. A handle is given to a user only once nobody else holds it, so the rows that pass a handle on to each
// other are written in the order that frees them; where a handle is still held by a user outside the table, the rest of
// that row is written and the handle stays.
async function review(pool, { domain, creator, by = 'Shervin', rows, log = () => {} }) {
  const crypto = require('crypto'), { idsOf } = require('./born');
  const q = async (sql, args) => (await pool.query(sql, args)).rows, low = h => String(h).toLowerCase();
  const sig = u => crypto.createHash('sha1').update([u.handle, u.name || '', u.cover || '', String(u.bio || '').slice(0, 500)].join('\n')).digest('hex').slice(0, 8);
  const born = await idsOf(q, rows.filter(r => typeof r[0] === 'string').map(r => r[0]));
  const want = rows.map(([key, was, handle, name, cover, bio]) => ({ key, id: typeof key === 'number' ? key : born[low(key)] || 0, was, handle, name: line(name), cover: line(cover), bio: String(bio).trim() }));
  const read = async run => new Map((await run(`SELECT id, version, handle, name, cover, bio FROM mench.users WHERE id = ANY($1::bigint[])`, [want.filter(w => w.id).map(w => w.id)])).map(u => [Number(u.id), u]));
  const same = (u, w) => u.handle === w.handle && (u.name || '') === w.name && (u.cover || '') === w.cover && String(u.bio || '').trim() === w.bio;
  const out = { written: 0, handles: [], left: [], kept: [], missing: [] };
  const before = await read(q);
  if (want.every(w => { const u = before.get(w.id); return u && same(u, w); })) return out;      // the usual start: every row reads as approved
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    const now = await read(run), [who] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]), author = who ? Number(who.id) : creator;
    if (!who) log('the review is written by the site: @' + by + ' was not found');
    const pending = [];
    for (const w of want) {
      const u = now.get(w.id);
      if (!u) { out.missing.push(String(w.key)); continue; }
      if (same(u, w)) continue;
      if (sig(u) !== w.was) { out.left.push(u.handle); continue; }
      pending.push({ w, u });
    }
    const holder = new Map((await run(`SELECT id, lower(handle) AS h FROM mench.users WHERE lower(handle) = ANY($1)`, [pending.map(p => low(p.w.handle))])).map(r => [r.h, Number(r.id)]));
    const write = async (p, handle) => {
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, author, USER, p.u.id, p.u.version, '@' + handle + '\n' + p.w.cover + '\n' + p.w.name + '\n' + p.w.bio]);
      if (holder.get(low(p.u.handle)) === Number(p.u.id)) holder.delete(low(p.u.handle));
      holder.set(low(handle), Number(p.u.id));
      if (handle !== p.u.handle) out.handles.push(p.u.handle + '>' + handle);
      out.written++; p.done = true;
    };
    for (let moved = true; moved;) {
      moved = false;
      for (const p of pending) { if (p.done) continue; const h = holder.get(low(p.w.handle)); if (h && h !== Number(p.u.id)) continue; await write(p, p.w.handle); moved = true; }
    }
    for (const p of pending) if (!p.done) { out.kept.push(p.u.handle + ' (not ' + p.w.handle + ')'); await write(p, p.u.handle); }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return out;
}

// What AI Settings says of itself (Shervin, 15 December 2026): what AI Usage said, after the settings it now holds
const AI_SETTINGS_SAYS = 'Everything about how your AI apps work for you, in one place: your budgets and the limits that keep to them, which model answers, what happens when an app cannot, how long it waits before answering, and your guardrails. Under them, the tokens your AI answers took and what they cost at list price, by app and version, over the stretch of time you choose.';
// A description this registry gave and was later asked to change. It is changed only while the user still reads exactly
// as written here: once anyone has described it otherwise on the ledger, the ledger's words stand. [handle, as it read, as it reads]
const REWORD = [['Skill', 'Reference @Skill in a post and the post is a skill: something Genie AI holds true, and how it answers. Its first line is the skill\'s name, the lines up to the first empty line say when it applies, and the rest is what to say or do. A skill that references a property applies to that property alone; one that references none applies to every property of its project that Genie is on for. This app lists every skill you read, and adds one.', 'Reference @Skill in a note and the note is a skill: something held true, and how it is done. Its first line says its intention, the lines up to the first empty line say when it applies, and the rest is what to say or do. A skill belongs to the team it references. Genie AI answers a team\'s guests by that team\'s skills: one that references a property applies to that property alone, one that references none to every property Genie is on for. The skills of @MENCH are what Mench itself works by: what it tells an AI, and the rules it is built by. This app lists every skill you read, and adds one.'],
  ['AIUsage', 'The tokens your AI answers took and what they cost at list price: by app, by version and by month.', 'The tokens your AI answers took and what they cost at list price, by app and version, over the stretch of time you choose.'],
  // Shervin, 15 December 2026: AI Usage is AI Settings, every setting of a member's AI apps in one place
  ['AIUsage', 'The tokens your AI answers took and what they cost at list price, by app and version, over the stretch of time you choose.', AI_SETTINGS_SAYS]];
// The rates before it: no longer read (14 December 2026, 5:04 pm), each said so while it still reads as first written
REWORD.push(['GenieBilling', 'What Genie costs: a share of the monthly income of the listings Genie is on for, 1.5% where a PMS is connected and 4.5% where only a booking site is, for the part of the month Genie was on. Last month, this month and next, the cards it is charged to, its invoices and what was paid.',
  'What Genie costs: the Genie Commission Rate of the top-line revenue of the listings Genie is on for, for the part of the month it was on. Last month, this month and next, the cards it is charged to, its invoices and what was paid.'],
['GenieBaseRate', 'The share of a property\'s monthly income Genie charges where a PMS connection brings it in. The number of its link under Genie Billing is the rate in hundredths of a percent: 150 is 1.5%.',
  'No longer read: since 14 December 2026 Genie charges the Genie Commission Rate on every property. Before then, the share of a property\'s monthly income Genie charged where a PMS connection brought it in, in hundredths of a percent (150 was 1.5%).'],
['GenieNoPMSRate', 'What Genie adds to its rate for a property only a booking site connected straight brings in, with no PMS: Genie does the PMS\'s work too. The number of its link under Genie Billing is the rate in hundredths of a percent: 300 is 3%.',
  'No longer read: since 14 December 2026 Genie charges the Genie Commission Rate on every property, with or without a PMS. Before then, what Genie added to its rate for a property only a booking site brought in (300 was 3%).']);
// Nothing on the ledger is sealed any more (Shervin, 10 December 2026): the descriptions that said a value was sealed say
// how it is kept now. Each is changed only while the user still carries the description written before.
// @Start is where a form begins (Shervin, 12 December 2026, 5:08 pm: "update the starting point to essentially mean a start of a form")
REWORD.push(['Start', 'A post that references @Start is the first step of a walk. Also the link written when a member starts walking a tree.', 'A post that references @Start is a form: it is where the form begins, and the tree it leads to is the form, opened with @Forms. Also the link written when a member starts filling one in.']);
REWORD.push(      // a conversation a PMS brought in is answered from Messages (Shervin, 11 December 2026)
  ['Conversations', 'The message threads between an operator and its guests or owners.', 'The message threads between an operator and its guests or owners. Read brings them into Messages. Read and write also answers one from there, sent through the PMS the way the guest wrote.']);
REWORD.push(['Stripe', 'Online payments. Useful for seeing what each guest paid and what is disputed. Would bring in customers, payments, refunds, payouts and disputes; could send payment links and refunds once an administrator approves them.', 'Online payments: a connected account is what Genie Billing charges its clients through, each company a customer of it, its cards kept at Stripe and never on Mench. The account itself is brought in; customers, cards and payments stay at Stripe.']);      // its connector is built: Genie Billing charges through it (Shervin, 11 December 2026, 7:02 pm)
REWORD.push(      // Workspaces is Projects (Shervin, 12 December 2026, 3:41 pm): the app and the type that says which one a member is in say so
  ['Workspaces', 'The workspaces you belong to, and the one you are in. Your personal workspace is your own; a shared one, such as a company, has members, and the connections shared with it are read by all of them. Switch, and Listings, Reservations, Ratings, Channels and Genie Billing show that workspace. Make a new one, ask to join one, and choose which workspaces each of your connections is shared with.',
    'The projects you belong to, and the one you are in. Your personal project is your own; a shared one, such as a company or a site, has members, and the connections shared with it are read by all of them. Switch, and Listings, Reservations, Ratings, Channels and Genie Billing show that project. Make a new one, ask to join one, and choose which projects each of your connections is shared with. Every site with a domain is a project, and what an administrator shares with the home site\'s project is used by the whole platform.'],
  ['WorkspaceNow', 'The workspace a member is in: a link from this to the member, written by them, whose number is the workspace (their own id for their personal one). One of the hidden types.',
    'The project a member is in: a link from this to the member, written by them, whose number is the project (their own id for their personal one). One of the hidden types.']);
REWORD.push(      // no project is in use any more, and a group of tasks is a task group (Shervin, 14 December 2026, 1:37 am)
  ['Workspaces', 'The projects you belong to, and the one you are in. Your personal project is your own; a shared one, such as a company or a site, has members, and the connections shared with it are read by all of them. Switch, and Listings, Reservations, Ratings, Channels and Genie Billing show that project. Make a new one, ask to join one, and choose which projects each of your connections is shared with. Every site with a domain is a project, and what an administrator shares with the home site\'s project is used by the whole platform.',
    'The projects you belong to: a company, a team or a client, and your personal one. A shared project has members, and the connections that belong to it are read by all of them. Make a new one, ask to join one, and choose the projects each of your connections belongs to, when you connect it or here. Every site with a domain is a project, and what an administrator shares with the home site\'s project is used by the whole platform.'],
  ['workspace', 'Defines workspaces that are used to collect tasks and allow for the collaborative execution of those tasks',
    'A task group: a user placed under this collects tasks, which its maker, its members and its followers work on together. Made and managed in Tasks, apart from the projects of the Projects app.'],
  ['WorkspaceNow', 'The project a member is in: a link from this to the member, written by them, whose number is the project (their own id for their personal one). One of the hidden types.',
    'The project a member was in, while Mench had one: a link from this to the member, whose number was the project. No longer written or read (14 December 2026). One of the hidden types.']);
REWORD.push(      // the windows that write a post or a user are apps (Shervin, 12 December 2026): each says what it is, not which button opens it
  ['NewIdea', 'The button that opens the window to write a post.', 'The window a post is written in: its words, the users and posts it references, and who may read it. A reply is written here too.'],
  ['NewSource', 'The button that creates a user.', 'The window a new user is made in: its name, its handle, its picture and what it is. For members who hold the superpower of Ideation.']);
REWORD.push(      // New User for every member (Shervin, 18 December 2026, 2:29 am)
  ['NewSource', 'The window a new user is made in: its name, its handle, its picture and what it is. For members who hold the superpower of Ideation.', 'The window a new user is made in: its name, its handle, its picture and what it is. For every member who is signed in.']);
REWORD.push(      // every run of a loop is a view, written by who started it (Shervin, 11 December 2026)
  ['LoopRun', 'One run of a loop: a link at the post, written as its writer when its time came, that says who was asked. One of the hidden types.', 'One run of a loop, as a view of its post. Who wrote it is who started that run: Loops when its time came, or the member who ran it by hand. A blank one looked and found nothing to add or change; otherwise its value says what was added or changed, or why the run was not done. One of the hidden types.']);
REWORD.push(
  ["APIKeys", "The keys members made for the Mench API. A key is never written here: only a sealed mark of it, by which the server knows the key when it is sent. Revoking a key voids its link.", "The keys members made for the Mench API. A key is never written here: only a fingerprint of it, by which the server knows the key when it is sent. Revoking a key voids its link."],
  ["Draft", "A post a member is still writing, or one set to be published later. A link at the member, with its words sealed so only they read them and, for a scheduled post, its time as the number; one of the hidden types.", "A post a member is still writing, or one set to be published later. A link at the member, with its words, which only they read, and, for a scheduled post, its time as the number; one of the hidden types."],
  ["Drafts", "Keep a post to finish later, or set the time it is published. Your drafts are sealed: only you read them.", "Keep a post to finish later, or set the time it is published. Your drafts are yours alone: only you read them."],
  ["PMSAPIKey", "A key a PMS gives an account for its API. It is sealed before it is written and never shown again.", "A key a PMS gives an account for its API. It is a private value: never shown again once it is written."],
  ["PMSAPISecret", "The private half that goes with an API key. It is sealed before it is written and never shown again.", "The private half that goes with an API key. It is a private value: never shown again once it is written."],
  ["PMSAccountID", "The number or code that names an account in a PMS. Sealed on the ledger like every other answer.", "The number or code that names an account in a PMS. A private value, like every other answer."],
  ["PMSPersonalToken", "A token made inside a PMS that lets another application read that account. It is sealed before it is written and never shown again.", "A token made inside a PMS that lets another application read that account. It is a private value: never shown again once it is written."],
  ["PMSUsername", "The name or email an account signs in to a PMS with. Sealed on the ledger like every other answer.", "The name or email an account signs in to a PMS with. A private value, like every other answer."],
  ["PMSPassword", "The password that goes with a username, for the PMSs whose API takes nothing else. It is sealed before it is written and never shown again.", "The password that goes with a username, for the PMSs whose API takes nothing else. It is a private value: never shown again once it is written."],
  ["PMSTokenKey", "The first half of a token pair a PMS gives for a connection. It is sealed before it is written and never shown again.", "The first half of a token pair a PMS gives for a connection. It is a private value: never shown again once it is written."],
  ["PMSTokenSecret", "The second half of a token pair. It is sealed before it is written and never shown again.", "The second half of a token pair. It is a private value: never shown again once it is written."],
  ["PMSClientToken", "A token that names the application asking a PMS. It is sealed before it is written and never shown again.", "A token that names the application asking a PMS. It is a private value: never shown again once it is written."],
  ["PMSCredentials", "The fields a PMS asks for when it is connected. Each PMS lists the ones it needs, and what a member enters is sealed before it is written.", "The fields a PMS asks for when it is connected. Each PMS lists the ones it needs, and what a member enters is kept as a private value."],
  ["PMSConnect", "Connect a PMS: its credentials are tried with the PMS, then sealed on the ledger.", "Connect a PMS: its credentials are tried with the PMS, then kept on the ledger as private values."],
  ["ClientSecret", "The private half of an API pair. It is sealed before it is written and never shown again.", "The private half of an API pair. It is a private value: never shown again once it is written."],
  ["PMSAccessToken", "The token a PMS gives a connection for a limited time. It is kept sealed on the connection and used until it ends.", "The token a PMS gives a connection for a limited time. It is kept on the connection as a private value and used until it ends."],
  ["PMSEmail", "A person's main email address in a PMS. Sealed, with a blind index so the same person is found again.", "A person's main email address in a PMS. A private value, with a fingerprint so the same person is found again."],
  ["PMSPhone", "A person's main phone number in a PMS. Sealed, with a blind index so the same person is found again.", "A person's main phone number in a PMS. A private value, with a fingerprint so the same person is found again."],
  ["HomeOwners", "An owner of a property a PMS manages. Who they are is sealed: it opens for the connection that brought them in.", "An owner of a property a PMS manages. Who they are is shown to the members of the connection that brought them in, and to nobody else."],
  ["TeamUsers", "A person who works in a PMS account. Who they are is sealed: it opens for the connection that brought them in.", "A person who works in a PMS account. Who they are is shown to the members of the connection that brought them in, and to nobody else."],
  ["PhoneBook", "A contact a PMS account keeps. Who they are is sealed: it opens for the connection that brought them in.", "A contact a PMS account keeps. Who they are is shown to the members of the connection that brought them in, and to nobody else."],
  ["Vendors", "An outside service provider of a PMS account. Who they are is sealed: it opens for the connection that brought them in.", "An outside service provider of a PMS account. Who they are is shown to the members of the connection that brought them in, and to nobody else."],
  ["Listings", "A property a PMS holds. What it is called, where it is and everything else about it are sealed: they open for the connection that brought it in.", "A property a PMS holds. What it is called, where it is and everything else about it are shown to the members of the connection that brought it in."],
  ["Complexes", "A building or a group of listings in a PMS. Its name is sealed: it opens for the connection that brought it in.", "A building or a group of listings in a PMS. Its name is shown to the members of the connection that brought it in."],
  ["Guests", "A guest in a PMS. Who they are is sealed: it opens for the connection that brought them in.", "A guest in a PMS. Who they are is shown to the members of the connection that brought them in, and to nobody else."],
  ["Reservations", "A booking in a PMS. Its guest, its dates and its money are sealed: they open for the connection that brought it in.", "A booking in a PMS. Its guest, its dates and its money are shown to the members of the connection that brought it in."],
  ["PhoneNumbers", "A phone number of a messaging account. The number itself and where what it receives goes are sealed: they open for the connection that brought it in.", "A phone number of a messaging account. The number itself and where what it receives goes are shown to the members of the connection that brought it in."],
  ["PMSServices", "A service of a hosting account. What it is called and where it runs are sealed: they open for the connection that brought it in.", "A service of a hosting account. What it is called and where it runs are shown to the members of the connection that brought it in."],
  ["PMSRepositories", "A repository of a code account. What it is called and what it holds are sealed: they open for the connection that brought it in.", "A repository of a code account. What it is called and what it holds are shown to the members of the connection that brought it in."],
  ["PMSImportReports", "What each import of a connection brought in: kept on the connection, sealed, newest last.", "What each import of a connection brought in: kept on the connection, newest last."],
  ["PMSPriceChanges", "Every change to a listing's prices that an administrator approved and Mench sent to its pricing tool. Each is a link from here to the listing, written by the administrator who approved it; its value, sealed, says what changed.", "Every change to a listing's prices that an administrator approved and Mench sent to its pricing tool. Each is a link from here to the listing, written by the administrator who approved it; its value says what changed."],
  ["PMSChanges", "Every change a member made on Mench to something a connection keeps. Each is a link from here to the thing changed, written by the member who changed it. Its number says where it stands: 1 waiting to be sent to the PMS, 2 taken by the PMS, 3 not taken by it. Its value, sealed, says what changed.", "Every change a member made on Mench to something a connection keeps. Each is a link from here to the thing changed, written by the member who changed it. Its number says where it stands: 1 waiting to be sent to the PMS, 2 taken by the PMS, 3 not taken by it. Its value says what changed."],
  ["PMSWebhook", "The address a PMS calls the moment something changes there, so the change is read and written here at once. Kept on the connection, sealed, with the key its calls are signed with. Its member switches it on and off.", "The address a PMS calls the moment something changes there, so the change is read and written here at once. Kept on the connection, with the key its calls are signed with: a private value. Its member switches it on and off."],
  ["PMSLines", "Which numbers of a messaging connection are answered on Mench: its texts, its calls or its chat messages come here the moment they arrive, and not to the service that took them before. Kept on the connection, sealed, with the address its service calls and what each number answered at before, so that it can be given back. Its member switches each number over and back.", "Which numbers of a messaging connection are answered on Mench: its texts, its calls or its chat messages come here the moment they arrive, and not to the service that took them before. Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back. Its member switches each number over and back."],
  ["PMSActions", "What an AI app proposed to change through a connection, at the request of the member who asked it in a post. Each is a link from here to the connection, written by the model that proposed it; its value, sealed, says what would be done, and where it stands: waiting for its member, carried out, not taken by the service, or declined. Nothing is carried out until the member who asked has read it and approved it, signed in on the site.", "What an AI app proposed to change through a connection, at the request of the member who asked it in a post. Each is a link from here to the connection, written by the model that proposed it; its value says what would be done, and where it stands: waiting for its member, carried out, not taken by the service, or declined. Nothing is carried out until the member who asked has read it and approved it, signed in on the site."],
  ["PriceLabs", "Dynamic pricing and revenue management for short-term rentals. Connectors keeps a PriceLabs API key sealed; its importer is not built yet.", "Dynamic pricing and revenue management for short-term rentals. Connectors keeps a PriceLabs API key as a private value; its importer is not built yet."]);
// No chain carries a hash and no post is sealed (Shervin, 10 December 2026: "delete the chain hash", "remove the entire seal
// logic"). Five descriptions still said otherwise, and About, /api.md and the App Store read them from the ledger (found on
// 15 December 2026, bringing About up to date: "Make sure the about page is up to date"). Each is changed only while the
// user still carries the words written before.
REWORD.push(
  ['chains', 'The ledger itself: one append-only list of chains, each hashed over the one before it. The users under it are its fields.', 'The ledger itself: one append-only list of chains, each written after the one before it and never changed. The users under it are its fields.'],
  ['history', 'The ledger chain by chain, newest first, with every field and its hash.', 'The ledger chain by chain, newest first, with every field.'],
  ['Messages', 'Your direct and group conversations. A message is a sealed post limited to the people in the chat.', 'Your direct and group conversations. A message is a post limited to the people in the chat.'],
  ['APILedger', "How many chains, users, posts and links the ledger holds, with its newest chain and that chain's hash, so anyone can check that what they read is the ledger everyone else reads.", 'How many chains, users, posts and links the ledger holds, with its newest chain: its number and when it was written.'],
  ['APIForResearch', "Read the ledger in numbers, its newest chain and that chain's hash, and walk who follows whom and what leads to what. Everyone who asks is answered from the same ledger, and the hash is how they can tell.", 'Read the ledger in numbers and its newest chain, and walk who follows whom and what leads to what. Everyone who asks is answered from the same ledger.']);
// Give a user the registry described its new description, as a new version of that user (the old one is voided, nothing is edited).
async function reword(pool, { domain, creator, by = 'Shervin', said = REWORD, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [handle, was, now] of said) {
    const find = run => run(`SELECT u.id, u.version, u.handle, u.name, u.cover FROM mench.users u WHERE btrim(coalesce(u.bio, '')) = $2 AND ${NAMED}`, [handle, String(was).trim()]);
    if (String(was).trim() === String(now).trim() || !(await find(q)).length) continue;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await find(run);
      if (u) {
        const [who] = by ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]) : [];
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, who ? Number(who.id) : creator, USER, u.id, u.version, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + '\n' + line(now)]);
        made.push(u.handle); log('@' + u.handle + ' now says: ' + line(now));
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A value this code gave a link and was later asked to change: [the list, the user placed under it, as it read, as it
// reads]. It is changed only while the link still carries exactly what was written: once anyone has set another value on
// the ledger, the ledger's value stands. The link is written anew in its place, voiding the old one; nothing is edited.
async function revalue(pool, { domain, creator, by = 'Shervin', said = [], log = () => {} }) {
  const { idsOf } = require('./born');
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [list, user, was, now] of said) {
    if (String(was).trim() === String(now).trim()) continue;
    const known = await idsOf(q, [list, user].filter(x => typeof x === 'string')), idOf = r => typeof r === 'number' ? r : known[String(r).toLowerCase()] || 0;
    const g = idOf(list), u = idOf(user);
    if (!g || !u) continue;
    const find = run => run(`SELECT l.id, l.num FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL
      AND btrim(coalesce(l.value, '')) = $4 ORDER BY l.id DESC LIMIT 1`, [g, u, INCLUDE, String(was).trim()]);
    if (!(await find(q)).length) continue;                    // the usual start: it reads otherwise already
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [l] = await find(run);
      if (l) {
        const [who] = by ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]) : [];
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [domain, who ? Number(who.id) : creator, INCLUDE, g, u, l.num, String(now).trim(), l.id]);
        made.push([list, user]); log((typeof user === 'number' ? 'user ' + user : '@' + user) + ' under ' + (typeof list === 'number' ? 'user ' + list : '@' + list) + ' now carries ' + String(now).trim() + ', where it carried ' + String(was).trim());
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// Give a user that has no description its description, as a new version of that user (the old one is voided, nothing is edited).
async function describe(pool, { domain, creator, said = DESCRIBE, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [handle, bio, who] of said) {
    const find = run => run(`SELECT u.id, u.version, u.handle, u.name, u.cover FROM mench.users u WHERE coalesce(btrim(u.bio), '') = '' AND ${NAMED}`, [handle]);
    if (!(await find(q)).length) continue;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await find(run);
      if (u) {
        const [by] = who ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [who]) : [];
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, by ? Number(by.id) : creator, USER, u.id, u.version, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + '\n' + String(bio).trim()]);
        made.push(u.handle); log('@' + u.handle + ' now says what it is');
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A version a member's post wrote before this list was kept here (ai.js writes one the first time a model answers): it is
// already under the list, by its model id as its name, with no place. Give it its place and its model id on the link, once:
// only a link that still has neither is written again, so a place set on the ledger stands.
async function order(pool, { domain, creator, lists = VERSIONS, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  const lock = async work => {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); await work(run); await client.query('COMMIT'); }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  };
  for (const [, list, , models] of lists) {
    for (const [i, [handle, , model, pin, pout]] of models.entries()) {
      const find = run => run(`SELECT l.id, l.user_in, l.user_out FROM mench.links l JOIN mench.users g ON g.id = l.user_in JOIN mench.users u ON u.id = l.user_out
        WHERE (${IS('g', 'lower($1)')} OR lower(g.handle) = lower($1)) AND (lower(u.handle) = lower($2) OR lower(u.name) = lower($3)) AND l.type = $4 AND l.post_in IS NULL AND l.post_out IS NULL AND l.num IS NULL AND coalesce(l.value, '') = ''`, [list, handle, model, INCLUDE]);
      if ((await find(q)).length) await lock(async run => {
        for (const l of await find(run)) {
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [domain, creator, INCLUDE, l.user_in, l.user_out, i + 1, model, l.id]);
          made.push([list, model]); log(model + ' is number ' + (i + 1) + ' under @' + list);
        }
      });
      // a price the ledger has never held for this version (one set and later unlinked stays unlinked)
      for (const [priced, price] of [['InputPrice', pin], ['OutputPrice', pout]]) {
        if (!price) continue;
        const want = run => run(`SELECT g.id AS g, u.id AS u FROM mench.users g, mench.users u JOIN mench.links lv ON lv.user_out = u.id AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL
          JOIN mench.users v ON v.id = lv.user_in AND (${IS('v', 'lower($3)')} OR lower(v.handle) = lower($3))
          WHERE (${IS('g', 'lower($1)')} OR lower(g.handle) = lower($1)) AND (lower(u.handle) = lower($2) OR lower(u.name) = lower($5))
            AND NOT EXISTS (SELECT 1 FROM mench.chains c WHERE c.type = $4 AND c.user_in = g.id AND c.user_out = u.id AND c.post_in IS NULL AND c.post_out IS NULL) LIMIT 1`, [priced, handle, list, INCLUDE, model]);
        if (!(await want(q)).length) continue;
        await lock(async run => {
          const [w] = await want(run); if (!w) return;
          await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [domain, creator, INCLUDE, w.g, w.u, price]);
          made.push([priced, model]); log(model + ' is priced at $' + price + ' a million tokens under @' + priced);
        });
      }
    }
  }
  return made;
}

async function arrange(pool, { domain, creator, lists = ARRANGE, log = () => {} }) {
  const made = [];
  for (const [list, was, now, by] of lists) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const idOf = async h => { const [u] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [h]); return u ? Number(u.id) : 0; };      // by the handle it was born with, else the one it has
      const [g] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [list]);
      const rows = g ? await run(`SELECT l.id, l.num, u.id AS uid, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_out
        WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [g.id, INCLUDE]) : [];
      const wasIds = []; for (const h of was) wasIds.push(await idOf(h));
      if (!g || rows.map(r => Number(r.uid)).join() !== wasIds.join()) { await client.query('ROLLBACK'); continue; }
      const author = by ? (await idOf(by)) || creator : creator;                       // whoever asked for the order writes it
      for (const [i, h] of now.entries()) {
        const uid = await idOf(h), have = rows.find(r => Number(r.uid) === uid);
        if (have && Number(have.num) === i + 1) continue;
        if (!uid) { log('@' + h + ' was not placed under @' + list + ': no such user'); continue; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_voids => $7)`, [domain, author, INCLUDE, g.id, uid, i + 1, have ? have.id : null]);
      }
      await client.query('COMMIT');
      made.push(list); log('@' + list + ' now lists ' + now.map(h => '@' + h).join(', ') + ', in that order');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// Entries that join a list after everything it holds, in the order given (Shervin, 22 December 2026, 1:07 am: "nothing
// should be hard-coded in the code"): six entries of the dropdowns were added by the code after the ledger's own. A list may
// end in entries with no number, which stand last, so an entry with a number would stand before them: those are given the
// numbers they stand at first, and the new ones the numbers after. Once: an entry the ledger ever held in that list is not
// put there again. [the list, by its id or the handle it was born with; its new entries, by theirs; who asked]
const JOIN = [[11047, ['ReportPost', 'MassEditor'], 'Shervin'], [14955, ['ReportPost'], 'Shervin'], [28787, ['ReportPost'], 'Shervin'],
  [12887, ['Subscribe', 'Mute', 'Block', 'ReportUser', 'SortFollowers', 'MassEditor'], 'Shervin'], [14956, ['ReportUser'], 'Shervin']];
// (the four that are types of link are older than this code: found by their ids)
const JOIN_ID = { ReportPost: 3464734, ReportUser: 3464720, Subscribe: 32486, Mute: 42580, Block: 3484679 };
async function join(pool, { domain, creator, lists = JOIN, ids = JOIN_ID, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [], { idsOf } = require('./born');
  const born = await idsOf(q, lists.flatMap(([g, hs, by]) => [g, ...hs, by]).filter(x => typeof x === 'string' && !ids[x])), idOf = x => typeof x === 'number' ? x : ids[x] || born[String(x).toLowerCase()] || 0;
  const EVER = `SELECT DISTINCT user_out FROM mench.chains WHERE type = $1 AND user_in = $2 AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`;
  for (const [g, handles, by] of lists) {
    const list = idOf(g), want = handles.map(h => [h, idOf(h)]).filter(([h, id]) => { if (!id) log('@' + h + ' did not join @' + g + ': no such user'); return id; });
    if (!list || !want.length || !(await q(`SELECT 1 FROM mench.users WHERE id = $1`, [list])).length) continue;
    const ever = new Set((await q(EVER, [INCLUDE, list, want.map(x => x[1])])).map(r => Number(r.user_out)));
    if (want.every(x => ever.has(x[1]))) continue;            // the usual start
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const held = new Set((await run(EVER, [INCLUDE, list, want.map(x => x[1])])).map(r => Number(r.user_out))), author = idOf(by) || creator;
      const rows = await run(`SELECT l.id, l.num, l.user_out, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [list, INCLUDE]);
      let at = rows.reduce((m, r) => Math.max(m, Number(r.num) || 0), 0), numbered = 0, joined = 0;
      for (const r of rows) if (!Number(r.num)) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [domain, author, INCLUDE, list, r.user_out, ++at, r.value || null, r.id]); numbered++; }
      for (const [, id] of want) if (!held.has(id)) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [domain, author, INCLUDE, list, id, ++at]); joined++; }
      await client.query('COMMIT');
      made.push([list, joined]); log(joined + ' entries joined the list of user ' + list + ' after what it held, ' + numbered + ' of which were given the number they stood at' + (idOf(by) ? ', as @' + by : ''));
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// Users the platform no longer has a use for, removed from the ledger once, as a removal always is: every link above and
// under the user is voided, then the user itself. Each is written as the model that removed it, at the request named.
// [the handle it was born with, the model's handle]
const RETIRE = [
  // Shervin, 7 December 2026: every handle on Mench can be changed, so nothing is listed as locked any more
  ['HandleLocked', 'ClaudeOpus55'],
  // Shervin, 9 December 2026: writing several posts at once as a thread overlapped with referencing posts by hashtag, which
  // is how posts are joined. The button is gone from the writing window and its user leaves the ledger, as he asked.
  ['AddToThread', 'Shervin'],
  // Shervin, 10 December 2026: "delete the chain hash as well since we don't need to prove anything to anyone". A chain no
  // longer carries a hash or the one before it, so the two fields that named them leave the list of what a chain holds
  ['chainhash', 'Shervin'], ['chainprevious', 'Shervin'],
  // Shervin, 13 December 2026, 2:30 pm: "Remove these apps entirely to clean up the App Store further." Duplicate Posts, Icon
  // Search, Tree Lister and List (the sheet at a second address) leave the ledger, and their pages left the code with them.
  ['ideaduplicates', 'Shervin'], ['iconsearch', 'Shervin'], ['treelister', 'Shervin'], ['list', 'Shervin'],
  // Shervin, 13 December 2026, 10:59 pm: every channel counts until it is unticked, so the type that ticked one (written at
  // 10:57 pm) goes, with every link written as that type; @ChannelDeactivated is the unticking
  ['ChannelActivated', 'Shervin'],
  // Shervin, 15 December 2026, 11:27 am: "there's a passkey option that does not really work. Entirely remove the passkey,
  // so we only have login with email and phone." The sign-in button, the profile's Passkeys entry and the type that kept
  // each member's passkey leave the ledger, with every passkey a member kept (the links written as that type)
  ['PasskeySignIn', 'Shervin'], ['Passkeys', 'Shervin'], ['Passkey', 'Shervin'],
  // Shervin, 16 December 2026, 1:30 pm, ticking "6. App Store round two: remove Relaunch and Name Search" (first suggested
  // to him on 13 December). Relaunch was the briefing at /relaunch and /relaunch.md for whoever joins the work: About
  // (/about, /about.md, /llms.txt) and AGENTS.md say all of it since 15 December. Its page, its address and its file
  // (apps/5701822.js) left with it. Name Search (5 December) answered whether a name is free as a handle and as a
  // hashtag, on a page of its own: New Post and the window that makes or changes a user say so as a name is typed, and
  // go on asking the same address (/api/names), so the page, its part (apps/3895627.page.js) and its user leave.
  ['Relaunch', 'Shervin'], ['NameSearch', 'Shervin'],
  // Shervin, 22 December 2026, 1:22 pm: "Remove the old Genie dashboard". It ran beside Mench as a service of its own (the folder
  // genie/), suspended since 8 December, and app.talktogenie.ai is Mench itself. Pass, which signed its readers in, and the list
  // of hosts a pass was made out to served nothing else, and nobody ever went through it: an agent or an app signs in with OAuth.
  ['pass', 'Shervin'], ['PassHosts', 'Shervin']
];
const VOID = 44395;
async function retire(pool, { domain, creator, gone = RETIRE, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [handle, model] of gone) {
    const find = run => run(`SELECT u.id, u.version, u.handle FROM mench.users u WHERE ${IS('u', 'lower($1)')} ORDER BY u.id LIMIT 1`, [handle]);
    const [pre] = await find(q); if (!pre) continue;                                    // the usual start: it is gone already
    // the links written as its type, looked for before the ledger's writer is held, through the chains: links have no index by type
    const typed = (await q(`SELECT l.id FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1`, [pre.id])).map(x => Number(x.id));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await find(run);
      if (u) {
        const [by] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [model]), author = by ? Number(by.id) : creator;
        // the links it stands in, and the links written as its type (13 December 2026: a type that goes takes its links with it)
        const links = [...new Set((await run(`SELECT id FROM mench.links WHERE user_in = $1 OR user_out = $1 UNION SELECT id FROM mench.links WHERE id = ANY($2::bigint[])`, [u.id, u.id === pre.id ? typed : []])).map(x => Number(x.id)))].sort((a, b) => a - b);
        for (const id of [...links, u.version]) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, author, VOID, id]);
        made.push([u.handle, links.length]); log('removed @' + u.handle + ' (user ' + u.id + ') and its ' + links.length + ' links, as @' + model);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// The same for many at once that nothing but their list holds: the texts the site no longer says (words.js, GONE). One look
// for all of them, and one that is linked to anything else than the lists named (`under`) is left as it is, and said.
async function retireTexts(pool, { domain, creator, handles, under, by = 'Shervin', log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, low = handles.map(h => String(h).toLowerCase());
  const FIND = `SELECT u.id, u.version, u.handle FROM mench.users u WHERE ${IS('u', '$1', true)} ORDER BY u.id`;
  if (!low.length || !under.length || !(await q(FIND, [low])).length) return [];              // the usual start
  const client = await pool.connect(), made = [], run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    const [who] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]), author = who ? Number(who.id) : creator;
    for (const u of await run(FIND, [low])) {
      const links = await run(`SELECT id, user_in, user_out, type, post_in, post_out FROM mench.links WHERE user_in = $1 OR user_out = $1 ORDER BY id`, [u.id]);
      const other = links.filter(l => !(Number(l.user_out) === Number(u.id) && Number(l.type) === INCLUDE && l.post_in === null && l.post_out === null && under.includes(Number(l.user_in))));
      if (other.length) { log('@' + u.handle + ' is said no more, and stays: something else is linked to it'); continue; }
      for (const id of [...links.map(l => l.id), u.version]) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, author, VOID, id]);
      made.push(u.handle);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (made.length) log(made.length + ' texts the site no longer says left the ledger, as @' + by + ': ' + made.map(h => '@' + h).join(', '));
  return made;
}

// One superpower (Shervin, 13 December 2026): "it's too early to distribute the powers in different roles ... only keep
// the superpower of ideation and remove any other superpowers ... merge everything into one superpower: ideation.
// Whoever follows that is admin." A superpower that is folded into another leaves the ledger: what was placed under it
// (apps, and the earlier platform's features) is placed under the one that stays, where it is not there already, and
// then every link of the one that goes is taken back, and the user itself. People are not carried over: a member who
// held only the one that goes holds none afterwards, since being placed under the one that stays makes an administrator.
// A person is a user who keeps an email address or a phone number on the ledger. Done once: found by the handles they
// were born with, and nothing is written when the one that goes is gone. [goes, stays, who asked]
const FOLD = [['SuperpowerOfModeration', 'SuperpowerOfIdeation', 'Shervin'], ['SuperpowerOfAdministration', 'SuperpowerOfIdeation', 'Shervin']];
const CONTACT = [3288, 4783];                             // @EmailAddress, @Phone
async function fold(pool, { domain, creator, folds = FOLD, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  const find = (run, handle) => run(`SELECT u.id, u.version, u.handle FROM mench.users u WHERE ${IS('u', 'lower($1)')} ORDER BY u.id LIMIT 1`, [handle]);
  for (const [goes, stays, model] of folds) {
    if (!(await find(q, goes)).length) continue;                                         // the usual start: it is gone already
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [from] = await find(run, goes), [into] = await find(run, stays);
      if (from && !into) log('@' + from.handle + ' was not folded: @' + stays + ' is not on this ledger');
      // a post that names it (a report limited to it) would be opened to everyone by taking the link back: left for a person
      const named = from && into ? Number((await run(`SELECT count(*) AS n FROM mench.links WHERE (user_in = $1 OR user_out = $1) AND (post_in IS NOT NULL OR post_out IS NOT NULL)`, [from.id]))[0].n) : 0;
      if (named) log('@' + from.handle + ' was not folded: ' + named + ' links between it and a post would be taken back with it');
      if (from && into && !named) {
        const [by] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [model]), author = by ? Number(by.id) : creator;
        const under = await run(`SELECT l.user_out AS id, u.handle, min(l.num) AS num,
            EXISTS (SELECT 1 FROM mench.links c WHERE c.user_in = ANY($3::bigint[]) AND c.user_out = l.user_out AND c.post_in IS NULL AND c.post_out IS NULL) AS person,
            EXISTS (SELECT 1 FROM mench.links h WHERE h.user_in = $4 AND h.user_out = l.user_out AND h.type = $2 AND h.post_in IS NULL AND h.post_out IS NULL) AS there
          FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.user_out <> $4 GROUP BY l.user_out, u.handle ORDER BY min(l.id)`, [from.id, INCLUDE, CONTACT, into.id]);
        const moved = under.filter(x => !x.person && !x.there), people = under.filter(x => x.person);
        for (const x of moved) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [domain, author, INCLUDE, into.id, x.id, x.num]);
        const links = (await run(`SELECT id FROM mench.links WHERE user_in = $1 OR user_out = $1 ORDER BY id`, [from.id])).map(x => x.id);
        for (const id of [...links, from.version]) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, author, VOID, id]);
        made.push({ goes: from.handle, stays: into.handle, moved: moved.map(x => x.handle), people: people.map(x => x.handle), links: links.length });
        log('@' + from.handle + ' (user ' + from.id + ') is folded into @' + into.handle + ', as @' + model + ': ' + moved.length + ' placed under it (' + moved.map(x => '@' + x.handle).join(' ') + '), ' + (under.length - moved.length - people.length) + ' there already, '
          + people.length + ' people not carried over (' + people.map(x => '@' + x.handle).join(' ') + '), its ' + links.length + ' links and the user removed');
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// Users taken off a list: the link that lists each is voided, written as the one who asked for it. Only a link that is
// there is voided, so this is done once. Retired by Shervin on 7 December: the old platform's apps that this server
// does in its own way (it reads the ledger itself, and memoizes only until the ledger moves). Lists, users and the one
// who asked are found by the handles they were born with.
// Shervin, 7 December, later: the old platform's apps that this server does without, or does as part of a page of its own
// (a post's page, the walk through a tree, a profile's lists, one chain on History, the page frame).
const UNLIST = [['apps', ['memory', 'CacheAppSeconds', 'CronJobs', 'SyncPosts', 'SyncUsers', 'SyncSearchIndex', 'Weights', 'phpinfo', 'ServerTime', 'MultiApply', 'SyncGephi', 'CleanupDeletedIdeas', 'GraphCleanup'], 'Shervin'],
  ['apps', ['NextNext', 'Ideation', 'InteractionMetadataView', 'PageNotFound', 'Playing', 'step', 'websiteheader', 'websitefooter', 'websitecss', 'websitejs'], 'Shervin'],
  // the waiting apps Shervin did not choose to build (7 December, night)
  ['apps', ['MatchPattern', 'CleanupPattern', 'GuestLogin', 'EventReminder', 'SnoozingSubscriber', 'SourceRandomAvatars', 'SyncAddFollower'], 'Shervin'],
  // and these, which Messages and the AI apps replace (Shervin, 7 December). Login As was among them, as a risk, until
  // he asked for it again on 13 December: it is listed under @apps once more (PLACE), and no longer taken off here.
  ['apps', ['Messenger', 'Sora', 'Prompt'], 'Shervin'],
  // The App Store cleanup (Shervin, 12 December, 4:25 and 4:43 pm): the 18 apps he ticked on the checklist. These sixteen
  // are taken off @apps: nine that were never built, Communities, the list of notification states (the list stays: it was
  // never an app), and five reports whose pages are removed with them. Logout and All AI Agents are hidden instead
  // (PLACE): signing out is still logged as a view of its app, and what the agents write in the background still names theirs.
  ['apps', ['slide', 'TimeLimit', 'ResetDiscoveries', 'Contacts', 'SourceSearchReplace', 'Reports', 'Communities', 'EmailImporter', 'ReceivedSMS', 'PaypalWebhook', 'NotificationLevel',
    'MonthlyTokens', 'FlattenTree', 'DiscoveryTreeInfo', 'IdeaOrphaned', 'SourceOrphaned'], 'Shervin'],
  ['FeaturedApps', ['AllAIAgents'], 'Shervin'],      // hidden, so no longer featured on the shelf
  // New User for every member (Shervin, 18 December 2026, 2:29 am; see PLACE): its placement under the superpower is taken
  // back once. A placement written after he asked stands: the ledger's later word.
  ['SuperpowerOfIdeation', ['NewSource'], 'Shervin', '2026-12-18T09:29:00Z']];
// [list, handles, who asked, before]: with `before`, only a placement written before that time is taken off, so it is
// done once, and the list may hold the user again afterwards.
async function unlist(pool, { domain, creator, lists = UNLIST, log = () => {} }) {
  const made = [];
  for (const [list, handles, by, before] of lists) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [who] = by ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]) : [];
      const rows = await run(`SELECT l.id, u.handle FROM mench.links l JOIN mench.users g ON g.id = l.user_in JOIN mench.users u ON u.id = l.user_out
        WHERE ${IS('g', 'lower($1)')} AND ${IS('u', '$2', true)} AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL
          AND ($4::timestamptz IS NULL OR EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id AND c.time < $4::timestamptz)) ORDER BY l.id`, [list, handles.map(h => h.toLowerCase()), INCLUDE, before || null]);
      for (const r of rows) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, who ? Number(who.id) : creator, VOID, r.id]);
      await client.query('COMMIT');
      if (rows.length) { made.push(...rows.map(r => r.handle)); log(rows.map(r => '@' + r.handle).join(', ') + ' taken off @' + list + (who ? ', as @' + by : '')); }
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A user that moved from one list to another (harness.js, 13 December 2026: the AI commands leave @AIApps for @AICommands):
// [from, to, handles, by], the lists and the users by the handles they were born with. A user's placement under `from` is
// voided where it is older than the first time the user was ever placed under `to`: so the move is made once. A user
// placed under `from` again afterwards, by hand, stays in both lists whatever is done to either since: the ledger's later
// word stands. A user never placed under `to` is not touched. Nothing is locked when nothing is to move.
const MOVED = `SELECT a.id, u.handle FROM mench.links a JOIN mench.users u ON u.id = a.user_out
  WHERE a.user_in = $1 AND a.user_out = ANY($3::bigint[]) AND a.type = $4 AND a.post_in IS NULL AND a.post_out IS NULL
    AND a.id < (SELECT min(c.id) FROM mench.chains c WHERE c.type = $4 AND c.user_in = $2 AND c.user_out = a.user_out AND c.post_in IS NULL AND c.post_out IS NULL)
  ORDER BY a.id`;
// The moves the registry makes itself at a start (server.js, after place): Login As asked for a user before it opened
// on the earlier platform (@RequiredSourceInput, named Inputs User Only today); its page asks for nothing now.
const MOVE = [['RequiredSourceInput', 'InputsNothing', ['LoginAs'], 'Shervin']];
async function move(pool, { domain, creator, moves = [], log = () => {} }) {
  const { idsOf } = require('./born');
  const q = async (sql, args) => (await pool.query(sql, args)).rows, low = h => String(h).toLowerCase(), made = [];
  for (const [from, to, handles, by] of moves) {
    const ids = await idsOf(q, [from, to, ...handles]), users = handles.map(h => ids[low(h)]).filter(Boolean);
    if (!ids[low(from)] || !ids[low(to)] || !users.length) continue;
    const args = [ids[low(from)], ids[low(to)], users, INCLUDE];
    if (!(await q(MOVED, args)).length) continue;            // the usual start
    const client = await pool.connect(), run = async (sql, a) => (await client.query(sql, a)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [who] = by ? await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]) : [];
      const rows = await run(MOVED, args);
      for (const r of rows) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [domain, who ? Number(who.id) : creator, VOID, r.id]);
      await client.query('COMMIT');
      if (rows.length) { made.push(...rows.map(r => r.handle)); log(rows.map(r => '@' + r.handle).join(', ') + ' moved from @' + from + ' to @' + to + (who ? ', as @' + by : '')); }
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// The users of a whole model at once (apps/3900164.pmsmodel.js: every profile, field and option a PMS import writes into): { users:
// [{ handle, name, cover, bio, under: [[parent, place]] }], place: [[parent, child, place, the link's value]] }, a parent or child being a
// handle as it was born, or an id. Each is written once, as `by`: a handle the ledger ever held is not written again, and
// a placement the ledger ever held, even one unlinked since, is not made again. Everything is looked up before the
// ledger's writer is locked, and nothing is locked when nothing is missing.
async function model(pool, { domain, creator, by = 'Shervin', spec, log = () => {} }) {
  const { idsOf } = require('./born');
  const q = async (sql, args) => (await pool.query(sql, args)).rows, low = h => String(h).toLowerCase();
  const handles = [...new Set(spec.users.map(u => low(u.handle)))];
  const heldNow = async run => new Set((await run(HELD, [handles])).map(r => r.handle));
  const fresh = (await heldNow(q)), missing = spec.users.filter(u => !fresh.has(low(u.handle)));
  const names = new Set();
  for (const u of spec.users) for (const [p] of u.under || []) if (typeof p === 'string') names.add(p);
  for (const [p, c] of spec.place || []) { if (typeof p === 'string') names.add(p); if (typeof c === 'string') names.add(c); }
  for (const u of spec.users) names.add(u.handle);
  const known = await idsOf(q, [...names]), idOf = r => typeof r === 'number' ? r : known[low(r)] || null;
  const EVER = `SELECT DISTINCT user_in || ':' || user_out AS k FROM mench.chains WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`;
  const everOf = async (run, pairs) => pairs.length ? new Set((await run(EVER, [INCLUDE, [...new Set(pairs.map(x => x[0]))], [...new Set(pairs.map(x => x[1]))]])).map(r => r.k)) : new Set();
  const placed = (spec.place || []).map(([p, c, num, value]) => [idOf(p), idOf(c), num, p, c, value]);
  const there = await everOf(q, placed.filter(x => x[0] && x[1]));
  const waiting = placed.filter(x => !(x[0] && x[1] && there.has(x[0] + ':' + x[1])));
  if (!missing.length && !waiting.some(x => x[0] && x[1])) return { users: 0, links: 0 };      // the usual start
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  let users = 0, links = 0;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    const have = await heldNow(run), [who] = await run(`SELECT id FROM mench.users u WHERE ${NAMED}`, [by]), author = who ? Number(who.id) : creator;
    if (!who) log('the model is written by the site: @' + by + ' was not found');
    const link = async (parent, child, num, value) => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [domain, author, INCLUDE, parent, child, num ?? null, value ?? null]); links++; };
    const later = [];                                        // a parent that is itself written further down the list
    for (const u of spec.users) {
      if (have.has(low(u.handle))) continue;
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [domain, author, USER, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
      known[low(u.handle)] = Number(id); have.add(low(u.handle)); users++;
      for (const [p, num] of u.under || []) { if (idOf(p)) await link(idOf(p), Number(id), num); else later.push([p, Number(id), num, u.handle]); }
    }
    for (const [p, child, num, handle] of later) { if (idOf(p)) await link(idOf(p), child, num); else log('@' + handle + ' was not placed under ' + (typeof p === 'number' ? 'user ' + p : '@' + p) + ': no such user'); }
    const pairs = placed.map(x => [idOf(x[3]), idOf(x[4]), x[2], x[3], x[4], x[5]]), ever = await everOf(run, pairs.filter(x => x[0] && x[1]));
    for (const [p, c, num, pn, cn, value] of pairs) {
      if (!p || !c) { log((typeof cn === 'number' ? 'user ' + cn : '@' + cn) + ' was not placed under ' + (typeof pn === 'number' ? 'user ' + pn : '@' + pn) + ': ' + (!p ? 'no such list' : 'no such user')); continue; }
      if (ever.has(p + ':' + c)) continue;
      await link(p, c, num, value); ever.add(p + ':' + c);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return { users, links };
}

// A write of the start that met a database that was away (restarting, being moved to another plan) waits for it and is tried
// again, instead of being left unwritten until the next deploy (12 December: a restart of the database two minutes after a
// deploy left Drive, the harness and the left menu unwritten). Each of these writes only what the ledger lacks, so a second
// try writes nothing twice.
const AWAY_CODES = ['57P01', '57P02', '57P03', '08000', '08001', '08003', '08006', 'ECONNREFUSED', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT'];
const away = e => !!e && (AWAY_CODES.includes(e.code) || /shutting down|starting up|in recovery mode|terminating connection|Connection terminated|connection timeout|ECONNREFUSED|ECONNRESET/i.test(String(e.message || '')));
const patient = (fn, { tries = 40, wait = Number(process.env.REGISTRY_WAIT_MS) || 15000 } = {}) => async (pool, opts = {}) => {
  for (let n = 1; ; n++) {
    try { return await fn(pool, opts); }
    catch (e) {
      if (!away(e) || n >= tries) throw e;
      if (n === 1 && typeof opts.log === 'function') opts.log('the database is away, so this waits for it and is tried again');
      await new Promise(r => setTimeout(r, wait));
    }
  }
};
[seed, rename, reword, revalue, describe, retire, model, move] = [seed, rename, reword, revalue, describe, retire, model, move].map(f => patient(f));

// Two entries of the dropdowns had a name in the code alone until 22 December 2026 (Shervin, 1:07 am: "make sure every object or
// entity is represented as a user on the chain"): the window that puts a source's followers in order, and picking many at once.
WANT.push({ handle: 'SortFollowers', name: 'Sort followers', cover: 'far fa-list-ul', by: 'Shervin', bio: 'Put the followers of a source in order, by dragging them or all at once. A menu, a list and a set of tabs stand in the order of their followers.', under: ['Interface'] },
  { handle: 'MassEditor', name: 'Mass editor', cover: 'far fa-check', by: 'Shervin', bio: 'Pick many sources or notes of a page and do one thing to all of them at once.', under: ['Interface'] });

// The window a note is written in is New Note (Shervin, 18 December 2026, 5:20 am: "the new post model, which should now be
// named 'new note'"). Its name only, and only while it still reads New Post.
// Teams under teams (Shervin, 18 December 2026, 5:39 am; apps/3900164.js): the type of the link that puts one team under another.
WANT.push({ handle: 'SubTeam', name: 'Subteam', cover: 'far fa-sitemap', by: 'Shervin',
  bio: 'A team under another team: a link from the team above to the team under it. The newest stands. Teams go five levels deep at most, and a team under another is still a team, with members of its own.',
  under: ['Follows'] });
RENAME.push(['NewIdea', 'New Post', 'New Note', 'Shervin'], ['NewPost', 'New Post', 'New Note', 'Shervin']);      // (found by the handle it wears: NewPost on mench.com, NewIdea where it was never changed)
// Projects are Teams (Shervin, 18 December 2026, 5:15 am: "go ahead and deploy Teams consistently"): one word for a
// project, a workspace and a task group. Each name is changed only while it still reads as this registry wrote it.
RENAME.push(['Projects', 'Projects', 'Teams', 'Shervin'], ['Workspaces', 'Projects', 'Teams', 'Shervin'], ['ProjectTeamUser', 'Project Team User', 'Team Member', 'Shervin'],
  ['ProjectCurrency', 'Project Currency', 'Team Currency', 'Shervin'], ['ProjectLanguage', 'Project Language', 'Team Language', 'Shervin'], ['ProjectContext', 'Project Context', 'Team Context', 'Shervin'],
  ['ChannelTaskProjects', 'Channel Task Projects', 'Channel Task Teams', 'Shervin'], ['Workspace', 'Task Group', 'Team', 'Shervin'], ['IconBuilding', 'Workspace', 'Team', 'Shervin']);
REHANDLE.push(['Projects', 'Teams', 'Shervin'], ['ProjectTeamUser', 'TeamMember', 'Shervin'], ['ProjectCurrency', 'TeamCurrency', 'Shervin'], ['ProjectLanguage', 'TeamLanguage', 'Shervin'],
  ['ProjectContext', 'TeamContext', 'Shervin'], ['ChannelTaskProjects', 'ChannelTaskTeams', 'Shervin']);
REWORD.push(['Workspaces', 'The projects you belong to: a company, a team or a client, and your personal one. A shared project has members, and the connections that belong to it are read by all of them. Make a new one, ask to join one, and choose the projects each of your connections belongs to, when you connect it or here. Every site with a domain is a project, and what an administrator shares with the home site\'s project is used by the whole platform.', 'The teams you belong to: a company, a crew or a client, and your personal one. A team has members, and the connections that belong to it are read by all of them. A team can belong to another team, and you can belong to as many as you like. Make a new one, ask to join one, and choose the teams each of your connections belongs to, when you connect it or here. Tasks belong to a team too. Every site with a domain is a team, and what an administrator shares with the home site\'s team is used by the whole platform.']);
module.exports = { FOLD, fold, away, patient, REHANDLE, rehandle, KINDED, ICONS, ICON_HANDLE, iconHandle, LINK, link, RETIRE, retire, WANT, PLACE, RENAME, VERSIONS, MEDIA, ARRANGE, UNLIST, MOVE, DESCRIBE, PMS_LIST, PMS_KINDS, PMS_FIELDS, PMS_ASKS, pmsAsks, seed, place, rename, review, describe, REWORD, reword, revalue, order, arrange, unlist, move, model, JOIN, join, retireTexts };
