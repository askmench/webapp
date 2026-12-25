// Tests for apps/19997.js. Run: node apps/19997.test.js
'use strict';
const assert = require('assert');
const aws = require('./19997');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const ID = 'AKIAEXAMPLEEXAMPLE12', SECRET = 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEYab', REGION = 'us-west-2';
// a stand-in for Amazon: answers by service, and keeps what it was asked
function amazon(answers = {}) {
  const asked = [];
  const fetch = async (url, opts) => {
    const u = new URL(url), service = /^sts\./.test(u.host) ? 'sts' : /^email\./.test(u.host) ? 'ses' : 's3';
    asked.push({ service, url, method: opts.method, headers: opts.headers, body: opts.body });
    const a = typeof answers[service] === 'function' ? answers[service](asked.length) : answers[service] || { status: 500 };
    if (a.throws) throw new Error('no network');
    return { status: a.status, text: async () => a.text || '', headers: { get: n => (a.headers || {})[n.toLowerCase()] || null } };
  };
  return { fetch, asked };
}
const WHO = { status: 200, text: '<GetCallerIdentityResponse xmlns="https://sts.amazonaws.com/doc/2011-06-15/"><GetCallerIdentityResult><Arn>arn:aws:iam::123456789012:entity/mench-mail</Arn><UserId>AIDAEXAMPLE</UserId><Account>123456789012</Account></GetCallerIdentityResult></GetCallerIdentityResponse>' };
const MAIL = { status: 200, text: JSON.stringify({ SendingEnabled: true, ProductionAccessEnabled: true, SendQuota: { Max24HourSend: 50000, SentLast24Hours: 12 } }) };
const tokenOf = async (a, c) => (await a.issue(c)).token;

