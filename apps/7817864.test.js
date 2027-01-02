// Who an email is from: the address a site keeps on Mench, and what happens when Amazon SES has not verified it.
// Every address here is made up. Run with: node apps/7817864.test.js
'use strict';
const assert = require('assert');
const mail = require('./7817864');

let n = 0;
const test = async (name, f) => { await f(); n++; };
const HOME = 1, CAMP = 2;
// what Mench lists under @EmailUs: each site, with the value of the link that places it there
const listed = [{ id: HOME, value: 'support@home.example' }, { id: CAMP, value: 'Support@Camp.example' }, { id: 3, value: 'Call us instead' }, { id: 4, value: 'a@b.example\r\nBcc: x@y.example' }];
// a stand-in for SES: it sends only from the addresses it has verified, and says which one it refused
const ses = (verified, sent) => async from => {
  sent.push(from);
  const at = /<([^>]+)>/.exec(from), address = at ? at[1] : from;
  if (!verified.includes(address)) { const e = new Error('Email address is not verified. The following identities failed the check in region US-WEST-2: ' + address); e.name = 'MessageRejected'; throw e; }
  return 'id-' + sent.length;
};

(async () => {
  await test('a site sends from its own address, the home site from the default', () => {
    const camp = mail.sender({ id: CAMP, name: 'Camp' }, listed, HOME, 'set@env.example');
    assert.deepStrictEqual(camp, { address: 'support@camp.example', standard: 'support@home.example', name: 'Camp' });
    assert.strictEqual(mail.sender(null, listed, HOME, '').address, 'support@home.example');
    assert.strictEqual(mail.sender({ id: 99, name: 'No Address' }, listed, HOME, '').address, 'support@home.example');
  });
  await test('a value that is not one address is not used', () => {
    assert.strictEqual(mail.sender({ id: 3, name: 'X' }, listed, HOME, '').address, 'support@home.example');
    assert.strictEqual(mail.sender({ id: 4, name: 'X' }, listed, HOME, '').address, 'support@home.example');
  });
  await test('with nothing on Mench the default is the one the environment gives', () => {
    assert.strictEqual(mail.sender({ id: CAMP, name: 'Camp' }, [], HOME, 'set@env.example').address, 'set@env.example');
  });
  await test('a name is written in plain letters only, without what would break the line', () => {
    assert.strictEqual(mail.sender({ id: CAMP, name: 'Camp "A" <x>' }, listed, HOME, '').name, 'Camp A x');
    assert.strictEqual(mail.sender({ id: CAMP, name: 'Kafé' }, listed, HOME, '').name, '');
    assert.strictEqual(mail.written('Camp', 'support@camp.example'), '"Camp" <support@camp.example>');
    assert.strictEqual(mail.written('', 'support@camp.example'), 'support@camp.example');
  });

  const from = mail.sender({ id: CAMP, name: 'Camp' }, listed, HOME, ''), T0 = 1800000000000, sent = [];
  await test('a verified address is the one used', async () => {
    const out = await mail.send(ses(['support@camp.example', 'support@home.example'], sent), from, T0);
    assert.strictEqual(out.from, 'support@camp.example'); assert.deepStrictEqual(sent, ['"Camp" <support@camp.example>']);
  });
  await test('an address SES has not verified falls back to the default in the same send, and rests for an hour', async () => {
    sent.length = 0; mail.refused.clear();
    let out = await mail.send(ses(['support@home.example'], sent), from, T0);
    assert.strictEqual(out.from, 'support@home.example'); assert.strictEqual(out.refused, 'support@camp.example');
    assert.deepStrictEqual(sent, ['"Camp" <support@camp.example>', '"Camp" <support@home.example>']);
    sent.length = 0; out = await mail.send(ses(['support@home.example'], sent), from, T0 + 60000);
    assert.strictEqual(sent.length, 1); assert.strictEqual(out.from, 'support@home.example');
    sent.length = 0; out = await mail.send(ses(['support@camp.example', 'support@home.example'], sent), from, T0 + 3600001);
    assert.strictEqual(out.from, 'support@camp.example'); assert.strictEqual(sent.length, 1);
  });
  await test('a refusal about the recipient is passed on and does not set the site\'s address aside', async () => {
    sent.length = 0; mail.refused.clear();
    const sandbox = async f => { sent.push(f); const e = new Error('Email address is not verified. The following identities failed the check in region US-WEST-2: someone@else.example'); e.name = 'MessageRejected'; throw e; };
    await assert.rejects(mail.send(sandbox, from, T0), { name: 'MessageRejected' });
    assert.strictEqual(sent.length, 2); assert.strictEqual(mail.refused.size, 0);
  });
  await test('any other failure is passed on as it is, once', async () => {
    sent.length = 0;
    await assert.rejects(mail.send(async f => { sent.push(f); const e = new Error('Rate exceeded'); e.name = 'TooManyRequestsException'; throw e; }, from, T0), { name: 'TooManyRequestsException' });
    assert.strictEqual(sent.length, 1); assert.strictEqual(mail.refused.size, 0);
  });
  await test('a direct message is sent on as written, with where to answer and how to stop', async () => {
    const m = mail.notice({ site: 'Atlas Camp', by: { handle: 'Ana', name: 'Ana\r\nBcc: x@y.example' }, words: 'Hello there\nsecond line ', files: 2, origin: 'https://atlascamp.org', messages: '/messages' });
    assert.strictEqual(m.subject, 'Ana Bcc: x@y.example (@Ana) sent you a message on Atlas Camp');
    assert.ok(!/[\r\n]/.test(m.subject));
    assert.ok(m.text.includes('\n\nHello there\nsecond line\n\n[2 photos or videos: open the conversation to see them]\n\nReply here: https://atlascamp.org/messages/@Ana\n\n'));
    assert.ok(m.text.endsWith('mute them on their profile: https://atlascamp.org/@Ana'));
    const bare = mail.notice({ site: 'Mench', by: { handle: 'bo', name: 'Bo' }, words: '', files: 1, origin: 'https://mench.com', messages: '/messages' });
    assert.ok(bare.subject.startsWith('@bo sent you')); assert.ok(bare.text.includes('[1 photo or video: open the conversation to see it]'));
  });
  await test('a handle in an email leads to its entity, where somebody goes by it; an address and a word nobody goes by stay as they are', async () => {
    const AT = 'https://mench.com', known = new Set(['ana', 'nightcrew', 'bo']), a = h => '<a href="https://mench.com/@' + h + '" style="color:#';
    assert.deepStrictEqual(mail.names('Ana (@Ana) wrote to ana@example.com, see https://mench.com/@Bo\n;@NightCrew and @joes.com, @ana again, @Zed.'), ['ana', 'nightcrew', 'zed']);
    assert.deepStrictEqual(mail.names('@Zoë, @zed_lantern and **@Ana**, _@Bo_, @Cyさん'), ['ana', 'bo', 'cy'], 'a name ends where its word ends');
    const m = mail.leads({ text: 'Hi <b>,\n@Ana (@Bo) left, says @Zed.\n\n;@NightCrew\nReply: https://mench.com/messages/@Ana, or bo@example.com' }, known, AT); assert.strictEqual(m.text.slice(0, 7), 'Hi <b>,', 'the plain text goes along as it is');
    assert.ok(m.html.startsWith('<div ') && m.html.includes('Hi &lt;b&gt;,<br>' + a('Ana')) && m.html.includes('(' + a('Bo')) && m.html.includes('says @Zed.') && m.html.includes(';' + a('NightCrew')), m.html);
    assert.ok(m.html.includes('<a href="https://mench.com/messages/@Ana"') && m.html.includes('or bo@example.com') && (m.html.match(/<a /g) || []).length === 4, 'an address is one link, and no handle in it another');
    const drawn = mail.leads({ text: 'x', html: '<p title="@Ana">@Ana, <a href="https://mench.com/x">open @Bo</a> &quot;@bo&quot;</p>' }, known, AT); assert.ok(drawn.html.startsWith('<p title="@Ana">' + a('Ana')) && drawn.html.includes('<a href="https://mench.com/x">open @Bo</a> &quot;' + a('bo')), drawn.html);
    assert.deepStrictEqual(mail.leads({ text: 'Nobody here' }, new Set(), AT), { text: 'Nobody here', html: '' }, 'one that names nobody stays plain');
  });
  console.log(n + ' mail tests passed');
})().catch(e => { console.error(e); process.exit(1); });
