// https://mench.com/@7722704 Mench for Chrome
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
import { openKey, openRow, sealRow } from './share.js';
import { Tx, Nx } from './words.js';

const FRESH_FOR = 60000, AT_ONCE = 100, FIELDS = ['title', 'url', 'username', 'password', 'notes', 'otp'], LONGEST = { title: 200, url: 2000, username: 500, password: 2000, notes: 8000, otp: 1000 };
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
  const now = asking || askMench(had); if (fresh || !had || !had.allowed || age > Nx('HoursAVaultIsHeld', { most: 24 }) * 3600000) return now;
  now.catch(() => {}); return { connected: true, ...had };
}
function askMench(had) {
  const mine = (async () => {
    const at = Date.now();
    try {
      const r = await api('/api/ext/vault?lock=2'), now = { at, allowed: true, owner: r.owner, ways: r.ways || [], rows: r.rows || [], old: r.old || 0, never: r.never || '', pair: r.pair || null, spaces: r.spaces || [], agents: r.agents || 0 };
      const there = await local('vault'); if (there && there.at > at) return { connected: true, ...there };      // (another page of the extension asked after this one did)
      const newest = (await local('newest')) || {}; for (const s of now.spaces) if (s.n < (newest[s.id] || 0) && s.mine) delete s.mine; else if (s.n) newest[s.id] = s.n;      // the newest key of each project this browser has seen: one before it, handed over again, opens nothing
      await chrome.storage.local.set({ vault: now, newest });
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
export async function forget({ again = false } = {}) { read = blank(); await chrome.storage.local.remove(['vault', 'newest', 'sites', ...(again ? [] : ['pass'])]); await shut(); }

// ---- its key ----
export async function key() { const { key: k } = await chrome.storage.session.get('key'); return k ? unb64(k.k) : null; }
// opened a moment ago: what shows a password itself, and does not only fill it in, asks for the fingerprint again after two minutes, or sooner
export const lately = () => Nx('MinutesAPasskeyCounts', { most: 2 }) * 60000;
export async function openedLately(within = lately()) { const { key: k } = await chrome.storage.session.get('key'); return !!k && Date.now() - k.at < within; }
export async function open(raw) {
  const v = await kept(), print = await printOf(raw);
  if (v.ways && v.ways.length && v.ways[0].f !== print) throw new Error(Tx('SayThatOpensAnotherVaultNotThisOne3qbl', "That opens another {vault}, not this one."));
  await chrome.storage.session.set({ key: { k: b64(raw), at: Date.now() } });
  await remember();
}
export async function shut() { read = blank(); forgetKeys(); await chrome.storage.session.remove('key'); }      // and what this script had opened

// ---- the credentials, opened ----
const blank = (print = '') => ({ print, rows: new Map(), keys: new Map() }); let read = blank();      // the ones opened since this script woke: the key's print, id → credential, and the key of each project
const broken = () => ({ title: Tx('SayACredentialThatCouldNotBeOpened', "{A credential} that could not be opened"), broken: true });
// The key of a project, for whoever was let in to its passwords and opened what they were handed (spaces.js); null for anybody else
export async function keyOf(v, s) {
  const raw = await key(); if (!raw || !s.mine || !s.mine.own) return null; const name = s.id + ' ' + s.mine.n;
  if (!read.keys.has(name)) read.keys.set(name, await openKey(raw, v.owner, s).catch(() => null)); return read.keys.get(name);
}
// all their member can open: their own, and with `space` what the projects they are in share
export async function entries(v) {
  const raw = await key(); if (!raw) return null;
  v = v || await kept(); if (!v.rows) return [];
  const print = b64(raw); if (read.print !== print) read = blank(print);
  const one = async (r, open, more) => { if (!read.rows.has(r.id)) read.rows.set(r.id, await open().catch(broken)); return { ...read.rows.get(r.id), id: r.id, at: r.at, ...more }; };
  const shared = await Promise.all((v.spaces || []).map(async s => { const k = await keyOf(v, s); return k ? Promise.all((s.rows || []).map(r => one(r, () => openRow(k, s, r.v), { space: { id: s.id, name: s.name, by: r.by, may: s.runs || String(r.by) === String(v.owner) } }))) : []; }));
  return [...await Promise.all(v.rows.map(r => one(r, () => unseal(raw, v.owner, r.v)))), ...shared.flat()];
}
export async function entry(id) { const all = await entries(); return (all || []).find(e => e.id === String(id)) || null; }
// what a list needs of one: never the password, the notes or the code itself
export const listed = e => ({ id: e.id, at: e.at, title: e.title || '', url: e.url || '', username: e.username || '', password: !!e.password, notes: !!e.notes, otp: !!e.otp, broken: !!e.broken, space: e.space ? e.space.name : '' });
// one credential as it is kept: every field within its length, a name taken from its site where it has none, and the passwords it had before
export function clean(e, was) {
  const out = {};
  for (const f of FIELDS) { let v = String((e[f] ?? (was || {})[f]) ?? '').replace(/\u0000/g, '').slice(0, LONGEST[f]); if (f !== 'password' && f !== 'notes') v = v.trim(); if (v) out[f] = v; }
  if (!out.title) out.title = (siteOf(out.url) || {}).host || out.username || '';
  // since: when it was given the password it has now, which its link on Mench does not say (it is written anew with every other change)
  const before = [...((was || e).was || [])], had = was || e; if (out.password) out.since = was && was.password !== out.password ? new Date().toISOString() : had.since || (before[0] || {}).at || (was || e.id ? '' : new Date().toISOString());
  if (!out.since) delete out.since; for (const k of ['ai', 'shared', 'seen']) if (had[k]) out[k] = had[k];      // (which AI signed in with it, since when a project shares it, and which one did before)
  if (was && was.password && was.password !== out.password) before.unshift({ password: was.password, at: new Date().toISOString() });
  if (before.length) out.was = before.slice(0, Nx('EarlierPasswordsKept', { least: 10 }));
  return out.title && (out.username || out.password || out.notes || out.url || out.otp) ? out : null;
}

// ---- changing it ----
export const write = body => api('/api/ext/vault', { method: 'POST', body });
// Keeps one, or changes the one with that id. What is sent is locked here first.
export async function keep(given, id = '', ai = null) {
  const raw = await key(); if (!raw) throw new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."));
  const v = await kept(), was = id ? await entry(id) : null, e = clean(given, was); if (e && ai) e.ai = ai;
  if (!e) throw new Error(Tx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give {a credential} a name or a site, and something to sign in with"));
  const s = was && was.space && v.spaces.find(x => x.id === was.space.id), r = s ? await write({ space: s.id, n: s.n, put: [{ v: await sealRow(await keyOf(v, s), s.id, s.n, e), replaces: String(id) }] }) : await write({ put: [{ v: await seal(raw, v.owner, e), ...(id ? { replaces: String(id) } : {}) }] });
  await kept({ fresh: true }); await remember();
  return r.ids[0];
}
// which AI model signed in with it, kept with it: the last ten
export async function noted(id, who) { const e = await entry(id); return e ? keep({}, id, [{ w: String(who).slice(0, 60), at: new Date().toISOString() }, ...(e.ai || [])].slice(0, 10)) : id; }
// Keeps many at once, each only where none like it is there yet: an export brought in again adds what is new
export async function keepAll(list, said = () => {}) {
  const raw = await key(); if (!raw) throw new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked."));
  const v = await kept(), alike = e => JSON.stringify(['title', 'url', 'username', 'password', 'notes', 'otp'].map(f => e[f] || '')), have = new Set((await entries(v)).filter(e => !e.space).map(alike)), fresh = [];
  for (const given of list) { const e = clean(given); if (!e || have.has(alike(e))) continue; have.add(alike(e)); fresh.push(e); }
  for (let i = 0; i < fresh.length; i += AT_ONCE) { await write({ put: await Promise.all(fresh.slice(i, i + AT_ONCE).map(async e => ({ v: await seal(raw, v.owner, e) }))) }); said(Math.min(i + AT_ONCE, fresh.length), fresh.length); }
  await kept({ fresh: true }); await remember();
  return { added: fresh.length, same: list.length - fresh.length };
}
export async function drop(id) { const e = await entry(id); await write({ ...(e && e.space ? { space: e.space.id } : {}), remove: String(id) }); await kept({ fresh: true }); await remember(); }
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

// ---- what their member said once ----
// The sites never saved for; whether the passkey is asked for each time one is filled in (`each`, on until its member switches it off); and whether AI models may not ask to sign in (`noAsks`).
// Kept with the vault, locked as it is, so that every browser of the member knows it; and in this browser as it reads, since it holds while the vault is
// shut. A site said while it is shut is added to the rest when it opens. What keeps more out is taken over from their other browsers, and is let go here by a
// press alone: what Mench hands over could be what was kept before.
const EACH = true;      // for whoever said nothing of it yet: as Apple does it
const HERE = { sites: 'never', each: 'each', noAsks: 'noAsks' }, saidHere = async () => ({ sites: (await local('never')) || [], each: !!((await local('each')) ?? EACH), noAsks: !!(await local('noAsks')) });
const saidThere = async (raw, v) => (v.never ? unseal(raw, v.owner, v.never).catch(() => ({})) : null);
export async function said() {
  const here = await saidHere(), more = (await local('neverSaid')) || [], raw = await key(), v = await kept(); if (!raw || !v.ways || !v.ways.length) return here;
  const there = await saidThere(raw, v) || here, now = { sites: there.sites || [], each: here.each || !!there.each, noAsks: here.noAsks || !!there.noAsks };
  if (more.length || (!v.never && here.sites.length)) return say({ sites: [...now.sites, ...more] });
  if (JSON.stringify(now) !== JSON.stringify(here)) await chrome.storage.local.set({ never: now.sites, each: now.each, noAsks: now.noAsks });
  return now;
}
export async function say(change) {
  const now = { ...change, ...(change.sites ? { sites: [...new Set(change.sites)].sort().slice(0, 1000) } : {}) }, raw = await key(), v = await kept(), whole = raw && v.ways && v.ways.length;
  if (whole) { await write({ never: await seal(raw, v.owner, { ...(await saidThere(raw, v) || await saidHere()), ...now }) }); if (now.sites) await chrome.storage.local.remove('neverSaid'); }
  await chrome.storage.local.set(Object.fromEntries(Object.entries(now).map(([what, x]) => [HERE[what], x]))); if (whole) await kept({ fresh: true });
  return saidHere();
}
export async function sayNever(site) {
  if (await key()) return say({ sites: [...(await said()).sites, site] });
  await chrome.storage.local.set({ never: [...new Set([...(await local('never')) || [], site])], neverSaid: [...new Set([...(await local('neverSaid')) || [], site])] });
}

// ---- which sites have one, while it is shut ----
async function markOf(secret, base) {
  const k = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(base))).slice(0, 9));
}
const idsIn = v => [...(v.rows || []), ...(v.spaces || []).flatMap(s => s.rows || [])].map(r => r.id).sort().join();
async function remember() {
  const v = await kept(), all = await entries(v); if (!all) return;
  const had = await local('sites'), secret = had ? unb64(had.secret) : random(32), bases = new Set(all.map(e => (siteFor(e) || {}).base).filter(Boolean));
  await chrome.storage.local.set({ sites: { secret: b64(secret), prints: await Promise.all([...bases].map(b => markOf(secret, b))), of: await markOf(secret, idsIn(v)) } });
}
export async function has(address) {
  const at = siteOf(address), s = await local('sites');
  return !!at && !!s && s.prints.includes(await markOf(unb64(s.secret), at.base));
}
// that nothing is kept for a site, where that is certain: another browser may have added one since this one looked
export async function none(address) { const v = await kept(), s = await local('sites'); return !!v.allowed && (!v.ways.length || (!!s && !v.old && s.of === await markOf(unb64(s.secret), idsIn(v)) && !(await has(address)))); }
