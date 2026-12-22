// The harness (Shervin, 10 December 2026): what makes Mench a place to run any AI well, kept wholly in the Mench protocol.
// "Follow the Mench protocol strictly by only adding users and posts to the Mench chain and linking between these users
// and posts... make sure that everything is translated to dynamic profiles and properly kept on-chain."
//
// So nothing here is a table or a setting of the server. Everything below is a user on the ledger, written once as
// @Shervin (registry.model), found again by the handle it was born with, and his to rename, reorder or take away:
//
//   @Auto                   a user under @AIApps. A post that references it is answered by one model, chosen by fixed
//                           rules among the AI apps its writer connected (apps/5705432.js). Choosing spends no tokens
//   @AIHarness              a profile, as every dynamic profile is (profiles.js): what a member is asked about how their
//                           AI apps work for them. Its fields, each answered in the editor that draws every profile:
//     @AIRouting            one choice: @RouteBalanced, @RouteLowestCost, @RouteBestQuality. The member is placed under one
//     @AIFallback           one choice: @FallbackOn, @FallbackOff. Whether another connected app answers when one cannot
//     @AIBudgetDaily        a number: US dollars their answers may cost in any 24 hours. The value of their link under it
//     @AIBudgetMonthly      a number: US dollars their answers may cost in any 30 days
//     @AIBudgetSpent        one choice: @BudgetStop, @BudgetCheapest. What happens once a budget is spent
//
//   @OpenRouter             a user under @AIApps: the models of every maker through one key (ai.js)
//   @AIAppProfile           a profile every AI app takes (the users under @AIApps), drawn in an app's editor for an
//                           administrator. Its fields:
//     @AIEndpoint           a link: the address the app is spoken to at, as OpenAI's Chat Completions are. Any service
//                           that speaks them becomes an AI app by adding a user under @AIApps and typing this
//     @AIEndpointOwn        a flag: each member gives the address of a service of their own when they connect
//   @OpenAICompatible       a user under @AIApps, placed under @AIEndpointOwn
//   @CachedInputTokens, @CacheWriteTokens     counts under @AIUsage: the part of an answer's input its maker read from
//                           its cache, and the part it wrote to it. An answer says them beside its other counts
//   @CachedInputPrice, @CacheWritePrice       price lists under @USDollars, as @InputPrice is: the value of the link
//                           that lists a version is its price for a million of those tokens
//   @Batch                  a user under @AIApps. Referenced beside an AI app in a post that can wait, the answer comes
//                           through the maker's batch service, for less. The apps that can are the users placed under
//                           @Batch, each with the share of its list price a batch costs as the value of that link
//   @BatchRun               a hidden type of link, a view: the member at the post, while its batch is at the maker.
//                           Its number is the AI app, its value the model and the maker's id for the batch. It is voided
//                           the moment the batch comes back and is answered
//   @AIContext              a list: what an AI is told beyond the post it answers (brief.js). Under it, four users that a
//                           post mentions to become that kind of thing:
//     @AIInstructions       told to every AI that answers its writer (or a workspace's posts, or a site's)
//     @AISkills             a skill: a name, when to use it, how. Told whole when it fits the post
//     @AIMemory             something its writer asked AIs to remember. Told when it bears on the post
//     @AIKnowledge          a document; every post its tree leads to is a part. The parts that bear on a post are told
//   @AnswerSeconds, @ActionRounds   counts under @AIUsage: how long an answer took to come, and how many rounds it
//                           acted through a connection. An answer says them beside its other counts
//   @FailedAnswer           a hidden type of link, a view: the member at the post an AI app was asked and did not answer.
//                           Its number is the app, its value the model and the kind of trouble. Never the service's words
//   @BestAnswer             a type of link, a view: the member at the answer they picked as the best of those their post
//                           was given. One for each question
//   @RouteMyPicks           a fourth choice of @AIRouting: the model picked as best most often answers
//
// What the code decides for a member is said where it happened: the answer's lead references @Auto, @AIFallback or a
// budget with the reason after it, as it references @InputTokens with a count. A mention with a value, like any other.
//
// Guardrails (guard.js; 10 December). A second profile, @AIGuardrails, for every member:
//   @AIMask                 a field, a choice of several: @MaskKeys, @MaskCards, @MaskEmails, @MaskPhones. What is
//                           replaced by a stand-in before a model sees it, and put back in what comes back
//   @AIMaskWords            a field, text: words of the member's own, masked the same way
//   @AINeverSend            a field, text: a post that holds one of these words is sent to no AI
//   @AINeverAnswer          a field, text: an answer that holds one is held back
// and two more fields of @AIHarness:
//   @AIBudgetAnswer         a decimal: the most one answer may be taken to cost, in US dollars
//   @AILoopEvery            a decimal: the least minutes between two runs of one of the member's loops
// Each is a fixed test. The answer says what a mask did; a post that was stopped has a link of the hidden type
// @FailedAnswer whose value names the field that stopped it.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('./skills').reads({ KeepTheAnswerShort: {}, GiveTheAnswerRoom: {} });      // what a model is told, as the ledger has it

const DECIMAL = 4319, TEXT = 4255, MULTI = 33332, SINGLE = 33331, PROFILES = 42145, FORM = 42179;      // @Decimal, @SingleChoiceSources, @DynamicProfiles, @DynamicInputField (profiles.js)
const URL_TYPE = 4256, FLAG = 43940, DYNAMIC_USERS = 42178, AI_APPS = 3467924;      // the data types of a link and of a flag; the users whose members take a profile; @AIApps
// the members a profile of the harness is for: the lists a member is placed under (@ActiveUsers, @EmailOnlyNoSMS and the three snoozes), as @LoginCommunication is
const MEMBERS = [4430, 28909, 28906, 28907, 28908];

const AUTO = { handle: 'Auto', name: 'Auto', cover: 'far fa-route',
  bio: 'Reference it in a post and one model answers: the one fixed rules choose among the AI apps you have connected, by what the post needs, what each model costs and scores, and your budget. Choosing spends no tokens, and the answer says which model was chosen and why. Set how it chooses under AI Harness in your profile.' };
const PROFILE = { handle: 'AIHarness', name: 'AI Harness', cover: 'far fa-sliders',
  bio: 'How your AI apps work for you: which model @Auto chooses, what your answers may cost, and what happens when an app cannot answer. Every choice made for you is written on the answer it was made for.' };
// [handle, name, cover, what it is, [[option handle, name, cover, what it is], ...]]
const CHOICES = [
  ['AIRouting', 'AI Routing', 'far fa-route', 'Which model @Auto chooses for a post that references it, among the AI apps you have connected.', [
    ['RouteBalanced', 'Balanced', 'far fa-scale-balanced', 'The lowest cost model that scores near the best your keys offer: at least 60% of the best score for a light post, 85% for a standard one, 97% for a heavy one. Chosen where nothing is.'],
    ['RouteLowestCost', 'Lowest Cost', 'far fa-piggy-bank', 'Always the lowest cost model that can do what the post needs.'],
    ['RouteBestQuality', 'Best Quality', 'far fa-trophy', 'Always the best scored model your keys offer, the cheaper of equals.'],
    ['RouteMyPicks', 'My Picks', 'far fa-award', 'The model whose answers you picked as the best most often: among your picks on posts of the same kind (the first word of their hashtag) where there are any, else among all of them. Until you have picked one, Balanced chooses.']]],
  ['AIFallback', 'AI Fallback', 'far fa-arrows-turn-right', 'What happens when the AI app a post asks cannot answer: it is out of credit, refuses the key, takes no more requests or cannot be reached.', [
    ['FallbackOn', 'Try My Other AI Apps', 'far fa-shuffle', 'The next model @Auto would choose among your other connections answers instead, and the answer says what it stands in for. Chosen where nothing is.'],
    ['FallbackOff', 'Do Not Fall Back', 'far fa-ban', 'Nothing answers until the app that was asked can.']]],
  ['AIBudgetSpent', 'When an AI Budget Is Spent', 'far fa-hand', 'What happens once your answers have cost as much as a budget allows.', [
    ['BudgetStop', 'Stop Asking', 'far fa-circle-stop', 'Nothing more is asked until the stretch of time moves on or the budget is raised. Chosen where nothing is.'],
    ['BudgetCheapest', 'Use the Lowest Cost Model', 'far fa-piggy-bank', 'Posts are still answered, by the lowest cost model your keys offer, and each answer says so. Pictures and video are not made.']]]];
// AI Response Delay (Shervin, 13 December 2026, 2:21 pm): "By default, it could be instant, or it could be 5 seconds, 10
// seconds, or 30 seconds. If we want to give it some delay from the time that we post to the time that the AI responds,
// we can define it in that setting." The first of the settings of AI Settings; a field of this profile like the others.
CHOICES.push(['AIResponseDelay', 'AI Response Delay', 'far fa-hourglass-half', 'How long your AI apps wait between a post and their answer to it.', [
  ['DelayInstant', 'Instant', 'far fa-bolt', 'An answer is asked for as soon as the post is published. Chosen where nothing is.'],
  ['Delay5Seconds', '5 Seconds', 'far fa-hourglass-start', 'An answer is asked for 5 seconds after the post is published.'],
  ['Delay10Seconds', '10 Seconds', 'far fa-hourglass-half', 'An answer is asked for 10 seconds after the post is published.'],
  ['Delay30Seconds', '30 Seconds', 'far fa-hourglass-end', 'An answer is asked for 30 seconds after the post is published.']]]);
// Spend alerts (Shervin, 13 December 2026, 2:35 pm, chosen for AI Settings; written 15 December): a choice of several,
// as @AIMask is. An email the moment an answer takes the member's spending past a share they chose of a budget.
const ALERTS = ['AISpendAlerts', 'AI Spend Alerts', 'far fa-bell', 'An email the moment your AI answers pass the share you choose of a budget: your budgets for 24 hours, 7 days and 30 days, and each limit you set on one AI app or one model. Each share passed is one email. Choose none and nothing is sent.', [
  ['AlertAtHalf', 'At 50%', 'far fa-battery-half', 'An email when your answers have cost half of a budget.'],
  ['AlertAt80', 'At 80%', 'far fa-battery-quarter', 'An email when your answers have cost four fifths of a budget.'],
  ['AlertAtSpent', 'When a Budget Is Spent', 'far fa-battery-empty', 'An email when your answers have cost all of a budget.']]];
// The limits on one AI app and on one model (Shervin, 13 December 2026, 2:35 pm: "per-model monthly limit, per-AI-app
// limit", written 15 December). A member may set one for any app or model, so neither is a field of the profile: each is a
// type of link from the member to the app or the model, the most its answers may cost in any 30 days its value, in US
// dollars at list price. A new one voids the one before; voided, there is no limit. Hidden, as a draft is.
const LIMITS = [
  { handle: 'AIAppBudget', name: 'AI Budget for One App', cover: 'far fa-robot', under: [['Follows'], ['HiddenTransaction']],
    bio: 'The most a member\'s answers by one AI app, whichever of its models answers, may cost in any 30 days, in US dollars at list price: a link from the member to the app, the amount its value. Set on AI Settings beside what the app has cost. Past it, the app is not asked and @Auto chooses among the others. Hidden: only they and administrators see it.' },
  { handle: 'AIModelBudget', name: 'AI Budget for One Model', cover: 'far fa-microchip', under: [['Follows'], ['HiddenTransaction']],
    bio: 'The most a member\'s answers by one model may cost in any 30 days, in US dollars at list price: a link from the member to the model, the amount its value. Set on AI Settings beside what the model has cost. Past it, the model is not asked and @Auto chooses among the others. Hidden: only they and administrators see it.' }];
