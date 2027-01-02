// What an app that is described on Mench is told to do, and what it tells by itself (3900164.does.js). What Mench is, in full: https://mench.com/about
// Run: node apps/3900164.does.test.js. The app is stood in for by a function that answers what it is asked; which entity a name is, by its handle.
'use strict';
const assert = require('assert'), test = require('node:test'), crypto = require('crypto'), is = assert.deepStrictEqual;
const Said = require('./3900164.said'), Does = require('./3900164.does'), { read, lines, adapter } = Said;
const who = n => (/^nobody/i.test(n) ? null : { id: 100 + n.length, born: String(n).toLowerCase() });
const HOMES = `@ConnectorSpeaksTo @HomeBook
@ConnectorAddress https://api.homebook.com/v2
@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
@ConnectorList @Listings /homes?limit=100&offset={{from}}
@ConnectorRows items
@ConnectorRowID id
@PMSNickname name
@PMSBasePrice price.base
@ConnectorOne /homes/{{id}} home
@ConnectorSaves @PMSNickname, @PMSBasePrice PUT /homes/{{id}}
@ConnectorList @Reservations /stays?after={{next?}}
@ConnectorRows result
@ConnectorRowID id
@ConnectorNext result.-1.id
@PMSCheckInDate arrives
@PMSCheckOutDate leaves
@PMSGuestsCount guests
@PMSReservationStatus state
@ConnectorMeans ok: Confirmed, off: Canceled
@Listings home
@Guests id
@ConnectorOne /stays/{{id}} result
@ConnectorList @GuestReviews /reviews?limit=100&offset={{from}}
@ConnectorRows result
@ConnectorRowID id
@PMSReviewRating stars/0.5
@Channels site
@Listings home
@Reservations stay
@ConnectorSays said
@ConnectorSentAt at
@ConnectorBy guest
@ConnectorReply answer
@ConnectorList @Conversations /talks?page={{page}}
@ConnectorRows result
@ConnectorRowID id
@ConnectorRowName guest
@Listings home
@Reservations stay
@Guests stay
@ConnectorRowChanged wrote
@ConnectorOne /talks/{{id}} result
@ConnectorMessages /talks/{{id}}/said?page={{page}}
@ConnectorRows result
@ConnectorRowID id
@ConnectorSays body
@ConnectorSentAt at
@ConnectorVia way
@ConnectorFiles files.url
@ConnectorByGuest incoming 1
@ConnectorAnswer POST /talks/{{id}}/said
@ConnectorAsks {"body": "{{words}}", "way": "{{way}}"}
@ConnectorRowID result.id
@ConnectorWays channel: Booking site, email: Email
@ConnectorList @PMSBlocks /homes/{{each}}/calendar?from={{first}}&to={{last}}
@ConnectorEach @Listings
@ConnectorRows result
@PMSBlockedFrom day
@PMSBlockedBecause note
@Reservations stays.id
@ConnectorShut status blocked, closed
@ConnectorTaken status reserved
@ConnectorChange @PMSBlocks PUT /homes/{{@Listings}}/calendar
@ConnectorAsks {"from": "{{first}}", "to": "{{last}}", "free": {{free}}, "open": {{free:true}}, "note": "{{why}}"}
@ConnectorChange @Reservations @PMSReservationCanceled PUT /stays/{{@Reservations}}/cancelled
@ConnectorAsks {"by": "{{by}}"}
@ConnectorChange @GuestReviews POST /reviews/{{@GuestReviews}}/answer Answer a review where everybody reads it. words: the answer
@ConnectorAsks {"answer": "{{words}}", "note": "{{note?}}"}
@ConnectorChange @Listings POST /homes/{{@Listings}}/fees Add a fee to a home. amount: how much
@ConnectorAsks form amount={{amount}}&kind=extra
@ConnectorCalls POST /hooks
@ConnectorAsks {"url": "{{address}}", "password": "{{secret}}", "login": "mench"}
@ConnectorRowID result.id
@ConnectorCallsEnd DELETE /hooks/{{id}}
@ConnectorSigned authorization: Basic mench:{{secret}}
@ConnectorCall @Reservations data.id event: stay.made, stay.changed
@ConnectorCall @Conversations data.talk event: message.came`;
const NOW = Date.parse('2026-12-20T12:00:00Z'), app = { born: 'HomeBook', name: 'HomeBook' }, creds = { pmsapikey: 'k-1' };
// an app that holds these answers, by method and path
const world = answers => { const asked = []; return { asked, now: () => NOW, sleep: async () => {}, gap: 0, call: async (url, how = {}) => { const u = new URL(url), key = (how.method || 'GET') + ' ' + u.pathname.replace('/v2', '') + u.search; asked.push([key, how.body === undefined ? how.form : how.body]); const a = answers[key] !== undefined ? answers[key] : answers[key.split('?')[0]], r = typeof a === 'function' ? a(u, how) : a; return r === undefined ? { status: 404, data: null, headers: {} } : r && r.status ? { headers: {}, ...r } : { status: 200, data: r, headers: {} }; } }; };
const made = (answers, text = HOMES) => { const w = world(answers), A = adapter(read(text, who), app, w), client = A.open({ lane: 'x', token: '', creds }); return { A, client, ...w }; };
const all = async it => { const out = []; for await (const x of it) out.push(...x); return out; };

