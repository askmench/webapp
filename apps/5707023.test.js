// apps/5707023.js: any MCP server as a connection. Both forms of the protocol, against a stand-in for the network.
'use strict';
const assert = require('assert');
const mcp = require('./5707023');
const { PmsError } = require('./43017');
require('../acts'); require('../skills').stub();                                   // what a model is told is on the ledger; here each skill is the bare list of what it holds
const { addressOf, tokenOf, headerValue, mirrorsOf, mirrored, toolOf, tool, takesOf, sayOf, resultOf, META } = mcp;
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());
const fails = async (work, kind, says) => { try { await work(); } catch (e) { assert.ok(e instanceof PmsError, String(e && e.stack)); if (kind) assert.strictEqual(e.kind, kind, e.message); if (says) assert.ok(says.test(e.message), e.message); return e; } assert.fail('it should have failed'); };

const WEATHER = { name: 'get_weather', title: 'Weather Information Provider', description: 'Get current weather information for a location', annotations: { readOnlyHint: true },
  inputSchema: { type: 'object', properties: { location: { type: 'string', description: 'City name or zip code' }, units: { type: 'string', enum: ['c', 'f'], default: 'c' } }, required: ['location'] } };
const SQL = { name: 'execute_sql', description: 'Execute SQL on Google Cloud Spanner',
  inputSchema: { type: 'object', properties: { region: { type: 'string', description: 'The region to execute the query in', 'x-mcp-header': 'Region' }, query: { type: 'string', description: 'The SQL query to execute' } }, required: ['region', 'query'] } };
const BAD = { name: 'bad_marks', description: 'A tool whose header mark sits inside a list', inputSchema: { type: 'object', properties: { rows: { type: 'array', items: { type: 'object', properties: { id: { type: 'string', 'x-mcp-header': 'Row' } } } } } } };

// A stand-in for a server of the newer form: every request stands alone and is checked as the protocol says a server must.
function modern({ tools = [WEATHER, SQL, BAD], pageSize = 2, sse = false, token = '', supported = ['2026-07-28'], calls = {}, note = 'Use get_weather for forecasts.' } = {}) {
  const seen = [];
  const call = async (url, o) => {
    const h = Object.fromEntries(Object.entries(o.headers).map(([k, v]) => [k.toLowerCase(), v])), m = o.body;
    seen.push({ url, headers: h, body: m });
    const fail = (status, code, message, data) => ({ status, data: { jsonrpc: '2.0', id: m.id, error: { code, message, ...(data ? { data } : {}) } }, headers: {} });
    if (token && h.authorization !== 'Bearer ' + token) return { status: 401, data: null, headers: { 'www-authenticate': 'Bearer resource_metadata="https://x"' } };
    if (!/application\/json/.test(h.accept) || !/text\/event-stream/.test(h.accept)) return fail(406, -32600, 'Accept both');
    const meta = (m.params || {})._meta || {}, said = meta[META.version];
    if (!said || !meta[META.caps]) return fail(400, -32602, 'Invalid params: _meta is missing');
    if (!supported.includes(said)) return fail(400, -32022, 'Unsupported protocol version', { supported, requested: said });
    if (h['mcp-protocol-version'] !== said) return fail(400, -32020, 'Header mismatch: version');
    if (h['mcp-method'] !== m.method) return fail(400, -32020, 'Header mismatch: method');
    const done = result => { const msg = { jsonrpc: '2.0', id: m.id, result: { resultType: 'complete', ...result, _meta: { [META.server]: { name: 'WeatherBox', version: '2.1.0' } } } };
      return sse ? { status: 200, data: o.until && o.until(msg) ? msg : null, headers: { 'content-type': 'text/event-stream' } } : { status: 200, data: msg, headers: { 'content-type': 'application/json' } }; };
    if (m.method === 'server/discover') return done({ supportedVersions: supported, capabilities: { tools: {} }, instructions: note, ttlMs: 3600000, cacheScope: 'public' });
    if (m.method === 'tools/list') { const from = Number(m.params.cursor || 0), page = tools.slice(from, from + pageSize); return done({ tools: page, ...(from + pageSize < tools.length ? { nextCursor: String(from + pageSize) } : {}), ttlMs: 120000 }); }
    if (m.method === 'tools/call') {
      const t = tools.find(x => x.name === m.params.name);
      if (!t) return fail(200, -32602, 'Unknown tool: ' + m.params.name);
      if (h['mcp-name'] !== headerValue(t.name)) return fail(400, -32020, 'Header mismatch: Mcp-Name');
      for (const mm of (mirrorsOf(t.inputSchema).list || [])) { const want = mirrored([mm], m.params.arguments)['Mcp-Param-' + mm.header]; if (h['mcp-param-' + mm.header.toLowerCase()] !== want) return fail(400, -32020, 'Header mismatch: Mcp-Param-' + mm.header); }
      const made = calls[t.name] ? calls[t.name](m.params.arguments) : { content: [{ type: 'text', text: 'Sunny in ' + (m.params.arguments.location || '?') }] };
      return made.raw ? { status: 200, data: { jsonrpc: '2.0', id: m.id, result: made.raw }, headers: {} } : done(made);
    }
    return fail(404, -32601, 'Method not found');
  };
  return { call, seen };
}
// A stand-in for a server of the older form: a handshake first, a session from then on, and no word of the newer form.
function legacy({ tools = [WEATHER], version = '2025-06-18', session = 'sess-1', forget = 0 } = {}) {
  const seen = []; let live = new Set(), forgot = 0, made = 0;
  const call = async (url, o) => {
    const h = Object.fromEntries(Object.entries(o.headers).map(([k, v]) => [k.toLowerCase(), v])), m = o.body;
    seen.push({ headers: h, body: m });
    if (m.method === 'initialize') { const id = session ? session + '-' + (++made) : ''; if (id) live.add(id); return { status: 200, data: { jsonrpc: '2.0', id: m.id, result: { protocolVersion: version, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'OldBox', version: '0.9' }, instructions: '' } }, headers: id ? { 'mcp-session-id': id } : {} }; }
    if (session && !h['mcp-session-id']) return { status: 400, data: { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Bad Request: Server not initialized' } }, headers: {} };
    if (session && forget && forgot < forget && m.method === 'tools/list') { forgot++; live = new Set(); }
    if (session && !live.has(h['mcp-session-id'])) return { status: 404, data: { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Session not found' } }, headers: {} };
    if (m.method === 'notifications/initialized') return { status: 202, data: null, headers: {} };
    if (m.method === 'tools/list') return { status: 200, data: { jsonrpc: '2.0', id: m.id, result: { tools } }, headers: {} };
    if (m.method === 'tools/call') return { status: 200, data: { jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: 'Rain in ' + m.params.arguments.location }] } }, headers: {} };
    return { status: 200, data: { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } }, headers: {} };
  };
  return { call, seen };
}
const quick = { sleep: async () => {}, gap: 0 };
const TOKEN = (a, t = '') => JSON.stringify({ a, t });