// [handle, name, cover, what it is, what the empty box says]
const NUMBERS = [
  ['AIBudgetDaily', 'AI Budget for 24 Hours', 'far fa-hourglass-half', 'The most your AI answers may cost in any 24 hours, in US dollars at list price. Left empty, there is no limit.', 'US dollars, such as 2.50'],
  // Shervin, 13 December 2026, 2:35 pm, chosen for AI Settings: a weekly overall limit (written 15 December)
  ['AIBudgetWeekly', 'AI Budget for 7 Days', 'far fa-calendar-week', 'The most your AI answers may cost in any 7 days, in US dollars at list price. Left empty, there is no limit.', 'US dollars, such as 10'],
  ['AIBudgetMonthly', 'AI Budget for 30 Days', 'far fa-calendar-days', 'The most your AI answers may cost in any 30 days, in US dollars at list price. Left empty, there is no limit.', 'US dollars, such as 25'],
  ['AIBudgetAnswer', 'Max Cost per Answer', 'far fa-coins', 'The most one answer may be taken to cost before it is asked, in US dollars at list price, worked out from the size of the post. @Auto chooses among the models that stay under it; a model asked by name that would cost more is not asked, and you are told. Left empty, there is no limit. A model with no price on the ledger cannot be checked.', 'US dollars, such as 0.25'],
  ['AILoopEvery', 'Least Minutes Between Runs of a Loop', 'far fa-hourglass-start', 'The least time between two runs of any one of your loops, in minutes, whatever its schedule says. A loop asks your AI apps with your own keys each time it runs. Left empty, a loop runs as often as its schedule says.', 'Minutes, such as 60']];
// Any model, one key (10 December)
// The settings of AI Settings (Shervin, 13 December 2026, 2:35 pm, chosen from a list; greenlit 16 December; written 18
// December). Each is a field of this profile like the ones above, so AI Settings draws it by itself and a member answers
// it in the editor that draws every profile. Where nothing is chosen, each does what Mench did before it existed.
//   @AIAnswerLength       how long an answer is asked to be: what the model is told, and for Long the room it is given
//   @AIReasoningEffort    how hard a model that thinks is asked to think, where its maker lets that be chosen
//   @AIAnswerTimeout      how long a service is waited for (only ever less than before)
//   @AIRetry              the same model asked once more before @AIFallback applies
//   @AIFollowUps          whether a reply to a post an AI wrote asks that AI when it references none
//   @AIAskedBy            which of a member's own ways of posting ask their AI apps: the site, loops, keys and agents
//   @AIMaxModels          the most models one post is answered by
//   @AIQuietHours         hours in which only the member, signed in on the site, asks their AI apps
//   @AIActions            what an AI app may do through a connection a post names
//   @AIMedia              whether pictures and video are made
//   @AIPreferBatch        a loop's posts through the makers' batch services
// What an AI is told because of one (the length) is a skill on the ledger, as every instruction to a model is (skills.js).
CHOICES.push(
  ['AIAnswerLength', 'AI Answer Length', 'far fa-ruler-horizontal', 'How long your AI apps are asked to make their answers.', [
    ['AnswerLengthShort', 'Short Answer', 'far fa-compress', 'Each AI app is told to answer in a few sentences and to leave out what was not asked for.'],
    ['AnswerLengthStandard', 'Standard', 'far fa-equals', 'As long as the post calls for, within 6,000 tokens. Chosen where nothing is.'],
    ['AnswerLengthLong', 'Detailed Answer', 'far fa-expand', 'Each AI app is told it may answer at length, and is given room for 12,000 tokens in place of 6,000. A longer answer costs more.']]],
  ['AIReasoningEffort', 'AI Reasoning Effort', 'far fa-brain', 'How hard a model that thinks before it answers is asked to think, where its maker lets that be chosen: Claude, ChatGPT, Gemini and the services spoken to as ChatGPT is. A model that takes no such choice answers as it always does.', [
    ['EffortOfTheModel', 'Each Model\'s Own', 'far fa-circle-dot', 'Nothing is asked of the model: it thinks as much as its maker has it think. Chosen where nothing is.'],
    ['EffortLow', 'Low', 'far fa-gauge-simple', 'Less thinking: a faster answer at a lower cost.'],
    ['EffortMedium', 'Medium', 'far fa-gauge', 'A middle amount of thinking.'],
    ['EffortHigh', 'High', 'far fa-gauge-high', 'More thinking: a slower answer at a higher cost. The model is given room for 12,000 tokens in place of 6,000, since what it thinks is counted with what it writes.']]],
  ['AIAnswerTimeout', 'AI Answer Timeout', 'far fa-stopwatch', 'How long an AI app is waited for before it is taken as not answering. What happens then is what AI Fallback says. An answer given up on may still be charged by its maker, and Mench cannot count what it never received.', [
    ['TimeoutUsual', 'Up to 4 Minutes', 'far fa-hourglass', 'As long as each service is given: 3 to 4 minutes. Chosen where nothing is.'],
    ['Timeout2Minutes', '2 Minutes', 'far fa-hourglass-half', 'An AI app that has not answered after 2 minutes is taken as not answering.'],
    ['Timeout1Minute', '1 Minute', 'far fa-hourglass-start', 'An AI app that has not answered after 1 minute is taken as not answering.'],
    ['Timeout30Seconds', '30 Seconds', 'far fa-bolt', 'An AI app that has not answered after 30 seconds is taken as not answering. Too short for a model that thinks.']]],
  ['AIRetry', 'AI Retry', 'far fa-rotate-right', 'What happens first when an AI app cannot be reached, takes too long or takes no more requests just then.', [
    ['RetryOff', 'Do Not Ask Again', 'far fa-ban', 'What AI Fallback says happens at once. Chosen where nothing is.'],
    ['RetryOnce', 'Ask Once More', 'far fa-rotate-right', 'The same model is asked once more after 5 seconds, and only then does AI Fallback apply. Never after a key was refused, an account was out of credit, or something was read through a connection.']]],
  ['AIFollowUps', 'AI Follow-Up Answers', 'far fa-reply', 'Whether a reply you write to a post an AI wrote is answered by that AI when your reply references no AI app.', [
    ['FollowUpsOn', 'Answer My Replies', 'far fa-comments', 'The AI that wrote the post you reply to answers your reply. Chosen where nothing is.'],
    ['FollowUpsOff', 'Only When I Reference an AI App', 'far fa-at', 'A reply is answered only by the AI apps it references, as any post is.']]],
  ['AIAskedBy', 'What May Ask My AI', 'far fa-user-shield', 'Which of your own ways of posting may ask your AI apps. Other people never ask them: only the people of a workspace you share a key with do, on posts that name it.', [
    ['AskedByAll', 'My Posts, Loops, Keys and Agents', 'far fa-users-gear', 'A post of yours asks the AI apps it references however it was written, and so does each run of a loop. Chosen where nothing is.'],
    ['AskedBySiteAndLoops', 'My Posts and Loops', 'far fa-user-clock', 'A post written through one of your API keys or by an agent you connected asks no AI app.'],
    ['AskedBySiteOnly', 'Only Posts I Write Myself', 'far fa-user-check', 'Only a post you write signed in on the site asks an AI app. A run of one of your loops asks none, and neither does a post written through a key or by an agent.']]],
  ['AIActions', 'AI Actions Through Connections', 'far fa-plug', 'What an AI app may do through a connection of yours.', [
    ['ActionsAsConnections', 'As Each Connection Allows', 'far fa-plug-circle-check', 'It reads through the connection and, where the connection is given that, proposes changes for you to approve. Chosen where nothing is.'],
    ['ActionsReadOnly', 'Read Only', 'far fa-book-open-reader', 'It reads through every connection and proposes no change, whatever the connection is given.'],
    ['ActionsOff', 'Nothing', 'far fa-plug-circle-xmark', 'It is told nothing of your connections and reads nothing through them.']]],
  ['AIMedia', 'AI Pictures and Video', 'far fa-photo-film', 'Whether your AI apps may make pictures and video, which cost more than words. They see the pictures and video a post shows either way.', [
    ['MediaAll', 'Pictures and Video', 'far fa-photo-film', 'Both are made where a post asks for them. Chosen where nothing is.'],
    ['MediaPictures', 'Pictures Only', 'far fa-image', 'No video is made, whatever a post references.'],
    ['MediaNone', 'Neither', 'far fa-ban', 'No picture and no video is made, whatever a post references.']]],
  ['AIPreferBatch', 'AI Batch for Loops', 'far fa-layer-group', 'Whether what your loops ask at each run is answered through a maker\'s batch service, for about half the price, where the AI app asked has one.', [
    ['BatchWhenReferenced', 'Only When a Post References Batch', 'far fa-hand-pointer', 'A post or a loop is answered through a batch only when it references Batch. Chosen where nothing is.'],
    ['BatchForLoops', 'Every Run of My Loops', 'far fa-layer-group', 'What a loop of yours asks at each run is sent to the batch service of the AI app it asks, where there is one, and answered when the batch comes back: often within the hour, a day at the most. A loop that emails its answer is answered at once, as before.']]]);
// The connections line (Shervin, 18 December 2026, 5:14 am: "Every time I send an AI a message ... in maybe a one-liner
// overview, they know all the connections that I have and what they can do with it (given the permission settings that
// they have)"; he chose a switch for it in AI Settings, told for every post he writes signed in).
//   @AIConnectionsLine    whether every answer is told, in a line for each, the connections its member has
CHOICES.push(
  ['AIConnectionsLine', 'AI Connections Line', 'far fa-list-check', 'Whether each AI app that answers a post you write is told the connections you have, in a line for each: the service, and what your permissions let an AI read or propose there. Never a key, an account or an address.', [
    ['ConnectionsLineOn', 'Tell Every Answer', 'far fa-plug-circle-check', 'Every answer to a post you write signed in on the site knows what you have connected and what it may do there. In a post only you read it may open a connection the post does not name; in any other post it says which connection to reference. A change still waits for your approval. Chosen where nothing is.'],
    ['ConnectionsLineOff', 'Only What a Post Names', 'far fa-at', 'An answer is told of a connection only when your post names it, and acts through no other.']]]);
// Two more of the fifteen (18 December): what a member is sent and shown of an answer. Neither changes what is asked.
//   @AIAnswerEmail        an email when a post of theirs has been answered
//   @AIShowCost           whether the lines an answer says of what it took are shown to them on posts
CHOICES.push(
  ['AIAnswerEmail', 'AI Answer Notifications', 'far fa-envelope-open-text', 'Whether you are emailed when an AI app has answered a post of yours.', [
    ['AnswerEmailOff', 'No Email', 'far fa-bell-slash', 'Nothing is emailed: the answer is on the site, under your post. Chosen where nothing is.'],
    ['AnswerEmailOn', 'Email Me', 'far fa-envelope', 'One email for each post of yours that is answered, with the title of the first answer and its address, at the address you keep on Mench. Not for a run of a loop, a part of a team or a workflow, or a ranking, and not while your notifications are snoozed.']]],
  ['AIShowCost', 'Show Cost on Answers', 'far fa-receipt', 'Whether you see, on a post an AI wrote, the lines that say what it took: tokens, seconds, pictures and cost.', [
    ['CostShown', 'Show What Each Answer Took', 'far fa-receipt', 'Every answer shows what it took, as it is written on the ledger. Chosen where nothing is.'],
    ['CostHidden', 'Hide It From Me', 'far fa-eye-slash', 'Those lines are not shown to you on posts. They stay on the ledger, for everyone else, and added up for you here in AI Settings.']]]);
// [handle, name, cover, what it is, what the empty box says]: a number that is no amount of money
const COUNTS = [
  ['AIMaxModels', 'Max Models', 'far fa-arrow-down-short-wide', 'The most models one post of yours is answered by. Where a post asks more, such as one that references every version of an app, the best scored among them answer and the rest are not asked. Left empty, every model a post asks answers.', 'A number, such as 3']];
// [handle, name, cover, what it is, what the empty box says]: words read by a fixed rule (quietOf)
const WORDS = [
  ['AIQuietHours', 'AI Quiet Hours', 'far fa-moon', 'Hours of the day in which nothing but you asks your AI apps: a run of one of your loops, and a post written through an API key or by an agent you connected, ask no AI app then. The rest of a loop still runs. Written as two times and a time zone, such as 22:00-07:00 America/Vancouver. Without a time zone the times are taken as UTC. Left empty, there are none.', '22:00-07:00 America/Vancouver']];
// the place each takes in the profile: after the fields that were there, in this order
const LATER = ['AIAnswerLength', 'AIReasoningEffort', 'AIAnswerTimeout', 'AIRetry', 'AIFollowUps', 'AIAskedBy', 'AIMaxModels', 'AIQuietHours', 'AIActions', 'AIMedia', 'AIPreferBatch', 'AIAnswerEmail', 'AIShowCost', 'AIConnectionsLine'];      // (a field added later goes last: the places of the others stand)
const OPENROUTER = { handle: 'OpenRouter', name: 'OpenRouter', cover: 'far fa-shuffle',
  bio: 'The models of every maker through one key of your own, by OpenRouter. Connect it, choose the model it answers with among all your key can use, and reference it in a post. A model becomes a version here the first time it answers, with its prices from OpenRouter\'s own list, and each answer says what OpenRouter charged for it.' };
