// Tests for apps/7694841.oauth.js and apps/7694841.mcp.js. Run: node apps/7694841.oauth.test.js
// A sign-in is walked from end to end the way an agent walks it (register or name a document, ask, the member's answer,
// the code for a key), and every way it must be refused is tried. Nothing here needs a database or the network: the
// document an agent keeps at its own address is handed in, and the endpoints of the API are stood in for.
'use strict';
const assert = require('assert'), crypto = require('crypto');
const oauth = require('./7694841.oauth'), mcp = require('./7694841.mcp'), api = require('./3901682');
require('../skills').stub();

let passed = 0, waiting = Promise.resolve();
const test = (name, fn) => { waiting = waiting.then(async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } }); };
const WHERE = 'https://mench.com', box = oauth.boxer(crypto.randomBytes(32)), other = oauth.boxer(crypto.randomBytes(32));
const CLAUDE = 'https://claude.ai/api/mcp/auth_callback';
const pkce = () => { const verifier = crypto.randomBytes(40).toString('base64url'); return { verifier, challenge: crypto.createHash('sha256').update(verifier).digest('base64url') }; };
const params = o => new URLSearchParams(o);
const refused = async (fn, code) => { try { await fn(); } catch (e) { assert.ok(e instanceof oauth.Refuse, 'a refusal is a Refuse, not ' + e); assert.strictEqual(e.code, code); return e; } assert.fail('expected a refusal: ' + code); };
const request = (client, back, p, more = {}) => params({ response_type: 'code', client_id: client, redirect_uri: back, code_challenge: p.challenge, code_challenge_method: 'S256', state: 'st-1', resource: WHERE + '/mcp', scope: 'read write', ...more });

test('what the site says about itself is what the protocol and each agent look for', () => {
  const s = oauth.serverMeta(WHERE), r = oauth.resourceMeta(WHERE, 'Mench');
  assert.strictEqual(s.issuer, WHERE);
  assert.deepStrictEqual(r.authorization_servers, [s.issuer], 'the issuer is the server the resource names');
  assert.strictEqual(r.resource, WHERE + '/mcp', 'the resource is the address a member types into the agent');
  assert.ok(s.code_challenge_methods_supported.includes('S256') && s.client_id_metadata_document_supported === true && s.authorization_response_iss_parameter_supported === true);
  assert.ok(s.token_endpoint_auth_methods_supported.includes('none'), 'Claude takes a document only where "none" is offered');
  assert.ok(s.registration_endpoint.endsWith('/oauth/register') && s.token_endpoint.endsWith('/oauth/token') && s.authorization_endpoint.endsWith('/oauth/authorize'));
  const c = oauth.challenge(WHERE), bad = oauth.challenge(WHERE, 'invalid_token', 'not "known"\nhere');
  assert.strictEqual(c, 'Bearer resource_metadata="https://mench.com/.well-known/oauth-protected-resource/mcp", scope="read write"');
  assert.ok(/error="invalid_token", error_description="not knownhere"$/.test(bad), 'nothing in a description can end the header early: ' + bad);
});

test('a return address is https, or http on the device itself, where the port does not count', () => {
  for (const ok of [CLAUDE, 'https://chatgpt.com/connector_platform_oauth_redirect', 'http://localhost:3118/callback', 'http://127.0.0.1/callback', 'http://[::1]:9/cb', 'https://a.example/cb?x=1'])
    assert.ok(oauth.parseBack(ok), ok);
  for (const no of ['', 'http://example.com/cb', 'ftp://a.example/cb', 'cursor://x/cb', 'https://a.example/cb#frag', 'https://user:pw@a.example/cb', 'javascript:alert(1)', 'https://a.example/' + 'x'.repeat(500), 'https://a b.example/'])
    assert.strictEqual(oauth.parseBack(no), null, no);
  assert.ok(oauth.sameBack('http://localhost:1/callback', 'http://localhost:65000/callback'));
  assert.ok(!oauth.sameBack('http://localhost:1/callback', 'http://127.0.0.1:1/callback') && !oauth.sameBack('http://localhost/a', 'http://localhost/b'));
  assert.ok(!oauth.sameBack('https://a.example:444/cb', 'https://a.example/cb'), 'on the open network a port is part of the address');
});