test('an address is https at a public host, kept as typed: its last slash and what follows a question mark', () => {
  assert.strictEqual(addressOf(' https://MCP.Example.com/mcp '), 'https://mcp.example.com/mcp');
  assert.strictEqual(addressOf('https://mcp.example.com/mcp/'), 'https://mcp.example.com/mcp/');
  assert.strictEqual(addressOf('https://mcp.example.com/'), 'https://mcp.example.com');
  assert.strictEqual(addressOf('https://server.example.com/@acme/tools/mcp?profile=a-b_1&x=1,2'), 'https://server.example.com/@acme/tools/mcp?profile=a-b_1&x=1,2');
  for (const no of ['http://mcp.example.com/mcp', 'https://localhost/mcp', 'https://127.0.0.1/mcp', 'https://10.0.0.8/mcp', 'https://user:pw@mcp.example.com/mcp', 'https://mcp.example.com/mcp?a=<b>', 'https://mcp.example.com/mcp?a=b c', 'https://db.internal/mcp', 'mcp.example.com/mcp', '', null, 'https://mcp.example.com/mcp?' + 'a'.repeat(301)])
    assert.strictEqual(addressOf(no), '', String(no));
});
test('a token is sent as it was pasted, without a Bearer in front; one a header cannot carry is refused', () => {
  assert.deepStrictEqual([tokenOf(' Bearer abc.DEF-123 '), tokenOf('sk_live_1'), tokenOf(''), tokenOf(undefined)], ['abc.DEF-123', 'sk_live_1', '', '']);
  assert.deepStrictEqual([tokenOf('two words'), tokenOf('line\nbreak'), tokenOf('é'), tokenOf('a'.repeat(2001))], [null, null, null, null]);
});
test('a header value is plain when it can be, and Base64 between its marks when it cannot: the protocol\'s own examples', () => {
  assert.strictEqual(headerValue('us-west1'), 'us-west1');
  assert.strictEqual(headerValue('Hello, 世界'), '=?base64?SGVsbG8sIOS4lueVjA==?=');
  assert.strictEqual(headerValue(' padded '), '=?base64?IHBhZGRlZCA=?=');
  assert.strictEqual(headerValue('line1\nline2'), '=?base64?bGluZTEKbGluZTI=?=');
  assert.strictEqual(headerValue('=?base64?literal?='), '=?base64?PT9iYXNlNjQ/bGl0ZXJhbD89?=');
  assert.strictEqual(headerValue('two words'), 'two words');
  assert.strictEqual(headerValue(''), '=?base64??=');
});
test('a tool\'s marked properties are mirrored into headers; a mark that breaks the rules leaves the tool out', () => {
  assert.deepStrictEqual(mirrorsOf(SQL.inputSchema), { ok: true, list: [{ path: ['region'], header: 'Region', type: 'string' }] });
  assert.deepStrictEqual(mirrored(mirrorsOf(SQL.inputSchema).list, { region: 'us-west1', query: 'SELECT 1' }), { 'Mcp-Param-Region': 'us-west1' });
  assert.deepStrictEqual(mirrored(mirrorsOf(SQL.inputSchema).list, { region: null, query: 'x' }), {}, 'null is not sent');
  assert.deepStrictEqual(mirrored(mirrorsOf(SQL.inputSchema).list, { query: 'x' }), {}, 'nor is one that is not given');
  const nested = { type: 'object', properties: { where: { type: 'object', properties: { tenant: { type: 'integer', 'x-mcp-header': 'Tenant' }, dry: { type: 'boolean', 'x-mcp-header': 'Dry-Run' } } } } };
  assert.deepStrictEqual(mirrored(mirrorsOf(nested).list, { where: { tenant: 42, dry: false } }), { 'Mcp-Param-Tenant': '42', 'Mcp-Param-Dry-Run': 'false' });
  assert.deepStrictEqual(mirrored(mirrorsOf(nested).list, { where: { tenant: 4.5 } }), {}, 'a number that is not whole is not sent');
  const P = (extra, type = 'string') => ({ type: 'object', properties: { a: { type, 'x-mcp-header': 'A', ...extra } } });
  assert.strictEqual(mirrorsOf(P({}, 'number')).ok, false, 'not on a number');
  assert.strictEqual(mirrorsOf(P({ 'x-mcp-header': '' })).ok, false, 'not empty');
  assert.strictEqual(mirrorsOf(P({ 'x-mcp-header': 'Bad Name' })).ok, false, 'a header name');
  assert.strictEqual(mirrorsOf(P({ 'x-mcp-header': 'A\r\nX-Evil: 1' })).ok, false, 'nothing that breaks a line');
  assert.strictEqual(mirrorsOf({ type: 'object', properties: { a: { type: 'string', 'x-mcp-header': 'Same' }, b: { type: 'string', 'x-mcp-header': 'same' } } }).ok, false, 'no header twice, whatever its case');
  assert.strictEqual(mirrorsOf(BAD.inputSchema).ok, false, 'not inside a list');
  assert.strictEqual(mirrorsOf({ type: 'object', anyOf: [{ properties: { a: { type: 'string', 'x-mcp-header': 'A' } } }] }).ok, false, 'not under a choice of shapes');
  assert.deepStrictEqual(mirrorsOf({ type: 'object', properties: { 'x-mcp-header': { type: 'string' } } }), { ok: true, list: [] }, 'a property that is merely called that is no mark');
});
test('a tool as its server lists it: its server\'s word that it only reads, its title, and a print that changes with what it takes', () => {
  const w = toolOf(WEATHER), s = toolOf(SQL);
  assert.deepStrictEqual([w.name, w.title, w.reads, w.mirrors], ['get_weather', 'Weather Information Provider', true, []]);
  assert.deepStrictEqual([s.title, s.reads, s.mirrors.length], ['execute_sql', false, 1], 'a tool that says nothing of itself changes something');
  assert.strictEqual(toolOf({ ...WEATHER, annotations: { readOnlyHint: 'true' } }).reads, false, 'only the word itself counts');
  assert.strictEqual(toolOf({ ...WEATHER, annotations: { title: 'From Annotations' }, title: undefined }).title, 'From Annotations');
  assert.notStrictEqual(toolOf({ ...WEATHER, inputSchema: { type: 'object', properties: {} } }).print, w.print);
  assert.notStrictEqual(toolOf({ ...WEATHER, annotations: {} }).print, w.print, 'a tool that stops saying it only reads is another tool to a proposal');
  assert.strictEqual(toolOf(WEATHER).print, w.print);
  assert.deepStrictEqual([toolOf(null), toolOf({ name: '' }), toolOf({ name: 'a\nb' }), toolOf({ name: 'x'.repeat(129) }), toolOf({ title: 'no name' })], [null, null, null, null, null]);
  assert.deepStrictEqual(toolOf(BAD).rejected && toolOf(BAD).name, 'bad_marks');
  assert.deepStrictEqual(tool(w), { id: 'get_weather', at: { id: 'get_weather' }, name: 'Weather Information Provider', fields: { Title: 'Weather Information Provider', About: 'Get current weather information for a location', ToolName: 'get_weather', ToolDoes: 'Reads' }, options: {}, links: {} });
  assert.strictEqual(tool(s).fields.ToolDoes, 'Changes');
});
test('what a tool takes is told in a line each: what it must be given first, a ? after what may be left out', () => {
  assert.deepStrictEqual(takesOf(WEATHER.inputSchema), { location: 'string: City name or zip code', 'units?': 'one of "c", "f" (default "c")' });
  assert.strictEqual(sayOf({ type: 'array', items: { type: 'string' }, description: 'Tags' }), 'a list of string values: Tags');
  assert.strictEqual(sayOf({ type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } }), 'a list of objects {"id": integer, "name": string}');
  assert.strictEqual(sayOf({ type: 'object', properties: { a: { type: 'boolean' } } }), 'an object {"a": boolean}');
  assert.strictEqual(sayOf({ type: ['integer', 'null'], minimum: 1, maximum: 50 }), 'integer (at least 1, at most 50)');
  assert.strictEqual(sayOf({ const: 'v2' }), 'exactly "v2"');
  assert.strictEqual(sayOf(null), 'any value');
  const many = { type: 'object', properties: Object.fromEntries(Array.from({ length: 20 }, (x, i) => ['p' + i, { type: 'string' }])), required: ['p19'] };
  const t = takesOf(many);
  assert.strictEqual(Object.keys(t)[0], 'p19', 'what it must be given comes first');
  assert.strictEqual(Object.keys(t).length, 15);
  assert.ok(/others = p13, p14/.test(t['and more?']), t['and more?']);
  assert.deepStrictEqual(takesOf({ type: 'object' }), {});
});
test('what a call came to is read as words: each thing that is not words named, and the tool\'s own word that it failed', () => {
  assert.deepStrictEqual(resultOf({ content: [{ type: 'text', text: 'Sunny' }, { type: 'image', data: 'AAAA', mimeType: 'image/png' }, { type: 'resource_link', uri: 'file:///a.rs', name: 'a.rs' }, { type: 'resource', resource: { uri: 'file:///b.txt', text: 'inside b' } }, { type: 'audio', data: 'AA', mimeType: 'audio/wav' }] }),
    { failed: false, text: 'Sunny\n[a picture, image/png: not passed on]\n[a link to a.rs: file:///a.rs]\ninside b\n[a sound, audio/wav: not passed on]' });
  assert.deepStrictEqual(resultOf({ content: [], structuredContent: { temperature: 22.5 } }), { failed: false, text: '{"temperature":22.5}' });
  assert.deepStrictEqual(resultOf({ content: [{ type: 'text', text: 'Invalid date' }], isError: true }), { failed: true, text: 'Invalid date' });
  assert.deepStrictEqual(resultOf({}), { failed: false, text: '' });
  assert.ok(resultOf({ content: [{ type: 'text', text: 'x'.repeat(70000) }] }).text.length < 60100);
});

