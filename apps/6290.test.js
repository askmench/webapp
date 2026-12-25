// Tests for apps/6290.js. Run: node apps/6290.test.js
'use strict';
const assert = require('assert');
const paypal = require('./6290');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const ID = 'A'.repeat(40) + 'b-_' + '9'.repeat(37), SECRET = 'E'.repeat(40) + 'z_-' + '7'.repeat(37);
// a stand-in for PayPal's two sides: which pairs each knows, and what its userinfo answers
function payPal({ live = [], sandbox = [], who = { status: 200, json: { user_id: 'https://www.paypal.com/webapps/auth/identity/user/abc', name: 'Superhost Management', payer_id: 'PAYER123', emails: [{ value: 'other@example.com' }, { value: 'pay@example.com', primary: true }] } }, lasts = 32400, tokens = ['T1', 'T2', 'T3'] } = {}) {
  const asked = []; let n = 0; const good = new Set();
  const fetch = async (url, opts) => {
    const side = url.startsWith('https://live.test') ? 'live' : 'sandbox', path = url.replace(/^https:\/\/[a-z.]+/, '');
    asked.push({ side, path, method: opts.method, auth: opts.headers.authorization, body: opts.body });
    const answer = (status, json) => ({ status, text: async () => JSON.stringify(json) });
    if (path === '/v1/oauth2/token') {
      const pair = Buffer.from(String(opts.headers.authorization).replace(/^Basic /, ''), 'base64').toString();
      if (!(side === 'live' ? live : sandbox).includes(pair)) return answer(401, { error: 'invalid_client' });
      const t = tokens[n++ % tokens.length]; good.add(side + ':' + t);
      return answer(200, { access_token: t, token_type: 'Bearer', app_id: 'APP-80W284485P519543T', expires_in: lasts });
    }
    if (!good.has(side + ':' + String(opts.headers.authorization).replace(/^Bearer /, ''))) return answer(401, { error: 'invalid_token' });
    return answer(who.status, who.json || {});
  };
  return { fetch, asked, forget: () => good.clear() };
}
const make = pp => paypal({ fetch: pp.fetch, base: 'https://live.test', sandbox: 'https://sandbox.test', sleep: async () => {}, now: () => 1000000 });

