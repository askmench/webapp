// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: an AI model that asks to sign in, and its member's yes. What Mench is, in full: https://mench.com/about
//
// An AI model that works in this browser comes to a page that wants a password, and asks for it at Mench (apps/7722704.asks.js). While a sign-in form is in front,
// Mench is asked here every few seconds whether one waits. It is told that some form is there and never whose: what it answers is held against the page here.
//
//   the question   one that names the site in front is put in a window of the extension (unlock.js), never in the page: a page could lay something over it, and a
//                  program that moves the mouse of this browser can press what is in a page. The passkey is asked for each time, also where the vault is open
//   the yes        the form is filled in and sent (content.js, signIn), and so is what the site asks for on its next pages, the password after the user name or a
//                  sign-in code: each once, in that tab, on that owner's site, for two minutes. The model is told that it was done, never the password, and
//                  only once nothing more was filled in for some seconds: by then no password stands in the page it looks at next
//   the record     which model signed in with a password, and when, is kept with it, locked like all of it
import { api } from './shared.js';
import { siteOf, matchesFor, fit } from './site.js';
import { codeOf } from './code.js';
import * as vault from './vault.js';
import { Tx, Nx } from './words.js';

const lasts = () => Nx('MinutesAnAISignsIn', { most: 2 }) * 60000, session = async name => ((await chrome.storage.session.get(name))[name] || {}), put = (name, value) => chrome.storage.session.set({ [name]: value });
const NEXT = 6000, GONE = 4600;      // how long the page after a user name has to come up, and after how long a password was taken out of its field again (content.js)
const say = (id, answer) => api('/api/ext/asks', { method: 'POST', body: { id, answer } }).catch(() => {});
let got = { at: 0, asks: [] };
async function waiting() { if (Date.now() - got.at > 2000) { got.at = Date.now(); got.asks = ((await api('/api/ext/asks').catch(() => null)) || {}).asks || []; } return got.asks; }

/* A sign-in form is in front, in this tab and page (doc), at this address: { on }, whether to say so again in a moment. `has`: what it asks for (user, password, code).
   `open` brings the window up for a question that is for this site */
const taken = new Set();      // (two pages of one site may be in front: one window)
export async function form({ tab, doc, at, has }, open) {
  const go = (await session('signing'))[tab]; if (go && Date.now() < go.until && go.base === siteOf(at).base && !go.did.includes(has) && (has !== 'user' || !go.did.length)) { await step(tab, doc, at, has); return { on: true }; }      // (a user name is only asked for first: an address asked for later is for something else)
  const v = await vault.kept(); if (!v.connected || !v.agents || (await vault.said()).noAsks) return { on: false };
  const here = siteOf(at), all = await session('asks'), mine = Object.values(all).find(x => x.tab === tab && x.doc !== doc && Date.now() < x.until && siteOf(x.page).base === here.base); if (mine) { Object.assign(mine, { doc, page: at }); await put('asks', all); }      // (the page was loaded anew while they are being asked)
  const a = (await waiting()).find(x => !all[x.id] && !taken.has(x.id) && siteOf(x.url) && siteOf(x.url).base === here.base); if (!a) return { on: true }; taken.add(a.id);
  for (const [id, x] of Object.entries(all)) if (Date.now() - x.at > lasts() * 3) delete all[id]; all[a.id] = { ...a, tab, doc, page: at, at: Date.now(), until: Date.now() + (a.lives || lasts()) }; await put('asks', all);
  if (await vault.none(at)) { await refuse(a.id, 'none'); return { on: true }; }      // (nothing is kept for this site: nobody is asked)
  await say(a.id, 'heard'); await open('ask=' + encodeURIComponent(a.id) + '&tab=' + tab); return { on: true };
}
// what the window says of the question, and which of their credentials are for that page once the vault is open
export async function asked(id) {
  const a = (await session('asks'))[id]; if (!a || !(Date.now() < a.until)) return null; const t = await chrome.tabs.get(a.tab).catch(() => null), all = await vault.entries().catch(() => null);
  const rows = all ? matchesFor(all.map(vault.listed), a.page).filter(r => r.username || r.password) : null, named = rows && a.user && rows.filter(r => r.username.toLowerCase() === a.user.toLowerCase());
  return { who: a.who, why: a.why, left: a.until - Date.now(), host: siteOf(a.page).host, title: (t && t.title) || '', rows: named && named.length ? named : rows };
}
const forget = async id => { const all = await session('asks'); if (all[id]) { all[id] = { at: all[id].at }; await put('asks', all); } };      // (that it was asked stays for a while, so that it is not asked again)
export async function refuse(id, answer = 'no') { await say(id, answer); await forget(id); return { ok: true }; }