const COMPATIBLE = { handle: 'OpenAICompatible', name: 'OpenAI Compatible', cover: 'far fa-plug',
  bio: 'A service of your own that speaks OpenAI\'s Chat Completions: a model you host, a gateway, another maker. Connect it with its https address and its key, kept together as one private value, and reference it in a post. An address inside a private network is not asked.' };
const APP_PROFILE = { handle: 'AIAppProfile', name: 'AI App', cover: 'far fa-robot',
  bio: 'What the ledger says of an AI app beyond its name. An app with an address here is spoken to as OpenAI\'s Chat Completions are, so a new maker is added by adding a user under AI Apps and typing its address.' };
const ENDPOINT = { handle: 'AIEndpoint', name: 'AI Endpoint', cover: 'far fa-link',
  bio: 'The https address an AI app is spoken to at, in the form OpenAI\'s Chat Completions take, up to /v1. Members then connect the app with a key of their own. An address inside a private network is not asked.' };
const ENDPOINT_OWN = { handle: 'AIEndpointOwn', name: 'Each Member Gives Their Own Address', cover: 'far fa-user',
  bio: 'On for an AI app that has no one address: each member gives the address of a service of their own when they connect, kept with their key as one private value.' };
// What an answer's input took of its maker's cache (10 December): counted on the answer, priced by lists of their own
const CACHE = [
  { handle: 'CachedInputTokens', name: 'Cached Input Tokens', cover: 'far fa-arrow-right-to-bracket', under: [['AIUsage']],
    bio: 'The part of an answer\'s input tokens that its maker read from its cache instead of reading them again, at a lower price. Counted within Input Tokens. The answer references this user, with the count after it.' },
  { handle: 'CacheWriteTokens', name: 'Cache Write Tokens', cover: 'far fa-arrow-right-to-bracket', under: [['AIUsage']],
    bio: 'The part of an answer\'s input tokens that its maker wrote to its cache, to read them for less the next time. Counted within Input Tokens. The answer references this user, with the count after it.' },
  { handle: 'CachedInputPrice', name: 'Cached Input Price', cover: 'far fa-tag', under: [['USDollars']],
    bio: 'The price of each AI version in US dollars per million input tokens read from its maker\'s cache: the value of the link that lists the version here. A version not listed pays its input price for them.' },
  { handle: 'CacheWritePrice', name: 'Cache Write Price', cover: 'far fa-tag', under: [['USDollars']],
    bio: 'The price of each AI version in US dollars per million input tokens written to its maker\'s cache: the value of the link that lists the version here. A version not listed pays its input price for them.' }];
// The makers' list prices for the cache, in US dollars a million tokens, read on 10 December 2026: Anthropic's from its
// own pricing table; the others from OpenRouter's public list of models, for the versions whose input and output prices
// there are the ones the ledger holds. [version, read from the cache, written to it]
const CACHE_PRICES = [
  ['ClaudeFable52', '0.2', '10'], ['ClaudeOpus55', '0.2', '5'], ['ClaudeSonnet55', '0.1', '2.5'], ['ClaudeHaiku55', '0.01', '0.125'], ['ClaudeFable51', '0.25', '12.5'], ['ClaudeOpus5', '0.5', '6.25'], ['ClaudeSonnet5', '0.2', '2.5'],
  ['GPT62Astra', '0.4', '10'], ['GPT62Sol', '0.1', '2.5'], ['GPT61Sol', '0.1', '2.5'], ['GPT6Astra', '1', '12.5'], ['Grok47', '0.5'],
  ['Gemini4Carbon', '0.2'], ['Gemini4Hydrogen', '0.075'], ['Gemini4Argon', '0.2'], ['Gemini36Flash', '0.075'], ['Gemini35FlashLite', '0.03'], ['Gemini31FlashLite', '0.025'],
  ['MuseWonder10', '0.2'], ['MuseSpark13', '0.15'], ['MuseSpark12', '0.15'], ['MuseSpark11', '0.15']];
// Work that can wait (10 December)
const BATCH = { handle: 'Batch', name: 'Batch', cover: 'far fa-layer-group',
  bio: 'Reference it beside an AI app in a post that can wait, and the answer comes through the maker\'s batch service at a share of its list price: when the batch comes back, most often within the hour and always within a day. The apps placed under it can, each with that share. The answer says so. A post that acts through a connection is not sent this way.' };
const BATCH_RUN = { handle: 'BatchRun', name: 'Batch Run', cover: 'far fa-layer-group',
  bio: 'A post whose answer is with an AI maker\'s batch service: a link from its member at the post, its number the AI app, its value the model and the maker\'s name for the batch. Voided when the batch comes back and is answered. One of the hidden types.' };
// the makers that answer in batches, and the share of the list price a batch costs at each: read from each maker's own pages on 10 December 2026
const BATCHES = [['Claude', '50%'], ['ChatGPT', '50%']];
// What an AI is told beyond the post it answers (brief.js; 10 December): a list, and the four users a post mentions to be one
const CONTEXT = { handle: 'AIContext', name: 'AI Context', cover: 'far fa-book-open',
  bio: 'What an AI is told beyond the post it answers: your instructions, the skills that fit, what you asked it to remember, and the parts of your documents that bear on the question. Each is a post of yours, or one you saved, that mentions one of the users here. What applies is found by fixed rules, with no AI asked and no tokens spent, and the answer says what it was told. A limited post is told only for a post with the same limits, or one for you alone.' };
const KINDS = [
  { handle: 'AIInstructions', name: 'AI Instructions', cover: 'far fa-list-check',
    bio: 'Mention it in a post and every AI that answers you is told that post first: how to write, what to keep to, what never to do. A post that also mentions a workspace, written by the workspace\'s maker, is told to every AI that answers a post naming that workspace; one that mentions the site, written by an administrator, to every AI that answers there.' },
  { handle: 'AISkills', name: 'AI Skills', cover: 'far fa-wand-magic-sparkles',
    bio: 'Mention it in a post and the post is a skill: its first line the name, the lines up to the first empty line when to use it, the rest how to do it. A skill is told whole to the AI that answers a post it fits, by the words the two share, or a post that references it. Save a skill somebody published and it works for you too. The same shape as an Agent Skill: it is read from, and written as, SKILL.md.' },
  { handle: 'AIMemory', name: 'AI Memory', cover: 'far fa-brain',
    bio: 'Mention it in a post and AIs are asked to remember that post: a fact about you, a choice you made, how something is done. What shares words with a post you write is told to the AI that answers it. A memory limited to you is told only for a post that is limited to you too.' },
  { handle: 'AIKnowledge', name: 'AI Knowledge', cover: 'far fa-books',
    bio: 'Mention it in a post and the post is a document, with every post its tree leads to a part of it. The parts that share words with a post you write are told to the AI that answers it, each under its hashtag, and the answer references the parts it drew on.' }];
// Packs (brief.js; 10 December): a bundle of the four kinds above under one name, used by saving it and copied in one press
const PACKS = { handle: 'AIPacks', name: 'AI Packs', cover: 'far fa-box-open',
  bio: 'Mention it in a post and the post is a pack: the instructions, skills, memories and documents it leads to, bundled under one name. Save a pack and everything it leads to works for you as its maker keeps it. Copy a pack and each post in it is written again as yours, joined to its original, for you to change. A pack limited to a workspace is a set of skills for that team.' };
// Shared keys and who an answer is billed to (10 December)
const BILLED_TO = { handle: 'AIBilledTo', name: 'AI Billed To', cover: 'far fa-file-invoice-dollar',
  bio: 'Who an AI answer is for. The lists placed here say whose users an answer\'s cost is split by: workspaces, listings, home owners. An answer references each such user its post names, saying it is billed for the answer, and AI Usage adds what your answers cost up by each. Place another list here and its users are billed the same way.' };
const BILLED_LISTS = ['workspace', 'Listings', 'HomeOwners'];      // the lists it starts with, by the handles they were born with
// A team (10 December): the posts a post leads to are its parts, each answered by the model the rules choose for it
const TEAM = { handle: 'AITeam', name: 'AI Team', cover: 'far fa-people-group',
  bio: 'Reference it in a post that leads to other posts, and a team works on it: each post it leads to is a part, answered in a reply by the model fixed rules choose for that part among the AI apps you have connected, a light part by a low cost model and a heavy one by a strong one. Then the post itself is answered with every part\'s answer in view, by the AI app the post names beside it, or the model the rules choose. Every answer says what it took. In a post that leads nowhere, one model answers, as with @Auto.' };
// A workflow (10 December): the posts a post leads to are its steps, done in order, each with the steps before it in view
const FLOW = { handle: 'AIWorkflow', name: 'AI Workflow', cover: 'far fa-diagram-next',
  bio: 'Reference it in a post that leads to other posts, and the post is a workflow: the posts it leads to are its steps, done in order, each answered with the answers of the steps before it in view, by the AI app the post names beside it or the model fixed rules choose for that step. Publishing it runs it once. Reference @Loops in it with a schedule and it runs then. And every reply you write to it, on the site or through the API, runs it on that reply: the reply is what the steps work on. A step that names a connection of yours reads through it in a run you started signed in. Each run is noted at the workflow, and every answer says which step it is and what it took.' };
const FLOW_RUN = { handle: 'WorkflowRun', name: 'Workflow Run', cover: 'far fa-diagram-next', under: [['Views'], ['HiddenTransaction']],
  bio: 'One run of a workflow: a link from its member at the workflow\'s post, its number the minute it began, its value what set it off and how far it came. One of the hidden types.' };
// The code sandbox (10 December): an answer runs code in its maker's own sandbox, on the member's key. Mench runs none.
const SANDBOX = { handle: 'CodeSandbox', name: 'Code Sandbox', cover: 'far fa-terminal',
  bio: 'Reference it beside an AI app in a post that needs computing: figures to add up, data to analyse, something to work out step by step. The model that answers may then write code and run it in its maker\'s own sandbox, with your key, and answers from what the code found. Mench runs no code: the maker does, in a sandbox of its own. The apps placed here can. The answer says how many times it ran code. The cost on the answer is its tokens: what a maker bills for the sandbox itself, where it bills for it, is on your account with the maker and is not counted here. Files a run makes are not brought back yet.' };
// The makers with a sandbox of their own this code can ask for: @Claude and @GeminiAI, by their ids, as ai.js knows its
// services. By id because an app may have been born with another handle than it has today (the first deploy looked for
// the one born "GeminiAI" on mench.com and found none).
const SANDBOX_APPS = [3467909, 3455007];
const CODE_RUNS = { handle: 'CodeRuns', name: 'Code Runs', cover: 'far fa-terminal', under: [['AIUsage']],
  bio: 'How many times an answer ran code in its maker\'s own sandbox before it was written. The answer references this user, with the count after it.' };
// Traces, and the answer its asker picks (10 December): what an answer took in time, what failed, and which was best
const TRACES = [
  { handle: 'AnswerSeconds', name: 'Answer Seconds', cover: 'far fa-stopwatch', under: [['AIUsage']],
    bio: 'How long an answer took to come, in seconds, from the question being sent to its last word, every round it acted through a connection included. The answer references this user, with the seconds after it.' },
  { handle: 'ActionRounds', name: 'Action Rounds', cover: 'far fa-arrows-rotate', under: [['AIUsage']],
    bio: 'How many rounds an answer read or proposed through a connection before it was written. The answer references this user, with the count after it.' },
  { handle: 'FailedAnswer', name: 'Failed Answer', cover: 'far fa-circle-xmark', under: [['Views'], ['HiddenTransaction']],
    bio: 'An AI app that was asked and did not answer: a link from the member at the post, its number the AI app, its value the model and the kind of trouble (credit, busy, key, error, empty). Never the service\'s own words. One of the hidden types.' },
  { handle: 'BestAnswer', name: 'Best Answer', cover: 'far fa-award', under: [['Views']],
    bio: 'The answer its asker picked as the best of those the AIs gave their post: a link from the member at the answer. One for each question: picking another moves it. AI Usage adds the picks up for each model, and My Picks routes by them.' }];
