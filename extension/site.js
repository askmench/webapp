// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: which site an address is, which credentials are for it, and whether a typed password is a kept one.
// All of it is told here, in the browser. (It asks nothing of Chrome, so Node's tests read it as it is.)
import SHARED from './suffixes.js';

// The name one owner holds: example.co.uk of shop.example.co.uk, and one shop of myshopify.com, never all of them. By the
// list browsers themselves tell owners apart with (suffixes.js): the longest shared ending, and the one name before it.
let endings = null;
function ownerOf(host) {
  endings = endings || new Set(SHARED.split('\n').flatMap(line => { const [end, ...names] = line.split(' '); return names.map(n => n + '.' + end); }));
  const p = host.split('.');
  for (let i = 0; i < p.length; i++) {
    const end = p.slice(i).join('.');
    if (endings.has('!' + end)) return end;
    if (endings.has(end) || endings.has('*.' + p.slice(i + 1).join('.'))) return i ? p.slice(i - 1).join('.') : host;
  }
  return p.slice(-2).join('.');
}
// Which site an address is: its host without www., and the name its owner holds (base)
export function siteOf(address) {
  let s = String(address || '').trim(); if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  return { host, base: /^\d+\.\d+\.\d+\.\d+$/.test(host) || !host.includes('.') ? host : ownerOf(host) };
}
// The site a credential was kept for: its address, or its name when that is one (airbnb.com)
export const siteFor = entry => siteOf(entry.url) || (/\.[a-z]{2,}$/i.test(String(entry.title || '').trim()) ? siteOf(entry.title) : null);
// How closely a credential belongs to an address: 2 the same host, 1 another address of the same owner, 0 somebody else's.
// A plain http page can be read and changed by anyone between, so only what was kept for a plain page is offered on one.
export function fit(entry, address) {
  const at = siteOf(address), its = siteFor(entry);
  if (!at || !its || (/^http:/i.test(String(address)) && !/^http:/i.test(String(entry.url || '')))) return 0;
  return its.host === at.host ? 2 : its.base === at.base ? 1 : 0;
}
export const matchesFor = (rows, address) => rows.map(r => ({ ...r, fit: fit(r, address) })).filter(r => r.fit > 0).sort((a, b) => b.fit - a.fit || String(a.username || '').localeCompare(String(b.username || '')));

// Whether what was typed into a site is kept already (same), changed, or new. Nothing typed is sent anywhere to tell: the
// list says which credentials are for this site and this user name, and `open` gives the password of one of those, as when
// it is filled in. With no user name typed, which one changed cannot be told: it is a new one.
export async function judge(rows, typed, open) {
  const entity = String(typed.username || '').trim().toLowerCase(), here = matchesFor(rows, typed.url);
  const mine = entity ? here.filter(r => String(r.username || '').trim().toLowerCase() === entity) : here;
  for (const r of mine.filter(r => r.password).slice(0, 8)) if ((await open(r.id)) === typed.password) return { found: 'same' };
  return entity && mine.length ? { found: 'changed', id: mine[0].id, title: mine[0].title } : { found: 'new' };
}
