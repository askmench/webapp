// The description of an app, read beside its program (3900164.beside.js). Mench, the app and the clock are stood in for. Run: node apps/3900164.beside.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), { fits, writes } = require('../tools/standin'), Beside = require('./3900164.beside'), Said = require('./3900164.said');
const { INCLUDE, REMOVAL } = require('../ids'), DAY = 86400000, T0 = Date.parse('2027-01-02T09:00:00Z');
const KIND = { Listings: 301, Reservations: 303 }, FIELD = { Nickname: 401, Title: 402, City: 403 }, E = { kind: new Map(Object.entries(KIND)), field: new Map(Object.entries(FIELD)), choice: new Map([['Amenities', 501]]) };
const AT = Object.fromEntries(Beside.HANDLES.map((h, i) => [h.toLowerCase(), 71 + i])), X = { same: 71, other: 72, not: 73, parts: 74, named: 75 };
const who = n => ({ id: 100 + String(n).length, born: String(n).toLowerCase() });
const HOMES = (address = 'https://api.homebook.com/v1') => `@ConnectorSpeaksTo @HomeBook
@ConnectorAddress ${address}
@ConnectorToken /token?grant_type=client_credentials&client_id={{@ClientID}}&client_secret={{@ClientSecret}}
@ConnectorList @Listings /homes?limit=100&skip={{from}}
@ConnectorRows results
@ConnectorRowID _id
@ConnectorRowName nickname
@PMSNickname nickname
@PMSTitle title
@PMSCity address.city`;
const PRICES = `@ConnectorSpeaksTo @PriceBook
@ConnectorAddress https://api.pricebook.com
@ConnectorKey X-Key: {{@PMSAPIKey}}
@ConnectorList @Listings /homes
@ConnectorRows results
@ConnectorRowID id
@PMSNickname name
@ConnectorList @Reservations /stays
@ConnectorRows results
@ConnectorRowID id
@PMSTitle code`;
const rows = () => [{ _id: 'a1', nickname: 'Loft', title: 'A loft', address: { city: 'Vancouver' } }, { _id: 'a2', nickname: 'Cabin', title: 'A cabin', address: { city: 'Whistler' } }];

/** a Mench of links, an app that answers what it is asked, and a connection of it whose program reads the same rows */
function world({ text = HOMES(), theirs = rows(), ours = rows(), status = 200, more = {}, token = undefined } = {}) {      // (token: what the connection keeps; left out, one that lasts half a day from whenever it is asked for)
  const w = { t: T0, links: [], ids: 1000, calls: [], program: 0, theirs, ours, status, token, log: [] }, d = Said.read(text, who);
  w.q = async (sql, args) => { const made = writes(sql, args, c => { const id = ++w.ids; if (c.replaces) w.links = w.links.filter(l => l.id !== Number(c.replaces)); if (c.type !== REMOVAL) w.links.push({ ...c, id, creator: c.by, at: new Date(w.t) }); return id; }); if (made) return made;
    return w.links.filter(fits(sql, args)).sort((a, b) => a.id - b.id); };
  const call = async url => { w.calls.push(String(url)); return w.status !== 200 ? { status: w.status, data: { error: 'no' }, headers: {} } : /\/homes/.test(url) ? { status: 200, data: { results: w.theirs }, headers: {} } : { status: 404, data: null, headers: {} }; };
  const program = { born: 'HomeBook', before: ['api.homebook.com'], account: async () => ({ id: 'acc', raw: { id: 'acc' } }), ...more,
    kinds: [{ born: 'Listings', read: async () => { w.program++; return { total: w.ours.length, exact: true, sample: w.ours }; }, shape: r => ({ id: r._id, fields: { Nickname: r.nickname, Title: r.title, City: r.address.city }, custom: r.custom }) }] };
  w.conn = { id: 7, handle: 'HomeBookOne', site: 2738, pms: { id: d.app, name: 'HomeBook', adapter: program, asks: [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret' }] } };
  w.make = (o = {}) => Beside({ q: w.q, write: f => f(w.q), model: async () => E, said: { all: async () => ({ by: new Map([[w.conn.pms.id, d]]) }), call }, program: b => (String(b).toLowerCase() === 'homebook' ? program : null), conns: async which => [w.conn].filter(c => which(c.pms)),
    client: async () => ({}), held: async () => (w.token === undefined ? { t: 'kept', u: w.t + DAY / 2 } : w.token), creds: async () => ({ clientId: 'id', clientSecret: 'secret' }), asked: async () => [], around: async () => ({ since: 0, holding: async () => [] }), at: async () => AT, pace: { gap: 0 }, now: () => w.t, log: l => w.log.push(l), ...o });
  w.of = list => w.links.filter(l => l.entity_in === X[list]).map(l => [l.num, l.value]).sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1]))); w.d = d; return w;
}