// A ranking (rank.js; 11 December): several models asked in one post rank the same things, each a user made once
const RANKING = { handle: 'AIRanking', name: 'AI Ranking', cover: 'far fa-ranking-star',
  bio: 'Reference it in a post and the AI apps you ask rank the very same things. Only this reference asks for a ranking: no word of the post does. One model goes first. It reads the post and what it shows and lists the things, each a user on Mench, made once or found again by its name. Then every model asked ranks those users, and its answer ends with one line for each: the user and its place. Then the model that listed answers the post itself with every order in view. The post shows all of it as one table, with each thing\'s average place. The model that goes first is the AI app the post names first, else your AI Orchestrator under AI Harness in your profile, else the best scored of those asked. Reply with lines of your own, a user and a place, and your order is read with theirs. Referenced with no AI app beside it, every app you have connected ranks. A limited post, and one written through a key or a loop, is answered as any post is.' };
// What it said before, brought up to date on a ledger where nobody changed it since. Until 11 December, 11:30 pm: the word
// rank alone. Until 13 December, 3:35 pm: the words rank or compare, a fixed test of this code. Shervin, that day: "This
// arbitrary assignment of logic is frowned upon within the Mench protocol because everything needs to be defined by either
// a Mench user or a post." So the reference is what asks, and the description says so.
const RANKING_WAS = ['Ask two or more AI apps to rank things in one post and they rank the very same things: the word rank in the post is enough, or reference this user. One model goes first. It reads the post and what it shows and lists the things, each a user on Mench, made once or found again by its name. Then every model asked ranks those users, and its answer ends with one line for each: the user and its place. Then the model that listed answers the post itself with every order in view. The post shows all of it as one table, with each thing\'s average place. The model that goes first is the AI app the post names first, else your AI Orchestrator under AI Harness in your profile, else the best scored of those asked. Reply with lines of your own, a user and a place, and your order is read with theirs. Referenced with no AI app beside it, every app you have connected ranks. A limited post, and one written through a key or a loop, is answered as any post is.',
  'Ask two or more AI apps to rank things in one post and they rank the very same things: the word rank or compare in the post is enough, or reference this user. One model goes first. It reads the post and what it shows and lists the things, each a user on Mench, made once or found again by its name. Then every model asked ranks those users, and its answer ends with one line for each: the user and its place. Then the model that listed answers the post itself with every order in view. The post shows all of it as one table, with each thing\'s average place. The model that goes first is the AI app the post names first, else your AI Orchestrator under AI Harness in your profile, else the best scored of those asked. Reply with lines of your own, a user and a place, and your order is read with theirs. Referenced with no AI app beside it, every app you have connected ranks. A limited post, and one written through a key or a loop, is answered as any post is.'];
