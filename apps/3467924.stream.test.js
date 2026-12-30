'use strict';
// An answer read while its maker writes it (apps/3467924.stream.js): each service's pieces come together as the reply it gives when asked for one whole.
const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
const stream = require('./3467924.stream');

// a service that sends these pieces, in chunks that end where they like
const serve = (pieces, { type = 'text/event-stream', status = 200, hang = false } = {}) => new Promise(go => {
  const s = http.createServer((q, r) => { let got = ''; q.on('data', d => { got += d; }); q.on('end', async () => {
    s.got = JSON.parse(got || '{}'); r.writeHead(status, { 'content-type': type });
    const all = Buffer.from(pieces.join(''), 'utf8'); for (let i = 0; i < all.length; i += 37) { r.write(all.subarray(i, i + 37)); await new Promise(x => setImmediate(x)); }
    if (!hang) r.end(); }); });
  s.listen(0, '127.0.0.1', () => { s.at = 'http://127.0.0.1:' + s.address().port + '/x'; go(s); }); });
const ask = async (pieces, shape, how = {}, more = {}) => { const s = await serve(pieces, how); try { return { ...(await stream.long(s.at, { body: { model: 'm' }, shape, ...more })), sent: s.got }; } finally { s.closeAllConnections(); s.close(); } };
const claude = (type, more) => 'event: ' + type + '\ndata: ' + JSON.stringify({ type, ...more }) + '\n\n';
const plain = x => 'data: ' + JSON.stringify(x) + '\r\n\r\n';

test('Anthropic: blocks, a thought, a search with its words, the reason it stopped and what it took', async () => {
  const heard = [], r = await ask([claude('message_start', { message: { id: 'msg', model: 'claude-x', role: 'assistant', content: [], stop_reason: null, usage: { input_tokens: 25, cache_read_input_tokens: 7, output_tokens: 1 } } }),
    claude('ping', {}), claude('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }), claude('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'Hm' } }), claude('content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'sig' } }), claude('content_block_stop', { index: 0 }),
    claude('content_block_start', { index: 1, content_block: { type: 'server_tool_use', id: 't1', name: 'web_search', input: {} } }), claude('content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: '{"query":' } }), claude('content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: '"زعفران"}' } }), claude('content_block_stop', { index: 1 }),
    claude('content_block_start', { index: 2, content_block: { type: 'text', text: '' } }), claude('content_block_delta', { index: 2, delta: { type: 'text_delta', text: 'Sálam' } }), claude('content_block_delta', { index: 2, delta: { type: 'text_delta', text: ' 👋' } }), claude('content_block_stop', { index: 2 }),
    claude('message_delta', { delta: { stop_reason: 'end_turn', container: { id: 'box' } }, usage: { output_tokens: 90, server_tool_use: { web_search_requests: 1 } } }), claude('message_stop', {})], 'claude', {}, { hears: t => heard.push(t) });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.data.stop_reason, 'end_turn'); assert.strictEqual(r.data.container.id, 'box');
  assert.deepStrictEqual(r.data.content.map(c => c.type), ['thinking', 'server_tool_use', 'text']);
  assert.deepStrictEqual(r.data.content[0], { type: 'thinking', thinking: 'Hm', signature: 'sig' });      // sent back as it came when a long search goes on
  assert.deepStrictEqual(r.data.content[1].input, { query: 'زعفران' }); assert.strictEqual(r.data.content[2].text, 'Sálam 👋');
  assert.deepStrictEqual(r.data.usage, { input_tokens: 25, cache_read_input_tokens: 7, output_tokens: 90, server_tool_use: { web_search_requests: 1 } });
  assert.deepStrictEqual(heard, ['Sálam', 'Sálam 👋']);
});

test('Chat completions: words, why it stopped, and what it took with the last piece', async () => {
  const r = await ask([': OPENROUTER PROCESSING\n\n', plain({ id: 'c', model: 'g', choices: [{ index: 0, delta: { role: 'assistant', content: '' } }] }), plain({ choices: [{ index: 0, delta: { content: '{"title":' } }] }), plain({ choices: [{ index: 0, delta: { content: '"Hi"}' }, finish_reason: 'stop' }], usage: null }),
    plain({ choices: [], usage: { prompt_tokens: 12, completion_tokens: 34, prompt_tokens_details: { cached_tokens: 4 }, cost: 0.0002 } }), 'data: [DONE]\n\n'], 'openai');
  assert.strictEqual(r.status, 200); assert.strictEqual(r.data.choices[0].message.content, '{"title":"Hi"}'); assert.strictEqual(r.data.choices[0].finish_reason, 'stop');
  assert.deepStrictEqual(r.data.usage, { prompt_tokens: 12, completion_tokens: 34, prompt_tokens_details: { cached_tokens: 4 }, cost: 0.0002 });
});