test('an agent that registers is given an id only this site can open, and is held to the addresses it registered', async () => {
  const r = oauth.register(box, { client_name: ' Claude\n<b> ', redirect_uris: [CLAUDE], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], application_type: 'web' });
  assert.strictEqual(r.client_name, 'Claude b');
  assert.ok(r.client_id.length < 80, 'short enough for any client to keep: ' + r.client_id.length);
  assert.strictEqual(r.token_endpoint_auth_method, 'none');
  const c = await oauth.clientOf(box, r.client_id);
  assert.ok(c && c.name === 'Claude b' && c.may(CLAUDE) && !c.may(CLAUDE + '/x') && !c.may('https://evil.example/cb'));
  assert.strictEqual(await oauth.clientOf(other, r.client_id), null, 'an id from another site opens nothing');
  assert.strictEqual(await oauth.clientOf(box, r.client_id.slice(0, -2) + 'AA'), null, 'a changed id opens nothing');
  const six = oauth.register(box, { client_name: 'Gemini', redirect_uris: ['r', 'a'].flatMap(k => ['', '-sandbox', '-test'].map(s => 'https://oauth-redirect' + s + '.googleusercontent.com/' + k + '/app')) });
  assert.ok(six.client_id.length < 140 && (await oauth.clientOf(box, six.client_id)).may('https://oauth-redirect.googleusercontent.com/a/app'));
  await refused(() => oauth.register(box, { client_name: 'x' }), 'invalid_redirect_uri');
  await refused(() => oauth.register(box, { redirect_uris: ['http://example.com/cb'] }), 'invalid_redirect_uri');
  await refused(() => oauth.register(box, { redirect_uris: [CLAUDE], grant_types: ['client_credentials'] }), 'invalid_client_metadata');
  await refused(() => oauth.register(box, [1]), 'invalid_client_metadata');
});

