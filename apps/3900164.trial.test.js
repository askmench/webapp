// A description of an app, tried with a key (3900164.trial.js). Run: node apps/3900164.trial.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), M = require('./3900164.pmsmodel'), Said = require('./3900164.said'), { trial, without } = require('./3900164.trial'); require('../skills').stub();
const IDS = new Map(), who = n => { const b = String(n).toLowerCase(); if (!IDS.has(b)) IDS.set(b, IDS.size + 1); return { id: IDS.get(b), born: b }; }, read = (...lines) => { const d = Said.read(['@ConnectorSpeaksTo @Desk', '@ConnectorAddress https://api.desk.com/v1', ...lines].join('\n'), who); assert.deepStrictEqual(d.wrong, []); return d; };
const app = { born: 'Desk', name: 'Desk' }, web = answers => { const asked = []; return { asked, sleep: async () => {}, now: Date.now, call: async (url, how) => { const u = new URL(url), a = answers[u.pathname.replace('/v1', '')]; asked.push(u.pathname); const r = typeof a === 'function' ? a(how) : a; return r === undefined ? { status: 404, data: { message: 'no such place' }, headers: {} } : Number.isInteger(r) ? { status: r, data: { error: { message: 'said with ' + r } }, headers: {} } : { status: 200, data: r, headers: {} }; } }; };
const KEY = '@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}', FIRMS = ['@ConnectorList @AppCompanies /firms', '@ConnectorRows data', '@ConnectorRowID id', '@PMSTitle name', '@PMSWebAddress site', '@AppThingStatus stage'];

test('everything it says holds: there is nothing to put right', async () => {
  const w = web({ '/firms': { data: [{ id: 1, name: 'Ana Ltd', site: 'https://ana.com', stage: 'won' }, { id: 2, name: 'Bo Inc', site: null, stage: 'lost' }] } }), r = await trial(read(KEY, ...FIRMS), app, { pmsapikey: 'k' }, w);
  assert.deepStrictEqual([r.key, r.fine, r.lists.map(l => [l.kind, l.ok, l.fine, l.rows, l.full])], ['works', true, [['AppCompanies', true, true, 2, 3]]]); assert.ok(!/Ana|Bo Inc|ana\.com|won/.test(r.says.join('\n')), 'nothing of what came is told');
});
test('what an AI model is told of it: which of our fields stayed empty, and what a row is made of, and never what one says', async () => {
  const w = web({ '/firms': { data: [{ id: 1, title: 'Ana Ltd', links: { home: 'https://ana.com' }, mail: 'ana@x.com' }] } }), r = await trial(read(KEY, ...FIRMS), app, { pmsapikey: 'k' }, w), told = r.says.join('\n');
  assert.deepStrictEqual([r.key, r.fine, r.lists[0].ok, r.lists[0].fine, r.lists[0].empty], ['works', false, true, false, ['PMSTitle', 'PMSWebAddress', 'AppThingStatus']]); assert.match(told, /@PMSTitle/); assert.match(told, /links\.home: an address/); assert.ok(!/Ana|ana@|ana\.com/.test(told)); assert.deepStrictEqual(r.bare, [], 'and with the web open, nothing of it at all');
});
test('a list that does not come back is told by its address and its number; the words of the app stay out of what is told with the web open', async () => {
  const d = read(KEY, ...FIRMS, '@ConnectorList @PhoneBook /people', '@ConnectorRowID id', '@PMSFullName name'), r = await trial(d, app, { pmsapikey: 'k' }, web({ '/firms': { data: [{ id: 1, name: 'A', site: 'https://a.b', stage: 'x' }] }, '/people': 400 }));
  assert.deepStrictEqual([r.key, r.fine, r.lists.map(l => [l.ok, l.status])], ['works', false, [[true, 0], [false, 400]]]); assert.match(r.bare.join('\n'), /\/people[\s\S]*400/); assert.ok(!/said with/.test(r.bare.join('\n')) && /said with 400/.test(r.says.join('\n')));
  const less = without(d, r.lists); assert.deepStrictEqual(less.lists.map(l => l.kind), ['AppCompanies']); assert.strictEqual(without(d, [{ ok: false }, { ok: false }]), null);
});
test('what hangs on a list that is left out is left out with it', () => {
  const d = read(KEY, '@ConnectorList @AppBoards /boards', '@ConnectorRowID id', '@PMSTitle name', '@ConnectorList @PMSTasks /boards/{{each}}/cards', '@ConnectorEach @AppBoards', '@ConnectorRowID id', '@PMSTaskTitle name', '@AppBoards board', '@ConnectorList @AppCompanies /firms', '@ConnectorRowID id', '@PMSTitle name', '@AppBoards board');
  assert.deepStrictEqual(without(d, [{ ok: false }, { ok: true }, { ok: true }]).lists.map(l => [l.kind, l.ties.map(t => t.kind)]), [['AppCompanies', []]]);
});
test('a key that is refused, one that was not typed, an app that is signed in to, and one that is away are told apart', async () => {
  const d = read(KEY, ...FIRMS), at = async (answers, creds = { pmsapikey: 'k' }, of = d) => (await trial(of, app, creds, web(answers))); const no = await at({ '/firms': 401 }); assert.deepStrictEqual([no.key, no.lists.length], ['refused', 1]); assert.match(no.why, /did not accept this key/i); assert.match(no.bare.join('\n'), /401/);
  assert.deepStrictEqual([(await at({}, {})).key, (await at({}, {})).lacks], ['lacks', ['pmsapikey']]); assert.strictEqual((await at({ '/firms': 503 })).key, 'away'); assert.strictEqual((await at({})).key, 'works', 'one that knows no such address is there all the same');
  const oauth = read('@ConnectorSignIn https://login.desk.com/authorize', '@ConnectorToken https://login.desk.com/token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}', ...FIRMS), w = web({ '/firms': { data: [{ id: 1, name: 'A', site: 'https://a.b', stage: 'x' }] } }); assert.strictEqual((await trial(oauth, app, { clientid: 'i', clientsecret: 's' }, w)).key, 'signin'); assert.deepStrictEqual(w.asked, []);
  assert.ok((await trial(oauth, app, {}, { ...w, open: async a => a.open({ lane: 'x', token: 'T', creds: { clientid: 'i', clientsecret: 's' } }) })).fine, 'and is tried once somebody signed in');
});
test('rows that cannot be told apart, or are not where it says they are, are no list that works', async () => {
  const same = await trial(read(KEY, '@ConnectorList @AppCompanies /firms', '@ConnectorRowID kind', '@PMSTitle name'), app, { pmsapikey: 'k' }, web({ '/firms': [{ kind: 'x', name: 'A' }, { kind: 'x', name: 'B' }, { kind: 'x', name: 'C' }] })); assert.deepStrictEqual([same.fine, same.lists[0].fine], [false, false]); assert.match(same.says.join('\n'), /kind/);
  const lost = await trial(read(KEY, ...FIRMS), app, { pmsapikey: 'k' }, web({ '/firms': { results: [{ id: 1, name: 'Ana' }] } })); assert.deepStrictEqual([lost.key, lost.lists[0].ok], ['works', false]); assert.match(lost.says.join('\n'), /results\[\]\.name: text/); assert.ok(!/Ana/.test(lost.says.join('\n')));
});
