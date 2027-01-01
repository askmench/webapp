// App 19997 on mench.com: Amazon Web Services (@AWS). Amazon Web Services, the account a site sends its own email through and
// keeps its files in (apps/3900164.js). Like apps/20326.js, this file
// knows how to ask one service and nothing about Mench: the key is handed in, and apps/3900164.js keeps it as private values
// on the connection.
//
//   What it is     an access key of an IAM user: its Access Key ID and Secret Access Key, the region it works in, and,
//                  where files are kept, their S3 bucket
//   What it is for a site that follows the connection (server.js, "the connection a site uses") sends its sign-in codes
//                  and notices through it (Amazon SES), and the home site keeps its photos and videos in its bucket
//                  (Amazon S3). server.js and apps/12524.js do that with Amazon's own SDK, given the key by keys() below
//   What is read   onto Mench: the account itself (which entity the key is, in which account), as Stripe's is.
//                  Nothing else is brought in
//   When it is made  the key is tried at once: Amazon is asked who it is (STS). Where a bucket is named it is asked
//                  for, and a bucket that is missing, closed to this key or in another region stops the connection with
//                  the reason. Whether the account may send email is read where the key may read it, and said
//   The key        is sent to nobody: every request is signed with it (Signature Version 4), which this file does itself
//                  so that it can be pointed at a stand-in and tested. `keyed` tells apps/3900164.js to read the kept key each time
//
// Read from Amazon's own description of its APIs (docs.aws.amazon.com), December 2026:
//   every request  Authorization: AWS4-HMAC-SHA256 Credential=<id>/<day>/<region>/<service>/aws4_request,
//                  SignedHeaders=…, Signature=…; with x-amz-date and x-amz-content-sha256
//   POST https://sts.<region>.amazonaws.com/           Action=GetCallerIdentity&Version=2011-06-15
//                                                      → <Arn>arn:aws:iam::123456789012:entity/Alice</Arn><UserId>…</UserId><Account>123456789012</Account>
//   GET  https://email.<region>.amazonaws.com/v2/email/account
//                                                      → { SendingEnabled, ProductionAccessEnabled, SendQuota: { Max24HourSend, SentLast24Hours } }
//   HEAD https://<bucket>.s3.<region>.amazonaws.com/   200 it is there and this key may list it; 403 not this key's;
//                                                      404 no such bucket; 301 or 400 with x-amz-bucket-region: it is in another region
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017');

const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const REGION = /^[a-z]{2}(-[a-z]+)+-\d{1,2}$/;                // us-west-2, eu-central-1, ap-southeast-2, us-gov-west-1
const BUCKET = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const mac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

// The headers of one signed request (Signature Version 4). `url` is where it goes; `body` what it carries, as text.
function signed({ method, url, body = '', headers = {}, service, region, id, secret, at = Date.now() }) {
  const u = new URL(url), stamp = new Date(at).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), day = stamp.slice(0, 8), hash = sha(body);
  const all = { ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, ' ')])), host: u.host, 'x-amz-content-sha256': hash, 'x-amz-date': stamp };
  const names = Object.keys(all).sort(), path = u.pathname.split('/').map(p => enc(decodeURIComponent(p))).join('/') || '/';
  const query = [...u.searchParams].map(([k, v]) => [enc(k), enc(v)]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).map(p => p.join('=')).join('&');
  const request = [method, path, query, names.map(n => n + ':' + all[n] + '\n').join(''), names.join(';'), hash].join('\n');
  const scope = day + '/' + region + '/' + service + '/aws4_request';
  const key = mac(mac(mac(mac('AWS4' + secret, day), region), service), 'aws4_request');
  const { host, ...sent } = all;                               // (the host is the address itself: the one who sends the request writes it)
  return { ...sent, authorization: 'AWS4-HMAC-SHA256 Credential=' + id + '/' + scope + ', SignedHeaders=' + names.join(';') + ', Signature=' + mac(key, 'AWS4-HMAC-SHA256\n' + stamp + '\n' + scope + '\n' + sha(request)).toString('hex') };
}

// Where each service answers. A bucket whose name holds a dot is asked for by its path, since its name cannot be part of a certificate's.
const AMAZON = (service, region, bucket) => service === 'sts' ? 'https://sts.' + region + '.amazonaws.com/'
  : service === 'ses' ? 'https://email.' + region + '.amazonaws.com'
  : String(bucket).includes('.') ? 'https://s3.' + region + '.amazonaws.com/' + bucket : 'https://' + bucket + '.s3.' + region + '.amazonaws.com/';
const tag = (xml, name) => { const m = new RegExp('<' + name + '>([^<]{1,400})</' + name + '>').exec(String(xml)); return m ? m[1].trim() : ''; };

