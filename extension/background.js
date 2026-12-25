// Mench for Chrome: the background. It alone holds the browser's key and talks to Mench; the pages it serves (the popup,
// Snap) and the script in each site ask it.
//
//   credentials   The list of the member's vault (names, sites, user names: never a password) is kept in memory for a
//                 minute. A password is asked of Mench when it is filled in or copied, one at a time, and is handed only to
//                 a page of the site the credential is for, in the window the member chose it in.
//   save, update  What is typed into a sign-in form is compared by Mench with what the vault keeps (no password is sent
//                 here to compare). New, or changed: the page that loads next in that tab asks the member, and only what
//                 they say yes to is written. The typed password waits in memory alone, three minutes at most.
//   connecting    Connect opens the app's page on Mench with a word made here (?pair=); the member says yes there, and the
//                 page hands this browser its key through the extension's script on that page, with the same word.
import { api, account, server, siteOf, fit, strongPassword, newer, keepAddress, VERSION, Refused } from './shared.js';
import { Tx, ready } from './words.js';

const LIST_FOR = 60000, PENDING_FOR = 180000, PAIR_FOR = 600000;
let list = null;                       // { at, rows, open, why }
const pending = new Map();             // tab id → what was typed there and what Mench said of it

// ---- a newer version on offer ----
// Installed from the zip, the extension does not update itself: the site says which version it hands out now
// (/api/ext/version), and the popup says so when that one is newer than this one. With it come the texts the ledger calls
// something else by now (words.js).
const LATEST_FOR = 6 * 3600000;
async function latest(fresh = false) {
  const { latest: had } = await chrome.storage.local.get('latest');
  if (!fresh && had && had.words && Date.now() - had.at < LATEST_FOR) return had.version;
  try {
    const r = await fetch((await server()) + '/api/ext/version', { credentials: 'omit', cache: 'no-store' }), d = await r.json();
    if (d && d.version) { await chrome.storage.local.set({ latest: { version: String(d.version), words: d.words || {}, at: Date.now() } }); await menus(); return String(d.version); }
  } catch (e) { /* not reached: asked again next time */ }
  return had ? had.version : '';
}
const updateOf = async fresh => { const v = await latest(fresh); return newer(v, VERSION) ? v : ''; };
chrome.runtime.onStartup.addListener(() => { latest(true).catch(() => {}); });

// ---- the member's credentials ----
async function credentials(fresh = false) {
  if (!(await account())) return { connected: false, rows: [] };
  if (!fresh && list && Date.now() - list.at < LIST_FOR) return list;
  try { const r = await api('/api/ext/vault'); list = { at: Date.now(), rows: r.rows || [], open: true, connected: true }; }
  catch (e) { if (e.status === 401) { list = null; return { connected: false, rows: [] }; } list = { at: Date.now(), rows: [], open: false, why: e.message, connected: true }; }
  return list;
}
function matchesFor(rows, address) {
  return rows.map(r => ({ ...r, fit: fit(r, address) })).filter(r => r.fit > 0).sort((a, b) => b.fit - a.fit || String(a.username || '').localeCompare(String(b.username || '')));
}
const plain = r => ({ id: r.id, title: r.title, url: r.url, username: r.username, password: !!r.password });

async function neverFor(address) { const s = siteOf(address); if (!s) return false; const { never = [] } = await chrome.storage.local.get('never'); return never.includes(s.base); }

// ---- the badge: how many credentials the vault keeps for the site in front ----
async function badge(tabId, address) {
  try {
    const c = (await account()) ? await credentials() : null, n = c && c.open ? matchesFor(c.rows, address).length : 0;
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#000000' });
    await chrome.action.setBadgeText({ tabId, text: n ? String(n) : '' });
  } catch (e) { /* the tab is gone */ }
}
chrome.tabs.onActivated.addListener(({ tabId }) => chrome.tabs.get(tabId).then(t => badge(tabId, t.url)).catch(() => {}));
chrome.tabs.onUpdated.addListener((tabId, info, tab) => { if (info.status === 'complete') badge(tabId, tab.url); });
chrome.tabs.onRemoved.addListener(tabId => pending.delete(tabId));