test('an agent known by a document: read only from a public address, and only when the document names itself', async () => {
  const ID = 'https://chatgpt.com/oauth/client.json', BACK = 'https://chatgpt.com/connector_platform_oauth_redirect';
  const doc = { client_id: ID, client_name: 'ChatGPT', redirect_uris: [BACK], token_endpoint_auth_method: 'private_key_jwt' };
  let asked = 0;
  const deps = (d, address = '104.18.32.47') => ({ lookup: async () => [{ address, family: 4 }], fetch: async (u, a) => { asked++; assert.strictEqual(a, address, 'the request goes to the address that was checked'); return { text: JSON.stringify(d), cache: 'max-age=600' }; } });
  const c = await oauth.documented(ID, deps(doc));
  assert.ok(c && c.name === 'ChatGPT' && c.kind === 'document' && c.host === 'chatgpt.com' && c.may(BACK) && !c.may('https://chatgpt.com/other'));
  await oauth.documented(ID, deps(doc));
  assert.strictEqual(asked, 1, 'a document read a moment ago is not fetched again');
  assert.strictEqual(await oauth.documented('https://a.example/one.json', deps({ ...doc, client_id: 'https://a.example/other.json' })), null, 'a document that names another address is no client');
  assert.strictEqual(await oauth.documented('https://b.example/c.json', deps({ client_id: 'https://b.example/c.json', client_name: 'B' })), null, 'no return addresses, no client');
  for (const inside of ['10.0.0.5', '127.0.0.1', '169.254.169.254', '192.168.1.1', '172.20.0.1', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '0.0.0.0'])
    assert.strictEqual(await oauth.documented('https://c' + inside.replace(/[^0-9a-f]/g, 'x') + '.example/c.json', { lookup: async () => [{ address: inside, family: 4 }], fetch: async () => assert.fail('an address inside a network was fetched: ' + inside) }), null, inside);
  assert.strictEqual(await oauth.documented('https://d.example/c.json', { lookup: async () => [{ address: '8.8.8.8', family: 4 }, { address: '10.1.1.1', family: 4 }], fetch: async () => assert.fail('one of its addresses is inside a network') }), null);
  // an address that does not answer: the next one is tried, the older kind of address first
  const tried = [], said = [];
  const e = await oauth.documented('https://e.example/c.json', { lookup: async () => [{ address: '2606:4700::1', family: 6 }, { address: '1.1.1.1', family: 4 }, { address: '1.0.0.1', family: 4 }], log: l => said.push(l),
    fetch: async (u, a) => { tried.push(a); if (a === '1.1.1.1') throw new Error('refused'); return { text: JSON.stringify({ client_id: 'https://e.example/c.json', client_name: 'E', redirect_uris: ['https://e.example/cb'] }), cache: '' }; } });
  assert.ok(e && e.name === 'E'); assert.deepStrictEqual(tried, ['1.1.1.1', '1.0.0.1']);
  assert.strictEqual(await oauth.documented('https://f.example/c.json', { lookup: async () => [{ address: '1.1.1.1', family: 4 }], log: l => said.push(l), fetch: async () => ({ text: 'not json', cache: '' }) }), null);
  assert.ok(said.length === 1 && /f\.example/.test(said[0]) && !/c\.json/.test(said[0]), 'why a document was not used is said once, by its host: ' + said);
  for (const no of ['http://a.example/c.json', 'https://a.example/', 'https://a.example', 'https://10.0.0.1/c.json', 'https://[::1]/c.json', 'https://localhost/c.json', 'https://a.example:8443/c.json', 'https://u:p@a.example/c.json', 'https://a.example/c.json#x', 'https://a.example/../c.json', 'https://A.example/c.json', 'https://db.internal/c.json', 'mc_abc'])
    assert.strictEqual(oauth.documentAddress(no), null, no);
});