const REWORD = RANKING_WAS.map(was => [RANKING.handle, was.replace(/\\'/g, "'"), RANKING.bio]);
const RANKED = { handle: 'RankedThings', name: 'Ranked Things', cover: 'far fa-list-ol',
  bio: 'Things an AI put on the ledger so that several models could rank the very same ones: a product, a place, a service. Each is a user made once, by the model that listed it, and found again by its name the next time it is ranked. A list of things to rank references this user, then each thing on a line of its own, with what the post said of it as the rest of the line.' };
// AI Commands (Shervin, 13 December 2026, 3:35 pm): "everything needs to be defined by either a Mench user or a post ...
// create a new reference list under the AI agents of the new post ... This allows the user to see these special AI
// references ... such as this ranking user that would essentially do special AI things for them." A list placed under
// @AIApps. The users under it are what a post references, beside the AI apps it asks, to change how they answer it. The
// writing window lists them under the AI apps (server.js aiList, the page's code). The five it starts with were users under
// @AIApps, among the apps that answer: they are placed here, and leave that list (registry.move, when the server starts).
const COMMANDS = { handle: 'AICommands', name: 'AI Commands', cover: 'far fa-sparkles',
  bio: 'What a post references beside its AI apps to change how they answer it. Each command is a user: reference one in a post and the AI apps you asked answer that way, for that post alone. No word of a post does this: only these references do.' };
// the commands the list starts with, in its order, by the handles they were born with
const COMMANDS_FIRST = ['AIRanking', 'AITeam', 'AIWorkflow', 'CodeSandbox', 'Batch'];
// Six more (Shervin, 13 December 2026, 4:11 pm): "Every time you have done this assignment of a logic to a keyword or a
// phrase without indicating it as a Mench user ... create new users to identify that logic, to synchronize the backend
// code and logic with the frontend chain through Mench users". Each stands where a test on the words of a post stood
// until that day. The tests are gone (apps/5705432.js, server.js loopBrief): the reference asks, and nothing else does.
//   @DeepThinking, @QuickAnswer            how heavy @Auto takes a post to be. Words such as analyze or translate decided it
//   @WebSearch, @MakePicture, @MakeVideo   what the model @Auto chooses must be able to do. Words such as latest or draw decided it
//   @EmailAnswer                           a loop's answer is emailed. The word email in the loop's own words decided it
const COMMANDS_MORE = [
  { handle: 'DeepThinking', name: 'Deep Thinking', cover: 'far fa-microscope', asks: 'deep',
    bio: 'Reference it beside @Auto and the post is taken as heavy, whatever its length: one of the strongest models your keys offer answers, as your AI Routing weighs a heavy post. The same holds for each part a team works on and each step of a workflow. No word of a post makes it heavy: only this reference does. Beside an AI app you name yourself, that app answers as always.' },
  { handle: 'QuickAnswer', name: 'Quick Answer', cover: 'far fa-bolt', asks: 'quick',
    bio: 'Reference it beside @Auto and the post is taken as light, whatever its length: a low cost model answers, as your AI Routing weighs a light post. The same holds for each part a team works on and each step of a workflow. No word of a post makes it light: only this reference does. Referenced together with Deep Thinking, Deep Thinking holds.' },
  { handle: 'WebSearch', name: 'Web Search', cover: 'far fa-globe', asks: 'web',
    bio: 'Reference it beside @Auto and the model chosen is one that can search the web and read pages for its answer. For an administrator, for now. No word of a post, such as latest or today, asks for this: only this reference does.' },
  { handle: 'MakePicture', name: 'Make a Picture', cover: 'far fa-image', asks: 'draws',
    bio: 'Reference it beside @Auto and the model chosen is one that can make pictures, so its answer can come with one. No word of a post, such as draw, asks for this: only this reference does. To have every AI app you connected make a picture, reference All Photo Agents instead.' },
  { handle: 'MakeVideo', name: 'Make a Video', cover: 'far fa-film', asks: 'films',
    bio: 'Reference it beside @Auto and the model chosen is one that can make video, so its answer can come with one. No word of a post asks for this: only this reference does. To have every AI app you connected make a video, reference All Video Agents instead.' },
  { handle: 'EmailAnswer', name: 'Email the Answer', cover: 'far fa-envelope',
    bio: 'Reference it in a loop and what its AI answers at each run is emailed: to the members the post is limited to, and to you alone when it has no limit. The first line of the answer is the subject. You must have made each list the post is limited to, or be an administrator. No word of a post, such as email, sends anything: only this reference does.' }];
// Off the Record (Shervin, 18 December 2026, picked from the context control list: "A command referenced in a post:
// answered with none of the member's stored context, and nothing of it goes into thread memory or a distillation").
// One more command, after the ones above and the two the arena brought (apps/7694832.js). What it leaves out is what is
// the member's own to switch: their instructions, skills, memories and documents, what they saved from others, their
// packs, an agent's own context and notebook, and what they keep of the conversation. What a site, a workspace or a
// project sets for every answer is not theirs to switch off (Context Hub says so), and is told as always.
const OFF_RECORD = { handle: 'OffTheRecord', name: 'Off the Record', cover: 'far fa-user-secret', asks: 'offrecord',
  bio: 'Reference it beside the AI apps you ask and the post is answered with none of your stored context: no instruction, skill, memory or document of yours, nothing you saved or take from a pack, no agent\'s notebook, and nothing you keep of the conversation. What this site, a workspace or a project sets for every answer is still told. The post and its answers are left out of thread memory and of what Distill reads. The answer says it was asked this way. No word of a post asks for this: only this reference does.' };
const OFF_RECORD_PLACE = 14;      // after the eleven above (5 and 6) and @AIReview and @AIConsensus at 12 and 13
const offRecordSays = () => Sx('SayAnsweredOffTheRecordToldNoneOfYourStoredCont6w1r', "Answered off the record: told none of your stored context, and left out of thread memory and of what Distill reads.");
// which of a member\'s AI apps goes first: a field of @AIHarness, a choice of one. What it offers is a choice for every AI app that answers (leadOptions), written when the server starts (server.js)
const LEAD = ['AIOrchestrator', 'AI Orchestrator', 'far fa-wand-magic-sparkles', 'Which of your AI apps goes first when a post asks several of them to rank the same things: it lists the things, each a user on Mench, and sums the rankings up at the end. It goes first when it is one of the apps the post asks. An AI app the post names itself goes first instead. With nothing chosen here, the best scored model of those asked does.'];
// The choices @AIOrchestrator offers: one for each AI app that answers, a user of its own placed under the field and
// under its app. So choosing one places a member under a choice, never under an AI app: what is placed under an AI app
// stays what the ledger's keeper put there. The handle is made from the handle the app was born with, which never
// changes, so an app that is renamed keeps its choice. apps: [{ id, born, name }]
const leadHandle = born => { const b = String(born || '').replace(/[^A-Za-z0-9]/g, ''); return b ? b[0].toUpperCase() + b.slice(1) + 'GoesFirst' : ''; };
const leadOptions = apps => (apps || []).filter(a => a && Number(a.id) > 0 && leadHandle(a.born)).map((a, i) => ({ handle: leadHandle(a.born), name: String(a.name || a.born).replace(/\s+/g, ' ').trim().slice(0, 60) + ' Goes First', cover: 'far fa-flag-checkered',
  bio: 'Choose it under AI Orchestrator in your profile and ' + String(a.name || a.born).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) + ' goes first when a post asks several AI apps to rank the same things, where it is one of those asked: it lists the things, each a user on Mench, and sums the rankings up.',
  under: [[LEAD[0], i + 1], [Number(a.id)]] }));
const LEAD_PLACE = 2;
// the order the profile lists its fields in
// (A field added later takes the number of the one it goes before: of two fields at one place the profile lists the later
// written first, so on a ledger that held the others it lands where it is listed here, and nothing that was there moves.)
const ORDER = ['AIRouting', 'AIFallback', 'AIBudgetDaily', 'AIBudgetWeekly', 'AIBudgetMonthly', 'AIBudgetSpent', 'AISpendAlerts', 'AIBudgetAnswer', 'AILoopEvery', 'AIResponseDelay'];
const BEFORE = { AIBudgetWeekly: 'AIBudgetMonthly', AISpendAlerts: 'AIBudgetAnswer' };      // the place each takes on a ledger written before it (15 December)
const ORDER_WAS = ['AIRouting', 'AIFallback', 'AIBudgetDaily', 'AIBudgetMonthly', 'AIBudgetSpent', 'AIBudgetAnswer', 'AILoopEvery', 'AIResponseDelay'];
// Guardrails (guard.js; 10 December): a profile of its own, for every member
const GUARD = { handle: 'AIGuardrails', name: 'AI Guardrails', cover: 'far fa-shield-halved',
  bio: 'What an AI may be sent, and what it may say to you. Each rule is a fixed test, run before your post is sent and before an answer is written: no AI is asked and no tokens are spent to check. The answer says what a rule changed, and a post a rule stopped is listed on AI Usage.' };
const MASK = ['AIMask', 'Mask Before a Model Sees It', 'far fa-mask', 'What is replaced by a stand-in, such as [email 1], in everything an AI is sent for you: your post, the posts around it, what it is told, and what it reads through a connection. An address, a number or a word is put back in the answer, so it reads as if nothing was hidden and the model\'s maker never saw it. A key and a card number are not put back.', [
  ['MaskKeys', 'Keys and Passwords', 'far fa-key', 'API keys and tokens in the shapes their makers give them, private keys, and what follows a word such as "password:" or "api_key =".'],
  ['MaskCards', 'Card Numbers', 'far fa-credit-card', 'Numbers of 13 to 19 digits that pass the check every card number passes.'],
  ['MaskEmails', 'Email Addresses', 'far fa-at', 'Every email address.'],
  ['MaskPhones', 'Phone Numbers', 'far fa-phone', 'Numbers of 9 to 15 digits written as a phone number is. A date, a time, an amount and an id are left as they are.']]];
// [handle, name, cover, what it is, what the empty box says]
const LISTS = [
  ['AIMaskWords', 'Words to Mask', 'far fa-eye-slash', 'Words or phrases of your own, separated by commas: a name, an address, a client. Each is replaced by a stand-in in everything an AI is sent for you, and put back in the answer.', 'Blue Heron Suites, unit 1204'],
  ['AINeverSend', 'Never Send to an AI', 'far fa-ban', 'Words or phrases, separated by commas. A post of yours that holds one, or that answers or leads to a post that does, is sent to no AI: you are told which word, and nothing is spent. What your AIs are told beyond the post is left out where it holds one.', 'passport, bank account'],
  ['AINeverAnswer', 'Never Answer With', 'far fa-comment-slash', 'Words or phrases, separated by commas. An answer that holds one is held back: in its place the answer says which word, and what it took is still counted. For an assistant that answers your messages, nothing is sent.', 'guaranteed, refund approved']];
const GUARD_ORDER = ['AIMask', 'AIMaskWords', 'AINeverSend', 'AINeverAnswer'];
// AI Usage is AI Settings (Shervin, 15 December 2026): the descriptions that named the page by its old name, or sent a
// member to their profile for what is now set on it, say so. Each changes only where the ledger still reads as written.
for (const [u, from, to] of [[AUTO, 'Set how it chooses under AI Harness in your profile.', 'Set how it chooses in AI Settings.'], [BILLED_TO, 'AI Usage', 'AI Settings'],
  [TRACES.find(t => t.handle === 'BestAnswer'), 'AI Usage', 'AI Settings'], [GUARD, 'listed on AI Usage', 'listed on AI Settings']]) {
  if (!u || !u.bio.includes(from)) continue;
  const was = u.bio; u.bio = was.replace(from, to); REWORD.push([u.handle, was, u.bio]);
}

/* What each command does, in one line somebody choosing among them takes in at a glance, before the rest of what it is
   (Shervin, 22 December 2026, 1:27 pm: "How someone who has never seen them finds the right one in New Note, on a phone
   too"): the window says it under the command's name. A description on the ledger changes only where it still reads as it
   was written. `from` and `to`: what is no longer so of it. */
const GLANCE = [
  [RANKING, 'Several AIs rank the very same things, and one table sums them up.'],
  [TEAM, 'Each note this one leads to is a part: one AI answers each, and one draws them together.'],
  [FLOW, 'The notes this one leads to are steps, done in order.'],
  [SANDBOX, 'The AI may run code to work it out.'],
  [BATCH, 'For an answer that can wait up to a day, at about half the price.'],
  ['DeepThinking', 'The AI thinks harder before it answers. Slower, and it costs more.',
    'Beside an AI app you name yourself, that app answers as always.', 'Beside an AI you name yourself, that AI is asked to think hard, as High is under AI Reasoning Effort, where its maker lets that be chosen.'],
  ['QuickAnswer', 'The AI thinks less. Faster, and it costs less.',
    'Referenced together with Deep Thinking, Deep Thinking holds.', 'Beside an AI you name yourself, that AI is asked to think little, as Low is under AI Reasoning Effort. Referenced together with Deep Thinking, the one written last holds.'],
  ['WebSearch', 'The AI searches the web before it answers. For administrators, for now.'],
  ['MakePicture', 'The answer comes with a picture.', 'Reference it beside @Auto and', 'Reference it beside the AI you ask and it is told to come with a picture, where it makes them. Beside @Auto'],
  ['MakeVideo', 'The answer comes with a video, which costs far more than a picture.', 'Reference it beside @Auto and', 'Reference it beside the AI you ask and it is told to come with a video, where it makes them. Beside @Auto'],
  ['EmailAnswer', 'In a loop: what each run answers is emailed.'],
  [OFF_RECORD, 'Answered with nothing you keep: no instructions, no memories, no documents.']];
for (const [who, line, from, to] of GLANCE) { const u = typeof who === 'string' ? COMMANDS_MORE.find(c => c.handle === who) : who, was = u.bio; u.bio = line + '\n' + (from ? was.replace(from, to) : was); REWORD.push([u.handle, was, u.bio]); }
{ const n = NUMBERS.find(x => x[0] === 'AIBudgetAnswer'), c = COUNTS.find(x => x[0] === 'AIMaxModels');      // two settings that a note may say for itself (settings, below)
  for (const [x, line] of [[n, 'The most each answer may cost, in US dollars. An AI taken to cost more is not asked.'], [c, 'The most AIs that answer one note: the best scored among those it asks.']]) { const was = x[3]; x[3] = line + '\n' + was + ' Reference it in a note, on a line of its own with the number after it, and it holds for that note.'; REWORD.push([x[0], was, x[3]]); } }

// @AIActions said "a connection of yours that a post names" until 18 December 2026: an answer may now open one the post does not name
REWORD.push(['AIActions', 'What an AI app may do through a connection of yours that a post names.', 'What an AI app may do through a connection of yours.']);
// What the ledger is asked to hold, in the shape registry.model() takes.
function spec() {
  const place = h => LATER.includes(h) ? ORDER_WAS.length + 1 + LATER.indexOf(h) : ORDER_WAS.indexOf(BEFORE[h] || h) + 1, users = [{ ...AUTO, under: [['AIApps', 8]] }, { ...PROFILE, under: [[PROFILES, 8]] }], placed = [];
  for (const [handle, name, cover, bio, options] of CHOICES) {
    users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM], [SINGLE]] });
    options.forEach(([h, n, c, b], i) => users.push({ handle: h, name: n, cover: c, bio: b, under: [[handle, i + 1]] }));
  }
  for (const [handle, name, cover, bio, hint] of NUMBERS) { users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM]] }); placed.push([DECIMAL, handle, null, hint]); }
  for (const [handle, name, cover, bio, hint] of COUNTS) { users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM]] }); placed.push([DECIMAL, handle, null, hint]); }
  for (const [handle, name, cover, bio, hint] of WORDS) { users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM]] }); placed.push([TEXT, handle, null, hint]); }
  { const [handle, name, cover, bio, options] = ALERTS;
    users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM], [MULTI]] });
    options.forEach(([h, n, c, b], i) => users.push({ handle: h, name: n, cover: c, bio: b, under: [[handle, i + 1]] })); }
  users.push(...LIMITS);
  for (const id of MEMBERS) placed.push([PROFILE.handle, id]);
  // who goes first in a ranking: a choice of one among the AI apps, which are placed under it when the server starts
  // (its place is 2, the place @AIFallback has: of two fields at one place the profile lists the later written first, so it comes right after @AIRouting and no field that was there moves)
  users.push({ handle: LEAD[0], name: LEAD[1], cover: LEAD[2], bio: LEAD[3], under: [[PROFILE.handle, LEAD_PLACE], [FORM], [SINGLE]] });
  // guardrails: a profile of its own for the same members, with a choice of several and three lists of words
  users.push({ ...GUARD, under: [[PROFILES, 10]] });
  { const [handle, name, cover, bio, options] = MASK;
    users.push({ handle, name, cover, bio, under: [[GUARD.handle, GUARD_ORDER.indexOf(handle) + 1], [FORM], [MULTI]] });
    options.forEach(([h, n, c, b], i) => users.push({ handle: h, name: n, cover: c, bio: b, under: [[handle, i + 1]] })); }
  for (const [handle, name, cover, bio, hint] of LISTS) { users.push({ handle, name, cover, bio, under: [[GUARD.handle, GUARD_ORDER.indexOf(handle) + 1], [FORM]] }); placed.push([TEXT, handle, null, hint]); }
  for (const id of MEMBERS) placed.push([GUARD.handle, id]);
  // any model, one key: @OpenRouter; the profile every AI app takes, with the address a service is spoken to at; a service of a member's own
  users.push({ ...OPENROUTER, under: [['AIApps', 7]] }, { ...APP_PROFILE, under: [[PROFILES, 9]] },
    { ...ENDPOINT, under: [[APP_PROFILE.handle, 1], [FORM]] }, { ...ENDPOINT_OWN, under: [[APP_PROFILE.handle, 2], [FORM]] }, { ...COMPATIBLE, under: [['AIApps', 7], [ENDPOINT_OWN.handle]] });
  placed.push([URL_TYPE, ENDPOINT.handle, null, 'https://api.example.com/v1'], [FLAG, ENDPOINT_OWN.handle], [DYNAMIC_USERS, AI_APPS], [APP_PROFILE.handle, AI_APPS]);
  // the cache: its two counts, its two price lists, and the makers' prices for the versions the ledger lists
  users.push(...CACHE);
  for (const [version, read, wrote] of CACHE_PRICES) { placed.push(['CachedInputPrice', version, null, read]); if (wrote) placed.push(['CacheWritePrice', version, null, wrote]); }
  // work that can wait: @Batch, the apps whose makers answer in batches, and the hidden link of a batch in flight
  users.push({ ...BATCH, under: [[COMMANDS.handle, COMMANDS_FIRST.indexOf('Batch') + 1]] }, { ...BATCH_RUN, under: [['Views'], ['HiddenTransaction']] });
  for (const [app, share] of BATCHES) placed.push([BATCH.handle, app, null, share]);
  // traces and picks: two counts on the answer, a hidden link for an app that did not answer, the link of the answer its asker picks
  users.push(...TRACES);
  // who an answer is billed to: a list of the lists whose users costs are split by. And a workspace takes both profiles, as a member does:
  // its maker fills them, for the keys shared with it (its budgets) and for every post that names it (its guardrails)
  users.push({ ...BILLED_TO });
  for (const l of BILLED_LISTS) placed.push([BILLED_TO.handle, l]);
  placed.push([DYNAMIC_USERS, 'workspace'], [PROFILE.handle, 'workspace'], [GUARD.handle, 'workspace']);
  // the code sandbox: one more user under @AIApps, the apps whose makers have one, and the count an answer says
  users.push({ ...SANDBOX, under: [[COMMANDS.handle, COMMANDS_FIRST.indexOf('CodeSandbox') + 1]] }, { ...CODE_RUNS });
  for (const a of SANDBOX_APPS) placed.push([SANDBOX.handle, a]);
  // a workflow: one more user under @AIApps, and the hidden link of a run
  users.push({ ...FLOW, under: [[COMMANDS.handle, COMMANDS_FIRST.indexOf('AIWorkflow') + 1]] }, { ...FLOW_RUN });
  // Mench as an agent other agents call (a2a.js): the hidden link each message another agent sent leaves at the post it became
  users.push({ ...require('./a2a').TASK });
  // and the other way (apps/5707369.a2aout.js): the hidden link a message this site sent an agent leaves, at the post that asked and then at the answer
  users.push({ ...require('./apps/5707369.a2aout').RECORD });
  // a ranking: one more user under @AIApps, and the list the things an AI makes for one are placed under
  users.push({ ...RANKING, under: [[COMMANDS.handle, COMMANDS_FIRST.indexOf('AIRanking') + 1]] }, { ...RANKED });
  // a team: one more user under @AIApps, beside @Auto and @Batch
  users.push({ ...TEAM, under: [[COMMANDS.handle, COMMANDS_FIRST.indexOf('AITeam') + 1]] });
  // what an AI is told beyond the post: the list, and the four kinds a post mentions to be one
  users.push({ ...CONTEXT }, ...KINDS.map((k, i) => ({ ...k, under: [[CONTEXT.handle, i + 1]] })), { ...PACKS, under: [[CONTEXT.handle, KINDS.length + 1]] });
  // the commands: the list, under @AIApps after the apps that answer, and each command under it at its place. On a ledger
  // that held a command under @AIApps (every one before 13 December), this is what places it here
  users.push({ ...COMMANDS, under: [['AIApps', 9]] });
  COMMANDS_FIRST.forEach((h, i) => placed.push([COMMANDS.handle, h, i + 1]));
  // and the six that stand where a test on words stood, after them
  COMMANDS_MORE.forEach(({ asks, ...u }, i) => users.push({ ...u, under: [[COMMANDS.handle, COMMANDS_FIRST.length + i + 1]] }));
  { const { asks, ...u } = OFF_RECORD; users.push({ ...u, under: [[COMMANDS.handle, OFF_RECORD_PLACE]] }); }      // Off the Record (18 December)
  return { users, place: placed };
}
// every handle above, as it was born: what ai.js looks up
const BORN = { auto: 'auto', balanced: 'routebalanced', lowest: 'routelowestcost', best: 'routebestquality', picks: 'routemypicks', seconds: 'answerseconds', rounds: 'actionrounds', failed: 'failedanswer', bestAnswer: 'bestanswer', fallback: 'aifallback', fallbackOff: 'fallbackoff',
  day: 'aibudgetdaily', week: 'aibudgetweekly', month: 'aibudgetmonthly', alerts: 'aispendalerts', alertHalf: 'alertathalf', alert80: 'alertat80', alertSpent: 'alertatspent', appBudget: 'aiappbudget', modelBudget: 'aimodelbudget', spent: 'aibudgetspent', cheapest: 'budgetcheapest', endpoint: 'aiendpoint', endpointOwn: 'aiendpointown', batch: 'batch', batchRun: 'batchrun',
  lengthShort: 'answerlengthshort', lengthLong: 'answerlengthlong', effortLow: 'effortlow', effortMedium: 'effortmedium', effortHigh: 'efforthigh', timeout2: 'timeout2minutes', timeout1: 'timeout1minute', timeout30: 'timeout30seconds',
  answerEmail: 'answeremailon', answerEmailField: 'aiansweremail', costHidden: 'costhidden',
  retryOnce: 'retryonce', followUpsOff: 'followupsoff', askedByLoops: 'askedbysiteandloops', askedBySite: 'askedbysiteonly', askedBy: 'aiaskedby', maxModels: 'aimaxmodels', quiet: 'aiquiethours',
  actionsRead: 'actionsreadonly', actionsOff: 'actionsoff', line: 'aiconnectionsline', lineOff: 'connectionslineoff', mediaPictures: 'mediapictures', mediaNone: 'medianone', media: 'aimedia', batchLoops: 'batchforloops',
  answerCap: 'aibudgetanswer', loopEvery: 'ailoopevery', delay5: 'delay5seconds', delay10: 'delay10seconds', delay30: 'delay30seconds', guard: 'aiguardrails', team: 'aiteam', billedTo: 'aibilledto', flow: 'aiworkflow', flowRun: 'workflowrun', sandbox: 'codesandbox', runs: 'coderuns', rank: 'airanking', things: 'rankedthings', lead: 'aiorchestrator', commands: 'aicommands', emails: 'emailanswer' };
