// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the background. It alone holds the browser's key and talks to Mench; the pages it serves (the popup, the page of all
// passwords) and the script in each site ask it. What Mench is, in full: https://mench.com/about
//
//   credentials   The member's vault, opened in this browser alone (vault.js). A script in a page is told which there are for its own site, never
//                 a password: that is handed only to a page of the site the credential is for, when the member picks it there. While the vault is
//                 shut, a site is told that it has one, and a press opens the window that asks for the passkey (unlock.js).
//   save, update  What is typed into a sign-in form is compared here with what the vault keeps for that site and user name (site.js judge), and
//                 nothing typed is sent to Mench: once the member says Save it is locked first. New, or changed: the page that loads next in that
//                 tab asks. The typed password waits in the browser's memory alone, three minutes at most.
//   connecting    Connect opens the app's page on Mench with a word made here (?pair=) and the public half of a key this browser signs with
//                 (?signer=); the member says yes there, and the page hands this browser its key through the script on that page, with the same word.
import { api, account, server, strongPassword, newer, keepAddress, newSigner, useSigner, openPanel, VERSION, Refused } from './shared.js';
import { siteOf, siteFor, fit, matchesFor, judge } from './site.js';
import { codeOf } from './code.js';
import * as vault from './vault.js';
import { settle } from './spaces.js';
import * as asks from './asks.js';
import * as websites from './again.js';
import { Tx, Nx, ready, says, css, color } from './words.js';

// how long a typed password waits for Save, and how long Connect waits for its member's yes
const typedFor = () => Nx('MinutesATypedPasswordWaits', { most: 3 }) * 60000, pairFor = () => Nx('MinutesToConnectABrowser', { most: 10 }) * 60000;

// ---- a newer version on offer ----
// Installed from the zip, the extension does not update itself: the site says which version it hands out now
// (/api/ext/version), and the popup says so when that one is newer than this one. With it come the texts Mench calls
// something else by now, and what this extension goes by: its numbers, words and colors (words.js).
async function latest(fresh = false) {
  const { latest: had } = await chrome.storage.local.get('latest');
  if (!fresh && had && had.words && had.set && Date.now() - had.at < Nx('HoursBetweenLooksForANewerVersion') * 3600000) return had.version;
  try {
    const r = await fetch((await server()) + '/api/ext/version', { credentials: 'omit', cache: 'no-store' }), d = await r.json();
    if (d && d.version) { await chrome.storage.local.set({ latest: { version: String(d.version), words: d.words || {}, set: d.set || {}, policy: /^\/[A-Za-z0-9]{1,60}$/.test(d.policy || '') ? d.policy : '', at: Date.now() } }); await menus(); return String(d.version); }
  } catch (e) { /* not reached: asked again next time */ }
  return had ? had.version : '';
}
const updateOf = async fresh => { const v = await latest(fresh); return newer(v, VERSION) && !chrome.runtime.getManifest().update_url ? v : ''; };      // (one from the Chrome Web Store is brought up to date by Chrome: only such a one has an address for that)
chrome.runtime.onStartup.addListener(() => { latest(true).catch(() => {}); websites.clock().catch(() => {}); });
// a website its member wants looked at again after some days
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'websites') ready().then(websites.lookAgain).catch(() => {}); });

// ---- the member's credentials ----
// { connected, allowed, why, set: the vault has a lock, open, old: how many wait to be locked anew, rows: what a list needs of each }
async function credentials(fresh = false) {
  const v = await vault.kept({ fresh }); if (!v.connected) return { connected: false, rows: [] };
  const all = v.allowed && v.ways.length ? await vault.entries(v) : null;
  return { connected: true, allowed: v.allowed, why: v.why || '', again: !!v.again, set: v.allowed && v.ways.length > 0, open: !!all, old: v.old, rows: all ? all.map(vault.listed) : [] };
}
// The address a script in a page speaks for. In a frame it is the frame's own, and only where the page around it is the same owner's: a sign-in
// page laid inside somebody else's is offered nothing.
function placeOf(sender) {
  const at = sender.url || '', around = (sender.tab && sender.tab.url) || at; if (!siteOf(at)) return '';
  return !sender.frameId || (siteOf(around) && siteOf(around).base === siteOf(at).base) ? at : '';
}
async function neverFor(address) { const s = siteOf(address); return !!s && (await vault.said()).sites.includes(s.base); }

