// The harness: what makes Mench a place to run any AI well, kept wholly in the Mench protocol: nothing
// is added but entities, intents and the links between them, and everything is a dynamic profile, kept on Mench.
//
// So nothing here is a table or a setting of the server. Everything below is an entity on Mench, found by the handle it
// was born with, and an administrator may rename, reorder or take it away:
//
//   @Auto                   an entity under @AIApps. An intent that references it is answered by one model, chosen by fixed
//                           rules among the AI apps its writer connected (apps/5705432.js). Choosing spends no tokens
//   @AIHarness              a profile, as every dynamic profile is (apps/42145.js): what a member is asked about how their
//                           AI apps work for them. Its fields, each answered in the editor that draws every profile:
//     @AIRouting            one choice: @RouteBalanced, @RouteLowestCost, @RouteBestQuality. The member is placed under one
//     @AIFallback           one choice: @FallbackOn, @FallbackOff. Whether another connected app answers when one cannot
//     @AIBudgetFor24Hours   a number: US dollars their answers may cost in any 24 hours. The value of their link under it
//     @AIBudgetFor30Days    a number: US dollars their answers may cost in any 30 days
//     @AIBudgetSpent        one choice: @BudgetStop, @BudgetCheapest. What happens once a budget is spent
//
//   @OpenRouter             an entity under @AIApps: the models of every maker through one key (apps/3467924.js)
//   @AIAppProfile           a profile every AI app takes (the entities under @AIApps), drawn in an app's editor for an
//                           administrator. Its fields:
//     @AIEndpoint           a link: the address the app is spoken to at, as OpenAI's Chat Completions are. Any service
//                           that speaks them becomes an AI app by adding an entity under @AIApps and typing this
//     @AIEndpointOwn        a flag: each member gives the address of a service of their own when they connect
//     @AIKeyPage            a link: the page where a key of this maker is made
//     @AILargestPicture, @AILargestQuestion     in MB: the largest picture it is sent, and the most the pictures and
//                           videos of one question may come to. @AIPictureKinds: the kinds of picture it reads
//   @OpenAICompatible       an entity under @AIApps, placed under @AIEndpointOwn
//   @CachedInputTokens, @CacheWriteTokens     counts under @AIUsage: the part of an answer's input its maker read from
//                           its cache, and the part it wrote to it. An answer says them beside its other counts
//   @CachedInputPrice, @CacheWritePrice       price lists under @USDollars, as @InputPrice is: the value of the link
//                           that lists a version is its price for a million of those tokens
//   @Batch                  an entity under @AIApps. Referenced beside an AI app in an intent that can wait, the answer comes
//                           through the maker's batch service, for less. The apps that can are the entities placed under
//                           @Batch, each with the share of its list price a batch costs as the value of that link
//   @BatchRun               a list (listed.js): an intent stands on it while its batch is at the maker, put there for the member.
//                           Its number is the AI app, its value the model and the maker's id for the batch. It is taken
//                           off the moment the batch comes back and is answered
//   @ContextDepth           a field of @AIHarness: how far what an intent references is followed, and how much of it is told (apps/7723776.context.js)
//   @AnswerSeconds, @ActionRounds   counts under @AIUsage: how long an answer took to come, and how many rounds it
//                           acted through a connection. An answer says them beside its other counts
//   @FailedAnswer           a list: an intent an AI app was asked and did not answer, put there for the member. Its number
//                           is the app, its value the model and the kind of trouble. Never the service's words
//   @BestAnswer             a list: the answer a member picked as the best of those their intent was given. One for each
//                           question
//   @RouteMyPicks           a fourth choice of @AIRouting: the model picked as best most often answers
//
// What the code decides for a member is said where it happened: the answer's lead references @Auto, @AIFallback or a
// budget with the reason after it, as it references @InputTokens with a count. A mention with a value, like any other.
//
// Guardrails (apps/5706500.js). A second profile, @AIGuardrails, for every member:
//   @AIMask                 a field, a choice of several: @MaskKeys, @MaskCards, @MaskEmails, @MaskPhones. What is
//                           replaced by a stand-in before a model sees it, and put back in what comes back
//   @AIMaskWords            a field, text: words of the member's own, masked the same way
//   @AINeverSend            a field, text: an intent that holds one of these words is sent to no AI
//   @AINeverAnswer          a field, text: an answer that holds one is held back
// and two more fields of @AIHarness:
//   @AIBudgetAnswer         a decimal: the most one answer may be taken to cost, in US dollars
//   @AILoopEvery            a decimal: the least minutes between two runs of one of the member's loops
// Each is a fixed test. The answer says what a mask did; an intent that was stopped stands on the list @FailedAnswer, and the
// value of that link names the field that stopped it.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ KeepTheAnswerShort: {}, GiveTheAnswerRoom: {} });      // what a model is told, as Mench has it
const numbers = require('../numbers'), { made: kept } = require('../memory'), { tree, lists, usual: usuals } = require('../entities'), { INCLUDE, DATA_SINGLE } = require('../ids');


