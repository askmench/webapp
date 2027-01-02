// Tests for apps/3904529.js: how an email is read (who wrote it, to whom, its own words without the mail it quotes), how a thread
// is shaped for the importer, and how Google is asked (sign-in address, tokens, renewal, new mail). Run: node apps/3904529.test.js
// (Connecting a mailbox, its threads on Mench and its new mail are checked against a database and a stand-in: e2e-l.)
'use strict';
const assert = require('assert');
const gmailOf = require('./3904529');
const { PmsError } = require('./43017');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const b64 = s => Buffer.from(s, 'utf8').toString('base64url');
const mail = (id, at, from, to, words, more = {}) => ({ id, threadId: 't1', internalDate: String(at), labelIds: more.labels || ['INBOX'], snippet: more.snippet || '',
  payload: { mimeType: 'multipart/alternative', headers: [{ name: 'From', value: from }, { name: 'To', value: to }, { name: 'Subject', value: more.subject === undefined ? 'Early check-in?' : more.subject }, ...(more.cc ? [{ name: 'Cc', value: more.cc }] : [])],
    parts: more.parts || [{ mimeType: 'text/plain', body: { data: b64(words) } }, { mimeType: 'text/html', body: { data: b64('<p>' + words + '</p>') } }] } });

(async () => {
  await test('addresses are read from a header: a name with a comma in quotes, a bare address, each once, in small letters', () => {
    assert.deepStrictEqual(gmailOf.addresses('"Guest, Ann" <Ann@Stays.test>, bob@x.com, Ann <ann@stays.test>'), [{ email: 'ann@stays.test', name: 'Guest, Ann' }, { email: 'bob@x.com', name: '' }]);
    assert.deepStrictEqual(gmailOf.addresses('ann@stays.test <ann@stays.test>'), [{ email: 'ann@stays.test', name: '' }]);
    assert.deepStrictEqual(gmailOf.addresses(''), []);
    assert.deepStrictEqual(gmailOf.addresses('undisclosed-recipients:;'), []);
  });

  await test('what an answer quotes of the mail before it is left out, and words that only look like a quote are kept', () => {
    assert.strictEqual(gmailOf.unquoted('Yes, 2pm works.\n\nOn Mon, 7 Dec 2026 at 10:01, Ann Guest <ann@stays.test> wrote:\n> Can we come early?\n> Thanks'), 'Yes, 2pm works.\n');
    assert.strictEqual(gmailOf.unquoted('See below.\n\n---------- Forwarded message ---------\nFrom: x\n\nBody'), 'See below.\n');
    assert.strictEqual(gmailOf.unquoted('Fine.\n\n> old line\n> another\n'), 'Fine.\n');
    // a line that says somebody wrote, with no quoted lines after it, is the writer's own words
    assert.strictEqual(gmailOf.unquoted('On the first night the guest wrote:\nplease fix the lock\nThanks'), 'On the first night the guest wrote:\nplease fix the lock\nThanks');
    // a quoted line in the middle of the writer's own words stays
    assert.strictEqual(gmailOf.unquoted('You said\n> early\nand I agree'), 'You said\n> early\nand I agree');
  });

  await test('the words of a message: its plain part first, a web page read as words, attachments counted, the snippet when there is nothing else', () => {
    assert.deepStrictEqual(gmailOf.wordsOf(mail('m1', 1, 'a@b.co', 'c@d.co', 'Hello\r\n\r\n\r\n\r\nthere  ')), { text: 'Hello\n\nthere', files: 0, sent: [] });
    const html = { payload: { mimeType: 'text/html', body: { data: b64('<html><head><style>p{}</style></head><body><p>Hi &amp; welcome</p><div>Second&nbsp;line<br>third</div><div class="gmail_quote">On … wrote:<blockquote>old</blockquote></div></body></html>') } } };
    assert.deepStrictEqual(gmailOf.wordsOf(html), { text: 'Hi & welcome\nSecond line\nthird', files: 0, sent: [] });
    const withFile = mail('m2', 1, 'a@b.co', 'c@d.co', 'See attached', { parts: [{ mimeType: 'multipart/alternative', parts: [{ mimeType: 'text/plain', body: { data: b64('See attached') } }] }, { mimeType: 'application/pdf', filename: 'invoice.pdf', body: { attachmentId: 'x', size: 812 } }, { mimeType: 'image/png', filename: 'dot.png', body: { data: b64('dot'), size: 3 } }] });
    // each file it carries: what Google calls it in this message, or its bytes where the message holds them itself
    assert.deepStrictEqual(gmailOf.wordsOf(withFile), { text: 'See attached', files: 2, sent: [{ of: 'm2', at: 'x', size: 812, type: 'application/pdf', ext: 'pdf' }, { data: b64('dot'), size: 3, type: 'image/png', ext: 'png' }] });
    assert.deepStrictEqual(gmailOf.wordsOf({ snippet: 'Only this', payload: { mimeType: 'multipart/mixed', parts: [] } }), { text: 'Only this', files: 0, sent: [] });
    assert.deepStrictEqual(gmailOf.wordsOf(null), { text: '', files: 0, sent: [] });
    // a part says which character set its bytes are in; a web page's entities are read, one it does not know is left as it is
    const latin = Buffer.from('Tr\xe8s bien, \xe0 bient\xf4t', 'latin1').toString('base64url');
    assert.strictEqual(gmailOf.wordsOf({ payload: { mimeType: 'text/plain', headers: [{ name: 'Content-Type', value: 'text/plain; charset="ISO-8859-1"' }], body: { data: latin } } }).text, 'Très bien, à bientôt');
    assert.strictEqual(gmailOf.wordsOf({ payload: { mimeType: 'text/plain', headers: [{ name: 'Content-Type', value: 'text/plain; charset=x-nothing' }], body: { data: b64('plain') } } }).text, 'plain');
    assert.strictEqual(gmailOf.wordsOf({ payload: { mimeType: 'text/html', body: { data: b64('<p>It&#8217;s &quot;fine&quot; &mdash; caf&eacute; &#x1F600; &unknown; R&amp;D&#0;</p>') } } }).text, 'It’s "fine" — café 😀 &unknown; R&D');
  });

  await test('a thread is shaped for the importer: oldest first, in from its sender, out naming whom it was sent to, drafts left out', () => {
    const raw = { id: 't1', historyId: '9001', messages: [
      mail('m2', 1765200060000, 'Office <office@stays.test>', 'Ann Guest <ann@stays.test>', 'Yes, 2pm works.\n\nOn Tue, Ann Guest <ann@stays.test> wrote:\n> Can we come early?', { labels: ['SENT'], cc: 'owner@stays.test, office@stays.test' }),
      mail('m1', 1765200000000, '"Ann Guest" <Ann@stays.test>', 'office@stays.test', 'Can we come early?'),
      mail('m3', 1765200120000, 'office@stays.test', 'ann@stays.test', 'not sent yet', { labels: ['DRAFT'] }),
      mail('m4', 1765200180000, 'ann@stays.test', 'office@stays.test', 'Great', { parts: [{ mimeType: 'text/plain', body: { data: b64('Great') } }, { mimeType: 'image/png', filename: 'a.png', body: { attachmentId: 'A1', size: 40 } }, { mimeType: 'image/png', filename: 'b.png', body: {} }] })] };
    const t = gmailOf.thread(raw, 'Office@Stays.test');
    assert.strictEqual(t.id, 't1'); assert.strictEqual(t.title, 'Early check-in?'); assert.strictEqual(t.stamp, '9001');
    assert.deepStrictEqual(t.fields, { ConversationID: 't1' });      // what the mailbox knows the thread by, kept where a conversation keeps its own: an answer from Messages is sent there
    assert.deepStrictEqual(t.msgs.map(m => [m.id, m.side, m.at]), [['m1', 'in', 1765200000000], ['m2', 'out', 1765200060000], ['m4', 'in', 1765200180000]]);
    assert.deepStrictEqual(t.msgs[0].from, { email: 'ann@stays.test', name: 'Ann Guest' }); assert.deepStrictEqual(t.msgs[0].to, []);
    assert.strictEqual(t.msgs[0].text, '[2025-12-08 13:20 UTC · Ann Guest <ann@stays.test> · Email]\nCan we come early?');
    // what the mailbox sent: nobody's but its own, naming whom it went to, the mailbox itself not among them, the quoted mail left out
    assert.strictEqual(t.msgs[1].from, null);
    assert.deepStrictEqual(t.msgs[1].to, [{ email: 'ann@stays.test', name: 'Ann Guest' }, { email: 'owner@stays.test', name: '' }]);
    assert.strictEqual(t.msgs[1].text, '[2025-12-08 13:21 UTC · To Ann Guest <ann@stays.test> and 1 more · Email]\nYes, 2pm works.');
    assert.ok(t.msgs[2].text.endsWith('Great\n(2 attachments)'));
    // where its files lie goes with each message, for whoever fetches them; nothing of it is among the words
    assert.deepStrictEqual([t.msgs[0].files, t.msgs[2].files], [[], [{ of: 'm4', at: 'A1', size: 40, type: 'image/png', ext: 'png' }, { data: '', size: 0, type: 'image/png', ext: 'png' }]]);
    // a thread of drafts alone is nothing; one with no subject says so; mail from the mailbox to itself is its own
    assert.strictEqual(gmailOf.thread({ id: 't2', messages: [mail('d', 1, 'office@stays.test', 'x@y.co', 'draft', { labels: ['DRAFT'] })] }, 'office@stays.test'), null);
    assert.strictEqual(gmailOf.thread({ id: 't3', messages: [mail('n', 5, 'x@y.co', 'office@stays.test', 'hi', { subject: '' })] }, 'office@stays.test').title, '(no subject)');
    assert.strictEqual(gmailOf.thread({ id: 't4', messages: [mail('s', 5, 'office@stays.test', 'office@stays.test', 'intent to self')] }, 'office@stays.test').msgs[0].side, 'out');
    assert.strictEqual(gmailOf.thread(null, 'office@stays.test'), null);
  });

  // a Google that answers from a script
  const fake = script => { const asked = []; const fetch = async (url, init = {}) => { asked.push({ url: String(url), init }); const a = script(String(url), init, asked.length); return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body, text: async () => (a.body === undefined ? '' : JSON.stringify(a.body)) }; }; return { fetch, asked }; };
  const C = { clientId: '123456789012-abcdef0123456789.apps.googleusercontent.com', clientSecret: 'GOCSPX-abcdefghijklmnop' };

  await test('what a member types is checked for its shape, and the address they are sent to asks for reading and sending and a token to keep', () => {
    const g = gmailOf({ fetch: async () => { throw new Error('not asked'); } });
    assert.strictEqual(g.looksRight(C), '');
    assert.match(String(g.looksRight({ ...C, clientId: 'office@stays.test' })), /client ID/);
    assert.match(String(g.looksRight({ ...C, clientSecret: 'short' })), /client secret/);
    const u = new URL(g.signin.url(C, 'https://mench.com/api/pms/oauth', 'st.sig'));
    assert.strictEqual(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.deepStrictEqual(Object.fromEntries(u.searchParams), { client_id: C.clientId, redirect_uri: 'https://mench.com/api/pms/oauth', response_type: 'code', scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send', access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state: 'st.sig' });
    assert.ok(!u.href.includes(C.clientSecret));
    assert.strictEqual(new URL(g.signin.url(C, 'https://mench.com/api/pms/oauth', 'st.sig', 'office@stays.test')).searchParams.get('login_hint'), 'office@stays.test');      // signed in before: Google is told which mailbox
    assert.deepStrictEqual(g.back, [1, 7, 30]);
    assert.deepStrictEqual(g.asks.map(a => [a.born, !!a.secret]), [['ClientID', false], ['ClientSecret', true]]);
  });

  await test('a code is exchanged for tokens, a token is renewed with the one kept for it, and a refusal says why in Google\'s short word', async () => {
    const f = fake((url, init) => { const form = new URLSearchParams(init.body);
      if (form.get('grant_type') === 'authorization_code') return form.get('code') === 'good' ? { status: 200, body: { access_token: 'at1', refresh_token: 'rt1', expires_in: 3599 } } : { status: 400, body: { error: 'invalid_grant', error_description: 'Bad code for ' + form.get('client_secret') } };
      return form.get('refresh_token') === 'rt1' ? { status: 200, body: { access_token: 'at2', expires_in: 3599 } } : { status: 401, body: { error: 'invalid_client' } }; });
    const g = gmailOf({ fetch: f.fetch, now: () => 1000000 });
    const got = await g.signin.exchange(C, 'good', 'https://mench.com/api/pms/oauth');
    assert.deepStrictEqual(got, { token: 'at1', until: 1000000 + (3599 - 120) * 1000, refresh: 'rt1' });
    assert.strictEqual(f.asked[0].url, 'https://oauth2.googleapis.com/token');
    assert.strictEqual(new URLSearchParams(f.asked[0].init.body).get('redirect_uri'), 'https://mench.com/api/pms/oauth');
    await assert.rejects(() => g.signin.exchange(C, 'bad', 'https://mench.com/api/pms/oauth'), e => e instanceof PmsError && e.kind === 'pair' && !e.message.includes(C.clientSecret) && /Sign in with Google again/.test(e.message));
    assert.deepStrictEqual(await g.issue(C, { r: 'rt1' }), { token: 'at2', until: 1000000 + (3599 - 120) * 1000, refresh: '' });
    await assert.rejects(() => g.issue(C, { r: 'gone' }), e => e instanceof PmsError && e.kind === 'pair' && /client ID and secret/.test(e.message));
    // never signed in: nothing is asked of Google
    const n = f.asked.length;
    await assert.rejects(() => g.issue(C, null), e => e instanceof PmsError && /not signed in yet/.test(e.message));
    await assert.rejects(() => g.issue(C, { t: 'x' }), PmsError);
    assert.strictEqual(f.asked.length, n);
  });

  await test('a mailbox is read: which one it is, its threads a page at a time, a token renewed once when Google stops taking it', async () => {
    let renewed = 0;
    const f = fake((url, init) => { const u = new URL(url), auth = init.headers.authorization;
      if (auth === 'Bearer old') return { status: 401, body: { error: { message: 'expired' } } };
      if (u.pathname.endsWith('/users/me/profile')) return { status: 200, body: { emailAddress: 'Office@Stays.test', messagesTotal: 12, threadsTotal: 5 } };
      if (u.pathname.endsWith('/users/me/threads')) return u.searchParams.get('pageToken') ? { status: 200, body: { threads: [{ id: 't3', historyId: '30' }], resultSizeEstimate: 3 } } : { status: 200, body: { threads: [{ id: 't1', historyId: '10' }, { id: 't2', historyId: '20' }], nextPageToken: 'p2', resultSizeEstimate: 3 } };
      if (u.pathname.endsWith('/users/me/threads/t9')) return { status: 404, body: {} };
      return { status: 200, body: { id: u.pathname.split('/').pop(), historyId: '77', messages: [mail('m1', 1765200000000, 'ann@stays.test', 'office@stays.test', 'Hi')] } }; });
    const g = gmailOf({ fetch: f.fetch, gap: 0, sleep: async () => {}, now: () => 1765300000000 });
    const c = g.open({ lane: 'x', token: 'old', renew: async () => { renewed++; return 'new'; } });
    assert.deepStrictEqual(await g.account(c), { id: 'office@stays.test', name: 'office@stays.test', raw: { messagesTotal: 12, threadsTotal: 5 } });
    assert.strictEqual(renewed, 1);
    const pages = []; for await (const p of c.threadsSince(1765000000.9)) pages.push(p.rows.map(t => t.id));
    assert.deepStrictEqual(pages, [['t1', 't2'], ['t3']]);
    const first = f.asked.map(a => new URL(a.url)).find(u => u.pathname.endsWith('/threads') && !u.searchParams.get('pageToken'));
    assert.strictEqual(first.searchParams.get('q'), 'after:1765000000 -in:drafts');
    // new mail: the threads since a second, each with the stamp the list gives it
    assert.deepStrictEqual(await g.poll.changed(c, 1765000000), [{ id: 't1', stamp: '10' }, { id: 't2', stamp: '20' }, { id: 't3', stamp: '30' }]);
    assert.strictEqual(g.poll.every, 60000);
    // a preview counts and reads a few; an import reads each thread that Mench does not hold as the list describes it
    const k = g.kinds[0], ctx = { account: { id: 'office@stays.test' }, since: 1765000000000, known: async (born, id, stamp) => (id === 't2' && stamp === '20' ? 'same' : 'new') };
    const pre = await k.read(c, ctx);
    assert.strictEqual(pre.total, 3); assert.strictEqual(pre.exact, true); assert.strictEqual(pre.sample.length, 2);
    const rows = []; for await (const page of k.pull(c, ctx)) rows.push(...page.map(r => k.shape(r, ctx)));
    assert.deepStrictEqual(rows.map(r => [r.id, !!r.unchanged, r.msgs ? r.msgs.length : 0]), [['t1', false, 1], ['t2', true, 0], ['t3', false, 1]]);
    assert.strictEqual(rows[0].msgs[0].side, 'in');
    // one that was deleted between the list and the read is passed over when listing; read on its own it says so
    await assert.rejects(() => g.one.PMSEmails(c, ctx, 't9'), e => e instanceof PmsError && e.kind === 'missing');
    assert.ok(c.spent().requests > 5);
  });

  await test('the files of an email are handed over as bytes, in their order: none larger than may be kept is read, and one Google no longer gives is left out', async () => {
    const png = Buffer.from('\x89PNG a made-up picture', 'latin1'), asked = [], page = o => ({ ok: true, status: 200, body: [Buffer.from(JSON.stringify(o))], text: async () => JSON.stringify(o) });
    const g = gmailOf({ fetch: async url => { const u = new URL(url), id = u.pathname.split('/').pop(); asked.push(u.pathname.replace(/^.*\/users\/me/, ''));
      return id === 'A1' ? page({ size: png.length, data: png.toString('base64url') }) : id === 'BIG' ? page({ size: 9, data: 'x'.repeat(9000) }) : { ok: false, status: 404, text: async () => '{}' }; }, gap: 0, sleep: async () => {} });
    const c = g.open({ lane: 'f', token: 't' }), got = await g.files(c, [{ of: 'm4', at: 'A1', size: png.length }, { of: 'm4', at: 'HUGE', size: 5000 }, { of: 'm4', at: 'GONE', size: 10 }, { data: b64('dot'), size: 3 }, { data: '', size: 0 }, { of: 'm4', at: 'BIG', size: 9 }, null], { most: 1000 });
    assert.deepStrictEqual(got.map(f => (f ? String(f.bytes) : null)), [String(png), null, null, 'dot', null, null, null]);
    assert.deepStrictEqual(asked, ['/messages/m4/attachments/A1', '/messages/m4/attachments/GONE', '/messages/m4/attachments/BIG']);      // one that says it is too large is not asked for; one that is larger than it said is not read to its end
    const g2 = gmailOf({ fetch: async () => ({ ok: false, status: 401, text: async () => '{}' }), gap: 0, sleep: async () => {} });      // a sign-in that ended is said, and not passed over as a file that is gone
    await assert.rejects(() => g2.files(g2.open({ lane: 'g', token: 't' }), [{ of: 'm', at: 'A', size: 1 }], { most: 10 }), e => e instanceof PmsError && e.kind === 'pair');
  });

  await test('a thread is answered from Messages: one plain email in the same thread, to whoever wrote last at the address they want answers at, and to nobody who was only copied', async () => {
    const sent = [], h = (m, name, value) => { m.payload.headers.push({ name, value }); return m; };
    const first = h(mail('m1', 1000, 'Ann Guest <ann@stays.test>', 'office@stays.test', 'Can we come early?', { cc: 'Bo <bo@stays.test>' }), 'Message-ID', '<a1@stays.test>'), ours = h(mail('m2', 2000, 'office@stays.test', 'ann@stays.test', 'Yes.', { labels: ['SENT'] }), 'Message-ID', '<o2@stays.test>');
    const asks = h(h(mail('m3', 3000, 'Booking Desk <desk@stays.test>', 'office@stays.test', 'And parking?'), 'Message-ID', '<a3@stays.test>'), 'Reply-To', '"Ann, at home" <ann.home@stays.test>'), draft = mail('m4', 4000, 'office@stays.test', 'x@y.co', 'not sent', { labels: ['DRAFT'] });
    const threads = { t1: [ours, first, asks, draft], t2: [ours], t3: [mail('m9', 1, 'office@stays.test', 'office@stays.test', 'to myself', { labels: ['SENT'] })], t4: [h(first, 'X', 'y')] };
    const g = gmailOf({ fetch: async (url, o = {}) => { const u = new URL(url), json = b => ({ ok: true, status: 200, text: async () => JSON.stringify(b), json: async () => b }), id = u.pathname.split('/').pop();
      if (u.pathname.endsWith('/profile')) return json({ emailAddress: 'Office@Stays.test' });
      if (/\/threads\//.test(u.pathname)) return threads[id] ? json({ id, messages: threads[id] }) : { ok: false, status: 404, text: async () => '{}' };
      if (u.pathname.endsWith('/messages/send')) { sent.push(JSON.parse(o.body)); return json({ id: 'sent' + sent.length, threadId: sent[sent.length - 1].threadId }); }
      return { ok: false, status: 404, text: async () => '{}' }; }, gap: 0, sleep: async () => {}, now: () => 1765200000000 });
    const A = g.answers, c = g.open({ lane: 'a', token: 't' }), raw = i => Buffer.from(sent[i].raw, 'base64url').toString('utf8');
    assert.deepStrictEqual([A.born, A.ways().map(w => w.key)], ['PMSEmails', ['email']]);
    const got = await A.send(c, 't1', { text: 'There is a spot behind the house.\r\nSee you then.  ' });
    assert.deepStrictEqual(got, { id: 'sent1', at: '2025-12-08T13:20:00.000Z', way: { key: 'email' }, to: [{ email: 'ann.home@stays.test', name: 'Ann, at home' }] });
    assert.strictEqual(sent[0].threadId, 't1'); assert.match(raw(0), /^To: "Ann, at home" <ann\.home@stays\.test>\r\nSubject: Re: Early check-in\?\r\nIn-Reply-To: <a3@stays\.test>\r\nReferences: <a3@stays\.test>\r\n/); assert.ok(!/bo@stays|desk@stays|Cc:/.test(raw(0)));
    assert.strictEqual(Buffer.from(raw(0).split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8'), 'There is a spot behind the house.\nSee you then.');
    // where the mailbox alone wrote so far, it goes to whom its last email went; where nobody can be answered, nothing is sent; a thread the mailbox no longer has says so
    assert.deepStrictEqual((await A.send(c, 't2', { text: 'One more thing.' })).to, [{ email: 'ann@stays.test', name: '' }]); assert.match(raw(1), /^To: ann@stays\.test\r\nSubject: Re: Early check-in\?\r\nIn-Reply-To: <o2@stays\.test>/);
    threads.t5 = [h(mail('m7', 5, 'José Ñu <jose@stays.test>', 'office@stays.test', 'Hola'), 'Message-ID', '<j7@stays.test>')]; await A.send(c, 't5', { text: 'Hola, José.' }); assert.match(raw(2), /^To: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?= <jose@stays\.test>\r\n/); sent.pop();      // (a name with other letters is written as a header takes it)
    await assert.rejects(() => A.send(c, 't3', { text: 'Hello?' }), e => e instanceof PmsError && e.kind === 'asked'); await assert.rejects(() => A.send(c, 't8', { text: 'Hello?' }), e => e instanceof PmsError && e.kind === 'missing'); assert.strictEqual(sent.length, 2);
    // what was sent is written into the thread as the member's own, under the number Google gave it, so the mailbox's own word of it later finds it written
    const rec = A.said('t1', got, { text: 'There is a spot behind the house.', who: 'Sam', entity: 7, to: 55 });
    assert.deepStrictEqual([rec.id, rec.title, rec.fields, rec.msgs.length, rec.msgs[0].id, rec.msgs[0].side, rec.msgs[0].from, rec.msgs[0].to, rec.msgs[0].files], ['t1', '', { ConversationID: 't1' }, 1, 'sent1', 'out', { entity: 7 }, [{ entity: 55 }], []]);
    assert.strictEqual(rec.msgs[0].text, '[2025-12-08 13:20 UTC · To Ann, at home <ann.home@stays.test> · Email]\nThere is a spot behind the house.');
    assert.deepStrictEqual(A.said('t1', got, { text: 'x', entity: 7, to: 0 }).msgs[0].to, [{ email: 'ann.home@stays.test', name: 'Ann, at home' }]);      // nobody on Mench yet: found by their address, as the import finds whoever wrote
    // a line that is not for the other side is handed the same record, with no way and nobody it went to: Messages words its first line itself
    assert.match(A.said('t1', { id: 'mench:1', at: '2026-01-01T10:00:00.000Z', way: { key: '' } }, { text: 'Ask Bo first', entity: 7, to: 0 }).msgs[0].text, /^\[2026-01-01 10:00 UTC · To nobody named · Email\]\nAsk Bo first$/);
  });

  await test('a mailbox Google will not open says what to do about it', async () => {
    const g = gmailOf({ fetch: fake(() => ({ status: 403, body: { error: { message: 'Gmail API has not been used in project' } } })).fetch, gap: 0, sleep: async () => {} });
    await assert.rejects(() => g.open({ lane: 'y', token: 't' }).profile(), e => e instanceof PmsError && e.kind === 'refused' && /Gmail API has to be switched on/.test(e.message));
    const g2 = gmailOf({ fetch: fake(() => ({ status: 401, body: {} })).fetch, gap: 0, sleep: async () => {} });
    await assert.rejects(() => g2.open({ lane: 'z', token: 't' }).profile(), e => e instanceof PmsError && e.kind === 'pair');
    const g3 = gmailOf({ fetch: async () => { throw new Error('down'); }, gap: 0, sleep: async () => {} });
    await assert.rejects(() => g3.open({ lane: 'w', token: 't' }).profile(), e => e instanceof PmsError && e.kind === 'network');
  });

  await test('an email is proposed, not sent: checked, its reply headers taken from the thread, and sent once as one plain message', async () => {
    const sent = [];
    const first = mail('m1', 1000, 'Ann Guest <ann@stays.test>', 'office@stays.test', 'Can we come early?');
    first.payload.headers.push({ name: 'Message-ID', value: '<a1@stays.test>' });
    const g = gmailOf({ fetch: async (url, o = {}) => { const u = new URL(url), json = b => ({ ok: true, status: 200, text: async () => JSON.stringify(b), json: async () => b });
      if (u.pathname.endsWith('/profile')) return json({ emailAddress: 'office@stays.test' });
      if (u.pathname.endsWith('/threads/t1')) return json({ id: 't1', messages: [first] });
      if (u.pathname.endsWith('/messages/send')) { sent.push(JSON.parse(o.body)); return json({ id: 'sent1', threadId: 't1' }); }
      return { ok: false, status: 404, text: async () => '{}' }; }, gap: 0, sleep: async () => {} });
    const act = k => g.acts.find(a => a.key === k), c = g.open({ lane: 's', token: 't' });
    assert.ok(act('send_email').plan && !act('search_mail').plan && !act('read_thread').plan && g.sends.PMSEmails);
    await assert.rejects(() => act('send_email').plan(c, { to: 'not an address', body: 'Hi' }), e => e instanceof PmsError && e.kind === 'asked');
    await assert.rejects(() => act('send_email').plan(c, { to: 'ann@stays.test', body: '' }), e => e instanceof PmsError && e.kind === 'asked');
    const p = await act('send_email').plan(c, { to: 'Ann Guest <ann@stays.test>', thread: 't1', body: 'Yes, 1pm works.\nSee you then.' });
    assert.strictEqual(sent.length, 0, 'planning sends nothing');
    assert.strictEqual(p.on, 'office@stays.test');
    assert.strictEqual(p.with.subject, 'Re: Early check-in?');
    assert.strictEqual(p.with.reply, '<a1@stays.test>');
    assert.ok(p.shows[0].lines.includes('Subject: Re: Early check-in?') && p.shows[0].lines.includes('Yes, 1pm works.'));
    // a header cannot be smuggled in through a subject
    const bad = await act('send_email').plan(c, { to: 'ann@stays.test', subject: 'Hi\r\nBcc: x@evil.test', body: 'Hi' });
    const did = await act('send_email').run(c, p.with);
    await act('send_email').run(c, bad.with);
    assert.strictEqual(sent.length, 2);
    assert.strictEqual(sent[0].threadId, 't1');
    assert.match(did.said, /ann@stays\.test/);
    const raw = Buffer.from(sent[0].raw, 'base64url').toString('utf8'), raw2 = Buffer.from(sent[1].raw, 'base64url').toString('utf8');
    assert.ok(raw.startsWith('To: "Ann Guest" <ann@stays.test>\r\n'));
    assert.ok(raw.includes('\r\nIn-Reply-To: <a1@stays.test>\r\n'));
    assert.strictEqual(Buffer.from(raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8'), 'Yes, 1pm works.\nSee you then.');
    assert.ok(!/\r\nBcc:/i.test(raw2), 'no header smuggled in');
  });

  await test('a mailbox signed in to before sending was asked for is told to sign in again', async () => {
    const g = gmailOf({ fetch: async () => ({ ok: false, status: 403, text: async () => JSON.stringify({ error: { message: 'Request had insufficient authentication scopes.', details: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }] } }) }), gap: 0, sleep: async () => {} });
    await assert.rejects(() => g.open({ lane: 'q', token: 't' }).send('eA', ''), e => e instanceof PmsError && e.kind === 'refused' && /sign in with Google again/.test(e.message));
  });

  console.log(passed + ' gmail tests passed');
})();
