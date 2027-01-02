'use strict';
// What each maker is asked with (the room for an answer, how hard to think, how long to wait), and what is known of an answer that
// did not come
const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
const { SERVICES, askWhole } = require('./3467924.makers'), CLAUDE = SERVICES[3467909], CHATGPT = SERVICES[42858], GEMINI = SERVICES[3455007];

require('../skills').stub();      // each skill stands in as the bare list of what it holds

// a stand-in for all three: each question goes to `reply(body, n)`, which says { status, json } or { sse: [pieces] }
let asked = [], reply = () => ({});
const server = http.createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
  const body = JSON.parse(b || '{}'), a = reply(body, asked.push({ url: q.url, body }) - 1);
  if (a.sse) { r.writeHead(200, { 'content-type': 'text/event-stream' }); for (const x of a.sse) r.write('data: ' + JSON.stringify(x) + '\n\n'); if (a.breaks) setTimeout(() => r.destroy(), 20); else if (!a.hang) r.end(); }
  else { r.writeHead(a.status || 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(a.json || {})); } }); });
test.before(() => new Promise(go => server.listen(0, '127.0.0.1', () => { const at = 'http://127.0.0.1:' + server.address().port; process.env.AI_BASE_CLAUDE = at; process.env.AI_BASE_CHATGPT = at; process.env.AI_BASE_GEMINI = at; go(); })));
test.after(() => { server.closeAllConnections(); server.close(); });
const ask = async (service, how, opts = {}) => { asked = []; reply = how; return service.ask('key', 'model-x', 'rules', [{ text: 'question' }], opts); };
const claude = (text, stop = 'end_turn', out = 9) => ({ sse: [{ type: 'message_start', message: { content: [], usage: { input_tokens: 100, output_tokens: 1 } } }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }, { type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: out } }] });
const gpt = (text, stop = 'stop') => ({ sse: [{ choices: [{ delta: { content: text }, finish_reason: stop }] }, { choices: [], usage: { prompt_tokens: 100, completion_tokens: 9 } }] });
const gemini = (text, stop = 'STOP') => ({ sse: [{ candidates: [{ content: { parts: [{ text }] }, finishReason: stop }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 4, thoughtsTokenCount: 5 } }] });

test('every maker gives an answer 16,000 tokens of room, or what its member chose, and is asked for a stream', async () => {
  const room = { [CLAUDE.who]: b => b.max_tokens, [CHATGPT.who]: b => b.max_completion_tokens, [GEMINI.who]: b => b.generationConfig.maxOutputTokens };
  for (const [s, how] of [[CLAUDE, claude], [CHATGPT, gpt], [GEMINI, gemini]]) {
    assert.deepStrictEqual(await ask(s, () => how('words')), { text: 'words', used: { input: 100, output: 9 } }, s.who); assert.strictEqual(room[s.who](asked[0].body), 16000);
    await ask(s, () => how('words'), { most: 32000, effort: 'high' }); assert.strictEqual(room[s.who](asked[0].body), 32000);
  }
  assert.ok(asked[0].url.endsWith(':streamGenerateContent?alt=sse'));
  await ask(CLAUDE, () => claude('x'), { effort: 'low' }); assert.deepStrictEqual([asked[0].body.stream, asked[0].body.output_config], [true, { effort: 'low' }]);
  await ask(CHATGPT, () => gpt('x'), { effort: 'low' }); assert.deepStrictEqual([asked[0].body.stream, asked[0].body.stream_options, asked[0].body.reasoning_effort], [true, { include_usage: true }, 'low']);
});

test('a model that cannot write that much is asked with less room, and one that takes no choice of effort without it', async () => {
  const no = message => ({ status: 400, json: { error: { type: 'invalid_request_error', message } } });
  assert.strictEqual((await ask(CLAUDE, (b, n) => b.max_tokens > 8192 ? no('max_tokens: 16000 > 8192, which is the maximum allowed number of output tokens for model-x') : claude('x'))).text, 'x'); assert.deepStrictEqual(asked.map(a => a.body.max_tokens), [16000, 6000]);
  assert.strictEqual((await ask(CHATGPT, b => b.max_completion_tokens > 8192 ? no('max_tokens is too large: 16000. This model supports at most 8192 completion tokens') : gpt('x'))).text, 'x'); assert.strictEqual(asked.length, 2);
  assert.strictEqual((await ask(GEMINI, b => b.generationConfig.thinkingConfig ? no('Thinking level is not supported') : gemini('x'), { effort: 'high' })).text, 'x'); assert.strictEqual(asked.length, 2);
  assert.strictEqual((await ask(CLAUDE, b => b.output_config ? no('output_config: not supported') : claude('x'), { effort: 'high' })).text, 'x'); assert.strictEqual(asked.length, 2);
});

