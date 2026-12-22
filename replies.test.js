// node replies.test.js: who answers a reply to a post an AI wrote
'use strict';
const assert = require('assert');
const { plans } = require('./replies');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };

// the ledger of 13 December, as it stood for the reply that was not answered: @GeminiOmni12Flash is a video model of
// Gemini AI (3455007), @Gemini4Carbon one of its chat versions, @GrokImagineVideo15 a video model of Grok
const GEMINI = 3455007, GROK = 3467910, CHATGPT = 42858, OPENROUTER = 6000300;
const omni = { id: 6100, handle: 'GeminiOmni12Flash', name: 'Gemini Omni 1.2 Flash', app: GEMINI, kind: 'video', model: 'gemini-omni-1.2-flash', listed: true };
const carbon = { id: 6101, handle: 'Gemini4Carbon', name: 'Gemini 4 Carbon', app: GEMINI, kind: 'chat', model: 'gemini-4-carbon', listed: true };
const imagine = { id: 6102, handle: 'GrokImagineVideo15', name: 'Grok Imagine Video 1.5', app: GROK, kind: 'video', model: 'grok-imagine-video-1.5', listed: true };

test('a reply to a person asks nobody: the ledger lists its writer under no AI app', () => {
  assert.deepStrictEqual(plans([1], []), []);
  assert.deepStrictEqual(plans([1], [omni, carbon]), []);
  assert.deepStrictEqual(plans([], [omni]), []);
  assert.deepStrictEqual(plans(null, null), []);
});
test('a reply to a video an AI made is asked of the app that made it, with the model that made it', () => {
  // Shervin, 13 December, 4:15 pm: #ExtendVideoNotZoomConsistentlySameWhen replied to a video by @GeminiOmni12Flash and nobody answered
  assert.deepStrictEqual(plans([6100], [omni, carbon, imagine]), [{ id: 6100, handle: 'GeminiOmni12Flash', name: 'Gemini Omni 1.2 Flash', app: GEMINI, kind: 'video', model: 'gemini-omni-1.2-flash', listed: true, how: 'make' }]);
  assert.deepStrictEqual(plans([6102], [omni, carbon, imagine]).map(p => [p.app, p.kind, p.how]), [[GROK, 'video', 'make']], 'only the app whose model wrote the post replied to');
});
test('a reply to a picture is the same, also by a picture model its app lists no more', () => {
  const pic = { id: 6103, handle: 'NanoBanana3', name: 'Nano Banana 3', app: GEMINI, kind: 'image', model: 'nano-banana-3', listed: true };
  assert.deepStrictEqual(plans([6103], [pic]).map(p => [p.kind, p.model, p.how]), [['image', 'nano-banana-3', 'make']]);
  assert.deepStrictEqual(plans([6103], [{ ...pic, listed: false }]).map(p => [p.app, p.kind, p.listed, p.how]), [[GEMINI, 'image', false, 'make']]);
  // listed on one list and taken off another: the one it is on today
  assert.deepStrictEqual(plans([6103], [{ ...pic, listed: false, model: 'old' }, { ...pic, kind: 'video', model: 'now' }]).map(p => [p.kind, p.model]), [['video', 'now']]);
});
test('a reply to a chat version its app lists is asked as that version, as before', () => {
  assert.deepStrictEqual(plans([6101], [omni, carbon]).map(p => [p.app, p.model, p.how]), [[GEMINI, 'gemini-4-carbon', 'version']]);
  // a version two apps list (its maker, and a route to it) is each one's, as a reference to it is
  assert.deepStrictEqual(plans([6101], [carbon, { ...carbon, app: OPENROUTER, model: 'google/gemini-4-carbon' }]).map(p => [p.app, p.model, p.how]), [[GEMINI, 'gemini-4-carbon', 'version'], [OPENROUTER, 'google/gemini-4-carbon', 'version']]);
});
test('a reply to a version its app has taken off its list is answered by its app', () => {
  const old = { id: 6104, handle: 'GPT5', name: 'GPT-5', app: CHATGPT, kind: 'chat', model: 'gpt-5', listed: false };
  assert.deepStrictEqual(plans([6104], [old]).map(p => [p.app, p.how]), [[CHATGPT, 'app']]);
  assert.deepStrictEqual(plans([6104], [old, { ...old, model: 'gpt-5-0807' }]).length, 1, 'once for an app, however often it listed it');
  // where it is still on one app's list, that is the one asked: the other is left alone
  assert.deepStrictEqual(plans([6104], [old, { ...old, app: OPENROUTER, model: 'openai/gpt-5', listed: true }]).map(p => [p.app, p.how]), [[OPENROUTER, 'version']]);
});
test('a user an app lists as a chat version and as a picture model answers as a chat version does', () => {
  const both = { id: 6105, handle: 'Gemini38FlashImage', name: 'Gemini 3.8 Flash Image', app: GEMINI, model: 'gemini-3.8-flash-image', listed: true };
  assert.deepStrictEqual(plans([6105], [{ ...both, kind: 'image' }, { ...both, kind: 'chat' }]).map(p => [p.kind, p.how]), [['chat', 'version']]);
});
test('each writer is planned for once, in the order replied to, and a row with no app is nobody\'s', () => {
  assert.deepStrictEqual(plans([6102, 6100, 6102, '6100'], [omni, imagine]).map(p => p.handle), ['GrokImagineVideo15', 'GeminiOmni12Flash']);
  assert.deepStrictEqual(plans([6100], [{ ...omni, app: 0 }]), []);
});

test('a reply under a video asks a model that reads it, and never the model that makes video', () => {
  // Shervin, 22 December 2026, 1:27 pm: "'Thanks' under a video makes a new video today, at about 40 cents"
  const ai = require('fs').readFileSync(require('path').join(__dirname, 'ai.js'), 'utf8');
  assert.ok(/else if \(w\.how !== 'make' \|\| !all\.some\(a => a\.makes && refs\.includes\(a\.id\)\)\) add\(app\.id, LATEST\);/.test(ai), 'the app that made it reads the reply first');
  assert.ok(!/makers\.push\(\{[^}]*reply/.test(ai), 'nothing is made from a reply that no model has read');
  assert.ok(/makes\.length && !via\.rank && skill\('MakeOnlyWhatAReplyAsksFor'/.test(ai) && /const madeIn|async function madeIn/.test(ai), 'only what an AI made is changed or gone on from');
});
console.log('replies: ' + n + ' tests passed');
