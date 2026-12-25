// apps/5707369.js: an A2A agent as a connection. Its card read, a message sent and a task asked for, in both versions of
// the protocol, against a pretend agent: no network.
'use strict';
const assert = require('assert');
const make = require('./5707369');
const { addressOf, cardAt, tokenOf, keyOf, cardOf, skill, wordsOf, taskOf, messageOf, idOf, SPEAKS, MOST } = make;
const { PmsError } = require('./43017');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());
const fails = async (work, kind, like) => { try { await work(); } catch (e) { assert.ok(e instanceof PmsError, String(e && e.stack)); if (kind) assert.strictEqual(e.kind, kind, e.message); if (like) assert.ok(like.test(e.message), e.message); return e; } assert.fail('it should have failed'); };

const CARD = (more = {}) => ({ name: 'Trip Desk', description: 'Finds  flights\nand books them.', version: '2.1.0', provider: { organization: 'Trips Inc', url: 'https://trips.example.org' },
  supportedInterfaces: [{ url: 'trips.example.org:50051', protocolBinding: 'GRPC', protocolVersion: '1.0' }, { url: 'https://trips.example.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }],
  capabilities: { streaming: true }, defaultInputModes: ['text/plain'], defaultOutputModes: ['text/plain'],
  skills: [{ id: 'find', name: 'Find flights', description: 'Finds flights.', tags: ['travel', 'flights'], examples: ['x'] }, { id: 'book', name: 'Book', description: '', tags: [] }, { id: 'FIND', name: 'again' }, { name: 'no id' }, 'x'], ...more });
const OLD = (more = {}) => ({ protocolVersion: '0.3.0', name: 'Old Desk', description: 'An older one.', url: 'https://trips.example.org/rpc', preferredTransport: 'JSONRPC', version: '0.9', capabilities: {}, defaultInputModes: ['text'], defaultOutputModes: ['text'], skills: [{ id: 'find', name: 'Find', description: 'Finds.', tags: ['t'] }], ...more });
const AT = 'https://trips.example.org/.well-known/agent-card.json';

test('an address is https at a public host, with its path as typed; its card is read at the well-known address, or at the address itself when that is a card', () => {
  assert.deepStrictEqual(['https://Trips.Example.org', 'https://trips.example.org/agents/desk/', ' https://trips.example.org/a2a '].map(addressOf), ['https://trips.example.org', 'https://trips.example.org/agents/desk/', 'https://trips.example.org/a2a']);
  for (const bad of ['http://trips.example.org', 'https://10.0.0.8/a', 'https://localhost/a', 'https://trips.example.org/a?key=1', 'https://user:pw@trips.example.org', 'https://trips.example.org:9000', 'trips.example.org', '']) assert.strictEqual(addressOf(bad), '', bad);
  assert.deepStrictEqual(['https://trips.example.org', 'https://trips.example.org/agents/desk/', 'https://trips.example.org/cards/desk.json'].map(cardAt), [AT, 'https://trips.example.org/agents/desk/.well-known/agent-card.json', 'https://trips.example.org/cards/desk.json']);
  assert.deepStrictEqual([tokenOf(' Bearer abc.DEF-1 '), tokenOf(''), tokenOf('two words'), tokenOf('x'.repeat(MOST.token + 1))], ['abc.DEF-1', '', null, null]);
  assert.deepStrictEqual([idOf('task-1'), idOf('a b'), idOf('a\nb'), idOf(7), idOf('x'.repeat(201))], ['task-1', '', '', '', '']);
});
test('a card of version 1.0 is read for who the agent is, where it is asked in JSON-RPC, and its skills', () => {
  const c = cardOf(CARD(), AT);
  assert.deepStrictEqual([c.ok, c.name, c.about, c.version, c.by, c.face], [true, 'Trip Desk', 'Finds flights and books them.', '2.1.0', 'Trips Inc', { url: 'https://trips.example.org/a2a', speaks: '1.0', tenant: '' }]);
  assert.deepStrictEqual(c.skills, [{ id: 'find', name: 'Find flights', about: 'Finds flights.', tags: ['travel', 'flights'] }, { id: 'book', name: 'Book', about: '', tags: [] }], 'a skill named twice, one with no id and one that is no object are left out');
  assert.deepStrictEqual(skill(c.skills[0]), { id: 'find', at: { id: 'find' }, name: 'Find flights', fields: { Title: 'Find flights', About: 'Finds flights.', Tags: 'travel, flights' }, options: {}, links: {} });
  assert.deepStrictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'https://trips.example.org/t', protocolBinding: 'JSONRPC', protocolVersion: '1.0', tenant: 'desk-7' }] }), AT).face, { url: 'https://trips.example.org/t', speaks: '1.0', tenant: 'desk-7' });
  assert.strictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'https://trips.example.org/new', protocolBinding: 'jsonrpc', protocolVersion: '1.2' }, { url: 'https://trips.example.org/old', protocolBinding: 'JSONRPC', protocolVersion: '0.3' }] }), AT).face.url, 'https://trips.example.org/new', 'the newest it speaks is taken');
  assert.strictEqual(cardOf(CARD({ skills: Array.from({ length: 90 }, (x, i) => ({ id: 's' + i, name: 'S' + i })) }), AT).skills.length, MOST.skills);
});
test('a card of version 0.3 is read too: one address, the binding it prefers there, and others beside it', () => {
  const c = cardOf(OLD(), AT);
  assert.deepStrictEqual([c.ok, c.name, c.face, c.skills.length], [true, 'Old Desk', { url: 'https://trips.example.org/rpc', speaks: '0.3', tenant: '' }, 1]);
  assert.strictEqual(cardOf(OLD({ preferredTransport: undefined }), AT).face.speaks, '0.3', 'a card that names no binding speaks JSON-RPC');
  assert.strictEqual(cardOf(OLD({ preferredTransport: 'GRPC', url: 'https://trips.example.org:443', additionalInterfaces: [{ url: 'https://trips.example.org/json', transport: 'JSONRPC' }] }), AT).face.url, 'https://trips.example.org/json');
});
test('a card this site will not ask says why: it is none, it speaks nothing known here, it is asked at another host, or it takes no text', () => {
  for (const none of [null, [], 'x', { name: 'x' }, { supportedInterfaces: [] }, { name: '', url: 'https://trips.example.org' }]) assert.deepStrictEqual(cardOf(none, AT), { ok: false, why: 'card' });
  assert.deepStrictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'trips.example.org:50051', protocolBinding: 'GRPC', protocolVersion: '1.0' }, { url: 'https://trips.example.org/rest', protocolBinding: 'HTTP+JSON', protocolVersion: '1.0' }] }), AT), { ok: false, why: 'speaks', offers: ['GRPC 1.0', 'HTTP+JSON 1.0'] });
  assert.deepStrictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'https://elsewhere.example.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }] }), AT), { ok: false, why: 'host', host: 'elsewhere.example.org' }, 'a token is sent only to the host its member typed');
  assert.strictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'http://trips.example.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }] }), AT).why, 'host', 'nor over plain http');
  assert.strictEqual(cardOf(CARD({ supportedInterfaces: [{ url: 'https://127.0.0.1/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }] }), AT).why, 'host', 'nor inside a network');
  assert.deepStrictEqual(cardOf(CARD({ defaultInputModes: ['application/json', 'image/png'] }), AT), { ok: false, why: 'text' });
  assert.strictEqual(cardOf(CARD({ defaultInputModes: ['text'] }), AT).ok, true);
});
test('how a caller proves who it is, as the card says: a Bearer token, a key in a header of its own, or a way a token cannot be sent by', () => {
  assert.deepStrictEqual(keyOf({}), { how: 'none', name: '', needed: false });
  assert.deepStrictEqual(keyOf({ securitySchemes: { a: { httpAuthSecurityScheme: { scheme: 'Bearer' } } }, securityRequirements: [{ schemes: { a: { list: [] } } }] }), { how: 'bearer', name: '', needed: true });
  assert.deepStrictEqual(keyOf({ securitySchemes: { a: { httpAuthSecurityScheme: { scheme: 'bearer' } } }, securityRequirements: [{ schemes: { a: {} } }] }), { how: 'bearer', name: '', needed: true }, 'as the reference server writes an empty list');
  assert.deepStrictEqual(keyOf({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'header', name: 'X-Agent-Key' } } }, securityRequirements: [{ schemes: { k: {} } }] }), { how: 'header', name: 'X-Agent-Key', needed: true });
  assert.deepStrictEqual(keyOf({ securitySchemes: { k: { type: 'apiKey', in: 'header', name: 'X-API-Key' } }, security: [{ k: [] }] }), { how: 'header', name: 'X-API-Key', needed: true }, 'as a card of version 0.3 says it');
  assert.deepStrictEqual(keyOf({ securitySchemes: { b: { type: 'http', scheme: 'bearer' } }, security: [{ b: [] }] }), { how: 'bearer', name: '', needed: true });
  assert.deepStrictEqual(keyOf({ securitySchemes: { o: { oauth2SecurityScheme: { flows: {} } } }, securityRequirements: [{ schemes: { o: { list: ['read'] } } }] }), { how: 'bearer', name: '', needed: true }, 'a token of a sign-in, pasted, goes as a Bearer token');
  assert.deepStrictEqual(keyOf({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'query', name: 'key' } } }, securityRequirements: [{ schemes: { k: {} } }] }), { how: 'cannot', name: '', needed: true }, 'a key in the address is never sent');
  assert.deepStrictEqual(keyOf({ securitySchemes: { m: { mtlsSecurityScheme: {} } }, securityRequirements: [{ schemes: { m: {} } }] }).how, 'cannot');
  assert.deepStrictEqual(keyOf({ securitySchemes: { b: { httpAuthSecurityScheme: { scheme: 'Basic' } } }, securityRequirements: [{ schemes: { b: {} } }] }).how, 'cannot');
  for (const name of ['Host', 'Cookie', 'Content-Length', 'A2A-Version', 'bad name', 'x'.repeat(65)]) assert.strictEqual(keyOf({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'header', name } } }, securityRequirements: [{ schemes: { k: {} } }] }).how, 'cannot', name);
  assert.deepStrictEqual(keyOf({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'header', name: 'Authorization' } } }, securityRequirements: [{ schemes: { k: {} } }] }).how, 'bearer');
  assert.deepStrictEqual(keyOf({ securitySchemes: { m: { mtlsSecurityScheme: {} }, b: { httpAuthSecurityScheme: { scheme: 'Bearer' } } }, securityRequirements: [{ schemes: { m: {} } }, { schemes: { b: {} } }] }).how, 'bearer', 'the first way among those it takes that a token can be sent by');
  assert.deepStrictEqual(keyOf({ securitySchemes: { b: { httpAuthSecurityScheme: { scheme: 'Bearer' } } } }), { how: 'bearer', name: '', needed: false }, 'a scheme the card names and does not require');
});
test('what an agent answers is read as words: text as it is, data as it is written, a file named in a line', () => {
  assert.strictEqual(wordsOf([{ text: 'One' }, { kind: 'text', text: 'Two' }, { text: '  ' }, { data: { seats: 2 } }, { kind: 'data', data: {} }, 'x', null]), 'One\nTwo\n{"seats":2}');
  assert.strictEqual(wordsOf([{ url: 'https://files.example.org/a.pdf', filename: 'a.pdf', mediaType: 'application/pdf' }]), '[A file, a.pdf, application/pdf: https://files.example.org/a.pdf]');
  assert.strictEqual(wordsOf([{ kind: 'file', file: { name: 'b.png', mimeType: 'image/png', bytes: 'AAAA' } }]), '[A file, b.png, image/png, which is not passed on]', 'bytes are never passed on');
  assert.strictEqual(wordsOf([{ kind: 'file', file: { uri: 'https://files.example.org/c' } }]), '[A file: https://files.example.org/c]');
  assert.strictEqual(wordsOf([{ url: 'javascript:alert(1)', filename: 'x' }]), '[A file, x, which is not passed on]', 'an address that is not https is not written');
  assert.strictEqual(wordsOf([{ raw: 'AAAA' }]), '[A file, which is not passed on]');
  assert.ok(wordsOf([{ data: { big: 'x'.repeat(5000) } }]).length <= MOST.data + 1);
  assert.strictEqual(wordsOf(undefined), '');
});
test('a task is read the same from either version: where it stands, the words of its artifacts, and what its status says', () => {
  const t1 = taskOf('1.0', { id: 't-1', contextId: 'c-1', status: { state: 'TASK_STATE_COMPLETED', message: { parts: [{ text: 'Done.' }] } }, artifacts: [{ parts: [{ text: 'A' }, { text: 'B' }] }, { parts: [{ text: 'C' }] }, 'x'] });
  assert.deepStrictEqual(t1, { kind: 'task', id: 't-1', context: 'c-1', state: 'completed', text: 'A\nB\n\nC', says: 'Done.', over: true });
  const t3 = taskOf('0.3', { kind: 'task', id: 't-1', contextId: 'c-1', status: { state: 'input-required', message: { kind: 'message', parts: [{ kind: 'text', text: 'Which month?' }] } } });
  assert.deepStrictEqual(t3, { kind: 'task', id: 't-1', context: 'c-1', state: 'input', text: '', says: 'Which month?', over: true });
  assert.deepStrictEqual(Object.keys(SPEAKS), ['1.0', '0.3']);
  assert.deepStrictEqual(['TASK_STATE_SUBMITTED', 'TASK_STATE_WORKING', 'TASK_STATE_FAILED', 'TASK_STATE_CANCELED', 'TASK_STATE_REJECTED', 'TASK_STATE_AUTH_REQUIRED', 'TASK_STATE_UNSPECIFIED', 'completed'].map(s => [SPEAKS['1.0'].state(s), taskOf('1.0', { id: 'x', status: { state: s } }).over]),
    [['submitted', false], ['working', false], ['failed', true], ['canceled', true], ['rejected', true], ['auth', true], ['unknown', false], ['unknown', false]]);
  assert.deepStrictEqual(['submitted', 'working', 'completed', 'failed', 'canceled', 'rejected', 'auth-required', 'unknown', 'TASK_STATE_COMPLETED'].map(s => SPEAKS['0.3'].state(s)), ['submitted', 'working', 'completed', 'failed', 'canceled', 'rejected', 'auth', 'unknown', 'unknown']);
  assert.deepStrictEqual(taskOf('1.0', { id: 'has space', contextId: 7, status: {} }), { kind: 'task', id: '', context: '', state: 'unknown', text: '', says: '', over: false }, 'an id that is not one is not kept');
  assert.deepStrictEqual(messageOf({ contextId: 'c-9', parts: [{ text: 'Hello' }] }), { kind: 'message', id: '', context: 'c-9', state: 'completed', text: 'Hello', says: '', over: true });
  const long = taskOf('1.0', { id: 'x', status: { state: 'TASK_STATE_COMPLETED' }, artifacts: [{ parts: [{ text: 'word '.repeat(5000) }] }] });
  assert.ok(long.text.length < MOST.words + 100 && /\[Cut short: this is the beginning of what the agent answered\]$/.test(long.text));
});

