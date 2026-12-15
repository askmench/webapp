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
  console.log('paypal: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