// ---- the vault shuts by itself: the computer left alone for ten minutes or less, or its screen locked ----
ready().then(() => chrome.idle.setDetectionInterval(Nx('MinutesUntilTheVaultLocks', { most: 10 }) * 60));
chrome.idle.onStateChanged.addListener(how => { if (how !== 'active') shutVault(); });
async function shutVault() { await vault.shut(); chrome.runtime.sendMessage({ type: 'shut' }).catch(() => {}); const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); if (t) badge(t.id, t.url); }
// The window that asks for the passkey, over the middle of the one in front. `more`: what is to be done once it is open
async function askToOpen(more = '') {
  const w = await chrome.windows.getLastFocused().catch(() => null), width = 460, height = 560;
  await chrome.windows.create({ url: chrome.runtime.getURL('unlock.html') + (more ? '?' + more : ''), type: 'popup', width, height, focused: true, ...(w && w.width ? { left: Math.round(w.left + (w.width - width) / 2), top: Math.max(0, Math.round(w.top + (w.height - height) / 3)) } : {}) });
  return { ok: true };
}
// It was opened: what waited for it is saved now, and the page it was opened from offers what it has
async function wasOpened(tabId, site = '') {
  settle().catch(() => {});      // (what projects share with them, as others left it meanwhile)
  for (const [id, item] of Object.entries(await typedAll())) if (item.wanted) { const r = await save(Number(id), item, item.wanted); chrome.tabs.sendMessage(Number(id), { type: 'kept', ...r }, { frameId: 0 }).catch(() => {}); }
  const t = tabId ? await chrome.tabs.get(tabId).catch(() => null) : (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
  if (t && site && (siteOf(t.url || '') || {}).base === site && await vault.openedLately(10000)) await yesFor(site);
  if (t) { badge(t.id, t.url); if (tabId) chrome.tabs.sendMessage(tabId, { type: 'opened' }).catch(() => {}); }
  return { ok: true };
}

// ---- the badge: how many credentials the vault keeps for the site in front ----
async function badge(tabId, address) {
  try {
    const c = (await account()) ? await credentials() : null, n = c && c.open ? matchesFor(c.rows, address).length : 0;
    await chrome.action.setBadgeBackgroundColor({ tabId, color: color('ink')[0] || 'black' });
    await chrome.action.setBadgeText({ tabId, text: n ? String(n) : '' });
  } catch (e) { /* the tab is gone */ }
}
chrome.tabs.onActivated.addListener(({ tabId }) => chrome.tabs.get(tabId).then(t => badge(tabId, t.url)).catch(() => {}));
chrome.tabs.onUpdated.addListener((tabId, info, tab) => { if (info.status === 'complete') badge(tabId, tab.url); });
chrome.tabs.onRemoved.addListener(tabId => forgetTyped(tabId));

// ---- Save to my context: the page in front, or what is selected on it, opened on Mench as an intent to read and publish ----
// What is selected is read from the page itself (the menu hands over only its beginning), with what the page says of
// itself. Nothing is sent to Mench from here: a tab opens on Mench with it after the #, and the member reads the intent
// in the writing window there. A page Chrome lets no script into is saved by its title, or by what the menu handed over.
// `as` a lead, the window of a new lead opens with it: whoever the page is about, to be won.
async function keep(tab, selected = '', as = 'keep') {
  if (!tab || !/^https?:/.test(tab.url || '')) return { ok: false, error: Tx('SayOnlyAWebPageCanBeSaved9ved', "Only a web page can be saved.") };
  let page = { selection: '', description: '' };
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => ({ selection: String(getSelection() || '').slice(0, 9000),
      description: String((document.querySelector('meta[name="description"], meta[property="og:description"]') || {}).content || '').slice(0, 500) }) });
    if (r && r.result) page = r.result;
  } catch (e) { /* not let in: what the menu handed over is used */ }
  await chrome.tabs.create({ url: keepAddress(await server(), { url: tab.url, title: tab.title || '', text: page.selection || selected || '', description: page.description || '' }, as), index: tab.index + 1, openerTabId: tab.id });
  return { ok: true };
}
async function menus() {
  await ready();
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'snap', title: Tx('SaySnapThisPageToMench0dzk', "Snap this page to {Mench}"), contexts: ['page', 'selection', 'link', 'image'] });
    chrome.contextMenus.create({ id: 'keep', title: Tx('SaySaveToMyContextOnMench4hei', "Save to my {context} on {Mench}"), contexts: ['page', 'selection'] });
    chrome.contextMenus.create({ id: 'lead', title: Tx('SaySaveToMyLeadsOnMench88ps', "Save to my {leads} on {Mench}"), contexts: ['page', 'selection'] });
  });
}
chrome.runtime.onInstalled.addListener(() => { menus(); });
chrome.contextMenus.onClicked.addListener((info, tab) => { if (info.menuItemId === 'snap') { if (tab) openPanel(tab.id); } else if (['keep', 'lead'].includes(info.menuItemId)) keep(tab, info.selectionText || '', info.menuItemId); });
chrome.commands.onCommand.addListener((command, tab) => { if (command === 'snap' && tab) openPanel(tab.id); });

