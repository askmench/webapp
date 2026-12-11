// The harness (Shervin, 10 December 2026): what makes Mench a place to run any AI well, kept wholly in the Mench protocol.
// "Follow the Mench protocol strictly by only adding users and posts to the Mench chain and linking between these users
// and posts... make sure that everything is translated to dynamic profiles and properly kept on-chain."
//
// So nothing here is a table or a setting of the server. Everything below is a user on the ledger, written once as
// @Shervin (registry.model), found again by the handle it was born with, and his to rename, reorder or take away:
//
//   @Auto                   a user under @AIApps. A post that references it is answered by one model, chosen by fixed
//                           rules among the AI apps its writer connected (route.js). Choosing spends no tokens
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
//
// What the code decides for a member is said where it happened: the answer's lead references @Auto, @AIFallback or a
// budget with the reason after it, as it references @InputTokens with a count. A mention with a value, like any other.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger

const DECIMAL = 4319, SINGLE = 33331, PROFILES = 42145, FORM = 42179;      // @Decimal, @SingleChoiceSources, @DynamicProfiles, @DynamicInputField (profiles.js)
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
    ['RouteBestQuality', 'Best Quality', 'far fa-trophy', 'Always the best scored model your keys offer, the cheaper of equals.']]],
  ['AIFallback', 'AI Fallback', 'far fa-arrows-turn-right', 'What happens when the AI app a post asks cannot answer: it is out of credit, refuses the key, takes no more requests or cannot be reached.', [
    ['FallbackOn', 'Try My Other AI Apps', 'far fa-shuffle', 'The next model @Auto would choose among your other connections answers instead, and the answer says what it stands in for. Chosen where nothing is.'],
    ['FallbackOff', 'Do Not Fall Back', 'far fa-ban', 'Nothing answers until the app that was asked can.']]],
  ['AIBudgetSpent', 'When an AI Budget Is Spent', 'far fa-hand', 'What happens once your answers have cost as much as a budget allows.', [
    ['BudgetStop', 'Stop Asking', 'far fa-circle-stop', 'Nothing more is asked until the stretch of time moves on or the budget is raised. Chosen where nothing is.'],
    ['BudgetCheapest', 'Use the Lowest Cost Model', 'far fa-piggy-bank', 'Posts are still answered, by the lowest cost model your keys offer, and each answer says so. Pictures and video are not made.']]]];
// [handle, name, cover, what it is, what the empty box says]
const NUMBERS = [
  ['AIBudgetDaily', 'AI Budget for 24 Hours', 'far fa-hourglass-half', 'The most your AI answers may cost in any 24 hours, in US dollars at list price. Left empty, there is no limit.', 'US dollars, such as 2.50'],
  ['AIBudgetMonthly', 'AI Budget for 30 Days', 'far fa-calendar-days', 'The most your AI answers may cost in any 30 days, in US dollars at list price. Left empty, there is no limit.', 'US dollars, such as 25']];
// Any model, one key (10 December)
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
// the order the profile lists its fields in
const ORDER = ['AIRouting', 'AIFallback', 'AIBudgetDaily', 'AIBudgetMonthly', 'AIBudgetSpent'];

