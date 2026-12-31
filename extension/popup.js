// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the window under the toolbar button. Connected, it shows the credentials the vault keeps for the site
// in front (fill one in, or copy its user name or password), a search through all of them, a way to add one, Snap, and Save
// (the page in front, or what is selected on it, opened on Mench as an intent to keep in the member's context).
import { esc, avatar, leads, strongPassword, openPanel } from './shared.js';
import { siteOf, fit, matchesFor } from './site.js';
import { waits, asked } from './websites.js';
import { Tx, Hx, ready } from './words.js';

const $ = id => document.getElementById(id), main = $('main');
const ask = msg => chrome.runtime.sendMessage(msg).catch(e => ({ ok: false, error: e.message }));
const I = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2.5 2.5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/>',
  tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', code: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', open: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>'
};
const icon = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
let state = null, tab = null, words = '', adding = false, sites = [];

function toast(text) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); }
async function copy(text, said) { try { await navigator.clipboard.writeText(text); toast(said); } catch (e) { toast(Tx('SayCouldNotCopy', "Could not copy")); } }

const row = (r, fillable) => '<li class="row" data-id="' + esc(r.id) + '"><span class="av letter" style="width:30px;height:30px">' + esc((r.username || r.title || '?').slice(0, 1).toUpperCase()) + '</span>'
  + '<span class="w"><b>' + esc(r.title) + '</b><small class="dim">' + esc([r.username || Tx('SayNoUserName', "No user name"), r.space].filter(Boolean).join(' · ')) + '</small></span><span class="acts">'
  + (fillable ? '<button class="fillbtn" data-fill title="' + Hx('SayFillInOnThisPage', "Fill in on this page") + '">' + Hx('SayFill', "Fill") + '</button>' : '')
  + (r.username ? '<button class="iconbtn" data-user title="' + Hx('SayCopyUserName', "Copy user name") + '" aria-label="' + Hx('SayCopyUserName', "Copy user name") + '">' + icon('user') + '</button>' : '')
  + (r.otp ? '<button class="iconbtn" data-code title="' + Hx('SayCopySignInCode2edt', "Copy sign-in code") + '" aria-label="' + Hx('SayCopySignInCode2edt', "Copy sign-in code") + '">' + icon('code') + '</button>' : '') + (r.password ? '<button class="iconbtn" data-pass title="' + Hx('SayCopyPassword', "Copy password") + '" aria-label="' + Hx('SayCopyPassword', "Copy password") + '">' + icon('key') + '</button>' : '') + '</span></li>';

// A newer version on offer: one line at the top that leads to the app's page, where it is downloaded
const updateLine = () => state.update ? '<a class="update" href="#" id="update"><span>' + Hx('SayMenchForChromeIsReadyYouHave7u6q', "{Mench for Chrome} {} is ready. You have {}.", esc(state.update), esc(state.version)) + '</span><b>' + Hx('SayGetIt', "Get it") + '</b></a>' : '';
function wireUpdate() { const u = $('update'); if (u) u.onclick = e => { e.preventDefault(); chrome.tabs.create({ url: state.server + '/chromeextension' }); window.close(); }; }

function drawSignedOut() {
  $('who').innerHTML = '';
  const host = (() => { try { return new URL(state.server).host; } catch (e) { return state.server; } })();
  const line = text => '<li>' + icon('tick') + '<span>' + text + '</span></li>';
  main.innerHTML = updateLine() + '<div class="hero"><img class="logo" src="icons/icon.svg" alt=""><h1>' + Hx('SayMenchForChrome1sht', "{Mench for Chrome}") + '</h1>'
    + '<ul class="gives" aria-label="' + Hx('SayWhatGoesToMench33rc', "What goes to {Mench}") + '">' + line(Hx('SayPasswordsYouSaveAreLockedHereWithAKeyThatOnl55pl', "Passwords you save are locked here with a key that only you have. {Mench} keeps them and can open none.")) + line(Hx('SayAPageYouOpenSnapOnIsReadHereItsAddressTheNam8z0g', "A page you open Snap on is read here. Its address, the names on it and the ideas you pick go to {Mench}."))
      + line(Hx('SayWhichOtherPagesYouOpenStaysHereNothingIsSold3x8c', "Which other pages you open stays here. Nothing is sold, or used for ads.")) + '</ul>'
    + '<button class="btn wide" id="connect">' + Hx('SayAgreeAndConnect', "Agree and connect") + '</button>' + (state.policy ? '<a class="quiet" href="' + esc(state.server + state.policy) + '" target="_blank" rel="noopener">' + Hx('SayPrivacyPolicy', "Privacy policy") + '</a>' : '')
    + '<div class="srv"><span>' + Hx('SayServer0rja', "Server: {}", esc(host)) + '</span>·<button id="srvopen">' + Hx('SayChange', "Change") + '</button></div></div>'
    + '<form class="srvform" id="srvform"><input class="field" id="srv" placeholder="https://mench.com" value="' + esc(state.server) + '" spellcheck="false"><button class="btn small">' + Hx('SayUseThisServer', "Use this server") + '</button></form>';
  wireUpdate();
  $('connect').onclick = async () => { await ask({ type: 'connect' }); window.close(); };
  $('srvopen').onclick = () => $('srvform').classList.toggle('on');
  $('srvform').onsubmit = async e => { e.preventDefault(); const r = await ask({ type: 'setServer', server: $('srv').value }); if (r && r.ok === false) return toast(r.error); await load(); };
}

