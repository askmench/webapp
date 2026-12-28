// Tests for apps/20144.js, Google Drive. Run: node apps/20144.test.js
// Google is stood in for by a function that answers as its Sheets API does. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), drive = require('./20144'), { PmsError } = require('./43017'), M = require('./3900164.pmsmodel');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const SHEET = 'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit#gid=7', CREDS = { clientId: '123-abc.apps.googleusercontent.com', clientSecret: 'GOCSPX-abcdefghijkl', sheet: SHEET };
const HEAD = ['', 'Date', 'Description', 'Category', 'Amount', 'Account', 'Transaction ID', 'Full Description', 'Tags', 'Reservation ID', 'Property Nickname'], ROWS = [['', 46384, 'Airbnb', 'Income', 1204.5, 'Main', 't1', 'AIRBNB PAYMENTS 1', '', 'HMABC123', 'Loft'], ['', '12/27/2026', 'Payroll', '', -900, 'Main', 't2', 'PAYROLL'], ['', '2026-12-20', 'Tax refund', 'Taxes', '$1,000.25', 'Main', '', 'GST'], ['', 46384, 'Interest', '', 3, 'Savings', 't4', 'INTEREST'], ['', '', 'No day', '', 7, 'Main'], ['', 45000, 'Airbnb', '', 50, 'Main', 't5', 'AIRBNB']];
function google({ rows = [HEAD, ...ROWS], tabs = [['Balances', 0], ['Transactions', 7]], status = 200 } = {}) {
  const asked = [], fetch = async url => { const u = new URL(url), path = decodeURIComponent(u.pathname); asked.push(path); if (status !== 200) return { ok: false, status, text: async () => '{}', headers: { get: () => null } };
    const m = /values\/'([^']+)'!A(\d+):[A-Z]+(\d+)$/.exec(path), body = m ? { values: rows.slice(m[2] - 1, m[3]) } : { properties: { title: 'My money' }, sheets: tabs.map(([title, sheetId]) => ({ properties: { title, sheetId, gridProperties: { rowCount: 20 } } })) }; return { ok: true, status: 200, text: async () => JSON.stringify(body), headers: { get: () => null } }; };
  const a = drive({ fetch, base: 'https://sheets.test', gap: 0, sleep: async () => {} }); return { a, asked, open: creds => a.open({ lane: 'x', token: 't', creds: { ...CREDS, ...creds } }) };
}
const all = async (a, client, since) => { const out = []; for await (const l of a.kinds[0].pull(client, { since })) out.push(...l); return out; };
(async () => {
  await test('it asks for an application of the member’s own and the address of a spreadsheet, and only ever reads', () => {
    const { a } = google(); assert.deepStrictEqual(a.asks.map(x => x.born), ['ClientID', 'ClientSecret', 'SpreadsheetAddress', 'SpreadsheetTab', 'FolderAddress']); assert.strictEqual(a.looksRight(CREDS), ''); assert.ok(a.looksRight({ ...CREDS, sheet: 'https://docs.google.com/document/d/1AbC' })); assert.strictEqual(drive.sheetOf(SHEET), '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789');
    assert.ok(/spreadsheets\.readonly/.test(a.signin.url(CREDS, 'https://x/back', 's'))); assert.deepStrictEqual([a.kinds.map(k => [k.born, k.answer]), a.sends, a.backFor], [[['PMSTransactions', 'sheet'], ['PMSFolders', 'folder']], undefined, 'sheet']);
  });
  await test('days and amounts are read as a cell holds them', () => {
    assert.deepStrictEqual([46384, '2026-12-28', '12/28/2026', '13/40/2026', 'soon', '', 7].map(drive.dayOf), ['2026-12-28', '2026-12-28', '2026-12-28', '', '', '', '']); assert.deepStrictEqual([1204.5, '$1,204.50', '(35.00)', '-35', '−35.10', 'x', ''].map(drive.centsOf), [120450, 120450, -3500, -3500, -3510, 0, 0]);
  });
  await test('what came into the accounts of the homes is read, since the day its member said, whatever the order of the columns', async () => {
    const g = google(), c = g.open(), rows = await all(g.a, c, Date.parse('2026-12-01')); assert.deepStrictEqual(rows.map(r => [r.day, r.cents, r.text, r.acct, r.code, r.place]), [['2026-12-28', 120450, 'Airbnb', 'Main', 'HMABC123', 'Loft'], ['2026-12-20', 100025, 'Tax refund', 'Main', '', '']], 'not what went out, not savings, not a row with no day');
    assert.deepStrictEqual([rows[0].id, /^[0-9a-f]{24}$/.test(rows[1].id)], ['t1', true]); assert.strictEqual((await all(g.a, c, 0)).length, 3); assert.ok(g.asked.every(p => !/Balances/.test(p)));
    const mixed = google({ rows: [['Amount', 'Description', 'Date', 'Account'], [10, 'Airbnb', 46384, 'A']], tabs: [['Books', 7]] }); assert.deepStrictEqual((await all(mixed.a, mixed.open())).map(r => [r.day, r.cents, r.text]), [['2026-12-28', 1000, 'Airbnb']]);
  });
  await test('each is written under fields the model holds', () => {
    const rec = google().a.kinds[0].shape({ id: 't1', day: '2026-12-28', cents: 120450, cur: '', text: 'Airbnb', details: 'Airbnb', acct: 'Main', code: 'HM1', tid: 't1' }); assert.deepStrictEqual([rec.id, rec.fields.TransactionAmount, rec.fields.TransactionDetails], ['t1', '1204.50', undefined]); for (const k of Object.keys(rec.fields)) assert.ok(M.keysOf('PMSTransactions').includes(k), k);
  });
  await test('a tab that is not there, columns with no names and an address Google does not know are said as they are', async () => {
    const says = async (g, creds) => { try { await all(g.a, g.open(creds)); return ''; } catch (e) { assert.ok(e instanceof PmsError, String(e)); return e.message; } }; assert.match(await says(google(), { tab: 'Ledger' }), /no tab called Ledger/); assert.match(await says(google({ rows: [['a', 'b']] })), /has to name its columns/); assert.match(await says(google({ status: 404 })), /found no spreadsheet/); assert.strictEqual((await google().open().told()).tab, 'Transactions');
    assert.deepStrictEqual(await (async g => g.a.account(g.open()))(google()), { id: '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', name: 'My money', raw: { tab: 'Transactions' } });
  });
  if (!process.exitCode) console.log('google drive: ' + passed + ' tests passed');
})();