// What the ledger is asked to hold, in the shape registry.model() takes.
function spec() {
  const place = h => ORDER.indexOf(h) + 1, users = [{ ...AUTO, under: [['AIApps', 8]] }, { ...PROFILE, under: [[PROFILES, 8]] }], placed = [];
  for (const [handle, name, cover, bio, options] of CHOICES) {
    users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM], [SINGLE]] });
    options.forEach(([h, n, c, b], i) => users.push({ handle: h, name: n, cover: c, bio: b, under: [[handle, i + 1]] }));
  }
  for (const [handle, name, cover, bio, hint] of NUMBERS) { users.push({ handle, name, cover, bio, under: [[PROFILE.handle, place(handle)], [FORM]] }); placed.push([DECIMAL, handle, null, hint]); }
  for (const id of MEMBERS) placed.push([PROFILE.handle, id]);
  // any model, one key: @OpenRouter; the profile every AI app takes, with the address a service is spoken to at; a service of a member's own
  users.push({ ...OPENROUTER, under: [['AIApps', 7]] }, { ...APP_PROFILE, under: [[PROFILES, 9]] },
    { ...ENDPOINT, under: [[APP_PROFILE.handle, 1], [FORM]] }, { ...ENDPOINT_OWN, under: [[APP_PROFILE.handle, 2], [FORM]] }, { ...COMPATIBLE, under: [['AIApps', 7], [ENDPOINT_OWN.handle]] });
  placed.push([URL_TYPE, ENDPOINT.handle, null, 'https://api.example.com/v1'], [FLAG, ENDPOINT_OWN.handle], [DYNAMIC_USERS, AI_APPS], [APP_PROFILE.handle, AI_APPS]);
  // the cache: its two counts, its two price lists, and the makers' prices for the versions the ledger lists
  users.push(...CACHE);
  for (const [version, read, wrote] of CACHE_PRICES) { placed.push(['CachedInputPrice', version, null, read]); if (wrote) placed.push(['CacheWritePrice', version, null, wrote]); }
  // work that can wait: @Batch, the apps whose makers answer in batches, and the hidden link of a batch in flight
  users.push({ ...BATCH, under: [['AIApps', 8]] }, { ...BATCH_RUN, under: [['Views'], ['HiddenTransaction']] });
  for (const [app, share] of BATCHES) placed.push([BATCH.handle, app, null, share]);
  return { users, place: placed };
}
// every handle above, as it was born: what ai.js looks up
const BORN = { auto: 'auto', balanced: 'routebalanced', lowest: 'routelowestcost', best: 'routebestquality', fallback: 'aifallback', fallbackOff: 'fallbackoff',
  day: 'aibudgetdaily', month: 'aibudgetmonthly', spent: 'aibudgetspent', cheapest: 'budgetcheapest', endpoint: 'aiendpoint', endpointOwn: 'aiendpointown', batch: 'batch', batchRun: 'batchrun' };

/* ---------- what an answer says of a choice made for its member: each the value of a mention on its lead ---------- */
const money = x => 'US$' + (x >= 1 ? (Math.round(x * 100) / 100).toFixed(2) : x >= 0.01 ? (Math.round(x * 1000) / 1000).toFixed(3) : (Math.round(x * 100000) / 100000).toFixed(5).replace(/0+$/, '').replace(/\.$/, '.0'));
const pct = share => Math.round(share * 100) + '%';
// the test that weighed the post, as a sentence (route.weigh)
const weightSays = (w, tree) => ({
  acts: Sx('SayThePostIsHeavyItActsThroughAConnection5apn', "The post is heavy: it acts through a connection."), tree: Sx('SayThePostIsHeavyItStartsATreeOfPosts4zb1', "The post is heavy: it starts a tree of {} posts.", tree), long: Sx('SayThePostIsHeavyItIsLong06k7', "The post is heavy: it is long."),
  video: Sx('SayThePostIsHeavyItShowsAVideo0tuz', "The post is heavy: it shows a video."), code: Sx('SayThePostIsHeavyItHoldsCode1i6c', "The post is heavy: it holds code."), thought: Sx('SayThePostIsHeavyItAsksForWorkThatTakesThought2r74', "The post is heavy: it asks for work that takes thought."),
  short: Sx('SayThePostIsLightItIsShort13r8', "The post is light: it is short."), reword: Sx('SayThePostIsLightItAsksToRewordWhatIsThere3kb0', "The post is light: it asks to reword what is there.") })[w.why] || Sx('SayThePostIsOfStandardWeight45md', "The post is of standard weight.");
