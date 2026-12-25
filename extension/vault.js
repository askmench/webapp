// Mench for Chrome: the member's vault in this browser. What Mench is, in full: https://mench.com/about
//
//   what Mench holds   Every credential locked (seal.js), and the ways its key is opened. This browser keeps the same, just as locked, so
//                      the vault opens without a connection too.
//   its key            Once opened it lies in the browser's memory alone (chrome.storage.session, which no page and no script in one
//                      reads). It is forgotten when the computer was left alone for ten minutes, when its screen locks, when the
//                      browser closes, and when the member presses Lock.
//   while it is shut   Only a print of the name of each site with a credential is known, made with a secret of this browser: it says that a
//                      site has one, for whoever knows the site, and never which sites there are.
// The background, the unlock window and the page of all passwords read it. A script in a site never does: it asks the background.
import { api, account } from './shared.js';
import { siteFor, siteOf } from './site.js';
import { seal, unseal, printOf, random, b64, unb64, b64url, forgetKeys } from './seal.js';
import { Tx } from './words.js';

const FRESH_FOR = 60000, GOOD_FOR = 86400000, AT_ONCE = 100, WAS_MOST = 10, FIELDS = ['title', 'url', 'username', 'password', 'notes', 'otp'], LONGEST = { title: 200, url: 2000, username: 500, password: 2000, notes: 8000, otp: 1000 };
const local = async name => (await chrome.storage.local.get(name))[name];

// ---- what Mench holds, locked ----
// Nobody waits for it where this browser has some of today: it is asked for again behind whoever reads that. `fresh` waits, and is never handed an
// answer that was under way before it was asked for (it may be from before what was just written).
let asking = null;
export async function kept({ fresh = false } = {}) {
  if (!(await account())) return { connected: false };
  if (fresh && asking) await asking.catch(() => {});
  const had = await local('vault'), age = had ? Date.now() - had.at : Infinity;
  if (!fresh && age < FRESH_FOR) return { connected: true, ...had };
  const now = asking || askMench(had); if (fresh || !had || !had.allowed || age > GOOD_FOR) return now;
  now.catch(() => {}); return { connected: true, ...had };
}
function askMench(had) {
  const mine = (async () => {
    const at = Date.now();
    try {
      const r = await api('/api/ext/vault?lock=2'), now = { at, allowed: true, owner: r.owner, ways: r.ways || [], rows: r.rows || [], old: r.old || 0, never: r.never || '' };
      const there = await local('vault'); if (there && there.at > at) return { connected: true, ...there };      // (another page of the extension asked after this one did)
      await chrome.storage.local.set({ vault: now });
      return { connected: true, ...now };
    } catch (e) {
      if (e.status === 401) { await forget(); return { connected: false }; }
      if (had && had.allowed && !(e.status >= 400 && e.status < 500)) return { connected: true, ...had, away: true };      // not reached: what this browser has is as good
      return { connected: true, allowed: false, why: e.message, again: !!(e.data && e.data.again), ways: [], rows: [], old: 0 };      // again: this browser was connected by an older version, and is to be connected anew
    }
  })();
  asking = mine; mine.finally(() => { if (asking === mine) asking = null; });
  return mine;
}
// `again`: the same browser is connected anew, and keeps the password of its own (it opens the one vault it was made for, whoever connects)
export async function forget({ again = false } = {}) { read = { print: '', rows: new Map() }; await chrome.storage.local.remove(['vault', 'sites', ...(again ? [] : ['pass'])]); await shut(); }

// ---- its key ----
export async function key() { const { key: k } = await chrome.storage.session.get('key'); return k ? unb64(k.k) : null; }
// opened a moment ago: what shows a password itself, and does not only fill it in, asks for the fingerprint again after two minutes
export async function openedLately(within = 120000) { const { key: k } = await chrome.storage.session.get('key'); return !!k && Date.now() - k.at < within; }
export async function open(raw) {
  const v = await kept(), print = await printOf(raw);
  if (v.ways && v.ways.length && v.ways[0].f !== print) throw new Error(Tx('SayThatOpensAnotherVaultNotThisOne3qbl', "That opens another {vault}, not this one."));
  await chrome.storage.session.set({ key: { k: b64(raw), at: Date.now() } });
  await remember();
}
export async function shut() { read = { print: '', rows: new Map() }; forgetKeys(); await chrome.storage.session.remove('key'); }      // and what this script had opened

// ---- the credentials, opened ----
let read = { print: '', rows: new Map() };                      // the ones opened since this script woke: the key's print, and id → credential
export async function entries(v) {
  const raw = await key(); if (!raw) return null;
  v = v || await kept(); if (!v.rows) return [];
  const print = b64(raw); if (read.print !== print) read = { print, rows: new Map() };
  return Promise.all(v.rows.map(async r => {
    if (!read.rows.has(r.id)) read.rows.set(r.id, await unseal(raw, v.owner, r.v).catch(() => ({ title: Tx('SayACredentialThatCouldNotBeOpened', "{A credential} that could not be opened"), broken: true })));
    return { ...read.rows.get(r.id), id: r.id, at: r.at };
  }));
}
export async function entry(id) { const all = await entries(); return (all || []).find(e => e.id === String(id)) || null; }
// what a list needs of one: never the password, the notes or the code itself
export const listed = e => ({ id: e.id, at: e.at, title: e.title || '', url: e.url || '', username: e.username || '', password: !!e.password, notes: !!e.notes, otp: !!e.otp, broken: !!e.broken });
// one credential as it is kept: every field within its length, a name taken from its site where it has none, and the passwords it had before
export function clean(e, was) {
  const out = {};
  for (const f of FIELDS) { let v = String((e[f] ?? (was || {})[f]) ?? '').replace(/\u0000/g, '').slice(0, LONGEST[f]); if (f !== 'password' && f !== 'notes') v = v.trim(); if (v) out[f] = v; }
  if (!out.title) out.title = (siteOf(out.url) || {}).host || out.username || '';
  const before = [...((was || e).was || [])];
  if (was && was.password && was.password !== out.password) before.unshift({ password: was.password, at: new Date().toISOString() });
  if (before.length) out.was = before.slice(0, WAS_MOST);
  return out.title && (out.username || out.password || out.notes || out.url || out.otp) ? out : null;
}