function draw() {
  if (!state.connected) return drawSignedOut();
  const m = state.member || {};
  $('who').innerHTML = avatar(m, 24) + '<span>' + leads(state.server, m.handle) + '</span>';
  const here = tab && /^https?:/.test(tab.url || '') ? tab.url : '', at = here ? siteOf(here) : null;
  const rows = state.rows, mine = here ? matchesFor(rows, here) : [];
  const w = words.trim().toLowerCase().split(/\s+/).filter(Boolean), found = w.length ? rows.filter(r => w.every(x => (r.title + ' ' + r.url + ' ' + r.username).toLowerCase().includes(x))) : rows;
  let html = updateLine();
  html += here ? '<div class="snapcard">' + (/^https:\/\//.test(tab.favIconUrl || '') ? '<img class="fav" src="' + esc(tab.favIconUrl) + '" alt="">' : '<span class="av letter" style="width:20px;height:20px">' + esc(at.host.slice(0, 1).toUpperCase()) + '</span>') + '<span class="w"><b>' + esc(tab.title || at.host) + '</b><small class="dim">' + esc(at.host) + '</small></span><button class="btn small line" id="keep" title="' + Hx('SaySaveThisPageOrWhatIsSelectedOnItToMyContextO9b0f', "Save this page, or what is selected on it, to my {context} on {Mench}") + '">' + Hx('SaySave', "Save") + '</button><button class="btn small line" id="lead" title="' + Hx('SaySaveWhoeverThisPageIsAboutToMyLeadsOnMench6wvv', "Save whoever this page is about to my {leads} on {Mench}") + '">' + Hx('SayLead', "{Lead}") + '</button><button class="btn small" id="snap">' + icon('camera') + Hx('SaySnap', "Snap") + '</button></div>'
    : '<p class="note">' + Hx('SayOpenAWebPageToSnapItToMench7eeh', "Open a web page to snap it to {Mench}.") + '</p>';
  html += sites.length ? '<ul class="list sites">' + sites.slice(0, 3).map(s => '<li><button data-site="' + esc(s.root) + '">' + avatar({ name: s.name, cover: s.icon }, 30) + '<span class="w"><b>' + esc(s.name) + '</b><small class="dim">' + esc(s.says) + '</small></span></button></li>').join('') + '</ul>' : '';
  if (!state.allowed) html += '<p class="note">' + esc(state.why || Tx('SayYourVaultDidNotOpen8jl6', "Your {vault} did not open.")) + '</p>' + (state.again ? '<p class="pad"><button class="btn wide" id="connect">' + Hx('SayConnectThisBrowserAgain', "Connect this browser again") + '</button></p>' : '');
  else if (!state.open) html += '<div class="locked"><span class="lockt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><b>' + (state.set ? Hx('SayYourPasswordsAreLocked', "Your passwords are locked") : Hx('SayKeepYourPasswordsHere', "Keep your passwords here")) + '</b><p>'
    + (state.set ? Hx('SayOnlyYouCanOpenThem499n', "Only you can open them.") : state.old ? Hx('SayYouKeepOnMenchLockThemWithAKeyThatOnlyYouHav8t77', "You keep {} on {Mench}. Lock them with a key that only you have, and they are filled in where you sign in.", state.old) : Hx('SayTheyAreFilledInWhereYouSignInAndLockedWithAK3vi6', "They are filled in where you sign in, and locked with a key that only you have.")) + '</p><button class="btn wide" id="unlock">' + (state.set ? Hx('SayOpenMyPasswords', "Open my passwords") : Hx('SayLockMyPasswords', "Lock my passwords")) + '</button></div>';
  else {
    if (rows.length) html += '<div class="find">' + icon('search') + '<input class="field" id="q" type="search" placeholder="' + (rows.length === 1 ? Hx('SaySearchYour1Password2bxt', "Search your 1 password") : Hx('SaySearchYourPasswords6nmu', "Search your {} passwords", rows.length)) + '" value="' + esc(words) + '" autocomplete="off"></div>';
    if (!w.length && here) html += '<h2 class="sec"><span>' + esc(at.host) + '</span></h2>' + (mine.length ? '<ul class="list">' + mine.map(r => row(r, true)).join('') + '</ul>' : '<p class="more">' + Hx('SayNothingSavedForThisSiteYetSignInAndMenchForC11eg', "Nothing saved for this site yet. Sign in and {Mench for Chrome} asks to save it.") + '</p>');
    html += '<h2 class="sec"><span>' + (w.length ? Hx('SayFound1vw0', "{} found", found.length) : Hx('SayAllPasswords', "All passwords")) + '</span><button class="iconbtn" id="add" title="' + Hx('SayAddAPassword', "Add a password") + '" aria-label="' + Hx('SayAddAPassword', "Add a password") + '">' + icon('plus') + '</button></h2>';
    if (adding) html += '<form class="addform" id="addform"><label>' + Hx('SaySite', "Site") + '<input class="field" name="url" value="' + esc(at ? 'https://' + at.host : '') + '" placeholder="https://example.com" required></label>'
      + '<label>' + Hx('SayUserName', "User name") + '<input class="field" name="username" autocomplete="off" spellcheck="false"></label>'
      + '<label>' + Hx('SayPassword', "Password") + '<span class="pw"><input class="field" name="password" autocomplete="off" spellcheck="false" required><button type="button" class="iconbtn" id="gen" title="' + Hx('SayMakeAStrongPassword', "Make a strong password") + '" aria-label="' + Hx('SayMakeAStrongPassword', "Make a strong password") + '">' + icon('dice') + '</button></span></label>'
      + '<p class="err" id="adderr" hidden></p><div class="b"><button type="button" class="btn small line" id="addno">' + Hx('SayCancel', "Cancel") + '</button><button class="btn small">' + Hx('SaySaveToMench0rtp', "Save to {Mench}") + '</button></div></form>';
    html += found.length ? '<ul class="list">' + found.slice(0, 60).map(r => row(r, !!here && fit(r, here) > 0)).join('') + '</ul>' + (found.length > 60 ? '<p class="more">' + Hx('SayMoreSearchToNarrowThemDown4e0c', "{} more. Search to narrow them down.", (found.length - 60)) + '</p>' : '')
      : '<p class="more">' + (w.length ? Hx('SayNothingFitsThatSearch10su', "Nothing fits that search.") : Hx('SayYourVaultIsEmpty92rf', "Your {vault} is empty.") + ' <button class="link" id="bring">' + Hx('SayBringYourPasswordsOverFromAnotherApp', "Bring your passwords over from another {app}") + '</button>') + '</p>';
  }
  html += '<div class="foot">' + (state.open ? '<a href="#" id="vault">' + icon('open') + ' ' + Hx('SayAllPasswords', "All passwords") + '</a><button id="shut">' + Hx('SayLockNow', "Lock now") + '</button>' : '<span></span>') + '<button id="out">' + Hx('SayDisconnect', "Disconnect") + '</button></div>';
  main.innerHTML = html; wireUpdate();
  const q = $('q'); if (q) { q.oninput = () => { words = q.value; const at = q.selectionStart; draw(); const n = $('q'); n.focus(); n.setSelectionRange(at, at); }; if (!adding && document.activeElement === document.body) q.focus(); }
  for (const b of main.querySelectorAll('[data-site]')) b.onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('website.html?at=' + encodeURIComponent(b.dataset.site)) }); window.close(); };
  if ($('snap')) $('snap').onclick = async () => { await openPanel(tab.id); window.close(); };
  for (const as of ['keep', 'lead']) if ($(as)) $(as).onclick = async () => { await ask({ type: 'keep', tab: tab.id, as }); window.close(); };
  if ($('add')) $('add').onclick = () => { adding = !adding; draw(); if (adding) $('addform').querySelector('[name=username]').focus(); };
  if ($('addno')) $('addno').onclick = () => { adding = false; draw(); };
  if ($('gen')) $('gen').onclick = () => { $('addform').querySelector('[name=password]').value = strongPassword(); };
  if ($('addform')) $('addform').onsubmit = async e => {
    e.preventDefault(); const f = e.target, s = siteOf(f.url.value);
    if (!s) { $('adderr').textContent = Tx('SayWriteTheSiteAsAnAddressSuchAsExampleCom3sl4', "Write the site as an address, such as example.com"); $('adderr').hidden = false; return; }
    const r = await ask({ type: 'add', entry: { title: s.base, url: 'https://' + s.host, username: f.username.value.trim(), password: f.password.value } });
    if (!r || r.ok === false) { $('adderr').textContent = (r && r.error) || Tx('SayThatWasNotSaved', "That was not saved"); $('adderr').hidden = false; return; }
    adding = false; toast(Tx('SaySavedToMench6kok', "Saved to {Mench}")); await load(true);
  };
  if ($('vault')) $('vault').onclick = async e => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('passwords.html') }); window.close(); };
  if ($('bring')) $('bring').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('passwords.html?panel=bring') }); window.close(); };
  if ($('connect')) $('connect').onclick = async () => { await ask({ type: 'connect' }); window.close(); };
  if ($('shut')) $('shut').onclick = async () => { await ask({ type: 'close' }); await load(); };
  if ($('unlock')) { $('unlock').onclick = async () => { if (state.set) await ask({ type: 'open', tab: tab ? tab.id : 0 }); else await chrome.tabs.create({ url: chrome.runtime.getURL('unlock.html') }); window.close(); }; $('unlock').focus(); }
  $('out').onclick = async () => { if (!confirm(Tx('SayDisconnectThisBrowserFromMenchYourVaultStays5qec', "Disconnect this browser from {Mench}? Your {vault} stays as it is."))) return; await ask({ type: 'disconnect' }); await load(); };
  main.onclick = async e => {
    const li = e.target.closest('[data-id]'); if (!li) return; const id = li.dataset.id, r = state.rows.find(x => x.id === id); if (!r) return;
    if (e.target.closest('[data-user]')) return copy(r.username, Tx('SayUserNameCopied', "User name copied"));
    if (e.target.closest('[data-pass], [data-code]')) {      // copied here for two minutes after the passkey was asked for, and in the window that asks for it after that
      const c = await ask({ type: 'secret', id }), code = !!e.target.closest('[data-code]'); if (c && c.ask) { await ask({ type: 'open', copy: id, what: code ? 'code' : '' }); return window.close(); }
      return c && c.ok ? copy(code ? c.code : c.password, code ? Tx('SayCodeCopied', "Code copied") : Tx('SayPasswordCopied', "Password copied")) : toast((c && c.error) || Tx('SayCouldNotOpenIt', "Could not open it"));
    }
    if (e.target.closest('[data-fill]')) { const c = await ask({ type: 'fillTab', id, tab: tab.id }); if (c && (c.ok || c.asks)) window.close(); else toast((c && c.error) || Tx('SayNoSignInFieldOnThisPage5744', "No sign-in field on this page")); }
  };
}

async function load(fresh = false) {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  [state, sites] = await Promise.all([ask({ type: 'state', fresh }), waits().catch(() => [])]);
  if (!state || state.ok === false) { main.innerHTML = '<p class="pad err">' + esc((state && state.error) || Tx('SayMenchForChromeCouldNotStart3npi', "{Mench for Chrome} could not start.")) + '</p>'; return; }
  draw();
}
$('home').onclick = e => { e.preventDefault(); chrome.tabs.create({ url: state ? state.server : 'https://mench.com' }); window.close(); };
chrome.runtime.onMessage.addListener(msg => { if (msg && (msg.type === 'signedOut' || msg.type === 'shut')) load(); });
ready().then(() => { $('home').title = Tx('SayOpenMench678a', "Open {Mench}"); $('home').querySelector('span').textContent = document.title = Tx('SayMench', "{Mench}"); main.innerHTML = '<p class="dim pad">' + Hx('SayOpening961o', "Opening…") + '</p>'; return load(true); })
  .then(async () => { if (state && state.connected && await asked() && !adding && !words) { sites = await waits(); draw(); } }).catch(() => {});      // (the websites as this browser knew them, and a moment later as Mench has them)
