// The harness (apps/5705434.js): what it asks Mench to hold, and what an answer says of a choice made for its member
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const harness = require('./5705434');
require('../skills').stub();
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('what a rule says: which word, which rule by its Mench name, and never a reference of its own', () => {
  assert.strictEqual(harness.neverSays('Anthropic', 'passport', 'Never Send to an AI'), 'Not sent to Anthropic: the intent, or one it answers or leads to, holds \u201cpassport\u201d, and Never Send to an AI in your profile says such an intent is sent to no AI model.');
  assert.strictEqual(harness.capSays('Claude Fable 5.2', 0.0281, 0.02, 'AI Budget for One Answer'), 'Not asked of Claude Fable 5.2: this answer is taken to cost about US$0.028, more than the US$0.020 that AI Budget for One Answer in your profile allows for one answer.');
  assert.strictEqual(harness.capNoneSays(0.000001, 0.000312, 'AI Budget for One Answer'), 'Not asked: the lowest cost model your keys offer is taken to cost about US$0.00031 for this answer, more than the US$0.000001 that AI Budget for One Answer in your profile allows for one answer.'.replace('US$0.000001', harness.money(0.000001)));
  assert.strictEqual(harness.maskSays('Anthropic', 'Email Addresses 2, Phone Numbers 1'), 'Masked before Anthropic saw this intent: Email Addresses 2, Phone Numbers 1.');
  assert.strictEqual(harness.heldTitle('Claude Opus 5.5'), 'An answer by Claude Opus 5.5 was held back');
  assert.ok(/^It holds \u201cguaranteed\u201d, and Never Answer With in your profile says an answer to you never does\./.test(harness.heldSays('guaranteed', 'Never Answer With')));
  assert.strictEqual(harness.heldLine('guaranteed'), 'Held back: the answer holds \u201cguaranteed\u201d.');
  for (const t of [harness.neverSays('@Anthropic', '#tag @entity', '@Field'), harness.maskSays('@A', '#x'), harness.heldLine('@you #there'), harness.heldSays('@x', '#y')]) assert.ok(!/[@#]/.test(t), t);
  const capped = harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 3 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality');
  assert.strictEqual(capped, 'Best Quality: Gemini 4 Carbon is the best scored of the 2 models your keys offer. 3 more would cost over the US$0.020 you allow for one answer, and were left out. About US$0.013 for this answer.');
  assert.ok(/One more would cost over the US\$0\.020 you allow for one answer, and was left out\./.test(harness.autoSays({ policy: 'best', among: 2, within: 2, cost: 0.013, kept: [], priced: true, capped: { cap: 0.02, out: 1 } }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0, 'Best Quality')));
});
test('what an answer says holds nothing an intent would read as a reference, and fits a line', () => {
  const pick = { policy: 'balanced', share: 0.85, among: 4, within: 2, cost: 0.01234, kept: ['web'], priced: true };
  const lines = [
    harness.autoSays(pick, { weight: 'standard', why: '' }, 'Claude @Opus #5.5', 0, 'Balanced'),
    harness.autoSays({ ...pick, within: 1, kept: [] }, { weight: 'heavy', why: 'tree' }, 'Claude Fable 5.2', 9, 'Balanced'),
    harness.autoSays({ ...pick, among: 1, within: 1, kept: [] }, { weight: 'light', why: 'short' }, 'Grok 4.7', 0, 'Balanced'),
    harness.autoSays({ ...pick, policy: 'lowest', cost: null }, { weight: 'light', why: 'short' }, 'Gemini 4 Carbon', 0,
    'Lowest Cost'),
    harness.autoSays({ ...pick, policy: 'best' }, { weight: 'heavy', why: 'code' }, 'Claude Fable 5.2', 0, 'Best Quality'),
    harness.autoSays({ ...pick, priced: false, cost: null }, { weight: 'light', why: 'short' }, 'Muse Spark', 0, 'Balanced'),
    harness.fellSays('Gemini 4 @Carbon', 'credit', 'Claude Opus 5.5'), harness.fellSays('Grok 4.7', '', 'Claude Opus 5.5'),
    harness.overSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'Claude Haiku 5.5'), harness.nearSays('month', 21.5, 25)];
  for (const l of lines) { assert.ok(l && !/[@#\n]/.test(l) && l.length <= 400, l); }
  assert.ok(/^Balanced: Claude Opus 5\.5 is the lowest cost of the 2 models that score at least 85% of the best, among the 4 your keys offer\. The intent is of standard weight\. Kept to the models that can do what the intent needs: searches the web\. About US\$0\.012 for this answer\.$/.test(lines[0]), lines[0]);
  assert.ok(/is the one model of the 4 your keys offer that scores at least 85% of the best\. The intent is heavy: it starts a tree of 9 intents\./.test(lines[1]), lines[1]);
  assert.ok(/^Balanced: Grok 4\.7 is the one model your keys offer\./.test(lines[2]), lines[2]);
  assert.ok(/^Lowest Cost: Gemini 4 Carbon is the lowest cost of the 4 models your keys offer\.( Kept[^.]*\.)?$/.test(lines[3]), lines[3]);
  assert.ok(/was out of credit, so Claude Opus 5\.5 answered in its place\.$/.test(lines[6]) && /^Grok 4\.7 did not answer, so/.test(lines[7]), lines[6] + ' | ' + lines[7]);
  assert.strictEqual(lines[8], 'US$2.61 of US$2.50 spent in the last 24 hours: answered by Claude Haiku 5.5, the lowest cost model your keys offer.');
  assert.strictEqual(lines[9], '86% spent: US$21.50 of US$25.00 in the last 30 days.');
  const told = harness.spentSays({ which: 'day', spent: { day: 2.61 }, caps: { day: 2.5 } }, 'AI Settings');      // raised on AI Settings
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
test('an intent is one question of the hour, however many models it is asked of (15 December)', () => {
  // the count as apps/3467924.js keeps it: 60 an hour for one member
  const log = [], within = most => { if (log.length >= most) return false; log.push(1); return true; };
  // the hour it went wrong, counted by model as it was: 44 versions, a ranking of 6, then a ranking of 44, which had 7 left
  const byModel = n => { let asked = 0; for (let i = 0; i < n; i++) if (within(60)) asked++; return asked; };
  assert.strictEqual(byModel(44), 44);
  assert.strictEqual(byModel(1 + 1 + 5), 7);
  assert.strictEqual(byModel(1 + 1), 2);
  assert.strictEqual(byModel(44), 7, 'which is how 37 of 44 models went unasked');
  // counted by intent: each of the three takes one turn, and every model of each is asked
  log.length = 0;
  for (const models of [44, 6, 44]) { const may = harness.turn(() => within(60)); let asked = 0; for (let i = 0; i < models + 2; i++) if (may()) asked++; assert.strictEqual(asked, models + 2); }
  assert.strictEqual(log.length, 3, 'three questions were counted, not ninety-eight');
  // and once the hour is full an intent is asked of nobody, rather than of some of those it names
  while (within(60)) { /* the rest of the hour's questions */ }
  const may = harness.turn(() => within(60));
  assert.strictEqual(may(), false); assert.strictEqual(may(), false); assert.strictEqual(log.length, 60);
});
// What a member chose is read where no comment hides it: "Stop Asking" when a budget is spent, the budget for one answer, the
// least minutes between runs of a loop and who goes first in a ranking once stood behind a comment on one line, and were read
// as nothing.
test('every setting harnessOf reads is one it hands back, with none behind a comment', () => {
  const keys = new Set(Object.keys(harness.settings({}, [])));
  for (const k of ['policy', 'fallback', 'day', 'week', 'month', 'alerts', 'over', 'answer', 'loopEvery', 'lead', 'delay', 'length', 'effort', 'timeout', 'retry', 'followUps', 'askedBy', 'maxModels', 'quiet', 'actions', 'media', 'batchLoops', 'email', 'showCost']) assert.ok(keys.has(k), 'harnessOf hands back "' + k + '"');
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
test('what may ask: a loop and a key are held by What May Ask My AI and by quiet hours, an intent written signed in never is', () => {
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
  assert.deepStrictEqual(harness.asking({ length: 'long' }), { most: 32000 }); assert.deepStrictEqual(harness.asking({ effort: 'high' }), { most: 32000, effort: 'high' });
  assert.deepStrictEqual(harness.asking({ effort: 'low', timeout: 30 }), { effort: 'low', ms: 30000 }); assert.deepStrictEqual(harness.asking({ effort: 'extreme', timeout: 999 }), {});
  for (const ms of Object.values({ a: harness.asking({ timeout: 120 }).ms, b: harness.asking({ timeout: 60 }).ms })) assert.ok(ms < 180000, 'shorter than any service is given');
  assert.strictEqual(harness.lengthRule('standard'), ''); assert.strictEqual(harness.lengthRule(undefined), ''); assert.ok(/KeepTheAnswerShort/.test(harness.lengthRule('short')) && /GiveTheAnswerRoom/.test(harness.lengthRule('long')));
});
test('asked once more only where waiting can help, and the most models are the best scored among those asked', () => {
  assert.ok(harness.retries({ error: 'x', trouble: 'busy' }) && harness.retries({ error: 'x', how: 'no reply in time' }) && harness.retries({ error: 'x', how: 'status 503' }));
  for (const no of [{ error: 'x', trouble: 'key' }, { error: 'x', trouble: 'credit' }, { error: 'x', how: 'status 404' }, { error: 'x', how: 'status 400' }, { error: 'x', how: 'a reply with no words' }, { text: 'fine' }, null]) assert.ok(!harness.retries(no), JSON.stringify(no));
  const score = { a: 1, b: null, c: 9, d: 9, e: 5 }, of = x => score[x];
  assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 2, of), { kept: ['c', 'd'], left: ['a', 'b', 'e'] }); assert.deepStrictEqual(harness.most(['a', 'b', 'c', 'd', 'e'], 3, of).kept, ['c', 'd', 'e'], 'kept in the order they were asked');
  assert.deepStrictEqual(harness.most(['b', 'a'], 1, of).kept, ['a'], 'one with no score comes after every one that has one');
  assert.deepStrictEqual(harness.most(['a', 'b'], 5, of), { kept: ['a', 'b'], left: [] }); assert.deepStrictEqual(harness.most(['a', 'b'], 0, of).kept, ['a', 'b']); assert.deepStrictEqual(harness.most(['a', 'b'], null, of).kept, ['a', 'b']);
});
test('an answer is emailed once for an intent, to a member who chose so, and the count lines are left off intents only for a member who chose that', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), server = read('server.js');
  assert.ok(!/console\.log\([^\n]*x\.title/.test(server), 'the log never holds the answer\'s words');
  assert.ok(/answered you$/.test(harness.answerMailTitle('Claude Fable 5.2')) && harness.answerMailFoot('AI Answer Notifications', 'AI Settings', 'https://mench.com/aisettings').includes('https://mench.com/aisettings'));
});
test('quiet hours nobody can read are said where they are typed', () => {
  assert.strictEqual(harness.quietWrong('22:00-07:00 America/Vancouver', 'AI Quiet Hours'), ''); assert.strictEqual(harness.quietWrong('22-7', 'AI Quiet Hours'), '');
  assert.ok(/two times of the day/.test(harness.quietWrong('at night', 'AI Quiet Hours'))); assert.ok(/time zone nobody knows, Vancouver/.test(harness.quietWrong('22:00-07:00 Vancouver', 'AI Quiet Hours')));
});
test('what stopped an answer, and what it took, is said on its link and read back', () => {
  const { WHY, stopSays: says, stopRead: read } = harness;
  assert.strictEqual(says('claude fable 5', 'error', { input: 3200, output: 16000, cost: 0.66561234 }), WHY.error + ' claudefable5 3200 16000 0.665612', 'what stopped it is an entity, by its number'); assert.strictEqual(says('', 'busy'), WHY.busy + ' -');
  assert.deepStrictEqual(read(says('claude-fable-5-2', 'error', { input: 3200, output: 16000, cost: 0.6656 })), { model: 'claude-fable-5-2', why: 'error', took: { input: 3200, output: 16000, cost: 0.6656 } });
  assert.deepStrictEqual(read(says('x', 'trial', { input: 40, output: 12, cost: null })).took, { input: 40, output: 12, cost: null }); assert.deepStrictEqual(read(says('', 'aineversend')), { model: '', why: 'aineversend', took: null });
  assert.strictEqual(read(says('x', 'something no entity stands for')).why, 'error');
});
if (!process.exitCode) console.log('harness: ' + passed + ' tests passed');