test('a sign-in from the request to the key, and each way it is refused', async () => {
  const id = oauth.register(box, { client_name: 'Claude', redirect_uris: [CLAUDE] }).client_id, p = pkce();
  const r = await oauth.ask(box, request(id, CLAUDE, p), WHERE);
  assert.ok(r.ask && r.back === undefined && r.client.name === 'Claude' && r.returns.host === 'claude.ai');
  const a = oauth.asked(box, r.ask, WHERE);
  assert.deepStrictEqual([a.client.name, a.back.host, a.back.loop, a.scopes], ['Claude', 'claude.ai', false, ['read', 'write']]);
  assert.strictEqual(oauth.asked(box, r.ask, 'https://other.example'), null, 'a request made on one site is not answered on another');
  assert.strictEqual(oauth.asked(other, r.ask, WHERE), null);
  // the member says no
  const no = new URL(oauth.answer(box, r.ask, WHERE, 7, ''));
  assert.deepStrictEqual([no.origin + no.pathname, no.searchParams.get('error'), no.searchParams.get('state'), no.searchParams.get('iss'), no.searchParams.get('code')], [CLAUDE, 'access_denied', 'st-1', WHERE, null]);
  // the member says yes, to reading alone
  const yes = new URL(oauth.answer(box, r.ask, WHERE, 7, 'read')), code = yes.searchParams.get('code');
  assert.deepStrictEqual([yes.origin + yes.pathname, yes.searchParams.get('state'), yes.searchParams.get('iss')], [CLAUDE, 'st-1', WHERE]);
  const form = more => params({ grant_type: 'authorization_code', code, client_id: id, redirect_uri: CLAUDE, code_verifier: p.verifier, resource: WHERE + '/mcp', ...more });
  await refused(() => oauth.redeem(box, form({ code_verifier: pkce().verifier }), WHERE), 'invalid_grant');
  await refused(() => oauth.redeem(box, form({ code_verifier: '' }), WHERE), 'invalid_grant');
  await refused(() => oauth.redeem(box, form({ client_id: oauth.register(box, { client_name: 'Other', redirect_uris: [CLAUDE] }).client_id }), WHERE), 'invalid_client');
  await refused(() => oauth.redeem(box, form({ redirect_uri: CLAUDE + '2' }), WHERE), 'invalid_grant');
  await refused(() => oauth.redeem(box, form({ resource: 'https://elsewhere.example/mcp' }), WHERE), 'invalid_target');
  await refused(() => oauth.redeem(box, form({ grant_type: 'refresh_token' }), WHERE), 'unsupported_grant_type');
  await refused(() => oauth.redeem(box, form(), 'https://other.example'), 'invalid_grant');
  await refused(() => oauth.redeem(other, form(), WHERE), 'invalid_grant');
  const got = oauth.redeem(box, form(), WHERE);
  assert.deepStrictEqual([got.member, got.scope, got.may, got.name, got.back, got.resource], [7, 'read', 'read', 'Claude', CLAUDE, WHERE + '/mcp']);
  got.mark('991');
  const again = await refused(() => oauth.redeem(box, form(), WHERE), 'invalid_grant');
  assert.strictEqual(again.undo, '991', 'a code sent twice says what was made from it, so that it can be ended');
  // reading and writing, and without the parts an agent may leave out
  const p2 = pkce(), r2 = await oauth.ask(box, request(id, CLAUDE, p2, { resource: '', scope: '', state: '' }), WHERE), u2 = new URL(oauth.answer(box, r2.ask, WHERE, 9, 'write'));
  assert.strictEqual(u2.searchParams.get('state'), null);
  const g2 = oauth.redeem(box, params({ grant_type: 'authorization_code', code: u2.searchParams.get('code'), client_id: id, code_verifier: p2.verifier }), WHERE);
  assert.deepStrictEqual([g2.member, g2.scope, g2.may], [9, 'read write', 'write']);
  // an agent that names itself in an assertion, with no client_id beside it
  const p4 = pkce(), r4 = await oauth.ask(box, request(id, CLAUDE, p4), WHERE), jwt = sub => 'e30.' + Buffer.from(JSON.stringify({ sub, iss: sub })).toString('base64url') + '.sig';
  const code4 = () => new URL(oauth.answer(box, r4.ask, WHERE, 9, 'read')).searchParams.get('code');
  await refused(() => oauth.redeem(box, params({ grant_type: 'authorization_code', code: code4(), code_verifier: p4.verifier, client_assertion: jwt('mc_someone_else') }), WHERE), 'invalid_client');
  assert.strictEqual(oauth.redeem(box, params({ grant_type: 'authorization_code', code: code4(), code_verifier: p4.verifier, client_assertion: jwt(id) }), WHERE).member, 9);
  // an agent that asked to read is not given more, whatever the answer says
  const p3 = pkce(), r3 = await oauth.ask(box, request(id, CLAUDE, p3, { scope: 'read offline_access' }), WHERE);
  assert.deepStrictEqual(oauth.asked(box, r3.ask, WHERE).scopes, ['read']);
  const g3 = oauth.redeem(box, params({ grant_type: 'authorization_code', code: new URL(oauth.answer(box, r3.ask, WHERE, 9, 'write')).searchParams.get('code'), client_id: id, code_verifier: p3.verifier }), WHERE);
  assert.strictEqual(g3.scope, 'read');
});

