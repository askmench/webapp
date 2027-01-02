// Tests for the parts of apps/3467924.js that need no database: how a service is called, how the model that makes a picture or a
// video is chosen for a key, and what a refusal is said as. Run: node apps/3467924.test.js
'use strict';
const assert = require('assert'), http = require('http');
const { call, drawModel, why, connsOf, does } = require('./3467924.makers');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
// a service that hangs up on the first `drops` requests without a word, then answers; `slow` makes it wait before answering
const service = ({ drops = 0, slow = 0 } = {}) => new Promise(ready => {
  const seen = [];
  const s = http.createServer((req, res) => {
    seen.push(req.method);
    if (seen.length <= drops) return req.socket.destroy();
    setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ data: [{ id: 'grok-imagine-image-2.0' }] })); }, slow);
  });
  s.listen(0, '127.0.0.1', () => ready({ url: 'http://127.0.0.1:' + s.address().port + '/models', seen, close: () => new Promise(done => { s.closeAllConnections(); s.close(done); }) }));
});

(async () => {
  await test('what a model writes names whom it may name, in bold as well, and nobody by a number, a mark that is not for it or a part of a word', async () => {
    const src = require('fs').readFileSync(require.resolve('./3467924.js'), 'utf8'), from = src.indexOf('  async function protocol('), to = src.indexOf('\n  }\n', from) + 4, Mench = require('../engine/mench'), there = [{ id: 5, handle: 'Ann' }, { id: 6, handle: 'ToDo' }], tags = [{ id: 7, hashtag: 'Plan', open: true }, { id: 8, hashtag: 'Shut', open: false }];
    const among = (list, k) => async (q, { named }) => list.filter(x => named.includes(x[k].toLowerCase())), protocol = new Function('Mench', 'mench', 'q', 'N', 'LIMITS', 'OPEN', src.slice(from, to) + '\nreturn protocol;')(Mench, { entities: among(there, 'handle'), intents: among(tags, 'hashtag') }, null, Number, [], '$L');
    const ok = { marks: new Set(['@', '#', '+#']), settings: new Set([6]), intents: new Set(), answered: 0, reply: '+#' }, say = async (t, left = 9) => (await protocol(t, ok, { left })).replace(/\u200b/g, '·');
    assert.strictEqual(await say('**@ann** and _@Ann_ say ~~@Ann~~ of **#plan**, ***@Ann***'), '**@Ann** and _@Ann_ say ~~@Ann~~ of **#Plan**, ***@Ann***');
    assert.strictEqual(await say('_@Ann, ;@Ann, **;@Ann**, *@Ann and @Nobody'), '_@·Ann, ;@·Ann, **;@·Ann**, *@·Ann and @·Nobody');
    assert.strictEqual(await say('@5, _@5_, **#7**, @5é, @ToDo, #Shut'), '@·5, _@·5_, **#·7**, @·5é, @·ToDo, #·Shut');
    assert.strictEqual(await say('@Ann @Ann', 1), '@Ann @·Ann', 'and no more of them than it may');
    for (const t of ['@Annë and @Ann_b', '_;@Ann_', '@12ë _@Ann x_ **@12**', '#7ß', '"_@Ann"', '(;@Ann)', '\t_@Ann']) assert.ok(Mench.tokenize(await protocol(t, ok, { left: 9 })).every(l => l.segs.every(s => !s.ref || (!s.prefix && s.name === 'Ann'))), 'nothing else of it is a reference: ' + t);
  });
  await test('a list that fails on the line at once is asked for once more', async () => {
    const s = await service({ drops: 1 }), r = await call(s.url);
    assert.strictEqual(r.status, 200); assert.deepStrictEqual(s.seen, ['GET', 'GET']);
    await s.close();
  });
  await test('...and only once more: a service that keeps hanging up is said to be out of reach', async () => {
    const s = await service({ drops: 5 }), r = await call(s.url);
    assert.deepStrictEqual([r.status, r.data, s.seen.length], [0, null, 2]);
    await s.close();
  });
  await test('nothing that writes is sent twice', async () => {
    const s = await service({ drops: 1 }), r = await call(s.url, { method: 'POST', body: { prompt: 'a cat' } });
    assert.deepStrictEqual([r.status, s.seen], [0, ['POST']]);
    await s.close();
  });
  await test('a service that takes too long is not asked again', async () => {
    const s = await service({ slow: 400 }), r = await call(s.url, { ms: 80 });
    assert.deepStrictEqual([r.status, s.seen.length], [0, 1]);
    await s.close();
  });

  const GROK = 3423948, LISTED = ['grok-imagine-image-2.0', 'grok-imagine-image'];
  await test('the model for a key: the first on Mench\'s list that the key offers', async () => {
    assert.strictEqual(await drawModel('t1', GROK, 'image', 'key-a', async () => ['grok-4.7', 'grok-imagine-image'], LISTED), 'grok-imagine-image');
    assert.strictEqual(await drawModel('t1', GROK, 'image', 'key-b', async () => ['grok-imagine-image-2.0-20261101', 'grok-imagine-image'], LISTED), 'grok-imagine-image-2.0', 'a dated release is the model itself');
  });
  await test('when the key offers none of Mench\'s: the best of its own, then Mench\'s first', async () => {
    assert.strictEqual(await drawModel('t2', GROK, 'image', 'key-a', async () => ['grok-4.7', 'grok-imagine-image-3.0'], LISTED), 'grok-imagine-image-3.0');
    assert.strictEqual(await drawModel('t2', GROK, 'image', 'key-b', async () => ['grok-4.7'], LISTED), 'grok-imagine-image-2.0');
    assert.strictEqual(await drawModel('t2', GROK, 'image', 'key-c', async () => ['grok-4.7'], []), '', 'with nothing on Mench and nothing in the key\'s list there is no model');
  });
  await test('a list that did not arrive says nothing about the key: Mench\'s first model is tried, and the list is asked for again next time', async () => {
    let asked = 0;
    const gone = async () => { asked++; return null; };
    assert.strictEqual(await drawModel('t3', GROK, 'image', 'key-a', gone, LISTED), 'grok-imagine-image-2.0');
    assert.strictEqual(await drawModel('t3', GROK, 'image', 'key-a', gone, LISTED), 'grok-imagine-image-2.0');
    assert.strictEqual(asked, 2, 'a failed list is not remembered');
    assert.strictEqual(await drawModel('t3', GROK, 'image', 'key-a', async () => { asked++; return ['grok-imagine-image']; }, LISTED), 'grok-imagine-image');
    assert.strictEqual(await drawModel('t3', GROK, 'image', 'key-a', gone, LISTED), 'grok-imagine-image', 'a list that arrived is remembered for ten minutes');
    assert.strictEqual(asked, 3);
    assert.strictEqual(await drawModel('t3', GROK, 'image', 'key-z', gone, []), '');
  });
  await test('a refusal is said in words a member can act on, and payment is said as payment', async () => {
    assert.ok(/out of credit/.test(why(402, 'Meta')) && /Meta/.test(why(402, 'Meta')) && !/Try again/.test(why(402, 'Meta')));
    assert.ok(/did not accept that key/.test(why(401, 'xAI')) && /no more requests/.test(why(429, 'xAI')) && /could not be reached/.test(why(0, 'xAI')) && /\(500\)/.test(why(500, 'xAI')));
  });
  // a key whose credits have run out is not a key that is not accepted (Grok)
  await test('a service out of credit is said to be out of credit, never a bad key; its own words are read, never repeated', async () => {
    const credit = (status, data, who = 'xAI') => { const w = why(status, who, data); assert.ok(/out of credit or has reached its spending limit/.test(w) && /The key itself is fine/.test(w) && w.startsWith(who), status + ': ' + w); assert.ok(!/xai-|sk-|team 12/.test(w), 'nothing the service said is repeated'); };
    credit(403, { code: 'The caller does not have permission to execute the specified operation', error: 'Your team 12ab-xai-key-xai-SECRET has either used all available credits or reached its monthly spending limit. To continue making API requests, please purchase more credits or raise your spending limit.' });
    credit(429, { error: { message: 'You exceeded your current quota, please check your plan and billing details.', type: 'insufficient_quota', code: 'insufficient_quota' } }, 'OpenAI');
    credit(429, { error: { message: 'Your organization has no prepaid credits remaining.', type: 'insufficient_quota', code: 'credit_balance_exhausted' } }, 'OpenAI');
    credit(400, { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.' } }, 'Anthropic');
    credit(402, null, 'Meta');
    const key = why(401, 'xAI', { error: 'Incorrect API key provided: xa***yz. You can obtain an API key from https://console.x.ai.' });
    assert.ok(/did not accept that key/.test(key) && !/xa\*\*\*/.test(key));
    assert.ok(/did not accept that key/.test(why(403, 'xAI', { error: 'This key is blocked' })), 'a 403 that says nothing of credit is still the key');
    assert.ok(/no more requests/.test(why(429, 'OpenAI', { error: { message: 'Rate limit reached for gpt-6 in organization org-1 on requests per min (RPM): Limit 500', type: 'requests', code: 'rate_limit_exceeded' } })));
    assert.ok(/no more requests/.test(why(429, 'Google', { error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details. Quota exceeded for metric: generate_content_requests_per_minute, limit: 15. Please retry in 37s.', status: 'RESOURCE_EXHAUSTED' } })), 'a limit per minute is busy, though Google names billing in it');
    assert.ok(/out of credit/.test(why(429, 'Google', { error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details. Quota exceeded for metric: generate_content_free_tier_requests per day, limit: 0', status: 'RESOURCE_EXHAUSTED' } })));
  });

  // New Models: what a key offers that counts as new, and what a new model is called
  const nm = require('./3467924')({ pool: null, q: async () => [], pub: { Say: class extends Error {} }, LIMITS: [], OPEN: '' });
  const fresh = (offered, listed, also) => nm.newOnes(offered, listed, also).map(m => m.id);
  await test('a model newer than the newest one listed is new; an older one, a snapshot and a -latest name are not', async () => {
    assert.deepStrictEqual(fresh([{ id: 'gpt-6.2-astra', created: 100 }, { id: 'gpt-4o', created: 10 }, { id: 'gpt-6.3-sol', created: 120 }, { id: 'gpt-6.3-sol-2026-12-08', created: 121 }, { id: 'chatgpt-6-latest', created: 130 }], ['gpt-6.2-astra', 'gpt-6.2-sol']), ['gpt-6.3-sol']);
  });
  await test('a member\'s own work is asked of an AI model with no agent beside it: with none connected it says so, and does not fail', async () => {
    const said = await nm.converse({ id: 1 }, { id: 5, handle: 'ann' }, { app: '', system: 'x', text: 'y' }); assert.ok(said.error && said.gone, JSON.stringify(said));
  });
  await test('a model wears the icon of its AI app, else of the company the app is under, else the robot', async () => {
    const asked = [], firm = cover => async (sql, args) => { asked.push(args[0]); return cover === null ? [] : [{ cover }]; };
    assert.strictEqual(await nm.iconOf({ id: 1, cover: 'https://example.test/gemini.png' }, firm('https://example.test/google.png')), 'https://example.test/gemini.png');
    assert.strictEqual(await nm.iconOf({ id: 2, cover: 'far fa-sparkles' }, firm(null)), 'far fa-sparkles');
    assert.deepStrictEqual(asked, [], 'an app with an icon of its own is not asked for its company');
    assert.strictEqual(await nm.iconOf({ id: 3, cover: '' }, firm('https://example.test/google.png')), 'https://example.test/google.png');
    assert.strictEqual(await nm.iconOf({ id: 4, cover: 'far fa-robot' }, firm('https://example.test/google.png')), 'https://example.test/google.png');
    assert.strictEqual(await nm.iconOf({ id: 5, cover: '' }, firm(null)), 'far fa-robot');
    assert.strictEqual(await nm.iconOf({ id: 6, cover: '' }, firm('far fa-at')), 'far fa-robot', 'a company with a plain icon hands nothing on');
    assert.deepStrictEqual(asked, [3, 4, 5, 6]);
  });
  await test('one model, one entity: a model reached through a route is the one its maker lists', async () => {
    assert.strictEqual(nm.plainId('meta/muse-ember-1.1:free'), nm.plainId('muse-ember-1.1'));
    assert.strictEqual(nm.plainId('anthropic/claude-opus-5.5'), nm.plainId('claude-opus-5-5'));
    const theirs = [{ id: 1, handle: 'MuseSpark11', model: 'muse-spark-1.1' }, { id: 2, handle: 'MuseEmber10', model: 'muse-ember-1.0' }, { id: 3, handle: 'MuseEmber11', model: 'muse-ember-1.1' }];
    assert.strictEqual(nm.twinAmong(theirs, 'meta/muse-ember-1.1:free').handle, 'MuseEmber11');
    assert.strictEqual(nm.twinAmong(theirs, 'meta/muse-ember-1.2:free'), null);      // another version is another model
    assert.strictEqual(nm.twinAmong(theirs, 'openrouter/auto'), null);
    assert.strictEqual(nm.twinAmong([{ id: 4, handle: 'X', model: '' }], ''), null);
  });
  await test('a dated id whose plain name is listed is the same model; a dated id of a new one is new', async () => {
    assert.deepStrictEqual(fresh([{ id: 'claude-opus-5-5-20261001', created: 100 }, { id: 'claude-opus-5-6-20261208', created: 200 }, { id: 'claude-3-haiku-20240307', created: 5 }], ['claude-opus-5-5']), ['claude-opus-5-6-20261208']);
  });
  await test('with no dates (Google), from the half step below the newest number listed, and no preview of a model offered plainly', async () => {
    assert.deepStrictEqual(fresh([{ id: 'gemini-4.1-carbon', created: 0 }, { id: 'gemini-4.1-carbon-preview', created: 0 }, { id: 'gemini-2.5-pro', created: 0 }, { id: 'gemini-3.9-flash', created: 0 }], ['gemini-4-carbon', 'gemini-3.8-flash']), ['gemini-4.1-carbon', 'gemini-3.9-flash']);
  });
  await test('a list with nothing on it yet takes only what came out in the last thirty days', async () => {
    const now = Math.floor(Date.now() / 1000);
    assert.deepStrictEqual(fresh([{ id: 'grok-imagine-image-3.0', created: now - 86400 }, { id: 'grok-imagine-image-1.0', created: now - 90 * 86400 }], []), ['grok-imagine-image-3.0']);
  });
  await test('a new model is called by its name at the service, or by its id read as words', async () => {
    assert.deepStrictEqual(['gpt-6.3-sol', 'claude-opus-5-6', 'grok-4.8', 'muse-spark-1.4', 'o5-pro'].map(id => nm.nameOf({ id })), ['GPT-6.3 Sol', 'Claude Opus 5.6', 'Grok 4.8', 'Muse Spark 1.4', 'o5 Pro']);
    assert.strictEqual(nm.nameOf({ id: 'claude-opus-5-6-20261208', name: 'Claude Opus 5.6' }), 'Claude Opus 5.6');
  });

  await test('a Google picture model is new by its own number: Nano Banana 3 and 2.1 after Nano Banana 2, never the older ones or the same one renamed', async () => {
    const listed = ['gemini-3.1-flash-image', 'gemini-3-pro-image', 'gemini-3.1-flash-lite-image'], also = new Map([['gemini-3.1-flash-image', 'gemini-nano-banana-2'], ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-2-lite'], ['gemini-3-pro-image', 'gemini-nano-banana-pro']]);      // the other ids are Mench's (@OtherModelIDs)
    assert.deepStrictEqual(fresh([{ id: 'gemini-nano-banana-3', created: 0 }, { id: 'gemini-nano-banana-2.1', created: 0 }, { id: 'gemini-2.5-flash-image', created: 0 }, { id: 'gemini-3.1-flash-image', created: 0 }, { id: 'gemini-3-pro-image-preview', created: 0 }, { id: 'gemini-nano-banana-2', created: 0 }], listed, also), ['gemini-nano-banana-3', 'gemini-nano-banana-2.1']);
    assert.deepStrictEqual(fresh([{ id: 'gemini-4-flash-image', created: 0 }, { id: 'gemini-2.5-flash-image', created: 0 }], listed, also), ['gemini-4-flash-image'], 'a line that goes by another name brings a new one only above those listed');
    assert.deepStrictEqual(nm.arrange(listed.map(model => ({ model })), [{ model: 'gemini-nano-banana-2.1' }, { model: 'gemini-nano-banana-3' }], also).map(x => x.model), ['gemini-nano-banana-3', 'gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-3-pro-image', 'gemini-3.1-flash-lite-image']);
    assert.strictEqual(does(3455007, 'gemini-nano-banana-3'), 'image');
    assert.deepStrictEqual(nm.arrange(['gpt-image-2.5-flare', 'gpt-image-2.5-sunburst'].map(model => ({ model })), [{ model: 'gpt-image-2.6-sunburst' }, { model: 'gpt-image-2.6-flare' }]).map(x => x.model)[0], 'gpt-image-2.6-flare');
  });
  const order = (rows, made) => nm.arrange(rows.map(model => ({ model })), made.map(model => ({ model }))).map(x => x.model);
  await test('a new model takes the first place only as the next version of the same model, and never a small one', async () => {
    assert.deepStrictEqual(order(['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra'], ['gpt-6.3-luna', 'gpt-6.3-astra']), ['gpt-6.3-astra', 'gpt-6.3-luna', 'gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra']);
    assert.deepStrictEqual(order(['claude-fable-5-2', 'claude-opus-5-5', 'claude-haiku-5-5'], ['claude-opus-5-6-20261208']), ['claude-fable-5-2', 'claude-opus-5-6-20261208', 'claude-opus-5-5', 'claude-haiku-5-5']);
    assert.deepStrictEqual(order(['grok-4.7', 'grok-4.6'], ['grok-4.8-mini', 'grok-4.8']), ['grok-4.8', 'grok-4.8-mini', 'grok-4.7', 'grok-4.6']);
  });
  await test('the first run put Gemini 4 Neon above Carbon and Muse Ember above Wonder: placed now, both stay below the first', async () => {
    assert.deepStrictEqual(order(['gemini-4-carbon', 'gemini-4-hydrogen', 'gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-pro-preview', 'gemini-3.1-flash-lite'], ['gemini-3.5-flash', 'gemini-4-neon', 'gemini-3.7-flash']),
      ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen', 'gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-pro-preview', 'gemini-3.1-flash-lite']);
    assert.deepStrictEqual(order(['muse-wonder-1.0', 'muse-spark-1.3', 'muse-spark-1.2', 'muse-spark-1.1'], ['muse-ember-1.0', 'muse-ember-1.1']), ['muse-wonder-1.0', 'muse-spark-1.3', 'muse-spark-1.2', 'muse-spark-1.1', 'muse-ember-1.1', 'muse-ember-1.0']);
    assert.deepStrictEqual(order([], ['muse-ember-1.0', 'muse-wonder-1.1']), ['muse-wonder-1.1', 'muse-ember-1.0'], 'an empty list takes the larger first');
  });
  await test('a voice, live or speech-to-text model is not one that answers intents', async () => {
    const S = nm.SERVICES, is = (maker, ...ids) => ids.map(id => does(maker, id));
    assert.deepStrictEqual(is(42858, 'gpt-live-1.1', 'gpt-realtime-2.1', 'gpt-6.2-astra', 'gpt-6-luna', 'o5-pro'), ['', '', 'chat', 'chat', 'chat']);
    assert.deepStrictEqual(is(3455007, 'gemini-3.5-transcribe', 'gemini-live-4-flash', 'gemini-4-neon', 'gemini-3.5-flash'), ['', '', 'chat', 'chat']);
    assert.deepStrictEqual([...is('muse', 'muse-ember-1.1', 'muse-voice-1.0'), ...is(3423948, 'grok-4.8', 'grok-voice-1'), ...is(3467909, 'claude-opus-5-6')], ['chat', '', 'chat', '', 'chat']);
    assert.deepStrictEqual(['gpt-live-1.1', 'gpt-6.2-astra', 'ft:gpt-4o:mine'].map(S[42858].mute), [true, false, false], 'only a model that plainly does not write is taken off a list');
    assert.deepStrictEqual(['gemini-3.5-transcribe', 'gemini-4-neon'].map(S[3455007].mute), [true, false]);
  });
  await test('each model of a maker goes on the list its name is a phrase of, and what else a maker offers on none', async () => {
    const is = (maker, ids) => Object.fromEntries(ids.map(id => [id, does(maker, id)]));
    assert.deepStrictEqual(is(42858, ['gpt-image-2.6-flare', 'chatgpt-image-latest', 'text-embedding-3-large', 'omni-moderation-latest', 'whisper-1', 'tts-1-hd', 'gpt-4o-search-preview', 'o4-mini-deep-research', 'gpt-3.5-turbo-instruct', 'gpt-5.1-codex', 'sora-2', 'dall-e-3', 'gpt-4o', 'gpt-6.1-terra-healthcare']),
      { 'gpt-image-2.6-flare': 'image', 'chatgpt-image-latest': '', 'text-embedding-3-large': '', 'omni-moderation-latest': '', 'whisper-1': '', 'tts-1-hd': '', 'gpt-4o-search-preview': '', 'o4-mini-deep-research': '', 'gpt-3.5-turbo-instruct': '', 'gpt-5.1-codex': '', 'sora-2': '', 'dall-e-3': '', 'gpt-4o': 'chat', 'gpt-6.1-terra-healthcare': '' });
    assert.deepStrictEqual(is(3423948, ['grok-imagine-image-2.0', 'grok-imagine-video-1.5-lite', 'grok-2-vision-1212', 'grok-4.7-fast']), { 'grok-imagine-image-2.0': 'image', 'grok-imagine-video-1.5-lite': 'video', 'grok-2-vision-1212': '', 'grok-4.7-fast': 'chat' });
    assert.deepStrictEqual(is('muse', ['muse-image-2.0', 'muse-video-2.0', 'muse-wonder-1.0', 'muse-spark-1.3-contributor', 'muse-embed-1']), { 'muse-image-2.0': 'image', 'muse-video-2.0': '', 'muse-wonder-1.0': 'chat', 'muse-spark-1.3-contributor': '', 'muse-embed-1': '' });
    assert.deepStrictEqual(is(3455007, ['gemini-omni-1.2-flash', 'gemini-3.1-flash-lite-image', 'gemini-nano-banana-2.1', 'gemini-embedding-001', 'gemini-2.5-computer-use-preview-10-2025', 'gemini-robotics-er-1.6', 'gemini-2.5-flash-native-audio-latest', 'gemma-3-27b-it', 'aqa', 'gemini-3.1-pro-preview']),
      { 'gemini-omni-1.2-flash': 'video', 'gemini-3.1-flash-lite-image': 'image', 'gemini-nano-banana-2.1': 'image', 'gemini-embedding-001': '', 'gemini-2.5-computer-use-preview-10-2025': '', 'gemini-robotics-er-1.6': '', 'gemini-2.5-flash-native-audio-latest': '', 'gemma-3-27b-it': '', 'aqa': '', 'gemini-3.1-pro-preview': 'chat' });
    assert.deepStrictEqual(is('', ['llama-4-maverick', 'qwen3-embedding-8b', 'llama-guard-4', 'qwen-image-2', 'mistral-small-instruct', 'bge-reranker-v2']), { 'llama-4-maverick': 'chat', 'qwen3-embedding-8b': '', 'llama-guard-4': '', 'qwen-image-2': '', 'mistral-small-instruct': 'chat', 'bge-reranker-v2': '' }, 'a service of any maker\'s models');
  });

  // several connections to one AI app, kept on the member's Follow of it
  await test('a key kept before 10 December reads as one connection, the first', async () => {
    assert.deepStrictEqual(connsOf(JSON.stringify({ k: 'sk-old', m: 'gpt-6' })), [{ i: '1', k: 'sk-old', m: 'gpt-6', n: '', t: 0 }]);
  });
  await test('several connections read in their order, each with its id and name; none without a key', async () => {
    const v = JSON.stringify({ c: [{ i: '2', k: 'sk-b', m: 'x', n: 'Work', t: 5 }, { i: '1', k: 'sk-a', m: 'y' }, { i: '3', m: 'no key' }] });
    assert.deepStrictEqual(connsOf(v).map(c => [c.i, c.k, c.n]), [['2', 'sk-b', 'Work'], ['1', 'sk-a', '']]);
  });
  await test('a plain follow, or a value that is not JSON, is no connection', async () => {
    assert.deepStrictEqual([connsOf(null), connsOf(''), connsOf('not json'), connsOf('{"c":[]}')], [[], [], [], []]);
  });

  // The code sandbox: each maker's own tool is asked for as its pages say, and what comes back is read as the answer
  const fakeWith = handler => new Promise(ready => { const seen = []; const s = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => { const one = { url: req.url, headers: req.headers, body: b ? JSON.parse(b) : {} }; seen.push(one); const [status, out] = handler(one, seen.length); res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(out)); }); });
    s.listen(0, '127.0.0.1', () => ready({ root: 'http://127.0.0.1:' + s.address().port, seen, close: () => new Promise(done => { s.closeAllConnections(); s.close(done); }) })); });
  const fake = handler => fakeWith((one, n) => [200, handler(one.body, n)]);
  const { SERVICES } = require('./3467924.makers'), CLAUDE = SERVICES[3467909], GEMINI = SERVICES[3455007];
  await test('a piece of a recording is sent with the names it may hold, asked for again when there is too much at once, and a key that is refused is not asked twice', async () => {
    const said = [[429, { error: { message: 'Slow down' } }], [200, { text: ' The price is fixed. \n' }], [401, { error: { message: 'Incorrect API key provided' } }]], seen = [];
    const s = http.createServer((req, res) => { const got = []; req.on('data', d => got.push(d)).on('end', () => { seen.push(req.url + ' ' + Buffer.concat(got).toString('latin1')); const [status, data] = said.shift(); res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); }); }); await new Promise(go => s.listen(0, '127.0.0.1', go));
    process.env.AI_BASE_CHATGPT = 'http://127.0.0.1:' + s.address().port; const hear = (...a) => SERVICES[42858].hear('key', ...a), piece = { bytes: Buffer.from('the sound'), type: 'audio/mp4' };
    try {
      assert.deepStrictEqual(await hear('gpt-transcribe', piece, 'Ann, Sea View'), { text: 'The price is fixed.' }); assert.strictEqual(seen.length, 2); for (const x of ['/audio/transcriptions', 'gpt-transcribe', 'Ann, Sea View', 'the sound', 'audio/mp4']) assert.ok(seen[1].includes(x), x);
      assert.strictEqual((await hear('gpt-transcribe', piece)).trouble, 'key'); assert.strictEqual(seen.length, 3); assert.ok(!/name="prompt"/.test(seen[2]), 'no names, nothing said of them'); assert.ok((await hear('', piece)).error); assert.strictEqual(seen.length, 3);
    } finally { delete process.env.AI_BASE_CHATGPT; await new Promise(done => { s.closeAllConnections(); s.close(done); }); }
    assert.ok((await SERVICES[3467909].hear?.('key', 'm', piece) || { error: 1 }).error, 'a service that puts none into words says so');
  });
  await test('what each round of an answer found is a message of its own at OpenAI, which reads again only up to where one ended; Claude keeps the question and the last round; anybody else is sent one message', async () => {
    const parts = [{ text: 'What needs me?', cache: true }, { text: 'found one', turn: true, cache: false }, { text: 'found two', turn: true, cache: true }], sent = {}, env = { 42858: 'AI_BASE_CHATGPT', 3467909: 'AI_BASE_CLAUDE', 3423948: 'AI_BASE_GROK' };
    for (const [id, base] of Object.entries(env)) { const s = await fake(() => ({ choices: [{ message: { content: '{"title":"Done"}' } }], content: [{ type: 'text', text: '{"title":"Done"}' }], stop_reason: 'end_turn', usage: {} })); process.env[base] = s.root;
      for (const p of [parts, parts.slice(0, 1)]) assert.ok((await SERVICES[id].ask('key', 'model-x', 'rules', p, { cache: true })).text); delete process.env[base]; await s.close(); sent[id] = s.seen.map(x => x.body); }
    const words = m => m.map(x => x.role + ': ' + (typeof x.content === 'string' ? x.content : x.content.map(c => c.text).join(' + ')));
    assert.deepStrictEqual(sent[42858].map(b => words(b.messages)), [['system: rules', 'user: What needs me?', 'user: found one', 'user: found two'], ['system: rules', 'user: What needs me?']]);
    assert.deepStrictEqual(words(sent[3423948][0].messages), ['system: rules', 'user: What needs me? + found one + found two']); assert.deepStrictEqual(words(sent[3467909][0].messages), ['user: What needs me? + found one + found two']);
    assert.deepStrictEqual(sent[3467909][0].messages[0].content.map(c => !!c.cache_control), [true, false, true]);
  });
  await test('Claude runs code in Anthropic\'s sandbox: the tool is asked for by its name, a paused turn goes on in the same container, and the runs are counted', async () => {
    const s = await fake((body, n) => n === 1
      ? { stop_reason: 'pause_turn', container: { id: 'cont_1', expires_at: '2027-01-01T00:00:00Z' }, usage: { input_tokens: 100, output_tokens: 20, server_tool_use: { code_execution_requests: 1 } },
          content: [{ type: 'text', text: 'Let me work it out.' }, { type: 'server_tool_use', id: 's1', name: 'bash_code_execution', input: { command: 'python a.py' } }] }
      : { stop_reason: 'end_turn', container: { id: 'cont_1' }, usage: { input_tokens: 150, output_tokens: 40, server_tool_use: { code_execution_requests: 1 } },
          content: [{ type: 'text', text: 'Let me work it out.' }, { type: 'server_tool_use', id: 's1', name: 'bash_code_execution', input: { command: 'python a.py' } },
            { type: 'bash_code_execution_tool_result', tool_use_id: 's1', content: { type: 'bash_code_execution_result', stdout: '5050\n', stderr: '', return_code: 0, content: [] } }, { type: 'text', text: '{"title": "The sum is 5050", "summary": "Added up by running code."}' }] });
    process.env.AI_BASE_CLAUDE = s.root;
    const r = await CLAUDE.ask('key', 'claude-opus-5-5', 'rules', [{ text: 'Add 1 to 100' }], { code: true });
    delete process.env.AI_BASE_CLAUDE;
    assert.strictEqual(CLAUDE.code, true);
    assert.deepStrictEqual(s.seen[0].body.tools, [{ type: 'code_execution_20250825', name: 'code_execution' }]);
    assert.strictEqual(s.seen[0].headers['anthropic-beta'], undefined, 'no beta header is asked for');
    assert.strictEqual(s.seen[0].body.container, undefined);
    assert.strictEqual(s.seen[1].body.container, 'cont_1', 'the turn goes on in the container its code ran in');
    assert.strictEqual(s.seen[1].body.messages[1].role, 'assistant');
    assert.strictEqual(r.text, '{"title": "The sum is 5050", "summary": "Added up by running code."}', 'what it said before its last run is not the answer');
    assert.deepStrictEqual(r.used, { input: 250, output: 60, runs: 2 });
    const plain = await fake(() => ({ stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: '{"title": "Hi"}' }] }));
    process.env.AI_BASE_CLAUDE = plain.root;
    const p = await CLAUDE.ask('key', 'claude-opus-5-5', 'rules', [{ text: 'Hello' }]);
    delete process.env.AI_BASE_CLAUDE;
    assert.strictEqual(plain.seen[0].body.tools, undefined, 'with no tool asked for, none is sent');
    assert.deepStrictEqual(p.used, { input: 10, output: 5 });
    await s.close(); await plain.close();
  });
  await test('Claude says whether it looked at the web, also where a long search paused; and nothing where it only could have', async () => {
    const said = [{ type: 'text', text: '{"title": "Hi"}' }], looks = name => ({ type: 'server_tool_use', id: 'w1', name, input: {} });
    for (const [answers, web] of [[[[looks('web_search'), ...said]], true], [[[looks('web_fetch'), ...said]], true], [[[looks('web_search')], said], true], [[said], undefined]]) {
      const s = await fake((body, n) => ({ stop_reason: n < answers.length ? 'pause_turn' : 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: answers[n - 1] })); process.env.AI_BASE_CLAUDE = s.root;
      const r = await CLAUDE.ask('key', 'claude-opus-5-5', 'rules', [{ text: 'What is new?' }], { web: 'Look it up.' }); delete process.env.AI_BASE_CLAUDE; await s.close();
      assert.strictEqual(r.web, web); assert.strictEqual(s.seen[0].body.system, 'rules\n\nLook it up.'); assert.deepStrictEqual(s.seen[0].body.tools.map(t => t.name), ['web_search', 'web_fetch']);
    }
  });
  await test('Claude cites the pages its search found and those it read, each at the piece of its words that draws on it; a turn taken up again goes on where it paused', async () => {
    const first = [{ type: 'server_tool_use', id: 'w1', name: 'web_fetch', input: { url: 'https://b.org/rules' } }, { type: 'web_fetch_tool_result', tool_use_id: 'w1', content: { type: 'web_fetch_result', url: 'https://b.org/rules', content: { type: 'document', title: 'The rules' } } }];
    const then = [{ type: 'text', text: '{"title": "Rates", "summary": "' }, { type: 'text', text: 'It held.', citations: [{ type: 'web_search_result_location', url: 'https://a.com/r', title: 'Rate', cited_text: 'held' }] },
      { type: 'text', text: ' Rules changed.', citations: [{ type: 'char_location', document_index: 0, document_title: 'The rules', cited_text: 'changed' }] }, { type: 'text', text: '"}' }];
    const s = await fake((body, n) => ({ stop_reason: n === 1 ? 'pause_turn' : 'end_turn', usage: { input_tokens: 10, output_tokens: 5, server_tool_use: { web_search_requests: n === 1 ? 1 : 0 } }, content: n === 1 ? first : then })); process.env.AI_BASE_CLAUDE = s.root;
    const r = await CLAUDE.ask('key', 'claude-opus-5-5', 'rules', [{ text: 'What is new?' }], { web: 'Look it up.' }); delete process.env.AI_BASE_CLAUDE; await s.close();
    assert.deepStrictEqual(JSON.parse(r.text), { title: 'Rates', summary: 'It held.⟦1⟧ Rules changed.⟦2⟧' }); assert.deepStrictEqual(r.pages, [{ url: 'https://a.com/r', title: 'Rate' }, { url: 'https://b.org/rules', title: 'The rules' }]);
    assert.deepStrictEqual(r.opened.map(p => p.url), ['https://b.org/rules']); assert.strictEqual(r.used.searches, 1); assert.deepStrictEqual(s.seen[1].body.messages[1].content, first); assert.deepStrictEqual(s.seen[0].body.tools[1].citations, { enabled: true });
  });
  await test('ChatGPT, Grok and Muse look things up through their Responses: nothing is kept there, and what they say, cite, open and take is read', async () => {
    const note = (url, title, end) => ({ type: 'url_citation', url, title, start_index: 0, end_index: end }), words = (n, text, annotations) => ({ id: 'm' + n, type: 'message', role: 'assistant', content: [{ type: 'output_text', text, annotations }] });
    const look = action => ({ id: 'w', type: 'web_search_call', status: 'completed', action }), json = s => JSON.stringify({ title: 'Rates', summary: s });
    for (const [id, env, text, notes, pages, says] of [
      [42858, 'AI_BASE_CHATGPT', json('It held ([a.com](https://a.com/r?utm_source=openai)).'), [note('https://a.com/r?utm_source=openai', 'Rate', 50)], [{ url: 'https://a.com/r', title: 'Rate' }], 'It held⟦1⟧.'],
      [3423948, 'AI_BASE_GROK', json('It held.[[1]](https://a.com/policy-rate-held)'), [note('https://a.com/policy-rate-held', '1', 40)], [{ url: 'https://a.com/policy-rate-held', title: '' }], 'It held.⟦1⟧'],
      ['muse', 'AI_BASE_MUSE', json('It held. More'), [note('https://a.com/r', 'Rate', json('It held.').length - 2)], [{ url: 'https://a.com/r', title: 'Rate' }], 'It held.⟦1⟧ More']]) {
      const s = await fake(() => ({ id: 'r', status: 'completed', output: [words(0, 'Let me look.', []), look({ type: 'search', query: 'rate' }), look({ type: 'open_page', url: 'https://c.net/x' }), words(1, text, notes)], usage: { input_tokens: 900, output_tokens: 50, input_tokens_details: { cached_tokens: 100 } } })); process.env[env] = s.root;
      const r = await SERVICES[id].ask('key', 'model-' + id, 'rules', [{ text: 'What is new?' }, { type: 'image/png', b64: 'AAAA' }], { web: 'Look it up.', effort: 'low', most: 9000 }); delete process.env[env]; await s.close();
      const b = s.seen[0].body; assert.strictEqual(SERVICES[id].web, true); assert.strictEqual(s.seen[0].url, '/responses'); assert.strictEqual(b.store, false); assert.deepStrictEqual(b.tools, [{ type: 'web_search' }]); assert.deepStrictEqual([b.max_tool_calls, b.max_output_tokens, b.reasoning.effort], [10, 9000, 'low']);
      assert.deepStrictEqual(b.input, [{ role: 'system', content: 'rules\n\nLook it up.' }, { role: 'user', content: [{ type: 'input_text', text: 'What is new?' }, { type: 'input_image', image_url: 'data:image/png;base64,AAAA' }] }]);
      assert.strictEqual(JSON.parse(r.text).summary, says); assert.deepStrictEqual(r.pages, pages); assert.deepStrictEqual(r.opened, [{ url: 'https://c.net/x', seen: true, read: true }]); assert.strictEqual(r.web, true); assert.deepStrictEqual(r.used, { input: 900, output: 50, cached: 100, searches: 1 });
      assert.deepStrictEqual(b.include, id === 42858 ? ['web_search_call.action.sources'] : undefined, 'OpenAI says which pages its model was shown where it is asked for them');
    }
    const s = await fake(() => ({ id: 'r', status: 'completed', output: [look({ type: 'search', query: 'rate', sources: [{ type: 'url', url: 'https://www.a.com/r/' }, { type: 'url', url: 'https://b.org/z' }] }), words(1, json('It held (https://a.com/r). See https://made-up.com/x'), [])], usage: { input_tokens: 9, output_tokens: 5 } })); process.env.AI_BASE_CHATGPT = s.root;
    const r = await SERVICES[42858].ask('key', 'gpt-x', 'rules', [{ text: 'What is new?' }], { web: 'Look it up.' }); delete process.env.AI_BASE_CHATGPT; await s.close();
    assert.deepStrictEqual([JSON.parse(r.text).summary, r.pages, r.opened.map(p => p.url)], ['It held⟦1⟧. See https://made-up.com/x', [{ url: 'https://www.a.com/r/', title: '' }], ['https://www.a.com/r/', 'https://b.org/z']], 'an address it wrote is read as the page it was shown, and one it was not shown stays');
  });
  await test('a model that looks nothing up is asked without and told nothing of it, and one that refused twice is asked so at once; a key that is refused is not asked twice', async () => {
    const chat = { choices: [{ message: { content: '{"title":"Hi"}' }, finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 2 } };
    const s = await fakeWith(q => q.url === '/responses' ? [400, { error: { message: "Hosted tool 'web_search' is not supported with this model", param: 'tools' } }] : [200, chat]); process.env.AI_BASE_CHATGPT = s.root;
    for (const n of [1, 2, 3]) { const r = await SERVICES[42858].ask('key', 'gpt-old', 'rules', [{ text: 'Hello' }], { web: 'Look it up.' }); assert.deepStrictEqual([r.text, r.web], ['{"title":"Hi"}', undefined], n); }
    assert.deepStrictEqual(s.seen.map(x => x.url), ['/responses', '/chat/completions', '/responses', '/chat/completions', '/chat/completions'], 'once with the tool each time, and the third time not at all'); assert.strictEqual(s.seen[1].body.messages[0].content, 'rules'); delete process.env.AI_BASE_CHATGPT; await s.close();
    const no = await fakeWith(() => [401, { error: { message: 'Incorrect API key provided' } }]); process.env.AI_BASE_CHATGPT = no.root;
    const r = await SERVICES[42858].ask('key', 'gpt-new', 'rules', [{ text: 'Hello' }], { web: 'Look it up.' }); delete process.env.AI_BASE_CHATGPT; await no.close(); assert.strictEqual(r.trouble, 'key'); assert.strictEqual(no.seen.length, 1);
  });
  await test('OpenRouter looks things up by a tool of the same chat, and says what it charged; a model that takes no tool is asked without it', async () => {
    const R = SERVICES.openrouter, note = { type: 'url_citation', url_citation: { url: 'https://a.com/r', title: 'Rate', start_index: 0, end_index: 9 } };
    const s = await fakeWith(q => q.body.model === 'x/plain' && q.body.tools ? [404, { error: { message: 'No endpoints found that support tool use' } }] : [200, { choices: [{ message: { content: JSON.stringify({ title: 'Rates', summary: 'It held [a.com](https://a.com/r).' }), annotations: q.body.tools ? [note] : undefined }, finish_reason: 'stop' }], usage: { prompt_tokens: 50, completion_tokens: 9, cost: 0.012, server_tool_use_details: q.body.tools ? { web_search_requests: 2 } : undefined } }]);
    process.env.AI_BASE_OPENROUTER = s.root; const r = await R.ask('key', 'x/looks', 'rules', [{ text: 'What is new?' }], { web: 'Look it up.' }), p = await R.ask('key', 'x/plain', 'rules', [{ text: 'What is new?' }], { web: 'Look it up.' }); delete process.env.AI_BASE_OPENROUTER; await s.close();
    assert.deepStrictEqual(s.seen[0].body.tools, [{ type: 'openrouter:web_search' }]); assert.strictEqual(s.seen[0].body.messages[0].content, 'rules\n\nLook it up.'); assert.deepStrictEqual(r.used, { input: 50, output: 9, cost: 0.012, searches: 2 });
    assert.strictEqual(JSON.parse(r.text).summary, 'It held ⟦1⟧.'); assert.deepStrictEqual(r.pages, [{ url: 'https://a.com/r', title: 'Rate' }]);
    assert.strictEqual(p.web, undefined); assert.strictEqual(s.seen[2].body.tools, undefined); assert.strictEqual(s.seen[2].body.messages[0].content, 'rules'); assert.ok(/https:\/\/a\.com\/r/.test(p.text), 'an address it remembers stays as it wrote it');
  });
  await test('Gemini searches for nothing, and opens the pages the question names; what it opened is said', async () => {
    const s = await fake(() => ({ candidates: [{ content: { parts: [{ text: '{"title": "Rules"}' }] }, finishReason: 'STOP', urlContextMetadata: { urlMetadata: [{ retrievedUrl: 'https://b.org/rules', urlRetrievalStatus: 'URL_RETRIEVAL_STATUS_SUCCESS' }, { retrievedUrl: 'https://b.org/none', urlRetrievalStatus: 'URL_RETRIEVAL_STATUS_ERROR' }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, toolUsePromptTokenCount: 700 } })); process.env.AI_BASE_GEMINI = s.root;
    const r = await GEMINI.ask('key', 'gemini-4-carbon', 'rules', [{ text: 'Read https://b.org/rules' }], { opens: 'Open them.' }); delete process.env.AI_BASE_GEMINI; await s.close();
    assert.ok(!GEMINI.web && GEMINI.opens); assert.deepStrictEqual(s.seen[0].body.tools, [{ urlContext: {} }]); assert.strictEqual(s.seen[0].body.systemInstruction.parts[0].text, 'rules\n\nOpen them.');
    assert.deepStrictEqual([r.web, r.opened, r.used.input], [true, [{ url: 'https://b.org/rules', seen: true, read: true }], 710]);
  });
  await test('Gemini runs code in Google\'s sandbox: the tool is asked for, the words after its last run are the answer, and what the tool handed back counts as input', async () => {
    const s = await fake(() => ({ candidates: [{ content: { parts: [{ text: 'I will compute it.' }, { executableCode: { language: 'PYTHON', code: 'print(sum(range(101)))' } }, { codeExecutionResult: { outcome: 'OUTCOME_OK', output: '5050\n' } }, { text: '{"title": "The sum is 5050", "summary": "Added up by running code."}' }] } }],
      usageMetadata: { promptTokenCount: 80, candidatesTokenCount: 30, thoughtsTokenCount: 10, toolUsePromptTokenCount: 25 } }));
    process.env.AI_BASE_GEMINI = s.root;
    const r = await GEMINI.ask('key', 'gemini-4-carbon', 'rules', [{ text: 'Add 1 to 100' }], { code: true });
    assert.strictEqual(GEMINI.code, true);
    assert.deepStrictEqual(s.seen[0].body.tools, [{ codeExecution: {} }]);
    assert.strictEqual(s.seen[0].body.generationConfig.responseMimeType, undefined, 'a JSON-only reply is not asked for beside a tool');
    assert.strictEqual(r.text, '{"title": "The sum is 5050", "summary": "Added up by running code."}');
    assert.deepStrictEqual(r.used, { input: 105, output: 40, runs: 1 });
    const plain = await GEMINI.ask('key', 'gemini-4-carbon', 'rules', [{ text: 'Hello' }]);
    assert.strictEqual(s.seen[1].body.tools, undefined);
    assert.strictEqual(s.seen[1].body.generationConfig.responseMimeType, 'application/json', 'without the sandbox it is asked as before');
    assert.ok(plain.text);
    delete process.env.AI_BASE_GEMINI;
    await s.close();
  });
  // (an answer was written to the intent as it was when it was asked, minutes before. One limited meanwhile was answered in the
  // open, and one removed or renamed meanwhile came back as an empty intent, made by the reply to a name nobody has)
  await test('an answer is written to the intent as it stands by then: its name and its limits are read again once the model is done', async () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '3467924.js'), 'utf8'), out = require('fs').readFileSync(require('path').join(__dirname, '5707369.a2aout.js'), 'utf8');
    for (const [name, s] of [['apps/3467924.js', src], ['the agents', out]]) assert.ok(!/mark\(REPLY\) \+ (p\.hashtag|me\.loopTag)/.test(s), name + ' replies to a name read before the model was asked');
  });
  console.log(process.exitCode ? 'ai: some tests failed' : 'ai: ' + passed + ' tests passed');
})();
