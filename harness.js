// The harness: what makes Mench a place to run any AI well, kept wholly in the Mench protocol. "Follow the Mench protocol
// strictly by only adding users and posts to the Mench chain and linking between these users and posts... make sure that
// everything is translated to dynamic profiles and properly kept on-chain."
//
// So nothing here is a table or a setting of the server. Everything below is a user on the ledger, found by the handle it
// was born with, and an administrator may rename, reorder or take it away:
//
//   @Auto                   a user under @AIApps. A post that references it is answered by one model, chosen by fixed
//                           rules among the AI apps its writer connected (apps/5705432.js). Choosing spends no tokens
//   @AIHarness              a profile, as every dynamic profile is (profiles.js): what a member is asked about how their
//                           AI apps work for them. Its fields, each answered in the editor that draws every profile:
//     @AIRouting            one choice: @RouteBalanced, @RouteLowestCost, @RouteBestQuality. The member is placed under one
//     @AIFallback           one choice: @FallbackOn, @FallbackOff. Whether another connected app answers when one cannot
//     @AIBudgetFor24Hours   a number: US dollars their answers may cost in any 24 hours. The value of their link under it
//     @AIBudgetFor30Days    a number: US dollars their answers may cost in any 30 days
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
//     @AIInstructions       told to every AI that answers its writer (or a space's posts, or a site's)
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
// Guardrails (guard.js). A second profile, @AIGuardrails, for every member:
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


// The limits on one AI app and on one model. A member may set one for any app or model, so neither is a field of the profile:
// each is a type of link from the member to the app or the model, the most its answers may cost in any 30 days its value, in US
// dollars at list price. A new one voids the one before; voided, there is no limit. Hidden, as a draft is.
// Six more: "Every time you have done this assignment of a logic to a keyword or a phrase without indicating it as a Mench user
// ... create new users to identify that logic, to synchronize the backend code and logic with the frontend chain through Mench
// users". Each stands where a test on the words of a post stood until that day. The tests are gone (apps/5705432.js, server.js
// loopBrief): the reference asks, and nothing else does.
//   @DeepThinking, @QuickAnswer            how heavy @Auto takes a post to be. Words such as analyze or translate decided it
//   @WebSearch, @MakePicture, @MakeVideo   what the model @Auto chooses must be able to do. Words such as latest or draw decided it
//   @EmailAnswer                           a loop's answer is emailed. The word email in the loop's own words decided it
const ASKS = { deepthinking: 'deep', quickanswer: 'quick', websearch: 'web', makepicture: 'draws', makevideo: 'films', offtherecord: 'offrecord' };      // what ai.js is told a note asks, by the handle each command was born with
// Off the Record. One more command, after the ones above and the two the arena brought (apps/7694832.js). What it
// leaves out is what is the member's own to switch: their instructions, skills, memories and documents, what they saved
// from others, their packs, an agent's own context and notebook, and what they keep of the conversation. What a site or a
// space sets for every answer is not theirs to switch off (Context Hub says so), and is told as always.
const offRecordSays = () => Sx('SayAnsweredOffTheRecordToldNoneOfYourStoredCont6w1r', "Answered off the record: told none of your stored {context}, and left out of thread memory and of what Distill reads.");
// every handle above, as it was born: what ai.js looks up
const BORN = { profile: 'aiharness', auto: 'auto', balanced: 'routebalanced', lowest: 'routelowestcost', best: 'routebestquality', picks: 'routemypicks', seconds: 'answerseconds', rounds: 'actionrounds', failed: 'failedanswer', bestAnswer: 'bestanswer', fallback: 'aifallback', fallbackOff: 'fallbackoff',
  day: 'aibudgetdaily', week: 'aibudgetweekly', month: 'aibudgetmonthly', alerts: 'aispendalerts', alertHalf: 'alertathalf', alert80: 'alertat80', alertSpent: 'alertatspent', appBudget: 'aiappbudget', modelBudget: 'aimodelbudget', spent: 'aibudgetspent', cheapest: 'budgetcheapest', endpoint: 'aiendpoint', endpointOwn: 'aiendpointown', batch: 'batch', batchRun: 'batchrun',
  lengthShort: 'answerlengthshort', lengthLong: 'answerlengthlong', effortLow: 'effortlow', effortMedium: 'effortmedium', effortHigh: 'efforthigh', timeout2: 'timeout2minutes', timeout1: 'timeout1minute', timeout30: 'timeout30seconds',
  answerEmail: 'answeremailon', answerEmailField: 'aiansweremail', costHidden: 'costhidden',
  retryOnce: 'retryonce', followUpsOff: 'followupsoff', askedByLoops: 'askedbysiteandloops', askedBySite: 'askedbysiteonly', askedBy: 'aiaskedby', maxModels: 'aimaxmodels', quiet: 'aiquiethours',
  actionsRead: 'actionsreadonly', actionsOff: 'actionsoff', line: 'aiconnectionsline', lineOff: 'connectionslineoff', mediaPictures: 'mediapictures', mediaNone: 'medianone', media: 'aimedia', batchLoops: 'batchforloops',
  answerCap: 'aibudgetanswer', loopEvery: 'ailoopevery', delay5: 'delay5seconds', delay10: 'delay10seconds', delay30: 'delay30seconds', guard: 'aiguardrails', team: 'aiteam', billedTo: 'aibilledto', flow: 'aiworkflow', flowRun: 'workflowrun', sandbox: 'codesandbox', runs: 'coderuns', rank: 'airanking', things: 'rankedthings', lead: 'aiorchestrator', commands: 'aicommands', emails: 'emailanswer' };