test('a request that is wrong: said to the person when the agent cannot be trusted with an answer, sent back to the agent otherwise', async () => {
  const id = oauth.register(box, { client_name: 'Claude', redirect_uris: [CLAUDE] }).client_id, p = pkce();
  await refused(() => oauth.ask(box, request('', CLAUDE, p), WHERE), 'invalid_request');
  await refused(() => oauth.ask(box, request('mc_' + 'A'.repeat(60), CLAUDE, p), WHERE), 'invalid_client');
  await refused(() => oauth.ask(box, request(id, 'https://evil.example/cb', p), WHERE), 'invalid_request');
  await refused(() => oauth.ask(box, request(id, '', p), WHERE), 'invalid_request');
  const back = async (more, error) => { const r = await oauth.ask(box, request(id, CLAUDE, p, more), WHERE); assert.ok(r.back && !r.ask, JSON.stringify(more)); const u = new URL(r.back);
    assert.deepStrictEqual([u.origin + u.pathname, u.searchParams.get('error'), u.searchParams.get('iss')], [CLAUDE, error, WHERE]); };
  await back({ response_type: 'token' }, 'unsupported_response_type');
  await back({ code_challenge_method: 'plain' }, 'invalid_request');
  await back({ code_challenge: 'short' }, 'invalid_request');
  await back({ resource: 'https://mench.com' }, 'invalid_target');
  await back({ resource: 'https://elsewhere.example/mcp' }, 'invalid_target');
  assert.ok((await oauth.ask(box, request(id, CLAUDE, p, { resource: 'https://MENCH.com/mcp/' }), WHERE)).ask, 'the same address written another way is the same resource');
  await refused(() => oauth.answer(box, 'x'.repeat(60), WHERE, 7, 'read'), 'invalid_request');
  const fresh = (await oauth.ask(box, request(id, CLAUDE, p), WHERE)).ask;
  await refused(() => oauth.answer(box, fresh, WHERE, 0, 'read'), 'invalid_request');
});

/* ---------- /mcp ---------- */
const named = k => ({ handle: k, name: 'Name of ' + k, cover: '', about: 'About ' + k, on: true, at: api.ENDPOINTS.findIndex(e => e.key === k) + 1 });
const INFO = { site: 'Mench', where: WHERE, me: { handle: 'Cora' }, agents: '/allaiagents', aiApps: ['Claude'] };
const ctx = (scope, admin = false, ran = []) => ({ ran, me: { id: 7, handle: 'Cora', scope, admin }, info: INFO, named,
  run: async (e, x) => { ran.push([e.key, x.method, x.params, x.query.toString(), x.body]); if (e.key === 'APIRemovePost' && !x.query.get('confirm')) throw new api.Fail(409, 'Removing #Tag removes 2 links', { confirm: 'Tag' }); return { did: e.key }; } });
const META = v => ({ 'io.modelcontextprotocol/protocolVersion': v, 'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': {} });
const modern = (method, p = {}, id = 1) => [{ jsonrpc: '2.0', id, method, params: { ...p, _meta: META('2026-07-28') } }, { 'mcp-protocol-version': '2026-07-28', 'mcp-method': method, ...(p.name ? { 'mcp-name': p.name } : {}) }];

test('the tools are the endpoints of the API, named by Mench, and only the ones the key may use', () => {
  const read = mcp.toolsFor(named, { scope: 'read' }), write = mcp.toolsFor(named, { scope: 'write' }), admin = mcp.toolsFor(named, { scope: 'admin', admin: true });
  assert.ok(read.length >= 10 && read.every(t => t.annotations.readOnlyHint), 'a key that reads is offered reading alone');
  assert.ok(write.length > read.length && write.some(t => t.name === 'publish_intent') && !write.some(t => t.name === 'create_entity'));
  assert.ok(admin.some(t => t.name === 'create_entity') && admin.some(t => t.name === 'unlink_entities'));
  assert.deepStrictEqual(admin.map(t => t.name).filter(n => /post|user|note\b/.test(n)), [], 'no tool is called by an older word');
  assert.strictEqual(new Set(admin.map(t => t.name)).size, admin.length, 'no two tools share a name');
  for (const t of admin) { assert.ok(/^[A-Za-z0-9_.-]{1,64}$/.test(t.name), t.name); assert.strictEqual(t.inputSchema.type, 'object'); assert.ok(t.description.startsWith('About API'), 'described by Mench: ' + t.description); assert.ok(t.title.startsWith('Name of API')); }
  assert.strictEqual(Object.keys(mcp.TOOLS).length, api.ENDPOINTS.length - 1, 'every endpoint but the index is a tool: a new endpoint needs a name here');
  const like = write.find(t => t.name === 'like_intent'), remove = write.find(t => t.name === 'remove_intent'), save = write.find(t => t.name === 'save_intent'), intent = write.find(t => t.name === 'publish_intent');
  assert.strictEqual(like.inputSchema.properties.on.type, 'boolean');
  assert.deepStrictEqual([remove.annotations.destructiveHint, intent.annotations.destructiveHint, intent.annotations.openWorldHint, save.annotations.openWorldHint], [true, false, true, false]);
  assert.deepStrictEqual(intent.inputSchema.required, ['text']);
});

