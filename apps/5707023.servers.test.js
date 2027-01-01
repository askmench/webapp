// The apps with a server of their own (apps/5707023.servers.js): how somebody gets in at each, asked of the server itself, and what is kept of it. The network, Mench and
// the clock are stood in for. Run: node apps/5707023.servers.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const { fits, writes } = require('../tools/standin');
const { INCLUDE, REMOVAL } = require('../ids'), HOUR = 3600000, T0 = Math.floor(Date.parse('2026-12-28T10:00:00Z') / HOUR) * HOUR, HOME = 2738, OWNER = 1, LIST = 900, CONNS = 901;
const born = require('../born'); born.idOf = async (q, h) => (h === born.OWNER ? OWNER : h === 'PMSConnections' ? CONNS : 0);      // (before it is read by what is tested here)
const mcp = require('./5707023'), servers = require('./5707023.servers'); require('./5699954'); require('../skills').stub();
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n' + (e && e.stack)); process.exitCode = 1; } };

// a network of servers: { host: what it answers }. `shut` answers nothing, `page` is no MCP server, `open` asks for nothing, the others ask for a sign-in
function network(hosts) {
  const asked = [], call = async (url, o = {}) => {
    const u = new URL(url), kind = hosts[u.host.replace(/^auth\./, '')], at = u.pathname; asked.push((o.method || 'GET') + ' ' + u.host + at);
    if (!kind || kind === 'shut') return { status: 0, data: null, headers: {} };
    if (kind === 'page') return { status: 404, data: null, headers: {} };
    if (/oauth-protected-resource/.test(at)) return kind === 'token' ? { status: 404, data: null, headers: {} } : { status: 200, data: { resource: 'https://' + u.host + '/mcp', authorization_servers: ['https://auth.' + u.host] }, headers: {} };
    if (/oauth-authorization-server/.test(at)) return kind === 'token' ? { status: 404, data: null, headers: {} } : { status: 200, headers: {}, data: { issuer: 'https://' + u.host, authorization_endpoint: 'https://' + u.host + '/in', token_endpoint: 'https://' + u.host + '/token', code_challenge_methods_supported: ['S256'],
      ...(kind === 'registers' ? { registration_endpoint: 'https://' + u.host + '/register' } : kind === 'reads' ? { client_id_metadata_document_supported: true } : {}) } };
    if (o.method !== 'POST') return { status: 404, data: null, headers: {} };
    if (kind !== 'open') return { status: 401, data: null, headers: { 'www-authenticate': 'Bearer' } };
    const m = o.body, say = result => ({ status: 200, data: { jsonrpc: '2.0', id: m.id, result }, headers: { 'content-type': 'application/json' } });
    return m.method === 'initialize' ? say({ protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'Books', version: '1' } }) : m.method === 'tools/list' ? say({ tools: [{ name: 'look', inputSchema: { type: 'object', properties: {} } }] }) : { status: 400, data: { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'no' } }, headers: { 'content-type': 'application/json' } };
  };
  return { call, asked };
}
const adapterOf = net => mcp({ call: net.call, gap: 0, sleep: async () => {} });

// a Mench that holds the list, with the links given: [app, address, way, who wrote it]
function stand(hosts, rows, { connected = [] } = {}) {
  const w = { t: T0, links: [], said: [], moved: 0, ids: 5000, waited: 0, net: network(hosts) };
  for (const [app, address, way = '', creator = HOME] of rows) w.links.push({ id: ++w.ids, entity_in: LIST, entity_out: app, type: INCLUDE, value: way ? servers.WAY.say(way, address) : address, creator });
  for (const app of connected) w.links.push({ id: ++w.ids, entity_in: app, entity_out: 7000 + app, type: INCLUDE, creator: 5 });
  const q = async (sql, args) => writes(sql, args, c => { const id = ++w.ids; if (c.replaces) w.links = w.links.filter(l => l.id !== c.replaces); if (c.type !== REMOVAL) w.links.push({ ...c, id, creator: c.by }); return id; }) || w.links.filter(fits(sql, args)).map(l => ({ ...l }));
  const asks = (adapter, more = {}) => servers({ q, adapter, write: f => f(q), home: () => HOME, listOf: async () => LIST, moved: () => { w.moved++; }, now: () => w.t, sleep: async ms => { w.waited += ms; }, log: m => w.said.push(m), ...more });
  const held = async () => Object.fromEntries([...await servers.read(q, LIST, HOME)].map(([app, x]) => [app, x.way]));
  return Object.assign(w, { held, asks, s: asks(adapterOf(w.net)) });
}
const at = host => 'https://' + host + '/mcp';

