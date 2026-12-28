// Signing in at an MCP server (apps/5707023.signin.js): where one is sent, who may answer, and what is kept. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), crypto = require('crypto');
const S = require('./5707023.signin'), M = require('./5707023'), { PmsError } = require('./43017');
let n = 0; const tests = [], test = (name, fn) => tests.push(async () => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); } });
const fails = async (work, like, kind) => { try { await work(); } catch (e) { assert.ok(e instanceof PmsError, String(e && e.stack)); assert.ok(like.test(e.message), e.message); if (kind) assert.strictEqual(e.kind, kind); return e; } assert.fail('it was not refused'); };

// A world of servers: the MCP server at mcp.notes.dev/mcp, and who signs people in for it at auth.notes.dev/team
const T0 = 1798400000000, ABOUT = { resource: 'https://mcp.notes.dev/mcp', authorization_servers: ['https://auth.notes.dev/team'], scopes_supported: ['read', 'write'] };
const META = { issuer: 'https://auth.notes.dev/team', authorization_endpoint: 'https://auth.notes.dev/team/authorize?from=mcp', token_endpoint: 'https://auth.notes.dev/team/token', registration_endpoint: 'https://auth.notes.dev/team/register', code_challenge_methods_supported: ['S256'], authorization_response_iss_parameter_supported: true };
const CLIENT = { id: 'https://mench.com/api/pms/client.json', about: { client_name: 'MENCH', redirect_uris: ['https://mench.com/api/pms/oauth'], token_endpoint_auth_method: 'none', application_type: 'web' } }, BACK = 'https://mench.com/api/pms/oauth';
function world(pages = {}, { token = { access_token: 'at-1', token_type: 'Bearer', expires_in: 3600, refresh_token: 'rt-1' }, status = 200, client = { client_id: 'given-7' } } = {}) {
  const asked = [], all = { 'https://mcp.notes.dev/.well-known/oauth-protected-resource/mcp': ABOUT, 'https://auth.notes.dev/.well-known/openid-configuration/team': META, ...pages };
  const ask = async (url, o = {}) => { asked.push({ url, ...o }); if (o.method === 'POST') return /register/.test(url) ? { status: 201, data: client, headers: {} } : { status, data: token, headers: {} }; return all[url] ? { status: 200, data: all[url], headers: {} } : { status: 404, data: null, headers: {} }; };
  return { asked, D: S({ ask, now: () => T0 }), gets: () => asked.filter(a => a.method !== 'POST').map(a => a.url) };
}
const begin = (w, more = {}) => w.D.begin('https://mcp.notes.dev/mcp', { redirect: BACK, client: CLIENT, ...more });

