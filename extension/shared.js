// Mench for Chrome: what the background, the popup and the Snap page share. The server is the Mench site the extension
// was downloaded from (defaults.json), or the one chosen in the popup; the browser's key is kept in this browser alone.

import { Tx } from './words.js';

export const VERSION = chrome.runtime.getManifest().version;

// Which site an address is: its host without www., and the name a person signs in to (example.co.uk, not shop.example.co.uk).
// The same rule as the server's (apps/7722704.js siteOf).
const SECOND = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'nic', 'mil', 'ltd', 'plc', 'sch', 'nom', 'gen', 'biz', 'info', 'id']);
export function siteOf(address) {
  let s = String(address || '').trim(); if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, ''), parts = host.split('.');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || parts.length < 2) return { host, base: host };
  const n = parts.length >= 3 && parts[parts.length - 1].length === 2 && SECOND.has(parts[parts.length - 2]) ? 3 : 2;
  return { host, base: parts.slice(-n).join('.') };
}
// How closely a credential belongs to an address: 2 the same host, 1 the same site, 0 another site
export function fit(entry, address) {
  const at = siteOf(address), its = siteOf(entry.url) || (/\.[a-z]{2,}$/i.test(String(entry.title || '').trim()) ? siteOf(entry.title) : null);
  if (!at || !its) return 0;
  if (/^https:/i.test(String(entry.url || '')) && /^http:/i.test(String(address))) return 0;      // kept for the secure site: never offered on a page anyone between could read
  return its.host === at.host ? 2 : its.base === at.base ? 1 : 0;
}

// Whether version a is newer than version b (1.0.10 is newer than 1.0.9)
export function newer(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}

// Save to my context: the address on Mench that opens the writing window with what would be kept of a page. What is
// kept travels after the #, which a browser never sends to a server; the site's own page reads it and writes the intent
// to read (a memory, or a document for a long selection), so which kinds there are and what they are called is the
// site's to say, not this extension's. Nothing is saved by opening it.
export function keepAddress(base, { url = '', title = '', text = '', description = '' } = {}) {
  const cut = (v, most) => String(v || '').slice(0, most);
  return String(base || '').replace(/\/+$/, '') + '/#keep=' + encodeURIComponent(JSON.stringify({ u: cut(url, 2000), t: cut(title, 200), s: cut(text, 9000), d: cut(description, 500) }));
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

// A question to the server with the browser's key. An answer that says the browser is not connected forgets the key.
export class Refused extends Error { constructor(message, status, data) { super(message); this.status = status; this.data = data; } }
export async function api(path, { method = 'GET', body } = {}) {
  const [base, acc] = await Promise.all([server(), account()]);
  if (!acc && !/^\/api\/ext\/(pair|browsers)/.test(path)) throw new Refused(Tx('SayThisBrowserIsNotConnectedToMench3uv5', "This browser is not connected to {Mench}"), 401, { connect: true });
  let r;
  try {
    r = await fetch(base + path, { method, credentials: 'omit', cache: 'no-store', headers: { accept: 'application/json', ...(acc ? { authorization: 'Bearer ' + acc.token } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) { throw new Refused(Tx('SayMenchCouldNotBeReachedCheckYourConnectionAnd6suf', "{Mench} could not be reached. Check your connection and try again."), 0); }
  let data = null; try { data = await r.json(); } catch (e) { /* not JSON */ }
  if (r.status === 401 && data && data.connect) { await chrome.storage.local.remove(['token', 'member']); chrome.runtime.sendMessage({ type: 'signedOut' }).catch(() => {}); }
  if (!r.ok || (data && data.ok === false)) throw new Refused((data && data.error) || Tx('SayMenchDidNotAnswer9ovi', "{Mench} did not answer ({})", r.status), r.status, data);
  return data;
}

// A strong password: twenty characters, each class at least once, none that reads like another (0 and O, 1 and l)
export function strongPassword(length = 20) {
  const sets = ['abcdefghjkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '-_!@#$%*?'], all = sets.join('');
  const pick = s => { const a = new Uint32Array(1); for (;;) { crypto.getRandomValues(a); const lim = Math.floor(0xffffffff / s.length) * s.length; if (a[0] < lim) return s[a[0] % s.length]; } };
  for (;;) { const out = Array.from({ length }, () => pick(all)).join(''); if (sets.every(s => [...out].some(c => s.includes(c)))) return out; }
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// An entity's picture as Mench keeps it: an address, an emoji or icon classes. Anything but an address is shown as a letter here.
export function avatar(u, size = 28) {
  const cover = String((u && u.cover) || ''), name = String((u && (u.name || u.handle)) || '?');
  if (/^https:\/\/[^\s"'<>]+$/.test(cover)) return '<img class="av" src="' + esc(cover) + '" alt="" width="' + size + '" height="' + size + '" referrerpolicy="no-referrer">';
  const emoji = /^\p{Extended_Pictographic}/u.test(cover) ? [...cover][0] : '';
  return '<span class="av letter" style="width:' + size + 'px;height:' + size + 'px">' + esc(emoji || name.replace(/^@/, '').slice(0, 1).toUpperCase()) + '</span>';
}