(async () => {
  await test('a request is signed as Amazon\'s own signer signs it (Signature Version 4)', async () => {
    const { SignatureV4 } = require('@smithy/signature-v4'), crypto = require('crypto');
    // the hash their signer is handed, as Node makes one
    class Hash { constructor(secret) { this.h = secret ? crypto.createHmac('sha256', typeof secret === 'string' ? secret : Buffer.from(secret)) : crypto.createHash('sha256'); } update(d) { this.h.update(typeof d === 'string' ? d : Buffer.from(d)); } digest() { return Promise.resolve(new Uint8Array(this.h.digest())); } }
    const at = Date.UTC(2026, 11, 12, 21, 30, 5);
    const cases = [
      { service: 'sts', method: 'POST', url: 'https://sts.us-west-2.amazonaws.com/', body: 'Action=GetCallerIdentity&Version=2011-06-15', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=utf-8', accept: 'text/xml' } },
      { service: 'ses', method: 'GET', url: 'https://email.us-west-2.amazonaws.com/v2/email/account', body: '', headers: { accept: 'application/json' } },
      { service: 's3', method: 'HEAD', url: 'https://my-bucket.s3.us-west-2.amazonaws.com/', body: '', headers: {} },
      { service: 's3', method: 'GET', url: 'https://s3.us-west-2.amazonaws.com/my.dotted.bucket/m/a%20file.jpg?list-type=2&prefix=m%2F', body: '', headers: {} }];
    for (const c of cases) {
      const mine = aws.signed({ ...c, region: REGION, id: ID, secret: SECRET, at });
      const u = new URL(c.url), signer = new SignatureV4({ credentials: { accessKeyId: ID, secretAccessKey: SECRET }, region: REGION, service: c.service, sha256: Hash, uriEscapePath: c.service !== 's3' });
      const theirs = await signer.sign({ method: c.method, protocol: 'https:', hostname: u.hostname, path: u.pathname, query: Object.fromEntries(u.searchParams), headers: { host: u.host, ...c.headers }, body: c.body || undefined }, { signingDate: new Date(at) });
      assert.strictEqual(mine.authorization, theirs.headers.authorization, c.service + ' ' + c.method);
      assert.strictEqual(mine['x-amz-date'], theirs.headers['x-amz-date']);
      assert.ok(!('host' in mine), 'the host is left to whoever sends the request');
    }
  });
  await test('what is typed is looked at before Amazon is asked', async () => {
    const a = aws({ fetch: amazon().fetch });
    assert.strictEqual(a.looksRight({ id: ID, secret: SECRET, region: REGION, bucket: 'my-bucket' }), '');
    assert.strictEqual(a.looksRight({ id: ID, secret: SECRET, region: 'us-west-2' }), '', 'a key that only sends email names no bucket');
    assert.ok(/temporary/.test(a.looksRight({ id: 'ASIAEXAMPLEEXAMPLE12', secret: SECRET, region: REGION })));
    assert.ok(/Access Key ID/.test(a.looksRight({ id: 'akia', secret: SECRET, region: REGION })));
    assert.ok(/Secret Access Key/.test(a.looksRight({ id: ID, secret: 'short', region: REGION })));
    assert.ok(/region/.test(a.looksRight({ id: ID, secret: SECRET, region: 'Oregon' })));
    assert.ok(/bucket/.test(a.looksRight({ id: ID, secret: SECRET, region: REGION, bucket: 'My_Bucket' })));
    assert.deepStrictEqual(a.asks.map(x => [x.born, !!x.secret, !!x.optional]), [['ClientID', false, false], ['ClientSecret', true, false], ['AWSRegion', false, false], ['AWSBucket', false, true]]);
  });
  await test('a key that works: who it is, that it sends email, and that its bucket is there', async () => {
    const am = amazon({ sts: WHO, ses: MAIL, s3: { status: 200 } }), a = aws({ fetch: am.fetch });
    const client = a.open({ token: await tokenOf(a, { id: ID, secret: SECRET, region: REGION, bucket: 'my-bucket' }) });
    const acct = await a.account(client);
    assert.strictEqual(acct.id, 'arn:aws:iam::123456789012:entity/mench-mail');
    assert.strictEqual(acct.name, 'entity/mench-mail in account 123456789012');
    assert.ok(/sends email, up to 50,000 a day/.test(acct.raw.email));
    assert.deepStrictEqual(am.asked.map(x => x.service + ' ' + x.method), ['sts POST', 's3 HEAD', 'ses GET']);
    assert.ok(am.asked.every(x => /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLEEXAMPLE12\/\d{8}\/us-west-2\/(sts|s3|ses)\/aws4_request, SignedHeaders=[a-z0-9;-]+, Signature=[0-9a-f]{64}$/.test(x.headers.authorization)), 'every request is signed');
    assert.ok(!JSON.stringify(am.asked).includes(SECRET), 'the secret itself is sent to nobody');
    assert.strictEqual(am.asked[1].url, 'https://my-bucket.s3.us-west-2.amazonaws.com/');
    assert.deepStrictEqual(client.keys(), { accessKeyId: ID, secretAccessKey: SECRET, region: REGION, bucket: 'my-bucket' });
    assert.ok(/files in my-bucket/.test(a.kinds[0].shape(acct.raw).fields.AccountName));
  });
  await test('a key Amazon does not accept, and a secret that is not the key\'s, are said apart', async () => {
    const no = aws({ fetch: amazon({ sts: { status: 403, text: '<ErrorResponse><Error><Code>InvalidClientTokenId</Code></Error></ErrorResponse>' } }).fetch });
    await assert.rejects(no.account(no.open({ token: await tokenOf(no, { id: ID, secret: SECRET, region: REGION }) })), e => e.kind === 'auth' && /did not accept this access key/.test(e.message));
    const off = aws({ fetch: amazon({ sts: { status: 403, text: '<ErrorResponse><Error><Code>SignatureDoesNotMatch</Code></Error></ErrorResponse>' } }).fetch });
    await assert.rejects(off.account(off.open({ token: await tokenOf(off, { id: ID, secret: SECRET, region: REGION }) })), /Secret Access Key is not the one/);
  });
  await test('a bucket that is missing, closed to the key or in another region stops the connection, with the reason', async () => {
    const tryWith = async s3 => { const a = aws({ fetch: amazon({ sts: WHO, ses: MAIL, s3 }).fetch }); return a.account(a.open({ token: await tokenOf(a, { id: ID, secret: SECRET, region: REGION, bucket: 'my-bucket' }) })); };
    await assert.rejects(tryWith({ status: 404 }), /no S3 bucket called my-bucket/);
    await assert.rejects(tryWith({ status: 403 }), e => e.kind === 'auth' && /may not open the bucket my-bucket/.test(e.message));
    await assert.rejects(tryWith({ status: 301, headers: { 'x-amz-bucket-region': 'eu-west-1' } }), /is in the region eu-west-1, not us-west-2/);
  });
  await test('a key with no bucket only sends email, and one that may not read the account still connects', async () => {
    const am = amazon({ sts: WHO, ses: { status: 403, text: '{"message":"not authorized"}' } }), a = aws({ fetch: am.fetch });
    const acct = await a.account(a.open({ token: await tokenOf(a, { id: ID, secret: SECRET, region: REGION }) }));
    assert.strictEqual(acct.raw.email, '');
    assert.ok(!am.asked.some(x => x.service === 's3'), 'no bucket is asked for when none was named');
  });
  await test('a read that gets no answer is tried again; Amazon not answering at all is said', async () => {
    let n = 0;
    const am = amazon({ sts: () => (++n < 3 ? { throws: true } : WHO), ses: MAIL }), a = aws({ fetch: am.fetch, sleep: async () => {} });
    assert.strictEqual((await a.open({ token: await tokenOf(a, { id: ID, secret: SECRET, region: REGION }) }).me()).account, '123456789012');
    const dead = aws({ fetch: amazon({ sts: { throws: true } }).fetch, sleep: async () => {} });
    await assert.rejects(dead.open({ token: await tokenOf(dead, { id: ID, secret: SECRET, region: REGION }) }).me(), e => e.kind === 'network');
  });
  console.log('aws: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