test('what a server says when it refuses is read by its names, however it is written', () => {
  assert.deepStrictEqual(S.challengeOf('Bearer resource_metadata="https://a.dev/x?y=1", scope="files:read files:write", error="invalid_token"'), { resource_metadata: 'https://a.dev/x?y=1', scope: 'files:read files:write', error: 'invalid_token' });
  assert.deepStrictEqual(S.challengeOf('Bearer realm=notes , Scope = "a \\"b\\""'), { realm: 'notes', scope: 'a "b"' }); assert.deepStrictEqual(S.challengeOf(undefined), {});
});
test('where it says so is looked for in the order of the protocol, with the path and without', async () => {
  assert.deepStrictEqual(S.resourceDocs('https://a.dev/public/mcp/'), ['https://a.dev/.well-known/oauth-protected-resource/public/mcp', 'https://a.dev/.well-known/oauth-protected-resource']); assert.deepStrictEqual(S.resourceDocs('https://a.dev'), ['https://a.dev/.well-known/oauth-protected-resource']);
  assert.deepStrictEqual(S.serverDocs('https://b.dev/t1'), ['https://b.dev/.well-known/oauth-authorization-server/t1', 'https://b.dev/.well-known/openid-configuration/t1', 'https://b.dev/t1/.well-known/openid-configuration']); assert.deepStrictEqual(S.serverDocs('https://b.dev/'), ['https://b.dev/.well-known/oauth-authorization-server', 'https://b.dev/.well-known/openid-configuration']);
  const w = world(); await begin(w); assert.deepStrictEqual(w.gets(), ['https://mcp.notes.dev/.well-known/oauth-protected-resource/mcp', 'https://auth.notes.dev/.well-known/oauth-authorization-server/team', 'https://auth.notes.dev/.well-known/openid-configuration/team']);
  const named = world({ 'https://mcp.notes.dev/its/own': ABOUT }); await begin(named, { door: 'Bearer resource_metadata="https://mcp.notes.dev/its/own"' }); assert.strictEqual(named.gets()[0], 'https://mcp.notes.dev/its/own', 'the address it gave, and no other');
});
test('the member is sent there with who asks, for which server, for what, and a challenge; and what is held back is what only this site knows', async () => {
  const w = world(), b = await begin(w), u = new URL(b.url('st-1')), p = Object.fromEntries(u.searchParams);
  assert.strictEqual(u.origin + u.pathname, 'https://auth.notes.dev/team/authorize'); assert.deepStrictEqual({ ...p, code_challenge: '' }, { from: 'mcp', response_type: 'code', client_id: 'given-7', redirect_uri: BACK, code_challenge: '', code_challenge_method: 'S256', resource: 'https://mcp.notes.dev/mcp', scope: 'read write', state: 'st-1' });
  assert.strictEqual(p.code_challenge, crypto.createHash('sha256').update(b.waits.verifier).digest('base64url')); assert.ok(b.waits.verifier.length >= 43 && !b.url('x').includes(b.waits.verifier));
  const sent = w.asked.find(a => a.method === 'POST'); assert.deepStrictEqual([sent.url, sent.body], ['https://auth.notes.dev/team/register', { ...CLIENT.about, scope: 'read write' }]);
  const more = await begin(world({ 'https://auth.notes.dev/.well-known/openid-configuration/team': { ...META, scopes_supported: ['read', 'offline_access'] } }), { door: 'Bearer scope="files:read"' }), q = new URL(more.url('s')).searchParams;
  assert.deepStrictEqual([q.get('scope'), q.get('prompt')], ['files:read offline_access', 'consent'], 'what the refusal asks for goes before what it lists, with leave to renew where that is offered');
});
test('who is asking: the application a member typed, then this site\'s own document, then one that is given; and none where none is taken', async () => {
  const docs = { ...META, client_id_metadata_document_supported: true }, at = 'https://auth.notes.dev/.well-known/openid-configuration/team', id = async (w, more) => new URL((await begin(w, more)).url('s')).searchParams.get('client_id');
  const w = world({ [at]: docs }); assert.strictEqual(await id(w), CLIENT.id); assert.ok(!w.asked.some(a => a.method === 'POST'), 'nothing is registered where a document will do');
  assert.strictEqual(await id(world({ [at]: docs }), { typed: { id: 'mine', secret: 's' } }), 'mine'); assert.strictEqual(await id(world({ [at]: docs }), { client: { ...CLIENT, id: 'http://127.0.0.1:3988/api/pms/client.json' } }), 'given-7');
  const first = await begin(world()), again = world(); assert.strictEqual(new URL((await begin(again, { had: first.waits })).url('s')).searchParams.get('client_id'), 'given-7'); assert.ok(!again.asked.some(a => a.method === 'POST'), 'the one given before is used again');
  const other = world({ 'https://mcp.notes.dev/.well-known/oauth-protected-resource/mcp': { ...ABOUT, authorization_servers: ['https://else.notes.dev'] }, 'https://else.notes.dev/.well-known/oauth-authorization-server': { ...META, issuer: 'https://else.notes.dev' } }, { client: { client_id: 'given-8' } });
  assert.strictEqual(await id(other, { had: first.waits }), 'given-8', 'and never at another than the one that gave it');
  const { registration_endpoint, ...shut } = META; await fails(() => begin(world({ [at]: shut })), /client ID here/, 'pair'); assert.ok(registration_endpoint);
});
test('nobody is sent to one that is not who it was asked as, takes no challenge, or is no public address', async () => {
  const at = 'https://auth.notes.dev/.well-known/openid-configuration/team';
  await fails(() => begin(world({ [at]: { ...META, issuer: 'https://honest.dev' } })), /does not say where/, 'pair'); await fails(() => begin(world({ [at]: { ...META, code_challenge_methods_supported: undefined } })), /PKCE/);
  await fails(() => begin(world({ 'https://mcp.notes.dev/.well-known/oauth-protected-resource/mcp': { ...ABOUT, resource: 'https://other.dev/mcp' } })), /another server/);
  const inside = world({ 'https://mcp.notes.dev/.well-known/oauth-protected-resource/mcp': { ...ABOUT, authorization_servers: ['http://auth.notes.dev', 'https://10.0.0.8', 'https://localhost'] } }); await fails(() => begin(inside), /does not say where/); assert.ok(inside.gets().every(a => a.startsWith('https://mcp.notes.dev/')), 'and no such address is asked');
  assert.ok(S.covers('https://mcp.notes.dev', 'https://mcp.notes.dev/mcp') && S.covers('https://mcp.notes.dev/mcp', 'https://mcp.notes.dev/mcp/') && !S.covers('https://mcp.notes.dev/mc', 'https://mcp.notes.dev/mcp') && !S.covers('', 'https://mcp.notes.dev/mcp'));
  const old = world({ 'https://old.notes.dev/.well-known/oauth-authorization-server': { ...META, issuer: 'https://old.notes.dev' } }); assert.strictEqual((await old.D.begin('https://old.notes.dev/mcp', { redirect: BACK, client: CLIENT })).waits.issuer, 'https://old.notes.dev', 'one from before the protocol said where signs people in itself');
});
test('a code is taken only from whom the member was sent to, and exchanged with what was held back', async () => {
  const w = world(), { waits } = await begin(w); w.asked.length = 0;
  await fails(() => w.D.exchange(waits, { code: 'c', iss: 'https://attacker.dev', redirect: BACK }), /did not come from/); await fails(() => w.D.exchange(waits, { code: 'c', redirect: BACK }), /did not come from/); await fails(() => w.D.exchange(null, { code: 'c', redirect: BACK }), /begun again/); assert.strictEqual(w.asked.length, 0, 'the code went nowhere');
  const got = await w.D.exchange(waits, { code: 'c-9', iss: META.issuer, redirect: BACK });
  assert.deepStrictEqual([w.asked[0].url, w.asked[0].form], [META.token_endpoint, { grant_type: 'authorization_code', code: 'c-9', redirect_uri: BACK, code_verifier: waits.verifier, resource: 'https://mcp.notes.dev/mcp', client_id: 'given-7' }]);
  assert.deepStrictEqual([got.token, got.refresh, got.until], ['at-1', 'rt-1', T0 + 3480000]); assert.ok(!JSON.stringify(got.keep).includes(waits.verifier) && got.keep.of === waits.of, 'what only the way there needed is not kept');
  assert.strictEqual((await w.D.exchange({ ...waits, says: false }, { code: 'c', redirect: BACK })).token, 'at-1', 'one that never says who it is may leave it out');
  w.asked.length = 0; await w.D.renew(got.keep, 'rt-1'); assert.deepStrictEqual(w.asked[0].form, { grant_type: 'refresh_token', refresh_token: 'rt-1', resource: 'https://mcp.notes.dev/mcp', client_id: 'given-7' });
  await fails(() => w.D.renew(got.keep, ''), /sign in again/, 'pair'); await fails(() => world({}, { status: 400, token: { error: 'invalid_grant' } }).D.renew(got.keep, 'rt-1'), /sign in again/, 'pair'); await fails(() => world({}, { status: 500, token: null }).D.renew(got.keep, 'rt-1'), /gave no token: 500/);
});
test('an application with a secret says it as it is asked to', async () => {
  const at = 'https://auth.notes.dev/.well-known/openid-configuration/team', sent = async (meta, typed) => { const w = world({ [at]: { ...META, ...meta } }), { waits } = await begin(w, { typed }); w.asked.length = 0; await w.D.exchange(waits, { code: 'c', iss: META.issuer, redirect: BACK }); return w.asked[0]; };
  const basic = await sent({}, { id: 'a:b', secret: 's/1' }); assert.strictEqual(basic.headers.authorization, 'Basic ' + Buffer.from('a%3Ab:s%2F1').toString('base64')); assert.ok(!('client_secret' in basic.form));
  const post = await sent({ token_endpoint_auth_methods_supported: ['client_secret_post'] }, { id: 'a', secret: 's' }); assert.deepStrictEqual([post.form.client_secret, post.headers.authorization], ['s', undefined]);
});
test('the connector: a server that says no without a token is one to sign in to; a token that ran out is renewed once, and the connection stays the same one', async () => {
  let good = 'at-2'; const seen = []; const call = async (url, o) => { seen.push(o.headers.authorization || ''); if (o.headers.authorization !== 'Bearer ' + good) return { status: 401, data: null, headers: { 'www-authenticate': 'Bearer scope="a"' } };
    const m = o.body, done = result => ({ status: 200, data: { jsonrpc: '2.0', id: m.id, result: { resultType: 'complete', ...result } }, headers: {} }); return m.method === 'server/discover' ? done({ supportedVersions: ['2026-07-28'], capabilities: { tools: {} } }) : done({ tools: [] }); };
  const a = M({ call, gap: 0, sleep: async () => {} }), at = (t, k) => JSON.stringify({ a: 'https://mcp.notes.dev/mcp', t, ...(k ? { k } : {}) });
  assert.strictEqual((await fails(() => a.open({ lane: 'x', token: at('') }).tools(), /asks for a sign-in/, 'pair')).door, 'Bearer scope="a"'); assert.strictEqual((await fails(() => a.open({ lane: 'x', token: at('typed') }).tools(), /did not accept/, 'pair')).door, undefined, 'one that was typed is only wrong');
  let renewed = 0; const c = a.open({ lane: 'x', token: at('at-1', 'word'), renew: async () => { renewed++; return at('at-2', 'word'); } }); assert.deepStrictEqual(await c.tools(), []); assert.strictEqual(renewed, 1); assert.strictEqual(c.ring, a.open({ lane: 'y', token: at('at-9', 'word') }).ring);
  good = 'gone'; const d = a.open({ lane: 'x', token: at('at-2', 'other'), renew: async () => { throw new Error('No longer taken. Sign in again'); } }); await fails(() => d.tools(), /Sign in again/, 'pair');
  assert.ok(a.signin.some && a.signin.lasts && a.looksRight({ address: 'https://mcp.notes.dev/mcp', clientSecret: 'x' }));
});
(async () => { for (const t of tests) await t(); if (!process.exitCode) console.log('signing in at an MCP server: ' + n + ' tests passed'); })();
