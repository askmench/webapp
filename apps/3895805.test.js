// AI Settings' AI Features (apps/3895805.js): what the ledger is asked to hold, who does a feature for a member, and
// how a model's suggestion for a hashtag is read
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('./3895805');
require('../skills').stub();                                  // what a model is told is on the ledger: here each skill stands in as the bare list of what it holds
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('everything is a user: the list, what a feature turned off points to, and each feature under the list', () => {
  const by = new Map(F.SPEC.users.map(u => [u.handle, u]));
  assert.strictEqual(F.SPEC.users.length, 3 + F.FEATURES.length);      // the list, Off, Default AI, and each feature
  assert.strictEqual(new Set(F.SPEC.users.map(u => u.handle.toLowerCase())).size, F.SPEC.users.length, 'no handle twice');
  for (const u of F.SPEC.users) { assert.ok(/^[A-Za-z][A-Za-z0-9]{1,40}$/.test(u.handle), u.handle); assert.ok(u.name && u.bio && /^fa[rsb] fa-[a-z-]+$/.test(u.cover), u.handle + ' has a name, a picture and says what it is'); assert.ok(!/[@#]/.test(u.name)); }
  assert.ok(by.get('AIFeatures') && !by.get('AIFeatures').under, 'the list stands by itself');
  assert.ok(by.get('AIFeatureOff') && !by.get('AIFeatureOff').under, 'Off is under no list: it is no feature');
  F.FEATURES.forEach((f, i) => assert.deepStrictEqual(by.get(f.handle).under, [['AIFeatures', i + 1], ['Follows'], ['HiddenTransaction']], f.handle + ' is listed in its place, and is a hidden type of link from a member to who does it'));
  // what the code looks up is what was written
  assert.deepStrictEqual(Object.values(F.BORN).sort(), F.SPEC.users.map(u => u.handle.toLowerCase()).sort());
  // only the list's own fields go to the ledger: how a feature chooses its default is the code's
  for (const u of F.SPEC.users) assert.deepStrictEqual(Object.keys(u).filter(k => !['handle', 'name', 'cover', 'bio', 'under'].includes(k)), []);
});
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
test('Default AI: the AI app connected first until another is chosen, and what the features given to nobody follow', () => {
  const F = require('./3895805'), connected = [{ app: 30, conn: 900 }, { app: 20, conn: 500 }], versions = new Map([[77, { app: 30, model: 'm-77' }], [88, { app: 99, model: 'm-88' }]]);
  assert.strictEqual(F.defaultPick({ connected: [] }), null, 'with no AI app connected there is none');
  assert.deepStrictEqual(F.defaultPick({ connected, versions }), { app: 20, model: '', version: 0, how: 'first' }, 'chosen nothing: the oldest connection');
  assert.deepStrictEqual(F.defaultPick({ chosen: 30, connected, versions }), { app: 30, model: '', version: 0, how: 'chosen' }, 'an app');
  assert.deepStrictEqual(F.defaultPick({ chosen: 77, connected, versions }), { app: 30, model: 'm-77', version: 77, how: 'chosen' }, 'one version of a connected app');
  assert.strictEqual(F.defaultPick({ chosen: 88, connected, versions }).how, 'first', 'a version of an app no longer connected: the first again');
  assert.strictEqual(F.defaultPick({ chosen: 12345, connected, versions }).how, 'first', 'an app disconnected since: the first again');
  // a feature its member gave to nobody is done by their default
  assert.deepStrictEqual(F.doer({ connected, versions, dflt: 77 }), { app: 30, model: 'm-77', version: 77, how: 'default' });
  assert.deepStrictEqual(F.doer({ connected, versions }), { app: 20, model: '', version: 0, how: 'default' });
  assert.strictEqual(F.doer({ chosen: 20, connected, versions, dflt: 30 }).app, 20, 'a feature given to one app keeps it');
  // on the ledger: beside @Auto among the AI apps, and a hidden type of link
  const u = F.SPEC.users.find(x => x.handle === 'DefaultAI');
  assert.ok(u && u.under.some(([h]) => h === 'AIApps') && u.under.some(([h]) => h === 'HiddenTransaction'));
  const fs = require('fs'), path = require('path'), ai = fs.readFileSync(path.join(__dirname, '..', 'ai.js'), 'utf8');
  assert.ok(/const dfltApp = all\.find\(a => a\.dflt && refs\.includes\(a\.id\)\)/.test(ai) && /add\(d\.app\.id, d\.model \|\| LATEST\)/.test(ai), 'a post that references it is answered by the default, as if it had been referenced itself');
});
if (!process.exitCode) console.log('aifeatures: ' + passed + ' tests passed');
