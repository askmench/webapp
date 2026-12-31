// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: what the background, the popup and the panel of Snap share. The server is the Mench site the extension
// was downloaded from (defaults.json), or the one chosen in the popup; the browser's key is kept in this browser alone.

import { Tx, Nx } from './words.js';

export const VERSION = chrome.runtime.getManifest().version;

// Whether version a is newer than version b (1.0.10 is newer than 1.0.9)
export function newer(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}

// The panel beside a page (snap.html). Chrome opens it only within the press that asks for it, so nothing is waited for before; a browser that has
// no such panel shows the same page in a tab
export function openPanel(tabId) {
  const path = 'snap.html?tab=' + tabId, inTab = () => chrome.tabs.create({ url: chrome.runtime.getURL(path) }); if (!chrome.sidePanel || !chrome.sidePanel.open) return inTab();
  chrome.sidePanel.setOptions({ tabId, path, enabled: true }).catch(() => {}); return chrome.sidePanel.open({ tabId }).catch(inTab);
}

// Save to my context: the address on Mench that opens the writing window with what would be kept of a page. What is
// kept travels after the #, which a browser never sends to a server; the site's own page reads it and writes the intent
// to read (a memory, or a document for a long selection), so which kinds there are and what they are called is the
// site's to say, not this extension's. Nothing is saved by opening it. As a `lead` it opens the window of a new lead instead:
// whoever the page is about, to be won (People, apps/5699101.leads.js).
export function keepAddress(base, { url = '', title = '', text = '', description = '' } = {}, as = 'keep') {
  const cut = (v, most) => String(v || '').slice(0, most);
  return String(base || '').replace(/\/+$/, '') + '/#' + (as === 'lead' ? 'lead' : 'keep') + '=' + encodeURIComponent(JSON.stringify({ u: cut(url, 2000), t: cut(title, 200), s: cut(text, 9000), d: cut(description, 500) }));
}

export async function server() {
  const { server: chosen } = await chrome.storage.local.get('server');
  if (chosen) return chosen;
  try { const d = await (await fetch(chrome.runtime.getURL('defaults.json'))).json(); if (d && d.server) return String(d.server).replace(/\/+$/, ''); } catch (e) { /* none */ }
  return 'https://mench.com';
}
export async function account() {
  const { token, member } = await chrome.storage.local.get(['token', 'member']);
  return token ? { token, member: member || null } : null;
}

