'use strict';
// What each maker is asked with (the room for an answer, how hard to think, how long to wait), and what is known of an answer that
// did not come
const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
const { SERVICES } = require('./ai'), CLAUDE = SERVICES[3467909], CHATGPT = SERVICES[42858], GEMINI = SERVICES[3455007];

// a stand-in for all three: each question goes to `reply(body, n)`, which says { status, json } or { sse: [pieces] }
let asked = [], reply = () => ({});
const server = http.createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
  const body = JSON.parse(b || '{}'), a = reply(body, asked.push({ url: q.url, body }) - 1);
  if (a.sse) { r.writeHead(200, { 'content-type': 'text/event-stream' }); for (const x of a.sse) r.write('data: ' + JSON.stringify(x) + '\n\n'); if (!a.hang) r.end(); }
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

test('an answer that ended before a word of it was written says what it took', async () => {
  const c = await ask(CLAUDE, () => claude('', 'max_tokens', 16000)); assert.strictEqual(c.how, 'a reply with no words, stopped by max_tokens'); assert.deepStrictEqual(c.used, { input: 100, output: 16000 });
  const g = await ask(CHATGPT, () => gpt('', 'length')); assert.strictEqual(g.how, 'a reply with no words, stopped by length'); assert.deepStrictEqual(g.used, { input: 100, output: 9 });
  const m = await ask(GEMINI, () => gemini('', 'MAX_TOKENS')); assert.ok(m.error); assert.deepStrictEqual(m.used, { input: 100, output: 9 });
});

test('one cut off on the way is no answer, and says what it had taken; one refused took nothing', async () => {
  for (const [s, how] of [[CLAUDE, claude], [CHATGPT, gpt], [GEMINI, gemini]]) { const r = await ask(s, () => ({ ...how('half an ans'), hang: true }), { ms: 250 }); assert.strictEqual(r.text, undefined, s.who); assert.strictEqual(r.how, 'no reply in time'); assert.strictEqual(r.used.input, 100); }
  const r = await ask(CHATGPT, () => ({ status: 404, json: { error: { message: 'No endpoints found' } } })); assert.strictEqual(r.how, 'status 404'); assert.strictEqual(r.used, undefined);
});

test('a service that sends no stream is asked for its answer whole, from then on', async () => {
  const whole = { json: { choices: [{ message: { content: 'x' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 2 } } };
  assert.strictEqual((await ask(CHATGPT, b => b.stream ? { status: 400, json: { error: { message: 'stream is not supported by this model' } } } : whole)).text, 'x');
  assert.deepStrictEqual(asked.map(a => !!a.body.stream), [true, false]); assert.strictEqual((await ask(CHATGPT, () => whole)).text, 'x'); assert.deepStrictEqual(asked.map(a => !!a.body.stream), [false]);
});