// ---- connecting this browser ----
async function connect(tabId) {
  const word = crypto.getRandomValues(new Uint8Array(24)).reduce((s, b) => s + b.toString(16).padStart(2, '0'), ''), signer = await newSigner();
  await chrome.storage.session.set({ pair: { word, at: Date.now() } });
  const url = (await server()) + '/chromeextension?pair=' + word + '&signer=' + signer;
  if (tabId) await chrome.tabs.update(tabId, { url }); else await chrome.tabs.create({ url });
  return { ok: true };
}
async function paired(msg, sender) {
  const base = await server(), { pair } = await chrome.storage.session.get('pair');
  if (!sender.origin || sender.origin !== base) return { ok: false, error: Tx('SayThisPageIsNotTheMenchThisBrowserConnectsTo513d', "This page is not the {Mench} this browser connects to.") };
  if (!pair || pair.word !== msg.nonce || Date.now() - pair.at > pairFor()) return { ok: false, error: Tx('SayThisRequestToConnectHasRunOutOpenMenchForChr097g', "This request to connect has run out. Open {Mench for Chrome} and press {[Connect]} again.") };
  if (!/^menchx_[A-Za-z0-9_-]{43}$/.test(String(msg.token || ''))) return { ok: false, error: Tx('SayThatIsNotAKeyMenchMakes3fwt', "That is not a key {Mench} makes.") };
  await chrome.storage.session.remove('pair'); if (await account()) await api('/api/ext/signout', { method: 'POST', body: {} }).catch(() => {});      // (the connection it had: this one takes its place)
  await vault.forget({ again: true }); await useSigner();
  await chrome.storage.local.set({ token: msg.token, member: msg.member || null });
  try { const me = await api('/api/ext/me'); await websites.belong(me.member.id); await chrome.storage.local.set({ member: me.member, auto: me.auto || '' }); }
  catch (e) { await chrome.storage.local.remove(['token', 'member']); return { ok: false, error: e.message }; }
  credentials(true).catch(() => {});
  return { ok: true };
}
async function disconnect() {
  try { await api('/api/ext/signout', { method: 'POST', body: {} }); } catch (e) { /* already gone at Mench: forgotten here all the same */ }
  await chrome.storage.local.remove(['token', 'member', 'auto', 'never', 'neverSaid', 'quiet', 'noAsks', 'each']); await chrome.storage.session.remove(['typed', 'first', 'sure', 'asks', 'signing']); await vault.forget(); await websites.forget();
  return { ok: true };
}

