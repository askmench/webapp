// The harness (harness.js): what it asks the ledger to hold, and what an answer says of a choice made for its member
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const harness = require('./harness'), route = require('./apps/5705432');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const DECIMAL = 4319, SINGLE = 33331, MULTI_CHOICE = 33332, PROFILES = 42145, FORM = 42179;
const spec = harness.spec(), by = new Map(spec.users.map(u => [u.handle, u]));
const under = (u, parent) => (u.under || []).find(x => x[0] === parent);
const SECRETISH_OF = () => eval(/const SECRETISH = (\/.+?\/i);/.exec(fs.readFileSync(path.join(__dirname, 'profiles.js'), 'utf8'))[1]);

test('everything is a user: @Auto under @AIApps, a profile, its five fields and their options', () => {
  assert.strictEqual(spec.users.length, 124);      // (77, the thirteen settings of 18 December with their 30 choices, @OffTheRecord, and @AIConnectionsLine with its two choices)
  assert.strictEqual(spec.users.length - 47, 77);      // (58, @AIResponseDelay with its four choices, the list @AICommands, and the six commands that stand where a test on words stood, 13 December; @AIBudgetWeekly, @AISpendAlerts with its three choices, @AIAppBudget and @AIModelBudget, 15 December)
  assert.strictEqual(new Set(spec.users.map(u => u.handle.toLowerCase())).size, 124, 'no handle twice');
  for (const u of spec.users) { assert.ok(/^[A-Za-z][A-Za-z0-9]{1,30}$/.test(u.handle), u.handle); assert.ok(u.name && u.bio && /^fa[rsb] fa-[a-z-]+$/.test(u.cover), u.handle + ' has a name, a cover and what it is'); }
  assert.ok(under(by.get('Auto'), 'AIApps'), '@Auto is an AI app');
  assert.ok(under(by.get('AIHarness'), PROFILES), 'the profile is a dynamic profile');
  for (const id of harness.MEMBERS) assert.ok(spec.place.some(p => p[0] === 'AIHarness' && p[1] === id), 'the profile is for the members placed under ' + id);
});
test('the fields are dynamic profile fields, in order: a choice is one choice, a budget is a decimal with a hint', () => {
  // a field added later takes the place of the one it goes before (15 December): of two at one place the profile lists the later written first
  harness.ORDER.forEach(h => { const f = by.get(h); assert.ok(f, h); assert.deepStrictEqual(under(f, 'AIHarness'), ['AIHarness', harness.ORDER_WAS.indexOf(harness.BEFORE[h] || h) + 1]); assert.ok(under(f, FORM), h + ' is an input field'); });
  for (const [h, before] of Object.entries(harness.BEFORE)) assert.strictEqual(harness.ORDER.indexOf(h) + 1, harness.ORDER.indexOf(before), h + ' is listed right before ' + before);
  { const [h, , , , options] = harness.ALERTS; assert.ok(under(by.get(h), MULTI_CHOICE), h + ' takes several answers'); options.forEach(([o], i) => assert.deepStrictEqual(by.get(o).under, [[h, i + 1]], o + ' is an option of ' + h)); }
  for (const l of harness.LIMITS) assert.deepStrictEqual(by.get(l.handle).under, [['Follows'], ['HiddenTransaction']], l.handle + ' is a hidden type of link between two users');
  for (const [h, , , , options] of harness.CHOICES) {
    assert.ok(under(by.get(h), SINGLE), h + ' takes one answer');
    options.forEach(([o], i) => assert.deepStrictEqual(by.get(o).under, [[h, i + 1]], o + ' is an option of ' + h));
  }
  for (const [h, , , , hint] of harness.NUMBERS) { assert.ok(!under(by.get(h), SINGLE)); assert.ok(spec.place.some(p => p[0] === DECIMAL && p[1] === h && p[3] === hint && /US dollars|Minutes/.test(hint)), h + ' is a decimal whose empty box says what to type'); }
});
test('no field reads like a credential, which profiles.js would lock', () => {
  const src = fs.readFileSync(path.join(__dirname, 'profiles.js'), 'utf8'), m = /const SECRETISH = (\/.+?\/i);/.exec(src);
  assert.ok(m, 'profiles.js still says what reads like a credential');
  const secretish = eval(m[1]);
  const fields = spec.users.filter(u => under(u, FORM));
  assert.strictEqual(fields.length, 31);      // (17, the thirteen settings of 18 December, and the connections line)
  assert.ok(fields.length - 14 === 17);      // five of the harness and two more, the response delay, who goes first in a ranking, two of an AI app, four of the guardrails; the weekly budget and the spend alerts (15 December)
  for (const u of fields) assert.ok(!secretish.test(u.name + ' ' + u.handle), u.handle + ' would be locked');
});
test('any service that speaks Chat Completions is an AI app by an address on the ledger', () => {
  const profile = by.get('AIAppProfile'), endpoint = by.get('AIEndpoint'), own = by.get('AIEndpointOwn');
  assert.ok(under(profile, PROFILES), 'the profile of an AI app is a dynamic profile');
  assert.ok(spec.place.some(p => p[0] === 'AIAppProfile' && p[1] === 3467924) && spec.place.some(p => p[0] === 42178 && p[1] === 3467924), 'every user under @AIApps takes it');
  assert.deepStrictEqual(under(endpoint, 'AIAppProfile'), ['AIAppProfile', 1]); assert.ok(under(endpoint, FORM));
  assert.ok(spec.place.some(p => p[0] === 4256 && p[1] === 'AIEndpoint' && /^https:\/\//.test(p[3])), 'the address is a link, and its empty box shows one');
  assert.deepStrictEqual(under(own, 'AIAppProfile'), ['AIAppProfile', 2]); assert.ok(spec.place.some(p => p[0] === 43940 && p[1] === 'AIEndpointOwn'), 'a flag');
  assert.ok(under(by.get('OpenRouter'), 'AIApps') && under(by.get('OpenAICompatible'), 'AIApps') && under(by.get('OpenAICompatible'), 'AIEndpointOwn'));
});
test('the cache is counted and priced on the ledger: two counts under @AIUsage, two price lists in US dollars', () => {
  for (const h of ['CachedInputTokens', 'CacheWriteTokens']) assert.ok(under(by.get(h), 'AIUsage') && !under(by.get(h), 'USDollars'), h + ' is a count, not a cost');
  for (const h of ['CachedInputPrice', 'CacheWritePrice']) assert.ok(under(by.get(h), 'USDollars') && !under(by.get(h), 'AIUsage'), h + ' is a price list');
  const prices = spec.place.filter(p => p[0] === 'CachedInputPrice' || p[0] === 'CacheWritePrice');
  assert.strictEqual(prices.length, harness.CACHE_PRICES.length + harness.CACHE_PRICES.filter(x => x[2]).length);
  for (const [, version, , value] of prices) assert.ok(/^[A-Z][A-Za-z0-9]+$/.test(version) && /^\d+(\.\d+)?$/.test(value) && Number(value) > 0, version + ' ' + value);
  // a maker reads from its cache for less than it reads anew, and writes to it for a little more: checked against the input prices the registry holds
  const input = new Map(require('./registry').VERSIONS.flatMap(v => v[3]).filter(m => m[3]).map(m => [m[0], Number(m[3])]));
  for (const [version, read, wrote] of harness.CACHE_PRICES) {
    assert.ok(input.has(version), version + ' is a version the registry prices');
    assert.ok(Number(read) < input.get(version) * 0.3, version + ' reads from the cache for much less than its input price');
    if (wrote) assert.ok(Math.abs(Number(wrote) / input.get(version) - 1.25) < 0.001, version + ' writes to the cache at 1.25 times its input price');
  }
});
test('work that can wait: @Batch, the makers that answer in batches with their share, and the hidden link of a batch in flight', () => {
  assert.ok(under(by.get('Batch'), 'AICommands'), '@Batch is one of the AI commands');
  assert.ok(under(by.get('BatchRun'), 'Views') && under(by.get('BatchRun'), 'HiddenTransaction'), 'a batch in flight is a hidden view: the member at the post');
  const makers = spec.place.filter(p => p[0] === 'Batch');
  assert.deepStrictEqual(makers.map(p => [p[1], p[3]]), harness.BATCHES);
  for (const [, , , share] of makers) assert.ok(/^\d{1,3}%$/.test(share) && Number(share.slice(0, -1)) > 0 && Number(share.slice(0, -1)) <= 100, share);
  assert.strictEqual(harness.batchSays('Anthropic', 0.5, 42 * 60000), 'Answered through the batch service of Anthropic, at 50% of list price. It came back after 42 minutes.');
  assert.ok(/after a minute\.$/.test(harness.batchSays('OpenAI', 0.5, 20000)) && /after 7\.4 hours\.$/.test(harness.batchSays('OpenAI', 0.5, 7.4 * 3600000)) && /after 89 minutes\.$/.test(harness.batchSays('OpenAI', 0.5, 89 * 60000)) && /after 1\.5 hours\.$/.test(harness.batchSays('OpenAI', 0.5, 90 * 60000)));
  for (const t of [harness.batchSays('@An#thropic', 0.5, 1), harness.sentSays('Anthropic'), harness.lostSays('Anthropic', 'late'), harness.lostSays('Anthropic', 'gone'), harness.lostSays('Anthropic', 'failed')]) assert.ok(t && t.length < 300, t);
  assert.ok(!/[@#]/.test(harness.batchSays('@An#thropic', 0.5, 1)));
});
test('traces and picks: two counts on the answer, a hidden link for an app that did not answer, the answer its asker picks, and routing by picks', () => {
  for (const h of ['AnswerSeconds', 'ActionRounds']) assert.ok(under(by.get(h), 'AIUsage'), h + ' is a count on the answer');
  assert.ok(under(by.get('FailedAnswer'), 'Views') && under(by.get('FailedAnswer'), 'HiddenTransaction'), 'an app that did not answer is a hidden view');
  assert.ok(under(by.get('BestAnswer'), 'Views') && !under(by.get('BestAnswer'), 'HiddenTransaction'), 'the best answer is a view everyone may see');
  assert.deepStrictEqual(by.get('RouteMyPicks').under, [['AIRouting', 4]], 'My Picks is the fourth choice of routing');
  const said = harness.autoSays({ policy: 'picks', picked: { times: 3, of: 7, kind: 'Find' }, among: 4, within: 4, cost: 0.012, kept: [], priced: true }, { weight: 'light', why: 'short' }, 'Claude @Opus 5.5', 0, 'My Picks');
  assert.strictEqual(said, 'My Picks: Claude Opus 5.5 is the model you picked as best most often on posts that begin with Find: 3 of your 7 picks there. About US$0.012 for this answer.');
  assert.ok(/^My Picks: Grok 4\.7 is the model you picked as best most often: 2 of your 2 picks\.$/.test(harness.autoSays({ policy: 'picks', picked: { times: 2, of: 2, kind: '' }, among: 3, within: 3, cost: null, kept: [], priced: true }, { weight: 'light', why: 'short' }, 'Grok 4.7', 0, 'My Picks')));
});
test('guardrails: a profile of its own for the same members, a choice of several masks and three lists of words', () => {
  const TEXT = 4255, MULTI = 33332, SECRETISH = /(secret|token|password|passcode|api ?key|\bauth\b|credential|private ?key|\bsid\b)/i;      // profiles.js locks a field that reads like a credential
  assert.deepStrictEqual(by.get('AIGuardrails').under, [[PROFILES, 10]]);
  for (const id of harness.MEMBERS) assert.ok(spec.place.some(p => p[0] === 'AIGuardrails' && p[1] === id), 'the profile is for the members placed under ' + id);
  harness.GUARD_ORDER.forEach((h, i) => { const f = by.get(h); assert.deepStrictEqual(under(f, 'AIGuardrails'), ['AIGuardrails', i + 1]); assert.ok(under(f, FORM), h + ' is an input field'); assert.ok(!SECRETISH.test(f.name + ' ' + f.handle), h + ' does not read like a credential, so the editor shows it'); });
  assert.ok(under(by.get('AIMask'), MULTI), 'what is masked is a choice of several');
  assert.deepStrictEqual(harness.MASK[4].map(o => by.get(o[0]).under), [[['AIMask', 1]], [['AIMask', 2]], [['AIMask', 3]], [['AIMask', 4]]]);
  for (const [h, , , , hint] of harness.LISTS) assert.ok(spec.place.some(p => p[0] === TEXT && p[1] === h && p[3] === hint), h + ' is text, with what its empty box says');
  // the handles guard.js looks up are the ones asked for here
  const guard = require('./guard');
  for (const born of Object.values(guard.BORN)) assert.ok(spec.users.some(u => u.handle.toLowerCase() === born), born);
});
test('a pack is the fifth user under @AIContext, after the four kinds a post is told as', () => {
  assert.deepStrictEqual(by.get('AIPacks').under, [['AIContext', 5]]);
  assert.strictEqual(require('./brief').PACK, 'aipacks');
  harness.KINDS.forEach((k, i) => assert.deepStrictEqual(by.get(k.handle).under, [['AIContext', i + 1]]));
});
test('a team is an AI app beside @Auto, and its answers say which part they are and what the lead had in view', () => {
  assert.deepStrictEqual(by.get('AITeam').under, [['AICommands', 2]]);
  assert.strictEqual(harness.BORN.team, 'aiteam');
  assert.strictEqual(harness.teamPartSays(2, 3, '#PlanSpringOpening'), "Part 2 of 3 of the team's work on PlanSpringOpening.");
  assert.strictEqual(harness.teamLeadSays(3, 3, 'Claude Opus 5.5, @Gemini 4 Hydrogen'), "Answered with the team's 3 parts in view, each answered by: Claude Opus 5.5, Gemini 4 Hydrogen.");
  assert.strictEqual(harness.teamLeadSays(2, 3, 'Claude Opus 5.5'), "Answered with 2 of the team's 3 parts in view, each answered by: Claude Opus 5.5. The rest were not answered.");
  assert.strictEqual(harness.teamNoneSays(3), "None of the team's 3 parts was answered, so this post was not answered either.");
});
test('shared keys: who an answer is billed to is a list of lists, and a workspace takes both profiles', () => {
  const DYNAMIC_USERS = 42178;
  assert.ok(by.get('AIBilledTo') && !by.get('AIBilledTo').under, '@AIBilledTo stands by itself');
  for (const l of ['workspace', 'Listings', 'HomeOwners']) assert.ok(spec.place.some(p => p[0] === 'AIBilledTo' && p[1] === l), l + ' is a list costs are split by');
  for (const parent of [DYNAMIC_USERS, 'AIHarness', 'AIGuardrails']) assert.ok(spec.place.some(p => p[0] === parent && p[1] === 'workspace'), 'a workspace takes ' + parent);
  assert.strictEqual(harness.BORN.billedTo, 'aibilledto');
  assert.strictEqual(harness.sharedSpentSays('@Clean Vancouver', { spent: { day: 2.61 }, caps: { day: 2.5 }, which: 'day' }), "Not asked: Clean Vancouver has spent its AI budget, US$2.61 of US$2.50 in the last 24 hours. Its maker sets it in the team's profile.");
  assert.strictEqual(harness.sharedOwnerSays('Clean Vancouver'), 'Not asked: the member whose key Clean Vancouver shares has spent their own AI budget.');
});
test('a workflow is an AI app beside the team, a run of one a hidden view, and both say what they did', () => {
  assert.deepStrictEqual(by.get('AIWorkflow').under, [['AICommands', 3]]);
  assert.ok(under(by.get('WorkflowRun'), 'Views') && under(by.get('WorkflowRun'), 'HiddenTransaction'), 'a run is a hidden view');
  assert.strictEqual(harness.BORN.flow, 'aiworkflow'); assert.strictEqual(harness.BORN.flowRun, 'workflowrun');
  assert.strictEqual(harness.flowStepSays(2, 3, 'Draft a reply to the #guest', '#GuestMessageWorkflow'), 'Step 2 of 3 of the workflow GuestMessageWorkflow: Draft a reply to the guest.');
  assert.strictEqual(harness.flowRunSays('#FormFilledIn', false, 3, 3, ''), 'Set off by FormFilledIn: all 3 steps answered');
  assert.strictEqual(harness.flowRunSays('#Workflow', true, 1, 3, harness.flowStopSays(2)), 'Run on its own post: 1 of 3 steps answered. Step 2 was not answered, so the run ended there');
  assert.ok(/leads to none/.test(harness.flowNoneSays('AIWorkflow')) && !/[@#]/.test(harness.flowNoneSays('@AIWorkflow')));
});
test('two more fields of the harness: a budget for one answer and the least minutes between runs of a loop', () => {
  assert.deepStrictEqual(under(by.get('AIBudgetAnswer'), 'AIHarness'), ['AIHarness', 6]);
  assert.deepStrictEqual(under(by.get('AILoopEvery'), 'AIHarness'), ['AIHarness', 7]);
  for (const h of ['AIBudgetAnswer', 'AILoopEvery']) assert.ok(spec.place.some(p => p[0] === DECIMAL && p[1] === h && p[3]), h + ' is a decimal with a hint');
  assert.deepStrictEqual(harness.ORDER_WAS.slice(0, 5), ['AIRouting', 'AIFallback', 'AIBudgetDaily', 'AIBudgetMonthly', 'AIBudgetSpent'], 'the five that were placed first keep their places');
});
test('what a rule says: which word, which rule by its ledger name, and never a reference of its own', () => {
  assert.strictEqual(harness.neverSays('Anthropic', 'passport', 'Never Send to an AI'), 'Not sent to Anthropic: the post, or one it answers or leads to, holds \u201cpassport\u201d, and Never Send to an AI in your profile says such a post is sent to no AI.');
  assert.strictEqual(harness.capSays('Claude Fable 5.2', 0.0281, 0.02, 'AI Budget for One Answer'), 'Not asked of Claude Fable 5.2: this answer is taken to cost about US$0.028, more than the US$0.020 that AI Budget for One Answer in your profile allows for one answer.');
  assert.strictEqual(harness.capNoneSays(0.000001, 0.000312, 'AI Budget for One Answer'), 'Not asked: the lowest cost model your keys offer is taken to cost about US$0.00031 for this answer, more than the US$0.000001 that AI Budget for One Answer in your profile allows for one answer.'.replace('US$0.000001', harness.money(0.000001)));
  assert.strictEqual(harness.maskSays('Anthropic', 'Email Addresses 2, Phone Numbers 1'), 'Masked before Anthropic saw this post: Email Addresses 2, Phone Numbers 1.');
  assert.strictEqual(harness.heldTitle('Claude Opus 5.5'), 'An answer by Claude Opus 5.5 was held back');
  assert.ok(/^It holds \u201cguaranteed\u201d, and Never Answer With in your profile says an answer to you never does\./.test(harness.heldSays('guaranteed', 'Never Answer With')));
  assert.strictEqual(harness.heldLine('guaranteed'), 'Held back: the answer holds \u201cguaranteed\u201d.');
  for (const t of [harness.neverSays('@Anthropic', '#tag @user', '@Field'), harness.maskSays('@A', '#x'), harness.heldLine('@you #there'), harness.heldSays('@x', '#y')]) assert.ok(!/[@#]/.test(t), t);
  const capped = harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 3 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality');
  assert.strictEqual(capped, 'Best Quality: Gemini 4 Carbon is the best scored of the 2 models your keys offer. 3 more would cost over the US$0.020 you allow for one answer, and were left out. About US$0.013 for this answer.');
  assert.ok(/One more would cost over the US\$0\.020 you allow for one answer, and was left out\./.test(harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 1 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality')));
});
test('what ai.js looks up by birth handle is what the ledger is asked to hold', () => {
  for (const h of Object.values(harness.BORN)) assert.ok(spec.users.some(u => u.handle.toLowerCase() === h), h);
});
test('Balanced says on the ledger the shares the rules keep', () => {
  const bio = by.get('RouteBalanced').bio;
  for (const [w, word] of [['light', 'light'], ['standard', 'standard'], ['heavy', 'heavy']]) assert.ok(new RegExp(Math.round(route.SHARE[w] * 100) + '%[^.]*' + word).test(bio), w + ': ' + bio);
});
test('what an answer says holds nothing a post would read as a reference, and fits a line', () => {
  const pick = { policy: 'balanced', share: 0.85, among: 4, within: 2, cost: 0.01234, kept: ['web'], priced: true };
  const lines = [
    harness.autoSays(pick, { weight: 'standard', why: '' }, 'Claude @Opus #5.5', 0, 'Balanced'),
    harness.autoSays({ ...pick, within: 1, kept: [] }, { weight: 'heavy', why: 'tree' }, 'Claude Fable 5.2', 9, 'Balanced'),
    harness.autoSays({ ...pick, among: 1, within: 1, kept: [] }, { weight: 'light', why: 'short' }, 'Grok 4.7', 0, 'Balanced'),
    harness.autoSays({ ...pick, policy: 'lowest', cost: null }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Lowest Cost'),
    harness.autoSays({ ...pick, policy: 'best' }, { weight: 'heavy', why: 'code' }, 'Claude Fable 5.2', 0, 'Best Quality'),
    harness.autoSays({ ...pick, priced: false, cost: null }, { weight: 'light', why: 'short' }, 'Muse Spark', 0, 'Balanced'),
    harness.fellSays('Gemini 4 @Carbon', 'credit', 'Claude Opus 5.5'), harness.fellSays('Grok 4.7', '', 'Claude Opus 5.5'),
    harness.overSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'Claude Haiku 5.5'), harness.nearSays('month', 21.5, 25)];
  for (const l of lines) { assert.ok(l && !/[@#\n]/.test(l) && l.length <= 400, l); }
  assert.ok(/^Balanced: Claude Opus 5\.5 is the lowest cost of the 2 models that score at least 85% of the best, among the 4 your keys offer\. The post is of standard weight\. Kept to the models that can do what the post needs: searches the web\. About US\$0\.012 for this answer\.$/.test(lines[0]), lines[0]);
  assert.ok(/is the one model of the 4 your keys offer that scores at least 85% of the best\. The post is heavy: it starts a tree of 9 posts\./.test(lines[1]), lines[1]);
  assert.ok(/^Balanced: Grok 4\.7 is the one model your keys offer\./.test(lines[2]), lines[2]);
  assert.ok(/^Lowest Cost: Gemini 4 Carbon is the lowest cost of the 4 models your keys offer\.( Kept[^.]*\.)?$/.test(lines[3]), lines[3]);
  assert.ok(/was out of credit, so Claude Opus 5\.5 answered in its place\.$/.test(lines[6]) && /^Grok 4\.7 did not answer, so/.test(lines[7]), lines[6] + ' | ' + lines[7]);
  assert.strictEqual(lines[8], 'US$2.61 of US$2.50 spent in the last 24 hours: answered by Claude Haiku 5.5, the lowest cost model your keys offer.');
  assert.strictEqual(lines[9], '86% spent: US$21.50 of US$25.00 in the last 30 days.');
  const told = harness.spentSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'AI Settings');      // raised on AI Settings since 15 December
  assert.ok(/^Your AI budget is spent: US\$2\.61 of US\$2\.50 in the last 24 hours\./.test(told) && /raise the budget on AI Settings$/.test(told), told);
  assert.strictEqual(harness.nearSays('week', 8.5, 10), '85% spent: US$8.50 of US$10.00 in the last 7 days.');
  assert.strictEqual(harness.limitSays('@Claude', 12.3, 12, 'AI Budget for One App'), 'Not asked of Claude: it has cost US$12.30 in the last 30 days, past the limit of US$12.00 you set on it (AI Budget for One App).');
  const rows = [{ what: 'AI Budget for 7 Days', which: 'week', share: 0.8, spent: 8.1, cap: 10 }];
  assert.strictEqual(harness.alertTitle(rows), 'Your AI spending has passed 80% of AI Budget for 7 Days');
  assert.strictEqual(harness.alertLine(rows[0]), 'AI Budget for 7 Days: US$8.10 of US$10.00 in the last 7 days, past 80%.');
});
test('money reads to the cent, and finer under a cent', () => {
  assert.strictEqual(harness.money(12.345), 'US$12.35'); assert.strictEqual(harness.money(1), 'US$1.00');
  assert.strictEqual(harness.money(0.0123), 'US$0.012'); assert.strictEqual(harness.money(0.00042), 'US$0.00042');
});
test('the code sandbox is a user under @AICommands, the apps whose makers have one are placed under it, and an answer says its runs with a user under @AIUsage', () => {
  assert.ok(under(by.get('CodeSandbox'), 'AICommands'), '@CodeSandbox is one of the AI commands');
  assert.deepStrictEqual(harness.SANDBOX_APPS.map(a => spec.place.some(p => p[0] === 'CodeSandbox' && p[1] === a)), harness.SANDBOX_APPS.map(() => true));
  assert.ok(under(by.get('CodeRuns'), 'AIUsage'), '@CodeRuns is a measure of AI usage');
  assert.deepStrictEqual([harness.BORN.sandbox, harness.BORN.runs], ['codesandbox', 'coderuns']);
  assert.ok(/Mench runs no code/.test(by.get('CodeSandbox').bio) && /not counted here/.test(by.get('CodeSandbox').bio), 'its page says who runs the code and what the cost leaves out');
  assert.ok(!SECRETISH_OF().test('Code Sandbox CodeSandbox') && !SECRETISH_OF().test('Code Runs CodeRuns'));
  assert.strictEqual(harness.sandboxNoneSays('OpenAI'), 'OpenAI has no sandbox this site can ask for, so it answered without running code.');
});
test('six commands stand where a test on the words of a post stood: each a user under @AICommands, and what it asks is said by its reference alone', () => {
  assert.deepStrictEqual(harness.COMMANDS_MORE.map(c => c.handle), ['DeepThinking', 'QuickAnswer', 'WebSearch', 'MakePicture', 'MakeVideo', 'EmailAnswer']);
  harness.COMMANDS_MORE.forEach((c, i) => {
    const u = by.get(c.handle); assert.ok(u, c.handle);
    assert.deepStrictEqual(u.under, [['AICommands', harness.COMMANDS_FIRST.length + i + 1]], c.handle + ' follows the five the list began with');
    assert.ok(!('asks' in u), 'what the code is told of it is no part of what the ledger is asked to hold');
    assert.ok(/[Oo]nly this reference does/.test(u.bio) && u.bio.length < 680, c.handle + ' says no word asks for it');
    assert.ok(u.bio.split('\n').length === 2 && u.bio.split('\n')[0].length <= 90, c.handle + ' says what it does in one line first, for who is choosing among them');
    assert.ok(/^far fa-[a-z-]+$/.test(u.cover) && /^[A-Za-z0-9]+$/.test(u.handle) && !/versions$|models$/i.test(u.handle));
  });
  assert.deepStrictEqual(harness.ASKS, { deepthinking: 'deep', quickanswer: 'quick', websearch: 'web', makepicture: 'draws', makevideo: 'films', offtherecord: 'offrecord' });
  assert.strictEqual(harness.BORN.emails, 'emailanswer');
  // what the rules are told is what a reference says, and nothing a word could
  assert.deepStrictEqual(route.weigh({ text: 'Analyze and compare these', deep: false }).weight, 'light');
  assert.deepStrictEqual(route.needs({ web: true, draws: true }, { admin: true }), { video: false, draws: true, films: false, web: true });
  // and an answer says which command weighed its post, by the name the ledger gives the command today
  const pick = { policy: 'balanced', among: 4, within: 2, share: 0.97, cost: 0.02, kept: [], priced: true };
  assert.ok(/The post is heavy: it references Think Hard\.$/.test(harness.autoSays(pick, { weight: 'heavy', why: 'deep', by: '@Think #Hard' }, 'Claude Fable 5.2', 0, 'Balanced').replace(/ About .*$/, '')), harness.autoSays(pick, { weight: 'heavy', why: 'deep', by: '@Think #Hard' }, 'Claude Fable 5.2', 0, 'Balanced'));
  assert.ok(/The post is light: it references Quick Answer\./.test(harness.autoSays({ ...pick, share: 0.6 }, { weight: 'light', why: 'quick' }, 'Grok 4.7', 0, 'Balanced')), 'the name it was born with where none was handed along');
  assert.ok(!/thought|reword/.test(fs.readFileSync(path.join(__dirname, 'harness.js'), 'utf8').split('\n').filter(l => /weightSays|deep: Sx|acts: Sx|video: Sx|short: Sx/.test(l)).join('\n')), 'no answer says a word weighed its post');
});
test('a post is one question of the hour, however many models it is asked of (15 December)', () => {
  // the count as ai.js keeps it: 60 an hour for one member
  const log = [], within = most => { if (log.length >= most) return false; log.push(1); return true; };
  // the hour it went wrong, counted by model as it was: 44 versions, a ranking of 6, then a ranking of 44, which had 7 left
  const byModel = n => { let asked = 0; for (let i = 0; i < n; i++) if (within(60)) asked++; return asked; };
  assert.strictEqual(byModel(44), 44);
  assert.strictEqual(byModel(1 + 1 + 5), 7);
  assert.strictEqual(byModel(1 + 1), 2);
  assert.strictEqual(byModel(44), 7, 'which is how 37 of 44 models went unasked');
  // counted by post: each of the three takes one turn, and every model of each is asked
  log.length = 0;
  for (const models of [44, 6, 44]) { const may = harness.turn(() => within(60)); let asked = 0; for (let i = 0; i < models + 2; i++) if (may()) asked++; assert.strictEqual(asked, models + 2); }
  assert.strictEqual(log.length, 3, 'three questions were counted, not ninety-eight');
  // and once the hour is full a post is asked of nobody, rather than of some of those it names
  while (within(60)) { /* the rest of the hour's questions */ }
  const may = harness.turn(() => within(60));
  assert.strictEqual(may(), false); assert.strictEqual(may(), false); assert.strictEqual(log.length, 60);
  // ai.js counts through a turn wherever one post may set off several asks: the count itself is taken in three places only
  // (the turn, an agent another site runs, a translation, a draft made from a post), never once for each model in a loop
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8');
  assert.strictEqual((src.match(/within\(asked, me\.id, 60\)/g) || []).length, 4);
  assert.ok(/const turnOf = me => harness\.turn\(\(\) => within\(asked, me\.id, 60\)\);/.test(src));
  assert.ok(/const may = async r => \{\s+if \(!turn\(\)\)/.test(src), 'a ranking asks through the post\'s turn');
});
// 18 December 2026: from 15 December (bc957aa) a comment at the end of a line of harnessOf had the next four settings behind
// it on the same line, so "Stop Asking" when a budget is spent, the budget for one answer, the least minutes between runs
// of a loop and who goes first in a ranking were read as nothing. What a member chose is read where no comment hides it.
test('every setting harnessOf reads is one it hands back, with none behind a comment', () => {
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8'), from = src.indexOf('  async function harnessOf(me, note) {'), body = src.slice(from, src.indexOf('\n  }\n', from));
  assert.ok(from > 0 && /return harness\.settings\(at, rows,/.test(body));      // (read by one pure function since 22 December 2026: harness.settings)
  const keys = new Set(Object.keys(harness.settings({}, [])));
  for (const k of ['policy', 'fallback', 'day', 'week', 'month', 'alerts', 'over', 'answer', 'loopEvery', 'lead', 'delay', 'length', 'effort', 'timeout', 'retry', 'followUps', 'askedBy', 'maxModels', 'quiet', 'actions', 'media', 'batchLoops', 'email', 'showCost']) assert.ok(keys.has(k), 'harnessOf hands back "' + k + '"');
});
// ---- the settings of AI Settings (chosen 13 December, written 18 December) ----
test('the thirteen settings are fields of the profile, after the fields that were there, and nothing that was there moved', () => {
  assert.deepStrictEqual(harness.LATER, ['AIAnswerLength', 'AIReasoningEffort', 'AIAnswerTimeout', 'AIRetry', 'AIFollowUps', 'AIAskedBy', 'AIMaxModels', 'AIQuietHours', 'AIActions', 'AIMedia', 'AIPreferBatch', 'AIAnswerEmail', 'AIShowCost', 'AIConnectionsLine']);
  harness.LATER.forEach((h, i) => { const f = by.get(h); assert.ok(f && under(f, FORM), h + ' is a field'); assert.deepStrictEqual(under(f, 'AIHarness'), ['AIHarness', harness.ORDER_WAS.length + 1 + i]); });
  harness.ORDER.forEach(h => assert.deepStrictEqual(under(by.get(h), 'AIHarness'), ['AIHarness', harness.ORDER_WAS.indexOf(harness.BEFORE[h] || h) + 1], h + ' stays where it was'));
  for (const [h, , , , hint] of harness.COUNTS) assert.ok(!under(by.get(h), SINGLE) && spec.place.some(p => p[0] === DECIMAL && p[1] === h && p[3] === hint), h + ' is a number');
  for (const [h, , , , hint] of harness.WORDS) assert.ok(!under(by.get(h), SINGLE) && spec.place.some(p => p[0] === 4255 && p[1] === h && p[3] === hint), h + ' is words');
  // each choice says which of its options holds where nothing is chosen, and it is the one that changes nothing
  for (const h of harness.LATER.filter(x => under(by.get(x), SINGLE))) { const options = harness.CHOICES.find(c => c[0] === h)[4]; assert.strictEqual(options.filter(o => /Chosen where nothing is\.$/.test(o[3])).length, 1, h); }
  // every option the code reads is one the ledger is asked to hold
  for (const k of ['lengthShort', 'lengthLong', 'effortLow', 'effortMedium', 'effortHigh', 'timeout2', 'timeout1', 'timeout30', 'retryOnce', 'followUpsOff', 'askedByLoops', 'askedBySite', 'askedBy', 'maxModels', 'quiet', 'actionsRead', 'actionsOff', 'mediaPictures', 'mediaNone', 'media', 'batchLoops', 'answerEmail', 'answerEmailField', 'costHidden'])
    assert.ok(spec.users.some(u => u.handle.toLowerCase() === harness.BORN[k]), k + ' is a user: ' + harness.BORN[k]);
});
test('quiet hours: two times and a time zone, over midnight, and words that are not two times are no quiet hours', () => {
  const at = iso => new Date(iso), v = '22:00-07:00 America/Vancouver';
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T09:30:00Z')).now, true, '1:30 am in Vancouver');
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T20:00:00Z')).now, false, 'noon in Vancouver');
  assert.strictEqual(harness.quietOf(v, at('2026-12-18T15:00:00Z')).now, false, '7:00 am sharp is outside');
  assert.strictEqual(harness.quietOf(v, at('2026-07-01T05:00:00Z')).now, true, '10 pm in summer: the zone keeps its own clock');
  assert.deepStrictEqual([harness.quietOf('9-17', at('2026-12-18T09:30:00Z')).zone, harness.quietOf('9-17', at('2026-12-18T09:30:00Z')).now, harness.quietOf('9 to 17', at('2026-12-18T17:00:00Z')).now], ['UTC', true, false]);
  assert.strictEqual(harness.quietOf('22:00-07:00 Nowhere/Land').zone, 'UTC', 'a zone this server does not know is UTC');
  assert.strictEqual(harness.quietOf(v).says, '22:00\u201307:00 America/Vancouver');
  for (const bad of ['', 'at night', '25:00-07:00', '22:61-07:00', '8-8', '22:00', null, undefined]) assert.strictEqual(harness.quietOf(bad), null, String(bad));
});
test('what may ask: a loop and a key are held by What May Ask My AI and by quiet hours, a post written signed in never is', () => {
  const night = new Date('2026-12-18T09:30:00Z'), day = new Date('2026-12-18T20:00:00Z'), quiet = '22:00-07:00 America/Vancouver', B = harness.BORN;
  assert.strictEqual(harness.mayAsk({ askedBy: 'all' }, { viaLoop: true }), ''); assert.strictEqual(harness.mayAsk({}, { viaKey: true }), '');
  assert.strictEqual(harness.mayAsk({ askedBy: 'loops' }, { viaLoop: true }), ''); assert.strictEqual(harness.mayAsk({ askedBy: 'loops' }, { viaKey: true }), B.askedBy);
  assert.strictEqual(harness.mayAsk({ askedBy: 'site' }, { viaLoop: true }), B.askedBy); assert.strictEqual(harness.mayAsk({ askedBy: 'site' }, { viaKey: true }), B.askedBy);
  assert.strictEqual(harness.mayAsk({ askedBy: 'site', quiet }, { id: 1 }, night), '', 'the member, signed in, always asks');
  assert.strictEqual(harness.mayAsk({ quiet }, { viaLoop: true }, night), B.quiet); assert.strictEqual(harness.mayAsk({ quiet }, { viaKey: true }, night), B.quiet);
  assert.strictEqual(harness.mayAsk({ quiet }, { viaLoop: true }, day), ''); assert.strictEqual(harness.mayAsk({ quiet: 'whenever' }, { viaLoop: true }, night), '');
});
test('what a model is asked with: nothing where nothing is chosen, room for a long answer or hard thinking, and a wait that is only ever shorter', () => {
  assert.deepStrictEqual(harness.asking({}), {}); assert.deepStrictEqual(harness.asking(null), {}); assert.deepStrictEqual(harness.asking({ length: 'standard', effort: '', timeout: 0 }), {});
  assert.deepStrictEqual(harness.asking({ length: 'short' }), {}, 'a short answer is asked for in words: the room stays, since a model\'s thinking is counted in it');
  assert.deepStrictEqual(harness.asking({ length: 'long' }), { most: 12000 }); assert.deepStrictEqual(harness.asking({ effort: 'high' }), { most: 12000, effort: 'high' });
  assert.deepStrictEqual(harness.asking({ effort: 'low', timeout: 30 }), { effort: 'low', ms: 30000 }); assert.deepStrictEqual(harness.asking({ effort: 'extreme', timeout: 999 }), {});
  for (const ms of Object.values({ a: harness.asking({ timeout: 120 }).ms, b: harness.asking({ timeout: 60 }).ms })) assert.ok(ms < 180000, 'shorter than any service is given');
  assert.strictEqual(harness.lengthRule('standard'), ''); assert.strictEqual(harness.lengthRule(undefined), ''); assert.ok(/short answers/.test(harness.lengthRule('short')) && /at length/.test(harness.lengthRule('long')));
});
test('asked once more only where waiting can help, and the most models are the best scored among those asked', () => {
  assert.ok(harness.retries({ error: 'x', trouble: 'busy' }) && harness.retries({ error: 'x', how: 'no reply in time' }) && harness.retries({ error: 'x', how: 'status 503' }));
  for (const no of [{ error: 'x', trouble: 'key' }, { error: 'x', trouble: 'credit' }, { error: 'x', how: 'status 404' }, { error: 'x', how: 'status 400' }, { error: 'x', how: 'a reply with no words' }, { text: 'fine' }, null]) assert.ok(!harness.retries(no), JSON.stringify(no));
  const score = { a: 1, b: null, c: 9, d: 9, e: 5 }, of = x => score[x];
  assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 2, of), { kept: ['c', 'd'], left: ['a', 'b', 'e'] }); assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 3, of).kept, ['c', 'd', 'e'], 'kept in the order they were asked');
  assert.deepStrictEqual(harness.most(['b', 'a'], 1, of).kept, ['a'], 'one with no score comes after every one that has one');
  assert.deepStrictEqual(harness.most(['a', 'b'], 5, of), { kept: ['a', 'b'], left: [] }); assert.deepStrictEqual(harness.most(['a', 'b'], 0, of).kept, ['a', 'b']); assert.deepStrictEqual(harness.most(['a', 'b'], null, of).kept, ['a', 'b']);
});
test('the answering code keeps each setting where it says it does', () => {
  const src = fs.readFileSync(path.join(__dirname, 'ai.js'), 'utf8'), acts = fs.readFileSync(path.join(__dirname, 'acts.js'), 'utf8');
  assert.strictEqual((src.match(/\[tokens\]: opts\.most \|\| 6000/g) || []).length, 1); assert.ok(/max_tokens: opts\.most \|\| 6000/.test(src) && /maxOutputTokens: Math\.max\(8000, opts\.most \|\| 0\)/.test(src), 'the room for an answer, at each maker');
  assert.ok(/reasoning_effort: opts\.effort/.test(src) && /output_config: \{ effort \}/.test(src) && /thinkingConfig: \{ thinkingLevel: effort \}/.test(src), 'how hard to think, in each maker\'s own words');
  assert.ok(/if \(r\.status === 400 && body\.reasoning_effort\) \{ delete body\.reasoning_effort;/.test(src) && /if \(r\.status === 400 && effort\) \{ effort = ''; r = await send\(\); \}/.test(src) && /if \(r\.status === 400 && opts\.effort\) r = await send\(''\);/.test(src), 'a model that takes no such choice is asked again without it');
  assert.ok(/const ms = opts\.ms \|\| 180000;/.test(src) && (src.match(/ms: opts\.ms \|\| 240000/g) || []).length === 2, 'how long it is waited for');
  assert.ok(/\{ web, cache: !!through, code, \.\.\.asking \}/.test(src) && /!via\.rank && harness\.lengthRule\(chose\.length\)/.test(src));
  assert.ok(/if \(!via\.got && chose\.retry && !retried && !spent && !rounds && harness\.retries\(got\)\)/.test(src), 'once, and never after something was read through a connection');
  assert.ok(/if \(replied\.length && !opts\.again\) \{ const c = await harnessOf\(me\)\.catch\(\(\) => null\);\n\s+if \(c && !c\.followUps\) \{ followUps = false;/.test(src) && /const ag = ag0 && \(followUps \|\| refs\.includes\(ag0\.id\)\) \? ag0 : null;/.test(src));
  assert.ok(/const no = harness\.mayAsk\(set, me\);/.test(src) && /harness\.BORN\.askedBy, harness\.BORN\.quiet\];/.test(src), 'a post a setting stopped is no failure of a model');
  assert.ok(/chose\.actions !== 'off'\) \{ try \{ through = await acts\.acting\([^\n]+readOnly: chose\.actions === 'read',/.test(src) && /const offer = c => offered\(c\)\.filter\(a => !readOnly \|\| !a\.changes\);/.test(acts) && !/[^.]offered\(c\)\.find/.test(acts.replace(/const offer = [^\n]+/, '')));
  assert.ok(/if \(chose\.media === 'none' \|\| \(chose\.media === 'pictures' && x\.kind === 'video'\)\)/.test(src) && /if \(k\.kind !== 'video' && set\.media !== 'none'\) continue;/.test(src));
  assert.ok(/const batchLoop = !!\(set\.batchLoops && me\.viaLoop && !opts\.again\) && !refs\.includes\(/.test(src));
  assert.ok(/harness\.most\(ready, set\.maxModels,/.test(src));
});
test('an answer is emailed once for a post, to a member who chose so, and the count lines are left off posts only for a member who chose that', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), src = read('ai.js'), server = read('server.js'), posts = read('page/posts.js');
  assert.ok(/if \(chose\.email && answered && !me\.viaLoop && !via\.rank && !via\.flow && !via\.team && !via\.teamSaid && onceMailed\(p\.id\)\)/.test(src), 'not a loop, a team, a workflow or a ranking, and once for a post');
  assert.ok(/answered: async \(site, me, x\) => \{/.test(server) && /if \(await quietNow\(me\.id\)\.catch\(\(\) => false\)\) return console\.log\('\[ai\] an answer was not emailed/.test(server), 'never to a member whose notifications are off');
  assert.ok(!/console\.log\([^\n]*x\.title/.test(server), 'the log never holds the answer\'s words');
  assert.ok(/if \(!me \|\| \(await harnessOf\(me\)\)\.showCost\) return undefined;/.test(src) && /hides: await ai\.hiddenCounts\(me\)\.catch\(\(\) => undefined\)/.test(server));
  assert.ok(/const hides = ME && Array\.isArray\(ME\.hides\) && ME\.hides\.length \? new Set\(ME\.hides\) : null;/.test(posts) && /if \(hides && m && hides\.has\(m\[1\]\.toLowerCase\(\)\)\) continue;/.test(posts));
  assert.ok(/answered your post/.test(harness.answerMailTitle('Claude Fable 5.2')) && harness.answerMailFoot('AI Answer Notifications', 'AI Settings', 'https://mench.com/aisettings').includes('https://mench.com/aisettings'));
});
// Off the Record (18 December)
test('Off the Record: a command under @AICommands, and what is the member\'s own is left out wherever an answer would be told or kept it', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), src = read('ai.js'), brief = read('brief.js'), distill = read('apps/7694817.js');
  const u = by.get('OffTheRecord'); assert.deepStrictEqual(u.under, [['AICommands', 14]]); assert.ok(!('asks' in u) && /[Oo]nly this reference does/.test(u.bio) && /is still told/.test(u.bio) && u.bio.split('\n').length === 2);
  assert.strictEqual(harness.OFF_RECORD.asks, 'offrecord'); assert.ok(/off the record/.test(harness.offRecordSays()));
  // what is theirs to switch is not told; what a site, a workspace or a project sets still is
  assert.ok(/&& !\(bare && SWITCHED\.has\(r\.from\)\)\)/.test(brief) && /const SWITCHED = new Set\(\['own', 'saved', 'pack'\]\);/.test(brief));
  assert.ok(/const bare = !!\(await askedBy\(p\.id\)\.catch\(\(\) => \(\{\}\)\)\)\.offrecord;/.test(src) && /brief\.gather\(\{ site, me, p, text, skip: never, agent, bare \}\)/.test(src));
  // nothing kept of the conversation is told, no summary is written after it, and no notebook is told or kept
  assert.ok(/if \(!me\.viaKey && !me\.viaLoop && !offRecord\) try \{ tmDoer = /.test(src) && /notebook = agent && !offRecord \? await agents\.notebookOf\(me, agent\)/.test(src));
  assert.ok(/if \(tm && tmDoer\) threadKeep\(/.test(src) && /if \(agent && notebook && notebook\.on && plan\.notebook\) agents\.noteKeep\(/.test(src), 'both follow from what was not read');
  // a post of context found near the post by its words is not told either; should that not be read, no post near it is told
  assert.ok(/if \(offRecord && around\.posts\.length\) try \{/.test(src) && /around = \{ \.\.\.around, posts: around\.posts\.filter\(x => !ctx\.has\(/.test(src) && /\} catch \(e\) \{ around = \{ \.\.\.around, posts: \[\] \};/.test(src));
  // the answer says so on itself, and that reference is how a later summary and Distill pass both posts over
  assert.ok(/if \(offRecord && offAsk\.handles && offAsk\.handles\.offrecord\) said\.push\('@' \+ offAsk\.handles\.offrecord \+ ' ' \+ harness\.offRecordSays\(\)\);/.test(src));
  assert.ok(/for \(const r of rows\) \{ if \(quiet\.has\(N\(r\.id\)\)\) continue; const text = await readAs\(r, me\);/.test(src) && /for \(const id of order\) \{ if \(quiet\.has\(id\)\) continue;/.test(distill) && /if \(quiet\.has\(N\(p\.id\)\)\) throw new Say/.test(distill));
});
if (!process.exitCode) console.log('harness: ' + passed + ' tests passed');