(async () => {
  await test('what is typed is looked at before PayPal is asked', async () => {
    const a = make(payPal());
    assert.strictEqual(a.looksRight({ id: ID, secret: SECRET }), '');
    assert.ok(/Client ID/.test(a.looksRight({ id: 'short', secret: SECRET })));
    assert.ok(/Secret/.test(a.looksRight({ id: ID, secret: 'has spaces in it and is long enough otherwise' })));
    assert.deepStrictEqual(a.asks.map(x => [x.born, !!x.secret]), [['ClientID', false], ['ClientSecret', true]]);
    assert.strictEqual(a.born, 'Paypal');
  });
  await test('a live pair is exchanged for a token, kept a little less long than PayPal says, and the account is read', async () => {
    const pp = payPal({ live: [ID + ':' + SECRET] }), a = make(pp);
    const got = await a.issue({ id: ID, secret: SECRET });
    assert.strictEqual(JSON.parse(got.token).m, 'live');
    assert.strictEqual(got.until, 1000000 + (32400 - 600) * 1000);
    assert.deepStrictEqual(pp.asked.map(x => x.side + ' ' + x.path), ['live /v1/oauth2/token']);
    assert.strictEqual(pp.asked[0].body, 'grant_type=client_credentials');
    const acct = await a.account(a.open({ token: got.token }));
    assert.deepStrictEqual([acct.id, acct.name, acct.email], ['live:PAYER123', 'Superhost Management', 'pay@example.com']);
    assert.deepStrictEqual(a.kinds[0].shape(acct.raw).fields, { AccountName: 'Superhost Management', AccountEmail: 'pay@example.com' });
  });
  await test('a sandbox pair connects too, and says that it moves no real money', async () => {
    const pp = payPal({ sandbox: [ID + ':' + SECRET] }), a = make(pp);
    const got = await a.issue({ id: ID, secret: SECRET });
    assert.deepStrictEqual(pp.asked.map(x => x.side), ['live', 'sandbox'], 'live is asked first');
    const acct = await a.account(a.open({ token: got.token }));
    assert.ok(acct.id.startsWith('sandbox:') && /sandbox: no real money/.test(acct.name));
    pp.asked.length = 0;
    await a.issue({ id: ID, secret: SECRET }, { t: got.token, u: 1 });
    assert.deepStrictEqual(pp.asked.map(x => x.side), ['sandbox'], 'a pair known to be of the sandbox is renewed there first');
  });
  await test('a pair neither side knows is refused, in words that say what to do', async () => {
    const a = make(payPal());
    await assert.rejects(a.issue({ id: ID, secret: SECRET }), e => e.kind === 'auth' && /did not accept this Client ID and Secret/.test(e.message));
  });
  await test('an app that may not read its own account is known by its id', async () => {
    const pp = payPal({ live: [ID + ':' + SECRET], who: { status: 403, json: { name: 'NOT_AUTHORIZED' } } }), a = make(pp);
    const acct = await a.account(a.open({ token: (await a.issue({ id: ID, secret: SECRET })).token }));
    assert.deepStrictEqual([acct.id, acct.name], ['live:APP-80W284485P519543T', 'PayPal app APP-80W284485P519543T']);
  });
  await test('a token PayPal no longer takes is asked for again, once', async () => {
    const pp = payPal({ live: [ID + ':' + SECRET] }), a = make(pp);
    const first = await a.issue({ id: ID, secret: SECRET });
    pp.forget();                                             // PayPal has let the token go
    let renewals = 0;
    const client = a.open({ token: first.token, renew: async () => { renewals++; return (await a.issue({ id: ID, secret: SECRET })).token; } });
    assert.strictEqual((await client.me()).id, 'PAYER123');
    assert.strictEqual(renewals, 1);
  });
  await test('PayPal not answering is said as that', async () => {
    const a = paypal({ fetch: async () => { throw new Error('no network'); }, base: 'https://live.test', sandbox: 'https://sandbox.test', sleep: async () => {} });
    await assert.rejects(a.issue({ id: ID, secret: SECRET }), e => e.kind === 'network');
  });
  await test('PayPal is asked to call when an invoice changes, and says so in words when it will not', async () => {
    const asked = [], a = paypal({ base: 'https://live.test', sleep: async () => {}, fetch: async (url, o) => { asked.push([o.method, url.replace('https://live.test', ''), o.body && JSON.parse(o.body)]);
      return url.endsWith('/refused') ? null : { status: o.method === 'DELETE' ? 204 : asked.length > 2 ? 403 : 201, text: async () => o.method === 'DELETE' ? '' : JSON.stringify(asked.length > 2 ? { message: 'Authorization failed' } : { id: 'WH1' }) }; } });
    const client = a.open({ token: JSON.stringify({ m: 'live', t: 'x' }) });
    assert.deepStrictEqual(await a.hooks.on(client, 'https://mench.com/api/pms/hook/abc'), { id: 'WH1', secret: '' });
    assert.strictEqual(asked[0][2].url, 'https://mench.com/api/pms/hook/abc'); assert.ok(asked[0][2].event_types.some(e => e.name === 'INVOICING.INVOICE.PAID'));
    assert.strictEqual(await a.hooks.off(client, 'WH1'), true); assert.deepStrictEqual(asked[1].slice(0, 2), ['DELETE', '/v1/notifications/webhooks/WH1']);
    await assert.rejects(a.hooks.on(client, 'https://mench.com/x'), /say when an invoice changes: Authorization failed/);
  });
  await test('a call is believed when PayPal signed it for this webhook, with a certificate PayPal serves', async () => {
    const crypto = require('crypto'), { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), served = [];
    const a = paypal({ base: 'https://live.test', sandbox: 'https://sandbox.test', fetch: async url => { served.push(url); return { status: 200, text: async () => publicKey.export({ type: 'spki', format: 'pem' }) }; } });
    const raw = JSON.stringify({ event_type: 'INVOICING.INVOICE.PAID', resource: { id: 'INV2-ABCD-EFGH-JKLM-NPQR' }, summary: 'Paid – thank you' });
    const call = (over = {}, webhook = 'WH1', body = raw) => ({ 'paypal-transmission-id': 't1', 'paypal-transmission-time': '2026-12-22T22:00:00Z', 'paypal-cert-url': 'https://live.test/v1/notifications/certs/CERT-1',
      'paypal-transmission-sig': crypto.sign('sha256', Buffer.from(['t1', '2026-12-22T22:00:00Z', webhook, require('zlib').crc32(body)].join('|')), privateKey).toString('base64'), ...over });
    assert.strictEqual(await a.hooks.signed('', call(), raw, { id: 'WH1' }), 't1');
    assert.strictEqual(await a.hooks.signed('', call(), raw.replace('PAID', 'SENT'), { id: 'WH1' }), '', 'other words');
    assert.strictEqual(await a.hooks.signed('', call({}, 'WH2'), raw, { id: 'WH1' }), '', 'signed for another webhook');
    assert.strictEqual(await a.hooks.signed('', call({ 'paypal-cert-url': 'https://live.test.evil.example/cert' }), raw, { id: 'WH1' }), '', 'a certificate from elsewhere');
    assert.strictEqual(await a.hooks.signed('', {}, raw, { id: 'WH1' }), '', 'not signed'); assert.strictEqual(served.length, 1, 'the certificate is read once, and only from PayPal');
  });
  await test('what a call is about: which invoice, and nothing it says of it', () => {
    const { hooks } = paypal({});
    assert.deepStrictEqual(hooks.tells({ resource: { id: 'INV2-ABCD-EFGH-JKLM-NPQR', status: 'PAID' } }), { invoice: 'INV2-ABCD-EFGH-JKLM-NPQR' });
    assert.deepStrictEqual(hooks.tells({ resource: { invoice: { id: 'INV2-ABCD-EFGH-JKLM-NPQR' } } }), { invoice: 'INV2-ABCD-EFGH-JKLM-NPQR' });
    for (const x of [null, {}, { resource: { id: 'PAY-1' } }, { resource: { id: "INV2-'; drop" } }]) assert.strictEqual(hooks.tells(x), null);
  });
  console.log('paypal: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