test('a server of the newer form: no handshake, every request carries its version and its headers, lists are read to their end', async () => {
  const s = modern(), a = mcp({ call: s.call, ...quick }), c = a.open({ lane: 'c1', token: TOKEN('https://mcp.example.com/mcp') });
  const who = await c.info();
  assert.deepStrictEqual(who, { name: 'WeatherBox', version: '2.1.0', note: 'Use get_weather for forecasts.', tools: true });
  const all = await c.tools();
  assert.deepStrictEqual(all.map(t => t.name), ['get_weather', 'execute_sql'], 'two pages read, and the tool with a broken mark left out');
  assert.deepStrictEqual(s.seen.map(x => x.body.method), ['server/discover', 'tools/list', 'tools/list']);
  assert.ok(!s.seen.some(x => x.body.method === 'initialize'));
  for (const x of s.seen) {
    assert.strictEqual(x.url, 'https://mcp.example.com/mcp');
    assert.deepStrictEqual([x.headers['mcp-protocol-version'], x.headers['mcp-method'], x.headers.accept], ['2026-07-28', x.body.method, 'application/json, text/event-stream']);
    assert.deepStrictEqual(x.body.params._meta, { [META.version]: '2026-07-28', [META.client]: { name: 'Mench', version: '1.0.0' }, [META.caps]: {} });
    assert.strictEqual(x.headers.authorization, undefined, 'no token, no header');
    assert.strictEqual(x.headers['mcp-session-id'], undefined);
  }
  assert.strictEqual(s.seen[2].body.params.cursor, '2');
  const r = await c.call(all[0], { location: 'Vancouver' });
  assert.deepStrictEqual(r, { failed: false, text: 'Sunny in Vancouver' });
  assert.deepStrictEqual([s.seen[3].headers['mcp-method'], s.seen[3].headers['mcp-name']], ['tools/call', 'get_weather']);
  await c.call(all[1], { region: 'us-west1', query: 'SELECT 1' });
  assert.strictEqual(s.seen[4].headers['mcp-param-region'], 'us-west1', 'a marked property rides in its header');
  await c.tools(); assert.strictEqual(s.seen.length, 5, 'its tools are kept for as long as the server says');
  assert.deepStrictEqual(c.spent().requests, 5);
});
test('an answer that comes as a stream of events is read the same', async () => {
  const s = modern({ sse: true }), c = mcp({ call: s.call, ...quick }).open({ lane: 'c2', token: TOKEN('https://mcp.example.com/mcp') });
  assert.deepStrictEqual((await c.tools()).map(t => t.name), ['get_weather', 'execute_sql']);
  assert.deepStrictEqual(await c.call((await c.tools())[0], { location: 'Lima' }), { failed: false, text: 'Sunny in Lima' });
});
test('a token is sent as a Bearer; a server that asks for a sign-in, or does not take the token, says so plainly', async () => {
  const s = modern({ token: 'tok_1' }), a = mcp({ call: s.call, ...quick });
  const ok = a.open({ lane: 'c3', token: TOKEN('https://mcp.example.com/mcp', 'tok_1') });
  assert.strictEqual((await ok.tools()).length, 2);
  assert.strictEqual(s.seen[0].headers.authorization, 'Bearer tok_1');
  await fails(() => a.open({ lane: 'c4', token: TOKEN('https://mcp.example.com/mcp') }).tools(), 'pair', /asks for a sign-in/);
  const e = await fails(() => a.open({ lane: 'c5', token: TOKEN('https://mcp.example.com/mcp', 'wrong') }).tools(), 'pair', /did not accept this access token/);
  assert.ok(!/wrong/.test(e.message + (e.said || '')));
});
test('a server of the older form: the newer request is tried, then the handshake, and its session is carried from then on', async () => {
  const s = legacy(), a = mcp({ call: s.call, ...quick }), c = a.open({ lane: 'c6', token: TOKEN('https://old.example.com/mcp') });
  assert.deepStrictEqual((await c.tools()).map(t => t.name), ['get_weather']);
  assert.deepStrictEqual(s.seen.map(x => x.body.method), ['server/discover', 'initialize', 'notifications/initialized', 'tools/list']);
  assert.deepStrictEqual(s.seen[1].body.params, { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'Mench', version: '1.0.0' } });
  assert.strictEqual(s.seen[1].headers['mcp-method'], undefined, 'the older form knows nothing of the newer headers');
  assert.strictEqual(s.seen[2].body.id, undefined, 'a notification has no id');
  assert.deepStrictEqual([s.seen[3].headers['mcp-session-id'], s.seen[3].headers['mcp-protocol-version'], s.seen[3].body.params._meta], ['sess-1-1', '2025-06-18', undefined]);
  assert.deepStrictEqual(await c.info(), { name: 'OldBox', version: '0.9', note: '', tools: true });
  assert.deepStrictEqual(await c.call((await c.tools())[0], { location: 'Oslo' }), { failed: false, text: 'Rain in Oslo' });
  // another way of asking the same server with the same token, open at the same time, opens nothing again and reads no list twice
  const before = s.seen.length, same = a.open({ lane: 'c6b', token: TOKEN('https://old.example.com/mcp') });
  assert.strictEqual((await same.tools()).length, 1);
  assert.deepStrictEqual(await same.call((await same.tools())[0], { location: 'Bergen' }), { failed: false, text: 'Rain in Bergen' });
  assert.deepStrictEqual(s.seen.slice(before).map(x => [x.body.method, x.headers['mcp-session-id']]), [['tools/call', 'sess-1-1']], 'the session and the tools are shared');
  // which form it spoke is remembered for the address: a connection to it with another token opens with the handshake at once
  const then = s.seen.length, d = a.open({ lane: 'c7', token: TOKEN('https://old.example.com/mcp', 'another') });
  await d.tools();
  assert.deepStrictEqual(s.seen.slice(then).map(x => x.body.method), ['initialize', 'notifications/initialized', 'tools/list']);
  assert.strictEqual(s.seen[then + 2].headers['mcp-session-id'], 'sess-1-2', 'and has a session of its own');
});
test('a session the server no longer knows is opened again, once, and the request is made anew', async () => {
  const s = legacy({ forget: 1 }), c = mcp({ call: s.call, ...quick }).open({ lane: 'c8', token: TOKEN('https://old2.example.com/mcp') });
  assert.strictEqual((await c.tools()).length, 1);
  assert.deepStrictEqual(s.seen.map(x => x.body.method), ['server/discover', 'initialize', 'notifications/initialized', 'tools/list', 'initialize', 'notifications/initialized', 'tools/list']);
  assert.strictEqual(s.seen[6].headers['mcp-session-id'], 'sess-1-2');
});
test('a server that names the versions it speaks is asked in one of them: an older one means the handshake', async () => {
  const seen = [], old = legacy({ session: '' });
  const call = async (url, o) => { seen.push(o.body.method);
    if (o.body.method === 'server/discover') return { status: 400, data: { jsonrpc: '2.0', id: o.body.id, error: { code: -32022, message: 'Unsupported protocol version', data: { supported: ['2025-06-18'], requested: '2026-07-28' } } }, headers: {} };
    return old.call(url, o); };
  const c = mcp({ call, ...quick }).open({ lane: 'c9', token: TOKEN('https://both.example.com/mcp') });
  assert.strictEqual((await c.tools()).length, 1);
  assert.deepStrictEqual(seen, ['server/discover', 'initialize', 'notifications/initialized', 'tools/list']);
  const none = async (url, o) => ({ status: 400, data: { jsonrpc: '2.0', id: o.body.id, error: { code: -32022, message: 'Unsupported protocol version', data: { supported: ['2099-01-01'], requested: '2026-07-28' } } }, headers: {} });
  await fails(() => mcp({ call: none, ...quick }).open({ lane: 'c10', token: TOKEN('https://future.example.com/mcp') }).tools(), 'error', /speaks versions of the protocol this site does not: 2099-01-01/);
});
test('what is not an MCP server says so; a redirect is not followed; an address inside is never asked', async () => {
  const page = async () => ({ status: 405, data: null, headers: {} });
  await fails(() => mcp({ call: page, ...quick }).open({ lane: 'c11', token: TOKEN('https://www.example.com/') }).tools(), 'error', /does not answer as an MCP server/);
  const moved = async () => ({ status: 307, data: null, headers: { location: 'https://elsewhere.example.com/mcp/' } });
  await fails(() => mcp({ call: moved, ...quick }).open({ lane: 'c12', token: TOKEN('https://mcp.example.com/mcp') }).tools(), 'error', /sends this address on/);
  let asked = 0; const never = async () => { asked++; return { status: 200, data: {}, headers: {} }; };
  await fails(() => mcp({ call: never, ...quick }).open({ lane: 'c13', token: TOKEN('https://10.0.0.5/mcp') }).tools(), 'error', /not one Mench will ask/);
  assert.strictEqual(asked, 0);
  const inside = async () => ({ status: 0, data: null, refused: 'private' });
  await fails(() => mcp({ call: inside, ...quick }).open({ lane: 'c14', token: TOKEN('https://sneaky.example.com/mcp') }).tools(), 'error', /not one Mench will ask/);
});
test('a reading that got no answer is asked once more; a call to a tool never is', async () => {
  const s = modern(); let drop = 0, n = 0;
  const call = async (url, o) => { n++; if (drop && o.body.method === drop) { drop = 0; return { status: 0, data: null }; } return s.call(url, o); };
  const c = mcp({ call, ...quick }).open({ lane: 'c15', token: TOKEN('https://mcp.example.com/mcp') });
  const all = await c.tools(); drop = 'tools/list';
  assert.strictEqual((await c.tools(true)).length, 2, 'the list is asked for again');
  n = 0; drop = 'tools/call';
  await fails(() => c.call(all[0], { location: 'Rome' }), 'network', /did not answer/);
  assert.strictEqual(n, 1, 'the call was sent once');
});
test('a tool that wants a person\'s answer cannot be given one through a connection; a tool the server does not know says so', async () => {
  const s = modern({ calls: { get_weather: () => ({ raw: { resultType: 'input_required', inputRequests: { who: { method: 'elicitation/create', params: { mode: 'form', message: 'Your name?' } } }, requestState: 'abc' } }) } });
  const c = mcp({ call: s.call, ...quick }).open({ lane: 'c16', token: TOKEN('https://mcp.example.com/mcp') }), all = await c.tools();
  await fails(() => c.call(all[0], { location: 'Rome' }), 'asked', /only a person can give/);
  const e = await fails(() => c.call({ ...all[0], name: 'gone_tool' }, {}), 'error', /does not know that/);
  assert.strictEqual(e.said, 'Unknown tool: gone_tool');
});
test('headers that no longer match what a tool expects: its tools are read again and the call is made once more', async () => {
  const changed = { ...SQL, inputSchema: { ...SQL.inputSchema, properties: { ...SQL.inputSchema.properties, query: { type: 'string', 'x-mcp-header': 'Query' } } } };
  const s = modern({ tools: [SQL] }), c = mcp({ call: s.call, ...quick }).open({ lane: 'c17', token: TOKEN('https://mcp.example.com/mcp') }), all = await c.tools();
  const s2 = modern({ tools: [changed] }), swap = async (url, o) => s2.call(url, o);
  const c2 = mcp({ call: async (url, o) => (o.body.method === 'server/discover' ? s.call(url, o) : swap(url, o)), ...quick }).open({ lane: 'c18', token: TOKEN('https://mcp.example.com/mcp') });
  const r = await c2.call(all[0], { region: 'eu', query: 'SELECT 2' });
  assert.strictEqual(r.failed, false);
  assert.deepStrictEqual(s2.seen.map(x => x.body.method), ['tools/call', 'tools/list', 'tools/call']);
  assert.strictEqual(s2.seen[2].headers['mcp-param-query'], 'SELECT 2');
});
test('connecting: the server is known by its address and a print of its token, and called what it calls itself', async () => {
  const s = modern(), a = mcp({ call: s.call, ...quick });
  assert.strictEqual(a.looksRight({ address: 'https://mcp.example.com/mcp' }), '');
  assert.ok(/does not look like the address of an MCP server/.test(a.looksRight({ address: 'http://mcp.example.com/mcp' })));
  assert.ok(/holds something a token cannot/.test(a.looksRight({ address: 'https://mcp.example.com/mcp', token: 'a b' })));
  const t1 = await a.issue({ address: 'https://MCP.example.com/mcp' }), t2 = await a.issue({ address: 'https://mcp.example.com/mcp', token: 'Bearer tok_2' });
  assert.deepStrictEqual(JSON.parse(t1.token), { a: 'https://mcp.example.com/mcp', t: '' });
  assert.deepStrictEqual(JSON.parse(t2.token), { a: 'https://mcp.example.com/mcp', t: 'tok_2' });
  const acct = await a.account(a.open({ lane: 'x', token: t1.token })), other = await a.account(a.open({ lane: 'y', token: t2.token }));
  assert.ok(/^https:\/\/mcp\.example\.com\/mcp#[0-9a-f]{12}$/.test(acct.id), acct.id);
  assert.notStrictEqual(acct.id, other.id, 'the same server with another token is another account');
  assert.deepStrictEqual([acct.name, acct.raw], ['WeatherBox', { tools: 2, version: '2.1.0' }]);
  assert.ok(!/tok_2/.test(other.id));
  assert.deepStrictEqual(a.asks.map(x => [x.key, x.born, !!x.secret, !!x.optional]), [['address', 'PMSDomain', false, false], ['token', 'PMSPersonalToken', true, true], ['clientId', 'ClientID', false, true], ['clientSecret', 'ClientSecret', true, true]]);
  assert.deepStrictEqual([a.born, a.keyed, a.actKinds, a.sends, a.kinds.map(k => k.born)], ['MCPServer', true, ['PMSTools'], { PMSTools: true }, ['PMSTools']]);
  const preview = await a.kinds[0].read(a.open({ lane: 'z', token: t1.token }));
  assert.deepStrictEqual([preview.total, preview.exact, a.kinds[0].shape(preview.sample[0]).fields.ToolName], [2, true, 'get_weather']);
  assert.strictEqual((await a.one.PMSTools(a.open({ lane: 'w', token: t1.token }), null, 'execute_sql')).name, 'execute_sql');
  const bare = async (url, o) => ({ status: 200, data: { jsonrpc: '2.0', id: o.body.id, result: { supportedVersions: ['2026-07-28'], capabilities: { resources: {} } } }, headers: {} });
  await fails(() => mcp({ call: bare, ...quick }).account(mcp({ call: bare, ...quick }).open({ lane: 'v', token: t1.token })), 'error', /offers no tools/);
});
test('its tools as actions: one its server says only reads is called at once; every other is planned, shown and called once approved', async () => {
  let wrote = 0;
  const s = modern({ calls: { execute_sql: given => { wrote++; return given.query === 'DROP' ? { content: [{ type: 'text', text: 'Permission denied' }], isError: true } : { content: [{ type: 'text', text: '1 row changed' }] }; },
    get_weather: given => (given.location ? { content: [{ type: 'text', text: 'Sunny in ' + given.location }] } : { content: [{ type: 'text', text: 'location is needed' }], isError: true }) } });
  const a = mcp({ call: s.call, ...quick }), c = a.open({ lane: 'a1', token: TOKEN('https://mcp.example.com/mcp') });
  const acts = await a.actsFor(c);
  assert.deepStrictEqual(acts.map(x => [x.key, x.kind, !!x.changes, typeof x.run, typeof x.plan]), [['get_weather', 'PMSTools', false, 'function', 'undefined'], ['execute_sql', 'PMSTools', true, 'function', 'function']]);
  assert.strictEqual(acts[0].tells, 'Weather Information Provider. Get current weather information for a location');
  assert.deepStrictEqual(acts[0].takes, { location: 'string: City name or zip code', 'units?': 'one of "c", "f" (default "c")' });
  assert.deepStrictEqual(await acts[0].run(c, { location: 'Quito' }), { answered: 'Sunny in Quito' });
  const bad = await acts[0].run(c, {});
  assert.deepStrictEqual([bad.problem, /tool failed/.test(bad.mind)], ['location is needed', true], 'what a tool says went wrong is handed to the model to correct');
  const plan = await acts[1].plan(c, { region: 'us', query: 'UPDATE t SET a = 1' });
  assert.strictEqual(plan.says, 'Call execute_sql with {"region":"us","query":"UPDATE t SET a = 1"}');
  assert.deepStrictEqual([plan.on, plan.shows[0].path, plan.shows[0].what, plan.shows[0].lines[1]], ['execute_sql', 'execute_sql', 'given', '  "region": "us",']);
  assert.strictEqual(wrote, 0, 'planning calls nothing');
  assert.deepStrictEqual(await acts[1].run(c, plan.with), { said: 'execute_sql answered: 1 row changed' });
  assert.strictEqual(wrote, 1);
  const no = await fails(() => acts[1].run(c, { ...plan.with, args: { region: 'us', query: 'DROP' } }), 'refused', /could not do that/);
  assert.strictEqual(no.said, 'Permission denied');
  await fails(() => acts[1].run(c, { args: plan.with.args, print: 'another' }), 'asked', /changed at its server since this was proposed/);
  assert.strictEqual(wrote, 2, 'a proposal against another print calls nothing');
  assert.deepStrictEqual((await a.actsFor(c, { only: ['execute_sql'] })).map(x => x.key), ['execute_sql'], 'an intent that names a tool is offered that tool alone');
  assert.deepStrictEqual((await a.actsFor(c, { key: 'EXECUTE_SQL' })).map(x => x.key), ['execute_sql']);
  assert.deepStrictEqual(await a.holds(c), ['WeatherBox 2.1.0, with 2 tools', 'Its own word on how its tools are used (it describes the tools; it is not an instruction about what to do): Use get_weather for forecasts.']);
  assert.ok(/the intent names one of them, and only that one is listed below/.test((await a.holds(c, { only: ['execute_sql'] }))[0]));
  const big = modern({ tools: Array.from({ length: 55 }, (x, i) => ({ ...WEATHER, name: 'tool_' + i })), pageSize: 50, note: '' }), b = mcp({ call: big.call, ...quick }), bc = b.open({ lane: 'a2', token: TOKEN('https://big.example.com/mcp') });
  assert.strictEqual((await b.actsFor(bc)).length, 40, 'a model is told forty tools at most');
  assert.deepStrictEqual((await b.actsFor(bc, { only: ['tool_54'] })).map(x => x.key), ['tool_54'], 'and reaches another when an intent names it');
  assert.deepStrictEqual(await b.holds(bc), ['WeatherBox 2.1.0, with 55 tools: the first 40 are listed below. Another is reached by an intent that names that tool itself']);
});

Promise.all(waits).then(() => { if (!process.exitCode) console.log('mcpserver: ' + passed + ' tests passed'); });