// ---- Snap: the page in front, read in a page of the extension's own ----
async function snap(tab) {
  if (!tab || !/^https?:/.test(tab.url || '')) return { ok: false, error: Tx('SayOnlyAWebPageCanBeSnapped1tbu', "Only a web page can be snapped.") };
  await chrome.tabs.create({ url: chrome.runtime.getURL('snap.html') + '?tab=' + tab.id, index: tab.index + 1, openerTabId: tab.id });
  return { ok: true };
}
// ---- Save to my context: the page in front, or what is selected on it, opened on Mench as an intent to read and publish ----
// What is selected is read from the page itself (the menu hands over only its beginning), with what the page says of
// itself. Nothing is sent to Mench from here: a tab opens on Mench with it after the #, and the member reads the intent
// in the writing window there. A page Chrome lets no script into is saved by its title, or by what the menu handed over.
async function keep(tab, selected = '') {
  if (!tab || !/^https?:/.test(tab.url || '')) return { ok: false, error: Tx('SayOnlyAWebPageCanBeSaved9ved', "Only a web page can be saved.") };
  let page = { selection: '', description: '' };
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => ({ selection: String(getSelection() || '').slice(0, 9000),
      description: String((document.querySelector('meta[name="description"], meta[property="og:description"]') || {}).content || '').slice(0, 500) }) });
    if (r && r.result) page = r.result;
  } catch (e) { /* not let in: what the menu handed over is used */ }
  await chrome.tabs.create({ url: keepAddress(await server(), { url: tab.url, title: tab.title || '', text: page.selection || selected || '', description: page.description || '' }), index: tab.index + 1, openerTabId: tab.id });
  return { ok: true };
}
async function menus() {
  await ready();
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'snap', title: Tx('SaySnapThisPageToMench0dzk', "Snap this page to {Mench}"), contexts: ['page', 'selection', 'link', 'image'] });
    chrome.contextMenus.create({ id: 'keep', title: Tx('SaySaveToMyContextOnMench4hei', "Save to my {context} on {Mench}"), contexts: ['page', 'selection'] });
  });
}
chrome.runtime.onInstalled.addListener(() => { menus(); });
chrome.contextMenus.onClicked.addListener((info, tab) => { if (info.menuItemId === 'snap') snap(tab); else if (info.menuItemId === 'keep') keep(tab, info.selectionText || ''); });
chrome.commands.onCommand.addListener(async command => { if (command === 'snap') { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); snap(tab); } });

// ---- connecting this browser ----
async function connect(tabId) {
  const word = crypto.getRandomValues(new Uint8Array(24)).reduce((s, b) => s + b.toString(16).padStart(2, '0'), '');
  await chrome.storage.session.set({ pair: { word, at: Date.now() } });
  const url = (await server()) + '/chromeextension?pair=' + word;
  if (tabId) await chrome.tabs.update(tabId, { url }); else await chrome.tabs.create({ url });
  return { ok: true };
}
async function paired(msg, sender) {
  const base = await server(), { pair } = await chrome.storage.session.get('pair');
  if (!sender.origin || sender.origin !== base) return { ok: false, error: Tx('SayThisPageIsNotTheMenchThisBrowserConnectsTo513d', "This page is not the {Mench} this browser connects to.") };
  if (!pair || pair.word !== msg.nonce || Date.now() - pair.at > PAIR_FOR) return { ok: false, error: Tx('SayThisRequestToConnectHasRunOutOpenMenchForChr097g', "This request to connect has run out. Open {Mench for Chrome} and press {[Connect]} again.") };
  if (!/^menchx_[A-Za-z0-9_-]{43}$/.test(String(msg.token || ''))) return { ok: false, error: Tx('SayThatIsNotAKeyMenchMakes3fwt', "That is not a key {Mench} makes.") };
  await chrome.storage.session.remove('pair');
  await chrome.storage.local.set({ token: msg.token, member: msg.member || null });
  list = null;
  try { const me = await api('/api/ext/me'); await chrome.storage.local.set({ member: me.member, auto: me.auto || '' }); }
  catch (e) { await chrome.storage.local.remove(['token', 'member']); return { ok: false, error: e.message }; }
  credentials(true).catch(() => {});
  return { ok: true };
}
async function disconnect() {
  try { await api('/api/ext/signout', { method: 'POST', body: {} }); } catch (e) { /* already gone at Mench: forgotten here all the same */ }
  await chrome.storage.local.remove(['token', 'member', 'auto']); list = null; pending.clear();
  return { ok: true };
}