// A browser's key on Mench works in this browser alone: every question carries a line signed with a second key, which was made here, lies in
// the browser's own store for keys and is never handed out, not to this extension either. A copy of the first key opens nothing without it.
const ownKeys = () => new Promise((done, no) => { const r = indexedDB.open('mench', 1); r.onupgradeneeded = () => r.result.createObjectStore('keys'); r.onsuccess = () => done(r.result); r.onerror = () => no(r.error); });
const inStore = async (mode, work) => { const db = await ownKeys(); try { return await new Promise((done, no) => { const t = db.transaction('keys', mode), r = work(t.objectStore('keys')); t.oncomplete = () => done(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
const url64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// a new pair, for a browser being connected: its public half, which Mench keeps with the connection. It signs from the moment Mench said yes
export async function newSigner() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  await inStore('readwrite', s => s.put(pair.privateKey, 'next'));
  return url64(await crypto.subtle.exportKey('spki', pair.publicKey));
}
export async function useSigner() { const next = await inStore('readonly', s => s.get('next')); if (next) await inStore('readwrite', s => { s.delete('next'); return s.put(next, 'signer'); }); }
let late = 0;                                                                    // how far this computer's clock is behind Mench's, once Mench said so
async function signed(method, path) {
  const signer = await inStore('readonly', s => s.get('signer')).catch(() => null); if (!signer) return {};
  const at = Date.now() + late, once = url64(crypto.getRandomValues(new Uint8Array(12)));
  return { 'x-mench-signed': at + '.' + once + '.' + url64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, new TextEncoder().encode(method + ' ' + path + '\n' + at + '\n' + once))) };
}

// A question to the server with the browser's key. An answer that says the browser is not connected forgets the key.
export class Refused extends Error { constructor(message, status, data) { super(message); this.status = status; this.data = data; } }
export async function api(path, { method = 'GET', body } = {}, again = false) {
  const [base, acc] = await Promise.all([server(), account()]);
  if (!acc) throw new Refused(Tx('SayThisBrowserIsNotConnectedToMench3uv5', "This browser is not connected to {Mench}"), 401, { connect: true });
  let r;
  try {
    r = await fetch(base + path, { method, credentials: 'omit', cache: 'no-store', headers: { accept: 'application/json', authorization: 'Bearer ' + acc.token, ...await signed(method, path), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) { throw new Refused(Tx('SayMenchCouldNotBeReachedCheckYourConnectionAnd6suf', "{Mench} could not be reached. Check your connection and try again."), 0); }
  let data = null; try { data = await r.json(); } catch (e) { /* not JSON */ }
  if (r.status === 401 && data && data.clock && !again) { late = Number(data.clock) - Date.now(); return api(path, { method, body }, true); }      // a clock that is wrong: asked once more by Mench's
  if (r.status === 401 && data && data.connect) { await chrome.storage.local.remove(['token', 'member', 'vault']); chrome.runtime.sendMessage({ type: 'signedOut' }).catch(() => {}); }
  if (!r.ok || (data && data.ok === false)) throw new Refused((data && data.error) || Tx('SayMenchDidNotAnswer9ovi', "{Mench} did not answer ({})", r.status), r.status, data);
  return data;
}

// A strong password: twenty characters or more, each class at least once, none that reads like another (0 and O, 1 and l)
export function strongPassword(length = Nx('CharactersInANewPassword', { least: 20 })) {
  const sets = ['abcdefghjkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '-_!@#$%*?'], all = sets.join('');
  const pick = s => { const a = new Uint32Array(1); for (;;) { crypto.getRandomValues(a); const lim = Math.floor(0xffffffff / s.length) * s.length; if (a[0] < lim) return s[a[0] % s.length]; } };
  for (;;) { const out = Array.from({ length }, () => pick(all)).join(''); if (sets.every(s => [...out].some(c => s.includes(c)))) return out; }
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// An entity's picture as Mench keeps it: an address, an emoji or icon classes. Anything but an address is shown as a letter here.
/** a handle, which leads to its entity on Mench as every handle does there (page/handles.js) @param {string} base the address of Mench @param {string} h */
export const leads = (base, h) => (h ? '<a class="at" href="' + esc(String(base || '').replace(/\/+$/, '') + '/@' + encodeURIComponent(h)) + '" target="_blank">@' + esc(h) + '</a>' : '@');
export function avatar(u, size = 28) {
  const cover = String((u && u.cover) || ''), name = String((u && (u.name || u.handle)) || '?');
  if (/^https:\/\/[^\s"'<>]+$/.test(cover)) return '<img class="av" data-l="' + esc(name.replace(/^@/, '').slice(0, 1).toUpperCase()) + '" src="' + esc(cover) + '" alt="" width="' + size + '" height="' + size + '" referrerpolicy="no-referrer">';
  const emoji = /^\p{Extended_Pictographic}/u.test(cover) ? [...cover][0] : '';
  return '<span class="av letter" style="width:' + size + 'px;height:' + size + 'px">' + esc(emoji || name.replace(/^@/, '').slice(0, 1).toUpperCase()) + '</span>';
}
// one that does not come gives way to the letter
if (typeof document !== 'undefined') document.addEventListener('error', e => { const i = e.target; if (!i || !i.dataset || i.dataset.l === undefined) return; const s = document.createElement('span'); s.className = i.className + ' letter'; s.style.cssText = 'width:' + i.width + 'px;height:' + i.height + 'px'; s.textContent = i.dataset.l; i.replaceWith(s); }, true);
