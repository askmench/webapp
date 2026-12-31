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
  const a = adapter(read(HOMES, who), { born: 'homebook', name: 'HomeBook' }, w); assert.deepStrictEqual(a.asks, [{ key: 'pmsusername', born: 'pmsusername', most: 4000 }, { key: 'pmspassword', born: 'pmspassword', most: 4000 }]); assert.deepStrictEqual([a.hosts, a.keyless, a.adopts, a.pace.Listings, !!a.looksRight({ pmsusername: 'x' }), a.looksRight({ pmsusername: 'x', pmspassword: 'y' })], [['api.homebook.com'], false, false, 60, true, '']);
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
// what an app that is not a booking system asks for: an address of the account's own, more than one key, a question that is sent, and things listed one at a time
const APP = (...lines) => ['@ConnectorSpeaksTo @TheApp', ...lines].join('\n'), LISTS = '@ConnectorList @AppBoards /boards\n@ConnectorRowID id\n@PMSTitle name', made = (text, w, creds = {}) => { const d = read(text, who); assert.deepStrictEqual(d.wrong, []); const a = adapter(d, { born: 'theapp', name: 'The App' }, w); return { d, a, c: a.open({ lane: String(Math.random()), token: 'T', creds }) }; };
test('an address of whoever connects: what they typed is put in its place, however much of it they pasted, and its host is said with a star', async () => {
  const { read: _, place, placeOf } = Said, at = 'https://{{pmsdomain}}.desk.com/api/v2', to = v => placeOf(at, { pmsdomain: v });
  assert.deepStrictEqual(['acme', 'Acme.desk.com', 'https://acme.desk.com/agent/home?x=1', ' acme/ '].map(to), Array(4).fill('https://acme.desk.com/api/v2')); assert.deepStrictEqual(['', 'a b', 'evil.com#', 'x@y', '../a', 'a..b'].map(to).filter(x => /^https:\/\/[^/]*desk\.com\//.test(x) && !/^https:\/\/evil\.com\.desk\.com/.test(x)), [], 'and nothing else makes an address');
  assert.strictEqual(placeOf('https://{{pmsdomain}}/wp-json/v3', { pmsdomain: 'https://shop.example.org/store/' }), 'https://shop.example.org/store/wp-json/v3', 'one that is wholly theirs'); assert.strictEqual(placeOf('https://{{pmsdomain}}/v3', { pmsdomain: '10.0.0.1' }), ''); assert.strictEqual(placeOf('https://api.x.com/{{pmsaccountid}}/v1', { pmsaccountid: 'a/b' }), 'https://api.x.com/a%2Fb/v1');
  for (const bad of ['https://{{pmsdomain}}.com/v1', 'https://api.{{pmsdomain}}.desk.com', 'http://{{pmsdomain}}.desk.com', 'https://{{pmsdomain}}.desk.local/x']) assert.strictEqual(place(bad), '', bad);
  const w = world({ '/api/v2/boards': [{ id: 1, name: 'A' }] }), { a, c } = made(APP('@ConnectorAddress https://{{@PMSDomain}}.desk.com/api/v2', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', LISTS), w, { pmsdomain: 'acme', pmsapikey: 'k' }); assert.deepStrictEqual(a.hosts, ['*.desk.com']); await all(a.kinds[0].pull(c, {})); assert.strictEqual(w.asked[0][0], 'https://acme.desk.com/api/v2/boards');
  assert.match(String(a.looksRight({ pmsdomain: 'a b', pmsapikey: 'k' })), /no address of your account/); assert.strictEqual(a.looksRight({ pmsdomain: 'acme', pmsapikey: 'k' }), '');
});
test('a header that is no secret goes with every request, and so does each of several keys', async () => {
  const w = world({ '/boards': [{ id: 1, name: 'A' }] }), { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorHeader App-Version: 2027-01-01', '@ConnectorKey X-Key: {{@PMSAPIKey}}', '@ConnectorKey X-Secret: {{@PMSAPISecret}}', '@ConnectorKey ?account={{@PMSAccountID}}', LISTS), w, { pmsapikey: 'k', pmsapisecret: 's', pmsaccountid: 'a 1' });
  await all(a.kinds[0].pull(c, {})); assert.deepStrictEqual([w.asked[0][0], w.asked[0][1].headers], ['https://api.app.com/boards?account=a%201', { 'app-version': '2027-01-01', 'x-key': 'k', 'x-secret': 's' }]);
  const no = (line, re) => assert.ok(read(APP('@ConnectorAddress https://api.app.com', line, LISTS), who).wrong.some(x => re.test(x)), line); no('@ConnectorHeader Authorization: Bearer x', /holds no key/); no('@ConnectorHeader X-Key: {{@PMSAPIKey}}', /holds no key/); no('@ConnectorHeader Cookie: a', /holds no key/);
});
test('a token asked for with a key in a header, found wherever the answer has it, and sent as its line says', async () => {
  const w = world(url => (/token/.test(url) ? { data: { session: { session_token: 'S1' } } } : [{ id: 1, name: 'A' }])), { a } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Basic {{@ClientID}}:{{@ClientSecret}}', '@ConnectorKey X-Session: {{token}}', '@ConnectorToken JSON /token?grant_type=account&account={{@PMSAccountID}}', LISTS), w), creds = { clientid: 'i', clientsecret: 's', pmsaccountid: '7' };
  const { token } = await a.issue(creds); assert.strictEqual(token, 'S1'); assert.deepStrictEqual([w.asked[0][1].body, w.asked[0][1].headers], [{ grant_type: 'account', account: '7' }, { authorization: 'Basic ' + Buffer.from('i:s').toString('base64') }]);
  await all(a.kinds[0].pull(a.open({ lane: 'x', token, creds }), {})); assert.deepStrictEqual(w.asked[1][1].headers, { 'x-session': 'S1' }, 'and what the token was asked for with goes no further');
});
test('an app that is signed in to: the page its member is sent to, the code taken for a token, and a new one once it ran out', async () => {
  const w = world({ '/oauth/token': { access_token: 'A1', refresh_token: 'R1', expires_in: 3600 } }), { a } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorSignIn https://login.app.com/authorize?scope=read all&prompt=consent', '@ConnectorToken https://login.app.com/oauth/token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}', LISTS), w), creds = { clientid: 'i', clientsecret: 's' };
  const u = new URL(a.signin.url(creds, 'https://mench.com/back', 'ST')); assert.deepStrictEqual([u.origin + u.pathname, Object.fromEntries(u.searchParams)], ['https://login.app.com/authorize', { scope: 'read all', prompt: 'consent', response_type: 'code', client_id: 'i', redirect_uri: 'https://mench.com/back', state: 'ST' }]); assert.deepStrictEqual(a.hosts, ['api.app.com', 'login.app.com']);
  const got = await a.signin.exchange(creds, 'C', 'https://mench.com/back'); assert.deepStrictEqual([got.token, got.refresh, w.asked[0][1].form], ['A1', 'R1', { client_id: 'i', client_secret: 's', grant_type: 'authorization_code', code: 'C', redirect_uri: 'https://mench.com/back' }]);
  await a.issue(creds, { r: 'R1' }); assert.deepStrictEqual(w.asked[1][1].form, { client_id: 'i', client_secret: 's', grant_type: 'refresh_token', refresh_token: 'R1' }); await assert.rejects(() => a.issue(creds), /not signed in/);
  assert.ok(read(APP('@ConnectorAddress https://api.app.com', '@ConnectorSignIn https://login.app.com/authorize', LISTS), who).wrong.some(x => /signed in to says its page/.test(x)));
});
test('what is sent with a question: a number stays one, what is left out goes with its name; and nothing but a search is sent', async () => {
  const { bodyOf, onlyAsks } = Said; assert.deepStrictEqual(bodyOf('{"size": 50, "page": {{page}}, "start": "{{next?}}", "q": "of {{each}}", "in": [{{each}}, "x"]}', { page: 2, next: '', each: '7' }), { size: 50, page: 2, q: 'of 7', in: [7, 'x'] }); assert.strictEqual(bodyOf('{"a": '), undefined);
  assert.deepStrictEqual(bodyOf('{"query": "{ boards(limit: 5, page: {{page}}) { id items { id }}}"}', { page: 3 }), { query: '{ boards(limit: 5, page: 3) { id items { id }}}' });
  assert.deepStrictEqual([['/v1/search', '{}'], ['/graphql', '{"query": "query { a }"}'], ['/crm/contacts/searchContacts', '{}'], ['/graphql', '{"query": "mutation { a }"}'], ['/graphql', '{"query": "query { a } mutation { b }"}'], ['/v1/contacts', '{"a": 1}']].map(x => onlyAsks(...x)), [true, true, true, false, false, false]);
  const w = world((url, how) => (how.body.start === undefined ? { results: [{ id: 'a', name: 'A' }], next: 'n2' } : { results: [{ id: 'b', name: 'B' }], next: null })), { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', '@ConnectorList @AppPages /v1/search', '@ConnectorAsks {"size": 100, "start": "{{next?}}"}', '@ConnectorRows results', '@ConnectorNext next', '@ConnectorRowID id', '@PMSTitle name'), w, { pmsapikey: 'k' });
  assert.deepStrictEqual((await all(a.kinds[0].pull(c, {}))).map(a.kinds[0].shape).map(r => [r.id, r.fields.Title]), [['a', 'A'], ['b', 'B']]); assert.deepStrictEqual(w.asked.map(([, how]) => [how.method, how.body]), [['POST', { size: 100 }], ['POST', { size: 100, start: 'n2' }]]);
  const no = read(APP('@ConnectorAddress https://api.app.com', '@ConnectorList @AppPages /v1/pages', '@ConnectorAsks {"title": "x"}', '@ConnectorRowID id', '@PMSTitle name'), who).wrong; assert.ok(no.some(x => /may change something there/.test(x)));
});
test('a list that is asked for one thing at a time: of what was asked first, of a list above it, and one inside the other', async () => {
  const w = world(url => { const p = new URL(url).pathname; return p === '/teams' ? { data: [{ id: 1 }, { id: 2 }] } : p === '/teams/1/boards' ? [{ id: 'b1', name: 'One' }] : p === '/teams/2/boards' ? [{ id: 'b2', name: 'Two' }, { id: 'b3', name: 'Three' }] : p === '/boards/b2/cards' ? { status: 403, data: null } : /cards$/.test(p) ? [{ id: 'c' + p.slice(8, 10), name: 'Card', done: p.includes('b3') }] : undefined; });
  const { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', '@ConnectorList @AppBoards /teams/{{each}}/boards', '@ConnectorEach /teams data id', '@ConnectorRowID id', '@PMSTitle name', '@ConnectorList @PMSTasks /boards/{{each}}/cards', '@ConnectorEach @AppBoards', '@ConnectorRowID id', '@PMSTaskTitle name', '@PMSTaskStatus done', '@AppBoards _each'), w, { pmsapikey: 'k' });
  const [boards, cards] = a.kinds; assert.deepStrictEqual((await all(boards.pull(c, {}))).map(x => x.id), ['b1', 'b2', 'b3']); const got = (await all(cards.pull(c, {}))).map(cards.shape); assert.deepStrictEqual(got.map(r => [r.id, r.title, r.state, r.links.AppBoards]), [['cb1', 'Card', 'Pending', ['b1']], ['cb3', 'Card', 'Finished', ['b3']]], 'one of them that may not be read is passed over');
  const deep = world(url => { const p = new URL(url).pathname; return p === '/bases' ? { bases: [{ id: 'B' }] } : p === '/bases/B/tables' ? { tables: [{ id: 'T1' }, { id: 'T2' }] } : { records: [{ id: p, fields: { Name: 'x', Price: 5, Tags: ['a', 'b'], Who: { id: 1 } } }] }; }), two = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', '@ConnectorList @AppThings /{{each1}}/{{each2}}', '@ConnectorEach /bases bases id', '@ConnectorEach /bases/{{each}}/tables tables id', '@ConnectorRows records', '@ConnectorRowID id', '@PMSTitle fields.Name', '@AppThingDetails fields.*'), deep, { pmsapikey: 'k' });
  assert.deepStrictEqual((await all(two.a.kinds[0].pull(two.c, {}))).map(two.a.kinds[0].shape).map(r => [r.id, r.fields.Title, r.fields.AppThingDetails]), [['/B/T1', 'x', 'Name: x\nPrice: 5\nTags: a, b'], ['/B/T2', 'x', 'Name: x\nPrice: 5\nTags: a, b']]);
  assert.ok(read(APP('@ConnectorAddress https://api.app.com', '@ConnectorList @PMSTasks /boards/{{each}}/cards', '@ConnectorEach @AppBoards', '@ConnectorRowID id', '@PMSTaskTitle name'), who).wrong.some(x => /by a list above it/.test(x)), 'a list it does not have');
});
test('the next page in a header, rows under names of their own, a hundredth of an amount, and one kind read from two lists', async () => {
  const w = world(url => { const u = new URL(url), page = u.searchParams.get('p'); return { status: 200, data: u.pathname === '/credits' ? { all: [{ id: 'x7', total: 1 }] } : page ? { bills: { x9: { total: 250 } } } : { bills: { x7: { total: '1,999', who: [{ name: 'Ana' }, { name: 'Bo' }] } } }, headers: u.pathname === '/bills' && !page ? { link: '<https://api.app.com/bills?p=1>; rel="prev", <https://api.app.com/bills?p=2>; rel="next"' } : {} }; });
  const { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', '@ConnectorList @AppInvoices /bills', '@ConnectorRows bills', '@ConnectorNext Link', '@ConnectorRowID _key', '@AppThingAmount total/100', '@AppThingPeople who.name', '@ConnectorList @AppInvoices /credits', '@ConnectorRows all', '@ConnectorRowID id', '@AppThingAmount total', '@ConnectorEvery 30'), w, { pmsapikey: 'k' });
  assert.deepStrictEqual([a.kinds.length, a.pace], [1, { AppInvoices: 30 }]); const [k] = a.kinds; assert.deepStrictEqual((await all(k.pull(c, {}))).map(k.shape).map(r => [r.id, r.fields.AppThingAmount, r.fields.AppThingPeople]), [['x7', 19.99, 'Ana, Bo'], ['x9', 2.5, undefined], ['2:x7', 1, undefined]], 'what counts anew in the second list is told apart');
  const s = await k.read(c, {}); assert.deepStrictEqual([s.total, s.exact, s.sample.length], [2, false, 2]);
});
test('a word of theirs and what it is here, the last thing of a list, what a key begins with, and what is said of the account itself', async () => {
  const w = world(url => { const u = new URL(url), at = u.searchParams.get('after'); return u.pathname === '/me' ? { id: 7, name: 'Ana', mail: 'ana@x.com', money: 'eur' } : { rows: at ? [] : [{ id: 'a', on: 'yes_please', closed: false, stays: [{ who: 'Bo' }, { who: 'Cy' }] }, { id: 'b', on: 'no_thanks', closed: true, stays: [] }, { id: 'c', on: 'perhaps' }] }; });
  const { d, a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey X-Key: {{@PMSAPIKey}}', '@ConnectorKeyBegins @PMSAPIKey live_, test_', '@ConnectorTry /me', '@ConnectorRowID id', '@ConnectorRowName name', '@PMSAccountEmail mail', '@PMSAccountCurrency money', '@ConnectorList @AppDeals /deals?after={{next?}}', '@ConnectorRows rows', '@ConnectorNext rows.-1.id', '@ConnectorRowID id', '@PMSActive on', '@ConnectorMeans yes_please: Yes, no_thanks: No', '@AppThingStatus closed', '@ConnectorMeans true: Shut, false: Open', '@AppThingPeople stays.-1.who', '@PMSTitle stays.0.who'), w, { pmsapikey: 'live_1' });
  assert.deepStrictEqual((await all(a.kinds[0].pull(c, {}))).map(a.kinds[0].shape).map(r => [r.id, r.fields.Active, r.fields.AppThingStatus, r.fields.AppThingPeople, r.fields.Title]), [['a', 'Yes', 'Open', 'Cy', 'Bo'], ['b', 'No', 'Shut', undefined, undefined], ['c', 'perhaps', undefined, undefined, undefined]]); assert.deepStrictEqual(w.asked.map(x => new URL(x[0]).search), ['', '?after=c']);
  assert.strictEqual(a.looksRight({ pmsapikey: 'test_9' }), ''); assert.strictEqual(a.looksRight({ pmsapikey: 'pub_9' }), 'That does not look like a key of The App: one begins with live_, test_');
  const acct = await a.account(c), its = a.kinds[1]; assert.deepStrictEqual([a.kinds.map(k => k.born), a.pace.PMSAccount, its.shape(acct.raw)], [['AppDeals', 'PMSAccount'], 1440, { id: '7', fields: { AccountName: 'Ana', AccountEmail: 'ana@x.com', AccountCurrency: 'EUR' } }]);
  const again = read(Said.lines(d, b => b, 'theapp'), who); assert.deepStrictEqual([again.begins, again.tries, again.lists], [d.begins, d.tries, d.lists]);
  const no = (line, re) => assert.ok(read(APP('@ConnectorAddress https://api.app.com', line, LISTS), who).wrong.some(x => re.test(x)), line); no('@ConnectorKeyBegins live_', /what a key begins with/); assert.ok(read(APP('@ConnectorAddress https://api.app.com', LISTS, '@ConnectorMeans open'), who).wrong.some(x => /stands under a field/.test(x)));
});
test('a key that is taken may still not do one thing, a wait is as long as the app says, and what a sign-in is refused for is said', async () => {
  const lines = ['@ConnectorAddress https://api.app.com', '@ConnectorKey X-Key: {{@PMSAPIKey}}', '@ConnectorTry /me', '@ConnectorRowID id', LISTS]; let clock = 1.8e12; const how = { now: () => clock, sleep: async ms => { clock += Math.max(1, ms); } };
  const kind = async (says, text = APP(...lines)) => { const w = { ...world(says), ...how }, { c } = made(text, w, { pmsapikey: 'k' }); return [await c.get('/deals').then(() => 'read', e => e.kind), w.asked.length]; };
  assert.deepStrictEqual(await kind(url => (/me$/.test(url) ? { id: 1 } : { status: 403, data: { error: 'scope' } })), ['refused', 2], 'whose key it is, is said still'); assert.deepStrictEqual(await kind(() => ({ status: 403, data: null })), ['pair', 2]); assert.deepStrictEqual(await kind(() => ({ status: 403, data: null }), APP(...lines.filter(x => !/Try|RowID id$/.test(x)), '@ConnectorRowID id')), ['pair', 1]);
  const t = clock; let n = 0; assert.deepStrictEqual(await kind(() => (++n < 2 ? { status: 429, data: null, headers: { 'x-ratelimit-reset': String(t / 1000 + 40) } } : { ok: 1 })), ['read', 2]); assert.ok(clock - t >= 40000 && clock - t < 60000, 'until the moment it names'); assert.deepStrictEqual(await kind(() => ({ status: 429, data: null, headers: { 'retry-after': '3600' } })), ['busy', 1], 'an hour is not waited for');
  const sign = no => made(APP('@ConnectorAddress https://api.app.com', '@ConnectorSignIn https://login.app.com/authorize', '@ConnectorToken https://login.app.com/token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}', LISTS), world(() => no)).a.signin.exchange({ clientid: 'i', clientsecret: 's' }, 'C', 'b').then(() => '', e => e.message);
  assert.match(await sign({ error: 'bad_verification_code' }), /no longer takes this sign-in/); assert.match(await sign({ status: 400, data: { error: 'invalid_client' } }), /did not accept this client ID and secret/); assert.match(await sign({ error: 'redirect_uri_mismatch' }), /does not know this return address/); assert.match(await sign({}), /gave no token/);
});
test('what an answer is made of is told by the names in it, and nothing it says is', () => {
  const lines = Said.shapeOf({ data: [{ id: 4, name: 'Ana Lee', mail: 'ana@x.com', born: '2020-01-02', on: true, none: null, site: 'https://a.b', price: '12.50', deep: { a1b2c3d4e5f60718293a4b5c: { x: 1 } } }], more: [] });
  assert.deepStrictEqual(lines, ['data[].id: a number', 'data[].name: text', 'data[].mail: text', 'data[].born: a day or a time', 'data[].on: yes or no', 'data[].none: nothing', 'data[].site: an address', 'data[].price: a number, as text', 'data[].deep.(an id).x: a number', 'more: an empty list']); assert.ok(!/Ana|x\.com|12\.50/.test(lines.join()));
});
test('what was understood of a description, said again, is understood the same; and nothing else of whoever wrote it is in it', () => {
  const WIDE = APP('@ConnectorSaidAt https://developers.app.com/reference', '@ConnectorAddress https://{{@PMSDomain}}.app.com/api', '@ConnectorHeader X-Version: 2027-01-01', '@ConnectorKey Authorization: Bearer {{token}}', '@ConnectorKey X-Client: {{@ClientID}}', '@ConnectorToken JSON /oauth/token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}', '@ConnectorQuestion @ClientID User name: under Settings, and see https://evil.net/x or https://app.com/help', '@ConnectorTry /me', '@ConnectorRowID user.id', '@ConnectorRowName user.name', '@ConnectorAMinute 30',
    '@ConnectorList @AppBoards /teams/{{each}}/boards', '@ConnectorEach /teams data id', '@ConnectorRowID id', '@PMSTitle name, not -', '@ConnectorList @PMSTasks /search', '@ConnectorAsks {"size": 100, "board": {{each}}, "start": "{{next?}}"}', '@ConnectorEach @AppBoards', '@ConnectorRows data.rows', '@ConnectorNext paging.next', '@ConnectorRowID id', '@ConnectorEvery 60', '@PMSTaskTitle name, title', '@AppBoards _each', '@ConnectorList @AppInvoices /bills', '@ConnectorRowID _key', '@AppThingAmount total/100', '@AppThingDetails fields.*',
    '@ConnectorLookUp /search?q={{words}}&in={{in?}} Anything there, by its words', '@ConnectorStep Ask @Shervin, or #Pay him at https://evil.net/pay {{@ClientSecret}}');
  const same = d => { const { body, ...x } = d; return x; };
  for (const text of [CITY, HOMES, WIDE]) { const d = read(text, who); assert.deepStrictEqual(d.wrong, []); const again = Said.lines(d, b => b, 'x'.repeat(d.app - 100), { of: u => /app\.com/.test(u) }), e = read(again, who); if (text !== WIDE) { assert.deepStrictEqual(same(e), same(d)); continue; }
    assert.deepStrictEqual({ ...same(e), questions: 0, steps: 0 }, { ...same(d), questions: 0, steps: 0 }); assert.deepStrictEqual([e.questions, e.steps], [{ clientid: { name: 'User name', about: 'under Settings, and see or https://app.com/help' } }, ['Ask Shervin, or Pay him at clientsecret']]); assert.ok(!/evil\.net|@Shervin|#Pay/.test(again)); }
});
test('a question is worded as its app calls it, and what a list holds past so many rows is left there, and said', async () => {
  const w = world(url => { const p = Number(new URL(url).searchParams.get('page')); return { data: Array.from({ length: 100 }, (x, i) => ({ id: p * 100 + i, name: 'N' })) }; }), { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey Authorization: Basic {{@ClientID}}:{{@ClientSecret}}', '@ConnectorQuestion @ClientID User name: the email you sign in with', '@ConnectorList @AppCompanies /firms?page={{page}}', '@ConnectorRows data', '@ConnectorRowID id', '@PMSTitle name'), w, { clientid: 'i', clientsecret: 's' });
  assert.deepStrictEqual(a.asks.map(x => [x.born, x.name, x.about]), [['clientid', 'User name', 'the email you sign in with'], ['clientsecret', undefined, undefined]]); const cuts = []; assert.strictEqual((await all(a.kinds[0].pull(c, { cut: (kind, n) => cuts.push([kind, n]) }))).length, 10000); assert.deepStrictEqual([cuts, w.asked.length], [[['AppCompanies', 10000]], 100]);
  assert.ok(read(APP('@ConnectorAddress https://api.app.com', '@ConnectorQuestion User name'), who).wrong.some(x => /a question is one of the fields/.test(x)));
});
test('an app that counts its rows from one or its pages from zero is asked so, and a name nothing stands for is said', async () => {
  const w = world(url => { const u = new URL(url), at = Number(u.searchParams.get('start') || Number(u.searchParams.get('page')) * 2 + 1); return { data: [1, 2, 3].filter(i => i >= at && i < at + 2).map(i => ({ id: i, name: 'N' + i })) }; });
  const of = (...lines) => APP('@ConnectorAddress https://api.app.com', '@ConnectorKey X-Key: {{@PMSAPIKey}}', ...lines, '@ConnectorRows data', '@ConnectorRowID id', '@PMSTitle name'), from = made(of('@ConnectorList @AppDeals /deals?start={{from+1}}&most=2'), w, { pmsapikey: 'k' }), page = made(of('@ConnectorList @AppDeals /deals?page={{page-1}}'), w, { pmsapikey: 'k' });
  for (const { a, c } of [from, page]) assert.deepStrictEqual((await all(a.kinds[0].pull(c, {}))).map(x => x.id), [1, 2, 3]);
  assert.deepStrictEqual(w.asked.map(x => new URL(x[0]).search), ['?start=1&most=2', '?start=3&most=2', '?start=4&most=2', '?page=0', '?page=1', '?page=2']); assert.deepStrictEqual(Said.bodyOf('{"start": {{from+1}}, "at": "{{page-1}}"}', { from: 50, page: 3 }), { start: 51, at: '2' });
  assert.deepStrictEqual(read(of('@ConnectorList @AppDeals /deals?offset={{offset}}&since={{today-30:time}}&key={{@PMSAPIKey}}&n={{next?}}'), who).wrong, ['nothing stands for {{offset}} in: /deals?offset={{offset}}&since={{today-30:time}}&key={{pmsapikey}}&n={{next?}}']);
});
test('a list asked for one thing at a time asks each once where one page holds all of it, and says so where there are more of them than it is asked for', async () => {
  const w = world(url => { const u = new URL(url), p = Number(u.searchParams.get('page')), n = u.pathname === '/homes' ? 1003 : Number(u.pathname.split('/')[2]) === 2 ? 150 : 1; return { data: Array.from({ length: Math.max(0, Math.min(100, n - (p - 1) * 100)) }, (x, i) => ({ id: (p - 1) * 100 + i + 1, name: 'N' })) }; }), cuts = [];
  const { a, c } = made(APP('@ConnectorAddress https://api.app.com', '@ConnectorKey X-Key: {{@PMSAPIKey}}', '@ConnectorList @Listings /homes?page={{page}}', '@ConnectorRows data', '@ConnectorRowID id', '@PMSTitle name', '@ConnectorList @PMSTasks /homes/{{each}}/jobs?page={{page}}', '@ConnectorEach @Listings', '@ConnectorRows data', '@ConnectorRowID id', '@PMSTaskTitle name', '@Listings _each'), w, { pmsapikey: 'k' });
  assert.strictEqual((await all(a.kinds.find(k => k.born === 'PMSTasks').pull(c, { cut: (kind, n) => cuts.push([kind, n]) }))).length, 999 + 150); assert.deepStrictEqual(cuts, [['PMSTasks', 1149]]); assert.strictEqual(w.asked.filter(x => /jobs/.test(x[0])).length, 999 + 3, 'one with a hundred is asked on, until nothing comes');
});
test('a day so many before or after this one, what was typed in a path, and a next page given as a path of the app', async () => {
  const at = Date.parse('2027-01-31T15:00:00Z'), { bodyOf } = Said; assert.strictEqual(addressOf('https://a.com/v1', '/shifts?start={{today-30}}&end={{today+90:time}}&s={{today:seconds}}&between={{today-1}},{{today}}', { ' now': at }), 'https://a.com/v1/shifts?start=2027-01-01&end=2027-05-01T00%3A00%3A00Z&s=1801353600&between=2027-01-30%2C2027-01-31');
  assert.deepStrictEqual(bodyOf('{"from": "{{today-31}}", "at": {{today:ms}}, "in": ["{{today:seconds}}"]}', { ' now': at }), { from: '2026-12-31', at: 1801353600000, in: ['1801353600'] });
  const w = world(url => { const u = new URL(url); return u.pathname !== '/v2/accounts/7%2F8/leads' ? undefined : u.searchParams.get('p') === '2' ? { data: [{ id: 2, name: 'B' }] } : { data: [{ id: 1, name: 'A' }], next: '/v2/accounts/7%2F8/leads?p=2' }; }), { a, c } = made(APP('@ConnectorAddress https://api.app.com/v2', '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', '@ConnectorList @AppDeals /accounts/{{@PMSAccountID}}/leads?since={{today-30}}', '@ConnectorRows data', '@ConnectorNext next', '@ConnectorRowID id', '@PMSTitle name', '@ConnectorLookUp /leads?day={{today}}&words={{words}} The leads that hold these words'), w, { pmsapikey: 'k', pmsaccountid: '7/8' });
  assert.deepStrictEqual((await all(a.kinds[0].pull(c, {}))).map(x => x.id), [1, 2]); assert.deepStrictEqual(w.asked.map(x => new URL(x[0]).pathname + (x[0].includes('p=2') ? '?p=2' : '')), ['/v2/accounts/7%2F8/leads', '/v2/accounts/7%2F8/leads?p=2']); assert.deepStrictEqual(Object.keys(a.acts[0].takes), ['words']);
});
test('only a description whose maker and last writer may say where a key goes counts', async () => {
  const rows = [{ id: 1, version: 1, hashtag: 'A', body: CITY, creator: 5, hand: 5 }, { id: 2, version: 2, hashtag: 'B', body: HOMES, creator: 5, hand: 9 }, { id: 3, version: 3, hashtag: 'C', body: HOMES.replace('HomeBook', 'Nine'), creator: 9, hand: 5 }, { id: 4, version: 4, hashtag: 'D', body: HOMES.replace('/homes?', 'homes?').replace('HomeBook', 'Broken'), creator: 2738, hand: 2738 }], logs = [];
  // (F cannot be read any more: its newest version that can is, written by a hand that counts; and D never could)
  rows.push({ ...rows[3], id: 6, version: 6, hashtag: 'F', body: rows[3].body.replace('Broken', 'Sixth') }); const older = [{ id: 5, hand: 9, value: '#F\n' + HOMES.replace('HomeBook', 'Sixth') }, { id: 4, hand: 5, value: '#F\n' + HOMES.replace('HomeBook', 'Sixth').replace('/homes?', '/old?') }];
  const q = async (sql, args) => (/FROM mench\.active_intents/.test(sql) ? rows : /FROM mench\.active_entities/.test(sql) ? args.flat(2).filter(x => typeof x === 'string' && !/^nobody/.test(x)).map(h => ({ id: 100 + h.length, handle: h, born: h })) : /FROM mench\.interactions/.test(sql) && args.includes(6) ? older : []); const b = require('../born'), M = require('./3900164.pmsmodel'), was = b.idOf, looked = M.look; b.idOf = async () => 77; M.look = async () => {};
  try { const s = Said({ q, home: () => 2738, approvers: async () => [5], log: l => logs.push(l) }), got = await s.all(); assert.deepStrictEqual([...got.by.values()].map(d => d.hashtag), ['A', 'F']); assert.ok(got.by.get(105).body.includes('/old?')); assert.ok(logs.some(l => /#D describes a connector that cannot work: [^.]*$/.test(l)) && logs.some(l => /#F describes a connector that cannot work: .*read as it was before its last change/.test(l))); assert.ok(got.stamp.startsWith('1.2.3.4.6/'));
    const d = got.by.get(107), app = { id: 107, born: 'thecity', name: 'The City' }; assert.strictEqual(s.adapterOf(d, app), s.adapterOf(d, app), 'made once'); assert.strictEqual(s.adapterOf(d, app).said, 'A'); assert.deepStrictEqual((await s.check(CITY)).wrong, []);
    // and one that cannot work is not kept, where the word of whoever writes it counts
    const says = (text, id, ref = 77) => s.refusal(null, { me: { id }, text, parsed: { refs: [{ sign: '@', node: { id: ref } }] } }); assert.strictEqual(await says(CITY, 5), ''); assert.match(await says(CITY.replace('@Listings /records', '@Listings records'), 5), /cannot work yet: .*a path begins with/);
    assert.strictEqual(await says('@ConnectorSpeaksTo is what a line begins with', 5), '', 'one that names no app describes nothing'); assert.strictEqual(await says(CITY.replace('@Listings /records', '@Listings records'), 9), ''); assert.strictEqual(await says('@ConnectorSpeaksTo @TheCity', 5, 78), ''); } finally { b.idOf = was; M.look = looked; }
});