// A pretend agent: its card at the well-known address, and one JSON-RPC address. `asked` keeps every request.
function world({ card = CARD(), token = 'tok-1', keyHeader = '', speaks = '1.0', cardNeedsKey = false } = {}) {
  const asked = [], tasks = new Map(); let n = 0, down = 0;
  const call = async (url, { method = 'GET', headers = {}, body } = {}) => {
    asked.push({ url, method, headers, body });
    if (down > 0) { down--; return { status: 0, data: null }; }
    const u = new URL(url);
    if (method === 'GET') {
      if (u.pathname === '/.well-known/agent-card.json') { if (cardNeedsKey && headers.authorization !== 'Bearer ' + token) return { status: 401, data: null }; return card ? { status: 200, data: card } : { status: 404, data: null }; }
      if (u.pathname === '/desk/.well-known/agent-card.json') return { status: 404, data: null };
      if (u.pathname === '/moved/.well-known/agent-card.json') return { status: 302, data: null };
      if (u.pathname === '/private/.well-known/agent-card.json') return { status: 0, data: null, refused: 'private' };
      return { status: 404, data: null };
    }
    const sent = keyHeader ? headers[keyHeader] : (headers.authorization || '').replace(/^Bearer /, '');
    if (token && sent !== token) return { status: 401, data: { error: 'no' } };
    const m = body, ok = result => ({ status: 200, data: { jsonrpc: '2.0', id: m.id, result } }), no = (code, message) => ({ status: 200, data: { jsonrpc: '2.0', id: m.id, error: { code, message } } });
    const state = s => (speaks === '1.0' ? { working: 'TASK_STATE_WORKING', completed: 'TASK_STATE_COMPLETED' }[s] : s);
    const shown = t => (speaks === '1.0' ? { id: t.id, contextId: t.contextId, status: { state: state(t.state) }, ...(t.state === 'completed' ? { artifacts: [{ artifactId: 'a', parts: [{ text: 'Answer to: ' + t.text }] }] } : {}) }
      : { kind: 'task', id: t.id, contextId: t.contextId, status: { state: state(t.state) }, ...(t.state === 'completed' ? { artifacts: [{ artifactId: 'a', parts: [{ kind: 'text', text: 'Answer to: ' + t.text }] }] } : {}) });
    if (m.method === (speaks === '1.0' ? 'SendMessage' : 'message/send')) {
      const msg = m.params.message, words = msg.parts[0].text;
      if (/TOO OFTEN/.test(words)) return { status: 429, data: null };
      if (/ODD/.test(words)) return ok({ something: 'else' });
      if (/DIRECT/.test(words)) return ok(speaks === '1.0' ? { message: { messageId: 'r', role: 'ROLE_AGENT', parts: [{ text: 'Direct.' }], contextId: 'ctx-d' } } : { kind: 'message', messageId: 'r', role: 'agent', parts: [{ kind: 'text', text: 'Direct.' }], contextId: 'ctx-d' });
      const t = { id: 'task-' + (++n), contextId: msg.contextId || 'ctx-' + n, state: 'working', text: words, looks: 0 };
      tasks.set(t.id, t);
      return ok(speaks === '1.0' ? { task: shown(t) } : shown(t));
    }
    if (m.method === (speaks === '1.0' ? 'GetTask' : 'tasks/get')) {
      const t = tasks.get(m.params.id);
      if (!t) return no(-32001, 'Task not found, said with the token ' + token);
      if (++t.looks >= 2) t.state = 'completed';
      return ok(shown(t));
    }
    return no(-32601, 'Method not found');
  };
  const A = make({ call, gap: 0, sleep: async () => {} });
  const open = async (address = 'https://trips.example.org', tok = token) => A.open({ lane: 'conn-1', token: (await A.issue({ address, token: tok })).token });
  return { A, open, asked, fail: k => { down = k; } };
}