test('two records of one row: what came out otherwise is named part by part, and what is empty on both sides is the same', () => {
  const a = { id: 1, name: '', fields: { Nickname: 'Loft', City: 'Vancouver', Beds: 2, Notes: '' }, options: { Amenities: ['Wifi', 'Pool'] }, links: { Listings: ['7'] }, custom: [] };
  const b = { id: '1', name: 'Loft', fields: { Nickname: ' Loft ', City: 'Whistler', Beds: '2' }, options: { Amenities: ['Pool', 'Wifi'] }, links: { Listings: [7] } };
  assert.deepStrictEqual(Beside.partsOf(a, b), ['field City'], 'a number and its text are one, a name counts where both have one, and what is chosen or tied counts in whichever order');
  assert.deepStrictEqual(Beside.partsOf({ ...a, name: 'Attic', custom: [{ id: 'x', value: 1 }], options: { Amenities: ['Wifi'] }, links: { Listings: ['8'] } }, b), ['name', 'field City', 'choice Amenities', 'tie Listings', 'rest']);
  assert.deepStrictEqual(Beside.partsOf({ id: 1, fields: { Active: true, Tags: ['a', 'b'], Beds: 2.5 } }, { id: 1, fields: { Active: 'Yes', Tags: 'a, b', Beds: '2.5' } }), [], 'a field is compared as the import writes it');
  assert.ok(Beside.alike({ a: null, b: [], c: { d: '' } }, {}));
});
test('two samples: the rows both read are compared, and what only one read is counted', () => {
  const c = Beside.compare([{ id: 1, fields: { A: 'x' } }, { id: 2, fields: { A: 'y' } }, { id: 2, fields: { A: 'z' } }, { id: 3 }, null], [{ id: '2', fields: { A: 'q' } }, { id: 1, fields: { A: 'x' } }, { id: 9 }]);
  assert.deepStrictEqual({ ...c, parts: [...c.parts] }, { both: 2, other: 1, program: 1, description: 1, parts: [['field A', 1]] });
  const whole = (sample, total = sample.length, exact = true) => ({ total, exact, sample });
  assert.strictEqual(Beside.cameTo(whole([{ id: 1 }]), whole([{ id: 1 }])).how, 'same'); assert.strictEqual(Beside.cameTo(whole([]), whole([])).how, 'same', 'neither read a row');
  assert.deepStrictEqual([Beside.cameTo(whole([{ id: 1 }], 5), whole([{ id: 1 }], 4)).how, Beside.cameTo(whole([{ id: 1 }], 5, false), whole([{ id: 1 }], 4)).how], ['other', 'same'], 'another number of rows counts where both counted them all');
  const apart = Beside.cameTo(whole([{ id: 1 }]), whole([{ id: 2 }])); assert.deepStrictEqual([apart.how, apart.other, [...apart.parts.keys()]], ['other', 0, ['rest']], 'no row in common');
});
test('what stands from a day on: a day is counted once, and one that came out otherwise begins the count anew', () => {
  assert.deepStrictEqual(Beside.next({}, { how: 'same' }, '2027-01-02'), { same: '1', other: null, not: null });
  assert.deepStrictEqual(Beside.next({ same: { value: '6', day: '2027-01-01' } }, { how: 'same' }, '2027-01-02'), { same: '7', other: null, not: null });
  assert.deepStrictEqual(Beside.next({ same: { value: '6', day: '2027-01-02' } }, { how: 'same' }, '2027-01-02'), { other: null, not: null });
  assert.deepStrictEqual(Beside.next({ same: { value: '6', day: '2027-01-01' } }, { how: 'other', other: 3 }, '2027-01-02'), { same: null, other: '3', not: null });
  assert.deepStrictEqual(Beside.next({}, { how: 'not', status: 401 }, '2027-01-02'), { same: null, other: null, not: '401' });
  assert.ok(Beside.ready(['Listings', 'Guests'], new Map([['Listings', 14], ['Guests', 15]]), 14)); assert.ok(!Beside.ready(['Listings', 'Guests'], new Map([['Listings', 14]]), 14)); assert.ok(!Beside.ready([], new Map(), 14));
});

