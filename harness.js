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
// What the code decides for a member is said where it happened: the answer's lead references @Auto, @AIFallback or a
// budget with the reason after it, as it references @InputTokens with a count. A mention with a value, like any other.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger

const DECIMAL = 4319, SINGLE = 33331, PROFILES = 42145, FORM = 42179;      // @Decimal, @SingleChoiceSources, @DynamicProfiles, @DynamicInputField (profiles.js)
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
  return { users, place: placed };
}
// every handle above, as it was born: what ai.js looks up
const BORN = { auto: 'auto', balanced: 'routebalanced', lowest: 'routelowestcost', best: 'routebestquality', fallback: 'aifallback', fallbackOff: 'fallbackoff',
  day: 'aibudgetdaily', month: 'aibudgetmonthly', spent: 'aibudgetspent', cheapest: 'budgetcheapest' };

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
// what a member is told when nothing is asked. `profile`: what the ledger calls @AIHarness at this moment
const spentSays = (b, profile) => Sx('SayYourAIBudgetIsSpentOfInNothingMoreIsAskedUnt1sbp', "Your AI budget is spent: {} of {} in {}. Nothing more is asked until that stretch of time moves on, or you raise the budget under {} in your profile", money(b.spent[b.which]), money(b.caps[b.which]), stretch(b.which), profile || PROFILE.name);
const noneSays = handle => Sx('SayConnectAnAIAppWithYourOwnKeyFirstChoosesAmon8tjb', "Connect an AI app with your own key first: @{} chooses among the apps you have connected", handle);

module.exports = { spec, BORN, ORDER, CHOICES, NUMBERS, AUTO, PROFILE, MEMBERS, money, autoSays, fellSays, overSays, nearSays, spentSays, noneSays };
