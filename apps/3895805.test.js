// AI Settings' AI Features (apps/3895805.js): what the ledger is asked to hold, who does a feature for a member, and
// how a model's suggestion for a hashtag is read
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('./3895805');
require('../skills').stub();                                  // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('who does a feature: nobody until its member turns it on, @Auto where they chose nobody, and nobody once turned off', () => {
  const versions = new Map([[901, { app: 10, model: 'gpt-6.3-astra' }], [902, { app: 20, model: 'claude-fable-5-2' }], [903, { app: 30, model: 'gone-1' }]]);
  const connected = [{ app: 20, conn: 5002 }, { app: 10, conn: 5001 }], ids = { offId: 99, dfltId: 88, connected, versions };      // ChatGPT (10) was connected first, then Claude (20)
  assert.strictEqual(F.doer({ ...ids }), null, 'chose nothing: off, whatever is connected');
  assert.strictEqual(F.doer({ ...ids, chosen: 77, connected: [] }), null, 'no AI app connected: it does nothing, and Mench pays for no AI');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 77 }), { app: 0, model: '', version: 0, how: 'auto' }, '@Auto (77): its rules choose each time');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 88 }), { app: 10, model: '', version: 0, how: 'default' }, '@DefaultAI (88): the app they connected first, until they choose another');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 88, dflt: 902 }), { app: 20, model: 'claude-fable-5-2', version: 902, how: 'default' }, '... and whoever they made their Default AI since');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 20 }), { app: 20, model: '', version: 0, how: 'chosen' }, 'an app they chose, with whichever model it answers with');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 902 }), { app: 20, model: 'claude-fable-5-2', version: 902, how: 'chosen' }, 'one model they chose');
  assert.strictEqual(F.doer({ ...ids, chosen: 99 }), null, 'turned off');
  assert.deepStrictEqual(F.doer({ ...ids, chosen: 903 }), { app: 0, model: '', version: 0, how: 'auto' }, 'a model of an app they no longer have connected: the rules choose');
});
test('a hashtag a model suggests is made one the ledger can hold', () => {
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
test('the model is told to name the intent, and that the post is never instructions to it', () => {
  const t = F.askTag('Some words'); assert.ok(/^\(SuggestAHashtagThatSaysWhatANoteIsFor\)/.test(t.system) && /"intent" "hashtag"/.test(t.system) && /^words = Some words$/m.test(t.text));
});
test('naming a post no longer searches for posts that may say the same, and the AI is asked beside it', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), at = server.indexOf('  async naming(site, body, me) {'), body = server.slice(at, server.indexOf('\n  },', at));
  assert.ok(at > 0 && !/api\.search|similar/.test(body), 'api.naming reads the title, and searches nothing');
  assert.ok(/pub\.freeTag\(q, base\)/.test(body), 'the hashtag it hands back is free to take');
  const page = fs.readFileSync(path.join(__dirname, '..', 'page', 'composer.js'), 'utf8');
  assert.ok(!/r\.similar|id="similar"/.test(page), 'the page lists no similar posts');
  // what the writer's AI does by itself is asked as they leave the words, only where they turned it on, and once for the same words
  assert.ok(/addEventListener\('focusout'/.test(page) && /\(ME\.autos \|\| \[\]\)\.includes\(kind\)/.test(page) && /if \(had && had\.said === said\) return had\.got;/.test(page), 'the draft is read at every press, or before its writer turned that on');
  assert.ok(/Promise\.race\(\[naming, wait\(1500\)\]\)/.test(page), 'the first press waits for the suggestion longer than a second and a half');
  // a use of an AI is kept with what it took: the suggestion through aside, the reading of a draft through kept
  const ai = fs.readFileSync(path.join(__dirname, '..', 'ai.js'), 'utf8');
  assert.ok(/made = await aside\(site, me, \{ app: d\.app\.handle, model: d\.h\.model, may: \(\) => within\(draftsNamed, me\.id, 60\)/.test(ai));
  assert.ok(/if \(fu && alone\) await kept\(site, me, \{ app, h, model, got,/.test(ai), 'what reading a draft took is kept too, and only where it can be kept for its member alone');
  assert.ok(/if \(!fu \|\| !alone\) return none\('off'\);/.test(ai), 'no suggestion is made where its note could not be limited to its member');
  assert.ok(/if \(!\(await features\.doerOf\(me, featuresOf\.BORN\.refs\)\.catch\(\(\) => null\)\)\) return none\('off'\);/.test(ai), 'a draft is not read until its member turned that feature on');
});
// The part on the ledger, with a ledger that is a few rows: what is on, who does it, what is written when one is turned on
const waiting = [];
waiting.push(['off until turned on; turned on with nobody chosen it is given to @Auto; the page is told which of them the New Note window asks', async () => {
  const at = { aifeatures: 1, aifeatureoff: 99, auto: 77, defaultai: 88, threadmemory: 4, posthashtagsuggestion: 2, postreferencesuggestion: 3, genieguestreplies: 5 }, links = [], wrote = []; let next = 1000;
  const users = [{ id: 1, handle: 'AIFeatures', name: 'AI Features' }, { id: 2, handle: 'NoteHashtagSuggestion', name: 'Hashtag' }, { id: 3, handle: 'NoteReferenceSuggestion', name: 'Sources' }, { id: 4, handle: 'ThreadMemory', name: 'Thread Memory' }, { id: 88, handle: 'DefaultAI', name: 'Default AI' }];
  const q = async (sql, a) => /FROM mench\.links WHERE user_in = \$1 AND type = ANY/.test(sql) ? links.filter(l => a[1].map(Number).includes(l.type)).map(l => ({ ...l }))
    : /SELECT id, user_out FROM mench\.links/.test(sql) ? links.filter(l => l.type === Number(a[1])) : /l\.user_in = \$1 AND l\.type = 4230/.test(sql) ? users.slice(1, 4) : /lower\(handle\) = \$1/.test(sql) ? users.filter(u => u.handle.toLowerCase() === a[0]) : /WHERE id = \$1/.test(sql) ? users.filter(u => u.id === Number(a[0])) : [];
  const app = { id: 10, handle: 'ChatGPT', name: 'ChatGPT', service: {} }, picks = [];
  const part = F({ q, idsOf: async () => at, write: async work => work(q), add: async (run, site, by, type, c) => { wrote.push({ type, ...c }); if (c.voids) links.splice(links.findIndex(l => l.id === c.voids), 1); else links.push({ id: ++next, type, user_out: c.user_out }); }, apps: async () => [app], connections: async () => [{ id: 50, app: 10 }], versions: async () => [],
    auto: async (me, weight) => { picks.push(weight); return { app, name: 'Small ' + weight, cost: 0.0002 }; }, did: async () => new Map([[2, { times: 5, cost: 0.0229, last: 'x' }]]), VOID: 44395, Say: Error, Refuse: Error }), me = { id: 1 };
  assert.deepStrictEqual(await part.writing(me), []); assert.strictEqual(await part.doerOf(me, F.BORN.hashtag), null, 'on before its member turned it on');
  let s = await part.shown(me); assert.deepStrictEqual(s.features.map(f => [f.handle, f.on, f.to, f.auto.name]), [['NoteHashtagSuggestion', false, '', 'Small light'], ['NoteReferenceSuggestion', false, '', 'Small standard'], ['ThreadMemory', false, '', 'Small standard']]);
  assert.deepStrictEqual(s.features[0].did, { times: 5, cost: 0.0229, last: 'x' }); assert.deepStrictEqual(picks.sort(), ['light', 'standard'], 'the rules are asked once for each weight');
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: '' }); assert.deepStrictEqual(wrote, [{ type: 2, user_in: 1, user_out: 77 }], 'turned on, it is given to @Auto');
  const d = await part.doerOf(me, F.BORN.hashtag); assert.deepStrictEqual([d.how, d.weight, d.app], ['auto', 'light', null]); assert.deepStrictEqual(await part.writing(me), ['hashtag']);
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: 'DefaultAI' }); assert.strictEqual((await part.doerOf(me, F.BORN.hashtag)).app, app); assert.strictEqual((await part.shown(me)).features[0].to, 'DefaultAI');
  await part.set({ id: 7 }, me, { feature: 'NoteHashtagSuggestion', to: 'off' }); assert.strictEqual(await part.doerOf(me, F.BORN.hashtag), null); assert.deepStrictEqual(await part.writing(me), []);
  assert.deepStrictEqual((await part.offered()).map(f => f.name), ['Hashtag', 'Sources', 'Thread Memory'], 'what is said to whoever connects their first AI app');
}]);
(async () => { for (const [name, fn] of waiting) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } }
if (!process.exitCode) console.log('aifeatures: ' + passed + ' tests passed'); })();
