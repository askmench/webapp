// Tests for connectors.js: what the ledger is asked to hold for the groups of apps beyond PMSs. Run: node connectors.test.js
// (What the server then writes, and what the page is answered with, are checked against a database, not here.)
'use strict';
const assert = require('assert');
const connectors = require('./connectors');
const registry = require('./registry');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

(async () => {
  await test('the groups: one list of them under the app, AI Models first, then PMS Apps, then the new lists in order', async () => {
    const { users, place } = await connectors.spec();
    assert.deepStrictEqual(users[0].under, [['PMSImporter', 20]]);
    assert.strictEqual(users[0].handle, 'ConnectorGroups');
    assert.deepStrictEqual(place[0], ['ConnectorGroups', 'PMSApps', 1]);
    assert.deepStrictEqual(users.filter(u => u.under[0][0] === 'ConnectorGroups').map(u => [u.handle, u.under[0][1]]), [['AIModels', 0], ['EmailApps', 2], ['FinanceApps', 3], ['MessagingApps', 4], ['DevOpsApps', 5], ['CodingApps', 6], ['AIToolApps', 7]]);      // messaging apps are the fourth group; DevOps apps and coding apps the fifth and sixth (Shervin, 9 December)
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
    assert.deepStrictEqual(under('FinanceApps'), ['PriceLabs', 'Quickbooks', 'Xero']);
    assert.strictEqual(under('EmailApps').length, connectors.APPS.EmailApps.length);
  });

  await test('an app the ledger holds already is placed as it is, by its id, and not written again', async () => {
    const held = async handle => ({ gmail: 4468, quickbooks: 43026 })[handle.toLowerCase()] || 0;
    const { users, place } = await connectors.spec(held);
    assert.ok(!users.some(u => /^(gmail|quickbooks)$/i.test(u.handle)));
    assert.ok(place.some(p => p[0] === 'EmailApps' && p[1] === 4468 && p[2] === 2), 'Gmail keeps its place, second among the email apps');
    assert.ok(place.some(p => p[0] === 'FinanceApps' && p[1] === 43026 && p[2] === 2));
    // and when every app is held, nothing but the lists is asked for
    const all = await connectors.spec(async () => 7);
    assert.deepStrictEqual(all.users.map(u => u.handle), ['ConnectorGroups', 'ConnectorPermissions', 'AIModels', 'ConnectorNone', 'ConnectorRead', 'ConnectorReadWrite', 'EmailApps', 'FinanceApps', 'MessagingApps', 'DevOpsApps', 'CodingApps', 'AIToolApps']);
  });

  await test('what an app asks for is a field the PMSs share, with the question in the app\'s own words', async () => {
    const { place } = await connectors.spec(), fields = new Set(['clientid', 'clientsecret', ...registry.PMS_FIELDS.map(f => f[0].toLowerCase()), ...connectors.FIELDS.map(f => f[0].toLowerCase())]);
    const asks = place.filter(p => Object.keys(connectors.ASKS).includes(p[0]));
    assert.deepStrictEqual(asks.map(p => [p[0], p[1], p[2]]), [['PriceLabs', 'PMSAPIKey', 1], ['GoogleWorkspace', 'ClientID', 1], ['GoogleWorkspace', 'ClientSecret', 2],      // a mailbox of a company's own Google Workspace connects (gmail.js)
      ['twilio', 'TwilioAccountSID', 1], ['twilio', 'TwilioAuthToken', 2], ['WhatsApp', 'PMSAccountID', 1], ['WhatsApp', 'PMSPersonalToken', 2], ['WhatsApp', 'PMSAPISecret', 3],      // the messaging apps (twilio.js, whatsapp.js)
      ['Render', 'PMSAPIKey', 1], ['GitHub', 'ClientID', 1], ['GitHub', 'ClientSecret', 2],      // a hosting account by its key, a code account by an application of its member's own and a sign-in (render.js, github.js)
      ['MCPServer', 'PMSDomain', 1], ['MCPServer', 'PMSPersonalToken', 2],      // any MCP server by its address, with a token where it asks for one (mcpserver.js)
      ['A2AAgent', 'PMSDomain', 1], ['A2AAgent', 'PMSPersonalToken', 2]]);      // and any A2A agent the same way (a2aagent.js)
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
    // an app that cannot be connected yet says so, since the page shows these words when it is chosen
    const asked = new Set(Object.keys(connectors.ASKS));
    for (const [handle, , , bio] of Object.values(connectors.APPS).flat()) if (!asked.has(handle)) assert.ok(/Not connectable yet/.test(bio), handle + ' says it cannot be connected yet');
  });

  await test('the messaging apps: Twilio then WhatsApp, each one the ledger held already and placed as it is, with the fields Twilio asks listed among the credentials', async () => {
    const fresh = await connectors.spec(), under = fresh.users.filter(u => u.under[0][0] === 'MessagingApps').sort((a, b) => a.under[0][1] - b.under[0][1]).map(u => u.handle);
    assert.deepStrictEqual(under, ['twilio', 'WhatsApp']);
    const held = await connectors.spec(async h => ({ twilio: 42935, whatsapp: 20382 })[h.toLowerCase()] || 0);
    assert.ok(!held.users.some(u => /^(twilio|whatsapp)$/i.test(u.handle)), 'neither is written again');
    assert.ok(held.place.some(p => p[0] === 'MessagingApps' && p[1] === 42935 && p[2] === 1) && held.place.some(p => p[0] === 'MessagingApps' && p[1] === 20382 && p[2] === 2));
    assert.ok(held.place.some(p => p[0] === 42935 && p[1] === 'TwilioAccountSID' && p[2] === 1) && held.place.some(p => p[0] === 20382 && p[1] === 'PMSAPISecret' && p[2] === 3), 'asked through the ids of the users the ledger holds');
    for (const [field, n] of connectors.FIELDS) assert.ok(held.place.some(p => p[0] === 'PMSCredentials' && p[1] === field && p[2] === n), field + ' is listed among the credentials');
    // the account's number is typed in the open and its token is not: by the ending of the handle each field was born with (pms.js)
    assert.ok(/(id|username|domain|scope)$/.test('twilioaccountsid') && !/(id|username|domain|scope)$/.test('twilioauthtoken'));
  });

  console.log(process.exitCode ? 'connectors: some tests failed' : 'connectors: ' + passed + ' tests passed');
})();