// The limits on one AI app and on one model. A member may set one for any app or model, so neither is a field of the profile:
// each is said of the member (listed.js), the app or the model its number and the most its answers may cost in any 30 days its value,
// in US dollars at list price. A new one replaces the one before; taken back, there is no limit. Private, as a draft is.
// Six more. No keyword and no phrase decides anything: where one did, an entity says it, so that what the code does and what a page
// shows go by the same entity of Mench. Each stands where a test on the words of an intent stood until that day. The tests are gone (apps/5705432.js, server.js
// loopBrief): the reference asks, and nothing else does.
//   @DeepThinking, @QuickAnswer            how heavy @Auto takes an intent to be. Words such as analyze or translate decided it
//   @WebSearch, @MakePicture, @MakeVideo   what the model @Auto chooses must be able to do. Words such as latest or draw decided it
//   @EmailAnswer                           a loop's answer is emailed. The word email in the loop's own words decided it
const ASKS = { deepthinking: 'deep', quickanswer: 'quick', websearch: 'web', makepicture: 'draws', makevideo: 'films' };      // what apps/3467924.js is told an intent asks, by the handle each command was born with
// every handle above, as it was born: what apps/3467924.js looks up
const BORN = { profile: 'aiharness', auto: 'auto', balanced: 'routebalanced', lowest: 'routelowestcost', best: 'routebestquality', picks: 'routemypicks', seconds: 'answerseconds', rounds: 'actionrounds', failed: 'failedanswer', bestAnswer: 'bestanswer', fallback: 'aifallback', fallbackOff: 'fallbackoff',
  day: 'aibudgetdaily', week: 'aibudgetweekly', month: 'aibudgetmonthly', alerts: 'aispendalerts', appBudget: 'aiappbudget', modelBudget: 'aimodelbudget', spent: 'aibudgetspent', cheapest: 'budgetcheapest', endpoint: 'aiendpoint', endpointOwn: 'aiendpointown', keyPage: 'aikeypage', largestPicture: 'ailargestpicture', largestQuestion: 'ailargestquestion', pictureKinds: 'aipicturekinds', batch: 'batch', batchRun: 'batchrun',
  lengthShort: 'answerlengthshort', lengthLong: 'answerlengthlong', effortLow: 'effortlow', effortMedium: 'effortmedium', effortHigh: 'efforthigh',
  answerEmail: 'answeremailon', answerEmailField: 'aiansweremail', costHidden: 'costhidden',
  retryOnce: 'retryonce', followUpsOff: 'followupsoff', askedByLoops: 'askedbysiteandloops', askedBySite: 'askedbysiteonly', askedBy: 'aiaskedby', maxModels: 'aimaxmodels', quiet: 'aiquiethours',
  actionsRead: 'actionsreadonly', actionsOff: 'actionsoff', keepsNothing: 'keepnothingaireads', line: 'aiconnectionsline', lineOff: 'connectionslineoff', mediaPictures: 'mediapictures', mediaNone: 'medianone', media: 'aimedia', batchLoops: 'batchforloops', contextAll: 'contextall', contextEntities: 'contextsources',
  answerCap: 'aibudgetanswer', loopEvery: 'ailoopevery', guard: 'aiguardrails', team: 'aiteam', billedTo: 'aibilledto', flow: 'aiworkflow', flowRun: 'workflowrun', sandbox: 'codesandbox', runs: 'coderuns', rank: 'airanking', things: 'rankedthings', lead: 'aiorchestrator', commands: 'aicommands', emails: 'emailanswer' };
// One question's turn among its member's questions of the hour (apps/3467924.js). `take` counts a question against the hour and
// says whether there was room. It is called the first time the turn is asked for, and what it said then is what every
// later asking is told. So an intent asked of forty-four models, done in ten steps or ranked by every version is counted
// once, and either all of what it sets off may be asked or none of it.
const turn = take => { let got = null; return () => (got === null ? (got = !!take()) : got); };
// Turns. An intent asked of every model version has some forty answers read Mench at one moment and, as they come back,
// write a hundred intents and more at another. All of it went through the eight connections the pages read through, so for
// about a minute pages waited. What many answers do to Mench at once is done by a few at a time, in the order they
// came. `most` hold a turn; the rest wait in line. take() resolves with what gives the turn back (giving twice counts
// once); run(work) takes a turn for one piece of work and gives it back however the work ends. Waiting for a model holds
// no turn: only reading and writing do (apps/3467924.js).
const turns = most => {
  let busy = 0, longest = 0; const line = [];
  const next = () => { while (busy < (typeof most === 'function' ? most() : most) && line.length) { busy++; line.shift()(); } };
  const take = () => new Promise(go => { const since = Date.now();
    line.push(() => { longest = Math.max(longest, Date.now() - since); let given = false; go(() => { if (given) return; given = true; busy--; next(); }); });
    next(); });
  const run = async work => { const give = await take(); try { return await work(); } finally { give(); } };
  return { take, run, most, busy: () => busy, waiting: () => line.length, longest: () => { const ms = longest; longest = 0; return ms; } };      // longest: the longest wait for a turn since it was last asked
};
// what an intent asks of the model that answers it, by the command it references: the handle a command was born with → what apps/5705432.js is told

/* ---------- what an answer says of a choice made for its member: each the value of a mention on its lead ---------- */
const money = x => 'US$' + (x >= 1 ? (Math.round(x * 100) / 100).toFixed(2) : x >= 0.01 ? (Math.round(x * 1000) / 1000).toFixed(3) : (Math.round(x * 100000) / 100000).toFixed(5).replace(/0+$/, '').replace(/\.$/, '.0'));
const pct = share => Math.round(share * 100) + '%';
// the test that weighed the intent, as a sentence (route.weigh)
// (the name a command was born with, where Mench's own name for it today was not handed along)
const weightSays = (w, tree) => ({
  deep: Sx('SayTheIntentIsHeavyItReferences08ov', "The {intent} is heavy: it references {}.", plainName(w.by || 'DeepThinking')), quick: Sx('SayTheIntentIsLightItReferences5dt5', "The {intent} is light: it references {}.", plainName(w.by || 'QuickAnswer')),
  acts: Sx('SayTheIntentIsHeavyItActsThroughAConnection9zgz', "The {intent} is heavy: it acts through {a connection}."), tree: Sx('SayTheIntentIsHeavyItStartsATreeOfIntents0fdv', "The {intent} is heavy: it starts a tree of {} {intents}.", tree), long: Sx('SayTheIntentIsHeavyItIsLong2a58', "The {intent} is heavy: it is long."),
  video: Sx('SayTheIntentIsHeavyItShowsAVideo84e1', "The {intent} is heavy: it shows a video."), code: Sx('SayTheIntentIsHeavyItHoldsCode7cbf', "The {intent} is heavy: it holds code."),
  short: Sx('SayTheIntentIsLightItIsShort38fd', "The {intent} is light: it is short.") })[w.why] || Sx('SayTheIntentIsOfStandardWeight60p6', "The {intent} is of standard weight.");