(async () => {
  await test('how somebody gets in is asked of the server: nothing is registered there, and nobody is signed in', async () => {
    const net = network({ 'a.dev': 'registers', 'b.dev': 'reads', 'c.dev': 'knows', 'd.dev': 'token', 'e.dev': 'open', 'f.dev': 'page', 'g.dev': 'shut' }), a = adapterOf(net), ways = [];
    for (const h of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) ways.push(await a.wayIn(at(h + '.dev')));
    assert.deepStrictEqual(ways, ['signin', 'signin', 'own', 'token', 'open', '', '']); assert.ok(!net.asked.some(x => /register|\/token|\/in$/.test(x)), net.asked.join(', '));
  });
  await test('an app is asked for what its server asks for and no more, at the address Mench says', async () => {
    const a = adapterOf(network({})), keys = way => a.served('Notes', at('a.dev'), way).asks.map(x => x.key + (x.set ? '=' + x.set : '') + (x.optional ? '?' : ''));
    assert.deepStrictEqual(['signin', 'open', 'own', 'token', ''].map(w => keys(w).join(' ')), ['address=https://a.dev/mcp', 'address=https://a.dev/mcp', 'address=https://a.dev/mcp clientId clientSecret?', 'address=https://a.dev/mcp token', 'address=https://a.dev/mcp token? clientId? clientSecret?']);
    assert.deepStrictEqual([['https://gmailmcp.googleapis.com/mcp/v1', 'own'], ['https://gmailmcp.googleapis.com/mcp/v1', ''], ['https://gmailmcp.googleapis.com/mcp/v1', 'token'], [at('a.dev'), 'own'], ['https://googleapis.com.a.dev/mcp', 'own']].map(([x, way]) => a.served('Mail', x, way).does), [['signin'], ['signin'], undefined, undefined, undefined], 'a server of Google\'s is signed in to through the application the site lends, and no other');
    const s = a.served('Notes', at('a.dev'), 'signin'); assert.deepStrictEqual([s.born, s.who, s.example, s.own], ['MCPServer', 'Notes', 'Notes', 'signin']); assert.strictEqual(s.actsFor, a.actsFor); assert.ok(/You sign in at Notes itself/.test(s.where), s.where);
    const b = adapterOf(network({ 'd.dev': 'token' })).served('Notes', at('d.dev'), 'token'), way = b.open({ lane: 'n', token: (await b.issue({ address: at('d.dev'), token: 'wrong' })).token }); assert.strictEqual(way.address(), at('d.dev'));
    await assert.rejects(b.account(way), e => e.message === 'Notes did not accept this access token' && e.kind === 'pair', 'what goes wrong is said of the app by its name');
  });
  await test('a new one is asked at once, the others once a week, and one that did not answer once a day', async () => {
    const w = stand({ 'a.dev': 'registers', 'b.dev': 'open', 'c.dev': 'knows', 'g.dev': 'shut' }, [[11, at('a.dev')], [12, at('b.dev')], [13, at('c.dev')], [14, at('g.dev')]]);
    assert.ok(/^4 apps were asked .* 1 now let any member sign in, 1 ask for nothing, 1 want an application made there first, 0 a token, and 1 do not answer$/.test(await w.s.look()), w.said.join()); assert.deepStrictEqual(await w.held(), { 11: 'signin', 12: 'open', 13: 'own', 14: 'shut' }); assert.strictEqual(w.links.filter(l => l.creator === HOME).length, 4, 'each stands once'); assert.strictEqual(w.moved, 4);
    let days = {}; for (let h = 1; h <= 168; h++) { w.t = T0 + h * HOUR; w.net.asked.length = 0; assert.strictEqual(await w.s.look(), '', 'and what is as it was is not written again'); for (const x of new Set(w.net.asked.map(y => y.split(' ')[1].split('/')[0]))) days[x] = (days[x] || 0) + 1; }
    assert.deepStrictEqual([days['a.dev'], days['b.dev'], days['c.dev'], days['g.dev']], [1, 1, 1, 7]);
  });
  await test('one that answers again is offered again, and one somebody is connected to is never taken for gone', async () => {
    const hosts = { 'a.dev': 'registers', 'g.dev': 'shut', 'h.dev': 'open' }, w = stand(hosts, [[11, at('a.dev'), 'signin'], [14, at('g.dev'), 'shut'], [15, at('h.dev'), 'open']], { connected: [11] });
    w.links.push({ id: 1, entity_in: CONNS, entity_out: 7011, type: INCLUDE, creator: 5 }); hosts['g.dev'] = 'reads'; hosts['a.dev'] = 'shut';
    await w.asks(adapterOf(network(hosts))).look({ all: true }); assert.deepStrictEqual(await w.held(), { 11: 'signin', 14: 'signin', 15: 'open' });
  });
  await test('where nobody answers at all, nothing is written: it is this side that hears nothing', async () => {
    const w = stand({}, [[11, at('a.dev'), 'signin'], [12, at('b.dev')], [13, at('c.dev'), 'open']]); assert.strictEqual(await w.s.look({ all: true }), ''); assert.deepStrictEqual(await w.held(), { 11: 'signin', 12: '', 13: 'open' }); assert.strictEqual(w.moved, 0);
  });
  await test('an address anybody else wrote counts for nothing, and one of whoever made this Mench does', async () => {
    const w = stand({ 'a.dev': 'registers', 'bad.dev': 'registers' }, [[11, at('bad.dev'), 'signin', 77], [12, at('a.dev'), 'signin', OWNER], [13, '', 'signin']]); assert.deepStrictEqual(await w.held(), { 12: 'signin' });
  });
  await test('what a member finds is written at once, for whoever comes next; and a turn stops when its time is up', async () => {
    const w = stand({ 'a.dev': 'registers' }, [[11, at('a.dev'), 'signin'], [12, at('b.dev')]]); await w.s.heard(11, 'own'); await w.s.heard(12, 'own'); await w.s.heard(99, 'own'); assert.deepStrictEqual(await w.held(), { 11: 'own', 12: '' });
    const many = stand(Object.fromEntries(Array.from({ length: 30 }, (x, i) => ['s' + i + '.dev', 'registers'])), Array.from({ length: 30 }, (x, i) => [100 + i, at('s' + i + '.dev')]));
    const slow = many.asks({ wayIn: async () => { many.t += 100000; return 'signin'; } }, { atOnce: 1 });
    await slow.look(); assert.strictEqual(Object.values(await many.held()).filter(Boolean).length, 5, 'the rest waits for the next turn'); await slow.look(); assert.strictEqual(Object.values(await many.held()).filter(Boolean).length, 10);
  });
  if (!process.exitCode) console.log('the servers of apps: ' + passed + ' tests passed');
})();