// One question's turn among its member's questions of the hour (ai.js). `take` counts a question against the hour and
// says whether there was room. It is called the first time the turn is asked for, and what it said then is what every
// later asking is told. So a post asked of forty-four models, done in ten steps or ranked by every version is counted
// once, and either all of what it sets off may be asked or none of it.
const turn = take => { let got = null; return () => (got === null ? (got = !!take()) : got); };
// Turns. A post asked of every model version has some forty answers read the ledger at one moment and, as they come back,
// write a hundred posts and more at another. All of it went through the eight connections the pages read through, so for
// about a minute pages waited. What many answers do to the ledger at once is done by a few at a time, in the order they
// came. `most` hold a turn; the rest wait in line. take() resolves with what gives the turn back (giving twice counts
// once); run(work) takes a turn for one piece of work and gives it back however the work ends. Waiting for a model holds
// no turn: only reading and writing do (ai.js).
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

/* ---------- what an answer says of a choice made for its member: each the value of a mention on its lead ---------- */
const money = x => 'US$' + (x >= 1 ? (Math.round(x * 100) / 100).toFixed(2) : x >= 0.01 ? (Math.round(x * 1000) / 1000).toFixed(3) : (Math.round(x * 100000) / 100000).toFixed(5).replace(/0+$/, '').replace(/\.$/, '.0'));
const pct = share => Math.round(share * 100) + '%';
// the test that weighed the post, as a sentence (route.weigh)
// (the name a command was born with, where the ledger's own name for it today was not handed along)
const weightSays = (w, tree) => ({
  deep: Sx('SayTheNoteIsHeavyItReferences6iol', "The {note} is heavy: it references {}.", plainName(w.by || 'DeepThinking')), quick: Sx('SayTheNoteIsLightItReferences156g', "The {note} is light: it references {}.", plainName(w.by || 'QuickAnswer')),
  acts: Sx('SayTheNoteIsHeavyItActsThroughAConnection5q6k', "The {note} is heavy: it acts through {a connection}."), tree: Sx('SayTheNoteIsHeavyItStartsATreeOfNotes6afk', "The {note} is heavy: it starts a tree of {} {notes}.", tree), long: Sx('SayTheNoteIsHeavyItIsLong8ico', "The {note} is heavy: it is long."),
  video: Sx('SayTheNoteIsHeavyItShowsAVideo2bo3', "The {note} is heavy: it shows a video."), code: Sx('SayTheNoteIsHeavyItHoldsCode9f8j', "The {note} is heavy: it holds code."),
  short: Sx('SayTheNoteIsLightItIsShort5wr9', "The {note} is light: it is short.") })[w.why] || Sx('SayTheNoteIsOfStandardWeight4phu', "The {note} is of standard weight.");
