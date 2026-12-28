// Tests for apps/3900164.said.js: a connector described on Mench. Run: node apps/3900164.said.test.js
// The apps are stood in for by a function that answers what it is asked; which entity a name is, by its handle.
'use strict';
const assert = require('assert'), test = require('node:test');
const Said = require('./3900164.said'), { read, record, addressOf, sentWith, hostsOf, adapter } = Said;
const who = n => (/^nobody/i.test(n) ? null : { id: 100 + n.length, born: String(n).toLowerCase() });
const CITY = `See what the city says of each license

The city keeps a list, open to everyone.

@ConnectorSpeaksTo @TheCity
@ConnectorAddress https://data.city.org/api/v2/
@ConnectorList @Listings /records?limit=100&where=number in ("{{values}}")
@ConnectorRows results
@ConnectorFinds @PMSBookingLicenseNumber, @PMSLicenseNumber number
@ConnectorWhere @PMSCity Vancouver
@ConnectorUnknown @PMSBookingLicenseHolder Not on the list
@ConnectorEvery 720
@PMSBookingLicenseHolder tradename, businessname
@PMSBookingLicenseExpires expireddate
@Connectors @MENCH`;
const HOMES = `@ConnectorSpeaksTo @HomeBook
@ConnectorAddress https://api.homebook.com/v2
@ConnectorKey Authorization: Basic {{@PMSUsername}}:{{@PMSPassword}}
@ConnectorTry /me
@ConnectorRowID user.id
@ConnectorRowName user.name
@ConnectorList @Listings /homes?limit=2&offset={{from}}
@ConnectorRows items
@ConnectorRowID id
@ConnectorRowName name
@PMSNickname name
@PMSCity address.city
@PMSBasePrice price
@PMSActive on
@Amenities offers
@ConnectorList @Reservations /stays
@ConnectorRows stays
@ConnectorNext links.next
@ConnectorRowID id
@PMSCheckInDate arrives
@Listings home_id
@ConnectorLookUp /invoices?state={{state?}}&of={{guest}} The invoices of a guest. state: open or paid
@ConnectorStep Open Settings, then API
@ConnectorStep Press New key`;
const world = answers => { const asked = []; return { asked, call: async (url, how = {}) => { asked.push([url, how]); const a = typeof answers === 'function' ? answers(url, how, asked.length) : answers[new URL(url).pathname]; return a === undefined ? { status: 404, data: null, headers: {} } : { status: 200, data: a, headers: {}, ...(a && a.status !== undefined ? a : {}) }; }, sleep: async () => {}, gap: 0 }; };
const all = async it => { const out = []; for await (const x of it) out.push(...x); return out; };