// ---- changing it ----
const write = body => api('/api/ext/vault', { method: 'POST', body });
// Keeps one, or changes the one with that id. What is sent is locked here first.
export async function keep(given, id = '') {
  const raw = await key(); if (!raw) throw new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."));
  const v = await kept(), was = id ? await entry(id) : null, e = clean(given, was);
  if (!e) throw new Error(Tx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give {a credential} a name or a site, and something to sign in with"));
  const r = await write({ put: [{ v: await seal(raw, v.owner, e), ...(id ? { replaces: String(id) } : {}) }] });
  await kept({ fresh: true }); await remember();
  return r.ids[0];
}
// Keeps many at once, each only where none like it is there yet: an export brought in again adds what is new
export async function keepAll(list, said = () => {}) {
  const raw = await key(); if (!raw) throw new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."));
  const v = await kept(), alike = e => JSON.stringify(['title', 'url', 'username', 'password', 'notes', 'otp'].map(f => e[f] || '')), have = new Set((await entries(v)).map(alike)), fresh = [];
  for (const given of list) { const e = clean(given); if (!e || have.has(alike(e))) continue; have.add(alike(e)); fresh.push(e); }
  for (let i = 0; i < fresh.length; i += AT_ONCE) { await write({ put: await Promise.all(fresh.slice(i, i + AT_ONCE).map(async e => ({ v: await seal(raw, v.owner, e) }))) }); said(Math.min(i + AT_ONCE, fresh.length), fresh.length); }
  await kept({ fresh: true }); await remember();
  return { added: fresh.length, same: list.length - fresh.length };
}
export async function drop(id) { await write({ remove: String(id) }); await kept({ fresh: true }); await remember(); }
// What was kept before the vault had a lock of its own lies under the site's key. It is handed over once, locked here, and
// put in its place, and Mench then blanks what it had.
export async function moveOld(said = () => {}) {
  const raw = await key(); if (!raw) throw new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."));
  let v = await kept({ fresh: true }), moved = 0; const all = v.old;
  while (v.old > 0) {
    const r = await write({ old: true }); if (!r.rows.length) break;
    const put = []; for (const x of r.rows) { const e = clean(x); put.push({ v: await seal(raw, v.owner, e || { title: x.title || '?', notes: x.notes || '' }), replaces: x.id }); }
    await write({ put }); moved += put.length; said(moved, all);
    v = await kept({ fresh: true });
  }
  await remember();
  return moved;
}

// ---- the ways it is opened ----
export async function addWays(ways) { await write({ ways }); return kept({ fresh: true }); }
export async function dropWay(id) { await write({ dropWay: String(id) }); return kept({ fresh: true }); }
export async function startAgain() { await write({ startAgain: true }); await chrome.storage.local.remove(['pass', 'sites']); await shut(); return kept({ fresh: true }); }

// ---- the sites never saved for ----
// Kept with the vault, locked as it is, so that every browser of the member knows them; and in this browser as they read, since they hold while it
// is shut. One said while it is shut is added to the rest when it opens.
export async function never() {
  const here = (await local('never')) || [], said = (await local('neverSaid')) || [], raw = await key(), v = await kept(); if (!raw || !v.ways || !v.ways.length) return here;
  const there = v.never ? (await unseal(raw, v.owner, v.never).catch(() => ({}))).sites || [] : here;
  if (said.length || (!v.never && here.length)) return setNever([...there, ...said]);
  if (JSON.stringify(there) !== JSON.stringify(here)) await chrome.storage.local.set({ never: there });
  return there;
}
export async function setNever(sites) {
  const list = [...new Set(sites)].sort().slice(0, 1000), raw = await key(), v = await kept(), whole = raw && v.ways && v.ways.length;
  if (whole) { await write({ never: await seal(raw, v.owner, { sites: list }) }); await chrome.storage.local.remove('neverSaid'); }
  await chrome.storage.local.set({ never: list }); if (whole) await kept({ fresh: true });
  return list;
}
export async function sayNever(site) {
  if (await key()) return setNever([...await never(), site]);
  await chrome.storage.local.set({ never: [...new Set([...(await local('never')) || [], site])], neverSaid: [...new Set([...(await local('neverSaid')) || [], site])] });
}

// ---- which sites have one, while it is shut ----
async function markOf(secret, base) {
  const k = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(base))).slice(0, 9));
}
async function remember() {
  const all = await entries(); if (!all) return;
  const had = await local('sites'), secret = had ? unb64(had.secret) : random(32), bases = new Set(all.map(e => (siteFor(e) || {}).base).filter(Boolean));
  await chrome.storage.local.set({ sites: { secret: b64(secret), prints: await Promise.all([...bases].map(b => markOf(secret, b))) } });
}
export async function has(address) {
  const at = siteOf(address), s = await local('sites');
  return !!at && !!s && s.prints.includes(await markOf(unb64(s.secret), at.base));
}