// One question's turn among its member's questions of the hour (ai.js; Shervin, 15 December 2026). `take` counts a
// question against the hour and says whether there was room. It is called the first time the turn is asked for, and what
// it said then is what every later asking is told. So a post asked of forty-four models, done in ten steps or ranked by
// every version is counted once, and either all of what it sets off may be asked or none of it.
const turn = take => { let got = null; return () => (got === null ? (got = !!take()) : got); };
// Turns (Shervin, 16 December 2026, 12:16 pm: "Answers take turns"). A post asked of every model version has some forty
// answers read the ledger at one moment and, as they come back, write a hundred posts and more at another. All of it went
// through the eight connections the pages read through, so for about a minute pages waited (on 16 December Test Cases
// timed out on 13 and then 24 of 125 addresses while one loop's answers were written). What many answers do to the
// ledger at once is done by a few at a time, in the order they came. `most` hold a turn; the rest wait in line.
// take() resolves with what gives the turn back (giving twice counts once); run(work) takes a turn for one piece of work
// and gives it back however the work ends. Waiting for a model holds no turn: only reading and writing do (ai.js).
const turns = most => {
  let busy = 0, longest = 0; const line = [];
  const next = () => { while (busy < most && line.length) { busy++; line.shift()(); } };
  const take = () => new Promise(go => { const since = Date.now();
    line.push(() => { longest = Math.max(longest, Date.now() - since); let given = false; go(() => { if (given) return; given = true; busy--; next(); }); });
    next(); });
  const run = async work => { const give = await take(); try { return await work(); } finally { give(); } };
  return { take, run, most, busy: () => busy, waiting: () => line.length, longest: () => { const ms = longest; longest = 0; return ms; } };      // longest: the longest wait for a turn since it was last asked
};
// what a post asks of the model that answers it, by the command it references: the handle a command was born with → what apps/5705432.js is told
const ASKS = Object.fromEntries([...COMMANDS_MORE, OFF_RECORD].filter(c => c.asks).map(c => [c.handle.toLowerCase(), c.asks]));

/* ---------- what an answer says of a choice made for its member: each the value of a mention on its lead ---------- */
const money = x => 'US$' + (x >= 1 ? (Math.round(x * 100) / 100).toFixed(2) : x >= 0.01 ? (Math.round(x * 1000) / 1000).toFixed(3) : (Math.round(x * 100000) / 100000).toFixed(5).replace(/0+$/, '').replace(/\.$/, '.0'));
const pct = share => Math.round(share * 100) + '%';
// the test that weighed the post, as a sentence (route.weigh)
// (the name a command was born with, where the ledger's own name for it today was not handed along)
const bornName = asks => (COMMANDS_MORE.find(c => c.asks === asks) || {}).name || '';
const weightSays = (w, tree) => ({
  deep: Sx('SayThePostIsHeavyItReferences49if', "The post is heavy: it references {}.", plainName(w.by || bornName('deep'))), quick: Sx('SayThePostIsLightItReferences50gn', "The post is light: it references {}.", plainName(w.by || bornName('quick'))),
  acts: Sx('SayThePostIsHeavyItActsThroughAConnection5apn', "The post is heavy: it acts through a connection."), tree: Sx('SayThePostIsHeavyItStartsATreeOfPosts4zb1', "The post is heavy: it starts a tree of {} posts.", tree), long: Sx('SayThePostIsHeavyItIsLong06k7', "The post is heavy: it is long."),
  video: Sx('SayThePostIsHeavyItShowsAVideo0tuz', "The post is heavy: it shows a video."), code: Sx('SayThePostIsHeavyItHoldsCode1i6c', "The post is heavy: it holds code."),
  short: Sx('SayThePostIsLightItIsShort13r8', "The post is light: it is short.") })[w.why] || Sx('SayThePostIsOfStandardWeight45md', "The post is of standard weight.");