test('of a question asked once nothing is kept at a maker that charges for keeping it; a model that takes no such choice is asked without it from then on', async () => {
  const of = async (model, how, opts) => { asked = []; reply = how; await CHATGPT.ask('key', model, 'rules', [{ text: 'question' }], opts); return asked.map(a => a.body.prompt_cache_options && a.body.prompt_cache_options.mode); }, no = b => (b.prompt_cache_options ? { status: 400, json: { error: { type: 'invalid_request_error', message: 'Unknown parameter: prompt_cache_options' } } } : gpt('x'));
  assert.deepStrictEqual(await of('new', () => gpt('x'), { once: true }), ['explicit']); assert.deepStrictEqual(await of('new', () => gpt('x'), {}), [undefined], 'one of a conversation is kept for the next');
  assert.deepStrictEqual(await of('old', no, { once: true }), ['explicit', undefined]); assert.deepStrictEqual(await of('old', no, { once: true }), [undefined], 'it said so once');
  for (const [s, how] of [[CLAUDE, claude], [GEMINI, gemini]]) { await ask(s, () => how('x'), { once: true }); assert.ok(!JSON.stringify(asked[0].body).includes('cache'), s.who); }
});

test('an answer that ended before a word of it was written says what it took', async () => {
  const c = await ask(CLAUDE, () => claude('', 'max_tokens', 16000)); assert.strictEqual(c.how, 'a reply with no words, stopped by max_tokens'); assert.deepStrictEqual(c.used, { input: 100, output: 16000 });
  const g = await ask(CHATGPT, () => gpt('', 'length')); assert.strictEqual(g.how, 'a reply with no words, stopped by length'); assert.deepStrictEqual(g.used, { input: 100, output: 9 });
  const m = await ask(GEMINI, () => gemini('', 'MAX_TOKENS')); assert.ok(m.error); assert.deepStrictEqual(m.used, { input: 100, output: 9 });
});

test('one cut off on the way goes on from its own last words, and is paid for in all; with hardly a word of it, it is no answer', async () => {
  const words = 'x'.repeat(500) + ' and the last of it', whole = (s, how) => async opts => { asked = []; reply = how; return askWhole(s, 'key', 'model-x', 'rules', [{ text: 'question' }], opts || {}); };
  for (const [s, how, cut] of [[CLAUDE, claude, 'max_tokens'], [CHATGPT, gpt, 'length'], [GEMINI, gemini, 'MAX_TOKENS']]) {
    // the room it had was used up: asked again with what it wrote, in plain words, and what it said twice is said once
    const r = await whole(s, (b, n) => n ? how('last of it, which is this.') : how(words, cut))(); assert.deepStrictEqual([r.text, r.short, asked.length], [words + ', which is this.', '', 2], s.who); assert.ok(r.used.input === 200 && JSON.stringify(asked[1].body).includes('GoOnFromYourLastWords') && JSON.stringify(asked[1].body).includes('and the last of it'), 'its own words are shown to it, and both askings are counted');
    // twice at the most: what there is then is handed on as far as it goes
    const two = await whole(s, (b, n) => how('part ' + n + '. ', cut))(); assert.deepStrictEqual([two.text, two.short, asked.length], ['part 0. part 1. part 2. ', 'room', 3], s.who);
    // waited for as long as its member waits: it is not begun again
    const late = await whole(s, () => ({ ...how('half an ans'), hang: true }))({ ms: 250 }); assert.deepStrictEqual([late.text, late.how, asked.length], [undefined, 'no reply in time', 1], s.who); assert.ok(late.used.input >= 100 || s === CHATGPT);
    const long = await whole(s, () => ({ ...how(words), hang: true }))({ ms: 250 }); assert.deepStrictEqual([long.text, long.short, asked.length], [words, 'late', 1], 'much of it had come: that is read as far as it goes');
  }
  // a maker that cuts an answer and does not say so: a reply that began its shape and never closed it goes on too. One in plain words is whole
  const half = '{"title": "Two hours", "summary": "For a home of one bed'; const quiet = await whole(CHATGPT, (b, n) => gpt(n ? 'room."}' : half))(); assert.deepStrictEqual([quiet.text, quiet.short, quiet.on, asked.length], [half + 'room."}', '', 1, 2]);
  await whole(CHATGPT, () => gpt(half))({ words: true }); assert.strictEqual(asked.length, 1); await whole(CHATGPT, () => gpt('{"title": "x", "summary": "says "this" badly"}'))(); assert.strictEqual(asked.length, 1, 'closed, however badly it is written: read as it is');
  // the line broke: it goes on, and where its maker answers no more, a few words are no answer
  const broke = await whole(CLAUDE, (b, n) => n ? claude(' the rest.') : { ...claude(words), breaks: true })(); assert.strictEqual(broke.text, words + ' the rest.');
  const gone = await whole(CLAUDE, (b, n) => n ? { status: 529, json: { error: { type: 'overloaded_error' } } } : { ...claude('Only this'), breaks: true })(); assert.ok(gone.error && gone.text === undefined && gone.used.input === 100);
  const r = await ask(CHATGPT, () => ({ status: 404, json: { error: { message: 'No endpoints found' } } })); assert.strictEqual(r.how, 'status 404'); assert.strictEqual(r.used, undefined);
});

test('a service that sends no stream is asked for its answer whole, from then on', async () => {
  const whole = { json: { choices: [{ message: { content: 'x' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 2 } } };
  assert.strictEqual((await ask(CHATGPT, b => b.stream ? { status: 400, json: { error: { message: 'stream is not supported by this model' } } } : whole)).text, 'x');
  assert.deepStrictEqual(asked.map(a => !!a.body.stream), [true, false]); assert.strictEqual((await ask(CHATGPT, () => whole)).text, 'x'); assert.deepStrictEqual(asked.map(a => !!a.body.stream), [false]);
});