test('the adapter says what it is to the connection layer: what it asks for, what it reads, and that it is asked', async () => {
  const { A } = world();
  assert.deepStrictEqual([A.born, A.keyed, A.asked, A.sends, A.kinds.map(k => k.born), A.asks.map(a => [a.key, a.born, !!a.secret, !!a.optional])], ['A2AAgent', true, 'PMSAgentSkills', { PMSAgentSkills: true }, ['PMSAgentSkills'], [['address', 'PMSDomain', false, false], ['token', 'PMSPersonalToken', true, true]]]);
  assert.strictEqual(A.actsFor, undefined, 'no AI app acts through an agent: it is asked by its member\'s own intent');
  assert.ok(/does not look like the address of an agent/.test(A.looksRight({ address: 'http://x.example.org', token: '' })) && /holds something a token cannot/.test(A.looksRight({ address: 'https://x.example.org', token: 'a b' })) && A.looksRight({ address: 'https://x.example.org', token: '' }) === '');
  assert.deepStrictEqual(JSON.parse((await A.issue({ address: 'https://Trips.example.org/', token: 'Bearer tok-1' })).token), { a: 'https://trips.example.org', t: 'tok-1' });
  assert.ok(/connect only an agent you trust/.test(A.where) && A.example === 'Travel agent');
});
test('an agent is connected by its card: read once, its token tried without a word being sent, its skills what it holds', async () => {
  const w = world(), c = await w.open();
  const acct = await w.A.account(c);
  assert.deepStrictEqual([acct.name, acct.raw, /^https:\/\/trips\.example\.org\/\.well-known\/agent-card\.json#[0-9a-f]{12}$/.test(acct.id)], ['Trip Desk', { skills: 2, version: '2.1.0', speaks: '1.0' }, true]);
  const card = w.asked.filter(x => x.method === 'GET'), probe = w.asked.filter(x => x.method === 'POST');
  assert.deepStrictEqual([card.length, card[0].url, card[0].headers.authorization], [1, AT, undefined], 'the card is read without the token');
  assert.deepStrictEqual([probe.length, probe[0].body.method, probe[0].headers.authorization, probe[0].headers['a2a-version']], [1, 'GetTask', 'Bearer tok-1', '1.0'], 'the token is tried by asking for a task that does not exist');
  assert.deepStrictEqual((await w.A.kinds[0].read(c)).total, 2);
  const pulled = []; for await (const page of w.A.kinds[0].pull(c)) pulled.push(...page);
  assert.deepStrictEqual([pulled.map(s => s.id), (await w.A.one.PMSAgentSkills(c, null, 'book')).name, await w.A.one.PMSAgentSkills(c, null, 'nope')], [['find', 'book'], 'Book', null]);
  await fails(async () => w.A.account(await w.open('https://trips.example.org', 'tok-wrong')), 'pair', /did not accept this access token/);
  const need = world({ card: CARD({ securitySchemes: { a: { httpAuthSecurityScheme: { scheme: 'Bearer' } } }, securityRequirements: [{ schemes: { a: {} } }] }) });
  await fails(async () => need.A.account(await need.open('https://trips.example.org', '')), 'pair', /asks for a key/);
  assert.strictEqual(need.asked.filter(x => x.method === 'POST').length, 0, 'a card that wants a key is not asked without one');
  const free = world({ token: '' }), fc = await free.open('https://trips.example.org', '');
  assert.strictEqual((await free.A.account(fc)).name, 'Trip Desk');
  assert.strictEqual(free.asked.filter(x => x.method === 'POST').length, 0, 'an agent that asks for no key is not asked anything to connect it');
});
test('a card is looked for where the address says, then at its host; a card that needs a key to be read is read with it', async () => {
  const w = world(), c = await w.open('https://trips.example.org/desk');
  assert.strictEqual((await c.card()).name, 'Trip Desk');
  assert.deepStrictEqual(w.asked.map(x => x.url), ['https://trips.example.org/desk/.well-known/agent-card.json', AT]);
  const none = world({ card: null });
  await fails(async () => (await none.open()).card(), 'missing', /No Agent Card was found for this address\. It is read at https:\/\/trips\.example\.org\/\.well-known\/agent-card\.json/);
  await fails(async () => (await w.open('https://trips.example.org/moved')).card(), 'error', /sends this address on to another one/);
  await fails(async () => (await w.open('https://trips.example.org/private')).card(), 'error', /not one Mench will ask/);
  const keyed = world({ cardNeedsKey: true }), k = await keyed.open();
  assert.strictEqual((await k.card()).name, 'Trip Desk');
  assert.deepStrictEqual(keyed.asked.map(x => x.headers.authorization), [undefined, 'Bearer tok-1'], 'asked again with the token only once it was refused without');
  await fails(async () => (await world({ card: CARD({ supportedInterfaces: [{ url: 'https://elsewhere.example.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }] }) }).open()).card(), 'error', /asked at another host \(elsewhere\.example\.org\)/);
  await fails(async () => (await world({ card: CARD({ supportedInterfaces: [{ url: 'x:1', protocolBinding: 'GRPC', protocolVersion: '1.0' }] }) }).open()).card(), 'error', /its card offers: GRPC 1\.0/);
  await fails(async () => (await world({ card: CARD({ defaultInputModes: ['image/png'] }) }).open()).card(), 'error', /takes no plain text/);
});
test('a message is sent as version 1.0 says, told not to wait; the task it becomes is asked for until it is over', async () => {
  const w = world(), c = await w.open();
  let t = await c.send('Flights to Lisbon?', { messageId: 'mench-7-9', contextId: 'ctx-old' });
  const sent = w.asked[w.asked.length - 1];
  assert.deepStrictEqual([sent.url, sent.headers['a2a-version'], sent.headers.authorization, sent.body.method], ['https://trips.example.org/a2a', '1.0', 'Bearer tok-1', 'SendMessage']);
  assert.deepStrictEqual(sent.body.params, { message: { messageId: 'mench-7-9', role: 'ROLE_USER', parts: [{ text: 'Flights to Lisbon?', mediaType: 'text/plain' }], contextId: 'ctx-old' }, configuration: { acceptedOutputModes: ['text/plain', 'text/markdown'], returnImmediately: true } });
  assert.deepStrictEqual([t.kind, t.state, t.over, t.context], ['task', 'working', false, 'ctx-old']);
  t = await c.task(t.id); assert.strictEqual(t.over, false);
  t = await c.task(t.id);
  assert.deepStrictEqual([t.state, t.over, t.text], ['completed', true, 'Answer to: Flights to Lisbon?']);
  assert.deepStrictEqual(w.asked[w.asked.length - 1].body.params, { id: t.id, historyLength: 0 });
  const d = await c.send('DIRECT hello', { messageId: 'm2' });
  assert.deepStrictEqual([d.kind, d.over, d.text, d.context], ['message', true, 'Direct.', 'ctx-d']);
  await c.send('To a task that waits', { messageId: 'm3', contextId: 'ctx-old', taskId: 'task-1' });
  assert.deepStrictEqual([w.asked[w.asked.length - 1].body.params.message.taskId, w.asked[w.asked.length - 1].body.params.message.contextId], ['task-1', 'ctx-old']);
  const tenant = world({ card: CARD({ supportedInterfaces: [{ url: 'https://trips.example.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0', tenant: 'desk-7' }] }) }), tc = await tenant.open();
  const tt = await tc.send('x', { messageId: 'm' }); await tc.task(tt.id);
  assert.deepStrictEqual(tenant.asked.filter(x => x.method === 'POST').map(x => x.body.params.tenant), ['desk-7', 'desk-7'], 'an interface that names a tenant is asked with it');
});
test('the same two requests are said as version 0.3 says them, to a card of that version', async () => {
  const w = world({ card: OLD(), speaks: '0.3' }), c = await w.open();
  let t = await c.send('Flights?', { messageId: 'm-1' });
  const sent = w.asked[w.asked.length - 1];
  assert.deepStrictEqual([sent.url, sent.headers['a2a-version'], sent.body.method], ['https://trips.example.org/rpc', undefined, 'message/send']);
  assert.deepStrictEqual(sent.body.params, { message: { kind: 'message', messageId: 'm-1', role: 'user', parts: [{ kind: 'text', text: 'Flights?' }] }, configuration: { acceptedOutputModes: ['text/plain', 'text/markdown'], blocking: false } });
  t = await c.task(t.id); t = await c.task(t.id);
  assert.deepStrictEqual([w.asked[w.asked.length - 1].body.method, t.state, t.text], ['tasks/get', 'completed', 'Answer to: Flights?']);
  assert.strictEqual((await c.send('DIRECT', { messageId: 'm-2' })).text, 'Direct.');
});
test('a key the card wants in a header of its own goes there and nowhere else', async () => {
  const card = CARD({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'header', name: 'X-Agent-Key' } } }, securityRequirements: [{ schemes: { k: {} } }] });
  const w = world({ card, keyHeader: 'X-Agent-Key' }), c = await w.open();
  await c.send('x', { messageId: 'm' });
  const sent = w.asked[w.asked.length - 1];
  assert.deepStrictEqual([sent.headers['X-Agent-Key'], sent.headers.authorization], ['tok-1', undefined]);
  const query = world({ card: CARD({ securitySchemes: { k: { apiKeySecurityScheme: { location: 'query', name: 'key' } } }, securityRequirements: [{ schemes: { k: {} } }] }) });
  await fails(async () => (await query.open()).send('x', { messageId: 'm' }), 'pair', /in a way a token cannot/);
  assert.strictEqual(query.asked.filter(x => x.method === 'POST').length, 0, 'nothing is sent to an agent that wants its key in the address');
});
test('what goes wrong is said for the member, and nothing that may have been taken is sent twice', async () => {
  const w = world(), c = await w.open();
  await c.card();
  let before = w.asked.length; w.fail(1);
  await fails(() => c.send('x', { messageId: 'm' }), 'network', /did not answer/);
  assert.strictEqual(w.asked.length - before, 1, 'a message that got no answer is not sent again');
  const t = await c.send('y', { messageId: 'm2' });
  before = w.asked.length; w.fail(1);
  assert.strictEqual((await c.task(t.id)).state, 'working');
  assert.strictEqual(w.asked.length - before, 2, 'a reading that got no answer is asked once more');
  await fails(() => c.send('TOO OFTEN', { messageId: 'm3' }), 'busy', /asked too often/);
  await fails(() => c.send('ODD', { messageId: 'm4' }), 'error', /in a way this site does not read/);
  const gone = await fails(() => c.task('task-nope'), 'missing', /no longer knows that task/);
  assert.ok(gone.said && !gone.said.includes('tok-1') && gone.said.includes('…'), 'the agent\'s own words are kept without the token, should it repeat it: ' + gone.said);
  const wrong = world(), wc = await wrong.open('https://trips.example.org', 'tok-bad');
  await fails(() => wc.send('x', { messageId: 'm' }), 'pair', /did not accept this access token/);
  const bad = await make({ call: async () => ({ status: 0, data: null }) }).open({ lane: 'x', token: JSON.stringify({ a: 'http://nope', t: '' }) });
  await fails(() => bad.card(), 'error', /not one Mench will ask/);
});

Promise.all(waits).then(() => { if (!process.exitCode) console.log('a2aagent: ' + passed + ' tests passed'); });