test('Responses: a look at the web, a message with the pages it cites, and the whole reply at the end; what had come where it broke off', async () => {
  const say = (type, more) => 'event: ' + type + '\ndata: ' + JSON.stringify({ type, ...more }) + '\n\n', note = { type: 'url_citation', url: 'https://a.com/r', title: 'R', start_index: 8, end_index: 30 };
  const look = { id: 'ws', type: 'web_search_call', status: 'completed', action: { type: 'search', query: 'rate' } }, words = 'It held ([a.com](https://a.com/r))', message = { id: 'm', type: 'message', role: 'assistant', content: [{ type: 'output_text', text: words, annotations: [note] }] };
  const pieces = [say('response.created', { response: { id: 'r', status: 'in_progress', output: [], usage: null } }), say('response.output_item.added', { output_index: 0, item: { ...look, status: 'in_progress', action: undefined } }), say('response.output_item.done', { output_index: 0, item: look }),
    say('response.output_item.added', { output_index: 1, item: { id: 'm', type: 'message', role: 'assistant', content: [] } }), say('response.content_part.added', { output_index: 1, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } }),
    say('response.output_text.delta', { output_index: 1, content_index: 0, delta: 'It held ' }), say('response.output_text.delta', { output_index: 1, content_index: 0, delta: words.slice(8) })];
  const heard = [], end = say('response.completed', { response: { id: 'r', status: 'completed', output: [look, message], usage: { input_tokens: 900, output_tokens: 40, input_tokens_details: { cached_tokens: 100 } } } });
  const r = await ask([...pieces, say('response.output_item.done', { output_index: 1, item: message }), end], 'responses', {}, { hears: t => heard.push(t) });
  assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.data.output, [look, message]); assert.strictEqual(r.data.usage.input_tokens, 900); assert.deepStrictEqual(heard, ['It held ', words]);
  const cut = await ask(pieces, 'responses', { hang: true }, { ms: 300 }); assert.strictEqual(cut.cut, true); assert.strictEqual(cut.data.output[1].content[0].text, words);
  const no = await ask([pieces[0], say('response.failed', { response: { id: 'r', status: 'failed', output: [], error: { code: 'rate_limit_exceeded', message: 'Slow down' } } })], 'responses'); assert.strictEqual(no.status, 429);
  const early = await ask([say('error', { code: 'server_error', message: 'Oops', param: null })], 'responses'); assert.strictEqual(early.status, 500); assert.strictEqual(early.data.error.message, 'Oops');
});

test('Chat completions that looked something up say the pages they cite', async () => {
  const note = { type: 'url_citation', url_citation: { url: 'https://a.com/r', title: 'R', start_index: 0, end_index: 5 } };
  const r = await ask([plain({ choices: [{ delta: { content: 'It held' } }] }), plain({ choices: [{ delta: { content: '', annotations: [note] }, finish_reason: 'stop' }] })], 'openai'); assert.deepStrictEqual(r.data.choices[0].message.annotations, [note]);
});

test('Gemini: parts, a thought kept apart, and the count so far with every piece', async () => {
  const heard = [], r = await ask([plain({ candidates: [{ content: { role: 'model', parts: [{ text: 'thinking', thought: true }] } }], usageMetadata: { promptTokenCount: 5 } }), plain({ candidates: [{ content: { parts: [{ text: 'One ' }] } }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 1 } }),
    plain({ candidates: [{ content: { parts: [{ text: 'two' }] }, finishReason: 'MAX_TOKENS' }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2, thoughtsTokenCount: 9 } })], 'gemini', {}, { hears: t => heard.push(t) });
  const c = r.data.candidates[0]; assert.deepStrictEqual(c.content.parts.map(p => p.text), ['thinking', 'One ', 'two']); assert.strictEqual(c.finishReason, 'MAX_TOKENS');
  assert.deepStrictEqual(r.data.usageMetadata, { promptTokenCount: 5, candidatesTokenCount: 2, thoughtsTokenCount: 9 }); assert.deepStrictEqual(heard, ['One ', 'One two']);
});

test('an answer that takes too long is cut off, and what it took by then is known', async () => {
  const r = await ask([claude('message_start', { message: { content: [], usage: { input_tokens: 3000, output_tokens: 1 } } }), claude('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } }), claude('message_delta', { delta: {}, usage: { output_tokens: 512 } })], 'claude', { hang: true }, { ms: 300 });
  assert.strictEqual(r.status, 0); assert.strictEqual(r.cut, true); assert.deepStrictEqual(r.data.usage, { input_tokens: 3000, output_tokens: 512 });
});

test('a service that answers whole, or refuses, is read as it answers; one that fails in the middle says so', async () => {
  const whole = await ask([JSON.stringify({ choices: [{ message: { content: 'x' } }] })], 'openai', { type: 'application/json' }); assert.strictEqual(whole.data.choices[0].message.content, 'x');
  const no = await ask([JSON.stringify({ error: { message: 'max_tokens: 16000 > 4096' } })], 'claude', { type: 'application/json', status: 400 }); assert.strictEqual(no.status, 400); assert.match(no.data.error.message, /4096/);
  const broke = await ask([claude('message_start', { message: { content: [], usage: { input_tokens: 9 } } }), claude('error', { error: { type: 'overloaded_error', message: 'Overloaded' } })], 'claude'); assert.strictEqual(broke.status, 529); assert.strictEqual(broke.data.usage.input_tokens, 9);
  const gone = await stream.long('http://127.0.0.1:9/x', { body: {}, shape: 'openai', ms: 2000 }); assert.deepStrictEqual(gone, { status: 0, data: null });
});
