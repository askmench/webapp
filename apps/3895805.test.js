// AI Settings' AI Features (apps/3895805.js): what the ledger is asked to hold, who does a feature for a member, and
// how a model's suggestion for a hashtag is read
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('./3895805');
require('../skills').stub();                                  // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('who does a feature: nobody without a connection, the first connection by default, what the member chose, nobody once turned off', () => {
  const versions = new Map([[901, { app: 10, model: 'gpt-6.3-astra' }], [902, { app: 20, model: 'claude-fable-5-2' }], [903, { app: 30, model: 'gone-1' }]]);
  const connected = [{ app: 20, conn: 5002 }, { app: 10, conn: 5001 }];      // ChatGPT (10) was connected first, then Claude (20)
  assert.strictEqual(F.doer({ connected: [], versions }), null, 'no AI app connected: it does nothing, and Mench pays for no AI');
  assert.deepStrictEqual(F.doer({ connected, versions }), { app: 10, model: '', version: 0, how: 'default' }, 'chose nothing: on, done by the app they connected first');
  assert.deepStrictEqual(F.doer({ connected: [{ app: 20, conn: 7 }], versions }), { app: 20, model: '', version: 0, how: 'default' }, 'one connection: that one');
  assert.deepStrictEqual(F.doer({ chosen: 20, offId: 99, connected, versions }), { app: 20, model: '', version: 0, how: 'chosen' }, 'an app they chose, with whichever model it answers with');
  assert.deepStrictEqual(F.doer({ chosen: 902, offId: 99, connected, versions }), { app: 20, model: 'claude-fable-5-2', version: 902, how: 'chosen' }, 'one model they chose');
  assert.strictEqual(F.doer({ chosen: 99, offId: 99, connected, versions }), null, 'turned off');
  assert.deepStrictEqual(F.doer({ chosen: 903, offId: 99, connected, versions }), { app: 10, model: '', version: 0, how: 'default' }, 'a model of an app they no longer have connected: their default does it');
  assert.deepStrictEqual(F.doer({ chosen: 555, offId: 99, connected, versions }), { app: 10, model: '', version: 0, how: 'default' }, 'a user that is no app and no version: their default does it');
  assert.strictEqual(F.doer({ chosen: 99, offId: 99, connected: [], versions }), null);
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
  const t = F.askTag('Some words'); assert.ok(/^\(NameANoteByItsIntention\)/.test(t.system) && /"intent" "hashtag"/.test(t.system) && /^words = Some words$/m.test(t.text));
});
test('naming a post no longer searches for posts that may say the same, and the AI is asked beside it', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), at = server.indexOf('  async naming(site, body, me) {'), body = server.slice(at, server.indexOf('\n  },', at));
  assert.ok(at > 0 && !/api\.search|similar/.test(body), 'api.naming reads the title, and searches nothing');
  assert.ok(/pub\.freeTag\(q, base\)/.test(body), 'the hashtag it hands back is free to take');
  const page = fs.readFileSync(path.join(__dirname, '..', 'page', 'composer.js'), 'utf8');
  assert.ok(!/r\.similar|id="similar"/.test(page), 'the page lists no similar posts');
  assert.ok(/if \(r\.by && !r\.limited\) tagIt\(f, r\.by\.name\)/.test(page) && /post\('\/api\/ai\/hashtag', \{ text \}\)/.test(page), 'and asks for the suggestion only where the server says who will make it');
  // a use of an AI is kept with what it took: the suggestion through aside, the reading of a draft through kept
  const ai = fs.readFileSync(path.join(__dirname, '..', 'ai.js'), 'utf8');
  assert.ok(/made = await aside\(site, me, \{ app: d\.app\.handle, model: d\.h\.model, may: \(\) => within\(draftsNamed, me\.id, 60\)/.test(ai));
  assert.ok(/if \(fu && alone\) await kept\(site, me, \{ app, h, model, got,/.test(ai), 'what reading a draft took is kept too, and only where it can be kept for its member alone');
  assert.ok(/if \(!fu \|\| !alone\) return none\('off'\);/.test(ai), 'no suggestion is made where its note could not be limited to its member');
  assert.ok(/if \(await features\.isOff\(me, featuresOf\.BORN\.refs\)\.catch\(\(\) => false\)\) return none\('off'\);/.test(ai), 'a draft is not read once its member turned that feature off');
});
if (!process.exitCode) console.log('aifeatures: ' + passed + ' tests passed');
