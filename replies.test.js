// node replies.test.js: who answers a reply to a post an AI wrote, and what a picture or video made in reply is made from
'use strict';
const assert = require('assert');
const { plans, remake } = require('./replies');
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
test('a reply to a picture is the same, and a picture model its app lists no more leaves the choice of model to the app', () => {
  const pic = { id: 6103, handle: 'NanoBanana3', name: 'Nano Banana 3', app: GEMINI, kind: 'image', model: 'nano-banana-3', listed: true };
  assert.deepStrictEqual(plans([6103], [pic]).map(p => [p.kind, p.model, p.how]), [['image', 'nano-banana-3', 'make']]);
  assert.deepStrictEqual(plans([6103], [{ ...pic, listed: false }]).map(p => [p.kind, p.model, p.listed, p.how]), [['image', '', false, 'make']]);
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

test('a picture or video made in reply is made from what was asked before, and then from what the reply asks', () => {
  const first = 'Make me a 10 to 20 second video widescreen and ideal for my website\'s background to be on a loop which depicts a Genie lamp', now = 'Can you extend that video and not zoom in so that it\'s consistently the same when it loops?';
  const said = remake('video', [first], now);
  assert.ok(said.startsWith('Make this video again, changed as asked at the end.\n\nWhat was asked for:\n' + first), said);
  assert.ok(said.endsWith('\n\nWhat to change now:\n' + now), said);
  assert.ok(said.indexOf(first) < said.indexOf(now));
  assert.strictEqual(remake('picture', ['A red door', 'Make it blue'], 'and taller').split('\n\n').join(' | '), 'Make this picture again, changed as asked at the end. | What was asked for:\nA red door | Make it blue | What to change now:\nand taller', 'every ask before it, oldest first');
});
test('with nothing asked before, the reply\'s own words are what it is made from', () => {
  assert.strictEqual(remake('video', [], 'A lamp on a table'), 'A lamp on a table');
  assert.strictEqual(remake('video', ['', '  '], '  A lamp  '), 'A lamp');
  assert.strictEqual(remake('picture', null, 'x'.repeat(5000)).length, 3000);
});
test('what was asked before is cut where it is long; what the reply asks is kept, and the whole stays within what a model takes', () => {
  const said = remake('video', ['a'.repeat(4000), 'b'.repeat(4000)], 'no zoom this time');
  assert.ok(said.length <= 3000 && said.endsWith('\n\nWhat to change now:\nno zoom this time') && said.includes('…'), String(said.length));
  const tight = remake('video', ['a'.repeat(4000)], 'no zoom this time', 1500);
  assert.ok(tight.length <= 1500 && tight.endsWith('no zoom this time'));
  assert.ok(remake('video', ['short'], 'c'.repeat(4000)).length <= 3000);
});
console.log('replies: ' + n + ' tests passed');