// ---- what was typed into a sign-in form ----
// By tab, in the browser's memory (chrome.storage.session): the address, the user name, the password, and what the vault says of it
const typedAll = async () => (await chrome.storage.session.get('typed')).typed || {};
const setTyped = async (tabId, item) => { const all = await typedAll(); for (const [id, x] of Object.entries(all)) if (Date.now() - x.at > typedFor()) delete all[id]; if (item) all[tabId] = item; else delete all[tabId]; await chrome.storage.session.set({ typed: all }); };
const forgetTyped = tabId => setTyped(tabId, null).catch(() => {});
const hearing = new Map();                             // tab → what was typed there, still being looked at: the page that comes next waits for it
const secretOf = async id => ((await vault.entry(id)) || {}).password;
function captured(msg, sender) { const id = sender.tab && sender.tab.id, work = looked(msg, sender).finally(() => { if (hearing.get(id) === work) hearing.delete(id); }); hearing.set(id, work); return work; }
async function looked(msg, sender) {
  const tabId = sender.tab && sender.tab.id, at = placeOf(sender);
  if (!tabId || !at || !msg.password || String(msg.password).length > 2000 || !(await account()) || (await neverFor(at))) return { ok: false };
  const c = await credentials(); if (!c.allowed || (!c.set && (await chrome.storage.local.get('quiet')).quiet)) return { ok: false };      // (quiet: a member who wants no password kept here said so, while they had no vault yet)
  const item = { url: at, host: siteOf(at).host, username: String(msg.username || '').slice(0, 500), password: String(msg.password), at: Date.now(), kind: msg.kind === 'new' ? 'new' : 'login', set: c.set };
  // While it is shut nothing can be compared: a site with nothing kept is asked for, and one that has something only for a password that was just made
  const r = c.open ? await judge(c.rows, item, secretOf) : { found: item.kind === 'new' || !(await vault.has(at)) ? 'new' : 'same' };
  if (r.found === 'changed') r.space = (c.rows.find(x => x.id === r.id) || {}).space || '';
  await setTyped(tabId, r.found === 'same' ? null : { ...item, ...r }); if (r.found !== 'same' && sender.frameId) chrome.tabs.sendMessage(tabId, { type: 'typed' }, { frameId: 0 }).catch(() => {});
  return { ok: true, found: r.found };
}
async function pendingFor(sender) {
  const tabId = sender.tab && sender.tab.id; await Promise.resolve(hearing.get(tabId)).catch(() => {}); const item = tabId ? (await typedAll())[tabId] : null;
  if (!item || item.wanted || Date.now() - item.at > typedFor()) return null;
  const here = sender.url || (sender.tab && sender.tab.url) || ''; if (!siteOf(here) || siteOf(here).base !== siteOf(item.url).base) return null;      // only a page of the same site is asked
  return { found: item.found, host: item.host, username: item.username, title: item.title || '', space: item.space || '', kind: item.kind, set: item.set };
}
async function save(tabId, item, username) {
  try {
    const now = { ...item, username: username === true ? item.username : username }, c = await credentials(true); if (!c.set) return { ok: false, error: Tx('SayLockYourPasswordsFirstPressTheMenchButtonInT16yg', "Lock your passwords first: press the {Mench} button in the toolbar.") };
    const r = await judge(c.rows, now, secretOf), s = siteOf(item.url);      // (looked at again: the vault may have been shut, or the user name changed, when it was typed)
    if (r.found === 'changed') await vault.keep({ password: item.password }, r.id); else if (r.found === 'new') await vault.keep({ title: s.base, url: new URL(item.url).origin, username: now.username, password: item.password });
    await setTyped(tabId, null); badge(tabId, item.url);
    return { ok: true, found: r.found };
  } catch (e) { return { ok: false, error: e.message }; }
}
async function answer(msg, sender) {
  const tabId = sender.tab && sender.tab.id, item = tabId ? (await typedAll())[tabId] : null;
  if (!item) return { ok: false, error: Tx('SayThatHasRunOut58t6', "That has run out.") };
  if (msg.choice === 'never') { await setTyped(tabId, null); if (item.set) await vault.sayNever(siteOf(item.url).base); else await chrome.storage.local.set({ quiet: true }); return { ok: true }; }
  if (msg.choice !== 'save' && msg.choice !== 'update') { await setTyped(tabId, null); return { ok: true }; }
  const username = typeof msg.username === 'string' ? msg.username.slice(0, 500) : item.username;
  if (await vault.key()) return save(tabId, item, username);
  await setTyped(tabId, { ...item, at: Date.now(), wanted: username || true }); await askToOpen('tab=' + tabId);
  return { ok: true, waits: true };
}