const needSays = kept => kept.map(k => ({ video: Sx('SayWatchesVideo5pah', "watches video"), films: Sx('SayMakesVideo9sxv', "makes video"), draws: Sx('SayMakesPictures1shz', "makes pictures"), web: Sx('SaySearchesTheWeb84zs', "searches the web"), code: Sx('SayRunsCode0y9g', "runs code") })[k]).filter(Boolean);
// Why @Auto chose this model: a line or two, with nothing in it a post would read as a reference. `label`: what the
// ledger calls the member's choice of routing at this moment (the option's name, which is its to change).
function autoSays(r, w, name, tree, label) {
  const cost = r.cost === null || r.cost === undefined ? '' : ' ' + Sx('SayAboutForThisAnswer9j8t', "About {} for this answer.", money(r.cost)), can = needSays(r.kept);
  const narrowed = (can.length ? ' ' + Sx('SayKeptToTheModelsThatCanDoWhatThePostNeeds5zrd', "Kept to the models that can do what the post needs: {}.", can.join(', ')) : '')
    + (r.capped && r.capped.out ? ' ' + (r.capped.out === 1 ? Sx('SayOneMoreWouldCostOverTheYouAllowForOneAnswerA54br', "One more would cost over the {} you allow for one answer, and was left out.", money(r.capped.cap)) : Sx('SayMoreWouldCostOverTheYouAllowForOneAnswerAndW7yeo', "{} more would cost over the {} you allow for one answer, and were left out.", r.capped.out, money(r.capped.cap))) : '');
  const byPicks = r.picked ? (r.picked.kind ? Sx('SayIsTheModelYouPickedAsBestMostOftenOnPostsTha58qt', "{}: {} is the model you picked as best most often on posts that begin with {}: {} of your {} picks there.", label, name, r.picked.kind, r.picked.times, r.picked.of)
    : Sx('SayIsTheModelYouPickedAsBestMostOftenOfYourPick1rmx', "{}: {} is the model you picked as best most often: {} of your {} picks.", label, name, r.picked.times, r.picked.of)) : '';
  if (byPicks) return (byPicks + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const how = r.among === 1 ? Sx('SayIsTheOneModelYourKeysOffer645k', "{}: {} is the one model your keys offer.", label, name)
    : !r.priced ? Sx('SayNoneOfTheModelsYourKeysOfferHasAPriceOnTheLe49hm', "{}: none of the {} models your keys offer has a price on the ledger, so {}, the best listed, answers.", label, r.among, name)
    : r.policy === 'lowest' ? Sx('SayIsTheLowestCostOfTheModelsYourKeysOffer2m64', "{}: {} is the lowest cost of the {} models your keys offer.", label, name, r.among)
    : r.policy === 'best' ? Sx('SayIsTheBestScoredOfTheModelsYourKeysOffer9pwm', "{}: {} is the best scored of the {} models your keys offer.", label, name, r.among)
    : r.within === 1 ? Sx('SayIsTheOneModelOfTheYourKeysOfferThatScoresAtL2bkd', "{}: {} is the one model of the {} your keys offer that scores at least {} of the best.", label, name, r.among, pct(r.share)) + ' ' + weightSays(w, tree)
    : Sx('SayIsTheLowestCostOfTheModelsThatScoreAtLeastOf4c0d', "{}: {} is the lowest cost of the {} models that score at least {} of the best, among the {} your keys offer.", label, name, r.within, pct(r.share), r.among) + ' ' + weightSays(w, tree);
  return (how + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
}
// what the answer stands in for, and why the first did not answer
const TROUBLE = t => t === 'credit' ? Sx('SayWasOutOfCredit2dld', "was out of credit") : t === 'busy' ? Sx('SayWasTakingNoMoreRequests082q', "was taking no more requests") : t === 'key' ? Sx('SayDidNotAcceptItsKey00pm', "did not accept its key") : Sx('SayDidNotAnswer9isv', "did not answer");
// Guardrails (guard.js): what a rule that stopped or changed something says. `field` is the rule's name as the ledger has it.
const plainName = t => String(t ?? '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim();
const neverSays = (who, word, field) => Sx('SayNotSentToThePostOrOneItAnswersOrLeadsToHolds3ncs', "Not sent to {}: the post, or one it answers or leads to, holds \u201c{}\u201d, and {} in your profile says such a post is sent to no AI.", plainName(who), plainName(word).slice(0, 80), plainName(field)).slice(0, 400);
const capSays = (who, cost, cap, field, inNote) => (inNote ? Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh87tw', "Not asked of {}: this answer is taken to cost about {}, more than the {} this note allows for one answer ({}).", plainName(who), money(cost), money(cap), plainName(field)) : Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh33xw', "Not asked of {}: this answer is taken to cost about {}, more than the {} that {} in your profile allows for one answer.", plainName(who), money(cost), money(cap), plainName(field))).slice(0, 400);
const capNoneSays = (cap, least, field) => Sx('SayNotAskedTheLowestCostModelYourKeysOfferIsTak1wrv', "Not asked: the lowest cost model your keys offer is taken to cost about {} for this answer, more than the {} that {} in your profile allows for one answer.", money(least), money(cap), plainName(field)).slice(0, 400);
const maskSays = (who, what) => Sx('SayMaskedBeforeSawThisPost6j5s', "Masked before {} saw this post: {}.", plainName(who), plainName(what)).slice(0, 300);
const heldTitle = who => Sx('SayAnAnswerByWasHeldBack4lsy', "An answer by {} was held back", plainName(who));
const heldSays = (word, field) => Sx('SayItHoldsAndInYourProfileSaysAnAnswerToYouNeve8rbj', "It holds \u201c{}\u201d, and {} in your profile says an answer to you never does. Nothing of it is shown here. Reword the post, or change the list in your profile.", plainName(word).slice(0, 80), plainName(field));
const heldLine = word => Sx('SayHeldBackTheAnswerHolds387n', "Held back: the answer holds \u201c{}\u201d.", plainName(word).slice(0, 80));
const heldTalk = (word, field) => Sx('SayTheAnswerWasNotSentItHoldsAndInTheProfileOfT4x55', "The answer was not sent: it holds \u201c{}\u201d, and {} in the profile of the assistant's member says an answer never does.", plainName(word).slice(0, 80), plainName(field));
// A key shared with a workspace does not answer once a budget is spent: the workspace's own, or that of the member whose key it is
const sharedSpentSays = (workspace, b) => Sx('SayNotAskedHasSpentItsAIBudgetOfInItsMakerSetsI3475', "Not asked: {} has spent its AI budget, {} of {} in {}. Its maker sets it in the team's profile.", plainName(workspace), money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which)).slice(0, 400);
const sharedOwnerSays = workspace => Sx('SayNotAskedTheMemberWhoseKeySharesHasSpentTheir79xg', "Not asked: the member whose key {} shares has spent their own AI budget.", plainName(workspace)).slice(0, 300);
// The code sandbox: an app whose maker has none is asked without it, and its member is told
const sandboxNoneSays = who => Sx('SayHasNoSandboxThisSiteCanAskForSoItAnsweredWit434a', "{} has no sandbox this site can ask for, so it answered without running code.", plainName(who));
const sandboxBatchSays = () => Sx('SayAnAnswerThatWaitsInABatchRunsNoCode106o', "An answer that waits in a batch runs no code.");
// A workflow (@AIWorkflow): what a step's answer says, and what a run's link says of the run
const flowStepSays = (n, total, title, root) => Sx('SayStepOfOfTheWorkflow5rio', "Step {} of {} of the workflow {}: {}.", n, total, plainName(root), plainName(title).slice(0, 100)).slice(0, 320);
const flowRunSays = (input, own, answered, total, why) => ((own ? Sx('SayRunOnItsOwnPost', "Run on its own post") : Sx('SaySetOffBy3urn', "Set off by {}", plainName(input))) + ': '
  + (answered === total ? Sx('SayAllStepsAnswered8b1t', "all {} steps answered", total) : Sx('SayOfStepsAnswered4v4c', "{} of {} steps answered", answered, total)) + (why ? '. ' + plainName(why) : '')).slice(0, 400);
const flowNoneSays = handle => Sx('SayAWorkflowsStepsAreThePostsItLeadsToAndThisPo2lks', "A workflow's steps are the posts it leads to, and this post leads to none: write each step as a post, then lead to it from the post that references {}.", plainName(handle));
const flowStopSays = n => Sx('SayStepWasNotAnsweredSoTheRunEndedThere0bs3', "Step {} was not answered, so the run ended there", n);
// A team (@AITeam): what a part's answer and the lead's answer say of it
const teamPartSays = (n, total, root) => Sx('SayPartOfOfTheTeamsWorkOn2weo', "Part {} of {} of the team's work on {}.", n, total, plainName(root)).slice(0, 300);
const teamLeadSays = (answered, total, names) => (answered === total ? Sx('SayAnsweredWithTheTeamsPartsInViewEachAnsweredB1kmu', "Answered with the team's {} parts in view, each answered by: {}.", total, plainName(names)) : Sx('SayAnsweredWithOfTheTeamsPartsInViewEachAnswere45a0', "Answered with {} of the team's {} parts in view, each answered by: {}. The rest were not answered.", answered, total, plainName(names))).slice(0, 400);
const teamNoneSays = total => Sx('SayNoneOfTheTeamsPartsWasAnsweredSoThisPostWasN2bgy', "None of the team's {} parts was answered, so this post was not answered either.", total);
// A ranking (@AIRanking): what the list, each ranking and the sum-up say of it. Each is the value of a mention, so nothing in it reads as a reference
const rankListSays = (n, made, found) => (made && found ? Sx('SayThingsForEveryModelAskedToRankEachAUserOnMen1iju', "{} things for every model asked to rank, each a user on Mench: {} new, {} found there already.", n, made, found) : made ? Sx('SayThingsForEveryModelAskedToRankEachANewUserOn1oe0', "{} things for every model asked to rank, each a new user on Mench.", n) : Sx('SayThingsForEveryModelAskedToRankEachAUserFound5dsf', "{} things for every model asked to rank, each a user found on Mench already.", n)).slice(0, 300);
const rankLeadSays = (why, name, more) => ((why === 'named' ? Sx('SayListedTheThingsToRankThePostNamesItFirst9kxi', "{} listed the things to rank: the post names it first.", plainName(name)) : why === 'chosen' ? Sx('SayListedTheThingsToRankItIsYour7fzz', "{} listed the things to rank: it is your {}.", plainName(name), plainName(more)) : why === 'next' ? Sx('SayListedTheThingsToRankTheModelThatGoesFirstDi23fk', "{} listed the things to rank: the model that goes first did not answer.", plainName(name)) : why === 'only' ? Sx('SayListedTheThingsToRankTheOneModelAsked3mop', "{} listed the things to rank: the one model asked.", plainName(name)) : Sx('SayListedTheThingsToRankTheBestScoredOfTheModel0yad', "{} listed the things to rank: the best scored of the {} models asked.", plainName(name), more))).slice(0, 300);
const rankSays = (n, of, list) => (n === of ? Sx('SayRankedTheThingsListedIn666i', "Ranked the {} things listed in {}.", of, plainName(list)) : Sx('SayRankedOfTheThingsListedIn12cv', "Ranked {} of the {} things listed in {}.", n, of, plainName(list))).slice(0, 300);
const rankNoneSays = list => Sx('SayGaveNoOrderForTheThingsListedIn2r14', "Gave no order for the things listed in {}.", plainName(list)).slice(0, 300);
const rankSumSays = (k, n, list) => Sx('SaySummedUpFromRankingsOfTheThingsListedInEachP02t6', "Summed up from {} rankings of the {} things listed in {}. Each place is by average place.", k, n, plainName(list)).slice(0, 300);
const rankPlaceSays = (place, n, mean, k) => Sx('SayPlaceOfAverageAcrossRankings262w', "Place {} of {}: average {} across {} rankings", place, n, mean, k);
const rankNothingSays = () => Sx('SayFoundNoSetOfThingsToRankInThisPostSoEachMode26a8', "Found no set of things to rank in this post, so each model asked answers it as any post.");
const rankLeftSays = () => Sx('SayLeftOutOfTheRankingThePostNamesItAndItIsNotO2hez', "Left out of the ranking: the post names it, and it is not one of the things it asks to rank.");
const rankFewSays = () => Sx('SayOnlyOneModelGaveAnOrderSoThereIsNothingToSum2sdj', "Only one model gave an order, so there is nothing to sum up");
const fellSays = (from, trouble, name) => Sx('SaySoAnsweredInItsPlace0agt', "{} {}, so {} answered in its place.", from, TROUBLE(trouble), name).replace(/[@#]/g, '').slice(0, 300);
// a budget that is spent, and an answer that crossed four fifths of one
const stretch = which => which === 'day' ? Sx('SayTheLast24Hours3jvl', "the last 24 hours") : which === 'week' ? Sx('SayTheLast7Days6sxn', "the last 7 days") : Sx('SayTheLast30Days0qm1', "the last 30 days");
const overSays = (b, name) => Sx('SayOfSpentInAnsweredByTheLowestCostModelYourKey7far', "{} of {} spent in {}: answered by {}, the lowest cost model your keys offer.", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), name).replace(/[@#]/g, '').slice(0, 300);
const nearSays = (which, spent, cap) => Sx('SaySpentOfIn1czi', "{} spent: {} of {} in {}.", pct(spent / cap), money(spent), money(cap), stretch(which)).replace(/[@#]/g, '');
// what an answer that came through a batch says: who made it, what share of the list price it cost, how long it was away
const awaySays = ms => { const min = Math.max(1, Math.round(ms / 60000)); return min === 1 ? Sx('SayAMinute0p0y', "a minute") : min < 90 ? Sx('SayMinutes2lp1', "{} minutes", min) : Sx('SayHours4y4x', "{} hours", Math.round(min / 6) / 10); };
const batchSays = (who, share, ms) => Sx('SayAnsweredThroughTheBatchServiceOfAtOfListPric5kej', "Answered through the batch service of {}, at {} of list price. It came back after {}.", who, pct(share), awaySays(ms)).replace(/[@#]/g, '').slice(0, 300);
// what a member is told of a batch: sent, and what became of one that did not come back
const sentSays = who => Sx('SaySentToTheBatchServiceOfTheAnswerIsWrittenWhe8kgo', "Sent to the batch service of {}. The answer is written when the batch comes back: most often within the hour, always within a day", who);
const lostSays = (who, why) => why === 'late' ? Sx('SayTheBatchSentToDidNotComeBackWithinADaySoItWa81tp', "The batch sent to {} did not come back within a day, so it was let go. Ask again", who) : why === 'gone' ? Sx('SayTheConnectionThatSentABatchToIsNoLongerThere6pb7', "The connection that sent a batch to {} is no longer there, so its answer was not fetched", who) : Sx('SayTheBatchSentToCameBackWithoutAnAnswerAskAgai29ki', "The batch sent to {} came back without an answer. Ask again", who);
// what a member is told when nothing is asked. `profile`: what the ledger calls @AIHarness at this moment
// (`profile`: since 15 December, what the ledger calls AI Settings, where the budget is raised)
const spentSays = (b, profile) => Sx('SayYourAIBudgetIsSpentOfInNothingMoreIsAskedUnt1g3o', "Your AI budget is spent: {} of {} in {}. Nothing more is asked until that stretch of time moves on, or you raise the budget on {}", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), profile || 'AI Settings');
// one app or one model past the limit its member set on it (AI Settings): it is not asked. `what`: its name; `field`: the limit's name on the ledger
const limitSays = (what, spent, cap, field) => Sx('SayNotAskedOfItHasCostInTheLast30DaysPastTheLim031l', "Not asked of {}: it has cost {} in the last 30 days, past the limit of {} you set on it ({}).", plainName(what), money(spent), money(cap), plainName(field)).slice(0, 300);
// a spend alert (AI Settings): the subject and the lines of the email. `rows`: [{ what, share, spent, cap, which }] passed by one answer
const alertTitle = rows => Sx('SayYourAISpendingHasPassedOf3xv2', "Your AI spending has passed {} of {}", pct(rows[0].share), plainName(rows[0].what)).slice(0, 150);
const alertLine = r => Sx('SayOfInPast73m6', "{}: {} of {} in {}, past {}.", plainName(r.what), money(r.spent), money(r.cap), stretch(r.which), pct(r.share));
const alertFoot = (app, at) => Sx('SayYouGetThisEmailBecauseYouChoseAISpendAlertsO54rn', "You get this email because you chose AI Spend Alerts on {}: {}. Choose none there and nothing more is sent.", plainName(app), at);
const noneSays = handle => Sx('SayConnectAnAIAppWithYourOwnKeyFirstChoosesAmon8tjb', "Connect an AI app with your own key first: @{} chooses among the apps you have connected", handle);

// ---- the settings of 18 December: the fixed rules behind them (ai.js reads a member's choices and asks these) ----
// Quiet hours, as their member wrote them: "22:00-07:00 America/Vancouver". Two times of the day and, after them, the
// name of a time zone (UTC where there is none, or where it names none this server knows). `now` says whether the moment
// asked about is inside them: from the first time up to the second, over midnight where the second is the earlier.
// Words that are not two times are no quiet hours at all: null.
const zoneOk = z => { try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch (e) { return false; } };
function quietOf(value, at = new Date()) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?(?:\s+([A-Za-z][A-Za-z0-9_+\-/]{1,60}))?\s*$/.exec(String(value ?? ''));
  if (!m) return null;
  const from = Number(m[1]) * 60 + Number(m[2] || 0), until = Number(m[3]) * 60 + Number(m[4] || 0);
  if (Number(m[1]) > 24 || Number(m[3]) > 24 || Number(m[2] || 0) > 59 || Number(m[4] || 0) > 59 || from > 1440 || until > 1440 || from === until) return null;
  const zone = m[5] && zoneOk(m[5]) ? m[5] : 'UTC';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const minute = (Number((parts.find(x => x.type === 'hour') || {}).value) % 24) * 60 + Number((parts.find(x => x.type === 'minute') || {}).value);
  const two = n => String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  return { from, until, zone, now: from < until ? minute >= from && minute < until : minute >= from || minute < until, says: two(from) + '\u2013' + two(until) + ' ' + zone };
}
/* ---- a member's settings, and what one note says over them (22 December 2026) ----
   A setting is its member's link to a source and holds for every note. A note that references the same source says it for
   that note alone, and what the note says holds over the setting: of two choices of one field it references, the one it
   says last. A budget for a day, a week or a month, what happens when one is spent, who may ask, the quiet hours and the
   guardrails are not among them: they hold whatever a note says. A note written through a key or by an agent may only ask
   for less than its member allows: a lower cost, fewer models, less through a connection, fewer pictures.
     ANY_NOTE   the fields a note may say for itself, each a choice of one; and AMOUNTS, the two numbers
     TWINS      two commands older than the setting they are: Deep Thinking is High, Quick Answer is Low */
const ANY_NOTE = ['AIRouting', 'AIFallback', 'AIResponseDelay', 'AIAnswerLength', 'AIReasoningEffort', 'AIAnswerTimeout', 'AIRetry', 'AIActions', 'AIMedia', 'AIAnswerEmail', 'AIConnectionsLine'];
const AMOUNTS = ['aibudgetanswer', 'aimaxmodels'], TWINS = { deepthinking: 'efforthigh', quickanswer: 'effortlow' };
const FIELD_OF = new Map(CHOICES.filter(c => ANY_NOTE.includes(c[0])).flatMap(c => c[4].map((o, i) => [o[0].toLowerCase(), { field: c[0].toLowerCase(), at: i }])));      // a choice, by the handle it was born with → its field, and its place there
for (const [twin, h] of Object.entries(TWINS)) FIELD_OF.set(twin, FIELD_OF.get(h));
const LESS = new Set(['aiactions', 'aimedia']);              // of these fields each choice allows less than the one before it
const CHOSEN = [...new Set([...FIELD_OF.keys(), ...AMOUNTS, 'aibudgetdaily', 'aibudgetweekly', 'aibudgetmonthly', 'budgetcheapest', 'ailoopevery', 'alertathalf', 'alertat80', 'alertatspent', 'followupsoff', 'askedbysiteandloops', 'askedbysiteonly', 'aiquiethours', 'batchforloops', 'costhidden'])];      // everything read of a member, by the handle it was born with
// rows, note: [{ user_in, value }], oldest first; `ids`: the id of each of CHOSEN
function settings(ids, rows, note = [], { lead = null, byKey = false } = {}) {
  const N = Number, bornAt = new Map(Object.entries(ids || {}).filter(([, id]) => id).map(([h, id]) => [N(id), h])), said = new Map(), amounts = new Map();
  for (const r of note || []) { const h = bornAt.get(N(r.user_in)), f = h && FIELD_OF.get(h);
    if (f) said.set(f.field, f.at);
    else if (h && AMOUNTS.includes(h)) { const v = amountOf(h, r.value); if (v) amounts.set(h, v); } }
  const mine = h => !!ids[h] && rows.some(r => N(r.user_in) === N(ids[h]));
  if (byKey) for (const f of LESS) if (said.has(f)) { const own = Math.max(0, ...[...FIELD_OF].filter(([h, x]) => x.field === f && !TWINS[h] && mine(h)).map(([, x]) => x.at)); if (said.get(f) < own) said.delete(f); }
  const on = h => { const f = FIELD_OF.get(h); return f && said.has(f.field) ? said.get(f.field) === f.at : mine(h); };
  const last = h => rows.filter(x => ids[h] && N(x.user_in) === N(ids[h])).pop(), own = h => { const r = last(h); return r ? number(r.value) : null; };
  const most = h => { const m = own(h), n = amounts.get(h); return n === undefined ? m : byKey && m ? Math.min(m, n) : n; };
  const B = BORN, words = h => { const r = last(h); return r ? String(r.value || '').replace(/\s+/g, ' ').trim().slice(0, 120) : ''; }, models = most(B.maxModels);
  return { policy: on(B.lowest) ? 'lowest' : on(B.best) ? 'best' : on(B.picks) ? 'picks' : 'balanced', fallback: !on(B.fallbackOff), day: own(B.day), week: own(B.week), month: own(B.month),
    alerts: [[0.5, B.alertHalf], [0.8, B.alert80], [1, B.alertSpent]].filter(([, h]) => on(h)).map(([share]) => share),      // the shares of a budget an email is sent at (@AISpendAlerts; 15 December)
    over: on(B.cheapest) ? 'cheapest' : 'stop', answer: most(B.answerCap), loopEvery: own(B.loopEvery), lead,
    delay: on(B.delay30) ? 30 : on(B.delay10) ? 10 : on(B.delay5) ? 5 : 0,      // seconds between a post and its answer (@AIResponseDelay; 13 December)
    length: on(B.lengthShort) ? 'short' : on(B.lengthLong) ? 'long' : 'standard', effort: on(B.effortHigh) ? 'high' : on(B.effortMedium) ? 'medium' : on(B.effortLow) ? 'low' : '',
    timeout: on(B.timeout30) ? 30 : on(B.timeout1) ? 60 : on(B.timeout2) ? 120 : 0, retry: on(B.retryOnce), followUps: !on(B.followUpsOff),
    askedBy: on(B.askedBySite) ? 'site' : on(B.askedByLoops) ? 'loops' : 'all', maxModels: models && models >= 1 ? Math.floor(models) : null, quiet: words(B.quiet),
    actions: on(B.actionsOff) ? 'off' : on(B.actionsRead) ? 'read' : 'connections', media: on(B.mediaNone) ? 'none' : on(B.mediaPictures) ? 'pictures' : 'all', batchLoops: on(B.batchLoops), email: on(B.answerEmail), showCost: !on(B.costHidden),
    line: !on(B.lineOff),                                    // whether every answer is told their connections (@AIConnectionsLine; 18 December 2026): told where nothing is chosen
    inNote: { answer: amounts.get(B.answerCap) || null, maxModels: amounts.get(B.maxModels) || null } };      // what the note itself says, for the words that say why
}
// a number as a member writes one: "2.50", "$2.50", "US$ 1,200", "3 models". Null where it does not begin with one
const number = v => { const m = /^\s*(?:US)?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?!\d|[.,]\d)/i.exec(String(v ?? '')), n = m ? Number(m[1].replace(/,/g, '')) : NaN; return Number.isFinite(n) && n > 0 ? n : null; };
// ...and as it stands after a reference in a note: an amount of money is the number alone ("10 cents" is not 10 dollars)
const amountOf = (born, v) => born === BORN.answerCap && !/^\s*(?:US)?\$?\s*[\d.,]+\s*$/i.test(String(v ?? '')) ? null : number(v);
// What a model is asked with, from what its member chose: the room for its answer (in tokens; a model that thinks hard is
// given the room a long answer is, since its thinking is counted with its words), how hard it is asked to think, and how
// long it is waited for. Only what was chosen is here: with nothing chosen it is {}, and every service asks as it did.
const ROOM = 12000, WAITS = { 120: 120000, 60: 60000, 30: 30000 };
const asking = set => { const s = set || {}, out = {};
  if (s.length === 'long' || s.effort === 'high') out.most = ROOM;
  if (['low', 'medium', 'high'].includes(s.effort)) out.effort = s.effort;
  if (WAITS[s.timeout]) out.ms = WAITS[s.timeout];
  return out; };
// What a model is told of the length its member asked for, after the rules every answer is told
const lengthRule = length => length === 'short' ? skill('KeepTheAnswerShort') : length === 'long' ? skill('GiveTheAnswerRoom') : '';
// Whether an app that did not answer is worth asking once more (@AIRetry): it could not be reached, took too long, took no
// more requests just then, or its service failed. Never a refused key, an account out of credit or a model it does not offer.
const retries = got => !!got && !!got.error && (got.trouble === 'busy' || (!got.trouble && (got.how === 'no reply in time' || /^status 5\d\d$/.test(String(got.how || '')))));
const RETRY_WAIT = 5000;
// The most models one post is answered by (@AIMaxModels): the best scored among those asked, in the order they were asked
// among equals; one with no score after every one that has one. `scoreOf(item)` is a number or null.
const most = (list, n, scoreOf) => { const cap = Math.floor(Number(n)); if (!(cap >= 1) || list.length <= cap) return { kept: list, left: [] };
  const ranked = list.map((x, i) => ({ x, i, s: scoreOf(x) })).sort((a, b) => (b.s === null || b.s === undefined ? -Infinity : Number(b.s)) - (a.s === null || a.s === undefined ? -Infinity : Number(a.s)) || a.i - b.i);
  const keep = new Set(ranked.slice(0, cap).map(r => r.i)); return { kept: list.filter((x, i) => keep.has(i)), left: list.filter((x, i) => !keep.has(i)) }; };
// Whether a post asks its member's AI apps at all, by how it was written (@AIAskedBy; a loop asks with its own post at
// each run, ai.js is handed `viaLoop` for it) and by their quiet hours:
// '' where it does, else the handle, as it was born, of the field that says it does not
const mayAsk = (set, me, at = new Date()) => { const s = set || {}, key = !!(me && me.viaKey), loop = !!(me && me.viaLoop);
  if ((key && (s.askedBy === 'loops' || s.askedBy === 'site')) || (loop && s.askedBy === 'site')) return BORN.askedBy;
  if (key || loop) { const quiet = quietOf(s.quiet, at); if (quiet && quiet.now) return BORN.quiet; }
  return ''; };
// the email an answer sends its asker (@AIAnswerEmail): who answered, the answer's title, where it is, and why they were written to
const answerMailTitle = by => Sx('SayAnsweredYourPost5igb', "{} answered your post", plainName(by)).slice(0, 150);
const answerMailFoot = (field, app, at) => Sx('SayYouGetThisEmailBecauseYouChoseOnChooseOtherw0iek', "You get this email because you chose {} on {}: {}. Choose otherwise there and nothing more is sent.", plainName(field), plainName(app), at);
const askedBySays = (field, loop) => (loop ? Sx('SayNotAskedInYourProfileSaysARunOfALoopAsksNoAI93rx', "Not asked: {} in your profile says a run of a loop asks no AI app.", plainName(field)) : Sx('SayNotAskedInYourProfileSaysAPostWrittenThrough8o7d', "Not asked: {} in your profile says a post written through a key or by an agent asks no AI app.", plainName(field))).slice(0, 300);
const quietSays = (field, hours) => Sx('SayNotAskedItIsInsideYourWhenOnlyAPostYouWriteY7edy', "Not asked: it is inside your {} ({}), when only a post you write yourself asks an AI app.", plainName(field), String(hours || '')).slice(0, 300);
const mostSays = (field, asked, of, inNote) => (inNote ? Sx('SayOfTheModelsThisNoteAsksAnsweredTheBestScored4o1c', "{} of the {} models this note asks answered, the best scored among them: it says so itself ({}).", asked, of, plainName(field)) : Sx('SayOfTheModelsThisPostAsksAnsweredTheBestScored8g2x', "{} of the {} models this post asks answered, the best scored among them: {} in your profile says so.", asked, of, plainName(field))).slice(0, 300);
const mediaSays = (field, video) => (video ? Sx('SayNoVideoWasMadeInYourProfileSaysNoneIs89p0', "No video was made: {} in your profile says none is.", plainName(field)) : Sx('SayNoPictureWasMadeInYourProfileSaysNoneIs5b63', "No picture was made: {} in your profile says none is.", plainName(field))).slice(0, 300);
module.exports = { SINGLE, settings, number, amountOf, ANY_NOTE, CHOSEN, FIELD_OF, TWINS, AMOUNTS, GLANCE, OFF_RECORD, OFF_RECORD_PLACE, offRecordSays, answerMailTitle, answerMailFoot, COUNTS, WORDS, LATER, quietOf, asking, lengthRule, retries, RETRY_WAIT, most, mayAsk, askedBySays, quietSays, mostSays, mediaSays, ROOM, turn, turns, ALERTS, LIMITS, ORDER_WAS, BEFORE, limitSays, alertTitle, alertLine, alertFoot, stretch, REWORD, RANKING, RANKED, COMMANDS, COMMANDS_FIRST, COMMANDS_MORE, ASKS, LEAD, leadOptions, leadHandle, rankListSays, rankLeadSays, rankSays, rankNoneSays, rankSumSays, rankPlaceSays, rankNothingSays, rankFewSays, rankLeftSays, SANDBOX, SANDBOX_APPS, CODE_RUNS, sandboxNoneSays, sandboxBatchSays, FLOW, FLOW_RUN, flowNoneSays, flowStepSays, flowRunSays, flowStopSays, BILLED_TO, BILLED_LISTS, sharedSpentSays, sharedOwnerSays, TEAM, teamPartSays, teamLeadSays, teamNoneSays, PACKS, spec, BORN, ORDER, CHOICES, NUMBERS, AUTO, PROFILE, GUARD, MASK, LISTS, GUARD_ORDER, MEMBERS, neverSays, capSays, capNoneSays, maskSays, heldTitle, heldSays, heldLine, heldTalk, CACHE_PRICES, BATCHES, KINDS, batchSays, sentSays, lostSays, money, autoSays, fellSays, overSays, nearSays, spentSays, noneSays };