test('every line is understood, and said again it says the same', () => {
  const d = read(HOMES, who); is(d.wrong, []); is([d.lists.length, d.changes.length, d.calls.about.length], [5, 4, 2]);
  const again = lines(d, b => ({ pmsapikey: 'PMSAPIKey' })[b] || b, 'HomeBook'), e = read(again, who); is(e.wrong, []); is({ ...e, app: 0 }, { ...d, app: 0 });
});
test('what cannot be meant is said, in words for whoever writes it', () => {
  const wrong = (from, to) => read(HOMES.replace(from, to), who).wrong.join('\n');
  assert.match(wrong('@ConnectorChange @GuestReviews POST /reviews/{{@GuestReviews}}/answer', '@ConnectorChange @GuestReviews /reviews/{{@GuestReviews}}/answer'), /POST, PUT, PATCH or DELETE/); assert.match(wrong('@ConnectorChange @GuestReviews POST', '@ConnectorChange POST'), /which kind of ours it changes/);
  assert.match(wrong('"free": {{free}}, "open": {{free:true}}, ', ''), /\{\{free\}\} is missing/); assert.match(wrong('"url": "{{address}}", ', ''), /\{\{address\}\} is missing/); assert.match(wrong('@ConnectorOne /homes/{{id}} home', '@ConnectorOne /homes'), /\{\{id\}\} is missing/);
  assert.match(wrong('@ConnectorSaves @PMSNickname, @PMSBasePrice', '@ConnectorSaves @PMSCity'), /read in its list first: City/); assert.match(wrong('authorization: Basic mench:{{secret}}', 'X-From: HomeBook'), /with the secret in it/); assert.match(wrong('"body": "{{words}}", ', ''), /\{\{words\}\} is missing/);
  assert.match(wrong('@ConnectorMessages /talks/{{id}}/said?page={{page}}\n@ConnectorRows result\n@ConnectorRowID id\n', ''), /how their messages are asked for|how messages are asked for/); assert.match(wrong('@ConnectorVia way', '@PMSCity town'), /above how its messages are asked for/);
  assert.match(read('@ConnectorSpeaksTo @X\n@ConnectorAddress https://a.com\n@ConnectorList @Listings /l\n@ConnectorRowID id\n@PMSCity c\n@ConnectorAsks form a=1', who).wrong.join('\n'), /written as JSON/, 'a question is never sent as a form');
});
test('a change is proposed with what would be sent beside what stands there now, and sent once it is approved', async () => {
  const { A, client, asked } = made({ 'GET /reviews': { result: [{ id: 7, said: 'Lovely', answer: 'Thanks' }] }, 'POST /reviews/7/answer': { ok: true }, 'POST /homes/5/fees': {} }), act = A.acts.find(a => a.key === 'post_reviews_answer');
  is([act.kind, act.takes, typeof act.plan, A.sends.GuestReviews], ['GuestReviews', { review: 'which one, by its address here or by its name', words: '', 'note?': '' }, 'function', true]); await assert.rejects(() => act.plan(client, { review: '7' }), /Say what is meant by: words/);
  const p = await act.plan(client, { review: 'the one of Ana', words: 'Thank you, Ana' }, { named: async (kind, words) => (kind === 'GuestReviews' && /Ana/.test(words) ? { id: '7', name: 'Review of Ana' } : null) });
  is([p.on, p.says, p.shows], ['Review of Ana', 'Answer a review where everybody reads it: Review of Ana', [{ path: 'POST /reviews/7/answer', what: 'change', lines: ['-answer: Thanks', '+answer: Thank you, Ana'] }]]); is(asked.filter(a => /^POST/.test(a[0])), [], 'nothing is sent by proposing it');
  const r = await act.run(client, p.with); is(r.read, { born: 'GuestReviews', id: '7' }); is(asked.pop(), ['POST /reviews/7/answer', { answer: 'Thank you, Ana' }]);
  const fee = A.acts.find(a => a.key === 'post_homes_fees'), f = await fee.plan(client, { listing: '5', amount: 20 }); is([f.on, f.shows[0].lines], ['HomeBook', ['+amount: 20', '+kind: extra']]); await fee.run(client, f.with); is(asked.pop(), ['POST /homes/5/fees', { amount: '20', kind: 'extra' }]);
  is(A.acts.map(a => a.key), ['post_reviews_answer', 'post_homes_fees'], 'nights and a booking called off are for the apps they belong to');
});
test('a change that got no answer is not sent a second time', async () => {
  const { A, client, asked } = made({ 'POST /reviews/7/answer': { status: 502, data: null } }); await assert.rejects(() => A.acts[0].run(client, { vals: { review: 7, words: 'x' } })); is(asked.length, 1);
});
test('a conversation comes with its messages, and is asked for again only where it was written in since', async () => {
  const talk = { id: 9, guest: 'Ana Lee', home: 5, stay: 13, wrote: '2026-12-19 10:00:00' }, { A, client, asked } = made({ 'GET /talks': u => ({ result: u.searchParams.get('page') === '1' ? [talk] : [] }), 'GET /talks/9': { result: talk },
    'GET /talks/9/said': u => ({ result: u.searchParams.get('page') === '1' ? [{ id: 2, body: 'Yes, one.', at: '2026-12-19 10:05:00', incoming: 0, way: 'email' }, { id: 1, body: 'Is there parking?', at: '2026-12-19 10:00:00', incoming: 1, way: 'channel', files: [{ url: 'https://x.org/a.jpg' }] }] : [] }) });
  const kind = A.kinds.find(k => k.born === 'Conversations'), [raw] = await all(kind.pull(client, {})), rec = kind.shape(raw); is([rec.id, rec.title, rec.links, rec.fields], ['9', 'Conversation with Ana Lee', { Listings: ['5'], Reservations: ['13'], Guests: ['13'] }, { ConversationID: '9' }]);
  is(rec.msgs.map(m => [m.id, m.side, m.from, m.to, m.files, m.text]), [['1', 'in', { kind: 'Guests', id: '13' }, [], [{ at: 'https://x.org/a.jpg' }], '[2026-12-19 10:00 UTC · Guest, Ana Lee · Booking site]\nIs there parking?\n(1 attachment)'], ['2', 'out', null, [{ kind: 'Guests', id: '13' }], [], '[2026-12-19 10:05 UTC · Host · Email]\nYes, one.']]);
  const known = { known: async () => 'same', proven: () => NOW }, n = () => asked.filter(a => /said/.test(a[0])).length, before = n(); is((await all(kind.pull(client, known))).map(kind.shape), [{ id: '9', unchanged: true }]); is(n(), before, 'nothing was written since'); talk.wrote = '2026-12-20 12:00:00'; await all(kind.pull(client, known)); assert.ok(n() > before, 'and now something was');
  is(kind.shape(await A.one.Conversations(client, {}, '9')).msgs.length, 2); is(await A.one.Conversations(client, {}, '8'), null); is([await A.there.Conversations(client, '9'), await A.there.Conversations(client, '8')], [true, false]); is(await A.files(client, [{ at: 'https://x.org/a.jpg' }, { at: 'key-1' }]), [{ url: 'https://x.org/a.jpg' }, null]);
});
test('an answer goes out the way the guest wrote last, once, and stands in the thread as it was sent', async () => {
  const { A, client, asked } = made({ 'POST /talks/9/said': { result: { id: 44 } } }), ways = A.answers.ways([{ way: 'in', via: 'Email' }, { way: 'out', via: 'Booking site' }]); is(ways.map(w => w.key), ['email', 'channel']); is(A.answers.ways([]).map(w => w.key), ['channel', 'email']);
  const sent = await A.answers.send(client, '9', { text: 'Welcome', way: ways[0] }); is(asked, [['POST /talks/9/said', { body: 'Welcome', way: 'email' }]]); is([sent.id, A.sends.Conversations], ['44', true]);
  const rec = A.answers.said('9', sent, { text: 'Welcome', who: 'Tom', entity: 3, to: 8 }); is([rec.id, rec.msgs[0].from, rec.msgs[0].to, rec.msgs[0].text], ['9', { entity: 3 }, [{ entity: 8 }], '[2026-12-20 12:00 UTC · Host, Tom · Email]\nWelcome']);
});
test('the nights of a home: what is closed stands as spans, and a night can be closed and opened again', async () => {
  const day = (d, status, more = {}) => ({ day: '2026-12-' + d, status, ...more }), days = [day(24, 'blocked', { note: 'Roof' }), day(25, 'blocked', { note: 'Roof' }), day(26, 'available'), day(27, 'closed'), day(28, 'reserved', { stays: [{ id: 13 }] }), day(29, 'available')];
  const { A, client, asked } = made({ 'GET /homes': { items: [{ id: 5, name: 'Loft' }] }, 'GET /homes/5/calendar': { result: days }, 'PUT /homes/5/calendar': {} }), kind = A.kinds.find(k => k.born === 'PMSBlocks'), [raw] = await all(kind.pull(client, {})), rec = kind.shape(raw), said = k => rec.fields[k].each.map(x => [x.n, x.text]);
  is([rec.id, rec.booked, said('BlockedFrom'), said('BlockedTo'), said('BlockedBecause')], ['5', true, [[2026122401, '2026-12-24'], [2026122701, '2026-12-27']], [[2026122401, '2026-12-25'], [2026122701, '2026-12-27']], [[2026122401, 'Roof']]]); assert.ok(asked.some(a => a[0] === 'GET /homes/5/calendar?from=2026-11-01&to=2027-12-31'), 'whole months are read');
  is(kind.shape(await A.one.PMSBlocks(client, {}, '5')), rec, 'read by itself after a change, it says the same');
  const C = A.books.changes; is(await C.taken(client, '5', '2026-12-25', '2026-12-29'), [{ day: '2026-12-25', why: 'hand', booking: '', note: 'Roof' }, { day: '2026-12-27', why: 'hand', booking: '', note: '' }, { day: '2026-12-28', why: 'booked', booking: '13', note: '' }]); is((await C.taken(client, '5', '2026-12-28', '2026-12-29', '13')), [], 'its own night is not in its way');
  await C.nights(client, '5', { from: '2026-12-29', to: '2026-12-31', why: 'Paint' }); is(asked.pop(), ['PUT /homes/5/calendar', { from: '2026-12-29', to: '2026-12-30', free: 0, open: false, note: 'Paint' }]); await C.nights(client, '5', { from: '2026-12-29', to: '2026-12-30', open: true }); is(asked.pop()[1], { from: '2026-12-29', to: '2026-12-29', free: 1, open: true, note: '' });
});
test('a booking is read as it stands there, and called off', async () => {
  const { A, client, asked } = made({ 'GET /stays/13': { result: { id: 13, arrives: '2026-12-28', leaves: '2026-12-29', guests: 2, state: 'ok', home: 5 } }, 'PUT /stays/13/cancelled': {} }), C = A.books.changes, r = await C.now(client, '13'); is([r.in, r.out, r.listing, r.status, r.guests], ['2026-12-28', '2026-12-29', '5', 'Confirmed', 2]); is(await C.now(client, '14'), null);
  await C.end(client, '13', { by: 'us', why: 'x' }); is(asked.pop(), ['PUT /stays/13/cancelled', { by: 'host' }]); is([typeof C.dates, typeof C.home, A.books.make], ['undefined', 'undefined', undefined], 'what it does not say cannot be done');
});
test('a field is changed there by the name it is read by', async () => {
  const { A, client, asked } = made({ 'PUT /homes/5': {} }); is(A.writes.Listings.fields, [{ key: 'Nickname', is: 'words' }, { key: 'BasePrice', is: 'number' }]); await A.writes.Listings.send(client, '5', { Nickname: 'The Loft', BasePrice: '180', City: 'Paris' }); is(asked.pop(), ['PUT /homes/5', { name: 'The Loft', price: { base: 180 } }]);
  const B = made({ 'PUT /homes/5': {} }, HOMES.replace('PUT /homes/{{id}}', 'PUT /homes/{{id}}\n@ConnectorAsks {"home": "{{fields}}", "notify": false}')); await B.A.writes.Listings.send(B.client, '5', { Nickname: 'x' }); is(B.asked.pop()[1], { home: { name: 'x' }, notify: false });
  const C = made({ 'PUT /homes/5': {} }, HOMES.replace('@PMSBasePrice price.base', '@PMSBasePrice cents/100\n@PMSActive on\n@ConnectorMeans open: Yes, shut: No').replace('@PMSNickname, @PMSBasePrice PUT', '@PMSActive, @PMSBasePrice PUT')); await C.A.writes.Listings.send(C.client, '5', { Active: 'No', BasePrice: '19.99' }); is(C.asked.pop()[1], { on: 'shut', cents: 1999 }, 'as the app says it');
});
test('a review stands as two intents of one thread, on a scale to 10', async () => {
  const kind = made({}).A.kinds.find(k => k.born === 'GuestReviews'), r = kind.shape({ id: 7, stars: 4.5, site: 'Airbnb', home: 5, stay: 13, said: 'A quiet loft.', at: '2026-12-10 09:00:00', guest: 'Ana', answer: 'Come back soon' });
  is([r.id, r.title, r.fields.ReviewRating, r.links], ['7', '9 out of 10 · Airbnb review', 9, { Listings: ['5'], Reservations: ['13'] }]); is(r.msgs.map(m => [m.id, m.side, m.text]), [['review', 'in', '[2026-12-10 09:00 UTC · Guest, Ana · Airbnb review]\nA quiet loft.'], ['answer', 'out', '[2026-12-10 09:00 UTC · Host · Airbnb review]\nCome back soon']]); is(kind.shape({ id: 8 }), null, 'one that says nothing is none');
});
test('the app is asked to call, each call is proven, and only says what to read', async () => {
  const held = []; const { A, client, asked } = made({ 'POST /hooks': (u, how) => { held.push(how.body); return { result: { id: 3 } }; }, 'GET /hooks': () => ({ result: held.map(h => ({ id: 3, url: h.url })) }), 'DELETE /hooks/3': {} }), H = A.hooks, url = 'https://mench.com/api/pms/hook/abc', on = await H.on(client, url);
  is([on.id, asked[0][1].url, asked[0][1].login, asked[0][1].password === on.secret, on.secret.length, H.events], ['3', url, 'mench', true, 48, ['stay.made', 'stay.changed', 'message.came']]);
  const basic = p => ({ authorization: 'Basic ' + Buffer.from('mench:' + p).toString('base64') }), id = H.signed(on.secret, basic(on.secret), '{"a":1}'); assert.ok(id); is([H.signed(on.secret, basic(on.secret), '{"a":1}') === id, H.signed(on.secret, basic('guess'), '{"a":1}'), H.signed(on.secret, {}, '{"a":1}')], [true, null, null]);
  is(H.route({ event: 'stay.changed', data: { id: 13 } }), [{ born: 'Reservations', id: '13', hint: {} }]); is(H.route({ event: 'message.came', data: { talk: 9, id: 2 } }), [{ born: 'Conversations', id: '9', hint: {} }]); is(H.route({ event: 'home.changed', data: { id: 5 } }), []);
  is(await H.again(client, '3', url), true); is(await H.again(client, '3', url + 'd'), false, 'it holds that no more'); await H.off(client, '3'); is(asked.pop()[0], 'DELETE /hooks/3');
  const mac = adapter(read(HOMES.replace('authorization: Basic mench:{{secret}}', 'X-Sign: sha256={{sha256}}'), who), app, world({})).hooks, sign = crypto.createHmac('sha256', 's').update('{}').digest('hex'); assert.ok(mac.signed('s', { 'x-sign': 'sha256=' + sign }, '{}')); is(mac.signed('s', { 'x-sign': 'sha256=' + sign }, '{"b":2}'), null);
  // a signature with its time in it, one of several in the header; and one that is of more than the call
  const t = Math.floor(NOW / 1000), of = (text, as = 'hex') => crypto.createHmac('sha256', 's').update(text).digest(as), timed = adapter(read(HOMES.replace('authorization: Basic mench:{{secret}}', 'X-Sign: t={{time}},v1={{sha256}} of {{time}}.{{call}}'), who), app, world({}));
  assert.ok(timed.hooks.signed('s', { 'x-sign': 't=' + t + ',v1=' + of(t + '.{}') }, '{}')); is([timed.hooks.signed('s', { 'x-sign': 't=' + t + ',v1=' + of('{}') }, '{}'), timed.hooks.signed('s', { 'x-sign': 't=' + (t - 900) + ',v1=' + of(t - 900 + '.{}') }, '{}')], [null, null], 'of something else, or too long ago');
  const many = adapter(read(HOMES.replace('authorization: Basic mench:{{secret}}', 'X-Sign: v1,{{sha256:base64}} of {{header:x-id}}.{{call}}'), who), app, world({})).hooks; assert.ok(many.signed('s', { 'x-id': 'm1', 'x-sign': 'v1,' + of('old', 'base64') + ' v1,' + of('m1.{}', 'base64') }, '{}')); is(many.signed('s', { 'x-id': 'm2', 'x-sign': 'v1,' + of('m1.{}', 'base64') }, '{}'), null);
  is([(await H.on(client, url)).secret.length, H.press, timed.hooks.press], [48, false, false], 'an app that keeps bookings is asked by itself');
});
test('an app that is set up to call by hand, and one whose calls nothing proves but the address they go to', async () => {
  const A = adapter(read(HOMES.replace('@ConnectorCalls POST /hooks\n@ConnectorAsks {"url": "{{address}}", "password": "{{secret}}", "login": "mench"}\n@ConnectorRowID result.id\n@ConnectorCallsEnd DELETE /hooks/{{id}}\n@ConnectorSigned authorization: Basic mench:{{secret}}', '@ConnectorCalls Open Settings, then Webhooks, and paste this address'), who), app, world({}));
  is(A.hooks.press, true); is([A.hooks.hand, (await A.hooks.on(null, 'https://x')).id, await A.hooks.again(null, 'by hand', 'https://x')], ['Open Settings, then Webhooks, and paste this address', 'by hand', true]); assert.ok(A.hooks.signed('s', {}, '{}'));
});
test('an app that only reads has none of this', () => {
  const A = adapter(read('@ConnectorSpeaksTo @X\n@ConnectorAddress https://a.com\n@ConnectorList @Listings /l\n@ConnectorRowID id\n@PMSCity c', who), app, world({})); is([A.hooks, A.answers, A.books, A.writes, A.acts, A.sends, A.one], [undefined, undefined, undefined, undefined, undefined, {}, {}]);
});
test('which change is made with a press of its own', () => { is([Does.roleOf({ kind: 'PMSBlocks', of: [] }), Does.roleOf({ kind: 'Reservations', of: ['pmsreservationcanceled'] }), Does.roleOf({ kind: 'Reservations', of: ['pmscheckindate', 'pmscheckoutdate'] }), Does.roleOf({ kind: 'Reservations', of: [] })], ['nights', 'end', 'dates', '']); });