const needSays = kept => kept.map(k => ({ video: Sx('SayWatchesVideo5pah', "watches video"), films: Sx('SayMakesVideo9sxv', "makes video"), draws: Sx('SayMakesPictures1shz', "makes pictures"), web: Sx('SaySearchesTheWeb84zs', "searches the web"), code: Sx('SayRunsCode0y9g', "runs code") })[k]).filter(Boolean);
// Why @Auto chose this model: a line or two, with nothing in it an intent would read as a reference. `label`: what
// Mench calls the member's choice of routing at this moment (the option's name, which is its to change).
function autoSays(r, w, name, tree, label) {
  const cost = r.cost === null || r.cost === undefined ? '' : ' ' + Sx('SayAboutForThisAnswer9j8t', "About {} for this answer.", money(r.cost)), can = needSays(r.kept);
  const narrowed = (can.length ? ' ' + Sx('SayKeptToTheModelsThatCanDoWhatTheIntentNeeds33o0', "Kept to the {models} that can do what the {intent} needs: {}.", can.join(', ')) : '')
    + (r.capped && r.capped.out ? ' ' + (r.capped.out === 1 ? Sx('SayOneMoreWouldCostOverTheYouAllowForOneAnswerA54br', "One more would cost over the {} you allow for one answer, and was left out.", money(r.capped.cap)) : Sx('SayMoreWouldCostOverTheYouAllowForOneAnswerAndW7yeo', "{} more would cost over the {} you allow for one answer, and were left out.", r.capped.out, money(r.capped.cap))) : '');
  const byPicks = r.picked ? (r.picked.kind ? Sx('SayIsTheModelYouPickedAsBestMostOftenOnIntentsT7wua', "{}: {} is the {model} you picked as best most often on {intents} that begin with {}: {} of your {} picks there.", label, name, r.picked.kind, r.picked.times, r.picked.of)
    : Sx('SayIsTheModelYouPickedAsBestMostOftenOfYourPick1rmx', "{}: {} is the {model} you picked as best most often: {} of your {} picks.", label, name, r.picked.times, r.picked.of)) : '';
  if (byPicks) return (byPicks + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const how = r.among === 1 ? Sx('SayIsTheOneModelYourKeysOffer645k', "{}: {} is the one {model} your keys offer.", label, name)
    : !r.priced ? Sx('SayNoneOfTheModelsYourKeysOfferHasAPriceOnMench9tye', "{}: none of the {} {models} your keys offer has a price on {Mench}, so {}, the best listed, answers.", label, r.among, name)
    : r.policy === 'lowest' ? Sx('SayIsTheLowestCostOfTheModelsYourKeysOffer2m64', "{}: {} is the lowest cost of the {} {models} your keys offer.", label, name, r.among)
    : r.policy === 'best' ? Sx('SayIsTheBestScoredOfTheModelsYourKeysOffer9pwm', "{}: {} is the best scored of the {} {models} your keys offer.", label, name, r.among)
    : r.within === 1 ? Sx('SayIsTheOneModelOfTheYourKeysOfferThatScoresAtL2bkd', "{}: {} is the one {model} of the {} your keys offer that scores at least {} of the best.", label, name, r.among, pct(r.share)) + ' ' + weightSays(w, tree)
    : Sx('SayIsTheLowestCostOfTheModelsThatScoreAtLeastOf4c0d', "{}: {} is the lowest cost of the {} {models} that score at least {} of the best, among the {} your keys offer.", label, name, r.within, pct(r.share), r.among) + ' ' + weightSays(w, tree);
  return (how + narrowed + cost).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 400);
}
// what the answer stands in for, and why the first did not answer
const TROUBLE = t => t === 'credit' ? Sx('SayWasOutOfCredit2dld', "was out of credit") : t === 'busy' ? Sx('SayWasTakingNoMoreRequests082q', "was taking no more requests") : t === 'key' ? Sx('SayDidNotAcceptItsKey00pm', "did not accept its key") : Sx('SayDidNotAnswer9isv', "did not answer");
// Guardrails (apps/5706500.js): what a rule that stopped or changed something says. `field` is the rule's name as Mench has it.
const plainName = t => String(t ?? '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim();
const neverSays = (who, word, field) => Sx('SayNotSentToTheIntentOrOneItAnswersOrLeadsToHol4xp2', "Not sent to {}: the {intent}, or one it answers or leads to, holds “{}”, and {} in your {profile} says such {an intent} is sent to no {AI model}.", plainName(who), plainName(word).slice(0, 80), plainName(field)).slice(0, 400);
const capSays = (who, cost, cap, field, inIntent) => (inIntent ? Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh4rrf', "Not asked of {}: this answer is taken to cost about {}, more than the {} this {intent} allows for one answer ({}).", plainName(who), money(cost), money(cap), plainName(field)) : Sx('SayNotAskedOfThisAnswerIsTakenToCostAboutMoreTh33xw', "Not asked of {}: this answer is taken to cost about {}, more than the {} that {} in your {profile} allows for one answer.", plainName(who), money(cost), money(cap), plainName(field))).slice(0, 400);
const capNoneSays = (cap, least, field) => Sx('SayNotAskedTheLowestCostModelYourKeysOfferIsTak1wrv', "Not asked: the lowest cost {model} your keys offer is taken to cost about {} for this answer, more than the {} that {} in your {profile} allows for one answer.", money(least), money(cap), plainName(field)).slice(0, 400);
const maskSays = (who, what) => Sx('SayMaskedBeforeSawThisIntent2f98', "Masked before {} saw this {intent}: {}.", plainName(who), plainName(what)).slice(0, 300);
const heldTitle = who => Sx('SayAnAnswerByWasHeldBack4lsy', "An answer by {} was held back", plainName(who));
const heldSays = (word, field) => Sx('SayItHoldsAndInYourProfileSaysAnAnswerToYouNeve27n0', "It holds “{}”, and {} in your {profile} says an answer to you never does. Nothing of it is shown here. Reword the {intent}, or change the list in your {profile}.", plainName(word).slice(0, 80), plainName(field));
const heldLine = word => Sx('SayHeldBackTheAnswerHolds387n', "Held back: the answer holds \u201c{}\u201d.", plainName(word).slice(0, 80));
const heldTalk = (word, field) => Sx('SayTheAnswerWasNotSentItHoldsAndInTheProfileOfT4x55', "The answer was not sent: it holds “{}”, and {} in the {profile} of the assistant's {member} says an answer never does.", plainName(word).slice(0, 80), plainName(field));
// A key shared with a space does not answer once a budget is spent: the space's own, or that of the member whose key it is
const sharedSpentSays = (space, b) => Sx('SayNotAskedHasSpentItsAIBudgetOfInItsMakerSetsI8kkj', "Not asked: {} has spent its AI budget, {} of {} in {}. Its maker sets it in the {space}'s {profile}.", plainName(space), money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which)).slice(0, 400);
const sharedOwnerSays = space => Sx('SayNotAskedTheMemberWhoseKeySharesHasSpentTheir79xg', "Not asked: the {member} whose key {} shares has spent their own AI budget.", plainName(space)).slice(0, 300);
// An agent that was given an AI model (apps/7694826.js) answers whoever asks it with that, until it cost what it may, or until one person asked as often as one may in a day
const givenSpentSays = (agent, b) => Sx('SayHasUsedUpItsAIBudgetForOfConnectAnAIModelOfY9cwo', "{} has used up its AI budget for {}, {} of {}. Connect {an AI model} of your own and it answers at once.", plainName(agent), stretch(b.which), money(b.spent[b.which]), money(b.caps[b.which])).slice(0, 400);
const givenOwnerSays = agent => Sx('SayWhoeverPaysForHasSpentTheirOwnAIBudgetConnec32pr', "Whoever pays for {} has spent their own AI budget. Connect {an AI model} of your own and it answers at once.", plainName(agent)).slice(0, 300);
const givenDaySays = (agent, n) => Sx('SayGivesEachPersonAnswersADayAndYouHaveHadYours32si', "{} gives each person {} answers a day, and you have had yours. Ask again tomorrow, or connect {an AI model} of your own.", plainName(agent), n).slice(0, 300);
// The code sandbox: an app whose maker has none is asked without it, and its member is told
const sandboxNoneSays = who => Sx('SayHasNoSandboxThisSiteCanAskForSoItAnsweredWit434a', "{} has no sandbox this {site} can ask for, so it answered without running code.", plainName(who));
const sandboxBatchSays = () => Sx('SayAnAnswerThatWaitsInABatchRunsNoCode106o', "An answer that waits in {a batch} runs no code.");
// A workflow (apps/5706747.js): what an answer or a task says of the step it came of, and why a workflow did nothing
const flowStepSays = (n, total, title, root) => Sx('SayStepOfOfTheWorkflow5rio', "{Step} {} of {} of the workflow {}: {}.", n, total, plainName(root).slice(0, 100), plainName(title).slice(0, 100)).slice(0, 320);
const flowWaitsSays = () => Sx('SayItHasStepsThatMakeSendOrChangeSomethingSoPub4hlo', "It has {steps} that make, send or change something, so publishing it ran nothing. {Reply} to it, or press Run on its page");
const flowNoneSays = handle => Sx('SayAWorkflowsStepsAreTheIntentsItLeadsToAndThis80r7', "A workflow's {steps} are the {intents} it leads to, and this {intent} leads to none: write each {step} as {an intent}, then lead to it from the {intent} that references {}.", plainName(handle));
const flowStopSays = n => Sx('SayStepWasNotAnswered6oy7', "{step} {} was not answered", n);
// A team (@AITeam): what a part's answer and the lead's answer say of it
const teamPartSays = (n, total, root) => Sx('SayPartOfOfTheTeamsWorkOn2weo', "Part {} of {} of the team's work on {}.", n, total, plainName(root)).slice(0, 300);
const teamLeadSays = (answered, total, names) => (answered === total ? Sx('SayAnsweredWithTheTeamsPartsInViewEachAnsweredB1kmu', "Answered with the team's {} parts in view, each answered by: {}.", total, plainName(names)) : Sx('SayAnsweredWithOfTheTeamsPartsInViewEachAnswere45a0', "Answered with {} of the team's {} parts in view, each answered by: {}. The rest were not answered.", answered, total, plainName(names))).slice(0, 400);
const teamNoneSays = total => Sx('SayNoneOfTheTeamsPartsWasAnsweredSoThisIntentWa8htx', "None of the team's {} parts was answered, so this {intent} was not answered either.", total);
// A ranking (@AIRanking): what the list, each ranking and the sum-up say of it. Each is the value of a mention, so nothing in it reads as a reference
const rankListSays = (n, made, found) => (made && found ? Sx('SayThingsForEveryModelAskedToRankEachAnEntityOn7avm', "{} things for every {model} asked to rank, each {an entity} on {Mench}: {} new, {} found there already.", n, made, found) : made ? Sx('SayThingsForEveryModelAskedToRankEachANewEntity75z3', "{} things for every {model} asked to rank, each a new {entity} on {Mench}.", n) : Sx('SayThingsForEveryModelAskedToRankEachAnEntityFo54q2', "{} things for every {model} asked to rank, each {an entity} found on {Mench} already.", n)).slice(0, 300);
const rankLeadSays = (why, name, more) => ((why === 'named' ? Sx('SayListedTheThingsToRankTheIntentNamesItFirst77m9', "{} listed the things to rank: the {intent} names it first.", plainName(name)) : why === 'chosen' ? Sx('SayListedTheThingsToRankItIsYour7fzz', "{} listed the things to rank: it is your {}.", plainName(name), plainName(more)) : why === 'next' ? Sx('SayListedTheThingsToRankTheModelThatGoesFirstDi23fk', "{} listed the things to rank: the {model} that goes first did not answer.", plainName(name)) : why === 'only' ? Sx('SayListedTheThingsToRankTheOneModelAsked3mop', "{} listed the things to rank: the one {model} asked.", plainName(name)) : Sx('SayListedTheThingsToRankTheBestScoredOfTheModel0yad', "{} listed the things to rank: the best scored of the {} {models} asked.", plainName(name), more))).slice(0, 300);
const rankSays = (n, of, list) => (n === of ? Sx('SayRankedTheThingsListedIn666i', "Ranked the {} things listed in {}.", of, plainName(list)) : Sx('SayRankedOfTheThingsListedIn12cv', "Ranked {} of the {} things listed in {}.", n, of, plainName(list))).slice(0, 300);
const rankNoneSays = list => Sx('SayGaveNoOrderForTheThingsListedIn2r14', "Gave no order for the things listed in {}.", plainName(list)).slice(0, 300);
const rankSumSays = (k, n, list) => Sx('SaySummedUpFromRankingsOfTheThingsListedInEachP02t6', "Summed up from {} rankings of the {} things listed in {}. Each place is by average place.", k, n, plainName(list)).slice(0, 300);
const rankPlaceSays = (place, n, mean, k) => Sx('SayPlaceOfAverageAcrossRankings262w', "Place {} of {}: average {} across {} rankings", place, n, mean, k);
const rankNothingSays = () => Sx('SayFoundNoSetOfThingsToRankInThisIntentSoEachMo4fwj', "Found no set of things to rank in this {intent}, so each {model} asked answers it as any {intent}.");
const rankLeftSays = () => Sx('SayLeftOutOfTheRankingTheIntentNamesItAndItIsNo2v85', "Left out of the ranking: the {intent} names it, and it is not one of the things it asks to rank.");
const fellSays = (from, trouble, name) => Sx('SaySoAnsweredInItsPlace0agt', "{} {}, so {} answered in its place.", from, TROUBLE(trouble), name).replace(/[@#]/g, '').slice(0, 300);
// a budget that is spent, and an answer that crossed four fifths of one
const stretch = which => which === 'day' ? Sx('SayTheLast24Hours3jvl', "the last 24 hours") : which === 'week' ? Sx('SayTheLast7Days6sxn', "the last 7 days") : Sx('SayTheLast30Days0qm1', "the last 30 days");
const overSays = (b, name) => Sx('SayOfSpentInAnsweredByTheLowestCostModelYourKey7far', "{} of {} spent in {}: answered by {}, the lowest cost {model} your keys offer.", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), name).replace(/[@#]/g, '').slice(0, 300);
const nearSays = (which, spent, cap) => Sx('SaySpentOfIn1czi', "{} spent: {} of {} in {}.", pct(spent / cap), money(spent), money(cap), stretch(which)).replace(/[@#]/g, '');
// what an answer that came through a batch says: who made it, what share of the list price it cost, how long it was away
const awaySays = ms => { const min = Math.max(1, Math.round(ms / 60000)); return min === 1 ? Sx('SayAMinute0p0y', "a minute") : min < 90 ? Sx('SayMinutes2lp1', "{} minutes", min) : Sx('SayHours4y4x', "{} hours", Math.round(min / 6) / 10); };
const batchSays = (who, share, ms) => Sx('SayAnsweredThroughTheBatchServiceOfAtOfListPric5kej', "Answered through the {batch} service of {}, at {} of list price. It came back after {}.", who, pct(share), awaySays(ms)).replace(/[@#]/g, '').slice(0, 300);
// what a member is told of a batch: sent, and what became of one that did not come back
const sentSays = who => Sx('SaySentToTheBatchServiceOfTheAnswerIsWrittenWhe8kgo', "Sent to the {batch} service of {}. The answer is written when the {batch} comes back: most often within the hour, always within a day", who);
const lostSays = (who, why) => why === 'late' ? Sx('SayTheBatchSentToDidNotComeBackWithinADaySoItWa81tp', "The {batch} sent to {} did not come back within a day, so it was let go. Ask again", who) : why === 'gone' ? Sx('SayTheConnectionThatSentABatchToIsNoLongerThere6pb7', "The {connection} that sent {a batch} to {} is no longer there, so its answer was not fetched", who) : Sx('SayTheBatchSentToCameBackWithoutAnAnswerAskAgai29ki', "The {batch} sent to {} came back without an answer. Ask again", who);
// what a member is told when nothing is asked. `profile`: what Mench calls @AIHarness at this moment
// (`profile`: what Mench calls AI Settings, where the budget is raised)
const spentSays = (b, profile) => Sx('SayYourAIBudgetIsSpentOfInNothingMoreIsAskedUnt1g3o', "Your AI budget is spent: {} of {} in {}. Nothing more is asked until that stretch of time moves on, or you raise the budget on {}", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), profile || Sx('SayAISettings4fwe', "{AI Settings}"));
// one app or one model past the limit its member set on it (AI Settings): it is not asked. `what`: its name; `field`: the limit's name on Mench
const limitSays = (what, spent, cap, field) => Sx('SayNotAskedOfItHasCostInTheLast30DaysPastTheLim031l', "Not asked of {}: it has cost {} in the last 30 days, past the limit of {} you set on it ({}).", plainName(what), money(spent), money(cap), plainName(field)).slice(0, 300);
// a spend alert (AI Settings): the subject and the lines of the email. `rows`: [{ what, share, spent, cap, which }] passed by one answer
const alertTitle = rows => Sx('SayYourAISpendingHasPassedOf3xv2', "Your AI spending has passed {} of {}", pct(rows[0].share), plainName(rows[0].what)).slice(0, 150);
const alertLine = r => Sx('SayOfInPast73m6', "{}: {} of {} in {}, past {}.", plainName(r.what), money(r.spent), money(r.cap), stretch(r.which), pct(r.share));
const alertFoot = (app, at) => Sx('SayYouGetThisEmailBecauseYouChoseAISpendAlertsO54rn', "You get this email because you chose {AI Spend Alerts} on {}: {}. Choose none there and nothing more is sent.", plainName(app), at);
const noneSays = handle => Sx('SayConnectAnAIModelWithYourOwnKeyFirstChoosesAm6tyq', "Connect {an AI model} with your own key first: @{} chooses among the {models} you have connected", handle);

// ---- the fixed rules behind the settings (apps/3467924.js reads a member's choices and asks these) ----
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
// What is wrong with quiet hours as they were typed, said where they are typed (apps/42145.js), so none are kept that do nothing
const quietWrong = (value, name) => { const zone = (/\s([A-Za-z][A-Za-z0-9_+\-/]{1,60})\s*$/.exec(String(value ?? '')) || [])[1];
  return !quietOf(value) ? Sx('SayIsTwoTimesOfTheDayAndATimeZoneSuchAs2200070052se', "{} is two times of the day and a time zone, such as 22:00-07:00 America/Vancouver", name) : zone && !zoneOk(zone) ? Sx('SayNamesATimeZoneNobodyKnowsWriteOneSuchAsAmeri63rs', "{} names a time zone nobody knows, {}: write one such as America/Vancouver", name, zone) : ''; };
/* ---- a member's settings, and what one intent says over them ----
   A setting is its member's link to an entity and holds for every intent. An intent that references the same entity says it for
   that intent alone, and what the intent says holds over the setting: of two choices of one field it references, the one it
   says last. A budget for a day, a week or a month, what happens when one is spent, who may ask, the quiet hours and the
   guardrails are not among them: they hold whatever an intent says. An intent written through a key or by an agent may only ask
   for less than its member allows: a lower cost, fewer models, less through a connection, fewer pictures.
   Which settings one intent may say for itself, and which of them an agent may only lower, are two lists on Mench (LISTS). A setting
   placed in the first is one an intent may say from then on, and one taken off is its member's alone. One that stands under @DataSingleChoice
   is a choice, and what stands under it are its choices in their order. Any other is an amount: what stands under it are the members who set one.
     TWINS      two commands older than the setting they are: Deep Thinking is High, Quick Answer is Low */
const LISTS = { one: 'WhatOneIntentMaySet', less: 'WhatAgentsMayOnlyLower' }, TWINS = { deepthinking: 'efforthigh', quickanswer: 'effortlow' };
/** @typedef {{ id?: number, born: string, value?: string, usual?: boolean }} Said */
/* { of: a choice, by the handle it was born with → { field, born, allows, usual }, amounts, less: the settings an agent may only lower, holds: every choice of a setting of one choice, those
   that only a member may set too (`own`), → { field, usual } }. `allows`: how much a choice allows beside the others of
   its setting: its number where the choices of it have one (how many characters a context may hold), else each less than the one before it. `usual`: the one that holds where
   nothing was chosen (entities.js, usual), else the first. `ids`: the settings and their choices, which say how an intent is answered and are no context of it (apps/7723776.context.js) */
const made = (/** @type {(Said & { kids?: Said[] })[]} */ one, /** @type {Said[]} */ less, /** @type {(Said & { kids?: Said[] })[]} */ own = []) => {
  const of = new Map(), holds = new Map(), usualOf = f => (f.kids.find(k => k.usual) || f.kids[0] || {}).born, amounts = [], ids = new Set(one.flatMap(f => [f, ...(f.kids || [])]).map(x => Number(x.id)).filter(Boolean));
  for (const f of one) { if (!f.kids) { amounts.push(f.born); continue; } const usual = usualOf(f);
    f.kids.forEach((k, at) => of.set(k.born, { field: f.born, born: k.born, allows: numbers.numberOf(numbers.bare(k.value)) ?? -at, usual: k.born === usual })); }
  for (const [twin, h] of Object.entries(TWINS)) if (of.has(h)) of.set(twin, of.get(h));
  for (const f of [...own, ...one]) for (const k of f.kids || []) holds.set(k.born, { field: f.born, usual: k.born === usualOf(f) });
  return { of, amounts, less: new Set(less.map(f => f.born)), ids, holds };
};
let MAY = made([], []);
/** Read both lists and the settings of a member (@AIHarness), or take them as they are kept: asked of the database again only once an interaction changed one of them. @param {Mench.Query} q */
const look = async q => { MAY = await kept('what one intent may set', async () => {
  const [one, less, own] = (await Promise.all([tree(q, LISTS.one), tree(q, LISTS.less), tree(q, BORN.profile)])).map(l => /** @type {(Said & { id: number })[]} */ (l ? l.kids : [])), all = [...new Set([...one, ...own].map(f => f.id))];
  const single = all.length ? (await mench.links(q, { entity_in: DATA_SINGLE, entity_type: INCLUDE, entity_out: all, alone: true }, 'l.entity_out AS id')).map(r => Number(r.id)) : [], choices = await lists(q, single), holds = await usuals(q);
  const whole = (/** @type {Said & { id: number }} */ f) => { const kids = choices.get(f.id); return { ...f, kids: kids && kids.map(k => ({ ...k, usual: holds.has(k.id) })) }; };
  return made(one.map(whole), less, own.map(whole)); }); return MAY; };
if (/\.test\.js$/.test(process.argv[1] || '')) { const t = require('./5705434.test.json'), of = (/** @type {any[]} */ l) => l.map(([born, value = '', usual = false]) => ({ born, value, usual })); const fields = (/** @type {Record<string, any>} */ x) => Object.entries(x).map(([born, l]) => ({ born, kids: l ? of(l) : undefined })); MAY = made(fields(t.one), of(t.less.map((/** @type {string} */ h) => [h])), fields(t.own)); }
// (a delay, a wait and an alert each stand for the number of their link: DELAYS, WAITS and SHARES, numbers.js)
const { choices } = numbers, DELAYS = choices('AIResponseDelay'), WAITS = choices('AIAnswerTimeout'), SHARES = choices('AISpendAlerts');
// everything read of a member, by the handle it was born with: what the settings below ask for, and whatever an intent may say
const ASKED = ['lowest', 'best', 'picks', 'fallbackOff', 'day', 'week', 'month', 'cheapest', 'answerCap', 'loopEvery', 'lengthShort', 'lengthLong', 'effortLow', 'effortMedium', 'effortHigh', 'retryOnce', 'followUpsOff', 'askedBySite', 'askedByLoops', 'maxModels', 'quiet',
  'actionsOff', 'actionsRead', 'mediaNone', 'mediaPictures', 'batchLoops', 'answerEmail', 'costHidden', 'lineOff', 'contextAll', 'contextEntities'];
const chosen = () => [...new Set([...DELAYS(), ...WAITS(), ...SHARES()].map(x => x.born).concat(ASKED.map(k => BORN[k]), [...MAY.of.keys()], [...MAY.holds.keys()], MAY.amounts))];
const least = (/** @type {number[]} */ of) => of.length ? Math.min(...of) : 0;
// rows, intent: [{ entity_in, value }], oldest first; `ids`: the id of each of `chosen`
function settings(ids, rows, intent = [], { lead = null, byKey = false } = {}) {
  const N = Number, bornAt = new Map(Object.entries(ids || {}).filter(([, id]) => id).map(([h, id]) => [N(id), h])), said = new Map(), amounts = new Map();      // said: a setting → the choice of it the intent says
  for (const r of intent || []) { const h = bornAt.get(N(r.entity_in)), f = h && MAY.of.get(h);
    if (f) said.set(f.field, f);
    else if (h && MAY.amounts.includes(h)) { const v = amountOf(h, r.value); if (v) amounts.set(h, v); } }
  const mine = h => !!ids[h] && rows.some(r => N(r.entity_in) === N(ids[h]));
  if (byKey) for (const f of MAY.less) if (said.has(f)) { const its = [...MAY.of.values()].filter(x => x.field === f), own = its.filter(x => mine(x.born)), allowed = own.length ? own : its.filter(x => x.usual); if (allowed.some(x => said.get(f).allows > x.allows)) said.delete(f); }
  // a choice holds because the intent says it, else because its member chose it, else, where they chose none of that setting's, because it stands under @WhereNothingWasChosen on Mench
  const chose = new Set([...MAY.holds].filter(([h]) => mine(h)).map(([, x]) => x.field));
  const on = h => { const f = MAY.of.get(h), x = MAY.holds.get(h); return f && said.has(f.field) ? said.get(f.field).born === f.born : mine(h) || (!!x && x.usual && !chose.has(x.field)); };
  const last = h => rows.filter(x => ids[h] && N(x.entity_in) === N(ids[h])).pop(), own = h => { const r = last(h); return r ? number(r.value) : null; };
  const most = h => { const m = own(h), n = amounts.get(h); return n === undefined ? m : byKey && m && MAY.less.has(h) ? Math.min(m, n) : n; };
  const B = BORN, words = h => { const r = last(h); return r ? String(r.value || '').replace(/\s+/g, ' ').trim().slice(0, 120) : ''; }, models = most(B.maxModels);
  return { policy: on(B.lowest) ? 'lowest' : on(B.best) ? 'best' : on(B.picks) ? 'picks' : 'balanced', fallback: !on(B.fallbackOff), day: own(B.day), week: own(B.week), month: own(B.month),
    alerts: SHARES().filter(x => on(x.born)).map(x => x.n / 100).sort((a, b) => a - b),      // the shares of a budget an email is sent at (@AISpendAlerts)
    over: on(B.cheapest) ? 'cheapest' : 'stop', answer: most(B.answerCap), loopEvery: own(B.loopEvery), lead,
    delay: Math.max(0, ...DELAYS().filter(x => on(x.born)).map(x => x.n)),      // seconds between an intent and its answer (@AIResponseDelay)
    length: on(B.lengthShort) ? 'short' : on(B.lengthLong) ? 'long' : 'standard', effort: on(B.effortHigh) ? 'high' : on(B.effortMedium) ? 'medium' : on(B.effortLow) ? 'low' : '',
    timeout: least(WAITS().filter(x => on(x.born)).map(x => x.n)), retry: on(B.retryOnce), followUps: !on(B.followUpsOff),
    askedBy: on(B.askedBySite) ? 'site' : on(B.askedByLoops) ? 'loops' : 'all', maxModels: models && models >= 1 ? Math.floor(models) : null, quiet: words(B.quiet),
    actions: on(B.actionsOff) ? 'off' : on(B.actionsRead) ? 'read' : 'connections', media: on(B.mediaNone) ? 'none' : on(B.mediaPictures) ? 'pictures' : 'all', batchLoops: on(B.batchLoops), email: on(B.answerEmail), showCost: !on(B.costHidden),
    keeps: !on(B.keepsNothing),                              // whether what a model read through a connection of theirs is kept for them (@AIKeepsWhatItReads; apps/5699954.js): kept where nothing is chosen
    line: !on(B.lineOff),                                    // whether every answer is told their connections (@AIConnectionsLine): told where nothing is chosen
    depth: on(B.contextAll) ? 3 : on(B.contextEntities) ? 1 : 2,      // how far what an intent references is followed (@ContextDepth; apps/7723776.context.js)
    inIntent: { answer: amounts.get(B.answerCap) || null, maxModels: amounts.get(B.maxModels) || null } };      // what the intent itself says, for the words that say why
}
// a number as a member writes one: "2.50", "$2.50", "US$ 1,200", "3 models". Null where it does not begin with one
const number = v => { const m = /^\s*(?:US)?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?!\d|[.,]\d)/i.exec(String(v ?? '')), n = m ? Number(m[1].replace(/,/g, '')) : NaN; return Number.isFinite(n) && n > 0 ? n : null; };
// ...and as it stands after a reference in an intent: an amount of money is the number alone ("10 cents" is not 10 dollars)
const amountOf = (born, v) => born === BORN.answerCap && !/^\s*(?:US)?\$?\s*[\d.,]+\s*$/i.test(String(v ?? '')) ? null : number(v);
const ALLOWS = require('../numbers')({ long: 'TokensALongAnswerMayTake', retry: ['SecondsBeforeAskingAgain', 1000] });
// What a model is asked with, from what its member chose: the room for its answer (in tokens; a model that thinks hard is
// given the room a long answer is, since its thinking is counted with its words), how hard it is asked to think, and how
// long it is waited for. Only what was chosen is here: with nothing chosen it is {}, and every service asks as it does (apps/3467924.makers.js, ALLOWS.long).
const asking = set => { const s = set || {}, out = {};
  if (s.length === 'long' || s.effort === 'high') out.most = ALLOWS.long;
  if (['low', 'medium', 'high'].includes(s.effort)) out.effort = s.effort;
  if (WAITS().some(x => x.n === s.timeout)) out.ms = s.timeout * 1000;
  return out; };
// What a model is told of the length its member asked for, after the rules every answer is told
const lengthRule = length => length === 'short' ? skill('KeepTheAnswerShort') : length === 'long' ? skill('GiveTheAnswerRoom') : '';
// Whether an app that did not answer is worth asking once more (@AIRetry): it could not be reached, took too long, took no
// more requests just then, or its service failed. Never a refused key, an account out of credit or a model it does not offer.
const retries = got => !!got && !!got.error && (got.trouble === 'busy' || (!got.trouble && (got.how === 'no reply in time' || /^status 5\d\d$/.test(String(got.how || '')))));
/* What stopped an answer, each an entity (named.js): the trouble there was, as the menu @AIAnswerTroubles has it; that the server which stopped leaves it to a loop's next run; the limit or the
   rule of its member's that held it back; an answer that did come, of a model tried in AI Settings; and what an answer took of a key that somebody else shared. */
const WHY = require('../named')({ ...require('./7748583').births('AIAnswerTroubles'), againloop: 'AnswerAskedAgainByItsLoop', trial: 'AnswerOfATrial', lent: 'AnswerOnASharedKey',
  ...Object.fromEntries([BORN.answerCap, BORN.spent, BORN.appBudget, BORN.modelBudget, BORN.askedBy, BORN.quiet, 'aineversend', 'aineveranswer', 'aiagentbudget'].map(b => [b, b])) });
/* What a @FailedAnswer link says, in its value: what stopped it, the model ("-" for none), and, where its service had begun, what that took: the tokens read, the tokens
   written, and what they cost in US dollars ("-" where Mench has no price for that model). `took`: { input, output, cost }. */
const stopSays = (model, kind, took = null) => WHY.say(WHY.keys().includes(kind) ? kind : 'error', String(model || '').replace(/\s+/g, '').slice(0, 120) || '-', ...(took ? [Math.round(Number(took.input) || 0), Math.round(Number(took.output) || 0), took.cost === null || took.cost === undefined ? '-' : Math.round(took.cost * 1e6) / 1e6] : []));
const stopRead = value => { const v = String(value || '').trim(), m = /^\S+(?: (\S+))?(?: (\d+) (\d+) ([\d.]+|-))?$/.exec(v) || [];
  return { model: m[1] && m[1] !== '-' ? m[1] : '', why: WHY.of(v), took: m[2] === undefined ? null : { input: Number(m[2]), output: Number(m[3]), cost: m[4] === '-' ? null : Number(m[4]) } }; };
const stopModel = col => `split_part(${col}, ' ', 2)`;      // the model alone, as SQL
// The most models one intent is answered by (@AIMaxModels): the best scored among those asked, in the order they were asked
// among equals; one with no score after every one that has one. `scoreOf(item)` is a number or null.
const most = (list, n, scoreOf) => { const cap = Math.floor(Number(n)); if (!(cap >= 1) || list.length <= cap) return { kept: list, left: [] };
  const ranked = list.map((x, i) => ({ x, i, s: scoreOf(x) })).sort((a, b) => (b.s === null || b.s === undefined ? -Infinity : Number(b.s)) - (a.s === null || a.s === undefined ? -Infinity : Number(a.s)) || a.i - b.i);
  const keep = new Set(ranked.slice(0, cap).map(r => r.i)); return { kept: list.filter((x, i) => keep.has(i)), left: list.filter((x, i) => !keep.has(i)) }; };
// Whether an intent asks its member's AI apps at all, by how it was written (@WhatMayAskMyAI; a loop asks with its own intent at
// each run, apps/3467924.js is handed `viaLoop` for it) and by their quiet hours:
// '' where it does, else the handle, as it was born, of the field that says it does not
const mayAsk = (set, me, at = new Date()) => { const s = set || {}, key = !!(me && me.viaKey), loop = !!(me && me.viaLoop);
  if ((key && (s.askedBy === 'loops' || s.askedBy === 'site')) || (loop && s.askedBy === 'site')) return BORN.askedBy;
  if (key || loop) { const quiet = quietOf(s.quiet, at); if (quiet && quiet.now) return BORN.quiet; }
  return ''; };
// the email an answer sends its asker (@AIAnswerNotifications): who answered, the answer's title, where it is, and why they were written to
const answerMailTitle = by => Sx('SayAnsweredYou5czb', "{} answered you", plainName(by)).slice(0, 150);
const answerMailFoot = (field, app, at) => Sx('SayYouGetThisEmailBecauseYouChoseOnChooseOtherw0iek', "You get this email because you chose {} on {}: {}. Choose otherwise there and nothing more is sent.", plainName(field), plainName(app), at);
const askedBySays = (field, loop) => (loop ? Sx('SayNotAskedInYourProfileSaysARunOfALoopAsksNoAI9s2a', "Not asked: {} in your {profile} says a run of {a loop} asks no {AI model}.", plainName(field)) : Sx('SayNotAskedInYourProfileSaysAnIntentWrittenThro6mss', "Not asked: {} in your {profile} says {an intent} written through a key or by {an agent} asks no {AI model}.", plainName(field))).slice(0, 300);
const quietSays = (field, hours) => Sx('SayNotAskedItIsInsideYourWhenOnlyAnIntentYouWri5yyl', "Not asked: it is inside your {} ({}), when only {an intent} you write yourself asks {an AI model}.", plainName(field), String(hours || '')).slice(0, 300);
const mostSays = (field, asked, of, inIntent) => (inIntent ? Sx('SayOfTheModelsThisIntentAsksAnsweredTheBestScor2rec', "{} of the {} {models} this {intent} asks answered, the best scored among them: it says so itself ({}).", asked, of, plainName(field)) : Sx('SayOfTheModelsThisIntentAsksAnsweredTheBestScor4b9p', "{} of the {} {models} this {intent} asks answered, the best scored among them: {} in your {profile} says so.", asked, of, plainName(field))).slice(0, 300);
const mediaSays = (field, video) => (video ? Sx('SayNoVideoWasMadeInYourProfileSaysNoneIs89p0', "No video was made: {} in your {profile} says none is.", plainName(field)) : Sx('SayNoPictureWasMadeInYourProfileSaysNoneIs5b63', "No picture was made: {} in your {profile} says none is.", plainName(field))).slice(0, 300);
module.exports = { WHY, stopSays, stopRead, stopModel, settings, number, amountOf, look, get MAY() { return MAY; }, get CHOSEN() { return chosen(); }, TWINS, answerMailTitle, answerMailFoot, quietOf, quietWrong, asking, lengthRule, retries, get RETRY_WAIT() { return ALLOWS.retry; }, most, mayAsk, askedBySays, quietSays, mostSays, mediaSays, turn, turns, limitSays, alertTitle, alertLine, alertFoot, stretch, ASKS, rankListSays, rankLeadSays, rankSays, rankNoneSays, rankSumSays, rankPlaceSays, rankNothingSays, rankLeftSays, sandboxNoneSays, sandboxBatchSays, flowNoneSays, flowStepSays, flowWaitsSays, flowStopSays, sharedSpentSays, sharedOwnerSays, givenSpentSays, givenOwnerSays, givenDaySays, teamPartSays, teamLeadSays, teamNoneSays, BORN, neverSays, capSays, capNoneSays, maskSays, heldTitle, heldSays, heldLine, heldTalk, batchSays, sentSays, lostSays, money, autoSays, fellSays, overSays, nearSays, spentSays, noneSays };