const needSays = kept => kept.map(k => ({ video: Sx('SayWatchesVideo5pah', "watches video"), films: Sx('SayMakesVideo9sxv', "makes video"), draws: Sx('SayMakesPictures1shz', "makes pictures"), web: Sx('SaySearchesTheWeb84zs', "searches the web") })[k]).filter(Boolean);
// Why @Auto chose this model: a line or two, with nothing in it a post would read as a reference. `label`: what the
// ledger calls the member's choice of routing at this moment (the option's name, which is its to change).
function autoSays(r, w, name, tree, label) {
  const cost = r.cost === null || r.cost === undefined ? '' : ' ' + Sx('SayAboutForThisAnswer9j8t', "About {} for this answer.", money(r.cost)), can = needSays(r.kept);
  const narrowed = can.length ? ' ' + Sx('SayKeptToTheModelsThatCanDoWhatThePostNeeds5zrd', "Kept to the models that can do what the post needs: {}.", can.join(', ')) : '';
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
const fellSays = (from, trouble, name) => Sx('SaySoAnsweredInItsPlace0agt', "{} {}, so {} answered in its place.", from, TROUBLE(trouble), name).replace(/[@#]/g, '').slice(0, 300);
// a budget that is spent, and an answer that crossed four fifths of one
const stretch = which => which === 'day' ? Sx('SayTheLast24Hours3jvl', "the last 24 hours") : Sx('SayTheLast30Days0qm1', "the last 30 days");
const overSays = (b, name) => Sx('SayOfSpentInAnsweredByTheLowestCostModelYourKey7far', "{} of {} spent in {}: answered by {}, the lowest cost model your keys offer.", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), name).replace(/[@#]/g, '').slice(0, 300);
const nearSays = (which, spent, cap) => Sx('SaySpentOfIn1czi', "{} spent: {} of {} in {}.", pct(spent / cap), money(spent), money(cap), stretch(which)).replace(/[@#]/g, '');
// what an answer that came through a batch says: who made it, what share of the list price it cost, how long it was away
const awaySays = ms => { const min = Math.max(1, Math.round(ms / 60000)); return min === 1 ? Sx('SayAMinute0p0y', "a minute") : min < 90 ? Sx('SayMinutes2lp1', "{} minutes", min) : Sx('SayHours4y4x', "{} hours", Math.round(min / 6) / 10); };
const batchSays = (who, share, ms) => Sx('SayAnsweredThroughTheBatchServiceOfAtOfListPric5kej', "Answered through the batch service of {}, at {} of list price. It came back after {}.", who, pct(share), awaySays(ms)).replace(/[@#]/g, '').slice(0, 300);
// what a member is told of a batch: sent, and what became of one that did not come back
const sentSays = who => Sx('SaySentToTheBatchServiceOfTheAnswerIsWrittenWhe8kgo', "Sent to the batch service of {}. The answer is written when the batch comes back: most often within the hour, always within a day", who);
const lostSays = (who, why) => why === 'late' ? Sx('SayTheBatchSentToDidNotComeBackWithinADaySoItWa81tp', "The batch sent to {} did not come back within a day, so it was let go. Ask again", who) : why === 'gone' ? Sx('SayTheConnectionThatSentABatchToIsNoLongerThere6pb7', "The connection that sent a batch to {} is no longer there, so its answer was not fetched", who) : Sx('SayTheBatchSentToCameBackWithoutAnAnswerAskAgai29ki', "The batch sent to {} came back without an answer. Ask again", who);
// what a member is told when nothing is asked. `profile`: what the ledger calls @AIHarness at this moment
const spentSays = (b, profile) => Sx('SayYourAIBudgetIsSpentOfInNothingMoreIsAskedUnt1sbp', "Your AI budget is spent: {} of {} in {}. Nothing more is asked until that stretch of time moves on, or you raise the budget under {} in your profile", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), profile || PROFILE.name);
const noneSays = handle => Sx('SayConnectAnAIAppWithYourOwnKeyFirstChoosesAmon8tjb', "Connect an AI app with your own key first: @{} chooses among the apps you have connected", handle);

module.exports = { spec, BORN, ORDER, CHOICES, NUMBERS, AUTO, PROFILE, MEMBERS, CACHE_PRICES, BATCHES, batchSays, sentSays, lostSays, money, autoSays, fellSays, overSays, nearSays, spentSays, noneSays };
