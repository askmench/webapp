// Tests for apps/43017.js. Run: node apps/43017.test.js
// Guesty is stood in for by a function that answers as Guesty does, and time by a clock that only moves when the code
// under test sleeps, so the pacing can be measured to the millisecond without waiting for it.
'use strict';
const assert = require('assert');
const guesty = require('./43017');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// a clock that moves only when something sleeps
function clock() { let t = 1700000000000; return { now: () => t, sleep: async ms => { t += Math.max(0, Math.ceil(ms)); } }; }
// an answer as fetch gives one
const answer = (status, body, headers = {}) => ({ status, headers: { get: k => headers[String(k).toLowerCase()] ?? null }, text: async () => typeof body === 'string' ? body : JSON.stringify(body) });
// a stand-in for Guesty: `routes` answers a path, and every call is noted with the time it started at
function stub(c, routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url), call = { at: c.now(), path: u.pathname, query: Object.fromEntries(u.searchParams), method: init.method || 'GET', auth: (init.headers || {}).authorization || '', body: init.body || '' };
    calls.push(call);
    const r = await routes(call, calls.length);
    return r || answer(404, { error: 'not found' });
  };
  return { fetch, calls };
}

(async () => {
  await test('a pair is exchanged for a token that is used until an hour before it ends', async () => {
    const c = clock(), s = stub(c, call => call.path === '/oauth2/token' ? answer(200, { token_type: 'Bearer', expires_in: 86400, access_token: 'T1' }) : null);
    const g = guesty({ fetch: s.fetch, ...c }), got = await g.issue({ clientId: 'abcDEF1234567890', clientSecret: 'x'.repeat(64) });
    assert.strictEqual(got.token, 'T1');
    assert.strictEqual(got.until, c.now() + (86400 - 3600) * 1000);
    const sent = new URLSearchParams(s.calls[0].body);
    assert.strictEqual(s.calls[0].method, 'POST');
    assert.deepStrictEqual([sent.get('grant_type'), sent.get('scope'), sent.get('client_id')], ['client_credentials', 'open-api', 'abcDEF1234567890']);
  });

  await test('a pair Guesty does not accept is said so, and so is a pair with no token left today', async () => {
    const c = clock();
    const no = guesty({ fetch: stub(c, () => answer(401, { error: 'invalid_client' })).fetch, ...c });
    await assert.rejects(no.issue({ clientId: 'abcDEF1234567890', clientSecret: 'x'.repeat(64) }), e => e.kind === 'pair' && /did not accept/.test(e.message));
    const spent = guesty({ fetch: stub(c, () => answer(429, { error: 'too many' }, { 'ratelimit-reset': '7200' })).fetch, ...c });
    await assert.rejects(spent.issue({ clientId: 'abcDEF1234567890', clientSecret: 'x'.repeat(64) }), e => e.kind === 'tokens' && /five tokens a day/.test(e.message) && /2 hours/.test(e.message));
  });

  await test('what does not look like a pair is refused before Guesty is asked', async () => {
    const g = guesty({ fetch: async () => { throw new Error('asked'); } });
    assert.ok(g.looksRight({ clientId: 'no spaces allowed', clientSecret: 'x'.repeat(64) }));
    assert.ok(g.looksRight({ clientId: 'abcDEF1234567890', clientSecret: 'short' }));
    assert.strictEqual(g.looksRight({ clientId: '0oaEXAMPLEexample5d7', clientSecret: 'Ab_9-'.repeat(13) }), '');
  });

  await test('requests to one account start a second apart, however fast they are asked for', async () => {
    const c = clock(), s = stub(c, () => answer(200, { results: [] }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' });
    await Promise.all([1, 2, 3, 4, 5].map(i => client.get('/listings', { skip: i })));
    const at = s.calls.map(x => x.at);
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 1000, 'request ' + i + ' started ' + (at[i] - at[i - 1]) + ' ms after the one before');
    assert.strictEqual(client.spent().requests, 5);
    assert.strictEqual(s.calls[0].auth, 'Bearer T');
  });

  await test('two accounts have a lane each, and one account has one lane however it is opened', async () => {
    const c = clock(), s = stub(c, () => answer(200, {}));
    const g = guesty({ fetch: s.fetch, ...c }), a = g.open({ lane: 'a', token: 'A' }), again = g.open({ lane: 'a', token: 'A' }), b = g.open({ lane: 'b', token: 'B' });
    await a.get('/x'); await b.get('/x');
    assert.strictEqual(s.calls[1].at - s.calls[0].at, 0, 'another account does not wait for this one');
    await again.get('/x');
    assert.ok(s.calls[2].at - s.calls[0].at >= 1000, 'the same account waits, whoever asks');
  });

  await test('after a 429 the lane stands still for as long as Guesty says, then the request is asked again', async () => {
    const c = clock(), s = stub(c, (call, n) => n === 1 ? answer(429, { error: 'slow down' }, { 'retry-after': '7' }) : answer(200, { ok: true }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' });
    assert.deepStrictEqual(await client.get('/listings'), { ok: true });
    assert.ok(s.calls[1].at - s.calls[0].at >= 7000, 'waited ' + (s.calls[1].at - s.calls[0].at) + ' ms');
    assert.strictEqual(client.spent().limited, 1);
  });

  await test('with little left of the minute, the lane waits for some of it to come back', async () => {
    const c = clock(), s = stub(c, (call, n) => answer(200, {}, { 'x-ratelimit-remaining-minute': n === 1 ? '3' : '90' }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' });
    await client.get('/a'); await client.get('/b');
    assert.ok(s.calls[1].at - s.calls[0].at >= 5000);
  });

  await test('a token Guesty stops taking is renewed once, and only once', async () => {
    const c = clock(); let renewals = 0;
    const s = stub(c, call => call.auth === 'Bearer NEW' ? answer(200, { ok: 1 }) : answer(401, { error: 'expired' }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'OLD', renew: async () => { renewals++; return 'NEW'; } });
    assert.deepStrictEqual(await client.get('/x'), { ok: 1 });
    assert.strictEqual(renewals, 1);
    const dead = stub(c, () => answer(401, { error: 'no' })), still = guesty({ fetch: dead.fetch, ...c }).open({ lane: 'z', token: 'OLD', renew: async () => 'ALSO OLD' });
    await assert.rejects(still.get('/x'), e => e.kind === 'pair' && e.status === 401);
    assert.strictEqual(dead.calls.length, 2, 'asked twice: once, and once with the renewed token');
  });

  await test('a list an account is not offered is refused, not retried', async () => {
    const c = clock(), s = stub(c, () => answer(403, { error: 'add-on' }));
    await assert.rejects(guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' }).get('/users'), e => e.kind === 'refused');
    assert.strictEqual(s.calls.length, 1);
  });

  await test('a server error is tried again, a few times', async () => {
    const c = clock(), s = stub(c, (call, n) => n < 3 ? answer(502, 'bad gateway') : answer(200, { fine: true }));
    assert.deepStrictEqual(await guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' }).get('/x'), { fine: true });
    assert.strictEqual(s.calls.length, 3);
  });

  await test('a list is read page by page, by skip and limit, until a short page', async () => {
    const c = clock(), all = Array.from({ length: 250 }, (_, i) => ({ _id: 'r' + i }));
    const s = stub(c, call => answer(200, { results: all.slice(Number(call.query.skip), Number(call.query.skip) + Number(call.query.limit)), count: all.length }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' }), seen = [];
    for await (const page of client.pages('/listings', { fields: '_id' })) seen.push(...page.rows.map(r => r._id));
    assert.strictEqual(seen.length, 250);
    assert.deepStrictEqual(s.calls.map(x => x.query.skip), ['0', '100', '200']);
    assert.strictEqual(s.calls[0].query.fields, '_id');
  });

  await test('a list that says it has no more is not asked again', async () => {
    const c = clock(), s = stub(c, () => answer(200, { results: Array.from({ length: 100 }, (_, i) => ({ reservationId: i })), pagination: { skip: 0, limit: 100, hasMore: false } }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' }); let pages = 0;
    for await (const page of client.pages('/reservations-v3/search')) { pages++; assert.strictEqual(page.last, true); }
    assert.strictEqual(pages, 1);
  });

  await test('a list that pages by cursor is followed to its end', async () => {
    const c = clock(), s = stub(c, call => answer(200, { status: 200, data: call.query.cursorAfter === 'c2' ? { conversations: [{ _id: 5 }], cursor: { after: '' } } : call.query.cursorAfter === 'c1' ? { conversations: [{ _id: 3 }, { _id: 4 }], cursor: { after: 'c2' } } : { conversations: [{ _id: 1 }, { _id: 2 }], cursor: { after: 'c1' } } }));
    const client = guesty({ fetch: s.fetch, ...c }).open({ lane: 'a', token: 'T' }), seen = [];
    for await (const page of client.cursor('/communication/conversations', {}, { list: d => d.conversations })) seen.push(...page.rows.map(r => r._id));
    assert.deepStrictEqual(seen, [1, 2, 3, 4, 5]);
  });

  await test('a whole number too large for JavaScript is kept exact, and text that looks like one is left alone', async () => {
    const got = guesty.parse('{"id":1234567890123456789,"note":"call 12345678901234567890 now","n":42,"price":1234567890123456.5}');
    assert.strictEqual(got.id, '1234567890123456789');
    assert.strictEqual(got.note, 'call 12345678901234567890 now');
    assert.strictEqual(got.n, 42);
    assert.strictEqual(typeof got.price, 'number');
  });

  await test('a preview counts each kind its own way, and leaves a guest\'s passport and identity numbers unasked', async () => {
    const c = clock(), page = (rows, more = {}) => answer(200, { results: rows, ...more });
    const s = stub(c, call => {
      const p = call.path.replace('/v1', '');
      if (p === '/accounts/me') return answer(200, { _id: 'acc1', name: 'Test Stays' });
      if (p === '/listings') return call.query.active === 'false' ? page([{ _id: 'l3' }], { count: 1 }) : page([{ _id: 'l1' }, { _id: 'l2' }], { count: 2 });       // inactive ones only when asked
      if (p === '/guests-crud') return answer(200, { results: [{ id: 'g1' }], total: 812 });
      if (p === '/reservations-v3/search') return answer(200, { results: Array.from({ length: Number(call.query.skip) === 0 ? 100 : 37 }, () => ({})), pagination: { hasMore: Number(call.query.skip) === 0 } });
      if (p === '/communication/conversations') return answer(200, { data: { count: 64, conversations: [{ _id: 'c1' }], cursor: { after: '' } } });
      if (p === '/users') return answer(403, { error: 'Missing account_id' });
      if (p === '/listings/tags') return answer(200, ['A', 'B', 'C']);
      return null;
    });
    const g = guesty({ fetch: s.fetch, ...c }), client = g.open({ lane: 'a', token: 'T' }), account = await g.account(client), read = async born => g.kinds.find(k => k.born === born).read(client, { account });
    assert.deepStrictEqual([account.id, account.name], ['acc1', 'Test Stays']);
    const listings = await read('Listings');
    assert.deepStrictEqual([listings.total, listings.note], [3, '2 active, 1 not']);
    assert.deepStrictEqual([(await read('Guests')).total, (await read('Reservations')).total, (await read('Conversations')).total, (await read('ListingTags')).total], [812, 137, 64, 3]);
    await assert.rejects(read('TeamUsers'), e => e.kind === 'refused');
    const asked = s.calls.find(x => x.path.endsWith('/guests-crud')).query.columns;
    assert.ok(!/passport|identity/i.test(asked) && /guestEmail/.test(asked));
    assert.strictEqual(new Set(g.kinds.map(k => k.born)).size, g.kinds.length);
  });

  await test('where a listing stands on each booking site is read in Guesty\'s own word, one line a site, and told once to the log', async () => {
    const notes = [], g = guesty({ note: m => notes.push(m) }), shape = g.kinds.find(k => k.born === 'Listings').shape;
    const l = { _id: 'l9', title: 'Cynthia B', active: true, isListed: true, integrations: [
      { _id: 'i1', platform: 'hopper', hopper: { status: 'ACTIVE', cancellationPolicy: 'x', currency: 'USD' } },
      { _id: 'i2', platform: 'airbnb2', airbnb2: { status: 'COMPLETED', approvalStatus: 'APPROVED', id: '123' }, externalUrl: 'https://www.airbnb.com/rooms/123' },
      { _id: 'i3', platform: 'homeaway2', homeaway2: { status: 'pending review' } },
      { _id: 'i4', platform: 'bookingCom', bookingCom: { status: { nested: 'no' } } },        // a status that is no word is left out
      { _id: 'i5', platform: 'hopper', hopper: { status: 'INACTIVE' } }, { _id: 'i6', platform: 'airbnb', airbnb: { status: 'COMPLETED' } }] };      // two connections to one site: each word is kept, once
    const f = shape(l).fields;
    // Airbnb's approval is kept beside its status: Channels reads the best of the two
    assert.strictEqual(f.ChannelStatus, 'hopper: ACTIVE, INACTIVE\nAirbnb: COMPLETED, APPROVED\nVrbo: pending review');
    assert.strictEqual(f.Active, true);
    assert.strictEqual(shape({ _id: 'l8', integrations: [] }).fields.ChannelStatus, undefined);      // a listing on no site says nothing
    shape(l);
    assert.deepStrictEqual(notes.filter(m => /state, as Guesty words it/.test(m)).map(m => m.split(': ').slice(1).join(': ')), ['hopper: ACTIVE', 'Airbnb: COMPLETED', 'Airbnb: APPROVED', 'Vrbo: pending review', 'hopper: INACTIVE']);      // each pair once
  });

  await test('both ways: a change is sent as Guesty takes it, a call is told from a forgery, and says what to read again', async () => {
    const crypto = require('crypto'), c = clock(), sent = [];
    const g = guesty({ now: c.now, sleep: c.sleep, fetch: async (url, o = {}) => { sent.push({ url, method: o.method || 'GET', body: o.body ? JSON.parse(o.body) : undefined }); return { status: 200, headers: { get: () => null }, text: async () => '{}' }; } });
    const cl = g.open({ lane: 'both', token: 't' });
    await g.writes.Listings.send(cl, 'abc', { Title: 'New', Summary: '', CheckInTime: '16:00', CleaningFee: '119.50', MinNights: '3', City: 'Nowhere' });
    assert.strictEqual(sent.length, 1);
    assert.strictEqual(sent[0].method, 'PUT');
    assert.ok(/\/listings\/abc$/.test(sent[0].url));
    assert.deepStrictEqual(sent[0].body, { title: 'New', publicDescription: { summary: '' }, defaultCheckInTime: '16:00', prices: { cleaningFee: 119.5 }, terms: { minNights: 3 } });      // only what Guesty takes: a field it does not is left out
    assert.strictEqual(g.writes.Listings.fields.length, 22);
    // an address goes to where Guesty keeps it with its place on the map, asked for anew. The unit stays, and what is shown before a booking follows only where it was the same address
    const place = (full, lat, more = {}) => ({ full, street: 'Ash Street', city: 'Vancouver', location: { lat, lng: -123 }, ...more }), moved = async (was, found, set = { Address: '12 Ash Street', Nickname: 'Ash' }) => { const did = [];
      const m = guesty({ now: c.now, sleep: c.sleep, fetch: async (url, o = {}) => { const p = new URL(url).pathname.replace('/v1', ''), how = o.method || 'GET'; if (how !== 'GET' && p !== '/address/geocode') did.push([p, JSON.parse(o.body)]); return { status: 200, headers: { get: () => null }, text: async () => JSON.stringify(p === '/address/geocode' ? { address: found } : how === 'GET' ? was : {}) }; } });
      await m.writes.Listings.send(m.open({ lane: 'at', token: 't' }), 'l1', set); return did; };
    const next = place('12 Ash Street', 50, { zipcode: 'V5Y', apartment: '4B' }), was = place('10 Ash Street', 49, { zipcode: 'V5Z', apartment: '4B' }), found = place('12 Ash St, Vancouver, Canada', 50, { zipcode: 'V5Y', state: null });
    assert.deepStrictEqual(await moved({ address: was, publishedAddress: was, isPublishedAddressEnabled: true }, found), [['/address/l1/update', { address: next, publishedAddress: next, isPublishedAddressEnabled: true }], ['/listings/l1', { nickname: 'Ash' }]]);
    assert.deepStrictEqual((await moved({ address: was, publishedAddress: place('Near the park', 48) }, found, { Address: '12 Ash Street' }))[0][1], { address: next, publishedAddress: place('Near the park', 48), isPublishedAddressEnabled: false });
    await assert.rejects(moved({ address: was }, { full: 'x' }), e => e.status === 400, 'no such place: nothing is sent');
    const secret = 'whsec_' + Buffer.from('a key of this address alone').toString('base64'), raw = JSON.stringify({ event: 'reservation.updated.v2', data: { reservationId: 'r1', confirmationCode: 'HM1', createdAt: '2026-01-01T00:00:00.000Z' } });
    const sign = (id, stamp, body, key = secret) => 'v1,' + crypto.createHmac('sha256', Buffer.from(key.replace(/^whsec_/, ''), 'base64')).update(id + '.' + stamp + '.' + body).digest('base64');
    const stamp = String(Math.floor(c.now() / 1000));
    assert.strictEqual(g.hooks.signed(secret, { 'svix-id': 'm1', 'svix-timestamp': stamp, 'svix-signature': 'v1,AAAA ' + sign('m1', stamp, raw) }, raw), 'm1');
    assert.strictEqual(g.hooks.signed(secret, { 'svix-id': 'm1', 'svix-timestamp': stamp, 'svix-signature': sign('m1', stamp, raw + ' ') }, raw), null);      // another body
    assert.strictEqual(g.hooks.signed(secret, { 'svix-id': 'm1', 'svix-timestamp': stamp, 'svix-signature': sign('m1', stamp, raw, 'whsec_' + Buffer.from('someone else').toString('base64')) }, raw), null);
    assert.strictEqual(g.hooks.signed(secret, { 'svix-id': 'm1', 'svix-timestamp': String(Number(stamp) - 301), 'svix-signature': sign('m1', String(Number(stamp) - 301), raw) }, raw), null);      // too long ago
    assert.strictEqual(g.hooks.signed(secret, { 'svix-timestamp': stamp, 'svix-signature': sign('', stamp, raw) }, raw), null);
    assert.deepStrictEqual(g.hooks.route(JSON.parse(raw)), [{ born: 'Reservations', id: 'r1', hint: { code: 'HM1', createdAt: '2026-01-01T00:00:00.000Z' } }]);
    // a message: the conversation, the booking and the guest it names, and what the call says of them, kept small
    const said = g.hooks.route({ event: 'reservation.messageSent', reservationId: 'r2', conversation: { _id: 'c1', guestId: 'g1', conversationWith: 'Guest', thread: [{ body: 'never kept' }], meta: { guestName: 'Ana Lima', reservations: [{ _id: 'r2', confirmationCode: 'HM2' }] } } });
    assert.deepStrictEqual([said.length, said[0].born, said[0].id, said[0].hint.reservation, said[0].hint.guest, said[0].hint.said.meta.guest.fullName], [1, 'Conversations', 'c1', 'r2', 'g1', 'Ana Lima']);
    assert.ok(!/never kept/.test(JSON.stringify(said)));
    // an inquiry: Guesty names no booking beside it, and the conversation says which one it is about
    assert.strictEqual(g.hooks.route({ event: 'reservation.messageReceived', conversation: { _id: 'c2', guestId: 'g2', meta: { reservations: [{ _id: 'r9' }] } } })[0].hint.reservation, 'r9');
    // the owners' inbox calls by the same name: not brought in, and said why
    const owner = g.hooks.route({ event: 'reservation.messageReceived', conversation: { _id: 'c3', conversationWith: 'Owner' } });
    assert.deepStrictEqual([owner.length, owner.why], [0, 'owner']);
    assert.deepStrictEqual(g.hooks.route({ event: 'listing.updated', listing: { _id: 'l1' } }), [{ born: 'Listings', id: 'l1' }, { born: 'PMSLicenses', id: 'l1' }]);      // and its license, read by itself
    assert.deepStrictEqual(g.hooks.route({ event: 'guest-folio.updated', data: { reservationId: 'r3' } }).map(x => x.born + ':' + x.id), ['Reservations:r3']);
    // what was deleted there: said as gone, and never as a record to read
    assert.deepStrictEqual(g.hooks.route({ event: 'listing.removed', listing: { _id: 'l1' } }), [{ born: 'Listings', id: 'l1', gone: true }]);
    assert.deepStrictEqual(g.hooks.route({ event: 'guest.deleted', guest: { _id: 'g1' }, by: {} }), [{ born: 'Guests', id: 'g1', gone: true }]);
    assert.deepStrictEqual(g.hooks.route({ event: 'task.deleted', task: { _id: 't1' } }), [{ born: 'PMSTasks', id: 't1', gone: true }]);
    assert.deepStrictEqual(g.hooks.route({ event: 'task.updated', task: { _id: 't1' } }), [{ born: 'PMSTasks', id: 't1' }]);
    for (const e of ['listing.removed', 'guest.deleted', 'task.deleted']) assert.ok(g.hooks.events.includes(e), e);
    assert.deepStrictEqual(g.hooks.route({ event: 'something.else' }), []);
  });

  await test('an inquiry no call told of is found: its booking among the newest or by its id, its conversation by its own id', async () => {
    const c = clock(), R = '/v1/reservations-reports/reservations/search', V = '/v1/reservations-v3/search', C = '/v1/communication/conversations';
    const news = [{ reservationId: 'r1', confirmationCode: 'HM1', money: { hostPayout: 1 } }], old = { reservationId: 'r2', confirmationCode: 'HM2', money: { hostPayout: 2 } };
    const s = stub(c, call => call.path === R ? answer(200, { results: call.query['filter[confirmationCode]'] === 'HM2' ? [old] : call.query['filter[confirmationCode]'] ? [] : call.query.sort === '-createdAt' ? news : [] })
      : call.path === V ? answer(200, { results: { r2: [{ reservationId: 'r2', confirmationCode: 'HM2' }], r3: [{ reservationId: 'r3', confirmationCode: 'HM3' }] }[call.query['filter[reservationId]']] || [] })
      : call.path === C ? answer(200, { data: { conversations: /r8/.test(call.query.filters) ? [{ _id: 'c8', state: { read: true } }, { _id: 'c9' }] : [] } })
      : call.path === '/v1/guests-crud/g7' ? answer(200, { _id: 'g7', fullName: 'Ana of g7' })
      : call.path === C + '/c7' ? answer(200, { status: 200, data: { _id: 'c7', meta: { guest: { _id: 'g7' }, reservations: [{ _id: 'r7' }] } } })
      : call.path === C + '/c7/posts' || call.path === C + '/c8/posts' ? answer(200, { data: { posts: [{ _id: 'p1', createdAt: '2026-12-22T10:00:00.000Z', sentBy: 'guest', body: 'Is it free?' }] } }) : null);
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'i', token: 'T' }), book = async (id, hint = {}) => { const got = await g.one.Reservations(cl, {}, id, hint); return [got && got.reservationId, !!(got && got.money), hint.tried]; };
    // named by its id alone: among the newest first, one request; else by its id, whose code finds it with its money; else as the plain list gives it
    assert.deepStrictEqual(await book('r1'), ['r1', true, ['newest']]);
    assert.strictEqual(s.calls.length, 1);
    assert.deepStrictEqual(await book('r2'), ['r2', true, ['newest', 'id', 'code-of-id']]);
    assert.deepStrictEqual(await book('r3'), ['r3', false, ['newest', 'id', 'code-of-id']]);
    assert.deepStrictEqual(await book('r4'), [null, false, ['newest', 'id']]);
    assert.deepStrictEqual((await book('r2', { code: 'HM2' }))[2], ['code']);
    // a conversation: by its booking where the list has it, else by its own id, with the name the call gave where the answer leaves it out
    const talk = async (id, hint) => { const got = await g.one.Conversations(cl, {}, id, hint); return got && g.kinds.find(k => k.born === 'Conversations').shape(got); };
    const a = { reservation: 'r8', guest: 'g8' }, one = await talk('c8', a);
    assert.deepStrictEqual([one.id, one.msgs.length, a.tried], ['c8', 1, ['booking']]);
    const b = { reservation: 'r7', guest: 'g7', said: { meta: { guest: { _id: 'g7', fullName: 'Ana Lima' }, reservations: [{ _id: 'r7' }] } } }, two = await talk('c7', b);
    assert.deepStrictEqual([two.id, two.title, two.links.Reservations, two.links.Guests, two.msgs.length, b.tried], ['c7', 'Conversation with Ana Lima', ['r7'], ['g7'], 1, ['booking', 'id']]);
    // ...and the guest's own name where whoever asked knew none, so that no conversation is called after nobody
    const c7 = s.calls.length, bare = await talk('c7', {}); assert.deepStrictEqual([bare.title, s.calls.slice(c7).map(x => x.path.split('/').slice(-2).join('/'))], ['Conversation with Ana of g7', ['conversations/c7', 'guests-crud/g7', 'c7/posts']]);
    // one Guesty gives no way at all is not made up from the call, until it is asked for the last time
    const d = { guest: 'g5', said: { meta: { guest: { _id: 'g5', fullName: 'Bo' }, reservations: [{ _id: 'r5' }] } } };
    assert.strictEqual(await g.one.Conversations(cl, {}, 'c5', { ...d }), null);
    assert.deepStrictEqual((await talk('c5', { ...d, last: true })).links.Reservations, ['r5']);
  });

  await test('a record is taken for deleted only where Guesty, asked for it by its id, has none', async () => {
    const c = clock(), s = stub(c, call => call.path === '/v1/listings/l1' ? answer(200, { _id: 'l1' }) : call.path === '/v1/guests-crud/g1' ? answer(200, {}) : call.path === '/v1/listings/l3' ? answer(500, 'down') : call.path === '/v1/reservations-v3/search' ? answer(200, { results: call.query['filter[reservationId]'] === 'r1' ? [{ reservationId: 'r1' }] : [] })
      : call.path === '/v1/reservations-v3' ? answer(200, call.query.reservationIds === 'r2' ? [{ _id: 'r2' }] : []) : null);
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'g', token: 'T' }), T = g.there;
    assert.deepStrictEqual([await T.Listings(cl, 'l1'), await T.Listings(cl, 'l2'), await T.Guests(cl, 'g1'), await T.Guests(cl, 'g2')], [true, false, undefined, false]);
    await assert.rejects(T.Listings(cl, 'l3'), e => e.status === 500);      // no answer is no answer
    assert.deepStrictEqual([await T.Reservations(cl, 'r1'), await T.Reservations(cl, 'r2'), await T.Reservations(cl, 'r3')], [true, true, false]);      // a booking: both ways have to have none
  });

  await test('a subscription made before is given the calls the site follows now, and the site is told where Guesty holds none', async () => {
    const c = clock(), url = 'https://site.example/api/pms/hook/abc', held = [{ _id: 'w1', url, events: ['guest.created'] }, { _id: 'w2', url: 'https://other.example/x', events: [] }];
    const s = stub(c, call => call.path === '/v1/webhooks' && call.method === 'GET' ? answer(200, held) : call.method === 'PUT' ? (held[0].events = JSON.parse(call.body).events, answer(200, held[0])) : null);
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'w', token: 'T' });
    assert.strictEqual(await g.hooks.again(cl, 'w1', url), true);
    assert.deepStrictEqual([s.calls.map(x => x.method).join(' '), held[0].events.length], ['GET PUT', g.hooks.events.length]);
    assert.strictEqual(await g.hooks.again(cl, 'w1', url), true);
    assert.strictEqual(s.calls.length, 3, 'one that has them all is asked for nothing');
    held[0].events = ['guest.created'];
    assert.strictEqual(await g.hooks.again(cl, 'w1', url, true), true);
    assert.strictEqual(s.calls.length, 4, 'where nothing new is asked for, it is only looked whether it is there');
    assert.strictEqual(await g.hooks.again(cl, 'w2', url), null, 'one for another address is left alone');
    assert.strictEqual(await g.hooks.again(cl, 'w9', url), false);
    assert.ok(!s.calls.some(x => x.method === 'POST'));
  });

  await test('the call about a calendar, which Guesty has begun to end: an account that is refused it gets all the others', async () => {
    const c = clock(), url = 'https://site.example/api/pms/hook/abc', cal = 'listing.calendar.updated';
    const s = stub(c, call => { const b = call.body ? JSON.parse(call.body) : {}; return call.path === '/v1/webhooks-v2/secret' ? answer(200, { secret: 'whsec_x' }) : call.method === 'GET' ? answer(200, []) : (b.events || []).includes(cal) ? answer(400, { message: 'events' }) : answer(200, { _id: 'w1' }); });
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'k', token: 'T' });
    assert.ok(g.hooks.events.includes(cal));
    assert.deepStrictEqual(await g.hooks.on(cl, url), { id: 'w1', secret: 'whsec_x' });
    const asked = s.calls.filter(x => x.method === 'POST').map(x => JSON.parse(x.body).events);
    assert.deepStrictEqual(asked.map(e => [e.length, e.includes(cal)]), [[g.hooks.events.length, true], [g.hooks.events.length - 1, false]]);
    // many nights of one listing are one reading of its calendar, once they have passed
    assert.deepStrictEqual(g.hooks.route({ event: cal, calendar: [{ listingId: 'l1', date: '2027-01-02' }, { listingId: 'l1', date: '2027-01-03' }, { listingId: 'l2', date: '2027-01-02' }] }), [{ born: 'PMSBlocks', id: 'l1', wait: 20000 }, { born: 'PMSBlocks', id: 'l2', wait: 20000 }]);
  });

  await test('an import of the conversations that a restart cut short goes on with what Mench does not hold yet, and what changed since it began', async () => {
    const c = clock(), born$ = new Date(c.now() - 864e5).toISOString(), pages = { '': ['c1', 'c2'], two: ['c3', 'c4'], three: [] };
    const s = stub(c, call => { const m = /^\/v1\/communication\/conversations(?:\/(\w+)\/posts)?$/.exec(call.path); if (!m) return null; if (m[1]) return answer(200, { data: { posts: call.query.cursorAfter ? [] : [{ _id: 'm-' + m[1], createdAt: born$, body: 'Hello', sentBy: 'guest' }], cursor: {} } });
      const at = call.query.cursorAfter || ''; return answer(200, { data: { conversations: pages[at].map(id => ({ _id: id, createdAt: born$, meta: { guest: { _id: 'g', fullName: 'Ana' } } })), cursor: { after: at === '' ? 'two' : at === 'two' ? 'three' : '' } } }); });
    const held = new Set(), ctx = { account: { id: 'a1' }, known: async (born, id) => (held.has(id) ? 'same' : 'new') }, server = () => { const g = guesty({ fetch: s.fetch, ...c }); return { talks: g.kinds.find(k => k.born === 'Conversations'), cl: g.open({ lane: 'l' + Math.random(), token: 'T' }) }; }, posts = () => s.calls.filter(x => /posts$/.test(x.path)).map(x => x.path.split('/')[4]);
    const a = server(), began = c.now(); let n = 0; for await (const rows of a.talks.pull(a.cl, ctx)) { assert.strictEqual(rows.length, 2); if (++n === 2) break; for (const r of rows) held.add(r._id); }      // the second page was read, and its server ends before it is written
    assert.deepStrictEqual([...new Set(posts())], ['c1', 'c2', 'c3', 'c4']); s.calls.length = 0;
    const b = server(), again = { ...ctx, began }; for await (const rows of b.talks.pull(b.cl, again)) for (const r of rows) held.add(r._id); assert.deepStrictEqual([...new Set(posts())], ['c3', 'c4'], 'the first two were read and written by the server before');
    s.calls.length = 0; for await (const rows of b.talks.pull(b.cl, again)) assert.ok(rows.every(r => r.unchanged)); assert.deepStrictEqual(posts(), []);
  });
  await test('what changed since a moment is asked for in a few small requests, the oldest change first, and said to be unknown where Guesty names no times', async () => {
    const c = clock(), since = '2026-12-27T10:00:00.000Z', at = m => '2026-12-27T10:' + String(m).padStart(2, '0') + ':00.000Z';
    let times = true;
    const s = stub(c, call => call.path === '/v1/reservations-v3/search' ? answer(200, { results: [{ reservationId: 'r2', confirmationCode: 'HM2', createdAt: '2026-11-01T00:00:00.000Z', lastUpdatedAt: times ? at(9) : undefined }, { reservationId: 'r1', confirmationCode: 'HM1', createdAt: '2026-12-01T00:00:00.000Z', lastUpdatedAt: times ? at(3) : undefined, unitId: 'u1', unitTypeId: 'm1' }], count: 2 })
      : call.path === '/v1/communication/conversations' ? answer(200, { data: { conversations: call.query.cursorAfter ? [] : [{ _id: 'c1', modifiedAt: at(5), createdAt: at(1), meta: { guest: { _id: 'g1', fullName: 'Ana Lima' }, reservations: [{ _id: 'r9', confirmationCode: 'HM9', status: 'inquiry' }] } }, { _id: 'c2', modifiedAt: '2026-12-27T09:00:00.000Z' }], cursor: { after: 'more' } } })
      : call.path === '/v1/reviews' ? answer(200, { data: Number(call.query.skip) ? [] : [{ _id: 'v2', updatedAt: at(8), rawReview: {} }, { _id: 'v1', updatedAt: at(2), rawReview: {} }] })
      : call.path === '/v1/listings' ? answer(200, { results: [{ _id: 'l1', lastUpdatedAt: at(4) }, { _id: 'l2', lastUpdatedAt: '2026-12-01T00:00:00.000Z' }], count: 2 }) : null);
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'l', token: 'T' }), L = g.looks;
    assert.deepStrictEqual(await L.Reservations(cl, since), [{ id: 'r1', hint: { code: 'HM1', createdAt: '2026-12-01T00:00:00.000Z' }, also: ['u1', 'm1'].map(id => ({ born: 'PMSBlocks', id, beside: true, wait: 60000 })), at: at(3) }, { id: 'r2', hint: { code: 'HM2', createdAt: '2026-11-01T00:00:00.000Z' }, also: [], at: at(9) }], 'and the calendars a booking changes');
    assert.deepStrictEqual([s.calls[0].query['filter[lastUpdatedAt][gte]'], s.calls[0].query.sort, s.calls.length], [since, 'lastUpdatedAt', 1]);
    // with what the list says of it, as a call would: read on its own, Guesty names its guest by an id alone
    const [talk, ...more] = await L.Conversations(cl, since); assert.deepStrictEqual([talk.id, talk.at, talk.hint.reservation, talk.hint.guest, talk.hint.said.meta.guest.fullName, more.length], ['c1', at(5), 'r9', 'g1', 'Ana Lima', 0]);
    assert.strictEqual(s.calls.length, 2, 'no further page is asked for once one is older than the moment');
    const v = await L.GuestReviews(cl, since); assert.deepStrictEqual([v.map(x => x.id), v[0].raw._id, s.calls[2].query.startDate], [['v1', 'v2'], 'v1', since]);
    assert.deepStrictEqual(await L.Listings(cl, since), [{ id: 'l1', at: at(4) }]);
    assert.strictEqual(s.calls[3].query.fields, '_id lastUpdatedAt', 'the listings themselves are not asked for');
    times = false; assert.strictEqual(await L.Reservations(cl, since), null);
  });

  await test('a conversation is answered the way the guest last wrote, sent once, and kept as the member\'s own message', async () => {
    const c = clock(), s = stub(c, call => call.path === '/v1/communication/conversations/cv1/send-message' && call.method === 'POST' ? answer(200, { status: 200, data: { _id: 'p9', conversationId: 'cv1', createdAt: '2026-12-11T20:00:00.000Z', module: { type: JSON.parse(call.body).module.type }, from: { type: 'entity', fullName: 'Open API' }, body: JSON.parse(call.body).body } }) : null);
    const g = guesty({ fetch: s.fetch, ...c }), client = g.open({ lane: 'a', token: 'T' }), A = g.answers;
    assert.strictEqual(g.sends.Conversations, true);
    // the way to offer first: how the guest last wrote; the booking channel only where a message went through one
    assert.deepStrictEqual(A.ways([{ way: 'note', via: 'Log' }, { way: 'in', via: 'Airbnb' }]).map(w => w.key + ':' + w.name), ['channel:Airbnb', 'email:Email', 'sms:SMS', 'whatsapp:WhatsApp']);
    assert.deepStrictEqual(A.ways([{ way: 'in', via: 'Booking.com' }, { way: 'out', via: 'Booking.com' }, { way: 'in', via: 'Email' }]).map(w => w.key), ['email', 'channel', 'sms', 'whatsapp']);
    assert.deepStrictEqual(A.ways([{ way: 'note', via: 'Log' }]).map(w => w.key), ['email', 'sms', 'whatsapp']);
    // Airbnb is sent as airbnb2, any other channel as platform, the rest as they are named
    const air = await A.send(client, 'cv1', { text: 'See you at 3', way: { key: 'channel', name: 'Airbnb', channel: 'Airbnb' } });
    assert.deepStrictEqual([air.id, JSON.parse(s.calls[0].body)], ['p9', { module: { type: 'airbnb2' }, body: 'See you at 3' }]);
    await A.send(client, 'cv1', { text: 'x', way: { key: 'channel', name: 'Booking.com', channel: 'Booking.com' } });
    await A.send(client, 'cv1', { text: 'x', way: { key: 'sms', name: 'SMS' } });
    assert.deepStrictEqual(s.calls.slice(1).map(x => JSON.parse(x.body).module.type), ['platform', 'sms']);
    await assert.rejects(A.send(client, 'cv1', { text: 'x', way: { key: 'pigeon' } }), /not told how/);
    // what Guesty refuses is said in its words, and a request that got no answer is not sent again
    const no = guesty({ fetch: stub(c, () => answer(400, { message: 'Guest has no phone number' })).fetch, ...c });
    await assert.rejects(A.send.call(null, no.open({ lane: 'b', token: 'T' }), 'cv1', { text: 'x', way: { key: 'sms' } }), e => e.said === 'Guest has no phone number');
    let asked = 0; const dead = guesty({ fetch: async () => { asked++; throw new Error('down'); }, ...c });
    await assert.rejects(dead.answers.send(dead.open({ lane: 'c', token: 'T' }), 'cv1', { text: 'x', way: { key: 'email' } }), e => e.kind === 'network');
    assert.strictEqual(asked, 1);
    // the record of the one message: the member's, to the guest, said to have gone the way it went
    const rec = A.said('cv1', { id: 'p9', at: '2026-12-11T20:00:00.000Z', way: { key: 'channel', name: 'Booking.com', channel: 'Booking.com' } }, { text: 'Stall 14', who: 'Shervin', entity: 1, to: 77 });
    assert.deepStrictEqual([rec.id, rec.fields.ConversationID, rec.stamp, rec.msgs.length], ['cv1', 'cv1', undefined, 1]);
    assert.deepStrictEqual([rec.msgs[0].id, rec.msgs[0].side, rec.msgs[0].from, rec.msgs[0].to], ['p9', 'out', { entity: 1 }, [{ entity: 77 }]]);
    assert.strictEqual(rec.msgs[0].text, '[2026-12-11 20:00 UTC · Host, Shervin · Booking.com]\nStall 14');
  });

  await test('a booking is made as Guesty takes one, once, and a decline costs no token', async () => {
    const c = clock(); let renewed = 0;
    const s = stub(c, call => call.method !== 'POST' ? null
      : call.path === '/v1/reservations-v3/owner/confirmed' ? answer(200, { reservationId: 'r2', confirmationCode: 'GY-own', status: 'confirmed' })
      : JSON.parse(call.body).checkInDateLocalized === '2027-02-12' ? answer(401, { message: 'Listing is not available for the requested dates' })
      : answer(201, { reservationId: 'r1', confirmationCode: 'GY-abc', status: 'confirmed', guestId: 'g1' }));
    const g = guesty({ fetch: s.fetch, ...c }), cl = g.open({ lane: 'b', token: 'T', renew: async () => { renewed++; return 'T2'; } }), B = g.books;
    assert.ok(g.sends.Reservations, 'so a connection can be given Read and write for Reservations');
    assert.deepStrictEqual(B.statuses, ['confirmed', 'reserved', 'awaiting_payment', 'inquiry']);
    // a guest Guesty holds, a fare in place of its own price, and nothing passed over unless asked
    assert.deepStrictEqual(await B.make(cl, { listing: 'L1', in: '2027-03-01', out: '2027-03-05', status: 'confirmed', adults: 2, children: 1, guestId: 'g1', fare: '800', cleaning: 90 }), { id: 'r1', code: 'GY-abc', status: 'confirmed' });
    assert.deepStrictEqual(JSON.parse(s.calls[0].body), { listingId: 'L1', checkInDateLocalized: '2027-03-01', checkOutDateLocalized: '2027-03-05', guestsCount: 3, numberOfGuests: { numberOfAdults: 2, numberOfChildren: 1 }, guestId: 'g1', status: 'confirmed', source: 'Mench', accommodationFare: 800, cleaningFee: 90 });
    assert.strictEqual(s.calls[0].path, '/v1/reservations-v3');
    // a new guest goes with all four of what Guesty asks, and the calendar and the terms are passed over only when said
    await B.make(cl, { listing: 'L1', in: '2027-04-01', out: '2027-04-02', status: 'reserved', adults: 1, guest: { first: 'Ana', last: 'Lima', email: 'ana@example.test', phone: '+16045550100' }, skip: { calendar: true, terms: true } });
    const b2 = JSON.parse(s.calls[1].body);
    assert.deepStrictEqual([b2.guest, b2.status, b2.ignoreCalendar, b2.ignoreTerms, b2.ignoreBlocks, b2.accommodationFare], [{ firstName: 'Ana', lastName: 'Lima', phones: ['+16045550100'], email: 'ana@example.test' }, 'reserved', true, true, true, undefined]);
    // taken nights: Guesty's 401 is its answer, said to the member in its own words, and no new token is asked for
    await assert.rejects(B.make(cl, { listing: 'L1', in: '2027-02-12', out: '2027-02-16', status: 'confirmed', adults: 2, guestId: 'g1' }), e => e.status === 401 && e.kind === 'error' && e.said === 'Listing is not available for the requested dates');
    assert.strictEqual(renewed, 0);
    // an owner's stay: who it is for, and `owner-guest` for their friends and family
    assert.deepStrictEqual(await B.owner(cl, { listing: 'L1', in: '2027-05-01', out: '2027-05-04', adults: 2, owner: { id: 'o1', name: 'Olive Owner', email: 'o@example.test' }, note: 'Late' }), { id: 'r2', code: 'GY-own', status: 'confirmed' });
    const b3 = JSON.parse(s.calls[3].body);
    assert.deepStrictEqual([s.calls[3].path, b3.source, b3.creationInfo, b3.notes, b3.status], ['/v1/reservations-v3/owner/confirmed', 'owner', { owner: { _id: 'o1', fullName: 'Olive Owner', email: 'o@example.test' } }, { other: 'Late' }, undefined]);
    await B.owner(cl, { listing: 'L1', in: '2027-05-01', out: '2027-05-04', adults: 2, owner: { id: 'o1' }, family: true });
    assert.strictEqual(JSON.parse(s.calls[4].body).source, 'owner-guest');
    // what cannot be a booking is never sent: no nights, no guest, no owner
    const before = s.calls.length;
    await assert.rejects(B.make(cl, { listing: 'L1', in: '2027-03-05', out: '2027-03-05', status: 'confirmed', guestId: 'g1' }), e => e.kind === 'error');
    await assert.rejects(B.make(cl, { listing: 'L1', in: '2027-03-01', out: '2027-03-05', status: 'confirmed' }), e => e.kind === 'error');
    await assert.rejects(B.make(cl, { listing: 'L1', in: '2027-03-01', out: '2027-03-05', status: 'checked_in', guestId: 'g1' }), e => e.kind === 'error');
    await assert.rejects(B.owner(cl, { listing: 'L1', in: '2027-03-01', out: '2027-03-05' }), e => e.kind === 'error');
    assert.strictEqual(s.calls.length, before);
    // a request that got no answer is not sent again: a booking is not made twice
    let asked = 0; const dead = guesty({ fetch: async () => { asked++; throw new Error('down'); }, ...c });
    await assert.rejects(dead.books.make(dead.open({ lane: 'd', token: 'T' }), { listing: 'L1', in: '2027-03-01', out: '2027-03-05', status: 'confirmed', guestId: 'g1' }), e => e.kind === 'network');
    assert.strictEqual(asked, 1);
  });

  await test('a listing\'s licensing: its own number, what Booking.com was given, and Airbnb\'s registrations (14 December 2026)', async () => {
    const g = guesty({}), shape = g.kinds.find(k => k.born === 'PMSLicenses').shape;
    const bc = { _id: 'l1', propertyLicenseNumber: '26-162485', license: { licenseNumber: '26-162485' }, integrations: [
      { platform: 'bookingCom', bookingCom: { license: { information: { variantId: 817, contentData: [
        { name: 'CA_British_Columbia_Regional_R_reg_num', value: 'H087820831' }, { name: 'CA_British_Columbia_Regional_R_F_Name', value: 'Atousa' }, { name: 'CA_British_Columbia_Regional_R_L_Name', value: 'Shojaie' },
        { name: 'CA_British_Columbia_Regional_R_Unit_Num', value: '1701' }, { name: 'British_Columbia_Regional_R_Street_number', value: '58' }, { name: 'CA_British_Columbia_Regional_R_Street_name', value: 'Keefer Place' },
        { name: 'CA_British_Columbia_Regional_R_zip', value: 'V6B0B8' }, { name: 'CA_British_Columbia_Regional_R_Number', value: '26-162485' }] } } } },
      { platform: 'airbnb2', airbnb2: { permits: { regulations: [{ regulatoryBody: 'vancouver', regulationType: 'registration', status: 'success' }, { regulatoryBody: 'canada', regulationType: 'tax_reporting', status: 'initial' }] } } }] };
    const f = shape(bc).fields;
    assert.deepStrictEqual([f.LicenseNumber, f.BookingLicenseNumber, f.BookingRegistration, f.BookingLicenseHolder, f.BookingLicenseExpires, f.BookingLicenseExempt, f.AirbnbRegistration],
      ['26-162485', '26-162485', 'H087820831', 'Atousa Shojaie', undefined, undefined, 'vancouver registration success\ncanada tax_reporting initial']);
    const la = shape({ _id: 'l2', integrations: [{ platform: 'bookingCom', bookingCom: { license: { information: { contentData: [{ name: 'US_CA_Los_Angeles_R_home_sharing_number', value: 'HSR26-000370' },
      { name: 'US_CA_Los_Angeles_R_U_Number', value: '' }, { name: 'US_CA_Los_Angeles_R_Street_number', value: '137' }, { name: 'extended_home_sharing_approval_R', value: 'no' }, { name: 'US_CA_Los_Angeles_R_U_Number', value: '4' }] } } } }] }).fields;
    assert.strictEqual(la.BookingLicenseNumber, 'HSR26-000370');
    const sf = shape({ _id: 'l3', integrations: [{ platform: 'bookingCom', bookingCom: { license: { information: { contentData: [{ name: 'expiration_date', value: '2026-12-31' }, { name: 'number', value: 'STR-0007666' }] } } } }] }).fields;
    assert.deepStrictEqual([sf.BookingLicenseNumber, sf.BookingLicenseExpires], ['STR-0007666', '2026-12-31']);
    const ex = shape({ _id: 'l4', integrations: [{ platform: 'bookingCom', bookingCom: { license: { information: { contentData: [{ name: 'exempt_reg', value: 'Time share properties' }] } } } }] }).fields;
    assert.deepStrictEqual([ex.BookingLicenseExempt, ex.BookingLicenseNumber], ['Time share properties', undefined]);
    assert.strictEqual(shape({ _id: 'l5', integrations: [] }).fields.LicenseNumber, undefined);
    // a part of the listings, read by itself: the listing itself no longer carries it, and Guesty takes no change of it
    assert.strictEqual(shape(bc).id, 'l1');
    const listed = g.kinds.find(k => k.born === 'Listings').shape(bc).fields;
    assert.ok(!['LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'AirbnbRegistration'].some(k => k in listed));
    assert.ok(!(g.writes && g.writes.PMSLicenses));
    assert.strictEqual(g.pages.Listings('64f0 3f'), 'https://app.guesty.com/properties/64f0%203f');
    assert.strictEqual(g.pages.PMSLicenses('659d56b5980cf70013aaeba3'), 'https://app.guesty.com/properties/659d56b5980cf70013aaeba3/owners-and-license');      // where its license is edited
    assert.strictEqual(g.pages.ListingCustomFields('659d56b5980cf70013aaeba3'), 'https://app.guesty.com/properties/659d56b5980cf70013aaeba3/custom-fields');      // where its custom fields are
  });

  // A calendar as Guesty gives it the short way: the days, each with what holds it, and the blocks once
  const calendar = (from, to, blocks, bare = {}) => { const days = []; for (let t = Date.parse(from + 'T00:00:00Z'); t <= Date.parse(to + 'T00:00:00Z'); t += 864e5) { const date = new Date(t).toISOString().slice(0, 10), on = Object.entries(blocks).filter(([, b]) => b.startDate.slice(0, 10) <= date && b.endDate.slice(0, 10) >= date);
    days.push({ date, price: 100, blocks: Object.fromEntries([...on.map(([, b]) => [b.type, true]), ...Object.entries(bare).filter(([, at]) => at(date)).map(([k]) => [k, true])]), blockIds: on.map(([id]) => id) }); } return { days: { listingId: 'L1', startDate: from, endDate: to, calendar: days, blocks } }; };
  await test('the nights a listing is blocked: a linked listing\'s booking with whose it is, a hand\'s with its note or, where a rule carried it over, the listing it was set on, and never its own bookings or what Guesty works out by itself', async () => {
    const shape = guesty({}).kinds.find(k => k.born === 'PMSBlocks').shape, WHY = require('../named')(require('./7748583').births('MultiCalendarBlocks')), parts = ['BlockedFrom', 'BlockedTo', 'CalendarBlocks', 'BlockedReservation', 'BlockedListing', 'BlockedBecause'];
    // each block put together again by its number, a line each
    const say = c => { const { fields } = shape({ _id: 'L1', calendar: c }), by = new Map(); for (const k of parts) for (const x of (fields[k] || { each: [] }).each) by.set(x.n, { ...by.get(x.n), [k]: k === 'CalendarBlocks' ? WHY.of(x.text) : x.text }); return [...by].map(([n, b]) => n + ' ' + parts.map(k => b[k] || (k === 'BlockedBecause' ? '' : '-')).join(' ').trim()).sort(); };
    const got = say(calendar('2026-11-01', '2026-12-31', { A: { type: 'sr', startDate: '2026-12-24T00:00:00.000Z', endDate: '2027-01-02T00:00:00.000Z', reservationId: 'R1', reservation: { listingId: 'L2', guest: { fullName: 'Somebody' } } },
      B: { type: 'm', startDate: '2026-12-02', endDate: '2026-12-03', note: ' Painters\n in ' }, C: { type: 'b', startDate: '2026-12-10', endDate: '2026-12-12', reservationId: 'R9' }, D: { type: 'sr', startDate: '2026-12-22', endDate: '2026-12-23', note: 'by a rule', reservationId: 'R2', reservation: { listing: { _id: 'L1' } } },
      E: { type: 'm', startDate: '2026-10-20', endDate: '2026-11-02' }, F: { type: 'sr', startDate: '2026-12-05', endDate: '2026-12-06', note: 'SCR2 block due to 6b25', scr: { sourceListingId: 'L3', sourceBlockId: '6b25' } } }, { bw: () => true, an: d => d < '2026-11-04', a: () => true, abl: d => d >= '2026-12-15', pt: d => d === '2026-12-13' }));
    assert.deepStrictEqual(got, ['2026102001 2026-10-20 2026-11-02 hand - -', '2026120201 2026-12-02 2026-12-03 hand - - Painters in', '2026120501 2026-12-05 2026-12-06 linked - L3', '2026121301 2026-12-13 2026-12-13 around - -', '2026121501 2026-12-15 - limit - -', '2026122201 2026-12-22 2026-12-23 linked R2 -', '2026122401 2026-12-24 2027-01-02 linked R1 L2']);
    assert.ok(!/Somebody/.test(got.join()), 'who the guest is comes with the booking, not with the block');
    // two that begin on one day are told apart, a block keeps its number as it grows, and one that began before what is known has the first
    const two = more => say(calendar('2026-12-01', '2026-12-31', { A: { type: 'm', startDate: '2026-12-08', endDate: '2026-12-09' }, B: { type: 'sr', startDate: '2026-12-08', endDate: more, reservationId: 'R1', reservation: { listingId: 'L2' } } }, { a: () => true, pt: d => d < '2026-12-03' }));
    assert.deepStrictEqual(two('2026-12-10'), ['1 - 2026-12-02 around - -', '2026120801 2026-12-08 2026-12-09 hand - -', '2026120802 2026-12-08 2026-12-10 linked R1 L2']); assert.deepStrictEqual(two('2026-12-20').map(x => x.split(' ')[0]), ['1', '2026120801', '2026120802']);
    const whole = shape({ _id: 'L1', calendar: calendar('2026-12-01', '2026-12-31', { A: { type: 'sr', startDate: '2026-12-24', endDate: '2026-12-26', reservationId: 'R1', reservation: { listingId: 'M1' }, scr: { sourceListingId: 'L2', rulePublicId: 'r1' } }, B: { type: 'sr', startDate: '2026-12-02', endDate: '2026-12-03', scr: { sourceListingId: 'L2' } }, C: { type: 'sr', startDate: '2026-12-05', endDate: '2026-12-06', reservation: { listingId: 'L1' } } }) });
    assert.deepStrictEqual([whole.ties, whole.booked], [{ CalendarSync: ['L2'] }, false], 'the listings whose rules close this one, once each, as the rule names them');
    const own = shape({ _id: 'L1', calendar: calendar('2026-12-01', '2026-12-31', { A: { type: 'b', startDate: '2026-12-10', endDate: '2026-12-12', reservationId: 'R9' } }) }); assert.deepStrictEqual([own.ties, own.booked], [{ CalendarSync: [] }, true]);
    assert.deepStrictEqual(say({ calendar: [] }), []); assert.strictEqual(shape({ _id: 'L1', calendar: null }).fields.CalendarBlocks, undefined, 'a listing turned off has none'); assert.strictEqual(shape({ _id: 'L1', calendar: null }).ties, undefined, 'and says nothing of what is linked'); assert.strictEqual(shape({ _id: 'L1', calendar: { something: 'else' } }), null, 'an answer that is no calendar takes nothing back');
  });
  await test('the calendars are read one request for each active listing, over whole months, and one that is refused is left as it was', async () => {
    const c = clock(), s = stub(c, call => { const q = call.query; if (/\/calendar\//.test(call.path)) return /gone/.test(call.path) ? answer(404, {}) : answer(200, calendar(q.startDate, q.endDate, {}));
      const rows = q.active === 'false' ? [{ _id: 'off', active: false }] : q.listed || q.pmsActive ? [{ _id: 'a', active: true }] : [{ _id: 'a', active: true }, { _id: 'gone', active: true }, { _id: 'b', active: true }]; return answer(200, { results: Number(q.skip) ? [] : rows, count: rows.length }); });
    const g = guesty({ fetch: s.fetch, ...c }), k = g.kinds.find(x => x.born === 'PMSBlocks'), got = []; for await (const rows of k.pull(g.open({ lane: 'a', token: 'T' }), {})) got.push(...rows.map(k.shape));
    assert.deepStrictEqual(got.map(r => r.id), ['a', 'b', 'off']); const asked = s.calls.filter(x => /\/calendar\//.test(x.path)); assert.strictEqual(asked.length, 3); assert.ok(asked.every(x => x.query.view === 'full' && /-01$/.test(x.query.startDate) && x.query.endDate > x.query.startDate));
    const none = guesty({ fetch: stub(c, call => /\/calendar\//.test(call.path) ? answer(403, {}) : answer(200, { results: [{ _id: 'a', active: true }], count: 1 })).fetch, ...c }); await assert.rejects((async () => { for await (const x of none.kinds.find(y => y.born === 'PMSBlocks').pull(none.open({ lane: 'b', token: 'T' }), {})) void x; })(), e => e.kind === 'refused');
  });
  await test('a call about a booking names the calendars it moves: its unit\'s, its multi-unit\'s, and with each those it blocks', async () => {
    const route = b => guesty({}).hooks.route(b).filter(x => x.born === 'PMSBlocks').map(x => [x.id, x.beside, x.wait > 0]);
    assert.deepStrictEqual(route({ event: 'reservation.created.v2', data: { reservationId: 'r1', unitId: 'u1', unitTypeId: 'm1', lastStayListingId: 'u1', stay: [{ unitId: 'u1', unitTypeId: 'm1' }] } }), [['u1', true, true], ['m1', true, true]]);
    assert.deepStrictEqual(route({ event: 'reservation.updated.v2', data: { reservationId: 'r1' } }), []); assert.deepStrictEqual(route({ event: 'guest-folio.updated', data: { reservationId: 'r1', unitId: 'u1' } }), [], 'money moves no night');
  });

  await test('a change of a booking that got no answer is sent one time only; nights closed by hand, which say the same each time, are sent again', async () => {
    const c = clock(), sent = []; const dead = guesty({ fetch: async (url, init) => { sent.push(init.method + ' ' + new URL(url).pathname.split('/')[2]); throw new Error('down'); }, ...c }), way = dead.books.changes, cl = dead.open({ lane: 'z', token: 'T' }), gone = work => assert.rejects(work, e => e.kind === 'network');
    await gone(way.dates(cl, 'r1', { in: '2027-02-10', out: '2027-02-12' })); await gone(way.home(cl, 'r1', { listing: 'L2' })); await gone(way.end(cl, 'r1', { why: 'x' })); await gone(way.charge(cl, 'r1', { title: 'x', amount: 5 })); await gone(way.fare(cl, 'r1', { by: 5 })); assert.strictEqual(sent.length, 5);
    await gone(way.nights(cl, 'L1', { from: '2027-02-10', to: '2027-02-12' })); assert.strictEqual(sent.length, 8);
  });
  await test('licenses are read in a few light requests, every listing once, active or not', async () => {
    const c = clock(), s = stub(c, call => { const q = call.query, rows = q.active === 'false' ? [{ _id: 'b', propertyLicenseNumber: '2' }, { _id: 'a' }] : q.active || q.listed || q.pmsActive ? [] : [{ _id: 'a', propertyLicenseNumber: '1' }];
      return answer(200, { results: Number(q.skip) ? [] : rows, count: rows.length }); });
    const g = guesty({ fetch: s.fetch, ...c }), k = g.kinds.find(x => x.born === 'PMSLicenses'), got = [];
    for await (const rows of k.pull(g.open({ lane: 'a', token: 'T' }), {})) got.push(...rows.map(k.shape));
    assert.deepStrictEqual(got.map(r => [r.id, r.fields.LicenseNumber]), [['a', '1'], ['b', '2']]);
    assert.ok(s.calls.every(x => x.query.fields === '_id license propertyLicenseNumber integrations'));
  });

  console.log(passed + ' Guesty tests passed' + (process.exitCode ? ', some failed' : ''));
})();
