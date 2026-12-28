// App 20144 on mench.com: Google Drive (@GoogleDrive), a connector of Connectors.
// Two things of a member's own Google Drive, either or both: a spreadsheet that holds the transactions of their bank accounts, read for Reconciliation (apps/7930782.js), and a folder whose documents
// Knowledge keeps in step (apps/20144.folder.js). What Mench is: https://mench.com/about
//
//   how it connects   as the Gmail connector does (google.js): an application of the member's own, then a sign-in at Google; and the address of the spreadsheet, of the folder, or of both
//   what it may do    read spreadsheets (spreadsheets.readonly); with a folder, read what is in the Drive (drive.readonly), since Google lets nobody be asked for one folder. Nothing is written at
//                     Google, and no file is read but that spreadsheet and what lies in that folder
//   which tab         the one its member names; else the one a bank's transactions stand in (#KnowWhatABankStatementSays), else the one the address was copied from
//   what is read      the tab in the format of Tiller: names of columns in the first row, and a transaction in each row below. Which column holds what is said by the same skill, so the columns may
//                     stand in any order, among any others. Only money that came in, since the day its member said, and only into accounts a channel or Stripe pays into
//   a transaction     is known by its Transaction ID; where the sheet has none, by what it says. So a row that is moved is the same one, and a category that is added is written on it
//   in step           the whole tab is read every hour: a request for each few thousand rows. What is no longer in it is marked as deleted
//
// Read from Google's reference (developers.google.com/workspace/sheets/api/reference/rest, 27 December 2026):
//   GET /spreadsheets/{id}?fields=                    { properties: { title }, sheets: [{ properties: { sheetId, title, gridProperties: { rowCount } } }] }
//   GET /spreadsheets/{id}/values/{'Tab'!A1:AZ1}      ?valueRenderOption=UNFORMATTED_VALUE → { values: [[...]] }: numbers as numbers, and a date as a number of days, the first of them 31 December 1899
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const { PmsError } = require('./43017'), google = require('../google'), bank = require('./7930782.words'), folder = require('./20144.folder');
const BASE = 'https://sheets.googleapis.com/v4', SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly', DAY = 86400000, AT_ONCE = 4000, WIDE = 'BZ';
const N = Number, line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), low = s => line(s).toLowerCase();
const sheetOf = v => { const s = String(v || '').trim(), m = /\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/.exec(s) || /^([A-Za-z0-9_-]{30,})$/.exec(s); return m ? m[1] : ''; };
// a day, whether the cell holds a date, or words that say one: 2026-12-27, 12/27/2026. '' for anything else
function dayOf(v) {
  if (typeof v === 'number') return v > 20000 && v < 100000 ? new Date((Math.floor(v) - 25569) * DAY).toISOString().slice(0, 10) : '';
  const s = String(v ?? '').trim(), iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), us = iso ? null : /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s), at = iso ? [iso[1], iso[2], iso[3]] : us ? [us[3], us[1], us[2]] : null; if (!at) return '';
  const d = new Date(Date.UTC(+at[0], at[1] - 1, +at[2])); return d.getUTCMonth() === at[1] - 1 ? d.toISOString().slice(0, 10) : '';
}
// cents, whether the cell holds a number or words such as "$1,204.50" or "(35.00)", which is money that went out
const centsOf = v => { if (typeof v === 'number') return Math.round(v * 100); const s = String(v ?? '').trim(), n = N(s.replace(/[^\d.]/g, '')); return !/\d/.test(s) || !isFinite(n) ? 0 : Math.round(n * 100) * (/^\(|^[^\d]*[-−]/.test(s) ? -1 : 1); };

module.exports = ({ now = Date.now, base = BASE, files = folder.BASE, ...given } = {}) => {
  const who = Sx('SayGoogleDrive2hhe', "{Google Drive}"), leave = c => (c.folder ? folder.SCOPE : SCOPE), g = google({ ...given, now, base, scope: leave, who, api: 'Google Sheets API' }), d = google({ ...given, now, base: files, scope: leave, who, api: 'Google Drive API' });
  const asks = [...g.asks, { key: 'sheet', born: 'SpreadsheetAddress', most: 500, optional: true }, { key: 'tab', born: 'SpreadsheetTab', most: 120, optional: true }, { key: 'folder', born: 'FolderAddress', most: 500, optional: true }];
  const looksRight = c => g.looksRight(c) || (!c.sheet && !c.folder ? Sx('SayEnterTheAddressOfASpreadsheetOfAFolderOrOfBo1l3s', "Enter the address of a spreadsheet, of a folder, or of both") : c.folder && !folder.folderOf(c.folder) ? Sx('SayThatIsNotTheAddressOfAFolderAtGoogleDriveItB3d8f', "That is not the address of a folder at {Google Drive}: it begins with drive.google.com/drive/folders/") : !c.sheet || sheetOf(c.sheet) ? '' : Sx('SayThatIsNotTheAddressOfAGoogleSpreadsheetItBeg9ec0', "That is not the address of {a Google} spreadsheet: it begins with docs.google.com/spreadsheets/d/"));
  function open({ creds = {}, ...o }) {
    const { ask, spent } = g.line(o), way = creds.folder ? d.line({ ...o, lane: o.lane + ':folder' }) : null, inside = way && folder(way, folder.folderOf(creds.folder)), id = sheetOf(creds.sheet), want = low(creds.tab), values = async (tab, range) => ((await ask('/spreadsheets/' + id + '/values/' + encodeURIComponent("'" + tab.replace(/'/g, "''") + "'!" + range), { valueRenderOption: 'UNFORMATTED_VALUE' })) || {}).values || [];
    let at = null;
    // the spreadsheet, the tab in it, and which column holds what: { title, tab, rows, cols: Map(field → place) }
    const told = () => at = at || (async () => {
      let book; try { book = await ask('/spreadsheets/' + id, { fields: 'properties.title,sheets.properties(sheetId,title,gridProperties.rowCount)' }); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') throw new PmsError(Sx('SayGoogleFoundNoSpreadsheetAtThatAddressForTheA8bmh', "{Google} found no spreadsheet at that address for the account you signed in with"), { kind: 'missing' }); throw e; }
      const tabs = ((book && book.sheets) || []).map(s => s.properties).filter(Boolean), gid = (/[#&?]gid=(\d+)/.exec(String(creds.sheet)) || [])[1], tab = want ? tabs.find(t => low(t.title) === want) : tabs.find(t => bank.isTab(t.title)) || tabs.find(t => String(t.sheetId) === gid) || tabs[0];
      if (!tab) throw new PmsError(want ? Sx('SayThatSpreadsheetHasNoTabCalled52l0', "That spreadsheet has no tab called {}", line(creds.tab)) : Sx('SayThatSpreadsheetHasNoTab', "That spreadsheet has no tab"), { kind: 'missing' });
      const cols = new Map(); for (const [i, h] of ((await values(tab.title, 'A1:' + WIDE + '1'))[0] || []).entries()) { const k = bank.column(h); if (k && !cols.has(k)) cols.set(k, i); }
      const lacks = ['TransactionDate', 'TransactionAmount', 'TransactionText'].filter(k => !cols.has(k)); if (lacks.length) throw new PmsError(Sx('SayTheFirstRowOfTheTabHasToNameItsColumnsDateDe0m0a', "The first row of the tab {} has to name its columns Date, Description and Amount, as Tiller does", tab.title), { kind: 'error' });
      return { title: line((book.properties || {}).title) || id, tab: tab.title, rows: N((tab.gridProperties || {}).rowCount) || 1000, cols };
    })().catch(e => { at = null; throw e; });
    // everything that came in since a day, into the accounts of the homes, each known by its ID
    async function came(since) {
      if (!id) return []; const { tab, rows, cols } = await told(), from = since ? new Date(since).toISOString().slice(0, 10) : '', out = [], of = (r, k) => cols.has(k) ? r[cols.get(k)] : undefined;
      for (let i = 2; i <= rows; i += AT_ONCE) for (const r of await values(tab, 'A' + i + ':' + WIDE + Math.min(rows, i + AT_ONCE - 1))) {
        const day = dayOf(of(r, 'TransactionDate')), cents = centsOf(of(r, 'TransactionAmount')); if (!day || cents <= 0 || (from && day < from)) continue; const cell = k => line(of(r, k)).slice(0, 500);
        out.push({ day, cents, cur: cell('Currency').toUpperCase().slice(0, 3), text: cell('TransactionText'), details: cell('TransactionDetails'), acct: cell('TransactionAccount'), category: cell('TransactionCategory'), tags: cell('TransactionTags'), code: cell('TransactionReservation'), place: cell('TransactionProperty'), tid: cell('TransactionID') });
      }
      return bank.named(bank.ofTheHomes(out));
    }
    const all = () => { const a = spent(), b = way ? way.spent() : { requests: 0, limited: 0 }; return { requests: a.requests + b.requests, limited: a.limited + b.limited }; };
    return { ask, spent: all, told, came, folder: async () => (inside ? inside.folder() : null), docs: async () => (inside ? inside.docs() : { files: [], cut: false, at: '' }), words: async f => (inside ? inside.words(f) : null) };
  }
  // what a connection is to: its spreadsheet, or the folder where it has none. Both are asked for, so that an address that leads to nothing is known at once
  const account = async client => { const f = await client.folder(), t = sheetOf(client.sheet) ? await client.told() : null; return t ? { id: sheetOf(client.sheet), name: t.title + (f ? ', ' + f.title : ''), raw: { tab: t.tab } } : { id: f.id, name: f.title, raw: {} }; };
  // each hangs on the address it is read from (`answer`): a connection to a folder alone brings in no transactions
  const kinds = [{ born: 'PMSTransactions', answer: 'sheet', read: async (c, ctx) => { const all = await c.came(N(ctx && ctx.since) || 0); return { total: all.length, exact: true, sample: all.slice(-5) }; }, pull: async function* (c, ctx) { const all = await c.came(N(ctx && ctx.since) || 0); for (let i = 0; i < all.length; i += 200) yield all.slice(i, i + 200); }, shape: bank.shape },
    { born: 'PMSFolders', answer: 'folder', read: async c => { const f = await c.folder(); return { total: f ? 1 : 0, exact: true, sample: f ? [f] : [] }; }, pull: async function* (c) { const f = await c.folder(); if (f) yield [f]; }, shape: f => ({ id: f.id, fields: { Title: f.title } }) }];
  // One the whole list left out is asked for no more: the list is the whole tab, so it is gone from there
  return { born: 'GoogleDrive', who, asks, looksRight, issue: g.issue, signin: { ...g.signin, url: (c, back, state) => g.signin.url(c, back, state) }, creds: true, back: [365, 730, 1095], backFor: 'sheet', open: o => ({ ...open(o), sheet: (o.creds || {}).sheet }), account, kinds, documents: folder.documents, there: { PMSTransactions: async () => false }, pace: { PMSTransactions: 60, PMSFolders: 720 },
    get steps() { return [Sx('SayInGoogleCloudMakeAProjectAndSwitchTheGoogleS0gob', "In {Google} Cloud make a project, and switch the {Google} Sheets API on for a spreadsheet, the {Google Drive} API for a folder"), Sx('SayMakeAnOAuthClientOfTheTypeWebApplicationWith6n2z', "Make an OAuth client of the type Web application with the return address below, and copy its client ID and client secret. One you made for {Gmail} or for a calendar serves here too.")]; },
    get where() { return Sx('SayInGoogleCloudMakeAProjectSwitchTheGoogleShee1str', "In {Google} Cloud: make a project, switch the {Google} {Sheets} API on for a spreadsheet and the {Google Drive} API for a folder, and make an OAuth client of the type Web application with the return address shown below. One you made for {Gmail} or for {a Google} {calendar} serves here too, once those are on. Copy its client ID and client secret here. Then the address of the spreadsheet your bank transactions stand in, or of the folder whose documents {Knowledge} is to keep in {step}. You then sign in at {Google}."); } };
};
Object.assign(module.exports, { dayOf, centsOf, sheetOf });