// ---- what was typed into a sign-in form ----
async function captured(msg, sender) {
  const tabId = sender.tab && sender.tab.id, at = sender.url || (sender.tab && sender.tab.url) || '';
  if (!tabId || !siteOf(at) || !msg.password || String(msg.password).length > 2000) return { ok: false };
  if (!(await account()) || (await neverFor(at))) return { ok: false };
  const c = await credentials(); if (!c.open) return { ok: false };
  if (msg.filled) { const r = c.rows.find(x => x.id === msg.filled); if (r && msg.same) return { ok: true, found: 'same' }; }
  const item = { url: at, host: siteOf(at).host, username: String(msg.username || '').slice(0, 500), password: String(msg.password), at: Date.now(), kind: msg.kind || 'login' };
  item.asked = api('/api/ext/vault', { method: 'POST', body: { check: { url: at, username: item.username, password: item.password } } })
    .then(r => { item.found = r.found; item.id = r.id; item.title = r.title; if (r.found === 'same' || r.found === 'nothing') pending.delete(tabId); return item; })
    .catch(() => { pending.delete(tabId); return null; });
  pending.set(tabId, item);
  return { ok: true };
}
async function pendingFor(sender) {
  const tabId = sender.tab && sender.tab.id, item = tabId ? pending.get(tabId) : null;
  if (!item) return null;
  if (Date.now() - item.at > PENDING_FOR) { pending.delete(tabId); return null; }
  const here = sender.url || (sender.tab && sender.tab.url) || '';
  if (!siteOf(here) || siteOf(here).base !== siteOf(item.url).base) return null;      // only a page of the same site is asked
  await Promise.race([item.asked, new Promise(r => setTimeout(r, 6000))]);
  if (item.found !== 'new' && item.found !== 'changed') return null;
  return { found: item.found, host: item.host, username: item.username, title: item.title || '', kind: item.kind };
}
async function answer(msg, sender) {
  const tabId = sender.tab && sender.tab.id, item = tabId ? pending.get(tabId) : null;
  if (!item) return { ok: false, error: Tx('SayThatHasRunOut58t6', "That has run out.") };
  pending.delete(tabId);
  if (msg.choice === 'never') { const s = siteOf(item.url), { never = [] } = await chrome.storage.local.get('never'); if (s && !never.includes(s.base)) await chrome.storage.local.set({ never: [...never, s.base].slice(-500) }); return { ok: true }; }
  if (msg.choice !== 'save' && msg.choice !== 'update') return { ok: true };
  try {
    const username = typeof msg.username === 'string' ? msg.username.slice(0, 500) : item.username;
    if (msg.choice === 'update' && item.id) await api('/api/ext/vault', { method: 'POST', body: { edit: item.id, password: item.password } });
    else { const s = siteOf(item.url); await api('/api/ext/vault', { method: 'POST', body: { add: { title: s.base, url: new URL(item.url).origin, username, password: item.password } } }); }
    await credentials(true); badge(tabId, item.url);
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
}

// ---- a password, handed to the page it is for ----
async function reveal(id, address) {
  const c = await credentials(), row = c.rows.find(r => r.id === String(id));
  if (!row) throw new Refused(Tx('SayThatCredentialIsNotInYourVault6x4i', "That {credential} is not in your {vault}."), 404);
  if (address !== undefined && !fit(row, address)) throw new Refused(Tx('SayThatCredentialIsForAnotherSite8obc', "That {credential} is for another site."), 403);
  const r = await api('/api/ext/vault', { method: 'POST', body: { reveal: row.id } });
  return { username: row.username || '', password: r.password || '' };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const fromExtension = sender.id === chrome.runtime.id && (sender.url || '').startsWith(chrome.runtime.getURL(''));
  const work = async () => {
    const words = await ready();
    switch (msg && msg.type) {
      // from the script in a site
      case 'words': return words;
      case 'matches': {
        const at = sender.url || (sender.tab && sender.tab.url) || '', c = await credentials();
        return { connected: !!c.connected, open: !!c.open, never: await neverFor(at), rows: c.open ? matchesFor(c.rows, at).slice(0, 12).map(plain) : [] };
      }
      case 'fill': return reveal(msg.id, sender.url || (sender.tab && sender.tab.url) || '');
      case 'captured': return captured(msg, sender);
      case 'pending': return pendingFor(sender);
      case 'answer': return answer(msg, sender);
      case 'strong': return { password: strongPassword() };
      case 'server': return server();
      case 'hello': { const base = await server(); if (sender.origin !== base) return null; const a = await account(); latest(true).catch(() => {}); return { version: VERSION, connected: !!a, handle: a && a.member ? a.member.handle : '' }; }
      case 'pair': return paired(msg, sender);
      case 'start': { const base = await server(); if (sender.origin !== base) return { ok: false }; return connect(sender.tab && sender.tab.id); }
      default: break;
    }
    if (!fromExtension) return null;                       // what follows is asked by the popup and the Snap page alone
    switch (msg.type) {
      case 'state': { const a = await account(), base = await server(); const c = a ? await credentials(msg.fresh) : null; const { auto = '' } = await chrome.storage.local.get('auto');
        const still = a ? await account() : null;      // (a key Mench no longer knows was forgotten just now, while the list was asked for)
        return { server: base, version: VERSION, update: await updateOf(msg.fresh), connected: !!still, member: still ? still.member : null, auto, open: !!(c && c.open), why: c && c.why, rows: c && c.open ? c.rows.map(plain) : [] }; }
      case 'connect': return connect();
      case 'disconnect': return disconnect();
      case 'reveal': return reveal(msg.id);
      case 'fillTab': {                                    // the popup fills a credential into the tab in front
        const tab = await chrome.tabs.get(msg.tab), creds = await reveal(msg.id, tab.url);
        return chrome.tabs.sendMessage(msg.tab, { type: 'fillNow', ...creds, id: String(msg.id) }, { frameId: 0 });
      }
      case 'add': { const r = await api('/api/ext/vault', { method: 'POST', body: { add: msg.entry } }); await credentials(true); return { ok: true, total: r.total }; }
      case 'snap': return snap(await chrome.tabs.get(msg.tab));
      case 'keep': return keep(await chrome.tabs.get(msg.tab));
      case 'setServer': { const v = String(msg.server || '').trim().replace(/\/+$/, ''); if (v && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v)) return { ok: false, error: Tx('SayWriteItAsHttpsAndTheHost66tv', "Write it as https:// and the host.") };
        await disconnect(); if (v) await chrome.storage.local.set({ server: v }); else await chrome.storage.local.remove('server'); return { ok: true }; }
      default: return null;
    }
  };
  work().then(reply, e => reply({ ok: false, error: e instanceof Refused || e instanceof Error ? e.message : String(e) }));
  return true;
});
