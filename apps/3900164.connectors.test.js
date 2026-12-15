// Tests for apps/3900164.connectors.js: what the ledger is asked to hold for the groups of apps beyond PMSs. Run: node apps/3900164.connectors.test.js
// (What the server then writes, and what the page is answered with, are checked against a database, not here.)
'use strict';
const assert = require('assert');
const connectors = require('./3900164.connectors');
const registry = require('../registry');
const catalog = require('./3900164.catalog');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

(async () => {
  await test('the groups: one list of them under the app, AI Models first, then PMS Apps, then the new lists in order', async () => {
    const { users, place } = await connectors.spec();
    assert.deepStrictEqual(users[0].under, [['PMSImporter', 20]]);
    assert.strictEqual(users[0].handle, 'ConnectorGroups');
    assert.deepStrictEqual(place[0], ['ConnectorGroups', 'PMSApps', 1]);
    const groups = users.filter(u => u.under[0][0] === 'ConnectorGroups').map(u => [u.handle, u.under[0][1]]);
    assert.deepStrictEqual(groups.slice(0, 7), [['AIModels', 0], ['EmailApps', 2], ['FinanceApps', 3], ['MessagingApps', 4], ['DevOpsApps', 5], ['CodingApps', 6], ['AIToolApps', 7]]);
    assert.deepStrictEqual(groups.slice(7), catalog.LISTS.map(([handle], i) => [handle, i + 8]), 'the catalogue\'s groups follow, in its order');      // messaging apps are the fourth group; DevOps apps and coding apps the fifth and sixth (Shervin, 9 December)
    assert.deepStrictEqual(users.filter(u => u.under[0][0] === 'ConnectorPermissions').map(u => [u.handle, u.name, u.under[0][1]]), [['ConnectorNone', 'None', 1], ['ConnectorRead', 'Read', 2], ['ConnectorReadWrite', 'Read and write', 3]]);      // what a connection may do with a kind (Shervin, 9 December)
    assert.deepStrictEqual(users.find(u => u.handle === 'ConnectorPermissions').under, [['PMSImporter', 21]]);
  });

  await test('every user is one the ledger takes: a handle of letters and digits, a name, a picture, and what it is', async () => {
    const { users } = await connectors.spec(), handles = users.map(u => u.handle.toLowerCase());
    assert.strictEqual(new Set(handles).size, handles.length, 'no handle twice');
    for (const u of users) {
      assert.ok(/^[A-Za-z0-9]{2,55}$/.test(u.handle) && /[A-Za-z]/.test(u.handle), u.handle);
      assert.ok(u.name && u.name.length <= 233 && u.cover && u.bio && !/\n/.test(u.bio), u.handle + ' has a name, a cover and a description of one line');
      assert.ok(u.under.length === 1 && (u.under[0][1] > 0 || u.handle === 'AIModels'), u.handle + ' has its place in one list');      // AI Models is before PMS Apps, at 0
    }
    // none of them is a PMS, a field or a list the registry writes itself
    const taken = new Set([...registry.WANT.map(w => w.handle.toLowerCase()), ...registry.PMS_LIST.map(p => p[0].toLowerCase()), ...registry.PMS_FIELDS.map(f => f[0].toLowerCase())]);
    for (const h of handles) assert.ok(!taken.has(h), '@' + h + ' is written elsewhere already');
  });

  await test('the apps of a group keep their order, and the email apps begin with Google Workspace and Gmail', async () => {
    const { users } = await connectors.spec(), under = list => users.filter(u => u.under[0][0] === list).sort((a, b) => a.under[0][1] - b.under[0][1]).map(u => u.handle);
    assert.deepStrictEqual(under('EmailApps').slice(0, 3), ['GoogleWorkspace', 'Gmail', 'Microsoft365']);
    assert.deepStrictEqual(under('FinanceApps').slice(0, 3), ['PriceLabs', 'Quickbooks', 'Xero']);
    assert.deepStrictEqual(under('FinanceApps').slice(3), catalog.APPS.FinanceApps.map(a => a[0]), 'the catalogue\'s apps come after the ones a group had');
    assert.strictEqual(under('EmailApps').length, connectors.APPS.EmailApps.length + (catalog.APPS.EmailApps || []).length);      // (the second part of the catalogue lists two more)
    assert.deepStrictEqual(under('EmailApps').slice(connectors.APPS.EmailApps.length), (catalog.APPS.EmailApps || []).map(a => a[0]));
  });

  await test('an app the ledger holds already is placed as it is, by its id, and not written again', async () => {
    const held = async handle => ({ gmail: 4468, quickbooks: 43026 })[handle.toLowerCase()] || 0;
    const { users, place } = await connectors.spec(held);
    assert.ok(!users.some(u => /^(gmail|quickbooks)$/i.test(u.handle)));
    assert.ok(place.some(p => p[0] === 'EmailApps' && p[1] === 4468 && p[2] === 2), 'Gmail keeps its place, second among the email apps');
    assert.ok(place.some(p => p[0] === 'FinanceApps' && p[1] === 43026 && p[2] === 2));
    // and when every app is held, nothing but the lists is asked for
    const all = await connectors.spec(async () => 7);
    assert.deepStrictEqual(all.users.map(u => u.handle), ['ConnectorGroups', 'ConnectorPermissions', 'AIModels', 'ConnectorRequests', 'ConnectorApproved', 'ConnectorDeclined', 'ConnectorRequestScope', 'ConnectorNone', 'ConnectorRead', 'ConnectorReadWrite', 'AWSRegion', 'AWSBucket', 'EmailApps', 'FinanceApps', 'MessagingApps', 'DevOpsApps', 'CodingApps', 'AIToolApps', ...catalog.LISTS.map(l => l[0])]);
  });

  await test('what an app asks for is a field the PMSs share, with the question in the app\'s own words', async () => {
    const { place } = await connectors.spec(), fields = new Set(['clientid', 'clientsecret', ...registry.PMS_FIELDS.map(f => f[0].toLowerCase()), ...connectors.FIELDS.map(f => f[0].toLowerCase()), ...connectors.NEW_FIELDS.map(f => f[0].toLowerCase())]);
    const asks = place.filter(p => Object.keys(connectors.ASKS).includes(p[0]));
    assert.deepStrictEqual(asks.map(p => [p[0], p[1], p[2]]), [['PriceLabs', 'PMSAPIKey', 1], ['GoogleWorkspace', 'ClientID', 1], ['GoogleWorkspace', 'ClientSecret', 2],      // a mailbox of a company's own Google Workspace connects (apps/3904529.js)
      ['twilio', 'TwilioAccountSID', 1], ['twilio', 'TwilioAuthToken', 2], ['WhatsApp', 'PMSAccountID', 1], ['WhatsApp', 'PMSPersonalToken', 2], ['WhatsApp', 'PMSAPISecret', 3],      // the messaging apps (apps/42935.js, apps/20382.js)
      ['Render', 'PMSAPIKey', 1],
      ['AWS', 'ClientID', 1], ['AWS', 'ClientSecret', 2], ['AWS', 'AWSRegion', 3], ['AWS', 'AWSBucket', 4],      // an access key, where it works, and the bucket files are kept in (apps/19997.js)
      ['PayPal', 'ClientID', 1], ['PayPal', 'ClientSecret', 2],      // a catalogue app whose connector is built asks its own questions, and no longer the catalogue's (apps/6290.js)
      ['GitHub', 'ClientID', 1], ['GitHub', 'ClientSecret', 2],      // a hosting account by its key, a code account by an application of its member's own and a sign-in (apps/5700030.js, apps/3303.js)
      ['MCPServer', 'PMSDomain', 1], ['MCPServer', 'PMSPersonalToken', 2],      // any MCP server by its address, with a token where it asks for one (apps/5707023.js)
      ['A2AAgent', 'PMSDomain', 1], ['A2AAgent', 'PMSPersonalToken', 2]]);      // and any A2A agent the same way (apps/5707369.js)
    for (const [, field, , says] of asks) { assert.ok(fields.has(field.toLowerCase()), field); assert.ok(/^[^\n]+\n[^\n]+$/.test(says), 'a question, then where its answer is found'); }
    // @Github was on the ledger before Connectors listed it: it is placed as it is, and asked through its id
    const hub = await connectors.spec(async h => h.toLowerCase() === 'github' ? 3303 : 0);
    assert.ok(!hub.users.some(u => /^github$/i.test(u.handle)) && hub.place.some(p => p[0] === 'CodingApps' && p[1] === 3303 && p[2] === 1) && hub.place.some(p => p[0] === 3303 && p[1] === 'ClientSecret' && p[2] === 2));
    // an app held under another handle is asked through its id
    const held = await connectors.spec(async h => h === 'PriceLabs' ? 99 : 0);
    assert.ok(held.place.some(p => p[0] === 99 && p[1] === 'PMSAPIKey'));
  });

  await test('an app that says nothing of itself on the ledger is described once, as @Shervin', async () => {
    assert.strictEqual(connectors.DESCRIBE.length, Object.values(connectors.APPS).flat().length);
    for (const [handle, bio, who] of connectors.DESCRIBE) assert.ok(handle && bio && who === 'Shervin');
    // an app whose connector is not built says so, and what it is useful for, since the page shows these words when it is chosen
    const asked = new Set(Object.keys(connectors.ASKS));
    for (const [handle, , , bio] of Object.values(connectors.APPS).flat()) if (!asked.has(handle)) assert.ok(/Useful for .+Would bring in .+Its connector is not built yet/.test(bio), handle + ' says what it is for and that it is not built yet');
    // and each of those is reworded on a ledger that still holds its first words
    for (const [handle, , , bio] of Object.values(connectors.APPS).flat()) if (!asked.has(handle)) assert.ok(connectors.REWORD.some(r => r[0] === handle && /Not connectable yet/.test(r[1]) && r[2] === bio), handle);
  });

  await test('the messaging apps: Twilio then WhatsApp, each one the ledger held already and placed as it is, with the fields Twilio asks listed among the credentials', async () => {
    const fresh = await connectors.spec(), under = fresh.users.filter(u => u.under[0][0] === 'MessagingApps').sort((a, b) => a.under[0][1] - b.under[0][1]).map(u => u.handle);
    assert.deepStrictEqual(under.slice(0, 2), ['twilio', 'WhatsApp']);
    const held = await connectors.spec(async h => ({ twilio: 42935, whatsapp: 20382 })[h.toLowerCase()] || 0);
    assert.ok(!held.users.some(u => /^(twilio|whatsapp)$/i.test(u.handle)), 'neither is written again');
    assert.ok(held.place.some(p => p[0] === 'MessagingApps' && p[1] === 42935 && p[2] === 1) && held.place.some(p => p[0] === 'MessagingApps' && p[1] === 20382 && p[2] === 2));
    assert.ok(held.place.some(p => p[0] === 42935 && p[1] === 'TwilioAccountSID' && p[2] === 1) && held.place.some(p => p[0] === 20382 && p[1] === 'PMSAPISecret' && p[2] === 3), 'asked through the ids of the users the ledger holds');
    for (const [field, n] of connectors.FIELDS) assert.ok(held.place.some(p => p[0] === 'PMSCredentials' && p[1] === field && p[2] === n), field + ' is listed among the credentials');
    // the account's number is typed in the open and its token is not: by the ending of the handle each field was born with (apps/3900164.js)
    assert.ok(/(id|username|domain|scope)$/.test('twilioaccountsid') && !/(id|username|domain|scope)$/.test('twilioauthtoken'));
  });

  // The catalogue (Shervin, 11 December): the apps that can be asked for before their connector is built
  await test('the catalogue: 463 apps (163, and the 300 of 12 December), each once, in a group that exists, with a description that says what it is useful for and what passes', async () => {
    const apps = Object.entries(catalog.APPS).flatMap(([list, rows]) => rows.map(r => [list, ...r])), lists = new Set(['PMSApps', ...connectors.LISTS.map(l => l[0]), ...catalog.LISTS.map(l => l[0])]);      // (the PMSs' group is registry.js's)
    assert.strictEqual(apps.length, 463);
    assert.strictEqual(Object.values(require('./3900164.catalog2')).flat().length, 300, 'the second part');
    assert.strictEqual(new Set(apps.map(a => a[1].toLowerCase())).size, 463, 'no handle twice');
    const pms = new Set(require('../registry').PMS_LIST.map(p => p[0].toLowerCase()));
    for (const a of apps) assert.ok(!pms.has(a[1].toLowerCase()), a[1] + ' is not a PMS listed already');
    const earlier = new Set(Object.values(connectors.APPS).flat().map(a => a[0].toLowerCase()));
    for (const [list, handle, name, domain, auth, bio] of apps) {
      assert.ok(lists.has(list), list); assert.ok(!earlier.has(handle.toLowerCase()), handle + ' is not listed twice');
      assert.ok(/^[A-Za-z0-9]{2,55}$/.test(handle) && name && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) && /^[ks]$/.test(auth), handle);
      assert.ok(/Useful (for|as) /.test(bio) && /could |Would let|wait for approval|places no trades|Nothing of an account|Read only/.test(bio) && !/\n/.test(bio), handle + ': ' + bio);
    }
    for (const [list] of catalog.LISTS) assert.ok((catalog.APPS[list] || []).length > 0, list + ' has apps');
  });

  await test('AWS and PayPal connect (Shervin, 12 December 2026): AWS among the DevOps apps with a key, a region and a bucket; PayPal with its client pair', async () => {
    const { users, place } = await connectors.spec();
    const aws = users.find(u => u.handle === 'AWS');
    assert.deepStrictEqual(aws.under, [['DevOpsApps', 2]], 'after Render');
    assert.deepStrictEqual(users.filter(u => /^AWS(Region|Bucket)$/.test(u.handle)).map(u => u.under), [[['PMSCredentials', 19]], [['PMSCredentials', 20]]], 'two fields of its own, after what a member needs (18)');
    // where the ledger held @AWS and @Paypal already, each is placed and asked through its id
    const held = await connectors.spec(async h => ({ aws: 19997, paypal: 6290 })[h.toLowerCase()] || 0);
    assert.ok(!held.users.some(u => /^(aws|paypal)$/i.test(u.handle)) && held.place.some(p => p[0] === 'DevOpsApps' && p[1] === 19997 && p[2] === 2));
    assert.deepStrictEqual(held.place.filter(p => p[0] === 19997).map(p => p[1]), ['ClientID', 'ClientSecret', 'AWSRegion', 'AWSBucket']);
    assert.deepStrictEqual(held.place.filter(p => p[0] === 6290).map(p => p[1]), ['ClientID', 'ClientSecret'], 'and none of the catalogue\'s questions');
    // what each connector asks is what the ledger lists for it (apps/3900164.js matches them by the handle each field was born with)
    for (const [file, app] of [['./19997', 'AWS'], ['./6290', 'PayPal']]) assert.deepStrictEqual(require(file)().asks.map(a => a.born), connectors.ASKS[app].map(a => a[0]), app);
    assert.ok(registry.PLACE.some(p => p[0] === 'PrivateValues' && p[1] === 'AWSRegion') && registry.PLACE.some(p => p[0] === 'PrivateValues' && p[1] === 'AWSBucket') && registry.PLACE.some(p => p[0] === 'PrivateValues' && p[1] === 'ClientID'), 'every answer is a private value');
    assert.ok(catalog.EARLIER.some(([h, at]) => h === 'AWS' && at === 'aws.amazon.com'), 'and it wears its maker\'s picture');
  });
  await test('a catalogue app asks only what may be left empty: a key where its maker gives one, and what the member needs', async () => {
    const { place, users } = await connectors.spec(), of = app => place.filter(p => p[0] === app && typeof p[1] === 'string' && p.length === 4);
    // what a connection first needs to work (Shervin, 12 December): the key, its secret and the account where the maker gives keys; the sign-in address where it has none
    assert.deepStrictEqual(of('Stripe').map(p => [p[1], p[2]]), [['PMSAPIKey', 1], ['PMSAPISecret', 1], ['PMSAccountID', 1], ['ConnectorRequestScope', 2]]);
    assert.deepStrictEqual(of('Airbnb').map(p => [p[1], p[2]]), [['PMSUsername', 0], ['ConnectorRequestScope', 1]]);
    for (const app of Object.values(catalog.APPS).flat().map(a => a[0]).filter(a => !connectors.ASKS[a])) { assert.ok(of(app).length >= 1, app + ' asks something, so it can be requested'); for (const p of of(app)) assert.ok(/^[^\n]+\n[^\n]+\noptional$/.test(p[3]), app + ': ' + p[3]); }
    // the apps that could not be connected at all are asked for the same way; one with a connector keeps its own questions
    for (const app of catalog.ALSO) assert.deepStrictEqual(of(app).map(p => p[1]), ['PMSUsername', 'ConnectorRequestScope'], app);
    assert.ok(of('PriceLabs').every(p => !/optional$/.test(p[3])));
    // what the member needs is typed in the open, by the ending of the handle the field was born with (apps/3900164.js), and is listed among the credentials
    assert.ok(/(id|username|domain|scope)$/.test('connectorrequestscope'));
    assert.deepStrictEqual(users.find(u => u.handle === 'ConnectorRequestScope').under, [['PMSCredentials', 18]]);
    assert.deepStrictEqual(users.find(u => u.handle === 'ConnectorRequests').under, [['PMSImporter', 22]]);
  });

  await test('a handle of the catalogue the ledger holds: the app itself where that was looked up, and nobody else\'s user is ever taken for an app', async () => {
    const said = [], held = async h => ({ airbnb: 19976, turno: 555, minut: 777 })[h.toLowerCase()] || 0;
    const { users, place } = await connectors.spec(held, async id => id === 777, line => said.push(line));
    assert.ok(!users.some(u => /^(airbnb|turno|minut)$/i.test(u.handle)), 'none is written again');
    assert.ok(place.some(p => p[0] === 'BookingChannels' && p[1] === 19976) && place.some(p => p[0] === 19976 && p[1] === 'ConnectorRequestScope'), '@Airbnb was looked up: placed as it is and asked through its id');
    assert.ok(place.some(p => p[0] === 'SmartHomeApps' && p[1] === 777), 'one an administrator wrote is the app');
    assert.ok(!place.some(p => p[1] === 555 || p[0] === 555 || p[0] === 'Turno') && said.some(l => /@Turno is somebody else/.test(l)), 'a member who wears the handle is left alone, and the app is not listed');
  });

  await test('pictures: each app wears its maker\'s own icon, and one whose maker publishes none that is sharp wears its group\'s', async () => {
    const { users } = await connectors.spec();
    assert.strictEqual(users.find(u => u.handle === 'Stripe').cover, 'https://www.google.com/s2/favicons?domain=stripe.com&sz=128');
    assert.strictEqual(catalog.coverOf('schlage.com'), '');
    assert.strictEqual(users.find(u => u.handle === 'Schlage').cover, catalog.LISTS.find(l => l[0] === 'AccessApps')[2]);
    for (const [handle, domain] of catalog.EARLIER) assert.ok(/^https:\/\//.test(catalog.coverOf(domain)), handle);
    for (const u of users) if (/^https?:/.test(u.cover)) assert.ok(/^https:\/\/\S+$/.test(u.cover), u.handle + ': a picture the page draws');
  });

  console.log(process.exitCode ? 'connectors: some tests failed' : 'connectors: ' + passed + ' tests passed');
})();