test('a description that reads as its program does is counted a day at a time, is asked once a day, and is never asked for a token', async () => {
  const w = world(), b = w.make(); const said = await b.turn();
  assert.ok(said && said.keep && /1 .*read beside their program\. Kinds read the same: 1\. Read otherwise: 0/.test(said.said), String(said && said.said)); assert.deepStrictEqual([w.of('same'), w.of('other'), w.of('not'), w.of('parts')], [[[301, '1']], [], [], []]);
  const asked = w.calls.length, read = w.program; assert.ok(asked > 0 && read === 1); assert.strictEqual(await b.turn(), '', 'read today already'); assert.deepStrictEqual([w.calls.length, w.program], [asked, read], 'and nothing was asked a second time');
  w.t += DAY; await b.turn(); w.t += DAY; await w.make().turn(); assert.deepStrictEqual(w.of('same'), [[301, '3']], 'whichever server reads it');
  await b.turn({ all: true }); assert.deepStrictEqual(w.of('same'), [[301, '3']], 'read by hand the same day, it is not counted twice');
  assert.ok(w.calls.every(u => !/token/.test(u)), 'the token it keeps is what it asks with'); assert.ok(w.calls.every(u => new URL(u).host === 'api.homebook.com'));
  assert.ok(w.links.every(l => l.creator === 7 && l.entity_out === 7 && l.type === INCLUDE), 'each a link from its list to the connection, written by the connection');
});
test('where the two make something else of a row, the connection says in how many rows and names each part, until they read the same again', async () => {
  const w = world(), b = w.make(); w.theirs[1].address.city = 'Squamish'; w.theirs[0].title = 'An attic'; w.theirs[1].title = 'A hut'; w.ours[0].custom = [{ id: 'c', value: 'x' }];
  const said = await b.turn(); assert.ok(/Read otherwise: 1/.test(said.said)); assert.deepStrictEqual([w.of('same'), w.of('other'), w.of('not')], [[], [[301, '2']], []]);
  assert.deepStrictEqual(w.of('parts'), [[301, '@301'], [301, '@402'], [301, '@403']], 'each field by its entity, and the kind itself for what is no field');
  const all = JSON.stringify(w.links) + w.log.join(' '); for (const word of ['Squamish', 'Whistler', 'An attic', 'A hut', 'Cabin']) assert.ok(!all.includes(word), 'nothing a record says is kept or logged');
  w.t += DAY; w.theirs[1].address.city = 'Whistler'; await b.turn(); assert.deepStrictEqual([w.of('other'), w.of('parts')], [[[301, '2']], [[301, '@301'], [301, '@402']]], 'a part that reads the same again is named no more');
  w.t += DAY; w.theirs[0].title = 'A loft'; w.theirs[1].title = 'A cabin'; delete w.ours[0].custom; await b.turn(); assert.deepStrictEqual([w.of('same'), w.of('other'), w.of('parts')], [[[301, '1']], [], []]);
  w.t += DAY; w.theirs[0].nickname = 'Attic'; await b.turn(); w.t += DAY; w.theirs[0].nickname = 'Loft'; await b.turn(); assert.deepStrictEqual(w.of('same'), [[301, '1']], 'the days in a row begin anew');
});
test('a description that names an address the key does not go to is asked nothing', async () => {
  const w = world({ text: HOMES('https://api.elsewhere.org/v1') }), b = w.make(); const said = await b.turn();
  assert.deepStrictEqual([w.calls, w.program, w.of('not'), w.of('same')], [[], 0, [[301, '0']], []]); assert.ok(/Not read by the description: 1/.test(said.said)); assert.ok(w.log.some(l => /names an address its key does not go to/.test(l)));
  const told = world({ text: HOMES('https://api.elsewhere.org/v1') }); await told.make({ asked: async () => ['api.elsewhere.org'] }).turn(); assert.deepStrictEqual(told.of('same'), [[301, '1']], 'where whoever gave the key said that it goes there, it is asked');
});
test('a connection whose token is not at hand waits for the next day, and one its description cannot ask says what the app answered', async () => {
  for (const token of [null, { t: '', u: T0 + DAY }, { t: 'old', u: T0 - 1000 }, { t: 'ends', u: T0 + 30000 }]) { const w = world({ token }); assert.strictEqual(await w.make().turn(), ''); assert.deepStrictEqual([w.calls, w.program, w.links], [[], 0, []]); }
  const w = world({ status: 401 }), b = w.make(); const said = await b.turn(); assert.ok(/Not read by the description: 1/.test(said.said)); assert.deepStrictEqual([w.of('not'), w.program], [[[301, '401']], 1], 'what its program read is what it could not be asked for');
  assert.ok(w.calls.length <= 2 && w.calls.every(u => !/token/.test(u)), 'no new token is asked for where the kept one is refused'); assert.ok(w.log.every(l => !/secret|kept/.test(l)));
  w.t += DAY; w.status = 200; await b.turn(); assert.deepStrictEqual([w.of('not'), w.of('same')], [[], [[301, '1']]]);
  const busy = world({ status: 429 }); await busy.make().turn(); assert.deepStrictEqual(busy.of('not'), [[301, '429']]); assert.ok(busy.calls.length === 1, 'an app that says it is asked too often is not asked again through the description that day: ' + busy.calls.length);
});
test('a kind that is read side by side no more says nothing any more, and an app with no program beside its description is not read', async () => {
  const w = world(), b = w.make(); await b.turn(); w.links.push({ id: ++w.ids, type: INCLUDE, entity_in: X.other, entity_out: 7, num: 303, value: '4', creator: 7, at: new Date(w.t) }, { id: ++w.ids, type: INCLUDE, entity_in: X.parts, entity_out: 7, num: 303, value: '@402', creator: 7, at: new Date(w.t) });
  w.t += DAY; await b.turn(); assert.deepStrictEqual([w.of('same'), w.of('other'), w.of('parts')], [[[301, '2']], [], []]);
  const none = world(); assert.strictEqual(await none.make({ program: () => null }).turn(), ''); assert.deepStrictEqual(none.calls, []);
  { const down = world(); down.conn.pms.adapter.kinds[0].read = async () => { throw new Error('down'); }; assert.strictEqual(await down.make().turn(), ''); assert.deepStrictEqual([down.calls, down.links], [[], []], 'a kind its program cannot read today is not asked of the description, and says nothing'); }
  for (const o of [{ stopped: () => true }, { client: async () => { throw new Error('gone'); } }]) { const off = world(); assert.strictEqual(await off.make(o).turn(), ''); assert.deepStrictEqual([off.calls, off.program, off.links], [[], 0, []], 'one that has stopped, or cannot be asked through its program, is asked nothing through its description either'); }
  const lost = world(); assert.strictEqual(await lost.make({ at: async () => ({}) }).turn(), '', 'where Mench does not hold the lists yet, nothing is read');
});
test('for whoever looks at a connection: how each kind stands, what its description does not list, and whether anything is left for the program', async () => {
  const one = world(), o = one.make(); await o.turn(); let s = await o.shown(one.conn); assert.deepStrictEqual([s.need, s.whole, s.kinds, s.lacks, s.more, s.ready], [14, true, [{ born: 'Listings', how: 'same', day: '2027-01-02', days: 1 }], [], 0, false]);
  one.links.find(l => l.entity_in === X.same).value = '14'; s = await o.shown(one.conn); assert.strictEqual(s.ready, true, 'after as many days as Mench asks');
  const does = world({ more: { answers: { send: async () => ({}) } } }), m = does.make(); await m.turn(); does.links.find(l => l.entity_in === X.same).value = '20'; s = await m.shown(does.conn); assert.deepStrictEqual([s.more, s.ready], [1, false], 'a program that does more than its description says is not done');
  const two = world(), t = two.make(); two.conn.pms.adapter.kinds.push({ born: 'Reservations', read: async () => ({ total: 0, exact: true, sample: [] }), shape: r => r }); await t.turn(); two.links.find(l => l.entity_in === X.same).value = '20'; s = await t.shown(two.conn);
  assert.deepStrictEqual([s.lacks, s.ready], [['Reservations'], false], 'nor is one that reads a kind its description does not list');
  const diff = world(), x = diff.make(); diff.theirs[0].title = 'Other'; await x.turn(); s = await x.shown(diff.conn); assert.deepStrictEqual(s.kinds, [{ born: 'Listings', how: 'other', day: '2027-01-02', other: 1, parts: [402] }]);
  assert.strictEqual(await o.shown({ id: 9, pms: { id: 5, name: 'Other', adapter: { born: 'Other', kinds: [] } } }), null);
});
test('of a program that stands on its description, only the kinds it reads in a way of its own are read twice', async () => {
  const w = world({ text: PRICES }), d = w.d, calls = [], answers = url => (/\/homes/.test(url) ? [{ id: 'h1', name: 'Loft' }] : [{ id: 's1', code: 'ABC' }]);
  const call = async url => { calls.push(new URL(url).pathname); return { status: 200, data: { results: answers(url) }, headers: {} }; };
  const program = { born: 'PriceBook', before: ['api.pricebook.com'], on: a => ({ ...a, born: 'PriceBook', settings: () => 1, kinds: a.kinds.map(k => (k.born === 'Listings' ? { ...k, shape: raw => ({ ...k.shape(raw), fields: { Nickname: String(raw.name).toUpperCase() } }) } : k)) }) };
  const live = program.on(Said.adapter(d, { born: 'PriceBook', name: 'PriceBook' }, { call, gap: 0 })); w.conn.pms = { id: d.app, name: 'PriceBook', adapter: live, asks: live.asks };
  const b = w.make({ said: { all: async () => ({ by: new Map([[d.app, d]]) }), call }, program: () => program, held: async () => null, creds: async () => ({ pmsapikey: 'k' }), client: async () => live.open({ lane: 'x', token: (await live.issue({ pmsapikey: 'k' })).token, creds: { pmsapikey: 'k' } }) });
  await b.turn(); assert.deepStrictEqual([w.of('same'), w.of('other'), w.of('parts')], [[], [[301, '1']], [[301, '@401']]], 'what the program makes otherwise of a listing is said'); assert.ok(calls.length > 0 && calls.every(p => p === '/homes'), 'and the kind it leaves as the description reads it is not asked for: ' + calls.join(' '));
  const s = await b.shown(w.conn); assert.deepStrictEqual([s.need, s.whole, s.kinds.map(k => k.born), s.lacks, s.more, s.ready], [7, false, ['Listings'], [], 1, false]);
});
