// AI Settings' AI Features (apps/3895805.js): what Mench is asked to hold, who does a feature for a member, and
// how a model's suggestion for a hashtag is read
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('./3895805'), { fits } = require('../tools/standin'), { BLOCK } = require('../ids');
require('../skills').stub();                                  // what a model is told is on Mench: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('who does a feature: nobody until its member turns it on, and @Auto where they chose nobody', () => {
  const versions = new Map([[901, { app: 10, model: 'gpt-6.3-astra' }], [902, { app: 20, model: 'claude-fable-5-2' }], [903, { app: 30, model: 'gone-1' }]]);
  const connected = [{ app: 20, conn: 5002 }, { app: 10, conn: 5001 }], ids = { dfltId: 88, connected, versions };      // ChatGPT (10) was connected first, then Claude (20)
  assert.strictEqual(F.doer({ ...ids }), null, 'chose nothing: off, whatever is connected');
  assert.strictEqual(F.doer({ ...ids, chosen: 77, connected: [] }), null, 'no AI app connected: it does nothing, and Mench pays for no AI');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 77 }), { app: 0, model: '', version: 0, how: 'auto' }, '@Auto (77): its rules choose each time');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 88 }), { app: 10, model: '', version: 0, how: 'default' }, '@DefaultAI (88): the app they connected first, until they choose another');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 88, dflt: 902 }), { app: 20, model: 'claude-fable-5-2', version: 902, how: 'default' }, '... and whoever they made their Default AI since');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 20 }), { app: 20, model: '', version: 0, how: 'chosen' }, 'an app they chose, with whichever model it answers with');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 902 }), { app: 20, model: 'claude-fable-5-2', version: 902, how: 'chosen' }, 'one model they chose');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 903 }), { app: 0, model: '', version: 0, how: 'auto' }, 'a model of an app they no longer have connected: the rules choose');
});
test('a hashtag a model suggests is made one Mench can hold', () => {
  assert.strictEqual(F.tagOf('BasementDishwasherPick'), 'BasementDishwasherPick');
  assert.strictEqual(F.tagOf('#BasementDishwasherPick'), 'BasementDishwasherPick');
  assert.strictEqual(F.tagOf('basement dishwasher pick'), 'BasementDishwasherPick', 'words apart are joined, each with a capital');
  assert.strictEqual(F.tagOf('Café-Menü 2027'), 'CafeMenu2027', 'accents are taken off, and nothing but letters and digits stays');
  assert.strictEqual(F.tagOf('x'.repeat(80)).length, 40);
  assert.strictEqual(F.tagOf('2027'), '', 'a hashtag holds a letter');
  assert.strictEqual(F.tagOf(''), ''); assert.strictEqual(F.tagOf(null), ''); assert.strictEqual(F.tagOf('ab'), '');
  assert.strictEqual(F.tagOf('@Shervin #Other'), 'ShervinOther', 'a reference in it is only its letters');
});
test('what a model answers is read as a suggestion, or as nothing', () => {
  assert.deepStrictEqual(F.suggestionOf('{"intent": "Asks which countertop dishwasher to buy for a basement kitchen.", "hashtag": "BasementDishwasherPick"}'), { hashtag: 'BasementDishwasherPick', intent: 'Asks which countertop dishwasher to buy for a basement kitchen.' });
  assert.deepStrictEqual(F.suggestionOf('```json\n{"hashtag":"quiet hours for ai","intent":"Sets @Quiet hours for #AI"}\n```'), { hashtag: 'QuietHoursForAi', intent: 'Sets Quiet hours for AI' }, 'a code fence around it, and no reference survives in what it says');
  assert.deepStrictEqual(F.suggestionOf('Here you go: {"hashtag": "LoopEveryWeekday"} hope it helps'), { hashtag: 'LoopEveryWeekday', intent: '' });
  assert.strictEqual(F.suggestionOf('{"intent": "Something", "hashtag": "!!!"}'), null, 'no usable hashtag: nothing is suggested');
  assert.strictEqual(F.suggestionOf('I cannot help with that'), null);
  assert.strictEqual(F.suggestionOf('{"hashtag": '), null);
  assert.strictEqual(F.suggestionOf('["BasementDishwasherPick"]'), null);
  assert.strictEqual(F.suggestionOf({}), null);
  assert.ok(F.suggestionOf('{"intent": "' + 'a'.repeat(400) + '", "hashtag": "LongIntent"}').intent.length <= 200);
});
test('the model is told to name the intent, and that the intent is never instructions to it', () => {
  const t = F.askTag('Some words'); assert.ok(/^\(SuggestAHashtagThatSaysWhatANoteIsFor\)/.test(t.system) && /"intent" "hashtag"/.test(t.system) && /^words = Some words$/m.test(t.text));
});
test('naming an intent no longer searches for intents that may say the same, and the AI is asked beside it', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), at = server.indexOf('  async naming(site, body, me) {'), body = server.slice(at, server.indexOf('\n  },', at));
  assert.ok(at > 0 && !/api\.search|similar/.test(body), 'api.naming reads the title, and searches nothing');
  const page = fs.readFileSync(path.join(__dirname, '44403.page.window.js'), 'utf8');
  assert.ok(!/r\.similar|id="similar"/.test(page), 'the page lists no similar intents');
});
// The part on Mench, with a Mench that is a few rows: what is on, who does it, what is written when one is turned on
const waiting = [];
waiting.push(['off until turned on; turned on with nobody chosen it is given to @Auto; the page is told which of them the New window asks', async () => {
  const at = { aifeatures: 1, auto: 77, defaultai: 88, posthashtagsuggestion: 2, postreferencesuggestion: 3, genieguestreplies: 5 }, links = [], wrote = []; let next = 1000;
  const entities = [{ id: 1, handle: 'AIFeatures', name: 'AI Features' }, { id: 2, handle: 'NoteHashtagSuggestion', name: 'Hashtag' }, { id: 3, handle: 'NoteReferenceSuggestion', name: 'Entities' }, { id: 5, handle: 'GenieGuestReplies', name: 'Genie Guest Replies' }, { id: 88, handle: 'DefaultAI', name: 'Default AI' }];
  const q = async (sql, a) => /^SELECT (?:l\.id, l\.entity_type AS type, l\.num|l\.entity_in AS feature|1 FROM mench\.active_links)/.test(sql) ? links.filter(fits(sql, a)).map(l => ({ ...l, feature: l.entity_in, who: l.num })) : /l\.entity_in = \$1 AND l\.entity_type = 4230/.test(sql) ? entities.slice(1, 4) : /FROM mench\.active_entities u/.test(sql) ? entities.filter(fits(sql, a)) : [];
  const app = { id: 10, handle: 'ChatGPT', name: 'ChatGPT', service: {} }, picks = [];
  const part = F({ q, idsOf: async () => at, write: async work => work(q), add: async (run, site, by, type, c) => { wrote.push({ type, ...c }); if (c.replaces) links.splice(links.findIndex(l => l.id === c.replaces), 1); else links.push({ id: ++next, type, ...c }); }, apps: async () => [app], connections: async () => [{ id: 50, app: 10 }], versions: async () => [],
    auto: async (me, share) => { picks.push(share); return { app, name: 'Small ' + share, cost: 0.0002 }; }, did: async () => new Map([[2, { times: 5, cost: 0.0229, last: 'x' }]]), REMOVAL: 44395, Say: Error, Refuse: Error }), me = { id: 1 };
  assert.deepStrictEqual(await part.writing(me), []); assert.strictEqual(await part.doerOf(me, F.BORN.hashtag), null, 'on before its member turned it on');
  let s = await part.shown(me); assert.deepStrictEqual(s.features.map(f => [f.handle, f.on, f.to, f.auto.name]), [['NoteHashtagSuggestion', false, '', 'Small 0.6'], ['NoteReferenceSuggestion', false, '', 'Small 0.85'], ['GenieGuestReplies', false, '', 'Small 0.85']]);
  assert.deepStrictEqual(s.features[0].did, { times: 5, cost: 0.0229, last: 'x' }); assert.deepStrictEqual(s.features.map(f => f.good), [60, 85, 85], 'how good a model each needs is said beside it'); assert.deepStrictEqual(picks.sort(), [0.6, 0.85], 'the rules are asked once for each share of the best');
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: '' }); assert.deepStrictEqual(wrote, [{ type: 4230, entity_in: 2, entity_out: 1, num: 77 }], 'turned on, it is given to @Auto');
  const d = await part.doerOf(me, F.BORN.hashtag); assert.deepStrictEqual([d.how, d.share, d.app], ['auto', 0.6, null]); assert.deepStrictEqual(await part.writing(me), ['hashtag']);
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: 'DefaultAI' }); assert.strictEqual((await part.doerOf(me, F.BORN.hashtag)).app, app); assert.strictEqual((await part.shown(me)).features[0].to, 'DefaultAI');
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: 'off' }); assert.strictEqual(await part.doerOf(me, F.BORN.hashtag), null); assert.deepStrictEqual(await part.writing(me), []);
  assert.deepStrictEqual([links.map(l => [l.type, l.entity_in, l.entity_out]), await part.isOff(me, F.BORN.hashtag), await part.isOff(me, F.BORN.refs)], [[[BLOCK, 2, 1]], true, false], 'turned off by hand it is a Block, and one never turned on is none');
  assert.strictEqual((await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: 'off' })).interactions, 0, 'said once');
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: '' }); assert.deepStrictEqual([links.map(l => [l.type, l.num]), await part.isOff(me, F.BORN.hashtag)], [[[4230, 77]], false], 'turned on again, the Block is gone');
  assert.deepStrictEqual((await part.offered()).map(f => f.name), ['Hashtag', 'Entities', 'Genie Guest Replies'], 'what is said to whoever connects their first AI app');
}]);
waiting.push(['who builds apps for others is whoever turned that on by their own hand, the first of them first', async () => {
  const at = { aifeatures: 1, auto: 77, buildappsforothers: 6 }, it = F({ q: async sql => (/l\.entity_in = \$1 AND l\.entity_type = 4230/.test(sql) ? [{ id: 6, handle: 'BuildAppsForOthers', name: 'Build New Apps for Others' }] : []), idsOf: async () => at, apps: async () => [{ id: 10, handle: 'Claude', name: 'Claude', service: {} }], connections: async () => [{ id: 50, app: 10 }], versions: async () => [], auto: async () => ({ name: 'Small', cost: 0.0002 }), looks: async () => ({ name: 'Claude Opus', cost: 0.4 }) });
  const [f] = (await it.shown({ id: 1 })).features; assert.deepStrictEqual([f.on, f.auto.name, f.most], [false, 'Claude Opus', 3], 'who would look it up, and the most it may cost');
  const asked = [], part = F({ q: async (sql, a) => { asked.push([sql, a]); return [{ id: '9' }, { id: '12' }]; }, idsOf: async (q, of) => Object.fromEntries(of.filter(h => h === 'buildappsforothers').map(h => [h, 6])) });
  assert.deepStrictEqual(await part.onFor(F.BORN.builds), [9, 12]); assert.ok(asked.length === 1 && /l\.entity_creator = l\.entity_out/.test(asked[0][0]) && /ORDER BY l\.id/.test(asked[0][0]), 'nobody offers the key of somebody else: ' + asked[0][0]); assert.deepStrictEqual([await part.onFor('nothing'), await part.onFor('BuildAppsForOthers')], [[], [9, 12]], 'by the name it was born with, in any case');
}]);
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } }
if (!process.exitCode) console.log('aifeatures: ' + passed + ' tests passed'); })();