// ---- a password, handed to the page it is for ----
async function reveal(id, address) {
  if (!(await vault.key())) throw new Refused(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."), 423);
  const e = await vault.entry(id); if (!e) throw new Refused(Tx('SayThatCredentialIsNotInYourVault6x4i', "That {credential} is not in your {vault}."), 404);
  if (!address || !fit(e, address)) throw new Refused(Tx('SayThatCredentialIsForAnotherSite8obc', "That {credential} is for another site."), 403);
  return e;
}

// It goes to the one page that was looked at (at, doc), and never to what its tab or its frame went on to meanwhile
async function put(e, { id, tab, doc, at, what = '' }) {
  const code = what === 'code' ? ((await codeOf(e.otp)) || {}).code || '' : '';
  return chrome.tabs.sendMessage(tab, { type: 'fillNow', on: new URL(at).origin, ...(what === 'code' ? { code } : { username: e.username || '', password: e.password || '', id: String(id) }) }, { documentId: doc });
}
// The passkey is asked for before one goes into a page, unless its member switched that off (vault.said, `each`): the window that asks for it has it put in
// (unlock.js, ?fill=). Their yes holds for that site for two minutes, since its sign-in code comes after its password.
const yesFor = base => chrome.storage.session.set({ sure: { base, until: Date.now() + vault.lately() } });
async function sure(address) { if (!(await vault.said()).each) return true; const { sure: s } = await chrome.storage.session.get('sure'), at = siteOf(address); return !!s && !!at && s.base === at.base && Date.now() < s.until; }
async function askFirst(to) { const word = crypto.randomUUID(); await chrome.storage.session.set({ first: { ...to, id: String(to.id), word } }); await askToOpen('fill=' + word); return { ok: true, asks: true }; }
const placeIn = sender => ({ tab: sender.tab && sender.tab.id, doc: sender.documentId, at: placeOf(sender) });

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const fromExtension = sender.id === chrome.runtime.id && (sender.url || '').startsWith(chrome.runtime.getURL(''));
  const work = async () => {
    const words = await ready();
    switch (msg && msg.type) {
      // from the script in a site
      case 'words': return { words, says: says(), css: css(':host') };
      case 'matches': {
        const at = placeOf(sender), c = at ? await credentials() : { connected: false, rows: [] };
        // one kept for another address of the same owner says which: what is offered always says whose it is
        return { connected: !!c.connected, set: !!c.set, open: !!c.open, shut: !!c.set && !c.open && await vault.has(at), rows: c.open ? matchesFor(c.rows, at).slice(0, 12).map(r => ({ id: r.id, title: r.title, username: r.username, password: r.password, otp: r.otp, space: r.space, keptFor: r.fit === 2 ? '' : siteFor(r).host })) : [] };
      }
      case 'fill': { const to = placeIn(sender), e = await reveal(msg.id, to.at); return await sure(to.at) ? { username: e.username || '', password: e.password || '', otp: !!e.otp } : askFirst({ ...to, id: msg.id }); }
      case 'code': { const to = placeIn(sender), e = await reveal(msg.id, to.at); if (!(await sure(to.at))) return msg.put ? askFirst({ ...to, id: msg.id, what: 'code' }) : { code: '' }; const c = await codeOf(e.otp); return { code: c ? c.code : '' }; }      // (put: pressed, and not only shown in the list)
      case 'same': { const a = siteOf(msg.to), b = siteOf(placeOf(sender)); return { same: !!a && !!b && a.base === b.base && !(/^http:/i.test(msg.to) && /^https:/i.test(sender.url || '')) }; }      // whose a form's address is
      case 'unlock': return askToOpen('tab=' + ((sender.tab && sender.tab.id) || 0));
      case 'unsure': return chrome.action.openPopup().then(() => ({ ok: true }), () => ({ ok: false }));      // the list in the page may not have been seen: the window under the toolbar button, which no page can touch, offers the same
      case 'form': { const at = placeOf(sender), tab = sender.tab && sender.tab.id; return at && tab && (await account()) ? asks.form({ tab, doc: sender.documentId, at, has: String(msg.has || '') }, askToOpen) : { on: false }; }      // a sign-in form is in front: an AI model may wait for its member's yes there
      case 'captured': return captured(msg, sender);
      case 'pending': return pendingFor(sender);
      case 'answer': return answer(msg, sender);
      case 'weekly': { if (!fromExtension) return null; await websites.clock(); return { ok: true }; }
      case 'strong': return { password: strongPassword() };
      case 'server': return server();
      case 'hello': { const base = await server(); if (sender.origin !== base) return null; const a = await account(); latest(true).catch(() => {}); return { version: VERSION, store: !!chrome.runtime.getManifest().update_url, connected: !!a, handle: a && a.member ? a.member.handle : '' }; }
      case 'pair': return paired(msg, sender);
      case 'start': { const base = await server(); if (sender.origin !== base) return { ok: false }; return connect(sender.tab && sender.tab.id); }
      case 'vault': { if (sender.origin !== await server() || !(await account())) return { ok: false }; await chrome.tabs.create({ url: chrome.runtime.getURL('passwords.html') + (msg.add ? '?panel=add' : '') }); return { ok: true }; }
      default: break;
    }
    if (!fromExtension) return null;                       // what follows is asked by the popup and the panel of Snap alone
    switch (msg.type) {
      case 'state': { const a = await account(), base = await server(); const c = a ? await credentials(msg.fresh) : null; const { auto = '' } = await chrome.storage.local.get('auto');
        const still = a ? await account() : null;      // (a key Mench no longer knows was forgotten just now, while the list was asked for)
        return { server: base, version: VERSION, update: await updateOf(msg.fresh), policy: ((await chrome.storage.local.get('latest')).latest || {}).policy || '', connected: !!still, member: still ? still.member : null, auto, allowed: !!(c && c.allowed), set: !!(c && c.set), open: !!(c && c.open), old: (c && c.old) || 0, why: c && c.why, again: !!(c && c.again), rows: (c && c.rows) || [] }; }
      case 'connect': return connect();
      case 'disconnect': return disconnect();
      case 'open': return askToOpen(msg.copy ? 'copy=' + encodeURIComponent(msg.copy) + (msg.what === 'code' ? '&what=code' : '') : 'tab=' + (Number(msg.tab) || 0));
      case 'opened': return wasOpened(Number(msg.tab) || 0, String(msg.site || ''));
      case 'asked': return asks.asked(String(msg.id));
      case 'refuse': return asks.refuse(String(msg.id), msg.answer === 'none' ? 'none' : 'no');
      case 'signIn': return asks.signIn({ ask: String(msg.ask), entry: String(msg.entry) });
      case 'shut': return { ok: true };
      case 'close': await shutVault(); return { ok: true };
      case 'secret': {                                     // for the popup to copy: only while the passkey was asked for a moment ago
        if (!(await vault.openedLately())) return { ok: false, ask: true }; const e = await vault.entry(msg.id); return e ? { ok: true, password: e.password || '', code: e.otp ? ((await codeOf(e.otp)) || {}).code : '' } : { ok: false };
      }
      case 'fillTab': {                                    // the popup fills a credential into the tab in front
        const tab = Number(msg.tab), [r] = await chrome.scripting.executeScript({ target: { tabId: tab }, func: () => location.href }), to = { id: msg.id, tab, doc: r.documentId, at: r.result }, e = await reveal(msg.id, to.at);
        return await sure(to.at) ? put(e, to) : askFirst(to);
      }
      case 'first': { const { first: f } = await chrome.storage.session.get('first'), e = f && f.word === msg.word && await vault.entry(f.id).catch(() => null); return f && f.word === msg.word ? { host: siteOf(f.at).host, what: f.what || '', user: e ? e.username || e.title : '' } : null; }
      case 'putFirst': {                                   // the window has asked for the passkey: what waited for it goes in
        const { first: f } = await chrome.storage.session.get('first'); await chrome.storage.session.remove('first'); if (!f || f.word !== msg.word || !(await vault.openedLately(10000))) return { ok: false, error: Tx('SayThatHasRunOut58t6', "That has run out.") };
        const e = await reveal(f.id, f.at); await yesFor(siteOf(f.at).base); return put(e, f).catch(() => ({ ok: false, error: Tx('SayThatPageIsNoLongerThere5scv', "That page is no longer there.") }));
      }
      case 'add': await vault.keep(msg.entry); return { ok: true };
      case 'keep': return keep(await chrome.tabs.get(msg.tab), '', msg.as);
      case 'setServer': { const v = String(msg.server || '').trim().replace(/\/+$/, ''); if (v && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v)) return { ok: false, error: Tx('SayWriteItAsHttpsAndTheHost66tv', "Write it as https:// and the host.") };
        await disconnect(); if (v) await chrome.storage.local.set({ server: v }); else await chrome.storage.local.remove('server'); return { ok: true }; }
      default: return null;
    }
  };
  work().then(reply, e => reply({ ok: false, error: e instanceof Refused || e instanceof Error ? e.message : String(e) }));
  return true;
});