test('a description is read line by line: what each names, and what may be meant by none of it', () => {
  const d = read(CITY, who); assert.deepStrictEqual(d.wrong, []); assert.deepStrictEqual([d.app, d.address, d.needs, d.lists.length], [107, 'https://data.city.org/api/v2', [], 1]);
  assert.deepStrictEqual(d.lists[0].finds, { fields: ['BookingLicenseNumber', 'LicenseNumber'], names: [['number']] }); assert.deepStrictEqual([d.lists[0].every, d.lists[0].where, d.lists[0].unknown], [720, { field: 'City', says: 'Vancouver' }, { field: 'BookingLicenseHolder', says: 'Not on the list' }]);
  assert.deepStrictEqual(d.lists[0].fields, [{ key: 'BookingLicenseHolder', names: [['tradename'], ['businessname']] }, { key: 'BookingLicenseExpires', names: [['expireddate']] }]);
  const h = read(HOMES, who); assert.deepStrictEqual(h.wrong, []); assert.deepStrictEqual(h.needs, ['pmsusername', 'pmspassword']); assert.deepStrictEqual(h.steps, ['Open Settings, then API', 'Press New key']); assert.deepStrictEqual(h.lists.map(l => [l.kind, l.fields.length, l.ties.length]), [['Listings', 5, 0], ['Reservations', 1, 1]]);
});
test('what the tray lays as a description can be meant', () => {
  for (const x of require('../tray').intents.filter(i => /^@@ConnectorSpeaksTo/m.test(i.words))) { const d = read(x.words.replace(/@@/g, '@'), n => ({ id: n.length, born: n.toLowerCase() })); assert.deepStrictEqual(d.wrong, [], x.key); assert.strictEqual(x.by, '', 'and is written by the site itself'); }
});
test('several names, a word that says nothing, a currency, a flag, a time that names no zone, and a name in brackets', () => {
  const l = read('@ConnectorSpeaksTo @X\n@ConnectorAddress https://a.com\n@ConnectorAMinute 90\n@ConnectorList @Listings /l\n@ConnectorRowOf pms.name, no\n@PMSBasePrice price, base, not 0, not -1\n@PMSCurrency cur\n@PMSPriceSync sync\n@PMSPricesPushedAt sent\n@CityLicenseHolder who', n => ({ id: n.length, born: n.toLowerCase() })), [list] = l.lists;
  assert.deepStrictEqual([l.wrong, l.minute, list.of], [[], 90, [['pms', 'name'], ['no']]]); const r = record(list, { pms: { name: 'guesty' }, no: ' A  1 ', price: '0', base: '1,250', cur: 'cad', sync: 'false', sent: '2026-12-08 07:02:11', who: '(Ana Lee)' });
  assert.deepStrictEqual([r.id, r.at, r.fields], ['guesty A  1', { pms: 'guesty', id: 'A  1' }, { BasePrice: 1250, Currency: 'CAD', PriceSync: 'No', PricesPushedAt: '2026-12-08T07:02:11.000Z', CityLicenseHolder: 'Ana Lee' }]); assert.strictEqual(record(list, { pms: { name: 'guesty' } }), null); assert.strictEqual(record(list, { no: 'Z' }).id, '- Z');
});
test('what cannot be meant is said, in words for whoever writes it', () => {
  const no = (text, re) => assert.ok(read(text, who).wrong.some(w => re.test(w)), JSON.stringify(read(text, who).wrong));
  no(CITY.replace('https://data.city.org/api/v2/', 'http://10.0.0.1/x'), /an address begins with https/); no(CITY.replace('@ConnectorSpeaksTo @TheCity\n', ''), /which app it speaks to/); no(CITY.replace('@Listings /records', '@Conversations /records'), /which kind of ours/); no(CITY.replace('/records?', 'records?'), /a path begins with \//);
  no(CITY + '\n@NobodyKnows x', /holds no entity of that name/); no(CITY + '\n@SomethingElse x', /no part of a connector/); no(HOMES.replace('{{@PMSUsername}}', '{{@NobodyAtAll}}'), /holds no entity of that name/); no(HOMES.replace('@ConnectorRowID id\n@ConnectorRowName name\n@PMSNickname', '@PMSNickname'), /what tells one row from another/); no('@ConnectorSpeaksTo @X\n@ConnectorAddress https://a.com', /neither lists anything/);
  no(HOMES.replace('/homes?', '/../homes?'), /a path begins with \//); no(HOMES.replace('Authorization: Basic', 'Authorization Basic'), /a key is sent in a header/); assert.deepStrictEqual(read(CITY + '\n@SomethingElse', who).wrong, [], 'a line that only references says nothing of it');
});
test('an address is put together with what stands in braces, and what is left out takes its part along', () => {
  assert.strictEqual(addressOf('https://a.com/v1', '/records?limit=100&where=number in ("{{values}}")', { values: ['25-1', '26"2'] }), 'https://a.com/v1/records?limit=100&where=number%20in%20(%2225-1%22%2C%22262%22)');
  assert.strictEqual(addressOf('https://a.com', '/homes/{{id}}/x?state={{state?}}&from={{from}}', { id: 'a/b', from: 0 }), 'https://a.com/homes/a%2Fb/x?from=0'); assert.strictEqual(addressOf('https://a.com', '/x?ids={{values}}', { values: [1, 2] }), 'https://a.com/x?ids=1%2C2');
  const of = key => ({ key, token: '' }); assert.deepStrictEqual(sentWith(of('X-API-Key: {{pmsapikey}}'), { pmsapikey: 'k' }, ''), { headers: { 'x-api-key': 'k' }, ask: '' }); assert.deepStrictEqual(sentWith(of('?key={{pmsapikey}}&v=2'), { pmsapikey: 'a b' }, ''), { headers: {}, ask: 'key=a%20b&v=2' });
  assert.deepStrictEqual(sentWith(of('Authorization: Basic {{a}}:{{b}}'), { a: 'me', b: 'pw' }, '').headers, { authorization: 'Basic ' + Buffer.from('me:pw').toString('base64') }); assert.deepStrictEqual(sentWith({ key: '', token: '/t' }, {}, 'T').headers, { authorization: 'Bearer T' });
});
test('its rows become records: a page after the other, each field as its data is, a stay tied to its home', async () => {
  const w = world(url => { const u = new URL(url), from = Number(u.searchParams.get('offset')); return u.pathname === '/v2/me' ? { user: { id: 7, name: 'Ana' } } : u.pathname === '/v2/homes' ? { items: [{ id: 1, name: 'Sea', address: { city: 'Vancouver' }, price: '1,250.50', on: true, offers: [{ name: 'Pool' }, 'Wifi'] }, { id: 2, name: 'Sky' }, { id: 3, name: 'Hut' }].slice(from, from + 2) }
    : u.searchParams.get('p') ? { stays: [{ id: 'b', arrives: '2027-01-02T10:00:00Z', home_id: 2 }], links: {} } : { stays: [{ id: 'a', arrives: '2027-01-01', home_id: 1 }], links: { next: 'https://api.homebook.com/v2/stays?p=2' } }; });
  const a = adapter(read(HOMES, who), { born: 'homebook', name: 'HomeBook' }, w); assert.deepStrictEqual(a.asks, [{ key: 'pmsusername', born: 'pmsusername' }, { key: 'pmspassword', born: 'pmspassword' }]); assert.deepStrictEqual([a.hosts, a.keyless, a.adopts, a.pace.Listings, !!a.looksRight({ pmsusername: 'x' }), a.looksRight({ pmsusername: 'x', pmspassword: 'y' })], [['api.homebook.com'], false, false, 60, true, '']);
  const creds = { pmsusername: 'me', pmspassword: 'pw' }, { token } = await a.issue(creds), c = a.open({ lane: 'x', token, creds }); assert.ok(!/pw/.test(token)); assert.deepStrictEqual(await a.account(c), { id: '7', name: 'Ana', raw: { id: '7', name: 'Ana' } });
  const [homes, stays] = a.kinds, got = (await all(homes.pull(c, {}))).map(homes.shape); assert.deepStrictEqual(got.map(r => r.id), ['1', '2', '3']); assert.deepStrictEqual(got[0], { id: '1', name: 'Sea', fields: { Nickname: 'Sea', City: 'Vancouver', BasePrice: 1250.5, Active: 'Yes' }, options: { Amenities: ['Pool', 'Wifi'] }, links: {} }); assert.strictEqual(got[1].fields.City, undefined);
  assert.deepStrictEqual((await all(stays.pull(c, {}))).map(stays.shape).map(r => [r.id, r.fields.CheckInDate, r.links.Listings]), [['a', '2027-01-01', ['1']], ['b', '2027-01-02', ['2']]]); assert.ok(w.asked.every(([, how]) => how.headers.authorization === 'Basic ' + Buffer.from('me:pw').toString('base64')));
  const [act] = a.acts; assert.deepStrictEqual([act.key, act.kind, act.tells, act.takes], ['look_up_invoices', 'Listings', 'The invoices of a guest. state: open or paid', { 'state?': '', guest: '' }]); w.asked.length = 0; await act.run(c, { guest: 'Ana' }).catch(() => {}); assert.strictEqual(w.asked[0][0], 'https://api.homebook.com/v2/invoices?of=Ana');
});
test('an app that has no listings of its own is asked for what ours hold, and says it of them; where it has none, that is said', async () => {
  const w = world({ '/api/v2/records': { results: [{ number: '25-1', businessname: 'Ana', expireddate: '2025-12-31' }, { number: '26 2', businessname: 'Bo', tradename: 'Bo Homes', expireddate: '2026-12-31' }] } }), a = adapter(read(CITY, who), { born: 'thecity', name: 'The City' }, w);
  const held = [{ at: { pms: 'guesty', id: 'L1' }, values: { City: 'Vancouver', LicenseNumber: '25-1', BookingLicenseNumber: '26-2' } }, { at: { pms: 'guesty', id: 'L2' }, values: { City: 'Vancouver', LicenseNumber: '99-9' } }, { at: { pms: 'guesty', id: 'L3' }, values: { City: 'San Francisco', LicenseNumber: 'STR-1' } }, { at: { pms: 'guesty', id: 'L4' }, values: { City: 'Vancouver' } }];
  assert.deepStrictEqual([a.keyless, a.adopts, a.asks], [true, true, []]); const c = a.open({ lane: 'y', token: 'z' }), [k] = a.kinds, got = (await all(k.pull(c, { holding: async keys => { assert.deepStrictEqual(keys, ['BookingLicenseNumber', 'LicenseNumber', 'City']); return held; } }))).map(k.shape);
  assert.strictEqual(new URL(w.asked[0][0]).searchParams.get('where'), 'number in ("26-2","25-1","99-9")', 'and for nothing else'); assert.deepStrictEqual(got.map(r => [r.id, r.at, r.fields]), [['guesty L1', { pms: 'guesty', id: 'L1' }, { BookingLicenseHolder: 'Bo Homes', BookingLicenseExpires: '2026-12-31' }], ['guesty L2', { pms: 'guesty', id: 'L2' }, { BookingLicenseHolder: 'Not on the list' }]]);
  assert.deepStrictEqual((await a.account(c)).id, 'everyone'); assert.deepStrictEqual(await all(k.pull(c, { holding: async () => [] })), []);
});
test('a key goes to the host of its address and nowhere else, whatever an answer says', async () => {
  const w = world(() => ({ stays: [{ id: 'a' }], links: { next: 'https://evil.com/more' } })), a = adapter(read(HOMES, who), { born: 'homebook', name: 'HomeBook' }, w), c = a.open({ lane: 'x', token: 't', creds: { pmsusername: 'u', pmspassword: 'p' } });
  await assert.rejects(() => all(a.kinds[1].pull(c, {})), /sent us on to another address/); assert.ok(w.asked.every(([url]) => new URL(url).host === 'api.homebook.com')); assert.deepStrictEqual(hostsOf({ address: 'https://a.com/v1', token: 'https://login.a.com/t?x=1' }), ['a.com', 'login.a.com']);
});
test('a token is asked for with what was typed, and a new one once when it is refused', async () => {
  const text = HOMES.replace('@ConnectorKey Authorization: Basic {{@PMSUsername}}:{{@PMSPassword}}', '@ConnectorToken /oauth/token?grant_type=client_credentials&client_id={{@ClientID}}&client_secret={{@ClientSecret}}'); let good = 'T2';
  const w = world((url, how) => /oauth/.test(url) ? { access_token: good, expires_in: 3600 } : how.headers.authorization === 'Bearer ' + good ? { user: { id: 1, name: 'A' } } : { status: 401, data: null }), a = adapter(read(text, who), { born: 'homebook', name: 'HomeBook' }, w), creds = { clientid: 'i', clientsecret: 's' };
  const got = await a.issue(creds); assert.deepStrictEqual([got.token, w.asked[0][1].method, w.asked[0][1].form], ['T2', 'POST', { grant_type: 'client_credentials', client_id: 'i', client_secret: 's' }]); assert.strictEqual(a.keyed, false);
  let renewed = 0; const c = a.open({ lane: 'x', token: 'T1', creds, renew: async () => { renewed++; return 'T2'; } }); assert.strictEqual((await a.account(c)).id, '1'); assert.strictEqual(renewed, 1); good = 'T3'; await assert.rejects(() => c.get('/me'), e => e.kind === 'pair');
});
test('an app that says it is busy is waited for, one that fails is asked again, and what it says is told as it is', async () => {
  let n = 0; const d = read(HOMES, who), creds = { pmsusername: 'u', pmspassword: 'p' }, w = world(() => (++n === 1 ? { status: 429, data: null, headers: { 'retry-after': '1' } } : n === 2 ? { status: 503, data: null } : { user: { id: 1 } })); let clock = 0;
  const c = adapter(d, { born: 'h', name: 'H' }, { ...w, now: () => clock, sleep: async ms => { clock += ms; } }).open({ lane: 'x', token: 't', creds }); await c.get('/me'); assert.strictEqual(n, 3); assert.ok(clock >= 1000); assert.strictEqual(c.spent().limited, 1);
  const bad = async status => { const x = adapter(d, { born: 'h', name: 'H' }, { ...world(() => ({ status, data: null })), now: () => clock, sleep: async ms => { clock += ms; } }).open({ lane: 'x', token: 't', creds }); return x.get('/me').then(() => '', e => e.kind); }; assert.deepStrictEqual([await bad(403), await bad(404), await bad(500), await bad(0)], ['pair', 'missing', 'error', 'network']);
  const odd = adapter(d, { born: 'h', name: 'H' }, world({ '/v2/homes': { items: 'none' } })).open({ lane: 'x', token: 't', creds }); await assert.rejects(() => all(adapter(d, { born: 'h', name: 'H' }, world({})).kinds[0].pull(odd, {})), /with no list where its description says/);
  // one that gives the same page for ever is read once
  const same = adapter(d, { born: 'h', name: 'H' }, world(() => ({ items: [{ id: 1 }, { id: 2 }] }))); assert.strictEqual((await all(same.kinds[0].pull(same.open({ lane: 'z', token: 't', creds }), {}))).length, 2);
});
test('only a description whose maker and last writer may say where a key goes counts', async () => {
  const rows = [{ id: 1, version: 1, hashtag: 'A', body: CITY, creator: 5, hand: 5 }, { id: 2, version: 2, hashtag: 'B', body: HOMES, creator: 5, hand: 9 }, { id: 3, version: 3, hashtag: 'C', body: HOMES.replace('HomeBook', 'Nine'), creator: 9, hand: 5 }, { id: 4, version: 4, hashtag: 'D', body: HOMES.replace('/homes?', 'homes?').replace('HomeBook', 'Broken'), creator: 2738, hand: 2738 }], logs = [];
  const q = async (sql, args) => (/FROM mench\.intents/.test(sql) ? rows : /FROM mench\.entities/.test(sql) ? args.flat(2).filter(x => typeof x === 'string' && !/^nobody/.test(x)).map(h => ({ id: 100 + h.length, handle: h, born: h })) : []); const b = require('../born'), M = require('./3900164.pmsmodel'), was = b.idOf, looked = M.look; b.idOf = async () => 77; M.look = async () => {};
  try { const s = Said({ q, home: () => 2738, approvers: async () => [5], log: l => logs.push(l) }), got = await s.all(); assert.deepStrictEqual([...got.by.values()].map(d => d.hashtag), ['A']); assert.ok(logs.some(l => /#D describes a connector that cannot work/.test(l))); assert.ok(got.stamp.startsWith('1.2.3.4/'));
    const d = got.by.get(107), app = { id: 107, born: 'thecity', name: 'The City' }; assert.strictEqual(s.adapterOf(d, app), s.adapterOf(d, app), 'made once'); assert.strictEqual(s.adapterOf(d, app).said, 'A'); assert.deepStrictEqual((await s.check(CITY)).wrong, []);
    // and one that cannot work is not kept, where the word of whoever writes it counts
    const says = (text, id, ref = 77) => s.refusal(null, { me: { id }, text, parsed: { refs: [{ sign: '@', node: { id: ref } }] } }); assert.strictEqual(await says(CITY, 5), ''); assert.match(await says(CITY.replace('@Listings /records', '@Listings records'), 5), /cannot work yet: .*a path begins with/);
    assert.strictEqual(await says('@ConnectorSpeaksTo is what a line begins with', 5), '', 'one that names no app describes nothing'); assert.strictEqual(await says(CITY.replace('@Listings /records', '@Listings records'), 9), ''); assert.strictEqual(await says('@ConnectorSpeaksTo @TheCity', 5, 78), ''); } finally { b.idOf = was; M.look = looked; }
});