const needSays = kept => kept.map(k => ({ video: Sx('SayWatchesVideo5pah', "watches video"), films: Sx('SayMakesVideo9sxv', "makes video"), draws: Sx('SayMakesPictures1shz', "makes pictures"), web: Sx('SaySearchesTheWeb84zs', "searches the web"), code: Sx('SayRunsCode0y9g', "runs code") })[k]).filter(Boolean);
// Why @Auto chose this model: a line or two, with nothing in it a post would read as a reference. `label`: what the
// ledger calls the member's choice of routing at this moment (the option's name, which is its to change).
function autoSays(r, w, name, tree, label) {
  const cost = r.cost === null || r.cost === undefined ? '' : ' ' + Sx('SayAboutForThisAnswer9j8t', "About {} for this answer.", money(r.cost)), can = needSays(r.kept);
  const narrowed = (can.length ? ' ' + Sx('SayKeptToTheModelsThatCanDoWhatTheNoteNeeds15p4', "Kept to the {models} that can do what the {note} needs: {}.", can.join(', ')) : '')
    + (r.capped && r.capped.out ? ' ' + (r.capped.out === 1 ? Sx('SayOneMoreWouldCostOverTheYouAllowForOneAnswerA54br', "One more would cost over the {} you allow for one answer, and was left out.", money(r.capped.cap)) : Sx('SayMoreWouldCostOverTheYouAllowForOneAnswerAndW7yeo', "{} more would cost over the {} you allow for one answer, and were left out.", r.capped.out, money(r.capped.cap))) : '');
  const byPicks = r.picked ? (r.picked.kind ? Sx('SayIsTheModelYouPickedAsBestMostOftenOnNotesTha10d4', "{}: {} is the {model} you picked as best most often on {notes} that begin with {}: {} of your {} picks there.", label, name, r.picked.kind, r.picked.times, r.picked.of)
    : Sx('SayIsTheModelYouPickedAsBestMostOftenOfYourPick1rmx', "{}: {} is the {model} you picked as best most often: {} of your {} picks.", label, name, r.picked.times, r.picked.of)) : '';
  if (byPicks) return (byPicks + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const how = r.among === 1 ? Sx('SayIsTheOneModelYourKeysOffer645k', "{}: {} is the one {model} your keys offer.", label, name)
    : !r.priced ? Sx('SayNoneOfTheModelsYourKeysOfferHasAPriceOnTheLe49hm', "{}: none of the {} {models} your keys offer has a price on the {ledger}, so {}, the best listed, answers.", label, r.among, name)
    : r.policy === 'lowest' ? Sx('SayIsTheLowestCostOfTheModelsYourKeysOffer2m64', "{}: {} is the lowest cost of the {} {models} your keys offer.", label, name, r.among)
    : r.policy === 'best' ? Sx('SayIsTheBestScoredOfTheModelsYourKeysOffer9pwm', "{}: {} is the best scored of the {} {models} your keys offer.", label, name, r.among)
    : r.within === 1 ? Sx('SayIsTheOneModelOfTheYourKeysOfferThatScoresAtL2bkd', "{}: {} is the one {model} of the {} your keys offer that scores at least {} of the best.", label, name, r.among, pct(r.share)) + ' ' + weightSays(w, tree)
    : Sx('SayIsTheLowestCostOfTheModelsThatScoreAtLeastOf4c0d', "{}: {} is the lowest cost of the {} {models} that score at least {} of the best, among the {} your keys offer.", label, name, r.within, pct(r.share), r.among) + ' ' + weightSays(w, tree);
  return (how + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
}
// what the answer stands in for, and why the first did not answer
const TROUBLE = t => t === 'credit' ? Sx('SayWasOutOfCredit2dld', "was out of credit") : t === 'busy' ? Sx('SayWasTakingNoMoreRequests082q', "was taking no more requests") : t === 'key' ? Sx('SayDidNotAcceptItsKey00pm', "did not accept its key") : Sx('SayDidNotAnswer9isv', "did not answer");
// Guardrails (guard.js): what a rule that stopped or changed something says. `field` is the rule's name as the ledger has it.
const plainName = t => String(t ?? '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim();
const neverSays = (who, word, field) => Sx('SayNotSentToTheNoteOrOneItAnswersOrLeadsToHolds5e9n', "Not sent to {}: the {note}, or one it answers or leads to, holds “{}”, and {} in your profile says such {a note} is sent to no AI.", plainName(who), plainName(word).slice(0, 80), plainName(field)).slice(0, 400);
const capSays = (who, cost, cap, field, inNote) => (inNote ? Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh87tw', "Not asked of {}: this answer is taken to cost about {}, more than the {} this {note} allows for one answer ({}).", plainName(who), money(cost), money(cap), plainName(field)) : Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh33xw', "Not asked of {}: this answer is taken to cost about {}, more than the {} that {} in your profile allows for one answer.", plainName(who), money(cost), money(cap), plainName(field))).slice(0, 400);
const capNoneSays = (cap, least, field) => Sx('SayNotAskedTheLowestCostModelYourKeysOfferIsTak1wrv', "Not asked: the lowest cost {model} your keys offer is taken to cost about {} for this answer, more than the {} that {} in your profile allows for one answer.", money(least), money(cap), plainName(field)).slice(0, 400);
const maskSays = (who, what) => Sx('SayMaskedBeforeSawThisNote8fwg', "Masked before {} saw this {note}: {}.", plainName(who), plainName(what)).slice(0, 300);
const heldTitle = who => Sx('SayAnAnswerByWasHeldBack4lsy', "An answer by {} was held back", plainName(who));
const heldSays = (word, field) => Sx('SayItHoldsAndInYourProfileSaysAnAnswerToYouNeve8hcq', "It holds “{}”, and {} in your profile says an answer to you never does. Nothing of it is shown here. Reword the {note}, or change the list in your profile.", plainName(word).slice(0, 80), plainName(field));
const heldLine = word => Sx('SayHeldBackTheAnswerHolds387n', "Held back: the answer holds \u201c{}\u201d.", plainName(word).slice(0, 80));
const heldTalk = (word, field) => Sx('SayTheAnswerWasNotSentItHoldsAndInTheProfileOfT4x55', "The answer was not sent: it holds “{}”, and {} in the profile of the assistant's {member} says an answer never does.", plainName(word).slice(0, 80), plainName(field));
// A key shared with a space does not answer once a budget is spent: the space's own, or that of the member whose key it is
const sharedSpentSays = (space, b) => Sx('SayNotAskedHasSpentItsAIBudgetOfInItsMakerSetsI8kkj', "Not asked: {} has spent its AI budget, {} of {} in {}. Its maker sets it in the {space}'s profile.", plainName(space), money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which)).slice(0, 400);
const sharedOwnerSays = space => Sx('SayNotAskedTheMemberWhoseKeySharesHasSpentTheir79xg', "Not asked: the {member} whose key {} shares has spent their own AI budget.", plainName(space)).slice(0, 300);
// The code sandbox: an app whose maker has none is asked without it, and its member is told
const sandboxNoneSays = who => Sx('SayHasNoSandboxThisSiteCanAskForSoItAnsweredWit434a', "{} has no sandbox this site can ask for, so it answered without running code.", plainName(who));
const sandboxBatchSays = () => Sx('SayAnAnswerThatWaitsInABatchRunsNoCode106o', "An answer that waits in a batch runs no code.");
// A workflow (@AIWorkflow): what a step's answer says, and what a run's link says of the run
const flowStepSays = (n, total, title, root) => Sx('SayStepOfOfTheWorkflow5rio', "Step {} of {} of the workflow {}: {}.", n, total, plainName(root), plainName(title).slice(0, 100)).slice(0, 320);
const flowRunSays = (input, own, answered, total, why) => ((own ? Sx('SayRunOnItsOwnNote', "Run on its own {note}") : Sx('SaySetOffBy3urn', "Set off by {}", plainName(input))) + ': '
  + (answered === total ? Sx('SayAllStepsAnswered8b1t', "all {} steps answered", total) : Sx('SayOfStepsAnswered4v4c', "{} of {} steps answered", answered, total)) + (why ? '. ' + plainName(why) : '')).slice(0, 400);
const flowNoneSays = handle => Sx('SayAWorkflowsStepsAreTheNotesItLeadsToAndThisNo0fhl', "A workflow's steps are the {notes} it leads to, and this {note} leads to none: write each step as {a note}, then lead to it from the {note} that references {}.", plainName(handle));
const flowStopSays = n => Sx('SayStepWasNotAnsweredSoTheRunEndedThere0bs3', "Step {} was not answered, so the run ended there", n);
// A team (@AITeam): what a part's answer and the lead's answer say of it
const teamPartSays = (n, total, root) => Sx('SayPartOfOfTheTeamsWorkOn2weo', "Part {} of {} of the team's work on {}.", n, total, plainName(root)).slice(0, 300);
const teamLeadSays = (answered, total, names) => (answered === total ? Sx('SayAnsweredWithTheTeamsPartsInViewEachAnsweredB1kmu', "Answered with the team's {} parts in view, each answered by: {}.", total, plainName(names)) : Sx('SayAnsweredWithOfTheTeamsPartsInViewEachAnswere45a0', "Answered with {} of the team's {} parts in view, each answered by: {}. The rest were not answered.", answered, total, plainName(names))).slice(0, 400);
const teamNoneSays = total => Sx('SayNoneOfTheTeamsPartsWasAnsweredSoThisNoteWasN4kas', "None of the team's {} parts was answered, so this {note} was not answered either.", total);
// A ranking (@AIRanking): what the list, each ranking and the sum-up say of it. Each is the value of a mention, so nothing in it reads as a reference
const rankListSays = (n, made, found) => (made && found ? Sx('SayThingsForEveryModelAskedToRankEachASourceOnM17gt', "{} things for every {model} asked to rank, each {a source} on Mench: {} new, {} found there already.", n, made, found) : made ? Sx('SayThingsForEveryModelAskedToRankEachANewSource3xrq', "{} things for every {model} asked to rank, each a new {source} on Mench.", n) : Sx('SayThingsForEveryModelAskedToRankEachASourceFou7nyp', "{} things for every {model} asked to rank, each {a source} found on Mench already.", n)).slice(0, 300);
const rankLeadSays = (why, name, more) => ((why === 'named' ? Sx('SayListedTheThingsToRankTheNoteNamesItFirst5yz9', "{} listed the things to rank: the {note} names it first.", plainName(name)) : why === 'chosen' ? Sx('SayListedTheThingsToRankItIsYour7fzz', "{} listed the things to rank: it is your {}.", plainName(name), plainName(more)) : why === 'next' ? Sx('SayListedTheThingsToRankTheModelThatGoesFirstDi23fk', "{} listed the things to rank: the {model} that goes first did not answer.", plainName(name)) : why === 'only' ? Sx('SayListedTheThingsToRankTheOneModelAsked3mop', "{} listed the things to rank: the one {model} asked.", plainName(name)) : Sx('SayListedTheThingsToRankTheBestScoredOfTheModel0yad', "{} listed the things to rank: the best scored of the {} {models} asked.", plainName(name), more))).slice(0, 300);
const rankSays = (n, of, list) => (n === of ? Sx('SayRankedTheThingsListedIn666i', "Ranked the {} things listed in {}.", of, plainName(list)) : Sx('SayRankedOfTheThingsListedIn12cv', "Ranked {} of the {} things listed in {}.", n, of, plainName(list))).slice(0, 300);
const rankNoneSays = list => Sx('SayGaveNoOrderForTheThingsListedIn2r14', "Gave no order for the things listed in {}.", plainName(list)).slice(0, 300);
const rankSumSays = (k, n, list) => Sx('SaySummedUpFromRankingsOfTheThingsListedInEachP02t6', "Summed up from {} rankings of the {} things listed in {}. Each place is by average place.", k, n, plainName(list)).slice(0, 300);
const rankPlaceSays = (place, n, mean, k) => Sx('SayPlaceOfAverageAcrossRankings262w', "Place {} of {}: average {} across {} rankings", place, n, mean, k);
const rankNothingSays = () => Sx('SayFoundNoSetOfThingsToRankInThisNoteSoEachMode8vjl', "Found no set of things to rank in this {note}, so each {model} asked answers it as any {note}.");
const rankLeftSays = () => Sx('SayLeftOutOfTheRankingTheNoteNamesItAndItIsNotO8nj7', "Left out of the ranking: the {note} names it, and it is not one of the things it asks to rank.");
const fellSays = (from, trouble, name) => Sx('SaySoAnsweredInItsPlace0agt', "{} {}, so {} answered in its place.", from, TROUBLE(trouble), name).replace(/[@#]/g, '').slice(0, 300);
// a budget that is spent, and an answer that crossed four fifths of one
const stretch = which => which === 'day' ? Sx('SayTheLast24Hours3jvl', "the last 24 hours") : which === 'week' ? Sx('SayTheLast7Days6sxn', "the last 7 days") : Sx('SayTheLast30Days0qm1', "the last 30 days");
const overSays = (b, name) => Sx('SayOfSpentInAnsweredByTheLowestCostModelYourKey7far', "{} of {} spent in {}: answered by {}, the lowest cost {model} your keys offer.", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), name).replace(/[@#]/g, '').slice(0, 300);
const nearSays = (which, spent, cap) => Sx('SaySpentOfIn1czi', "{} spent: {} of {} in {}.", pct(spent / cap), money(spent), money(cap), stretch(which)).replace(/[@#]/g, '');
// what an answer that came through a batch says: who made it, what share of the list price it cost, how long it was away
const awaySays = ms => { const min = Math.max(1, Math.round(ms / 60000)); return min === 1 ? Sx('SayAMinute0p0y', "a minute") : min < 90 ? Sx('SayMinutes2lp1', "{} minutes", min) : Sx('SayHours4y4x', "{} hours", Math.round(min / 6) / 10); };
const batchSays = (who, share, ms) => Sx('SayAnsweredThroughTheBatchServiceOfAtOfListPric5kej', "Answered through the batch service of {}, at {} of list price. It came back after {}.", who, pct(share), awaySays(ms)).replace(/[@#]/g, '').slice(0, 300);
// what a member is told of a batch: sent, and what became of one that did not come back
const sentSays = who => Sx('SaySentToTheBatchServiceOfTheAnswerIsWrittenWhe8kgo', "Sent to the batch service of {}. The answer is written when the batch comes back: most often within the hour, always within a day", who);
const lostSays = (who, why) => why === 'late' ? Sx('SayTheBatchSentToDidNotComeBackWithinADaySoItWa81tp', "The batch sent to {} did not come back within a day, so it was let go. Ask again", who) : why === 'gone' ? Sx('SayTheConnectionThatSentABatchToIsNoLongerThere6pb7', "The {connection} that sent a batch to {} is no longer there, so its answer was not fetched", who) : Sx('SayTheBatchSentToCameBackWithoutAnAnswerAskAgai29ki', "The batch sent to {} came back without an answer. Ask again", who);
// what a member is told when nothing is asked. `profile`: what the ledger calls @AIHarness at this moment
// (`profile`: what the ledger calls AI Settings, where the budget is raised)
const spentSays = (b, profile) => Sx('SayYourAIBudgetIsSpentOfInNothingMoreIsAskedUnt1g3o', "Your AI budget is spent: {} of {} in {}. Nothing more is asked until that stretch of time moves on, or you raise the budget on {}", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), profile || 'AI Settings');
// one app or one model past the limit its member set on it (AI Settings): it is not asked. `what`: its name; `field`: the limit's name on the ledger
const limitSays = (what, spent, cap, field) => Sx('SayNotAskedOfItHasCostInTheLast30DaysPastTheLim031l', "Not asked of {}: it has cost {} in the last 30 days, past the limit of {} you set on it ({}).", plainName(what), money(spent), money(cap), plainName(field)).slice(0, 300);
// a spend alert (AI Settings): the subject and the lines of the email. `rows`: [{ what, share, spent, cap, which }] passed by one answer
const alertTitle = rows => Sx('SayYourAISpendingHasPassedOf3xv2', "Your AI spending has passed {} of {}", pct(rows[0].share), plainName(rows[0].what)).slice(0, 150);
const alertLine = r => Sx('SayOfInPast73m6', "{}: {} of {} in {}, past {}.", plainName(r.what), money(r.spent), money(r.cap), stretch(r.which), pct(r.share));
const alertFoot = (app, at) => Sx('SayYouGetThisEmailBecauseYouChoseAISpendAlertsO54rn', "You get this email because you chose {AI Spend Alerts} on {}: {}. Choose none there and nothing more is sent.", plainName(app), at);
const noneSays = handle => Sx('SayConnectAnAIModelWithYourOwnKeyFirstChoosesAm6tyq', "Connect {an AI model} with your own key first: @{} chooses among the {models} you have connected", handle);

// ---- the fixed rules behind the settings (ai.js reads a member's choices and asks these) ----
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
// What is wrong with quiet hours as they were typed, said where they are typed (profiles.js), so none are kept that do nothing
const quietWrong = (value, name) => { const zone = (/\s([A-Za-z][A-Za-z0-9_+\-/]{1,60})\s*$/.exec(String(value ?? '')) || [])[1];
  return !quietOf(value) ? Sx('SayIsTwoTimesOfTheDayAndATimeZoneSuchAs2200070052se', "{} is two times of the day and a time zone, such as 22:00-07:00 America/Vancouver", name) : zone && !zoneOk(zone) ? Sx('SayNamesATimeZoneNobodyKnowsWriteOneSuchAsAmeri63rs', "{} names a time zone nobody knows, {}: write one such as America/Vancouver", name, zone) : ''; };
/* ---- a member's settings, and what one note says over them ----
   A setting is its member's link to a source and holds for every note. A note that references the same source says it for
   that note alone, and what the note says holds over the setting: of two choices of one field it references, the one it
   says last. A budget for a day, a week or a month, what happens when one is spent, who may ask, the quiet hours and the
   guardrails are not among them: they hold whatever a note says. A note written through a key or by an agent may only ask
   for less than its member allows: a lower cost, fewer models, less through a connection, fewer pictures.
     ANY_NOTE   the fields a note may say for itself, each a choice of one: its choices in their order, by the handles they were born with;
                and AMOUNTS, the two numbers
     TWINS      two commands older than the setting they are: Deep Thinking is High, Quick Answer is Low */
const ANY_NOTE = { airouting: 'routebalanced routelowestcost routebestquality routemypicks', aifallback: 'fallbackon fallbackoff', airesponsedelay: 'delayinstant delay5seconds delay10seconds delay30seconds',
  aianswerlength: 'answerlengthshort answerlengthstandard answerlengthlong', aireasoningeffort: 'effortofthemodel effortlow effortmedium efforthigh', aianswertimeout: 'timeoutusual timeout2minutes timeout1minute timeout30seconds',
  airetry: 'retryoff retryonce', aiactions: 'actionsasconnections actionsreadonly actionsoff', aimedia: 'mediaall mediapictures medianone', aiansweremail: 'answeremailoff answeremailon', aiconnectionsline: 'connectionslineon connectionslineoff', aifollowups: 'followupson followupsoff' };
const AMOUNTS = ['aibudgetanswer', 'aimaxmodels'], TWINS = { deepthinking: 'efforthigh', quickanswer: 'effortlow' };
const FIELD_OF = new Map(Object.entries(ANY_NOTE).flatMap(([field, choices]) => choices.split(' ').map((h, at) => [h, { field, at }])));      // a choice, by the handle it was born with → its field, and its place there
for (const [twin, h] of Object.entries(TWINS)) FIELD_OF.set(twin, FIELD_OF.get(h));
const LESS = new Set(['aiactions', 'aimedia', 'aifollowups']);      // of these fields each choice allows less than the one before it
const CHOSEN = [...new Set([...FIELD_OF.keys(), ...AMOUNTS, 'aibudgetdaily', 'aibudgetweekly', 'aibudgetmonthly', 'budgetcheapest', 'ailoopevery', 'alertathalf', 'alertat80', 'alertatspent', 'askedbysiteandloops', 'askedbysiteonly', 'aiquiethours', 'batchforloops', 'costhidden'])];      // everything read of a member, by the handle it was born with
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
    alerts: [[0.5, B.alertHalf], [0.8, B.alert80], [1, B.alertSpent]].filter(([, h]) => on(h)).map(([share]) => share),      // the shares of a budget an email is sent at (@AISpendAlerts)
    over: on(B.cheapest) ? 'cheapest' : 'stop', answer: most(B.answerCap), loopEvery: own(B.loopEvery), lead,
    delay: on(B.delay30) ? 30 : on(B.delay10) ? 10 : on(B.delay5) ? 5 : 0,      // seconds between a post and its answer (@AIResponseDelay)
    length: on(B.lengthShort) ? 'short' : on(B.lengthLong) ? 'long' : 'standard', effort: on(B.effortHigh) ? 'high' : on(B.effortMedium) ? 'medium' : on(B.effortLow) ? 'low' : '',
    timeout: on(B.timeout30) ? 30 : on(B.timeout1) ? 60 : on(B.timeout2) ? 120 : 0, retry: on(B.retryOnce), followUps: !on(B.followUpsOff),
    askedBy: on(B.askedBySite) ? 'site' : on(B.askedByLoops) ? 'loops' : 'all', maxModels: models && models >= 1 ? Math.floor(models) : null, quiet: words(B.quiet),
    actions: on(B.actionsOff) ? 'off' : on(B.actionsRead) ? 'read' : 'connections', media: on(B.mediaNone) ? 'none' : on(B.mediaPictures) ? 'pictures' : 'all', batchLoops: on(B.batchLoops), email: on(B.answerEmail), showCost: !on(B.costHidden),
    line: !on(B.lineOff),                                    // whether every answer is told their connections (@AIConnectionsLine): told where nothing is chosen
    inNote: { answer: amounts.get(B.answerCap) || null, maxModels: amounts.get(B.maxModels) || null } };      // what the note itself says, for the words that say why
}
// a number as a member writes one: "2.50", "$2.50", "US$ 1,200", "3 models". Null where it does not begin with one
const number = v => { const m = /^\s*(?:US)?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?!\d|[.,]\d)/i.exec(String(v ?? '')), n = m ? Number(m[1].replace(/,/g, '')) : NaN; return Number.isFinite(n) && n > 0 ? n : null; };
// ...and as it stands after a reference in a note: an amount of money is the number alone ("10 cents" is not 10 dollars)
const amountOf = (born, v) => born === BORN.answerCap && !/^\s*(?:US)?\$?\s*[\d.,]+\s*$/i.test(String(v ?? '')) ? null : number(v);
// What a model is asked with, from what its member chose: the room for its answer (in tokens; a model that thinks hard is
// given the room a long answer is, since its thinking is counted with its words), how hard it is asked to think, and how
// long it is waited for. Only what was chosen is here: with nothing chosen it is {}, and every service asks as it does (ai.js, ROOM).
const ROOM = 32000, WAITS = { 120: 120000, 60: 60000, 30: 30000 };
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
/* What a @FailedAnswer link says, in its value: the model, the kind of
   trouble, and, where its service had begun, what that took: the tokens read, the tokens written, and what they cost in US
   dollars ("-" where the ledger has no price for that model). `took`: { input, output, cost }. */
const stopSays = (model, kind, took = null) => [String(model || '').replace(/\s+/g, '') || '-', kind, ...(took ? [Math.round(Number(took.input) || 0), Math.round(Number(took.output) || 0), took.cost === null || took.cost === undefined ? '-' : String(Math.round(took.cost * 1e6) / 1e6)] : [])].join(' ').slice(0, 200);
const stopRead = value => { const v = String(value || '').trim(), m = /^(?:(.*) )?(\S+) (\d+) (\d+) ([\d.]+|-)$/.exec(v) || /^(?:(.*) )?(\S*)$/.exec(v) || [];
  return { model: m[1] && m[1] !== '-' ? m[1] : '', why: m[2] || '', took: m[3] === undefined ? null : { input: Number(m[3]), output: Number(m[4]), cost: m[5] === '-' ? null : Number(m[5]) } }; };
// The most models one post is answered by (@AIMaxModels): the best scored among those asked, in the order they were asked
// among equals; one with no score after every one that has one. `scoreOf(item)` is a number or null.
const most = (list, n, scoreOf) => { const cap = Math.floor(Number(n)); if (!(cap >= 1) || list.length <= cap) return { kept: list, left: [] };
  const ranked = list.map((x, i) => ({ x, i, s: scoreOf(x) })).sort((a, b) => (b.s === null || b.s === undefined ? -Infinity : Number(b.s)) - (a.s === null || a.s === undefined ? -Infinity : Number(a.s)) || a.i - b.i);
  const keep = new Set(ranked.slice(0, cap).map(r => r.i)); return { kept: list.filter((x, i) => keep.has(i)), left: list.filter((x, i) => !keep.has(i)) }; };
// Whether a post asks its member's AI apps at all, by how it was written (@WhatMayAskMyAI; a loop asks with its own post at
// each run, ai.js is handed `viaLoop` for it) and by their quiet hours:
// '' where it does, else the handle, as it was born, of the field that says it does not
const mayAsk = (set, me, at = new Date()) => { const s = set || {}, key = !!(me && me.viaKey), loop = !!(me && me.viaLoop);
  if ((key && (s.askedBy === 'loops' || s.askedBy === 'site')) || (loop && s.askedBy === 'site')) return BORN.askedBy;
  if (key || loop) { const quiet = quietOf(s.quiet, at); if (quiet && quiet.now) return BORN.quiet; }
  return ''; };
// the email an answer sends its asker (@AIAnswerNotifications): who answered, the answer's title, where it is, and why they were written to
const answerMailTitle = by => Sx('SayAnsweredYourNote5s6q', "{} answered your {note}", plainName(by)).slice(0, 150);
const answerMailFoot = (field, app, at) => Sx('SayYouGetThisEmailBecauseYouChoseOnChooseOtherw0iek', "You get this email because you chose {} on {}: {}. Choose otherwise there and nothing more is sent.", plainName(field), plainName(app), at);
const askedBySays = (field, loop) => (loop ? Sx('SayNotAskedInYourProfileSaysARunOfALoopAsksNoAI9s2a', "Not asked: {} in your profile says a run of {a loop} asks no {AI model}.", plainName(field)) : Sx('SayNotAskedInYourProfileSaysANoteWrittenThrough8z5r', "Not asked: {} in your profile says {a note} written through a key or by {an agent} asks no {AI model}.", plainName(field))).slice(0, 300);
const quietSays = (field, hours) => Sx('SayNotAskedItIsInsideYourWhenOnlyANoteYouWriteY3yka', "Not asked: it is inside your {} ({}), when only {a note} you write yourself asks {an AI model}.", plainName(field), String(hours || '')).slice(0, 300);
const mostSays = (field, asked, of, inNote) => (inNote ? Sx('SayOfTheModelsThisNoteAsksAnsweredTheBestScored4o1c', "{} of the {} {models} this {note} asks answered, the best scored among them: it says so itself ({}).", asked, of, plainName(field)) : Sx('SayOfTheModelsThisNoteAsksAnsweredTheBestScored4wd2', "{} of the {} {models} this {note} asks answered, the best scored among them: {} in your profile says so.", asked, of, plainName(field))).slice(0, 300);
const mediaSays = (field, video) => (video ? Sx('SayNoVideoWasMadeInYourProfileSaysNoneIs89p0', "No video was made: {} in your profile says none is.", plainName(field)) : Sx('SayNoPictureWasMadeInYourProfileSaysNoneIs5b63', "No picture was made: {} in your profile says none is.", plainName(field))).slice(0, 300);
module.exports = { stopSays, stopRead, settings, number, amountOf, ANY_NOTE, CHOSEN, FIELD_OF, TWINS, AMOUNTS, offRecordSays, answerMailTitle, answerMailFoot, quietOf, quietWrong, asking, lengthRule, retries, RETRY_WAIT, most, mayAsk, askedBySays, quietSays, mostSays, mediaSays, turn, turns, limitSays, alertTitle, alertLine, alertFoot, stretch, ASKS, rankListSays, rankLeadSays, rankSays, rankNoneSays, rankSumSays, rankPlaceSays, rankNothingSays, rankLeftSays, sandboxNoneSays, sandboxBatchSays, flowNoneSays, flowStepSays, flowRunSays, flowStopSays, sharedSpentSays, sharedOwnerSays, teamPartSays, teamLeadSays, teamNoneSays, BORN, neverSays, capSays, capNoneSays, maskSays, heldTitle, heldSays, heldLine, heldTalk, batchSays, sentSays, lostSays, money, autoSays, fellSays, overSays, nearSays, spentSays, noneSays };