test('the protocol of today: every request stands alone, and its headers must say what its body says', async () => {
  const c = ctx('write');
  const d = await mcp.handle(...modern('server/discover'), c);
  assert.strictEqual(d.status, 200);
  assert.deepStrictEqual([d.body.result.resultType, d.body.result.supportedVersions[0], Object.keys(d.body.result.capabilities), d.body.result._meta['io.modelcontextprotocol/serverInfo'].name], ['complete', '2026-07-28', ['tools'], 'mench']);
  assert.ok(/UseMenchFromAnotherApp/.test(d.body.result.instructions) && /Cora/.test(d.body.result.instructions));
  const l = await mcp.handle(...modern('tools/list'), c);
  assert.deepStrictEqual([l.body.result.resultType, l.body.result.cacheScope, typeof l.body.result.ttlMs, l.body.result.tools.some(t => t.name === 'publish_intent')], ['complete', 'private', 'number', true]);
  const r = await mcp.handle(...modern('tools/call', { name: 'read_intent', arguments: { hashtag: 'Tag' } }), c);
  assert.deepStrictEqual([r.status, r.body.result.isError, r.body.result.structuredContent, JSON.parse(r.body.result.content[0].text)], [200, false, { did: 'APIReadPost' }, { did: 'APIReadPost' }]);
  assert.deepStrictEqual(c.ran.pop(), ['APIReadPost', 'GET', { hashtag: 'Tag' }, '', {}]);
  const [msg, head] = modern('tools/call', { name: 'read_intent', arguments: { hashtag: 'Tag' } });
  const wrong = async (h, m = msg) => { const x = await mcp.handle(m, h, c); assert.deepStrictEqual([x.status, x.body.error.code], [400, -32020], JSON.stringify(h)); };
  await wrong({ ...head, 'mcp-name': 'search' }); await wrong({ ...head, 'mcp-name': undefined }); await wrong({ ...head, 'mcp-method': 'tools/list' }); await wrong({ ...head, 'mcp-protocol-version': '2025-11-25' }); await wrong({ 'mcp-method': 'tools/call', 'mcp-name': 'read_intent' });
  assert.strictEqual((await mcp.handle(msg, { ...head, 'mcp-name': '=?base64?' + Buffer.from('read_intent').toString('base64') + '?=' }, c)).status, 200, 'a name sent encoded is read');
  const old = await mcp.handle({ jsonrpc: '2.0', id: 4, method: 'tools/list', params: { _meta: META('2031-01-01') } }, { 'mcp-protocol-version': '2031-01-01', 'mcp-method': 'tools/list' }, c);
  assert.deepStrictEqual([old.status, old.body.error.code, old.body.error.data.requested, old.body.error.data.supported.includes('2026-07-28')], [400, -32022, '2031-01-01', true]);
  const bare = await mcp.handle({ jsonrpc: '2.0', id: 5, method: 'tools/list' }, { 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/list' }, c);
  assert.deepStrictEqual([bare.status, bare.body.error.code], [400, -32602], 'a request of today without its _meta is malformed');
  const none = await mcp.handle(...modern('resources/list'), c);
  assert.deepStrictEqual([none.status, none.body.error.code], [404, -32601]);
  assert.deepStrictEqual((await mcp.handle(...modern('tools/call', { name: 'nope' }), c)).body.error.code, -32602);
});

test('the earlier protocol: a handshake first, then the same tools', async () => {
  const c = ctx('write');
  const i = await mcp.handle({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'old', version: '1' } } }, {}, c);
  assert.deepStrictEqual([i.status, i.body.result.protocolVersion, i.body.result.serverInfo.name, Object.keys(i.body.result.capabilities)], [200, '2025-06-18', 'mench', ['tools']]);
  assert.strictEqual((await mcp.handle({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2024-11-05' } }, {}, c)).body.result.protocolVersion, '2025-11-25', 'a version this server does not speak is answered with the newest of its kind');
  assert.deepStrictEqual(await mcp.handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, { 'mcp-protocol-version': '2025-06-18' }, c), { status: 202 });
  const l = await mcp.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, { 'mcp-protocol-version': '2025-06-18' }, c);
  assert.ok(l.body.result.tools.length > 10 && l.body.result.resultType === undefined);
  assert.deepStrictEqual((await mcp.handle({ jsonrpc: '2.0', id: 2, method: 'ping' }, {}, c)).body.result, {});
  assert.deepStrictEqual((await mcp.handle({ jsonrpc: '2.0', id: 3, method: 'prompts/list' }, {}, c)).body.result, { prompts: [] });
  assert.deepStrictEqual([(await mcp.handle({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, { 'mcp-protocol-version': '2024-11-05' }, c)).status, (await mcp.handle([{ jsonrpc: '2.0', id: 3, method: 'ping' }], {}, c)).status,
    (await mcp.handle({ id: 3, method: 'ping' }, {}, c)).status, (await mcp.handle({ jsonrpc: '2.0', id: null, method: 'ping' }, {}, c)).status, (await mcp.handle({ jsonrpc: '2.0', id: 1.5, method: 'ping' }, {}, c)).status], [400, 400, 400, 400, 400]);
});

test('a call is the endpoint it names: what it takes is sorted into the request, and a refusal comes back as words', async () => {
  const c = ctx('write'), call = async (name, args, cx = c) => (await mcp.handle({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name, arguments: args } }, {}, cx)).body.result;
  await call('publish_intent', { text: 'A title\nIts words', hashtag: 'Tag' });
  assert.deepStrictEqual(c.ran.pop(), ['APIWritePost', 'POST', {}, '', { text: 'A title\nIts words', hashtag: 'Tag' }]);
  await call('read_entity_list', { handle: 'Cora', list: 'Followers', next: '44' });
  assert.deepStrictEqual(c.ran.pop(), ['APIUserList', 'GET', { handle: 'Cora', list: 'Followers' }, 'next=44', {}]);
  await call('like_intent', { hashtag: 'Tag' }); assert.strictEqual(c.ran.pop()[1], 'PUT');
  await call('like_intent', { hashtag: 'Tag', on: false }); assert.strictEqual(c.ran.pop()[1], 'DELETE');
  const ask = await call('remove_intent', { hashtag: 'Tag' });
  assert.deepStrictEqual([ask.isError, ask.structuredContent], [true, { error: 'Removing #Tag removes 2 links', confirm: 'Tag' }], 'taking something back is asked twice, here as on the site');
  assert.strictEqual((await call('remove_intent', { hashtag: 'Tag', confirm: 'Tag' })).isError, false);
  const missing = await call('publish_intent', {});
  assert.ok(missing.isError && /"text" is needed/.test(missing.content[0].text));
  assert.ok((await call('search', { q: { a: 1 } })).isError);
  const before = c.ran.length, r = ctx('read'), no = await call('publish_intent', { text: 'x' }, r);
  assert.ok(no.isError && /may read and nothing else/.test(no.content[0].text) && /insufficient_scope/.test(no._meta['mcp/www_authenticate'][0]) && r.ran.length === 0 && c.ran.length === before, 'a key that reads writes nothing');
  assert.ok((await call('create_entity', { name: 'x' }, ctx('write'))).isError, 'a connection is never an administrator');
});

waiting.then(() => { if (!process.exitCode) console.log(passed + ' tests passed'); });
