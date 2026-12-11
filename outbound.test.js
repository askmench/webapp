// outbound.js: an address somebody typed is asked only when it is a public one, at exactly the address that was checked
'use strict';
const assert = require('assert');
const { endpoint, call } = require('./outbound');
let passed = 0; const waits = [];
const test = (name, fn) => waits.push((async () => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } })());

test('an address is https, a public host name, the usual port, and nothing else', () => {
  assert.strictEqual(endpoint('https://api.mistral.ai/v1/'), 'https://api.mistral.ai/v1');
  assert.strictEqual(endpoint(' https://API.Groq.com/openai/v1 '), 'https://api.groq.com/openai/v1');
  assert.strictEqual(endpoint('https://llm.acme.io:8443/v1'), 'https://llm.acme.io:8443/v1');
  for (const no of ['http://api.mistral.ai/v1', 'https://127.0.0.1/v1', 'https://[::1]/v1', 'https://localhost/v1', 'https://intranet/v1', 'https://db.internal/v1', 'https://printer.local/v1', 'https://10.0.0.5/v1',
    'https://user:pass@api.mistral.ai/v1', 'https://api.mistral.ai/v1?key=1', 'https://api.mistral.ai/v1#x', 'https://api.mistral.ai:22/v1', 'https://api.mistral.ai/../admin', 'ftp://api.mistral.ai/v1', 'api.mistral.ai/v1',
    'https://api.mistral.ai/v1 x', 'https://169.254.169.254/latest', 'https://metadata.google.internal/x', 'https://a', '', null, 'https://' + 'a'.repeat(300) + '.com'])
    assert.strictEqual(endpoint(no), null, String(no));
});
test('a name with any inside address is refused, and nothing is sent', async () => {
  let sent = 0; const send = async () => { sent++; return { status: 200, data: { ok: true } }; };
  for (const inside of ['10.0.0.5', '127.0.0.1', '169.254.169.254', '192.168.1.1', '172.20.0.1', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '0.0.0.0']) {
    const r = await call('https://llm.acme.io/v1/models', {}, { lookup: async () => [{ address: '93.184.216.34', family: 4 }, { address: inside, family: inside.includes(':') ? 6 : 4 }], send });
    assert.deepStrictEqual([r.status, r.refused], [0, 'private'], inside);
  }
  assert.strictEqual(sent, 0);
  const r = await call('https://127.0.0.1/v1/models', {}, { lookup: async () => [{ address: '93.184.216.34', family: 4 }], send });
  assert.deepStrictEqual([r.status, r.refused, sent], [0, 'address', 0]);
});
test('the request goes to the address that was checked, under the name asked for', async () => {
  const seen = [];
  const send = async (u, address, family, o) => { seen.push({ host: u.hostname, path: u.pathname + u.search, address, family, method: o.method, body: o.body }); return { status: 200, data: { data: [] } }; };
  const r = await call('https://llm.acme.io/v1/models?limit=5', { headers: { authorization: 'Bearer x' } }, { lookup: async () => [{ address: '2606:2800:220:1::1', family: 6 }, { address: '93.184.216.34', family: 4 }], send });
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(seen, [{ host: 'llm.acme.io', path: '/v1/models?limit=5', address: '93.184.216.34', family: 4, method: 'GET', body: undefined }]);      // the older kind of address first
});
test('a question that only reads tries a second address; one that writes is sent once', async () => {
  let n = 0; const dead = async () => { n++; return { status: 0, data: null }; }, lookup = async () => [{ address: '93.184.216.34', family: 4 }, { address: '93.184.216.35', family: 4 }, { address: '93.184.216.36', family: 4 }];
  await call('https://llm.acme.io/v1/models', {}, { lookup, send: dead }); assert.strictEqual(n, 2);
  n = 0; await call('https://llm.acme.io/v1/chat/completions', { method: 'POST', body: { model: 'm' } }, { lookup, send: dead }); assert.strictEqual(n, 1);
  n = 0; await call('https://llm.acme.io/v1/models', {}, { lookup, send: async () => { n++; return { status: 0, data: null, late: true }; } }); assert.strictEqual(n, 1, 'one that took too long is not asked again');
});
test('a name that cannot be looked up answers nothing', async () => {
  const r = await call('https://nowhere.acme.io/v1/models', {}, { lookup: async () => { throw new Error('ENOTFOUND'); } });
  assert.strictEqual(r.status, 0);
});
Promise.all(waits).then(() => { if (!process.exitCode) console.log('outbound: ' + passed + ' tests passed'); });