// Their yes, given with the passkey a moment ago: the form in that tab is filled in and sent
export async function signIn({ ask, entry }) {
  const a = (await session('asks'))[ask], e = await vault.entry(entry), why = !(await vault.openedLately()) ? Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked.") : !a || !(Date.now() < a.until) ? Tx('SayThatHasRunOut58t6', "That has run out.") : !e || !fit(e, a.page) ? Tx('SayThatPageIsNoLongerThere5scv', "That page is no longer there.") : '';
  if (why) { await refuse(ask, 'failed'); return { ok: false, error: why }; } const t = await chrome.tabs.get(a.tab).catch(() => null), rest = Object.fromEntries(Object.entries(await session('signing')).filter(([k, x]) => k !== String(a.tab) && Date.now() < x.until));
  await put('signing', { ...rest, [a.tab]: { ask, id: String(entry), base: siteOf(a.page).base, who: a.who, until: Date.now() + lasts(), did: [] } }); await chrome.tabs.update(a.tab, { active: true }).catch(() => {}); if (t && t.windowId) chrome.windows.update(t.windowId, { focused: true }).catch(() => {});
  const r = await step(a.tab, a.doc, a.page, ''); if (!r.ok) { await put('signing', rest); await say(ask, 'failed'); } await forget(ask); return r;
}
const telling = new Map();      // ask → the moment it is told that it was done
function done(ask, more) { clearTimeout(telling.get(ask)); telling.set(ask, setTimeout(() => { telling.delete(ask); say(ask, 'done'); }, more ? NEXT : GONE)); }
// One form of a sign-in filled in and sent, one at a time: what it asks for, where that was not given before. It goes to that very page, and never to what its tab went on to
let turn = Promise.resolve();
const step = (...of) => { const mine = turn.then(() => one(...of)); turn = mine.catch(() => {}); return mine; };
async function one(tab, doc, at, has) {
  const all = await session('signing'), go = all[tab], e = go && await vault.entry(go.id); if (!has && go && go.did.length) return { ok: true }; if (!go || go.did.includes(has) || !e || !fit(e, at)) return { ok: false };      // (the page came round by itself between the yes and this)
  const code = e.otp ? await codeOf(e.otp) : null, r = await chrome.tabs.sendMessage(tab, { type: 'signIn', on: new URL(at).origin, id: go.id, username: e.username || '', password: e.password || '', code: code ? code.code : '', did: go.did }, { documentId: doc }).catch(() => ({ gone: true }));
  if (!r || !r.ok) return { ok: false, error: r && r.gone ? Tx('SayThatPageIsNoLongerThere5scv', "That page is no longer there.") : r && r.to ? Tx('SayThisFormSendsToAnotherSite', "This {form} sends to another {site}") : Tx('SayNoSignInFieldOnThisPage5744', "No sign-in field on this page") };
  go.did.push(...r.did); if (r.did.includes('password')) go.id = await vault.noted(go.id, go.who).catch(() => go.id); await put('signing', { ...await session('signing'), [tab]: go }); done(go.ask, !!e.password && !go.did.includes('password')); return { ok: true };
}