module.exports = ({ fetch: ask = globalThis.fetch, endpoint = AMAZON, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const asks = [{ key: 'id', born: 'ClientID' }, { key: 'secret', born: 'ClientSecret', secret: true }, { key: 'region', born: 'AWSRegion' }, { key: 'bucket', born: 'AWSBucket', optional: true }];
  const looksRight = c => {
    const id = String(c.id || '').trim(), secret = String(c.secret || '').trim(), region = String(c.region || '').trim().toLowerCase(), bucket = String(c.bucket || '').trim();
    if (/^ASIA/.test(id)) return Sx('SayThatIsATemporaryAccessKeyItStartsWithASIAWhi58wo', "That is a temporary access key (it starts with ASIA), which stops working within hours. Make an access key for an IAM user: it starts with AKIA");
    if (!/^[A-Z0-9]{16,128}$/.test(id)) return Sx('SayThatDoesNotLookLikeAnAccessKeyIDItIsCapitalL4nsp', "That does not look like an Access Key ID: it is capital letters and digits, and starts with AKIA");
    if (!/^[A-Za-z0-9/+=]{30,128}$/.test(secret)) return Sx('SayThatDoesNotLookLikeASecretAccessKeyItIs40Let4ztg', "That does not look like a Secret Access Key: it is 40 letters, digits, / and +, shown once when the key is made");
    if (!REGION.test(region)) return Sx('SayWriteTheRegionAsAWSDoesSuchAsUsWest2OrEuCent6ho9', "Write the region as AWS does, such as us-west-2 or eu-central-1");
    if (bucket && !BUCKET.test(bucket)) return Sx('SayThatDoesNotLookLikeTheNameOfAnS3BucketSmallL40xv', "That does not look like the name of an S3 bucket: small letters, digits, dots and hyphens, 3 to 63 of them");
    return '';
  };
  // The four answers are what every request is signed with: nothing is exchanged for them, and they do not run out.
  const issue = async c => ({ token: JSON.stringify({ i: String(c.id).trim(), s: String(c.secret).trim(), r: String(c.region).trim().toLowerCase(), b: String(c.bucket || '').trim() }), until: now() + 3650 * 86400000 });

  // A way to ask one account. `token` is what issue() made.
  function open({ token }) {
    let k = {}; try { k = JSON.parse(String(token || '{}')) || {}; } catch (e) { k = {}; }
    const id = String(k.i || ''), secret = String(k.s || ''), region = String(k.r || ''), bucket = String(k.b || ''), lane = { made: 0 };
    // one signed request: { status, text, headers }. Nothing is sent twice but a read that got no answer
    async function call(service, method, path, { body = '', headers = {} } = {}) {
      const url = String(endpoint(service, region, bucket)).replace(/\/+$/, '') + path;
      for (let attempt = 1; ; attempt++) {
        let res = null, text = '';
        try { lane.made++; res = await ask(url, { method, headers: signed({ method, url, body, headers, service: service === 'ses' ? 'ses' : service, region, id, secret, at: now() }), body: body || undefined, redirect: 'manual', signal: waitAtMost(15000) }); text = method === 'HEAD' ? '' : await res.text(); }
        catch (e) { res = null; }
        if (!res) { if (attempt >= 3) throw new PmsError(Sx('SayAmazonDidNotAnswer', "Amazon did not answer"), { kind: 'network', path }); await sleep(700 * attempt); continue; }
        if (res.status >= 500 && attempt < 3) { await sleep(900 * attempt); continue; }
        return { status: res.status, text, headers: res.headers };
      }
    }
    const said = r => (tag(r.text, 'Code') || (() => { try { const j = JSON.parse(r.text); return String(j.__type || j.code || j.Code || '').split('#').pop(); } catch (e) { return ''; } })()).slice(0, 80);
    // Who the key is: the entity, and the account it belongs to
    async function me() {
      const r = await call('sts', 'POST', '/', { body: 'Action=GetCallerIdentity&Version=2011-06-15', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=utf-8', accept: 'text/xml' } });
      if (r.status === 403 || r.status === 401) {
        const code = said(r);
        throw new PmsError(code === 'SignatureDoesNotMatch' ? Sx('SayAmazonKnowsThisAccessKeyIDAndTheSecretAccess2w1s', "Amazon knows this Access Key ID, and the Secret Access Key is not the one that goes with it")
          : Sx('SayAmazonDidNotAcceptThisAccessKeyMakeANewOneIn16g6', "Amazon did not accept this access key. Make a new one in the AWS Console, under IAM, for the user it belongs to"), { kind: 'auth', path: 'sts', status: r.status });
      }
      if (r.status !== 200) throw new PmsError(Sx('SayAmazonAnsweredWhenAskedWhoThisKeyIs7zur', "Amazon answered {} when asked who this key is", r.status), { kind: 'error', path: 'sts', status: r.status });
      let arn = tag(r.text, 'Arn'), account = tag(r.text, 'Account');
      if (!arn) { try { const j = JSON.parse(r.text).GetCallerIdentityResponse.GetCallerIdentityResult; arn = String(j.Arn || ''); account = String(j.Account || ''); } catch (e) { /* said below */ } }
      if (!arn || !/^\d{6,20}$/.test(account)) throw new PmsError(Sx('SayAmazonDidNotSayWhoseKeyThisIs', "Amazon did not say whose key this is"), { kind: 'error', path: 'sts' });
      return { arn, account, user: arn.split(':').pop() };
    }
    // Whether the account may send email, where this key may read that: { sending, production, max, sent }, or { unread: true }
    async function mail() {
      const r = await call('ses', 'GET', '/v2/email/account', { headers: { accept: 'application/json' } });
      if (r.status !== 200) return { unread: true, status: r.status };
      let a = {}; try { a = JSON.parse(r.text) || {}; } catch (e) { return { unread: true, status: 200 }; }
      const quota = a.SendQuota || {};
      return { sending: a.SendingEnabled !== false, production: a.ProductionAccessEnabled !== false, max: N(quota.Max24HourSend) || 0, sent: N(quota.SentLast24Hours) || 0 };
    }
    // Whether the bucket is there for this key: { ok } or { missing } or { closed } or { elsewhere: its region } or { status }
    async function store() {
      if (!bucket) return { none: true };
      const r = await call('s3', 'HEAD', '/');
      const there = String((r.headers && r.headers.get && r.headers.get('x-amz-bucket-region')) || '').trim();
      if (r.status === 200) return { ok: true };
      if ((r.status === 301 || r.status === 400) && there && there !== region) return { elsewhere: there };
      if (r.status === 404) return { missing: true };
      if (r.status === 403) return { closed: true };
      return { status: r.status };
    }
    return { me, mail, store, region, bucket,
      // what Amazon's own SDK is given to send an email or keep a file: only server.js asks for it, for the connection a site follows
      keys: () => ({ accessKeyId: id, secretAccessKey: secret, region, bucket }),
      spent: () => ({ requests: lane.made, limited: 0 }), ring: crypto.createHash('sha256').update('aws:' + id).digest('hex').slice(0, 32) };
  }

  // Which entity the key is, and what it can reach. A bucket that was named and cannot be used stops the connection here.
  async function account(client) {
    const who = await client.me(), kept = await client.store();
    if (kept.missing) throw new PmsError(Sx('SayThereIsNoS3BucketCalledCheckItsNameOrLeaveTh5tpl', "There is no S3 bucket called {}. Check its name, or leave the bucket empty for a key that only sends email", client.bucket), { kind: 'error', path: 's3' });
    if (kept.closed) throw new PmsError(Sx('SayThisKeyMayNotOpenTheBucketGiveItsUserS3ListB7sa6', "This key may not open the bucket {}. Give its user s3:ListBucket, s3:GetObject and s3:PutObject on it", client.bucket), { kind: 'auth', path: 's3', status: 403 });
    if (kept.elsewhere) throw new PmsError(Sx('SayTheBucketIsInTheRegionNotWriteThatRegion1ajk', "The bucket {} is in the region {}, not {}. Write that region", client.bucket, kept.elsewhere, client.region), { kind: 'error', path: 's3' });
    if (kept.status) throw new PmsError(Sx('SayAmazonAnsweredWhenAskedForTheBucket0q0h', "Amazon answered {} when asked for the bucket {}", kept.status, client.bucket), { kind: 'error', path: 's3', status: kept.status });
    const sends = await client.mail().catch(() => ({ unread: true }));
    const email = sends.unread ? '' : !sends.sending ? Sx('SaySendingIsPaused9qll', "sending is paused") : sends.production ? Sx('SaySendsEmailUpToADay1qfr', "sends email, up to {} a day", sends.max.toLocaleString('en-US')) : Sx('SaySendsEmailToVerifiedAddressesOnlyTheSESSandb3hj2', "sends email to verified addresses only (the SES sandbox)");
    const name = Sx('SayInAccount5fcm', "{} in account {}", who.user, who.account);
    return { id: who.arn, name, raw: { id: who.arn, name, region: client.region, bucket: client.bucket, email } };
  }
  const accountOf = a => ({ id: a.id || 'account', fields: { AccountName: [a.name, a.region, a.bucket ? Sx('SayFilesIn1wqe', "files in {}", a.bucket) : '', a.email].filter(Boolean).join(' · ') } });
  // the one kind an account is read for: itself
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: accountOf }];
  return { born: 'AWS', does: ['email', 'files'], get who() { return Sx('SayAmazonWebServices5u20', "{Amazon Web Services}"); }, get steps() { return [Sx('SayChooseTheIAMUserWhoseKeyMenchIsToUseOrMakeOn2v4b', "Choose the IAM user whose key {Mench} is to use, or make one: it sends email (SES), and reads and writes one bucket (S3)"), Sx('SayUnderSecurityCredentialsPressCreateAccessKey4ejj', "Under Security credentials press Create access key, and copy the key and its secret: they are shown once.")]; }, asks, looksRight, issue, keyed: true, open, account, kinds, pace: { PMSAccount: 1440 } };      /* its account read once a day */
};
module.exports.signed = signed;
module.exports.AMAZON = AMAZON;
